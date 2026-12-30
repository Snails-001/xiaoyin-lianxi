// 账号认证与云端历史记录接口封装。
// 后端不可用时所有方法返回 null / false，调用方据此退回纯本地模式，
// 因此网站在没有后端（静态托管、离线）时仍然可用。

const API_BASE = "./api";

export const authState = {
  user: null,
  available: false // 后端是否可用
};

async function request(path, { method = "GET", body } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      method,
      credentials: "same-origin",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal
    });
    const text = await response.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = null;
    }
    return { ok: response.ok, status: response.status, data };
  } catch {
    return { ok: false, status: 0, data: null };
  } finally {
    clearTimeout(timer);
  }
}

// 探测后端是否部署了账号接口。
// 只有 /api/auth/me 明确返回 200 才视为可用；404、502、超时或返回 HTML 都按"无后端"处理，
// 页面据此保持纯本机模式，避免静态托管或 api 未启动时误触发登录拦截。
export async function probeAuth() {
  const result = await request("/auth/me");
  if (!result.ok || result.status !== 200 || !result.data || typeof result.data !== "object") {
    authState.available = false;
    authState.user = null;
    return authState;
  }
  authState.available = true;
  authState.user = result.data.user || null;
  return authState;
}

export async function register({ username, password, displayName }) {
  const result = await request("/auth/register", {
    method: "POST",
    body: { username, password, displayName }
  });
  if (result.ok) {
    authState.available = true;
    authState.user = result.data?.user || null;
  }
  return { ok: result.ok, error: result.data?.error || (result.ok ? null : "注册失败") };
}

export async function login({ username, password }) {
  const result = await request("/auth/login", {
    method: "POST",
    body: { username, password }
  });
  if (result.ok) {
    authState.available = true;
    authState.user = result.data?.user || null;
  }
  return { ok: result.ok, error: result.data?.error || (result.ok ? null : "登录失败") };
}

export async function logout() {
  const result = await request("/auth/logout", { method: "POST" });
  authState.user = null;
  return result.ok;
}

export function isLoggedIn() {
  return Boolean(authState.user);
}

// ---- 云端历史记录 ----
export async function fetchHistory() {
  const result = await request("/history");
  if (!result.ok || !Array.isArray(result.data?.items)) return null;
  return result.data.items;
}

export async function saveHistoryItem(item) {
  const result = await request("/history", { method: "POST", body: item });
  return result.ok;
}

export async function importHistoryItems(items) {
  const result = await request("/history/import", { method: "POST", body: { items } });
  if (!result.ok) return null;
  return { imported: result.data?.imported || 0, skipped: result.data?.skipped || 0 };
}

export async function deleteHistoryItem(id) {
  const result = await request(`/history/${encodeURIComponent(id)}`, { method: "DELETE" });
  return result.ok;
}

export async function clearHistory() {
  const result = await request("/history", { method: "DELETE" });
  return result.ok;
}
