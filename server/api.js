// 小印练习账号与历史记录 API。
// 零 npm 依赖：HTTP 用 node:http，数据库用 node:sqlite（Node 22.5+ 内置），
// 密码哈希用 node:crypto 的 scrypt。
//
// 部署约定：前端与本服务同源（nginx 反代 /api 到本服务），
// 因此会话用 HttpOnly Cookie，不需要 CORS。
import http from "node:http";
import { randomBytes, scrypt, timingSafeEqual, createHash } from "node:crypto";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import { DatabaseSync } from "node:sqlite";

const scryptAsync = promisify(scrypt);

const port = Number(process.env.API_PORT || 3000);
const host = process.env.API_HOST || "127.0.0.1";
const dataDir = process.env.DATA_DIR || path.join(process.cwd(), "data");
const dbPath = process.env.DB_PATH || path.join(dataDir, "xiaoyin.db");

// 生产环境必须由 nginx 走 HTTPS；本地 http 调试时允许非 Secure Cookie。
const cookieSecure = process.env.COOKIE_SECURE === "true";
const sessionTtlMs = Number(process.env.SESSION_TTL_HOURS || 24 * 30) * 3600 * 1000;

const CATEGORIES = ["math", "chinese", "english", "template"];
const HISTORY_LIMIT = 30;
const MAX_BODY_BYTES = 512 * 1024;
const MAX_CONFIG_BYTES = 200 * 1024;
const USERNAME_PATTERN = /^[a-zA-Z0-9_\u4e00-\u9fa5]{2,24}$/;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;
const SESSION_COOKIE = "xiaoyin_session";

mkdirSync(path.dirname(dbPath), { recursive: true });
const db = new DatabaseSync(dbPath);
db.exec("PRAGMA journal_mode = WAL");
db.exec("PRAGMA foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    display_name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    password_salt TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS history (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    id TEXT NOT NULL,
    category TEXT NOT NULL,
    title TEXT NOT NULL,
    config TEXT NOT NULL,
    saved_at TEXT NOT NULL,
    PRIMARY KEY (user_id, id)
  );

  CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
  CREATE INDEX IF NOT EXISTS idx_history_user_saved ON history(user_id, saved_at DESC);
`);

const statements = {
  insertUser: db.prepare(
    "INSERT INTO users (username, display_name, password_hash, password_salt, created_at) VALUES (?, ?, ?, ?, ?)"
  ),
  findUserByName: db.prepare(
    "SELECT id, username, display_name, password_hash, password_salt FROM users WHERE username = ?"
  ),
  insertSession: db.prepare(
    "INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)"
  ),
  findSession: db.prepare(
    "SELECT s.user_id, s.expires_at, u.username, u.display_name FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?"
  ),
  deleteSession: db.prepare("DELETE FROM sessions WHERE token_hash = ?"),
  deleteExpiredSessions: db.prepare("DELETE FROM sessions WHERE expires_at < ?"),
  listHistory: db.prepare(
    "SELECT id, category, title, config, saved_at FROM history WHERE user_id = ? ORDER BY saved_at DESC LIMIT ?"
  ),
  upsertHistory: db.prepare(
    "INSERT INTO history (user_id, id, category, title, config, saved_at) VALUES (?, ?, ?, ?, ?, ?) " +
      "ON CONFLICT(user_id, id) DO UPDATE SET category = excluded.category, title = excluded.title, " +
      "config = excluded.config, saved_at = excluded.saved_at"
  ),
  deleteHistoryItem: db.prepare("DELETE FROM history WHERE user_id = ? AND id = ?"),
  clearHistory: db.prepare("DELETE FROM history WHERE user_id = ?"),
  countHistory: db.prepare("SELECT COUNT(*) AS total FROM history WHERE user_id = ?"),
  trimHistory: db.prepare(
    "DELETE FROM history WHERE user_id = ? AND id NOT IN (SELECT id FROM history WHERE user_id = ? ORDER BY saved_at DESC LIMIT ?)"
  )
};

const securityHeaders = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Cache-Control": "no-store"
};

// ---- 登录限流：同一 IP + 用户名组合，15 分钟内最多 8 次失败 ----
const loginAttempts = new Map();
const ATTEMPT_WINDOW_MS = 15 * 60 * 1000;
const ATTEMPT_LIMIT = 8;

function checkRateLimit(key) {
  const now = Date.now();
  const record = loginAttempts.get(key);
  if (!record || now - record.start > ATTEMPT_WINDOW_MS) return true;
  return record.count < ATTEMPT_LIMIT;
}

function recordFailure(key) {
  const now = Date.now();
  const record = loginAttempts.get(key);
  if (!record || now - record.start > ATTEMPT_WINDOW_MS) {
    loginAttempts.set(key, { count: 1, start: now });
    return;
  }
  record.count += 1;
}

function clearFailures(key) {
  loginAttempts.delete(key);
}

// 定期清理过期会话与限流记录，避免内存只增不减。
setInterval(() => {
  try {
    statements.deleteExpiredSessions.run(Date.now());
  } catch {
    // 清理失败不影响请求
  }
  const now = Date.now();
  for (const [key, record] of loginAttempts) {
    if (now - record.start > ATTEMPT_WINDOW_MS) loginAttempts.delete(key);
  }
}, 10 * 60 * 1000).unref();

// ---- 工具函数 ----
function sendJson(response, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  response.writeHead(statusCode, {
    ...securityHeaders,
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    ...extraHeaders
  });
  response.end(body);
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let tooLarge = false;
    request.on("data", (chunk) => {
      if (tooLarge) return; // 继续消费剩余数据，避免连接被重置导致客户端拿不到响应
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        tooLarge = true;
        reject(Object.assign(new Error("请求体过大"), { statusCode: 413 }));
        return;
      }
      chunks.push(chunk);
    });
    request.on("end", () => {
      if (!tooLarge) resolve(Buffer.concat(chunks).toString("utf8"));
    });
    request.on("error", (error) => {
      if (!tooLarge) reject(error);
    });
  });
}

async function readJson(request) {
  const raw = await readBody(request);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function parseCookies(header) {
  const result = {};
  for (const part of String(header || "").split(";")) {
    const index = part.indexOf("=");
    if (index < 1) continue;
    const name = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    try {
      result[name] = decodeURIComponent(value);
    } catch {
      result[name] = value;
    }
  }
  return result;
}

const hashToken = (token) => createHash("sha256").update(token).digest("hex");

function buildSessionCookie(token, maxAgeSeconds) {
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAgeSeconds}`
  ];
  if (cookieSecure) parts.push("Secure");
  return parts.join("; ");
}

function getCurrentUser(request) {
  const token = parseCookies(request.headers.cookie)[SESSION_COOKIE];
  if (!token || token.length < 32) return null;
  const row = statements.findSession.get(hashToken(token));
  if (!row) return null;
  if (row.expires_at < Date.now()) {
    statements.deleteSession.run(hashToken(token));
    return null;
  }
  return { id: row.user_id, username: row.username, displayName: row.display_name };
}

function createSession(userId) {
  const token = randomBytes(32).toString("base64url");
  const now = Date.now();
  statements.insertSession.run(hashToken(token), userId, now, now + sessionTtlMs);
  return token;
}

async function hashPassword(password, salt) {
  const derived = await scryptAsync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return derived.toString("base64");
}

function validateHistoryItem(item) {
  if (!item || typeof item !== "object") return null;
  if (typeof item.id !== "string" || !item.id || item.id.length > 80) return null;
  if (!CATEGORIES.includes(item.category)) return null;
  if (typeof item.title !== "string" || item.title.length > 200) return null;
  if (!item.config || typeof item.config !== "object" || Array.isArray(item.config)) return null;
  const savedAt = typeof item.savedAt === "string" && !Number.isNaN(Date.parse(item.savedAt))
    ? item.savedAt
    : new Date().toISOString();
  let configJson;
  try {
    configJson = JSON.stringify(item.config);
  } catch {
    return null;
  }
  if (Buffer.byteLength(configJson) > MAX_CONFIG_BYTES) return null;
  return { id: item.id, category: item.category, title: item.title, config: configJson, savedAt };
}

function normalizeUsername(value) {
  return typeof value === "string" ? value.trim() : "";
}

// ---- 路由处理 ----
async function handleAuth(request, response, pathname) {
  if (pathname === "/api/auth/register" && request.method === "POST") {
    const body = await readJson(request);
    if (!body) return sendJson(response, 400, { error: "请求格式错误" });

    const username = normalizeUsername(body.username);
    const password = typeof body.password === "string" ? body.password : "";
    const displayName = normalizeUsername(body.displayName) || username;

    if (!USERNAME_PATTERN.test(username)) {
      return sendJson(response, 400, { error: "用户名需为 2–24 位中文、字母、数字或下划线" });
    }
    if (password.length < MIN_PASSWORD_LENGTH || password.length > MAX_PASSWORD_LENGTH) {
      return sendJson(response, 400, { error: `密码长度需为 ${MIN_PASSWORD_LENGTH}–${MAX_PASSWORD_LENGTH} 位` });
    }
    if (displayName.length > 24) {
      return sendJson(response, 400, { error: "显示名称不能超过 24 位" });
    }

    const existing = statements.findUserByName.get(username);
    if (existing) {
      return sendJson(response, 409, { error: "该用户名已被注册" });
    }

    const salt = randomBytes(16).toString("base64");
    const passwordHash = await hashPassword(password, salt);
    const result = statements.insertUser.run(username, displayName, passwordHash, salt, new Date().toISOString());
    const userId = Number(result.lastInsertRowid);

    const token = createSession(userId);
    return sendJson(
      response,
      201,
      { user: { id: userId, username, displayName } },
      { "Set-Cookie": buildSessionCookie(token, Math.floor(sessionTtlMs / 1000)) }
    );
  }

  if (pathname === "/api/auth/login" && request.method === "POST") {
    const body = await readJson(request);
    if (!body) return sendJson(response, 400, { error: "请求格式错误" });

    const username = normalizeUsername(body.username);
    const password = typeof body.password === "string" ? body.password : "";
    if (!username || !password) {
      return sendJson(response, 400, { error: "请输入用户名和密码" });
    }

    const clientIp = request.socket.remoteAddress || "unknown";
    const rateKey = `${clientIp}:${username}`;
    if (!checkRateLimit(rateKey)) {
      return sendJson(response, 429, { error: "登录失败次数过多，请 15 分钟后再试" });
    }

    const user = statements.findUserByName.get(username);
    // 用户不存在时也执行一次哈希，避免通过响应时间判断用户名是否存在。
    const salt = user ? user.password_salt : randomBytes(16).toString("base64");
    const candidate = await hashPassword(password, salt);
    const expected = user ? Buffer.from(user.password_hash, "base64") : Buffer.alloc(64);
    const actual = Buffer.from(candidate, "base64");
    const matched = expected.length === actual.length && timingSafeEqual(expected, actual);

    if (!user || !matched) {
      recordFailure(rateKey);
      return sendJson(response, 401, { error: "用户名或密码不正确" });
    }

    clearFailures(rateKey);
    const token = createSession(user.id);
    return sendJson(
      response,
      200,
      { user: { id: user.id, username: user.username, displayName: user.display_name } },
      { "Set-Cookie": buildSessionCookie(token, Math.floor(sessionTtlMs / 1000)) }
    );
  }

  if (pathname === "/api/auth/logout" && request.method === "POST") {
    const token = parseCookies(request.headers.cookie)[SESSION_COOKIE];
    if (token) statements.deleteSession.run(hashToken(token));
    return sendJson(response, 200, { ok: true }, { "Set-Cookie": buildSessionCookie("", 0) });
  }

  if (pathname === "/api/auth/me" && request.method === "GET") {
    const user = getCurrentUser(request);
    return sendJson(response, 200, { user });
  }

  return sendJson(response, 404, { error: "接口不存在" });
}

function handleHistory(request, response, pathname, user) {
  if (pathname === "/api/history" && request.method === "GET") {
    const rows = statements.listHistory.all(user.id, HISTORY_LIMIT);
    const items = rows.map((row) => {
      let config = null;
      try {
        config = JSON.parse(row.config);
      } catch {
        config = null;
      }
      return config
        ? { id: row.id, category: row.category, title: row.title, config, savedAt: row.saved_at }
        : null;
    }).filter(Boolean);
    return sendJson(response, 200, { items });
  }

  if (pathname === "/api/history" && request.method === "POST") {
    const item = validateHistoryItem(request.__parsedBody);
    if (!item) return sendJson(response, 400, { error: "记录格式不正确" });
    statements.upsertHistory.run(user.id, item.id, item.category, item.title, item.config, item.savedAt);
    statements.trimHistory.run(user.id, user.id, HISTORY_LIMIT);
    return sendJson(response, 201, { item: { ...item, config: JSON.parse(item.config) } });
  }

  if (pathname === "/api/history/import" && request.method === "POST") {
    const items = request.__parsedBody?.items;
    if (!Array.isArray(items)) return sendJson(response, 400, { error: "请求格式错误" });

    let imported = 0;
    let skipped = 0;
    db.exec("BEGIN");
    try {
      for (const raw of items.slice(0, HISTORY_LIMIT * 2)) {
        const item = validateHistoryItem(raw);
        if (!item) {
          skipped += 1;
          continue;
        }
        statements.upsertHistory.run(user.id, item.id, item.category, item.title, item.config, item.savedAt);
        imported += 1;
      }
      statements.trimHistory.run(user.id, user.id, HISTORY_LIMIT);
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
    return sendJson(response, 200, { imported, skipped });
  }

  if (pathname === "/api/history" && request.method === "DELETE") {
    statements.clearHistory.run(user.id);
    return sendJson(response, 200, { ok: true });
  }

  const deleteMatch = pathname.match(/^\/api\/history\/([^/]+)$/);
  if (deleteMatch && request.method === "DELETE") {
    let id;
    try {
      id = decodeURIComponent(deleteMatch[1]);
    } catch {
      return sendJson(response, 400, { error: "记录 ID 无效" });
    }
    statements.deleteHistoryItem.run(user.id, id);
    return sendJson(response, 200, { ok: true });
  }

  return sendJson(response, 404, { error: "接口不存在" });
}

const server = http.createServer(async (request, response) => {
  let pathname;
  try {
    pathname = new URL(request.url || "/", `http://${host}:${port}`).pathname;
  } catch {
    return sendJson(response, 400, { error: "请求路径无效" });
  }

  try {
    if (pathname === "/api/health" && request.method === "GET") {
      return sendJson(response, 200, { ok: true });
    }

    if (pathname.startsWith("/api/auth/")) {
      return await handleAuth(request, response, pathname);
    }

    if (pathname === "/api/history" || pathname.startsWith("/api/history/")) {
      const user = getCurrentUser(request);
      if (!user) return sendJson(response, 401, { error: "请先登录" });
      if (request.method === "POST") {
        const body = await readJson(request);
        if (!body) return sendJson(response, 400, { error: "请求格式错误" });
        request.__parsedBody = body;
      }
      return handleHistory(request, response, pathname, user);
    }

    return sendJson(response, 404, { error: "接口不存在" });
  } catch (error) {
    const statusCode = error?.statusCode || 500;
    if (statusCode === 500) console.error("API 错误:", error);
    return sendJson(response, statusCode, {
      error: statusCode === 413 ? "请求体过大" : "服务器内部错误"
    });
  }
});

server.listen(port, host, () => {
  console.log(`小印练习 API 已启动：http://${host}:${port}（数据库 ${dbPath}）`);
});
