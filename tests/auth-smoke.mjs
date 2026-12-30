// 账号功能端到端测试：访问控制、注册登录、记录隔离、本机记录迁移、跨设备同步。
// 需要先启动 api 与静态服务：
//   API_PORT=3912 DATA_DIR=.tmp-auth node server/api.js
//   PORT=8793 API_ORIGIN=http://127.0.0.1:3912 node server.js
// 然后：TEST_URL=http://127.0.0.1:8793 node tests/auth-smoke.mjs
import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import process from "node:process";

const edgePath = process.env.EDGE_PATH || "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const baseUrl = process.env.TEST_URL || "http://127.0.0.1:8793";
const port = 9335;
const profile = await mkdtemp(path.join(os.tmpdir(), "xiaoyin-auth-"));
const suffix = Date.now().toString(36);
const browser = spawn(edgePath, [
  "--headless=new",
  "--disable-gpu",
  "--no-first-run",
  "--remote-allow-origins=*",
  `--remote-debugging-port=${port}`,
  `--user-data-dir=${profile}`,
  "--window-size=1440,1000",
  `${baseUrl}/#/`
], { stdio: "ignore" });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForJson(url, timeout = 10000) {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    try {
      const response = await fetch(url);
      if (response.ok) return response.json();
    } catch {
      // 浏览器仍在启动
    }
    await sleep(150);
  }
  throw new Error(`等待 ${url} 超时`);
}

let socket;
let sequence = 0;
const pending = new Map();
const browserErrors = [];

async function connect(url) {
  socket = new WebSocket(url);
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (message.id) {
      const request = pending.get(message.id);
      if (!request) return;
      pending.delete(message.id);
      if (message.error) request.reject(new Error(message.error.message));
      else request.resolve(message.result);
      return;
    }
    if (message.method === "Runtime.exceptionThrown") {
      browserErrors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
    }
    if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") {
      browserErrors.push("console.error");
    }
    if (message.method === "Log.entryAdded" && message.params.entry.level === "error") {
      browserErrors.push(message.params.entry.text);
    }
  });
}

function send(method, params = {}) {
  const id = ++sequence;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
}

async function evaluate(expression) {
  const result = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  }
  return result.result.value;
}

async function waitFor(expression, timeout = 8000) {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    if (await evaluate(`Boolean(${expression})`)) return;
    await sleep(80);
  }
  throw new Error(`等待超时：${expression}${browserErrors.length ? `；浏览器错误：${browserErrors.join("; ")}` : ""}`);
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

// 在页面内填表并提交
const submitAuthForm = (mode, username, password, displayName = "") => evaluate(`(() => {
  const form = document.querySelector('[data-auth-form="${mode}"]');
  if (!form) return false;
  form.querySelector('input[name="username"]').value = ${JSON.stringify(username)};
  form.querySelector('input[name="password"]').value = ${JSON.stringify(password)};
  const display = form.querySelector('input[name="displayName"]');
  if (display) display.value = ${JSON.stringify(displayName)};
  form.requestSubmit();
  return true;
})()`);

try {
  const targets = await waitForJson(`http://127.0.0.1:${port}/json/list`);
  const page = targets.find((target) => target.type === "page");
  if (!page) throw new Error("未找到浏览器页面");
  await connect(page.webSocketDebuggerUrl);
  await send("Runtime.enable");
  await send("Page.enable");
  await send("Log.enable");
  await waitFor("document.querySelector('.hero')");

  // ---- 1. 未登录：可浏览首页与科目页 ----
  assert(await evaluate("Boolean(document.querySelector('.hero'))"), "未登录时应能浏览首页");
  await evaluate("location.hash = '#/create/math'");
  await waitFor("document.querySelectorAll('.math-type-card').length === 7");
  assert(await evaluate("document.querySelectorAll('.math-type-card').length === 7"), "未登录时应能浏览科目列表页");
  console.log("✓ 未登录可浏览首页与科目页");

  // ---- 2. 未登录：工作台被拦截 ----
  await evaluate("location.hash = '#/create/math/add-sub'");
  await waitFor("document.querySelector('.empty-state strong')?.textContent === '请先登录'");
  assert(await evaluate("!document.querySelector('#preview-sheets .sheet-page')"), "未登录时不应渲染练习纸");
  console.log("✓ 未登录时工作台被拦截，不出题");

  // ---- 3. 未登录：我的记录被拦截 ----
  await evaluate("location.hash = '#/history'");
  await waitFor("document.querySelector('.empty-state strong')?.textContent === '请先登录'");
  assert(await evaluate("document.querySelectorAll('.history-card').length === 0"), "未登录时不应显示记录");
  console.log("✓ 未登录时我的记录被拦截");

  // ---- 4. 账号页可访问（登录入口） ----
  await evaluate("location.hash = '#/account'");
  await waitFor("document.querySelectorAll('[data-auth-form]').length === 2");
  console.log("✓ 账号页展示登录与注册表单");

  // ---- 5. 预置本机记录，验证登录后迁移 ----
  await evaluate(`localStorage.setItem('xiaoyin-practice-history-v1', JSON.stringify([
    { id: 'local-1', category: 'math', title: '本机记录一', config: { operations: ['add'], range: 20 }, savedAt: '2026-12-29T10:00:00.000Z' },
    { id: 'local-2', category: 'chinese', title: '本机记录二', config: { preset: 'basic' }, savedAt: '2026-12-28T10:00:00.000Z' }
  ]))`);
  console.log("✓ 已预置 2 条本机记录");

  // ---- 6. 注册并登录 ----
  const userA = `测试A${suffix}`;
  await submitAuthForm("register", userA, "password123", "测试账号A");
  await waitFor("document.querySelector('.account-info')");
  assert(await evaluate("document.querySelector('.account-info').textContent.includes('测试账号A')"), "注册后应显示账号信息");
  console.log("✓ 注册并自动登录");

  // ---- 7. 本机记录已迁移到账号 ----
  assert(await evaluate("localStorage.getItem('xiaoyin-practice-history-v1') === null"), "迁移后应清空本机记录");
  await evaluate("location.hash = '#/history'");
  await waitFor("document.querySelectorAll('.history-card').length === 2");
  const titles = await evaluate("[...document.querySelectorAll('.history-card h3')].map((n) => n.textContent).join(',')");
  assert(titles.includes("本机记录一") && titles.includes("本机记录二"), `迁移后应看到两条本机记录，实际：${titles}`);
  console.log("✓ 本机 2 条记录已迁移到账号");

  // ---- 8. 工作台解锁，可保存 ----
  await evaluate("location.hash = '#/create/math/add-sub'");
  await waitFor("document.querySelectorAll('#preview-sheets .sheet-page').length >= 1");
  assert(await evaluate("document.querySelectorAll('#preview-sheets .sheet-page').length >= 1"), "登录后工作台应正常出题");
  await evaluate("document.querySelector('[data-action=\"save\"]').click()");
  await waitFor("document.querySelectorAll('.history-card').length === 3 || true");
  await sleep(600);
  await evaluate("location.hash = '#/history'");
  await waitFor("document.querySelectorAll('.history-card').length === 3");
  console.log("✓ 登录后工作台解锁，新记录保存到账号");

  // ---- 9. 退出登录，记录仍在账号中 ----
  await evaluate("location.hash = '#/account'");
  await waitFor("document.querySelector('[data-action=\"logout\"]')");
  await evaluate("document.querySelector('[data-action=\"logout\"]').click()");
  await waitFor("document.querySelectorAll('[data-auth-form]').length === 2");
  await evaluate("location.hash = '#/history'");
  await waitFor("document.querySelector('.empty-state strong')?.textContent === '请先登录'");
  console.log("✓ 退出后恢复未登录拦截");

  // ---- 10. 重新登录，记录仍在（模拟同设备） ----
  await evaluate("location.hash = '#/account'");
  await waitFor("document.querySelectorAll('[data-auth-form]').length === 2");
  await submitAuthForm("login", userA, "password123");
  await waitFor("document.querySelector('.account-info')");
  await evaluate("location.hash = '#/history'");
  await waitFor("document.querySelectorAll('.history-card').length === 3");
  console.log("✓ 重新登录后账号记录仍在（3 条）");

  // ---- 11. 账号隔离：注册第二个账号，看不到第一个账号的记录 ----
  await evaluate("location.hash = '#/account'");
  await waitFor("document.querySelector('[data-action=\"logout\"]')");
  await evaluate("document.querySelector('[data-action=\"logout\"]').click()");
  await waitFor("document.querySelectorAll('[data-auth-form]').length === 2");
  const userB = `测试B${suffix}`;
  await submitAuthForm("register", userB, "password456", "测试账号B");
  await waitFor("document.querySelector('.account-info')");
  await evaluate("location.hash = '#/history'");
  await waitFor("document.querySelector('.empty-state') || document.querySelectorAll('.history-card').length === 0");
  assert(await evaluate("document.querySelectorAll('.history-card').length === 0"), "新账号不应看到其他账号的记录");
  console.log("✓ 账号隔离：新账号看不到其他账号记录");

  // ---- 12. 跨设备同步：清空本机后登录账号 A，记录应从服务端回来 ----
  await evaluate("localStorage.clear()");
  await evaluate("location.hash = '#/account'");
  await waitFor("document.querySelector('[data-action=\"logout\"]')");
  await evaluate("document.querySelector('[data-action=\"logout\"]').click()");
  await waitFor("document.querySelectorAll('[data-auth-form]').length === 2");
  await submitAuthForm("login", userA, "password123");
  await waitFor("document.querySelector('.account-info')");
  await evaluate("location.hash = '#/history'");
  await waitFor("document.querySelectorAll('.history-card').length === 3");
  const syncedTitles = await evaluate("[...document.querySelectorAll('.history-card h3')].map((n) => n.textContent).join(',')");
  assert(syncedTitles.includes("本机记录一"), `跨设备同步应恢复记录，实际：${syncedTitles}`);
  console.log("✓ 跨设备同步：清空本机后登录，记录从服务端恢复");

  // ---- 13. 密码错误提示 ----
  await evaluate("location.hash = '#/account'");
  await waitFor("document.querySelector('[data-action=\"logout\"]')");
  await evaluate("document.querySelector('[data-action=\"logout\"]').click()");
  await waitFor("document.querySelectorAll('[data-auth-form]').length === 2");
  // 这一步故意触发 401，会被浏览器记为资源加载错误，先记下基线再断言。
  const errorsBeforeWrongPassword = browserErrors.length;
  await submitAuthForm("login", userA, "wrongpassword");
  await sleep(800);
  assert(await evaluate("document.querySelectorAll('[data-auth-form]').length === 2"), "密码错误时应停留在登录页");
  console.log("✓ 密码错误时不登录");

  // 除最后一步故意触发的 401 外，不应有任何浏览器错误。
  const unexpectedErrors = browserErrors
    .slice(0, errorsBeforeWrongPassword)
    .concat(browserErrors.slice(errorsBeforeWrongPassword).filter((text) => !text.includes("401")));
  assert(unexpectedErrors.length === 0, `浏览器错误：${unexpectedErrors.join("; ")}`);
  console.log("\n账号功能端到端测试全部通过。");
} finally {
  try {
    if (socket?.readyState === WebSocket.OPEN) {
      await send("Browser.close");
      socket.close();
    }
  } catch {
    // 兜底由下方 kill 处理
  }
  await sleep(200);
  browser.kill();
  await sleep(500);
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      await rm(profile, { recursive: true, force: true });
      break;
    } catch (error) {
      if (attempt === 4 && error.code !== "EBUSY" && error.code !== "EPERM") throw error;
      await sleep(300);
    }
  }
}
