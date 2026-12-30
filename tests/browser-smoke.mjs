import { spawn } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import process from "node:process";

const edgePath = process.env.EDGE_PATH || "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const baseUrl = process.env.TEST_URL || "http://127.0.0.1:8080";
const port = 9333;
const profile = await mkdtemp(path.join(os.tmpdir(), "xiaoyin-edge-"));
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
      // Browser is still starting.
    }
    await sleep(150);
  }
  throw new Error(`Timed out waiting for ${url}`);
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
    if (message.method === "Runtime.exceptionThrown") browserErrors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
    if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") browserErrors.push("console.error");
    if (message.method === "Log.entryAdded" && message.params.entry.level === "error") {
      const entry = message.params.entry;
      const url = entry.url || "";
      // 未部署账号服务时，探测 /api/auth/me 必然返回 404，属预期行为，不计入错误。
      const isAuthProbe = url.includes("/api/auth/me") && /404|502/.test(entry.text || "");
      if (!isAuthProbe) browserErrors.push(entry.text);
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
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result.value;
}

async function waitFor(expression, timeout = 5000) {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    if (await evaluate(`Boolean(${expression})`)) return;
    await sleep(60);
  }
  throw new Error(`Timed out waiting for: ${expression}${browserErrors.length ? `; browser errors: ${browserErrors.join('; ')}` : ''}`);
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

try {
  const targets = await waitForJson(`http://127.0.0.1:${port}/json/list`);
  const page = targets.find((target) => target.type === "page");
  if (!page) throw new Error("No browser page target found");
  await connect(page.webSocketDebuggerUrl);
  await send("Runtime.enable");
  await send("Page.enable");
  await send("Log.enable");
  await waitFor("document.querySelector('.hero')");
  assert(await evaluate("document.querySelector('.category-card[href=\"#/create/chinese\"] h3').textContent === '语文练习'"), "Homepage Chinese card should describe the full Chinese practice collection");
  assert(await evaluate("document.querySelectorAll('#theme-menu [data-theme-option]').length === 7 && [...document.querySelectorAll('#theme-menu [data-theme-option]')].map((node) => node.dataset.themeLabel).join(',') === '薄荷绿,海盐蓝,靛青,紫罗兰,玫瑰红,暖橙,青碧'"), "Theme menu should offer seven mainstream page color themes");
  await evaluate("document.querySelector('#theme-trigger').click()");
  assert(await evaluate("!document.querySelector('#theme-menu').hidden && document.querySelector('#theme-trigger').getAttribute('aria-expanded') === 'true'"), "Theme trigger should open the theme menu");
  await evaluate("document.querySelector('[data-theme-option=\"ocean\"]').click()");
  assert(await evaluate("(() => { const header = getComputedStyle(document.querySelector('.site-header')); return document.documentElement.dataset.theme === 'ocean' && localStorage.getItem('xiaoyin-practice-theme-v1') === 'ocean' && document.querySelector('#theme-menu').hidden && header.backgroundColor === 'rgba(37, 99, 235, 0.97)' && document.querySelector('#theme-color-meta').content === '#2563eb' && document.querySelector('[data-theme-option=\"ocean\"]').getAttribute('aria-pressed') === 'true'; })()"), "Selecting a theme should update the header, metadata, selected state, and local storage");
  await evaluate("document.querySelector('#theme-trigger').click(); document.querySelector('[data-theme-option=\"emerald\"]').click()");
  assert(await evaluate("document.documentElement.dataset.theme === 'emerald' && document.querySelector('[data-theme-option=\"emerald\"]').getAttribute('aria-pressed') === 'true'"), "Theme should switch back to the default emerald palette");

  await evaluate("location.hash = '#/create/math'");
  await waitFor("document.querySelectorAll('.math-type-card').length === 7");
  assert(await evaluate("[...document.querySelectorAll('.math-type-card h2')].map((node) => node.textContent).join(',') === '加减练习,连加连减,时间单位换算,认识钟表,乘法练习,除法练习,一年级应用题'"), "Math hub should list arithmetic, time, clock, multiply/divide, and grade-one word problems");
  assert(await evaluate("document.querySelector('.math-hub-facts b').textContent === '7'"), "Math hub should show the updated seven-card count");

  await evaluate("location.hash = '#/create/math/word-problems'");
  await waitFor("document.querySelectorAll('#preview-sheets .word-problem').length === 20");
  assert(await evaluate("document.querySelector('#preview-title').textContent === '一年级排队问题练习' && document.querySelector('[data-config=\"columns\"]').value === '1' && document.querySelector('[data-config=\"rows\"]').value === '10' && document.querySelectorAll('#preview-sheets .math-sheet').length === 2"), "Grade-one word-problem page should use a stable one-column ten-row layout");
  assert(await evaluate("Boolean(document.querySelector('[data-config=\"count\"] option[value=\"10\"]'))"), "Question-count selector should include a 10-question option");
  assert(await evaluate("[...document.querySelectorAll('[data-config=\"wordProblemType\"] option')].map((node) => node.textContent).join(',') === '排队问题,植树问题,年龄问题,间隔问题,倍数问题,容斥问题,盈亏问题,和差问题,给钱问题,买菜问题,爬楼问题,剪绳子问题,重叠问题,返回问题,一半问题,鸡兔同笼问题,牛吃草问题,组数问题,混合题'"), "Grade-one word-problem selector should offer all 18 problem types plus mixed practice");
  assert(await evaluate("(() => { const style = getComputedStyle(document.querySelector('#preview-sheets .word-problem .problem-number')); return style.color === 'rgb(32, 37, 34)' && style.fontSize === '9px' && style.fontWeight === '600'; })()"), "Problem numbers should be black, larger, and stronger");
  await evaluate("(() => { const node = document.querySelector('[data-config=\"count\"]'); node.value = '10'; node.dispatchEvent(new Event('change', { bubbles: true })); })()");
  await waitFor("document.querySelectorAll('#preview-sheets .word-problem').length === 10 && document.querySelectorAll('#preview-sheets .math-sheet').length === 1");
  assert(await evaluate("new Set([...document.querySelectorAll('#preview-sheets .word-problem-text')].map((node) => node.textContent)).size === 10"), "Generated word problems on one page should not repeat");
  const wordLayoutBefore = await evaluate("(() => { const sheet = document.querySelector('#preview-sheets .math-sheet').getBoundingClientRect(); return [...document.querySelectorAll('#preview-sheets .word-problem')].map((problem) => { const box = problem.getBoundingClientRect(); return [box.left - sheet.left, box.top - sheet.top, box.width, box.height, getComputedStyle(problem).fontSize]; }); })()");
  await evaluate("(() => { const node = document.querySelector('[data-config=\"showAnswers\"]'); node.checked = true; node.dispatchEvent(new Event('change', { bubbles: true })); })()");
  await waitFor("document.querySelectorAll('#preview-sheets .word-problem-answer').length === 10");
  const wordLayoutAfterAnswers = await evaluate("(() => { const sheet = document.querySelector('#preview-sheets .math-sheet').getBoundingClientRect(); return [...document.querySelectorAll('#preview-sheets .word-problem')].map((problem) => { const box = problem.getBoundingClientRect(); return [box.left - sheet.left, box.top - sheet.top, box.width, box.height, getComputedStyle(problem).fontSize]; }); })()");
  assert(JSON.stringify(wordLayoutAfterAnswers) === JSON.stringify(wordLayoutBefore), "Showing word-problem answers should not change layout");
  assert(await evaluate("document.querySelector('[data-config=\"wordProblemDiagram\"]') && !document.querySelector('[data-config=\"wordProblemDiagram\"]').checked"), "Word-problem settings should expose a diagram-mode toggle");
  await evaluate("(() => { const node = document.querySelector('[data-config=\"wordProblemDiagram\"]'); node.checked = true; node.dispatchEvent(new Event('change', { bubbles: true })); })()");
  await waitFor("document.querySelectorAll('#preview-sheets .word-problem-diagram svg').length === 10");
  const wordLayoutAfterDiagram = await evaluate("(() => { const sheet = document.querySelector('#preview-sheets .math-sheet').getBoundingClientRect(); return [...document.querySelectorAll('#preview-sheets .word-problem')].map((problem) => { const box = problem.getBoundingClientRect(); return [box.left - sheet.left, box.top - sheet.top, box.width, box.height, getComputedStyle(problem).fontSize]; }); })()");
  assert(JSON.stringify(wordLayoutAfterDiagram) === JSON.stringify(wordLayoutBefore), "Opening diagram mode should not change layout");
  await evaluate("(() => { const node = document.querySelector('[data-config=\"wordProblemDiagram\"]'); node.checked = false; node.dispatchEvent(new Event('change', { bubbles: true })); })()");
  await waitFor("document.querySelectorAll('#preview-sheets .word-problem-diagram').length === 0");
  const wordLayoutAfterDiagramOff = await evaluate("(() => { const sheet = document.querySelector('#preview-sheets .math-sheet').getBoundingClientRect(); return [...document.querySelectorAll('#preview-sheets .word-problem')].map((problem) => { const box = problem.getBoundingClientRect(); return [box.left - sheet.left, box.top - sheet.top, box.width, box.height, getComputedStyle(problem).fontSize]; }); })()");
  assert(JSON.stringify(wordLayoutAfterDiagramOff) === JSON.stringify(wordLayoutBefore), "Closing diagram mode should not change layout");
  await evaluate("(() => { const answers = document.querySelector('[data-config=\"showAnswers\"]'); answers.checked = false; answers.dispatchEvent(new Event('change', { bubbles: true })); const diagram = document.querySelector('[data-config=\"wordProblemDiagram\"]'); diagram.checked = true; diagram.dispatchEvent(new Event('change', { bubbles: true })); })()");
  await waitFor("document.querySelectorAll('#preview-sheets .word-problem-answer').length === 0 && document.querySelectorAll('#preview-sheets .word-problem-diagram').length === 0");
  const wordLayoutAfterHidden = await evaluate("(() => { const sheet = document.querySelector('#preview-sheets .math-sheet').getBoundingClientRect(); return [...document.querySelectorAll('#preview-sheets .word-problem')].map((problem) => { const box = problem.getBoundingClientRect(); return [box.left - sheet.left, box.top - sheet.top, box.width, box.height, getComputedStyle(problem).fontSize]; }); })()");
  assert(JSON.stringify(wordLayoutAfterHidden) === JSON.stringify(wordLayoutBefore), "Hiding answers and diagrams should keep the original layout");
  await evaluate("(() => { const answers = document.querySelector('[data-config=\"showAnswers\"]'); answers.checked = true; answers.dispatchEvent(new Event('change', { bubbles: true })); })()");
  await waitFor("document.querySelectorAll('#preview-sheets .word-problem-answer').length === 10 && document.querySelectorAll('#preview-sheets .word-problem-diagram svg').length === 10");
  for (const value of ["queue", "planting", "age", "interval", "multiple", "inclusion", "profitLoss", "sumDiff", "payment", "grocery", "stairs", "rope", "overlap", "returnTrip", "half", "chickenRabbit", "cowGrass", "digits", "mixed"]) {
    await evaluate(`(() => { const node = document.querySelector('[data-config="wordProblemType"]'); node.value = '${value}'; node.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    await waitFor(`document.querySelectorAll('#preview-sheets .word-problem').length === 10 && document.querySelectorAll('#preview-sheets .word-problem-diagram svg').length === 10`);
    assert(await evaluate("new Set([...document.querySelectorAll('#preview-sheets .word-problem-text')].map((node) => node.textContent)).size === 10"), `Diagram mode ${value} should keep 10 unique prompts`);
    assert(await evaluate("[...document.querySelectorAll('#preview-sheets .word-problem-diagram svg')].every((svg) => svg.querySelectorAll('path,line,circle,rect').length >= 2)"), `Diagram mode ${value} should render a visual aid for every problem`);
    assert(await evaluate("[...document.querySelectorAll('#preview-sheets .math-sheet')].every((sheet) => sheet.scrollHeight <= sheet.clientHeight + 2)"), `Diagram mode ${value} should fit inside every A4 page`);
  }
  assert(await evaluate("document.querySelector('#preview-title').textContent === '一年级混合题练习'"), "Mixed option should update the worksheet title");
  await evaluate("(() => { const node = document.querySelector('[data-config=\"columns\"]'); node.value = '2'; node.dispatchEvent(new Event('change', { bubbles: true })); })()");
  await waitFor("document.querySelector('[data-config=\"columns\"]').value === '2' && document.querySelector('[data-config=\"rows\"]').value === '5' && document.querySelectorAll('#preview-sheets .math-sheet').length === 1 && document.querySelectorAll('#preview-sheets .word-problem-diagram svg').length === 10");
  assert(await evaluate("getComputedStyle(document.querySelector('#preview-sheets .word-problem')).fontSize === '15px'"), "Two-column word problems should use the same 15px typography as one-column mode");
  const twoColumnLayout = await evaluate("(() => { const sheet = document.querySelector('#preview-sheets .math-sheet').getBoundingClientRect(); return [...document.querySelectorAll('#preview-sheets .word-problem')].map((problem) => { const box = problem.getBoundingClientRect(); return [box.left - sheet.left, box.top - sheet.top, box.width, box.height, getComputedStyle(problem).fontSize]; }); })()");
  await evaluate("(() => { const diagram = document.querySelector('[data-config=\"wordProblemDiagram\"]'); diagram.checked = false; diagram.dispatchEvent(new Event('change', { bubbles: true })); })()");
  await waitFor("document.querySelectorAll('#preview-sheets .word-problem-diagram').length === 0");
  assert(JSON.stringify(await evaluate("(() => { const sheet = document.querySelector('#preview-sheets .math-sheet').getBoundingClientRect(); return [...document.querySelectorAll('#preview-sheets .word-problem')].map((problem) => { const box = problem.getBoundingClientRect(); return [box.left - sheet.left, box.top - sheet.top, box.width, box.height, getComputedStyle(problem).fontSize]; }); })()")) === JSON.stringify(twoColumnLayout), "Closing diagram mode in two columns should not change layout");
  await evaluate("(() => { const answers = document.querySelector('[data-config=\"showAnswers\"]'); answers.checked = false; answers.dispatchEvent(new Event('change', { bubbles: true })); })()");
  await waitFor("document.querySelectorAll('#preview-sheets .word-problem-answer').length === 0");
  assert(JSON.stringify(await evaluate("(() => { const sheet = document.querySelector('#preview-sheets .math-sheet').getBoundingClientRect(); return [...document.querySelectorAll('#preview-sheets .word-problem')].map((problem) => { const box = problem.getBoundingClientRect(); return [box.left - sheet.left, box.top - sheet.top, box.width, box.height, getComputedStyle(problem).fontSize]; }); })()")) === JSON.stringify(twoColumnLayout), "Hiding answers in two columns should not change layout");
  await evaluate("(() => { const diagram = document.querySelector('[data-config=\"wordProblemDiagram\"]'); diagram.checked = true; diagram.dispatchEvent(new Event('change', { bubbles: true })); const answers = document.querySelector('[data-config=\"showAnswers\"]'); answers.checked = true; answers.dispatchEvent(new Event('change', { bubbles: true })); })()");
  await waitFor("document.querySelectorAll('#preview-sheets .word-problem-answer').length === 10 && document.querySelectorAll('#preview-sheets .word-problem-diagram svg').length === 10");
  assert(JSON.stringify(await evaluate("(() => { const sheet = document.querySelector('#preview-sheets .math-sheet').getBoundingClientRect(); return [...document.querySelectorAll('#preview-sheets .word-problem')].map((problem) => { const box = problem.getBoundingClientRect(); return [box.left - sheet.left, box.top - sheet.top, box.width, box.height, getComputedStyle(problem).fontSize]; }); })()")) === JSON.stringify(twoColumnLayout), "Opening answers and diagrams in two columns should not change layout");
  await evaluate("(() => { const count = document.querySelector('[data-config=\"count\"]'); count.value = '20'; count.dispatchEvent(new Event('change', { bubbles: true })); const columns = document.querySelector('[data-config=\"columns\"]'); columns.value = '2'; columns.dispatchEvent(new Event('change', { bubbles: true })); })()");
  await waitFor("document.querySelectorAll('#preview-sheets .word-problem').length === 20 && document.querySelector('[data-config=\"columns\"]').value === '2' && document.querySelector('[data-config=\"rows\"]').value === '10' && document.querySelectorAll('#preview-sheets .math-sheet').length === 1 && document.querySelectorAll('#preview-sheets .word-problem-diagram svg').length === 20");
  const twentyTwoColumnLayout = await evaluate("(() => { const sheet = document.querySelector('#preview-sheets .math-sheet').getBoundingClientRect(); return [...document.querySelectorAll('#preview-sheets .word-problem')].map((problem) => { const box = problem.getBoundingClientRect(); return [box.left - sheet.left, box.top - sheet.top, box.width, box.height, getComputedStyle(problem).fontSize]; }); })()");
  await evaluate("(() => { const diagram = document.querySelector('[data-config=\"wordProblemDiagram\"]'); diagram.checked = false; diagram.dispatchEvent(new Event('change', { bubbles: true })); })()");
  await waitFor("document.querySelectorAll('#preview-sheets .word-problem-diagram').length === 0");
  assert(JSON.stringify(await evaluate("(() => { const sheet = document.querySelector('#preview-sheets .math-sheet').getBoundingClientRect(); return [...document.querySelectorAll('#preview-sheets .word-problem')].map((problem) => { const box = problem.getBoundingClientRect(); return [box.left - sheet.left, box.top - sheet.top, box.width, box.height, getComputedStyle(problem).fontSize]; }); })()")) === JSON.stringify(twentyTwoColumnLayout), "Two columns by ten rows should keep the same layout when diagrams are hidden");
  await evaluate("(() => { const diagram = document.querySelector('[data-config=\"wordProblemDiagram\"]'); diagram.checked = true; diagram.dispatchEvent(new Event('change', { bubbles: true })); })()");
  await waitFor("document.querySelectorAll('#preview-sheets .word-problem-diagram svg').length === 20");
  assert(JSON.stringify(await evaluate("(() => { const sheet = document.querySelector('#preview-sheets .math-sheet').getBoundingClientRect(); return [...document.querySelectorAll('#preview-sheets .word-problem')].map((problem) => { const box = problem.getBoundingClientRect(); return [box.left - sheet.left, box.top - sheet.top, box.width, box.height, getComputedStyle(problem).fontSize]; }); })()")) === JSON.stringify(twentyTwoColumnLayout), "Two columns by ten rows should keep the same layout when diagrams are shown");
  await evaluate("(() => { const answers = document.querySelector('[data-config=\"showAnswers\"]'); answers.checked = false; answers.dispatchEvent(new Event('change', { bubbles: true })); })()");
  await waitFor("document.querySelectorAll('#preview-sheets .word-problem-answer').length === 0 && document.querySelectorAll('#preview-sheets .word-problem-diagram').length === 0");
  assert(JSON.stringify(await evaluate("(() => { const sheet = document.querySelector('#preview-sheets .math-sheet').getBoundingClientRect(); return [...document.querySelectorAll('#preview-sheets .word-problem')].map((problem) => { const box = problem.getBoundingClientRect(); return [box.left - sheet.left, box.top - sheet.top, box.width, box.height, getComputedStyle(problem).fontSize]; }); })()")) === JSON.stringify(twentyTwoColumnLayout), "Two columns by ten rows should keep the same layout when answers are hidden");

  await evaluate("location.hash = '#/create/math/add'");
  await waitFor("location.hash === '#/create/math/add-sub' && document.querySelectorAll('#preview-sheets .math-problem').length === 30");
  assert(await evaluate("document.querySelector('#preview-title').textContent.includes('加法') && document.querySelector('[data-config=\"columns\"]').value === '5' && document.querySelector('[data-config=\"rows\"]').value === '6'"), "Addition page should load its own default 5 by 6 layout");
  assert(await evaluate("[...document.querySelectorAll('[data-config=\"rows\"] option')].map((node) => Number(node.value)).join(',') === '4,5,6,7,8,9,10,12,14,16,18,20,21,22,23,24,25'"), "Existing row options should remain unchanged with 21 through 25 appended");
  assert(await evaluate("[...document.querySelectorAll('#preview-sheets .arithmetic-problem .problem-number')].every((node) => getComputedStyle(node).display === 'none')"), "Addition, subtraction, chain, multiplication, and division problems should hide their problem numbers");
  assert(await evaluate("[...document.querySelectorAll('input[name=\"mathPreset\"]')].map((node) => node.value + ':' + node.parentElement.textContent.trim()).join(',') === 'add:加法练习,sub:减法练习,mixed:加减混合' && document.querySelector('input[name=\"mathPreset\"][value=\"add\"]').checked"), "Merged arithmetic card should offer addition, subtraction, and mixed addition/subtraction choices");
  assert(await evaluate("document.querySelector('input[name=\"displayMode\"][value=\"horizontal\"]').checked && document.querySelectorAll('input[name=\"displayMode\"]').length === 2"), "Addition settings should offer horizontal and vertical formats");
  await evaluate("(() => { const node = document.querySelector('input[name=\"displayMode\"][value=\"vertical\"]'); node.checked = true; node.dispatchEvent(new Event('change', { bubbles: true })); })()");
  await waitFor("document.querySelectorAll('#preview-sheets .vertical-problem').length === 30 && document.querySelector('#preview-title').textContent === '20以内加法竖式练习'");
  assert(await evaluate("[...document.querySelectorAll('#preview-sheets .vertical-problem')].every((problem) => { const top = problem.querySelector('.vertical-top').getBoundingClientRect(); const bottom = problem.querySelector('.vertical-bottom').getBoundingClientRect(); const operator = problem.querySelector('.vertical-operator').getBoundingClientRect(); const rule = problem.querySelector('.vertical-rule').getBoundingClientRect(); const box = problem.getBoundingClientRect(); return Math.abs(top.right - bottom.right) < 1 && operator.right <= bottom.left + 1 && rule.width >= bottom.width - 1 && top.top >= box.top - 1 && rule.bottom <= box.bottom + 1; })"), "Vertical addition should right-align place values and keep each stack inside its row");
  await evaluate("(() => { const node = document.querySelector('[data-config=\"showAnswers\"]'); node.checked = true; node.dispatchEvent(new Event('change', { bubbles: true })); })()");
  await waitFor("[...document.querySelectorAll('#preview-sheets .vertical-result')].every((node) => node.textContent.trim() !== '')");
  assert(await evaluate("[...document.querySelectorAll('#preview-sheets .vertical-problem')].every((problem) => Number(problem.querySelector('.vertical-top').textContent) + Number(problem.querySelector('.vertical-bottom').textContent) === Number(problem.querySelector('.vertical-result').textContent))"), "Vertical addition answers should equal the sum of the operands");
  await evaluate("(() => { for (const [key, value] of [['count', '160'], ['columns', '8'], ['rows', '20']]) { const node = document.querySelector('[data-config=\"' + key + '\"]'); node.value = value; node.dispatchEvent(new Event('change', { bubbles: true })); } const size = document.querySelector('[data-config=\"fontScale\"]'); size.value = '200'; size.dispatchEvent(new Event('input', { bubbles: true })); })()");
  await waitFor("document.querySelectorAll('#preview-sheets .vertical-problem').length === 160");
  assert(await evaluate("(() => { const sheet = document.querySelector('#preview-sheets .math-sheet'); return sheet.scrollHeight <= sheet.clientHeight + 2 && [...document.querySelectorAll('#preview-sheets .vertical-problem')].every((problem) => { const box = problem.getBoundingClientRect(); const calc = problem.querySelector('.vertical-calc').getBoundingClientRect(); return calc.top >= box.top - 1 && calc.bottom <= box.bottom + 1; }); })()"), "High-density vertical sheets should stay inside the A4 page even at 200 percent text size");
  await evaluate("(() => { const vertical = document.querySelector('input[name=\"displayMode\"][value=\"horizontal\"]'); vertical.checked = true; vertical.dispatchEvent(new Event('change', { bubbles: true })); const answers = document.querySelector('[data-config=\"showAnswers\"]'); answers.checked = false; answers.dispatchEvent(new Event('change', { bubbles: true })); })()");
  await evaluate("(() => { for (const [key, value] of [['count', '30'], ['columns', '5'], ['rows', '6']]) { const node = document.querySelector('[data-config=\"' + key + '\"]'); node.value = value; node.dispatchEvent(new Event('change', { bubbles: true })); } const size = document.querySelector('[data-config=\"fontScale\"]'); size.value = '100'; size.dispatchEvent(new Event('input', { bubbles: true })); })()");
  await waitFor("document.querySelectorAll('#preview-sheets .vertical-problem').length === 0 && document.querySelectorAll('#preview-sheets .math-expression').length === 30");

  await evaluate("(() => { const preset = document.querySelector('input[name=\"mathPreset\"][value=\"sub\"]'); preset.checked = true; preset.dispatchEvent(new Event('change', { bubbles: true })); const vertical = document.querySelector('input[name=\"displayMode\"][value=\"vertical\"]'); vertical.checked = true; vertical.dispatchEvent(new Event('change', { bubbles: true })); const answers = document.querySelector('[data-config=\"showAnswers\"]'); answers.checked = true; answers.dispatchEvent(new Event('change', { bubbles: true })); })()");
  await waitFor("document.querySelectorAll('#preview-sheets .vertical-problem').length === 30 && document.querySelector('#preview-title').textContent === '20以内减法竖式练习'");
  assert(await evaluate("[...document.querySelectorAll('#preview-sheets .vertical-problem')].every((problem) => Number(problem.querySelector('.vertical-top').textContent) - Number(problem.querySelector('.vertical-bottom').textContent) === Number(problem.querySelector('.vertical-result').textContent) && problem.querySelector('.vertical-operator').textContent === '−')"), "Vertical subtraction should use minus signs and show correct differences");
  await evaluate("(() => { const preset = document.querySelector('input[name=\"mathPreset\"][value=\"mixed\"]'); preset.checked = true; preset.dispatchEvent(new Event('change', { bubbles: true })); })()");
  await waitFor("document.querySelector('#preview-title').textContent === '20以内加减混合竖式练习' && document.querySelectorAll('#preview-sheets .vertical-problem').length === 30");
  assert(await evaluate("(() => { const operators = new Set([...document.querySelectorAll('#preview-sheets .vertical-operator')].map((node) => node.textContent)); return operators.has('+') && operators.has('−') && [...document.querySelectorAll('#preview-sheets .vertical-problem')].every((problem) => { const top = Number(problem.querySelector('.vertical-top').textContent); const bottom = Number(problem.querySelector('.vertical-bottom').textContent); const operator = problem.querySelector('.vertical-operator').textContent; return (operator === '+' ? top + bottom : top - bottom) === Number(problem.querySelector('.vertical-result').textContent); }); })()"), "Mixed addition/subtraction option should generate both operators with correct vertical results");

  await evaluate("location.hash = '#/create/math/chain'");
  await waitFor("document.querySelectorAll('#preview-sheets .math-problem').length === 30");
  assert(await evaluate("document.querySelector('#preview-title').textContent.includes('连加')"), "Chain addition should be a dedicated page");
  assert(await evaluate("[...document.querySelectorAll('#preview-sheets .arithmetic-problem .problem-number')].every((node) => getComputedStyle(node).display === 'none')"), "Chain practice should hide problem numbers");
  assert(await evaluate("[...document.querySelectorAll('input[name=\"mathPreset\"]')].map((node) => node.value + ':' + node.parentElement.textContent.trim()).join(',') === 'chain-add:连加练习,chain-sub:连减练习,chain-mixed:加减混合练习' && document.querySelector('input[name=\"mathPreset\"][value=\"chain-add\"]').checked"), "Merged chain card should offer chain addition, chain subtraction, and mixed choices");
  assert(await evaluate("document.querySelectorAll('input[name=\"displayMode\"]').length === 0"), "Only addition and subtraction pages should show the vertical-format setting");
  assert(await evaluate("document.querySelector('#preview-sheets .math-problem').textContent.split('+').length === 3"), "Chain addition should contain two plus signs");
  await evaluate("(() => { const preset = document.querySelector('input[name=\"mathPreset\"][value=\"chain-sub\"]'); preset.checked = true; preset.dispatchEvent(new Event('change', { bubbles: true })); })()");
  await waitFor("document.querySelector('#preview-title').textContent === '20以内连减口算练习' && [...document.querySelectorAll('#preview-sheets .math-expression')].every((node) => node.textContent.split('−').length === 3)");
  await evaluate("(() => { const preset = document.querySelector('input[name=\"mathPreset\"][value=\"chain-mixed\"]'); preset.checked = true; preset.dispatchEvent(new Event('change', { bubbles: true })); })()");
  await waitFor("document.querySelector('#preview-title').textContent === '20以内加减混合运算练习' && document.querySelectorAll('#preview-sheets .math-problem').length === 30");
  assert(await evaluate("(() => { const expressions = [...document.querySelectorAll('#preview-sheets .math-expression')].map((node) => node.textContent); return expressions.every((text) => (text.match(/[+−]/g) || []).length === 2) && expressions.some((text) => text.includes('+')) && expressions.some((text) => text.includes('−')); })()"), "Chain mixed option should generate three-number expressions with both addition and subtraction");
  await evaluate("(() => { const preset = document.querySelector('input[name=\"mathPreset\"][value=\"chain-add\"]'); preset.checked = true; preset.dispatchEvent(new Event('change', { bubbles: true })); })()");
  await waitFor("document.querySelector('#preview-title').textContent === '20以内连加口算练习' && document.querySelectorAll('#preview-sheets .math-problem').length === 30");
  await evaluate(`(() => { const node = document.querySelector('[data-config="count"]'); node.value = '50'; node.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .math-problem').length === 50");
  assert(await evaluate("document.querySelector('[data-config=\"columns\"]').value === '5' && document.querySelector('[data-config=\"rows\"]').value === '10'"), "Selecting 50 questions should automatically apply 5 columns and 10 rows");
  await evaluate("(() => { const preset = document.querySelector('input[name=\"mathPreset\"][value=\"chain-mixed\"]'); preset.checked = true; preset.dispatchEvent(new Event('change', { bubbles: true })); })()");
  await waitFor("document.querySelector('#preview-title').textContent === '20以内加减混合运算练习' && document.querySelectorAll('#preview-sheets .math-problem').length === 50");
  await evaluate(`(() => { const size = document.querySelector('[data-config="fontScale"]'); size.value = '120'; size.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await waitFor("document.querySelector('[data-font-output]').textContent === '120%' && Math.abs(parseFloat(getComputedStyle(document.querySelector('#preview-sheets .math-problem')).fontSize) - 18) < 0.2 && document.querySelector('[data-config=\"columns\"]').value === '5' && document.querySelectorAll('#preview-sheets .math-sheet').length === 1");
  const answerLayoutBefore = await evaluate("(() => { const sheets = [...document.querySelectorAll('#preview-sheets .math-sheet')]; return [...document.querySelectorAll('#preview-sheets .arithmetic-problem')].map((problem) => { const box = problem.getBoundingClientRect(); const sheetBox = problem.closest('.math-sheet').getBoundingClientRect(); return [sheets.indexOf(problem.closest('.math-sheet')), box.left - sheetBox.left, box.top - sheetBox.top, box.width, box.height, getComputedStyle(problem).fontSize]; }); })()");
  await evaluate("(() => { const node = document.querySelector('[data-config=\"showAnswers\"]'); node.checked = true; node.dispatchEvent(new Event('change', { bubbles: true })); })()");
  await waitFor("document.querySelectorAll('#preview-sheets .answer').length === 50 && document.querySelector('[data-config=\"columns\"]').value === '5' && document.querySelectorAll('#preview-sheets .math-sheet').length === 1");
  const answerLayoutAfter = await evaluate("(() => { const sheets = [...document.querySelectorAll('#preview-sheets .math-sheet')]; return [...document.querySelectorAll('#preview-sheets .arithmetic-problem')].map((problem) => { const box = problem.getBoundingClientRect(); const sheetBox = problem.closest('.math-sheet').getBoundingClientRect(); return [sheets.indexOf(problem.closest('.math-sheet')), box.left - sheetBox.left, box.top - sheetBox.top, box.width, box.height, getComputedStyle(problem).fontSize]; }); })()");
  assert(JSON.stringify(answerLayoutAfter) === JSON.stringify(answerLayoutBefore), "Showing answers must not change columns, rows, pages, font size, or problem positions");
  assert(await evaluate("[...document.querySelectorAll('#preview-sheets .arithmetic-problem')].every((problem) => { const expression = problem.querySelector('.math-expression').getBoundingClientRect(); const answer = problem.querySelector('.answer').getBoundingClientRect(); const box = problem.getBoundingClientRect(); const fontSize = parseFloat(getComputedStyle(problem).fontSize); const gap = answer.left - expression.right; return getComputedStyle(problem.querySelector('.problem-number')).display === 'none' && gap >= 0 && gap <= fontSize * 0.5 && answer.right <= box.right + 26 && expression.height <= fontSize * 1.5; })"), "Answers should appear directly after the equals sign without wrapping or overlapping the next column");
  await evaluate("(() => { const node = document.querySelector('[data-config=\"showAnswers\"]'); node.checked = false; node.dispatchEvent(new Event('change', { bubbles: true })); })()");
  await waitFor("document.querySelectorAll('#preview-sheets .answer').length === 0 && document.querySelector('[data-config=\"columns\"]').value === '5' && document.querySelectorAll('#preview-sheets .math-sheet').length === 1");
  await evaluate(`(() => { const size = document.querySelector('[data-config="fontScale"]'); size.value = '130'; size.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await waitFor("Math.abs(parseFloat(getComputedStyle(document.querySelector('#preview-sheets .math-problem')).fontSize) - 19.5) < 0.2 && [...document.querySelectorAll('#preview-sheets .math-expression')].every((node) => node.getBoundingClientRect().height <= parseFloat(getComputedStyle(node).fontSize) * 1.5)");
  assert(await evaluate("[...document.querySelectorAll('#preview-sheets .arithmetic-problem')].every((problem) => { const expression = problem.querySelector('.math-expression').getBoundingClientRect(); const box = problem.getBoundingClientRect(); return getComputedStyle(problem.querySelector('.problem-number')).display === 'none' && expression.left >= box.left - 1 && expression.right <= box.right + 1; })"), "At 130 percent text size, hidden problem numbers should leave single-line expressions inside their cells");
  await evaluate(`(() => { const size = document.querySelector('[data-config="fontScale"]'); size.value = '140'; size.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await waitFor("document.querySelector('[data-font-output]').textContent === '140%' && Math.abs(parseFloat(getComputedStyle(document.querySelector('#preview-sheets .math-problem')).fontSize) - 25.2) < 0.2 && document.querySelector('[data-config=\"columns\"]').value === '3' && document.querySelectorAll('#preview-sheets .math-sheet').length === 2 && [...document.querySelectorAll('#preview-sheets .math-expression')].every((node) => node.getBoundingClientRect().height <= parseFloat(getComputedStyle(node).fontSize) * 1.5)");
  await evaluate("(() => { const node = document.querySelector('[data-config=\"showAnswers\"]'); node.checked = true; node.dispatchEvent(new Event('change', { bubbles: true })); })()");
  await waitFor("document.querySelectorAll('#preview-sheets .answer').length === 50 && document.querySelector('[data-config=\"columns\"]').value === '3' && document.querySelectorAll('#preview-sheets .math-sheet').length === 2 && [...document.querySelectorAll('#preview-sheets .math-expression')].every((node) => node.getBoundingClientRect().height <= parseFloat(getComputedStyle(node).fontSize) * 1.5)");
  assert(await evaluate("[...document.querySelectorAll('#preview-sheets .arithmetic-problem')].every((problem) => { const expression = problem.querySelector('.math-expression').getBoundingClientRect(); const answer = problem.querySelector('.answer').getBoundingClientRect(); const box = problem.getBoundingClientRect(); return answer.left >= expression.right && answer.right <= box.right + 1; })"), "At 140 percent with answers, chain mixed should use three columns and keep every expression on one line");
  await evaluate("(() => { const node = document.querySelector('[data-config=\"showAnswers\"]'); node.checked = false; node.dispatchEvent(new Event('change', { bubbles: true })); })()");
  await waitFor("document.querySelectorAll('#preview-sheets .answer').length === 0 && document.querySelector('[data-config=\"columns\"]').value === '3' && document.querySelectorAll('#preview-sheets .math-sheet').length === 2");
  await evaluate(`(() => { const size = document.querySelector('[data-config="fontScale"]'); size.value = '150'; size.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await waitFor("document.querySelector('[data-font-output]').textContent === '150%' && document.querySelector('[data-config=\"columns\"]').value === '3' && document.querySelector('[data-config=\"rows\"]').value === '10' && document.querySelectorAll('#preview-sheets .math-sheet').length === 2 && [...document.querySelectorAll('#preview-sheets .math-expression')].every((node) => node.getBoundingClientRect().height <= parseFloat(getComputedStyle(node).fontSize) * 1.5)");
  assert(await evaluate("document.querySelectorAll('#preview-sheets .math-problem').length === 50"), "Above 140 percent text size should reduce columns and increase pages while keeping every expression on one line");
  await evaluate(`(() => { const node = document.querySelector('[data-config="showAnswers"]'); node.checked = true; node.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .answer').length === 50 && document.querySelector('[data-config=\"columns\"]').value === '3' && document.querySelectorAll('#preview-sheets .math-sheet').length === 2 && [...document.querySelectorAll('#preview-sheets .math-expression')].every((node) => node.getBoundingClientRect().height <= parseFloat(getComputedStyle(node).fontSize) * 1.5)");
  assert(await evaluate("[...document.querySelectorAll('#preview-sheets .arithmetic-problem')].every((problem) => { const expression = problem.querySelector('.math-expression').getBoundingClientRect(); const answer = problem.querySelector('.answer').getBoundingClientRect(); const box = problem.getBoundingClientRect(); return answer.left >= expression.right && answer.right <= box.right + 1; })"), "Showing answers at 150 percent should keep the existing three-column layout and place answers after the equals sign");
  await evaluate(`(() => { const node = document.querySelector('[data-config="title"]'); node.value = '浏览器冒烟测试'; node.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await waitFor("document.querySelector('#preview-title').textContent === '浏览器冒烟测试'");
  await evaluate(`(() => { const size = document.querySelector('[data-config="fontScale"]'); size.value = '180'; size.dispatchEvent(new Event('input', { bubbles: true })); const weight = document.querySelector('[data-config="fontWeight"]'); weight.value = 'bold'; weight.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor("document.querySelector('[data-font-output]').textContent === '180%'");
  assert(await evaluate("document.querySelector('[data-config=\"fontScale\"]').min === '60' && document.querySelector('[data-config=\"fontScale\"]').max === '200'"), "Font size control should offer 60 to 200 percent range");
  await waitFor("parseFloat(getComputedStyle(document.querySelector('#preview-sheets .math-problem')).fontSize) > 25 && getComputedStyle(document.querySelector('#preview-sheets .math-problem')).fontWeight === '700'");
  await waitFor("document.querySelector('[data-config=\"columns\"]').value === '2' && document.querySelectorAll('#preview-sheets .math-sheet').length === 3");
  assert(await evaluate("[...document.querySelectorAll('#preview-sheets .arithmetic-problem')].every((problem) => { const expression = problem.querySelector('.math-expression').getBoundingClientRect(); const answer = problem.querySelector('.answer').getBoundingClientRect(); const box = problem.getBoundingClientRect(); return getComputedStyle(problem.querySelector('.problem-number')).display === 'none' && expression.height <= parseFloat(getComputedStyle(problem).fontSize) * 1.5 && expression.left >= box.left - 1 && answer.left >= expression.right && answer.right <= box.right + 1 && expression.bottom <= box.bottom + 1; })"), "Changing font size above 140 percent should keep expressions and answers inside each cell");
  await evaluate("document.querySelector('[data-action=\"save\"]').click()");
  const savedCount = await evaluate("JSON.parse(localStorage.getItem('xiaoyin-practice-history-v1')).length");
  assert(savedCount === 1, "Saving a worksheet should create one history item");

  await evaluate("location.hash = '#/history'");
  await waitFor("document.querySelector('.history-card')");
  assert(await evaluate("document.querySelectorAll('.history-card').length") === 1, "History page should render the saved item");
  await evaluate("document.querySelector('[data-action=\"restore-history\"]').click()");
  await waitFor("document.querySelector('#preview-title') && document.querySelector('#preview-title').textContent === '浏览器冒烟测试'");
  assert(await evaluate("location.hash === '#/create/math/chain'"), "Restoring math history should reopen the merged chain card");
  assert(await evaluate("document.querySelectorAll('#preview-sheets .math-problem').length") === 50, "Restored configuration should reproduce 50 problems");
  assert(await evaluate("document.querySelector('[data-config=\"fontScale\"]').value === '180' && document.querySelector('[data-config=\"fontWeight\"]').value === 'bold'"), "Restored configuration should keep the 180% font scale and bold weight");
  assert(await evaluate("parseFloat(getComputedStyle(document.querySelector('#preview-sheets .math-problem')).fontSize) > 25 && getComputedStyle(document.querySelector('#preview-sheets .math-problem')).fontWeight === '700'"), "Restored preview should keep enlarged bold text");
  const quotaSave = await evaluate(`(() => { const storageKey = 'xiaoyin-practice-history-v1'; const original = Storage.prototype.setItem; Storage.prototype.setItem = function (key, value) { if (key === storageKey && JSON.parse(value).length > 1) throw new DOMException('quota', 'QuotaExceededError'); return original.call(this, key, value); }; document.querySelector('[data-action="save"]').click(); Storage.prototype.setItem = original; return { stored: JSON.parse(localStorage.getItem(storageKey)).length, toast: document.querySelector('#toast').textContent }; })()`);
  assert(quotaSave.stored === 1 && quotaSave.toast.includes("移除最旧记录"), "Quota failure should trim the oldest history entry and retry persistence");
  await evaluate(`(() => { const answers = document.querySelector('[data-config="showAnswers"]'); answers.checked = false; answers.dispatchEvent(new Event('change', { bubbles: true })); const size = document.querySelector('[data-config="fontScale"]'); size.value = '100'; size.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await waitFor("document.querySelector('[data-font-output]').textContent === '100%' && document.querySelector('[data-config=\"columns\"]').value === '5' && document.querySelector('[data-config=\"rows\"]').value === '10'");
  await evaluate(`(() => { for (const [key, value] of [['columns', '2'], ['rows', '25']]) { const node = document.querySelector('[data-config="' + key + '"]'); node.value = value; node.dispatchEvent(new Event('change', { bubbles: true })); } })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .math-sheet').length === 1 && document.querySelectorAll('#preview-sheets .math-problem').length === 50");
  assert(await evaluate("document.querySelector('[data-config=\"columns\"]').value === '2' && document.querySelector('[data-config=\"rows\"]').value === '25' && document.querySelector('#preview-sheets .math-sheet').scrollHeight <= document.querySelector('#preview-sheets .math-sheet').clientHeight + 2"), "Two columns by 25 rows should fit 50 problems on one A4 page");
  await evaluate(`(() => { const count = document.querySelector('[data-config="count"]'); count.value = '200'; count.dispatchEvent(new Event('change', { bubbles: true })); for (const [key, value] of [['columns', '8'], ['rows', '25']]) { const node = document.querySelector('[data-config="' + key + '"]'); node.value = value; node.dispatchEvent(new Event('change', { bubbles: true })); } })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .math-sheet').length === 1 && document.querySelectorAll('#preview-sheets .math-problem').length === 200 && document.querySelector('[data-config=\"rows\"]').value === '25'");
  assert(await evaluate("document.querySelector('#preview-sheets .math-grid').scrollWidth <= document.querySelector('#preview-sheets .math-grid').clientWidth + 2"), "High-density math columns should stay inside the A4 page");
  assert(await evaluate("document.querySelector('#preview-sheets .math-sheet').scrollHeight <= document.querySelector('#preview-sheets .math-sheet').clientHeight + 2"), "High-density math rows should stay inside the A4 page");

  for (const slug of ["mul", "div"]) {
    await evaluate(`location.hash = '#/create/math/${slug}'`);
    await waitFor("document.querySelectorAll('#preview-sheets .math-problem').length === 30");
    assert(await evaluate("[...document.querySelectorAll('#preview-sheets .arithmetic-problem .problem-number')].every((node) => getComputedStyle(node).display === 'none')"), "Multiplication and division pages should hide problem numbers");
  }

  await evaluate("location.hash = '#/create/math/clock-read'");
  await waitFor("document.querySelectorAll('#preview-sheets .clock-svg').length === 30");
  assert(await evaluate("getComputedStyle(document.querySelector('.clock-problem .problem-number')).display !== 'none'"), "Clock practice should keep problem numbers visible");
  assert(await evaluate("document.querySelector('#preview-title').textContent === '认识钟表练习' && document.querySelector('[data-config=\"columns\"]').value === '4' && document.querySelector('[data-config=\"rows\"]').value === '8'"), "Clock page should load its own 4 by 8 auto layout");
  await evaluate(`(() => { const count = document.querySelector('[data-config="count"]'); count.value = '50'; count.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .clock-svg').length === 50");
  assert(await evaluate("document.querySelector('[data-config=\"columns\"]').value === '4' && document.querySelector('[data-config=\"rows\"]').value === '14'"), "Selecting 50 clock questions should automatically apply 4 columns and 14 rows");
  await evaluate(`(() => { const count = document.querySelector('[data-config="count"]'); count.value = '20'; count.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .clock-svg').length === 20");
  assert(await evaluate("document.querySelector('[data-config=\"columns\"]').value === '4' && document.querySelector('[data-config=\"rows\"]').value === '5'"), "Selecting 20 clock questions should automatically apply 4 columns and 5 rows");
  assert(await evaluate("document.querySelector('#preview-sheets .math-sheet').scrollHeight <= document.querySelector('#preview-sheets .math-sheet').clientHeight + 2"), "Clock worksheets should stay inside the A4 page");

  await evaluate("location.hash = '#/create/math/time-convert'");
  await waitFor("document.querySelectorAll('#preview-sheets .conversion-problem').length === 30");
  await evaluate(`(() => { const level = document.querySelector('[data-config="timeLevel"]'); level.value = 'advanced'; level.dispatchEvent(new Event('change', { bubbles: true })); const count = document.querySelector('[data-config="count"]'); count.value = '50'; count.dispatchEvent(new Event('change', { bubbles: true })); const answers = document.querySelector('[data-config="showAnswers"]'); answers.checked = false; answers.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor("document.querySelector('#preview-title').textContent === '时间单位换算练习'");
  await waitFor("document.querySelectorAll('#preview-sheets .conversion-problem').length === 50");
  assert(await evaluate("document.querySelectorAll('#preview-sheets .conversion-slot').length >= 50"), "Time conversion worksheet should include answer slots");
  assert(await evaluate("[...document.querySelectorAll('#preview-sheets .conversion-expression')].every((node) => /[天时分秒]$/.test(node.textContent.replace(/\\s/g, '')))"), "Every conversion bracket should be followed by a unit");
  assert(await evaluate("document.querySelector('[data-config=\"columns\"]').value === '3' && document.querySelector('[data-config=\"rows\"]').value === '18'"), "50 time-conversion questions should use the automatic 3 by 18 layout");
  assert(await evaluate("Math.max(...[...document.querySelectorAll('#preview-sheets .conversion-expression')].map((node) => node.getBoundingClientRect().height / parseFloat(getComputedStyle(node.closest('.math-problem')).fontSize))) <= 1.7"), "Time conversion expressions should stay on one line");
  await evaluate(`(() => { const count = document.querySelector('[data-config="count"]'); count.value = '30'; count.dispatchEvent(new Event('change', { bubbles: true })); const columns = document.querySelector('[data-config="columns"]'); columns.value = '4'; columns.dispatchEvent(new Event('change', { bubbles: true })); const rows = document.querySelector('[data-config="rows"]'); rows.value = '10'; rows.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .conversion-problem').length === 30");
  assert(await evaluate("(() => { const numbers = [...document.querySelectorAll('#preview-sheets .conversion-problem .problem-number')].map((node) => Number.parseInt(node.textContent, 10)); return numbers.every((value, index) => value === index + 1); })()"), "Conversion question numbers should remain in strict row-major order");
  assert(await evaluate("(() => [...document.querySelectorAll('#preview-sheets .conversion-problem')].every((problem) => { const number = problem.querySelector('.problem-number').getBoundingClientRect(); const box = problem.getBoundingClientRect(); return Math.abs(number.top + number.height / 2 - box.top - box.height / 2) <= 2; }))()"), "Conversion question numbers should stay vertically aligned with their questions");
  assert(await evaluate("Math.max(...[...document.querySelectorAll('#preview-sheets .conversion-expression')].map((node) => node.getBoundingClientRect().height / parseFloat(getComputedStyle(node.closest('.math-problem')).fontSize))) <= 1.7"), "Manually selected 4-column conversion layout should keep expressions on one line");

  await evaluate("location.hash = '#/create/chinese'");
  await waitFor("document.querySelectorAll('.math-type-card').length === 7");
  assert(await evaluate("[...document.querySelectorAll('.math-type-card h2')].map((node) => node.textContent).join(',') === '基础汉字字帖,自然与季节字帖,数字与方位字帖,常用双字词字帖,看拼音写字,看图写话（一年级）,自定义字帖'"), "Chinese hub should list seven independent worksheet pages including pinyin writing");
  await evaluate("location.hash = '#/create/chinese/nature'");
  await waitFor("document.querySelectorAll('#preview-sheets .char-row').length === 8");
  assert(await evaluate("document.querySelector('#preview-title').textContent === '自然与季节字帖' && document.querySelector('[data-config=\"content\"]').value.includes('春')"), "Nature page should load its own default Chinese content");
  await evaluate(`(() => { const node = document.querySelector('[data-config="fontScale"]'); node.value = '140'; node.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await waitFor("parseFloat(getComputedStyle(document.querySelector('#preview-sheets .cell-char')).fontSize) > 45");
  await evaluate(`(() => { const node = document.querySelector('input[name="gridStyle"][value="mi"]'); node.checked = true; node.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .chinese-row.mi').length === 8");
  await evaluate(`(() => { const node = document.querySelector('[data-config="printLayout"]'); node.value = 'booklet32'; node.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .booklet-spread-sheet').length === 2");
  assert(await evaluate("document.querySelectorAll('#preview-sheets .booklet-page:not(.booklet-blank-slot)').length === 4 && document.querySelectorAll('#preview-sheets .booklet-cover').length === 1 && document.querySelectorAll('#preview-sheets .booklet-copy-page').length === 3 && document.querySelectorAll('#preview-sheets .booklet-blank-grid').length === 0 && document.querySelectorAll('#preview-sheets .booklet-blank-slot').length === 0 && document.querySelectorAll('#preview-sheets .booklet-copy-page .char-row').length === 8"), "Double-sided booklet with a cover should create three balanced practice pages after the cover and fill all four page positions");
  assert(await evaluate("document.querySelectorAll('#preview-sheets .booklet-page-header .booklet-page-number').length === 0 && [...document.querySelectorAll('#preview-sheets .booklet-page-number-below')].map((node) => node.textContent).sort().join(',') === '02,03,04' && [...document.querySelectorAll('#preview-sheets .booklet-page-number-below')].every((number) => { const box = number.getBoundingClientRect(); const page = number.closest('.booklet-page').getBoundingClientRect(); const footer = number.closest('.booklet-page').querySelector('.booklet-page-footer').getBoundingClientRect(); const bottomGapMm = (page.bottom - box.bottom) / 96 * 25.4; return box.top >= footer.bottom && Math.abs((box.left + box.right) / 2 - (page.left + page.right) / 2) < 1 && Math.abs(bottomGapMm - 2) < 0.5; })"), "Booklet page index should match the A4 layout with a centered index 2 millimetres above the bottom edge");
  assert(await evaluate("(() => { const footers = [...document.querySelectorAll('#preview-sheets .booklet-page-footer')]; return footers.length === 3 && footers.every((footer) => { const page = footer.closest('.booklet-page').getBoundingClientRect(); const box = footer.getBoundingClientRect(); return footer.children.length === 2 && footer.children[0].textContent === '小印练习 · 可自由打印使用' && /^第 \\d+ \\/ 4 页$/.test(footer.children[1].textContent) && getComputedStyle(footer).display === 'flex' && box.left >= page.left - 1 && box.right <= page.right + 1 && box.bottom < page.bottom - 1 && box.top > page.top + page.height * 0.85; }); })()"), "Booklet footer should match A4 with two aligned sections and remain fully inside the mini page");
  assert(await evaluate("[...document.querySelectorAll('#preview-sheets .booklet-page-footer')].every((footer) => getComputedStyle(footer).color === 'rgb(79, 90, 84)' && getComputedStyle(footer).fontWeight === '600')"), "Booklet footer text should use a dark print-safe color and stronger weight");
  assert(await evaluate("[...document.querySelectorAll('#preview-sheets .booklet-page:not(.booklet-blank-slot)')].every((page) => page.scrollHeight <= page.clientHeight + 2)"), "Every visible copybook booklet page should fit inside the 130 by 185 millimetre frame");
  assert(await evaluate("(() => { const page = document.querySelector('#preview-sheets .booklet-page'); const width = page.getBoundingClientRect().width / 96 * 25.4; const height = page.getBoundingClientRect().height / 96 * 25.4; return Math.abs(width - 130) < 2 && Math.abs(height - 185) < 2; })()"), "Booklet mini page should match the 130 by 185 millimetre exercise-book size");
  assert(await evaluate("document.querySelector('#dynamic-print-page').textContent.includes('A4 landscape')"), "Booklet mode should switch print output to A4 landscape spreads");
  assert(await evaluate("[...document.querySelectorAll('#preview-sheets .booklet-spread-caption')].map((node) => node.textContent).every((text, index) => text.includes(index % 2 === 0 ? '正面' : '反面'))"), "Double-sided booklet should order each sheet as front and back sides");
  await evaluate(`(() => { const node = document.querySelector('[data-config="bookletDuplex"]'); node.value = 'single'; node.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .booklet-spread-sheet.single-sided').length === 1");
  assert(await evaluate("[...document.querySelectorAll('#preview-sheets .booklet-spread-caption')].every((node) => node.textContent.includes('单面')) && document.querySelectorAll('#preview-sheets .booklet-page:not(.booklet-blank-slot)').length === 2 && document.querySelectorAll('#preview-sheets .booklet-blank-slot').length === 0"), "Single-sided booklet should display only the two real pages without filler pages");
  const singleBookletPdf = Buffer.from((await send("Page.printToPDF", { printBackground: true, preferCSSPageSize: true })).data, "base64").toString("latin1");
  assert((singleBookletPdf.match(/\/Type\s*\/Page\b/g) || []).length === 1, "Single-sided booklet print should contain exactly one A4 sheet without a trailing blank page");
  await evaluate(`(() => { const node = document.querySelector('[data-config="bookletCover"]'); node.checked = false; node.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .booklet-cover').length === 0");
  assert(await evaluate("document.querySelectorAll('#preview-sheets .booklet-page:not(.booklet-blank-slot)').length === 2 && document.querySelectorAll('#preview-sheets .booklet-copy-page').length === 2 && document.querySelectorAll('#preview-sheets .booklet-copy-page .char-row').length === 8 && [...document.querySelectorAll('#preview-sheets .booklet-copy-page')].every((page) => page.querySelectorAll('.char-row').length === 4) && document.querySelectorAll('#preview-sheets .booklet-blank-slot').length === 0"), "Without a cover, copybook content should split into two balanced real pages that exactly fill one single-sided A4 sheet");
  await evaluate(`(() => { const node = document.querySelector('[data-config="printLayout"]'); node.value = 'standard'; node.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .sheet-page').length === 2");

  await evaluate("location.hash = '#/create/chinese/pinyin-writing'");
  await waitFor("document.querySelector('#preview-title').textContent === '看拼音写字' && document.querySelectorAll('#preview-sheets .pinyin-tian-grid').length === 1");
  assert(await evaluate("(() => { const sheet = document.querySelector('#preview-sheets .pinyin-writing-sheet'); const grid = sheet.querySelector('.pinyin-tian-grid'); const pair = grid.querySelector('.pinyin-tian-pair'); const prompt = pair.querySelector('.pinyin-tian-prompt'); const cell = pair.querySelector('.grid-cell'); const mm = 25.4 / 96; return grid.querySelectorAll('.pinyin-tian-pair').length === 143 && grid.querySelectorAll('.pinyin-tian-pair:not(.is-placeholder)').length === 26 && prompt.textContent === 'tiān' && Math.abs(pair.getBoundingClientRect().width * mm - 14) < 0.1 && Math.abs(pair.getBoundingClientRect().height * mm - 22) < 0.1 && Math.abs(prompt.getBoundingClientRect().height * mm - 8) < 0.1 && Math.abs(cell.getBoundingClientRect().height * mm - 14) < 0.1 && getComputedStyle(grid).gridTemplateColumns.split(' ').length === 13 && getComputedStyle(grid).gridTemplateRows.split(' ').length === 11 && sheet.querySelectorAll('.pinyin-answer').length === 0 && sheet.scrollHeight <= sheet.clientHeight + 2; })()"), "Tianzi writing should render 14 by 14 millimetre squares with 8 by 14 millimetre pinyin bars across 13 columns and 11 rows");
  assert(await evaluate("[...document.querySelectorAll('input[name=\"gridStyle\"]')].map((node) => node.value + ':' + node.parentElement.textContent.trim()).join(',') === 'tian:田字格,mi:米字格,square:方格,paren:括号格'"), "Pinyin writing should offer the parentheses grid style");
  await evaluate(`(() => { const node = document.querySelector('input[name="gridStyle"][value="paren"]'); node.checked = true; node.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .pinyin-paren-grid').length === 1");
  assert(await evaluate("(() => { const grid = document.querySelector('#preview-sheets .pinyin-paren-grid'); const items = [...grid.querySelectorAll('.pinyin-paren-item')]; const row = grid.querySelector('.pinyin-paren-row'); return getComputedStyle(row).gridTemplateColumns.split(' ').length === 6 && items.length === 48 && items.filter((item) => !item.classList.contains('is-placeholder')).length === 16 && items.every((item) => item.querySelector('.pinyin-paren-line').textContent.includes('（') && item.querySelector('.pinyin-paren-line').textContent.includes('）')) && document.querySelector('#preview-sheets .pinyin-writing-sheet').scrollHeight <= document.querySelector('#preview-sheets .pinyin-writing-sheet').clientHeight + 2; })()"), "Parentheses grid should show six pinyin-and-parentheses items per row and fill the page");
  await evaluate(`(() => { const node = document.querySelector('[data-config="parenSize"]'); node.value = '22'; node.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor("document.querySelector('#preview-sheets .pinyin-paren-grid').style.getPropertyValue('--pinyin-paren-answer-unit') === '6.36mm'");
  assert(await evaluate("(() => { const grid = document.querySelector('#preview-sheets .pinyin-paren-grid'); const item = grid.querySelector('.pinyin-paren-item'); const style = getComputedStyle(item.querySelector('.pinyin-paren-line')); return grid.style.getPropertyValue('--pinyin-paren-height') === '18.00mm' && Math.abs(parseFloat(style.height) / 96 * 25.4 - 18) < 0.2 && style.fontSize === '22px'; })()"), "Parentheses size control should change only the writing width while keeping the original 18 millimetre height and bracket font");
  await evaluate(`(() => { const layout = document.querySelector('[data-config="printLayout"]'); layout.value = 'booklet32'; layout.dispatchEvent(new Event('change', { bubbles: true })); const size = document.querySelector('[data-config="parenSize"]'); size.value = '18'; size.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .booklet-pinyin-paren-grid').length === 3 && document.querySelector('#preview-sheets .booklet-pinyin-paren-grid').style.getPropertyValue('--pinyin-paren-height') === '13.00mm'");
  assert(await evaluate("(() => { const grid = document.querySelector('#preview-sheets .booklet-pinyin-paren-grid'); return grid.querySelectorAll('.pinyin-paren-item').length === 32 && getComputedStyle(grid.querySelector('.pinyin-paren-prompt')).fontSize === '11px' && getComputedStyle(grid.querySelector('.pinyin-paren-line')).fontSize === '16px'; })()"), "Booklet parentheses should keep a fixed 13 millimetre height with larger pinyin prompts and smaller bracket glyphs");
  await evaluate(`(() => { const size = document.querySelector('[data-config="parenSize"]'); size.value = '24'; size.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor("document.querySelector('#preview-sheets .booklet-pinyin-paren-grid').style.getPropertyValue('--pinyin-paren-answer-unit') === '6.93mm'");
  assert(await evaluate("(() => { const grid = document.querySelector('#preview-sheets .booklet-pinyin-paren-grid'); return grid.style.getPropertyValue('--pinyin-paren-height') === '13.00mm' && grid.querySelectorAll('.pinyin-paren-item').length === 32; })()"), "A large booklet parentheses size should widen only the answer area while keeping 13 millimetre height and row count");
  await evaluate(`(() => { const scale = document.querySelector('[data-config="fontScale"]'); scale.value = '160'; scale.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await waitFor("document.querySelector('#preview-sheets .booklet-pinyin-paren-grid').style.getPropertyValue('--pinyin-paren-height') === '13.00mm' && document.querySelector('#preview-sheets .booklet-pinyin-paren-grid').querySelectorAll('.pinyin-paren-item').length === 28");
  assert(await evaluate("Math.abs(document.querySelector('#preview-sheets .booklet-pinyin-paren-grid .pinyin-paren-line').getBoundingClientRect().height / 96 * 25.4 - 13) < 0.2"), "Booklet parentheses height should stay 13 millimetres when the font size changes");
  await evaluate(`(() => { const scale = document.querySelector('[data-config="fontScale"]'); scale.value = '100'; scale.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await waitFor("document.querySelector('#preview-sheets .booklet-pinyin-paren-grid').style.getPropertyValue('--pinyin-paren-height') === '13.00mm' && document.querySelector('#preview-sheets .booklet-pinyin-paren-grid').querySelectorAll('.pinyin-paren-item').length === 32");
  await evaluate(`(() => { const layout = document.querySelector('[data-config="printLayout"]'); layout.value = 'standard'; layout.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .pinyin-paren-grid').length === 1 && document.querySelector('#preview-sheets .booklet-pinyin-paren-grid') === null");
  await evaluate(`(() => { const node = document.querySelector('input[name="gridStyle"][value="tian"]'); node.checked = true; node.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .pinyin-tian-grid').length === 1 && document.querySelector('#preview-sheets .pinyin-paren-grid') === null");
  await evaluate(`(() => { for (const key of ['showAnswer', 'showWord']) { const node = document.querySelector('[data-config="' + key + '"]'); node.checked = true; node.dispatchEvent(new Event('change', { bubbles: true })); } })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .pinyin-answer').length === 26 && document.querySelectorAll('#preview-sheets .pinyin-tian-hint').length === 16");
  assert(await evaluate("[...document.querySelectorAll('#preview-sheets .pinyin-tian-hint')].some((node) => node.textContent.includes('一起学习、玩耍的人'))"), "Pinyin writing should offer optional hint and answer display");
  await evaluate(`(() => { const layout = document.querySelector('[data-config="printLayout"]'); layout.value = 'booklet32'; layout.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .booklet-pinyin-tian-page').length === 3");
  assert(await evaluate("(() => { const pages = [...document.querySelectorAll('#preview-sheets .booklet-pinyin-tian-page')]; const firstGrid = pages[0].querySelector('.booklet-pinyin-tian-grid'); const pair = firstGrid.querySelector('.pinyin-tian-pair'); const prompt = pair.querySelector('.pinyin-tian-prompt'); const mm = 25.4 / 96; return pages.every((page) => page.querySelectorAll('.pinyin-tian-pair').length === 56 && page.scrollHeight <= page.clientHeight + 2 && page.querySelector('.booklet-pinyin-tian-grid').getBoundingClientRect().bottom <= page.querySelector('.booklet-page-footer').getBoundingClientRect().top + 1) && document.querySelectorAll('#preview-sheets .booklet-pinyin-tian-page .pinyin-tian-pair:not(.is-placeholder)').length === 26 && getComputedStyle(firstGrid).gridTemplateColumns.split(' ').length === 8 && getComputedStyle(firstGrid).gridTemplateRows.split(' ').length === 7 && Math.abs(pair.getBoundingClientRect().width * mm - 14) < 0.1 && Math.abs(pair.getBoundingClientRect().height * mm - 22) < 0.1 && Math.abs(prompt.getBoundingClientRect().height * mm - 8) < 0.1; })()"), "Booklet Tianzi writing should use 14 by 14 millimetre cells and 8 by 14 millimetre pinyin bars across 8 columns and 7 rows");

  await evaluate("location.hash = '#/create/chinese/pinyin-writing-custom'");
  // 上一段用例与本段现在共用同一个类型状态桶，先把开关与版式复位，避免上一段的答案/提示/小册子状态泄漏。
  await evaluate(`(() => { for (const key of ['showAnswer', 'showWord']) { const node = document.querySelector('[data-config="' + key + '"]'); if (node && node.checked) { node.checked = false; node.dispatchEvent(new Event('change', { bubbles: true })); } } const layout = document.querySelector('[data-config="printLayout"]'); if (layout) { layout.value = 'standard'; layout.dispatchEvent(new Event('change', { bubbles: true })); } const size = document.querySelector('[data-config="parenSize"]'); if (size) { size.value = '18'; size.dispatchEvent(new Event('change', { bubbles: true })); } })()`);
  await waitFor("document.querySelector('#preview-title').textContent === '看拼音写字' && document.querySelector('[data-config=\"content\"]') !== null");
  await evaluate(`(() => { const node = document.querySelector('[data-config="content"]'); node.value = '朋友|peng you|一起学习、玩耍的人\\n学校|xue2 xiao4|学习的地方\\n苹果||水果'; node.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .pinyin-tian-pair:not(.is-placeholder)').length === 6");
  assert(await evaluate("[...document.querySelectorAll('#preview-sheets .pinyin-tian-pair:not(.is-placeholder) .pinyin-tian-prompt')].map((node) => node.textContent).join(' ') === 'péng you xué xiào píng guǒ' && document.querySelectorAll('#preview-sheets .pinyin-tian-pair').length === 143 && document.querySelectorAll('#preview-sheets .pinyin-answer').length === 0"), "Custom pinyin writing should auto-add tones and fill the remaining Tianzi grid with blank pinyin cells");
  await evaluate(`(() => { const node = document.querySelector('[data-config="showAnswer"]'); node.checked = true; node.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .pinyin-answer').length === 6");
  await evaluate(`(() => { const node = document.querySelector('[data-config="content"]'); node.value = '苹果\\n朋友 peng you\\nzhong1li4 feng1yue4'; node.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .pinyin-tian-pair:not(.is-placeholder)').length === 8");
  assert(await evaluate("[...document.querySelectorAll('#preview-sheets .pinyin-tian-pair:not(.is-placeholder) .pinyin-tian-prompt')].map((node) => node.textContent).join(' ') === 'píng guǒ péng you zhōng lì fēng yuè'"), "Spaces in pinyin-only custom input should advance to the next pinyin-and-Tianzi cell");
  await evaluate(`(() => { const content = document.querySelector('[data-config="content"]'); content.value = 'zhong1li4 feng1yue4'; content.dispatchEvent(new Event('input', { bubbles: true })); const grid = document.querySelector('input[name="gridStyle"][value="paren"]'); grid.checked = true; grid.dispatchEvent(new Event('change', { bubbles: true })); const layout = document.querySelector('[data-config="printLayout"]'); layout.value = 'booklet32'; layout.dispatchEvent(new Event('change', { bubbles: true })); const duplex = document.querySelector('[data-config="bookletDuplex"]'); duplex.value = 'single'; duplex.dispatchEvent(new Event('change', { bubbles: true })); const cover = document.querySelector('[data-config="bookletCover"]'); cover.checked = false; cover.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .booklet-pinyin-paren-grid').length === 2");
  assert(await evaluate("(() => { const grids = [...document.querySelectorAll('#preview-sheets .booklet-pinyin-paren-grid')]; const items = [...grids[0].querySelectorAll('.pinyin-paren-item')]; const prompts = items.slice(0, 2).map((item) => item.querySelector('.pinyin-paren-prompt')); return items.slice(0, 2).every((item) => !item.classList.contains('is-placeholder')) && items.slice(2).every((item) => item.classList.contains('is-placeholder')) && prompts.map((node) => node.textContent).join(' ') === 'zhōng lì fēng yuè' && prompts.every((node) => parseFloat(getComputedStyle(node).paddingBottom) > 0) && [...grids[1].querySelectorAll('.pinyin-paren-item')].every((item) => item.classList.contains('is-placeholder')); })()"), "Custom pinyin booklet input should fill the first page in order, keep full descenders visible, and fill later pages with blank brackets");
  await evaluate(`(() => { const content = document.querySelector('[data-config="content"]'); content.value = 'zhong1li4'; content.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .booklet-pinyin-paren-grid').length === 2 && document.querySelectorAll('#preview-sheets .booklet-pinyin-paren-grid')[0].querySelectorAll('.pinyin-paren-item:not(.is-placeholder)').length === 1 && document.querySelectorAll('#preview-sheets .booklet-pinyin-paren-grid')[1].querySelectorAll('.pinyin-paren-item.is-placeholder').length === 32");
  assert(await evaluate("(() => { const grids = [...document.querySelectorAll('#preview-sheets .booklet-pinyin-paren-grid')]; return grids[0].querySelectorAll('.pinyin-paren-item:not(.is-placeholder)').length === 1 && grids[1].querySelectorAll('.pinyin-paren-item.is-placeholder').length === 32; })()"), "A single custom pinyin item should still fill the second booklet page with blank brackets");
  await evaluate(`(() => { const content = document.querySelector('[data-config="content"]'); content.value = ' '.repeat(32) + 'zhong1li4'; content.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .booklet-pinyin-paren-grid').length === 2 && document.querySelectorAll('#preview-sheets .booklet-pinyin-paren-grid')[1].querySelector('.pinyin-paren-prompt')?.textContent === 'zhōng lì'");
  assert(await evaluate("(() => { const grids = [...document.querySelectorAll('#preview-sheets .booklet-pinyin-paren-grid')]; const firstPagePrompts = [...grids[0].querySelectorAll('.pinyin-paren-prompt')]; const secondPageItems = [...grids[1].querySelectorAll('.pinyin-paren-item')]; return firstPagePrompts.length === 32 && firstPagePrompts.every((node) => node.textContent.trim() === '') && secondPageItems[0].querySelector('.pinyin-paren-prompt').textContent === 'zhōng lì' && secondPageItems.slice(1).every((item) => item.classList.contains('is-placeholder')); })()"), "Spaces should occupy individual booklet brackets and overflow to the second page after 32 positions");
  await evaluate(`(() => { const content = document.querySelector('[data-config="content"]'); content.value = 'gong1gong'; content.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await waitFor("document.querySelector('#preview-sheets .booklet-pinyin-paren-grid .pinyin-paren-prompt')?.textContent === 'gōng gong'");
  assert(await evaluate("document.querySelector('#preview-sheets .booklet-pinyin-paren-grid .pinyin-paren-prompt').textContent === 'gōng gong'"), "Only the gong syllable carrying a tone number should receive a tone mark");
  await evaluate(`(() => { const content = document.querySelector('[data-config="content"]'); content.value = 'ban ge'; content.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await waitFor("[...document.querySelectorAll('#preview-sheets .booklet-pinyin-paren-grid')][0]?.querySelectorAll('.pinyin-paren-prompt')[1]?.textContent === 'ge'");
  assert(await evaluate("[...document.querySelectorAll('#preview-sheets .booklet-pinyin-paren-grid .pinyin-paren-prompt')].slice(0, 2).map((node) => node.textContent).join(' ') === 'ban ge'"), "Separated ban ge without tone numbers should fill two brackets without adding tone marks");
  assert(await evaluate("(() => { const inputs = [...document.querySelectorAll('#preview-sheets .pinyin-answer-input')]; if (inputs.length !== 2) return false; inputs[0].value = '半半个'; inputs[0].dispatchEvent(new Event('input', { bubbles: true })); inputs[1].value = 'ge'; inputs[1].dispatchEvent(new Event('input', { bubbles: true })); const items = inputs.map((input) => input.closest('.pinyin-paren-item')); return inputs[0].value === '半半个' && inputs[1].value === 'ge' && inputs[0] !== inputs[1] && parseFloat(items[0].style.getPropertyValue('--pinyin-answer-width')) >= 3; })()"), "Each pinyin bracket should have an independent answer field accepting Chinese or pinyin and expand with typed characters");
  await evaluate(`(() => { const content = document.querySelector('[data-config="content"]'); content.value = 'bange'; content.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await waitFor("document.querySelector('#preview-sheets .booklet-pinyin-paren-grid .pinyin-paren-prompt')?.textContent === 'ban ge'");
  assert(await evaluate("document.querySelector('#preview-sheets .booklet-pinyin-paren-grid .pinyin-paren-prompt').textContent === 'ban ge'"), "Joined bange should be segmented into ban and ge while preserving unnumbered syllables");
  await evaluate(`(() => { const content = document.querySelector('[data-config="content"]'); content.value = 'you4lai2le'; content.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await waitFor("document.querySelector('#preview-sheets .booklet-pinyin-paren-grid .pinyin-paren-prompt')?.textContent === 'yòu lái le'");
  assert(await evaluate("(() => { const prompt = document.querySelector('#preview-sheets .booklet-pinyin-paren-grid .pinyin-paren-prompt'); const item = prompt.closest('.pinyin-paren-item'); const row = item.closest('.pinyin-paren-row'); const line = item.querySelector('.pinyin-paren-line').getBoundingClientRect(); const itemBox = item.getBoundingClientRect(); return prompt.textContent === 'yòu lái le' && Math.abs(parseFloat(getComputedStyle(prompt).fontSize) - 11) < 0.1 && row.children.length === 3 && line.width <= itemBox.width + 1 && Math.abs(line.left - itemBox.left) < 1; })()"), "Numbered syllables should keep tone marks, unnumbered le should stay plain, and three-syllable rows should fit three left-aligned items");
  await evaluate(`(() => { const answer = document.querySelector('[data-config="showAnswer"]'); answer.checked = false; answer.dispatchEvent(new Event('change', { bubbles: true })); const inputs = [...document.querySelectorAll('#preview-sheets .pinyin-answer-input')]; inputs[0].value = '又'; inputs[0].dispatchEvent(new Event('input', { bubbles: true })); window.dispatchEvent(new Event('beforeprint')); })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .pinyin-answer-input').length === 3 && document.querySelector('#preview-sheets .pinyin-answer-input')?.value === '又'");
  assert(await evaluate("(() => { const prompt = document.querySelector('#preview-sheets .booklet-pinyin-paren-grid .pinyin-paren-prompt'); const spans = [...prompt.querySelectorAll(':scope > span')]; const inputs = [...document.querySelectorAll('#preview-sheets .pinyin-answer-input')]; return spans.length === 3 && inputs.length === 3 && inputs.map((input) => input.value).join('|') === '又||' && spans.every((span, index) => { const p = span.getBoundingClientRect(); const i = inputs[index].getBoundingClientRect(); return Math.abs((p.left + p.right) / 2 - (i.left + i.right) / 2) < 1; }); })()"), "Each pinyin syllable should have an aligned typing slot, so one typed character stays under its own pinyin and survives the pre-print refresh");
  await evaluate(`(() => { const content = document.querySelector('[data-config="content"]'); content.value = 'kai1men2jian4kang1'; content.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await waitFor("document.querySelector('#preview-sheets .booklet-pinyin-paren-grid .pinyin-paren-prompt')?.textContent === 'kāi mén jiàn kāng'");
  assert(await evaluate("(() => { const prompt = document.querySelector('#preview-sheets .booklet-pinyin-paren-grid .pinyin-paren-prompt'); const item = prompt.closest('.pinyin-paren-item'); const row = item.closest('.pinyin-paren-row'); const line = item.querySelector('.pinyin-paren-line'); const style = getComputedStyle(prompt); return prompt.textContent === 'kāi mén jiàn kāng' && Math.abs(parseFloat(style.fontSize) - 11) < 0.1 && style.overflow === 'visible' && row.children.length === 2 && line.getBoundingClientRect().width <= item.getBoundingClientRect().width + 1 && getComputedStyle(line).justifyContent === 'center'; })()"), "Four joined pinyin syllables should keep the selected font size, remain fully visible, and fit two items per booklet row");
  await evaluate(`(() => { const content = document.querySelector('[data-config="content"]'); content.value = 'he2feng1xi4yu3'; content.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await waitFor("document.querySelector('#preview-sheets .booklet-pinyin-paren-grid .pinyin-paren-prompt')?.textContent === 'hé fēng xì yǔ'");
  assert(await evaluate("(() => { const prompt = document.querySelector('#preview-sheets .booklet-pinyin-paren-grid .pinyin-paren-prompt'); const spans = [...prompt.querySelectorAll(':scope > span')]; return spans.length === 4 && spans.every((span, index) => index === spans.length - 1 || spans[index + 1].getBoundingClientRect().left - span.getBoundingClientRect().right >= 2); })()"), "Adjacent pinyin syllables should keep a visible gap instead of joining together");
  await evaluate(`(() => { const content = document.querySelector('[data-config="content"]'); content.value = 'ban1ge4 you3lai2le kai1men2jian4shan1'; content.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await waitFor("[...document.querySelectorAll('#preview-sheets .booklet-pinyin-paren-grid .pinyin-paren-item:not(.is-placeholder) .pinyin-paren-prompt')].map((node) => node.textContent).join('|') === 'bān gè|yǒu lái le|kāi mén jiàn shān'");
  assert(await evaluate("(() => { const grid = document.querySelector('#preview-sheets .booklet-pinyin-paren-grid'); const items = [...grid.querySelectorAll('.pinyin-paren-item:not(.is-placeholder)')]; const rows = items.map((item) => item.closest('.pinyin-paren-row')); const gridWidth = grid.getBoundingClientRect().width; const bracketWidths = items.map((item) => item.querySelector('.pinyin-paren-line').getBoundingClientRect().width); const fittedGaps = [rows[1], rows[2]].map((row) => parseFloat(row.style.getPropertyValue('--pinyin-row-gap'))); const perSyllableBlank = items.map((item, index) => parseFloat(item.style.getPropertyValue('--pinyin-answer-width')) / [2, 3, 4][index]); return items.length === 3 && rows[0].children.length === 4 && rows[1].children.length === 3 && rows[2].children.length === 2 && rows[1].getBoundingClientRect().top > rows[0].getBoundingClientRect().top && rows[2].getBoundingClientRect().top > rows[1].getBoundingClientRect().top && bracketWidths[0] < bracketWidths[1] && bracketWidths[1] < bracketWidths[2] && bracketWidths[2] < gridWidth * 0.5 && perSyllableBlank.every((value) => value > 0.75 && value < 1.25) && fittedGaps.every((value) => value > 9 && value < 12) && Math.abs(fittedGaps[0] - fittedGaps[1]) < 0.01 && items.every((item, index) => Math.abs(item.querySelector('.pinyin-paren-line').getBoundingClientRect().left - rows[index].getBoundingClientRect().left) < 1 && Math.abs(item.querySelector('.pinyin-paren-prompt').getBoundingClientRect().left - item.querySelector('.pinyin-paren-answer').getBoundingClientRect().left) < 1); })()"), "Two-, three-, and four-syllable pinyin should use separate width-based rows, keep each syllable's blank near the two-syllable reference, share the reference gap, align whole groups left, and keep prompts over their answer slots");
  await evaluate(`(() => { const content = document.querySelector('[data-config="content"]'); content.value = '朋友|peng you|一起学习的人\\n学校|xue2 xiao4|学习的地方'; content.dispatchEvent(new Event('input', { bubbles: true })); const word = document.querySelector('[data-config="showWord"]'); word.checked = true; word.dispatchEvent(new Event('change', { bubbles: true })); const answer = document.querySelector('[data-config="showAnswer"]'); answer.checked = true; answer.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .pinyin-paren-item:not(.is-placeholder) .pinyin-paren-hint').length === 2 && document.querySelector('#preview-sheets .pinyin-paren-item:not(.is-placeholder) .pinyin-paren-hint')?.textContent === '一起学习的人'");
  assert(await evaluate("(() => { const hints = [...document.querySelectorAll('#preview-sheets .pinyin-paren-item:not(.is-placeholder) .pinyin-paren-hint')]; const inputs = [...document.querySelectorAll('#preview-sheets .pinyin-answer-input')]; return hints.map((hint) => hint.textContent).join('|') === '一起学习的人|学习的地方' && hints.every((hint) => hint.getBoundingClientRect().height > 0 && hint.closest('.pinyin-paren-item').getBoundingClientRect().bottom >= hint.getBoundingClientRect().bottom - 1) && inputs.map((input) => input.value).join('') === '朋友学校'; })()"), "Hints and correct answers should remain visible in the parentheses layout");
  await evaluate(`(() => { const input = document.querySelector('#preview-sheets .pinyin-answer-input'); input.value = '错'; input.dispatchEvent(new Event('input', { bubbles: true })); const answer = document.querySelector('[data-config="showAnswer"]'); answer.checked = false; answer.dispatchEvent(new Event('change', { bubbles: true })); answer.checked = true; answer.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor("document.querySelector('#preview-sheets .pinyin-answer-input')?.value === '朋'");
  assert(await evaluate("document.querySelector('#preview-sheets .pinyin-answer-input').value === '朋'"), "Showing answers should display the correct characters even when a draft answer exists");

  await evaluate("location.hash = '#/create/chinese/picture-writing'");
  await waitFor("document.querySelectorAll('#preview-sheets .picture-exercise').length === 1");
  const desktopStudio = await evaluate(`(async () => { const config = document.querySelector('.config-panel'); const preview = document.querySelector('.preview-pane'); const before = preview.getBoundingClientRect(); const configBox = config.getBoundingClientRect(); config.scrollTop = config.scrollHeight; await new Promise((resolve) => requestAnimationFrame(resolve)); const after = preview.getBoundingClientRect(); const result = { beforeTop: before.top, afterTop: after.top, previewBottom: after.bottom, previewLeft: after.left, configRight: configBox.right, previewHeight: after.height, configScrollable: config.scrollHeight > config.clientHeight, pageScrollHeight: document.documentElement.scrollHeight, viewportHeight: innerHeight }; config.scrollTop = 0; return result; })()`);
  assert(Math.abs(desktopStudio.afterTop - desktopStudio.beforeTop) < 1 && Math.abs(desktopStudio.previewLeft - desktopStudio.configRight) < 2 && desktopStudio.previewHeight > 500 && desktopStudio.configScrollable && desktopStudio.pageScrollHeight <= desktopStudio.viewportHeight + 2 && desktopStudio.previewBottom <= desktopStudio.viewportHeight, "PC studio should keep the side-by-side preview fixed while only the settings panel scrolls");
  assert(await evaluate("document.querySelector('#preview-title').textContent === '一年级看图写话专项训练' && document.querySelectorAll('#preview-sheets .picture-scene-svg').length === 1 && document.querySelectorAll('#preview-sheets .picture-choice-row').length === 3 && document.querySelectorAll('#preview-sheets .sentence-template').length === 1 && document.querySelectorAll('#preview-sheets .picture-writing-squares span').length === 32"), "Picture writing page should render the one-sentence guided format");
  assert(await evaluate("(() => { const template = document.querySelector('#preview-sheets .sentence-template'); const line = template.querySelector('.sentence-part i').getBoundingClientRect(); const connector = template.children[1].getBoundingClientRect(); const period = template.querySelector(':scope > b').getBoundingClientRect(); return Math.abs(connector.bottom - line.bottom) < 1 && Math.abs(period.bottom - line.bottom) < 1; })()"), "Sentence connectors and period should align with the blank underline baseline");
  assert(await evaluate("document.querySelectorAll('#preview-sheets .picture-scene-frame[data-scene-id]').length === 1"), "Picture writing scene should expose a randomized scene identifier");
  assert(await evaluate("document.querySelector('#preview-sheets .picture-page-index-below').textContent === '01'"), "Guided picture writing on A4 should show its page index below the footer");
  assert(await evaluate("(() => { const svg = document.querySelector('#preview-sheets .picture-scene-svg'); const text = svg.textContent; return svg.querySelectorAll('image, foreignObject').length === 0 && svg.querySelectorAll('text').length >= 6 && ['时间：', '地点：', '天气：', '事件：'].every((label) => text.includes(label)) && svg.querySelectorAll('circle, ellipse, path, line, rect, polygon').length >= 20; })()"), "Picture scene should be richly illustrated and include readable time, place, weather, event, and person labels");
  await evaluate(`(() => { const size = document.querySelector('[data-config="fontScale"]'); size.value = '180'; size.dispatchEvent(new Event('input', { bubbles: true })); const weight = document.querySelector('[data-config="fontWeight"]'); weight.value = 'bold'; weight.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor("(() => { const label = document.querySelector('#preview-sheets .picture-readable-labels text'); return parseFloat(getComputedStyle(label).fontSize) > 20 && getComputedStyle(label).fontWeight === '700'; })()");
  assert(await evaluate("[...document.querySelectorAll('#preview-sheets .picture-readable-labels rect')].every((rect) => { const box = rect.getBoundingClientRect(); const svg = rect.closest('svg').getBoundingClientRect(); return box.left >= svg.left - 1 && box.right <= svg.right + 1 && box.top >= svg.top - 1 && box.bottom <= svg.bottom + 1; })"), "Enlarged and bold in-picture labels should remain inside the illustration");
  await evaluate(`(() => { const size = document.querySelector('[data-config="fontScale"]'); size.value = '100'; size.dispatchEvent(new Event('input', { bubbles: true })); const weight = document.querySelector('[data-config="fontWeight"]'); weight.value = 'regular'; weight.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor("parseFloat(getComputedStyle(document.querySelector('#preview-sheets .picture-readable-labels text')).fontSize) < 12");
  await evaluate(`(() => { const node = document.querySelector('[data-config="printLayout"]'); node.value = 'booklet32'; node.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .booklet-spread-sheet').length === 2");
  assert(await evaluate("document.querySelectorAll('#preview-sheets .booklet-picture-page').length === 3 && document.querySelectorAll('#preview-sheets .booklet-cover').length === 1 && document.querySelectorAll('#preview-sheets .booklet-blank-slot').length === 0"), "Double-sided picture-writing booklet with a cover should create cover plus three exercises to fill both A4 sides");
  assert(await evaluate("[...document.querySelectorAll('#preview-sheets .booklet-picture-page')].every((page) => { const grid = page.querySelector('.picture-writing-squares'); const cells = [...grid.querySelectorAll('span')]; const gridBox = grid.getBoundingClientRect(); return cells.length === 84 && Math.abs(gridBox.width / 96 * 25.4 - 112) < 0.5 && cells.every((node) => { const box = node.getBoundingClientRect(); return Math.abs(box.width / 96 * 25.4 - 8) < 0.15 && Math.abs(box.height / 96 * 25.4 - 8) < 0.15; }) && Math.abs(cells[0].getBoundingClientRect().left - gridBox.left) < 0.6 && Math.abs(cells.at(-1).getBoundingClientRect().right - gridBox.right) < 0.6; })"), "Each guided picture-writing booklet exercise should fill fourteen identical 8 millimetre columns by six rows");
  assert(await evaluate("[...document.querySelectorAll('#preview-sheets .booklet-page:not(.booklet-blank-slot)')].every((page) => page.scrollHeight <= page.clientHeight + 2)"), "Every visible picture-writing booklet page should fit inside the 130 by 185 millimetre frame");
  await evaluate(`(() => { const node = document.querySelector('[data-config="showMeta"]'); node.checked = false; node.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .booklet-page-meta').length === 0 && document.querySelectorAll('#preview-sheets .booklet-cover-fields').length === 0");
  await evaluate(`(() => { const node = document.querySelector('[data-config="showMeta"]'); node.checked = true; node.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .booklet-page-meta').length === 3 && document.querySelectorAll('#preview-sheets .booklet-cover-fields').length === 1");
  await evaluate(`(() => { const node = document.querySelector('[data-config="bookletCover"]'); node.checked = false; node.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .booklet-picture-page').length === 4");
  assert(await evaluate("document.querySelectorAll('#preview-sheets .booklet-cover').length === 0 && document.querySelector('[data-config=\"pictureCount\"]').value === '4' && document.querySelectorAll('#preview-sheets .booklet-spread-sheet').length === 2 && document.querySelectorAll('#preview-sheets .booklet-blank-slot').length === 0"), "Double-sided booklet without a cover should automatically create four exercises to fill both A4 sides");
  await evaluate(`(() => { const node = document.querySelector('[data-config="bookletDuplex"]'); node.value = 'single'; node.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .booklet-picture-page').length === 2");
  assert(await evaluate("document.querySelectorAll('#preview-sheets .booklet-spread-sheet.single-sided').length === 1 && document.querySelector('[data-config=\"pictureCount\"]').value === '2' && document.querySelectorAll('#preview-sheets .booklet-blank-slot').length === 0"), "Switching to single-sided booklet without a cover should automatically create two exercises for one A4 sheet");
  assert(await evaluate("[...document.querySelectorAll('#preview-sheets .booklet-page-number-below')].map((node) => node.textContent).sort().join(',') === '01,02'"), "Guided picture-writing booklet should show centered 01 and 02 below the footer");
  await evaluate(`(() => { const node = document.querySelector('[data-config="printLayout"]'); node.value = 'standard'; node.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .picture-exercise').length === 2");
  await evaluate(`(() => { const count = document.querySelector('[data-config="pictureCount"]'); count.value = '3'; count.dispatchEvent(new Event('change', { bubbles: true })); const mode = document.querySelector('[data-config="pictureMode"]'); mode.value = 'independent'; mode.dispatchEvent(new Event('change', { bubbles: true })); const style = document.querySelector('[data-config="writingStyle"]'); style.value = 'lines'; style.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .picture-exercise').length === 3");
  assert(await evaluate("document.querySelectorAll('#preview-sheets .storyboard-grid').length === 3 && document.querySelectorAll('#preview-sheets .picture-scene-svg').length === 6 && document.querySelectorAll('#preview-sheets .detail-rows > div').length === 9 && document.querySelectorAll('#preview-sheets .picture-writing-lines').length === 3"), "Advanced picture writing should use two pictures, six elements, details, and line writing areas");
  assert(await evaluate("[...document.querySelectorAll('#preview-sheets .picture-page-index-below')].map((node) => node.textContent).join(',') === '01,02,03'"), "Six-element picture writing on A4 should show page indexes below every footer");
  assert(await evaluate("[...document.querySelectorAll('#preview-sheets .picture-scene-svg')].every((svg) => svg.querySelectorAll('text').length >= 5 && svg.querySelectorAll('image, foreignObject').length === 0 && ['时间：', '地点：', '天气：'].every((label) => svg.textContent.includes(label)))"), "Both sequential pictures should carry consistent time, place, weather, event, and person labels without embedded photos");
  assert(await evaluate("[...document.querySelectorAll('#preview-sheets .picture-writing-sheet')].every((sheet) => sheet.scrollHeight <= sheet.clientHeight + 2)"), "Advanced picture writing sheets should stay inside the A4 page");
  await evaluate(`(() => { const count = document.querySelector('[data-config="pictureCount"]'); count.value = '1'; count.dispatchEvent(new Event('change', { bubbles: true })); const mode = document.querySelector('[data-config="pictureMode"]'); mode.value = 'model'; mode.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .model-reading').length === 1");
  assert(await evaluate("document.querySelectorAll('#preview-sheets .model-elements span').length === 5 && document.querySelectorAll('#preview-sheets .model-reading-line').length >= 4 && document.querySelectorAll('#preview-sheets .picture-writing-lines, #preview-sheets .picture-writing-squares').length === 0"), "Model essay mode should show five elements and a pinyin model passage");
  assert(await evaluate("document.querySelector('#preview-sheets .picture-page-index-below').textContent === '01'"), "Model-study mode on A4 should show its page index below the footer");
  assert(await evaluate("document.querySelector('#preview-sheets .picture-writing-sheet').scrollHeight <= document.querySelector('#preview-sheets .picture-writing-sheet').clientHeight + 2"), "Model essay sheet should stay inside the A4 page");
  await evaluate(`(() => { const layout = document.querySelector('[data-config="printLayout"]'); layout.value = 'booklet32'; layout.dispatchEvent(new Event('change', { bubbles: true })); const duplex = document.querySelector('[data-config="bookletDuplex"]'); duplex.value = 'single'; duplex.dispatchEvent(new Event('change', { bubbles: true })); const cover = document.querySelector('[data-config="bookletCover"]'); cover.checked = false; cover.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .booklet-picture-page').length === 2");
  assert(await evaluate("document.querySelectorAll('#preview-sheets .booklet-spread-sheet.single-sided').length === 1 && document.querySelectorAll('#preview-sheets .booklet-cover').length === 0 && document.querySelectorAll('#preview-sheets .booklet-page:not(.booklet-blank-slot)').length === 2 && document.querySelectorAll('#preview-sheets .booklet-blank-slot').length === 0 && document.querySelector('[data-config=\"pictureCount\"]').value === '2'"), "Turning the cover off should automatically generate two picture-writing exercises that exactly fill one single-sided A4 sheet");
  assert(await evaluate("[...document.querySelectorAll('#preview-sheets .booklet-page-number-below')].map((node) => node.textContent).sort().join(',') === '01,02'"), "Model-study booklet should show centered 01 and 02 below the footer");
  assert(await evaluate("[...document.querySelectorAll('#preview-sheets .booklet-picture-page.picture-mode-model')].every((page) => parseFloat(getComputedStyle(page.querySelector('.model-reading-line p')).fontSize) >= 10 && parseFloat(getComputedStyle(page.querySelector('.model-reading-pinyin')).fontSize) >= 6 && page.querySelector('.picture-scene-svg').getBoundingClientRect().height >= 170 && page.scrollHeight <= page.clientHeight + 2)"), "Model-study booklet pages should use larger illustrations, pinyin, and model text without overflow");
  await evaluate(`(() => { const mode = document.querySelector('[data-config="pictureMode"]'); mode.value = 'independent'; mode.dispatchEvent(new Event('change', { bubbles: true })); const style = document.querySelector('[data-config="writingStyle"]'); style.value = 'square'; style.dispatchEvent(new Event('change', { bubbles: true })); const size = document.querySelector('[data-config="fontScale"]'); size.value = '150'; size.dispatchEvent(new Event('input', { bubbles: true })); const weight = document.querySelector('[data-config="fontWeight"]'); weight.value = 'bold'; weight.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .booklet-picture-page.picture-mode-independent').length === 2");
  assert(await evaluate("[...document.querySelectorAll('#preview-sheets .booklet-picture-page.picture-mode-independent')].every((page) => { const label = page.querySelector('.storyboard-panel .picture-readable-labels text'); return parseFloat(getComputedStyle(label).fontSize) > 20 && getComputedStyle(label).fontWeight === '700'; })"), "Six-element picture labels should visibly follow the selected 150% font size and bold weight");
  assert(await evaluate("[...document.querySelectorAll('#preview-sheets .booklet-picture-page.picture-mode-independent')].every((page) => page.querySelectorAll('.storyboard-grid').length === 1)"), "Each six-element booklet page should contain one two-panel storyboard");
  assert(await evaluate("[...document.querySelectorAll('#preview-sheets .booklet-picture-page.picture-mode-independent')].every((page) => { const grid = page.querySelector('.picture-writing-squares'); const cells = [...grid.querySelectorAll('span')]; const gridBox = grid.getBoundingClientRect(); return cells.length === 98 && Math.abs(gridBox.width / 96 * 25.4 - 112) < 0.5 && cells.every((node) => { const box = node.getBoundingClientRect(); return Math.abs(box.width / 96 * 25.4 - 8) < 0.15 && Math.abs(box.height / 96 * 25.4 - 8) < 0.15; }) && Math.abs(cells.at(-1).getBoundingClientRect().right - gridBox.right) < 0.6; })"), "At 150% text size, each six-element booklet page should use fourteen identical 8 millimetre columns by seven rows");
  assert(await evaluate("[...document.querySelectorAll('#preview-sheets .booklet-picture-page.picture-mode-independent')].every((page) => page.scrollHeight <= page.clientHeight + 2)"), "Six-element booklet pages should fit inside the 130 by 185 millimetre frame");
  assert(await evaluate("[...document.querySelectorAll('#preview-sheets .booklet-picture-page.picture-mode-independent')].every((page) => page.querySelector('.picture-writing-squares').getBoundingClientRect().bottom <= page.querySelector('.booklet-page-footer').getBoundingClientRect().top - 1)"), "At 150% font size, six-element writing grids should finish above the footer");
  assert(await evaluate("[...document.querySelectorAll('#preview-sheets .booklet-page-number-below')].map((node) => node.textContent).sort().join(',') === '01,02'"), "Six-element booklet should also show centered 01 and 02 below the footer");

  await evaluate("location.hash = '#/create/english'");
  await waitFor("document.querySelectorAll('.math-type-card').length === 5");
  assert(await evaluate("[...document.querySelectorAll('.math-type-card h2')].map((node) => node.textContent).join(',') === '字母书写,高频基础词,颜色单词,日常短句,自定义内容'"), "English hub should merge uppercase and lowercase into one letter-writing card");
  assert(await evaluate("document.querySelector('.math-hub-facts b').textContent === '5'"), "English hub should show the updated five-card count");
  await evaluate("location.hash = '#/create/english/uppercase'");
  await waitFor("location.hash === '#/create/english/letters' && document.querySelectorAll('#preview-sheets .english-row').length === 26");
  assert(await evaluate("document.querySelector('#preview-title').textContent === '大写字母书写练习' && document.querySelector('[data-config=\"content\"]').value.startsWith('A')"), "Uppercase page should load its own English content");
  assert(await evaluate("[...document.querySelectorAll('input[name=\"preset\"]')].map((node) => node.value + ':' + node.parentElement.textContent.trim()).join(',') === 'upper:大写字母,lower:小写字母' && document.querySelector('input[name=\"preset\"][value=\"upper\"]').checked"), "Letter-writing card should offer uppercase and lowercase choices");
  await evaluate("(() => { const node = document.querySelector('input[name=\"preset\"][value=\"lower\"]'); node.checked = true; node.dispatchEvent(new Event('change', { bubbles: true })); })()");
  await waitFor("document.querySelector('#preview-title').textContent === '小写字母书写练习' && document.querySelector('[data-config=\"content\"]').value.startsWith('a')");
  assert(await evaluate("document.querySelectorAll('#preview-sheets .english-row').length === 26"), "Lowercase choice should load 26 lowercase letters");
  await evaluate("(() => { const node = document.querySelector('input[name=\"preset\"][value=\"upper\"]'); node.checked = true; node.dispatchEvent(new Event('change', { bubbles: true })); })()");
  await waitFor("document.querySelector('#preview-title').textContent === '大写字母书写练习' && document.querySelector('[data-config=\"content\"]').value.startsWith('A')");
  await evaluate(`(() => { const node = document.querySelector('[data-config="fontScale"]'); node.value = '140'; node.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await waitFor("parseFloat(getComputedStyle(document.querySelector('#preview-sheets .english-trace')).fontSize) > 35");

  await evaluate("location.hash = '#/create/template'");
  await waitFor("document.querySelector('#preview-sheets .tianzi-sheet')");
  const templateChecks = [
    ["tianzige", ".tianzi-sheet", "15", "15", "(() => { const sheet = document.querySelector('#preview-sheets .template-tianzige'); const cell = sheet.querySelector('.tianzi-sheet .grid-cell').getBoundingClientRect(); const scale = 210 / sheet.getBoundingClientRect().width; return sheet.querySelectorAll('.tianzi-sheet .grid-cell').length === 154 && Math.abs(cell.width * scale - 15) < 0.2 && Math.abs(cell.height * scale - 15) < 0.2; })()"],
    ["composition", ".composition-sheet", "8", "25", "(() => { const sheet = document.querySelector('#preview-sheets .template-composition'); const row = sheet.querySelector('.composition-row'); const cell = row.querySelector('span').getBoundingClientRect(); const scale = 210 / sheet.getBoundingClientRect().width; return sheet.querySelectorAll('.composition-row').length === 20 && row.children.length === 20 && Math.abs(cell.width * scale - 8) < 0.2 && sheet.querySelector('.composition-info').textContent.includes('每行 20 格 · 共 20 行'); })()"],
    ["fourline", ".fourline-sheet", "5", "25", "(() => { const sheet = document.querySelector('#preview-sheets .template-fourline'); const guide = sheet.querySelector('.fourline-sheet .english-guide').getBoundingClientRect(); const scale = 210 / sheet.getBoundingClientRect().width; return sheet.querySelectorAll('.fourline-sheet .english-guide').length === 8 && Math.abs(guide.height * scale - 15) < 0.2; })()"],
    ["cornell", ".cornell-sheet", "7", "20", "(() => { const sheet = document.querySelector('#preview-sheets .template-cornell .cornell-sheet'); const boxes = [...sheet.querySelectorAll('.cornell-box')]; const styles = boxes.map((box) => getComputedStyle(box)); const scale = 210 / sheet.closest('.template-sheet').getBoundingClientRect().width; const rightStep = parseFloat(sheet.style.getPropertyValue('--cornell-row-height')); const leftStep = parseFloat(sheet.style.getPropertyValue('--cornell-left-row-height')); const mainHeight = boxes[0].getBoundingClientRect().height * scale; const summaryHeight = boxes[2].getBoundingClientRect().height * scale; const uniform = (box, step) => { const tops = [...box.querySelectorAll('.template-rule-line')].map((line) => parseFloat(line.style.top)); return tops.length === Math.max(0, Math.ceil((box === boxes[2] ? summaryHeight : mainHeight) / step - 0.0001) - 1) && tops.every((top, index) => Math.abs(top - (index + 1) * step) < 0.02); }; return boxes.length === 3 && getComputedStyle(sheet).borderTopWidth === '0px' && styles.every((style) => style.backgroundImage === 'none') && styles[0].borderTopWidth === '0px' && parseFloat(styles[0].borderRightWidth) > 0 && styles[1].borderRightWidth === '0px' && parseFloat(styles[2].borderTopWidth) > 0 && parseFloat(styles[2].borderBottomWidth) > 0 && Math.abs(leftStep / rightStep - 1.5) < 0.001 && uniform(boxes[0], leftStep) && uniform(boxes[1], rightStep) && uniform(boxes[2], rightStep) && boxes.map((box) => box.querySelector('.cornell-label').textContent).join(',') === '线索,笔记,总结'; })()"],
    ["mistake", ".mistake-sheet", "8", "15", "document.querySelectorAll('#preview-sheets .template-mistake .mistake-card').length === 3"],
    ["reading", ".reading-sheet", "8", "20", "document.querySelectorAll('#preview-sheets .template-reading .reading-box').length === 4"],
    ["pinyin-tian", ".pinyin-tian-sheet", "20", "15", "(() => { const sheet = document.querySelector('#preview-sheets .template-pinyin-tian'); const row = sheet.querySelector('.pinyin-tian-row'); const cell = sheet.querySelector('.pinyin-tian-cell').getBoundingClientRect(); const guide = sheet.querySelector('.pinyin-guide').getBoundingClientRect(); const scale = 210 / sheet.getBoundingClientRect().width; return sheet.querySelectorAll('.pinyin-tian-row').length === 7 && row.children.length === 8 && Math.abs(cell.width * scale - 20) < 0.2 && Math.abs(cell.height * scale - 32) < 0.3 && Math.abs(guide.height * scale - 12) < 0.2; })()"],
    ["lined", ".lined-sheet", "8", "20", "document.querySelectorAll('#preview-sheets .template-lined .lined-column span').length === 29"],
    ["dotted", ".dotted-sheet", "5", "20", "document.querySelector('#preview-sheets .template-dotted').style.getPropertyValue('--template-line-spacing') === '5.0mm'"],
    ["blank", ".blank-sheet", "8", "20", "document.querySelector('#preview-sheets .template-blank .template-body').getBoundingClientRect().height > 0"]
  ];
  for (const [kind, selector, spacing, margin, extraCheck] of templateChecks) {
    await evaluate(`(() => { const node = document.querySelector('input[name="kind"][value="${kind}"]'); node.checked = true; node.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    await waitFor(`document.querySelector('#preview-sheets .template-${kind} ${selector}')`);
    assert(await evaluate(`document.querySelector('[data-config="lineSpacing"]').value === '${spacing}' && document.querySelector('[data-config="margin"]').value === '${margin}'`), `Template ${kind} should adopt its PaperMe-style size defaults`);
    assert(await evaluate(`(() => { const sheet = document.querySelector('#preview-sheets .template-${kind}'); const scale = 210 / sheet.getBoundingClientRect().width; const body = sheet.querySelector('.template-body').getBoundingClientRect(); const last = sheet.querySelector('.template-body').lastElementChild.getBoundingClientRect(); const footer = sheet.querySelector('.sheet-footer').getBoundingClientRect(); return Math.abs((body.bottom - last.bottom) * scale) < 1.2 && body.bottom < footer.top && sheet.scrollHeight <= sheet.clientHeight + 2; })()`), `Template ${kind} should fill the usable page area and stay above the footer`);
    assert(await evaluate(extraCheck), `Template ${kind} should match its measured PaperMe-style structure`);
  }
  await evaluate(`(() => { const node = document.querySelector('input[name="kind"][value="cornell"]'); node.checked = true; node.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor("document.querySelector('#preview-sheets .cornell-sheet')");
  assert(await evaluate("document.querySelector('[data-config=\"fontScale\"]') === null && document.querySelector('[data-config=\"fontWeight\"]') === null && Math.abs(parseFloat(getComputedStyle(document.querySelector('#preview-sheets .cornell-label')).fontSize) - 12) < 0.2 && getComputedStyle(document.querySelector('#preview-sheets .cornell-label')).fontWeight === '400'"), "Template pages should not expose font size or weight controls and should keep PaperMe-style fixed typography");
  assert(await evaluate("document.querySelector('[data-config=\"printLayout\"]').value === 'standard' && document.querySelector('[data-config=\"bookletDuplex\"]').value === 'double' && document.querySelector('[data-config=\"bookletCover\"]').checked"), "Template pages should expose A4 and booklet layout controls matching Chinese pages");
  assert(await evaluate("document.querySelector('[data-config=\"paperTheme\"]').value === 'classic' && document.querySelector('input[type=\"radio\"][data-config=\"backgroundColor\"]:checked').value === '#ffffff' && document.querySelectorAll('.color-swatch-option').length === 8 && ['默认主题','夜间主题','复古棕','复古风','柔和色','经典风','极简风','海洋风','森林风','日落风','科技风','优雅风','创意风'].every((label) => [...document.querySelector('[data-config=\"paperTheme\"]').options].some((option) => option.textContent === label)) && document.querySelector('[data-config=\"lineColor\"]').value === '#77837d'"), "Template page should expose the PaperMe theme set and background color swatches");
  await evaluate("(() => { const node = document.querySelector('[data-config=\"paperTheme\"]'); node.value = 'creative'; node.dispatchEvent(new Event('change', { bubbles: true })); })()");
  await waitFor("document.querySelector('#preview-sheets .template-sheet').style.getPropertyValue('--template-line') === '#5b8def' && document.querySelector('input[type=\"radio\"][data-config=\"backgroundColor\"]:checked').value === '#ffffff'");
  assert(await evaluate("(() => { const sheet = document.querySelector('#preview-sheets .template-sheet'); const header = sheet.querySelector('.sheet-header'); const blank = sheet.querySelector('.meta-blank'); return sheet.querySelector('.sheet-kicker') === null && [sheet.querySelector('.sheet-title'), sheet.querySelector('.sheet-meta'), sheet.querySelector('.sheet-footer')].every((node) => getComputedStyle(node).color === 'rgb(91, 141, 239)') && getComputedStyle(header).borderBottomColor === 'rgb(91, 141, 239)' && getComputedStyle(blank).borderBottomColor === 'rgb(91, 141, 239)'; })()"), "Template header should omit the A4 kicker while title, metadata, footer, and rules follow the selected theme color");
  await evaluate("(() => { const node = document.querySelector('[data-config=\"paperTheme\"]'); node.value = 'night'; node.dispatchEvent(new Event('change', { bubbles: true })); })()");
  await waitFor("document.querySelector('#preview-sheets .template-sheet').style.getPropertyValue('--template-bg') === '#ffffff' && document.querySelector('#preview-sheets .template-sheet').style.getPropertyValue('--template-line') === '#475569' && getComputedStyle(document.querySelector('#preview-sheets .template-sheet')).color === 'rgb(71, 85, 105)' && document.querySelector('input[type=\"radio\"][data-config=\"backgroundColor\"]:checked').value === '#ffffff'");
  await evaluate("(() => { const node = document.querySelector('[data-config=\"paperTheme\"]'); node.value = 'cream'; node.dispatchEvent(new Event('change', { bubbles: true })); })()");
  await waitFor("document.querySelector('#preview-sheets .template-sheet').style.getPropertyValue('--template-bg') === '#ffffff' && document.querySelector('#preview-sheets .template-sheet').style.getPropertyValue('--template-line') === '#9a8972' && document.querySelector('input[type=\"radio\"][data-config=\"backgroundColor\"]:checked').value === '#ffffff'");
  await evaluate("(() => { const node = document.querySelector('input[type=\"radio\"][data-config=\"backgroundColor\"][value=\"#fffaf0\"]'); node.checked = true; node.dispatchEvent(new Event('change', { bubbles: true })); })()");
  await waitFor("document.querySelector('#preview-sheets .template-sheet').style.getPropertyValue('--template-bg') === '#fffaf0' && document.querySelector('[data-config=\"paperTheme\"]').value === 'cream' && document.querySelector('input[type=\"radio\"][data-config=\"backgroundColor\"]:checked').value === '#fffaf0'");
  await evaluate("(() => { const node = document.querySelector('input[type=\"radio\"][data-config=\"backgroundColor\"][value=\"#f0f7f0\"]'); node.checked = true; node.dispatchEvent(new Event('change', { bubbles: true })); })()");
  await waitFor("document.querySelector('#preview-sheets .template-sheet').style.getPropertyValue('--template-bg') === '#f0f7f0' && document.querySelector('[data-config=\"paperTheme\"]').value === 'cream' && document.querySelector('input[type=\"radio\"][data-config=\"backgroundColor\"][value=\"#f0f7f0\"]').checked");
  await evaluate("(() => { const background = document.querySelector('input[type=\"color\"][data-config=\"backgroundColor\"]'); background.value = '#eef5ff'; background.dispatchEvent(new Event('input', { bubbles: true })); })()");
  await waitFor("document.querySelector('#preview-sheets .template-sheet').style.getPropertyValue('--template-bg') === '#eef5ff' && document.querySelector('[data-config=\"paperTheme\"]').value === 'cream' && document.querySelector('.color-swatch-custom').classList.contains('selected')");
  await evaluate("(() => { const line = document.querySelector('[data-config=\"lineColor\"]'); line.value = '#456789'; line.dispatchEvent(new Event('input', { bubbles: true })); })()");
  await waitFor("document.querySelector('#preview-sheets .template-sheet').style.getPropertyValue('--template-line') === '#456789' && document.querySelector('[data-config=\"paperTheme\"]').value === 'custom'");
  await evaluate(`(() => {
    for (const [key, value] of [['lineStyle', 'dashed'], ['lineWidth', '1.2'], ['lineSpacing', '10'], ['margin', '18'], ['pageFrame', 'classic'], ['paperColumns', 'two']]) {
      const node = document.querySelector('[data-config="' + key + '"]');
      node.value = value;
      node.dispatchEvent(new Event('change', { bubbles: true }));
    }
    const watermark = document.querySelector('[data-config="watermark"]');
    watermark.value = '小印练习';
    watermark.dispatchEvent(new Event('input', { bubbles: true }));
    const pageNumbers = document.querySelector('[data-config="showPageNumbers"]');
    pageNumbers.checked = false;
    pageNumbers.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  await waitFor("document.querySelector('#preview-sheets .template-sheet .template-frame-classic') && document.querySelector('#preview-sheets .template-watermark')?.textContent === '小印练习'");
  assert(await evaluate("(() => { const sheet = document.querySelector('#preview-sheets .template-sheet'); return sheet.classList.contains('paper-lines-dashed') && sheet.classList.contains('paper-columns-two') && sheet.style.getPropertyValue('--template-line-width') === '1.20px' && sheet.style.getPropertyValue('--template-line-spacing') === '10.0mm' && sheet.style.getPropertyValue('--template-margin') === '18.0mm' && getComputedStyle(sheet).backgroundColor === 'rgb(238, 245, 255)' && sheet.querySelectorAll('.sheet-footer span').length === 1; })()"), "Paper color, line settings, frame, columns, watermark, and page-number visibility should update the A4 preview");
  assert(await evaluate("(() => { const select = document.querySelector('[data-config=\"pageFrame\"]'); const frame = document.querySelector('#preview-sheets .template-frame'); const sheet = document.querySelector('#preview-sheets .template-sheet'); return ['无边框','简约方框','圆角方框','虚线方框','点线方框','双线方框'].every((label) => [...select.options].some((option) => option.textContent === label)) && ['frame-side-top','frame-side-right','frame-side-bottom','frame-side-left'].every((name) => frame.classList.contains(name)) && getComputedStyle(frame).borderTopStyle === 'solid' && getComputedStyle(frame).borderTopColor === 'rgb(139, 94, 60)' && sheet.style.getPropertyValue('--template-frame-top') === '18.0mm' && sheet.style.getPropertyValue('--template-frame-right') === '18.0mm' && sheet.style.getPropertyValue('--template-frame-bottom') === '15.0mm' && sheet.style.getPropertyValue('--template-frame-left') === '18.0mm'; })()"), "Page frame should offer six styles and align with the actual content bounds");
  await evaluate(`(() => {
    for (const key of ['pageFrameTop', 'pageFrameLeft']) {
      const node = document.querySelector('[data-config="' + key + '"]');
      node.checked = false;
      node.dispatchEvent(new Event('change', { bubbles: true }));
    }
    for (const [key, value] of [['pageFrame', 'dotted'], ['pageFrameScope', 'page'], ['pageFrameInset', '4'], ['pageFrameColor', '#123456'], ['pageFrameWidth', '1.3']]) {
      const node = document.querySelector('[data-config="' + key + '"]');
      node.value = value;
      node.dispatchEvent(new Event('change', { bubbles: true }));
    }
  })()`);
  await waitFor("document.querySelector('#preview-sheets .template-frame-dotted')");
  assert(await evaluate("(() => { const frame = document.querySelector('#preview-sheets .template-frame'); const style = getComputedStyle(frame); const sheet = document.querySelector('#preview-sheets .template-sheet'); return !frame.classList.contains('frame-side-top') && !frame.classList.contains('frame-side-left') && frame.classList.contains('frame-side-right') && frame.classList.contains('frame-side-bottom') && style.borderTopWidth === '0px' && style.borderLeftWidth === '0px' && style.borderRightStyle === 'dotted' && style.borderRightColor === 'rgb(18, 52, 86)' && sheet.style.getPropertyValue('--template-frame-width') === '1.30px' && ['top','right','bottom','left'].every((side) => sheet.style.getPropertyValue('--template-frame-' + side) === '4.0mm'); })()"), "Page frame should support side toggles, page-edge scope, inset, and independent decoration color and width");
  await evaluate(`(() => {
    for (const key of ['pageFrameTop', 'pageFrameLeft']) {
      const node = document.querySelector('[data-config="' + key + '"]');
      node.checked = true;
      node.dispatchEvent(new Event('change', { bubbles: true }));
    }
    for (const [key, value] of [['pageFrame', 'classic'], ['pageFrameScope', 'content'], ['pageFrameInset', '0'], ['pageFrameColor', '#8b5e3c'], ['pageFrameWidth', '0.8']]) {
      const node = document.querySelector('[data-config="' + key + '"]');
      node.value = value;
      node.dispatchEvent(new Event('change', { bubbles: true }));
    }
  })()`);
  await waitFor("document.querySelector('#preview-sheets .template-frame-classic')");
  await evaluate("(() => { const node = document.querySelector('input[name=\"kind\"][value=\"lined\"]'); node.checked = true; node.dispatchEvent(new Event('change', { bubbles: true })); })()");
  await waitFor("document.querySelectorAll('#preview-sheets .template-lined .lined-sheet.two-column .lined-column').length === 2");
  assert(await evaluate("(() => { const sheet = document.querySelector('#preview-sheets .template-lined'); const line = sheet.querySelector('.lined-column span'); const style = getComputedStyle(line); return sheet.querySelectorAll('.lined-column span').length === 46 && style.borderBottomStyle === 'dashed' && style.borderBottomColor === 'rgb(69, 103, 137)' && sheet.scrollHeight <= sheet.clientHeight + 2; })()"), "Lined paper should apply custom line style, color, spacing, and two-column layout without overflowing");
  for (const [kind, selector, count] of [["pinyin-tian", ".pinyin-tian-cell", 90], ["dotted", ".dotted-sheet.two-column", 1], ["blank", ".blank-sheet.two-column", 1]]) {
    await evaluate(`(() => { const node = document.querySelector('input[name="kind"][value="${kind}"]'); node.checked = true; node.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    await waitFor(`document.querySelector('#preview-sheets .template-${kind} ${selector}')`);
    assert(await evaluate(`(() => { const sheet = document.querySelector('#preview-sheets .template-${kind}'); return sheet.querySelectorAll('${selector}').length === ${count} && sheet.scrollHeight <= sheet.clientHeight + 2; })()`), `New A4 template ${kind} should render its paper structure without overflowing`);
  }
  await evaluate(`(() => { const layout = document.querySelector('[data-config="printLayout"]'); layout.value = 'booklet32'; layout.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .booklet-spread-sheet').length === 2 && document.querySelectorAll('#preview-sheets .booklet-cover').length === 1 && document.querySelectorAll('#preview-sheets .booklet-template-page').length === 3 && document.querySelectorAll('#preview-sheets .booklet-blank-slot').length === 0");
  assert(await evaluate("document.querySelector('[data-config=\"pageCount\"]').value === '3' && document.querySelector('[data-config=\"pageCount\"]').disabled"), "Double-sided template booklets with a cover should automatically generate three content pages");
  assert(await evaluate("document.querySelector('#dynamic-print-page').textContent.includes('A4 landscape') && document.querySelector('#preview-meta').textContent.includes('32开小册子拼版')"), "Template booklet should switch print output to A4 landscape");
  assert(await evaluate("(() => { const page = document.querySelector('#preview-sheets .booklet-template-page'); const width = page.getBoundingClientRect().width / 96 * 25.4; const height = page.getBoundingClientRect().height / 96 * 25.4; return Math.abs(width - 130) < 2 && Math.abs(height - 185) < 2; })()"), "Template booklet pages should use the 130 by 185 millimetre exercise-book size");
  assert(await evaluate("document.querySelectorAll('#preview-sheets .booklet-template-page .template-frame-classic').length === 3 && document.querySelectorAll('#preview-sheets .booklet-template-page .template-watermark').length === 3 && document.querySelectorAll('#preview-sheets .booklet-template-page .booklet-page-number-below').length === 0 && [...document.querySelectorAll('#preview-sheets .booklet-template-page .booklet-page-footer')].every((footer) => footer.children.length === 1) && getComputedStyle(document.querySelector('#preview-sheets .booklet-template-page')).backgroundColor === 'rgb(238, 245, 255)'"), "Template booklet pages should carry the selected paper color, frame, watermark, and hidden page numbers");
  await evaluate("(() => { const node = document.querySelector('[data-config=\"showPageNumbers\"]'); node.checked = true; node.dispatchEvent(new Event('change', { bubbles: true })); })()");
  await waitFor("document.querySelectorAll('#preview-sheets .booklet-template-page .booklet-page-number-below').length === 3");
  assert(await evaluate("[...document.querySelectorAll('#preview-sheets .booklet-template-page .booklet-page-footer')].every((footer) => footer.children.length === 2)"), "Template booklet page numbers should return when the setting is enabled");
  await evaluate(`(() => { const duplex = document.querySelector('[data-config="bookletDuplex"]'); duplex.value = 'single'; duplex.dispatchEvent(new Event('change', { bubbles: true })); const cover = document.querySelector('[data-config="bookletCover"]'); cover.checked = false; cover.dispatchEvent(new Event('change', { bubbles: true })); const count = document.querySelector('[data-config="pageCount"]'); count.value = '2'; count.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .booklet-spread-sheet.single-sided').length === 1 && document.querySelectorAll('#preview-sheets .booklet-template-page').length === 2 && document.querySelectorAll('#preview-sheets .booklet-cover').length === 0 && document.querySelectorAll('#preview-sheets .booklet-blank-slot').length === 0");
  assert(await evaluate("document.querySelector('[data-config=\"pageCount\"]').value === '2' && document.querySelector('[data-config=\"pageCount\"]').disabled"), "Single-sided template booklets without a cover should automatically generate two content pages");
  for (const kind of ["tianzige", "composition", "fourline", "cornell", "mistake", "reading", "pinyin-tian", "lined", "dotted", "blank"]) {
    await evaluate(`(() => { const node = document.querySelector('input[name="kind"][value="${kind}"]'); node.checked = true; node.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    await waitFor(`document.querySelectorAll('#preview-sheets .booklet-template-page.template-${kind}').length === 2`);
    assert(await evaluate(`[...document.querySelectorAll('#preview-sheets .booklet-template-page.template-${kind}')].every((page) => page.scrollHeight <= page.clientHeight + 2)`), `Template booklet page ${kind} should fit inside the 130 by 185 millimetre frame`);
  }
  await evaluate(`(() => { const layout = document.querySelector('[data-config="printLayout"]'); layout.value = 'standard'; layout.dispatchEvent(new Event('change', { bubbles: true })); const count = document.querySelector('[data-config="pageCount"]'); count.value = '2'; count.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .template-sheet.template-blank').length === 2");
  const templatePrinted = await send("Page.printToPDF", { printBackground: true, preferCSSPageSize: true });
  const templatePdf = Buffer.from(templatePrinted.data, "base64").toString("latin1");
  assert((templatePdf.match(/\/Type\s*\/Page\b/g) || []).length === 2, "Two styled template pages should print as exactly two A4 pages without a trailing blank page");

  await evaluate("location.hash = '#/create/math/time-convert'");
  await waitFor("document.querySelectorAll('#preview-sheets .sheet-page').length === 1");
  await evaluate("window.dispatchEvent(new Event('beforeprint'))");
  await waitFor("document.querySelectorAll('#print-root .sheet-page').length === 1");
  const printed = await send("Page.printToPDF", { printBackground: true, preferCSSPageSize: true });
  const pdf = Buffer.from(printed.data, "base64");
  assert(pdf.length > 10000 && pdf.subarray(0, 4).toString() === "%PDF", "Print output should be a non-empty PDF");
  await writeFile(path.resolve("verification-print.pdf"), pdf);

  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await evaluate("location.hash = '#/'");
  await waitFor("document.querySelector('.hero')");
  await sleep(100);
  const layout = await evaluate(`(() => ({ innerWidth: window.innerWidth, scrollWidth: document.documentElement.scrollWidth, heroRight: document.querySelector('.hero-copy').getBoundingClientRect().right, boardLeft: document.querySelector('.hero-board').getBoundingClientRect().left }))()`);
  assert(layout.innerWidth === 390, `Mobile viewport should be 390px, got ${layout.innerWidth}`);
  assert(layout.scrollWidth <= 390, `Mobile page should not overflow horizontally, got ${layout.scrollWidth}px`);
  assert(layout.heroRight <= 390, `Mobile hero copy should fit, got right=${layout.heroRight}`);
  const mobileMenu = await evaluate(`(() => { const button = document.querySelector('#mobile-menu-btn'); button.click(); const opened = { expanded: button.getAttribute('aria-expanded'), label: document.querySelector('#mobile-menu-label').textContent }; button.click(); const closed = { expanded: button.getAttribute('aria-expanded'), label: document.querySelector('#mobile-menu-label').textContent }; return { opened, closed }; })()`);
  assert(mobileMenu.opened.expanded === "true" && mobileMenu.opened.label === "关闭导航" && mobileMenu.closed.expanded === "false" && mobileMenu.closed.label === "打开导航", "Mobile menu should expose accurate open and close accessible names");
  const mobileShot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
  await writeFile(path.resolve("verification-mobile.png"), Buffer.from(mobileShot.data, "base64"));
  await evaluate("location.hash = '#/create/chinese/picture-writing'");
  await waitFor("document.querySelector('.studio .preview-pane') && document.querySelector('.studio .config-panel')");
  await sleep(100);
  const mobileStudio = await evaluate(`(async () => { const preview = document.querySelector('.preview-pane'); const config = document.querySelector('.config-panel'); const before = preview.getBoundingClientRect(); config.scrollTop = config.scrollHeight; await new Promise((resolve) => requestAnimationFrame(resolve)); const after = preview.getBoundingClientRect(); const configBox = config.getBoundingClientRect(); return { beforeTop: before.top, afterTop: after.top, previewBottom: after.bottom, configTop: configBox.top, previewHeight: after.height, configClientHeight: config.clientHeight, configScrollHeight: config.scrollHeight, viewportHeight: innerHeight, pageScrollHeight: document.documentElement.scrollHeight }; })()`);
  assert(Math.abs(mobileStudio.afterTop - mobileStudio.beforeTop) < 1 && Math.abs(mobileStudio.previewBottom - mobileStudio.configTop) < 2 && mobileStudio.previewHeight > 180 && mobileStudio.configScrollHeight > mobileStudio.configClientHeight && mobileStudio.pageScrollHeight <= mobileStudio.viewportHeight + 2, "Mobile studio should keep the preview fixed while only the parameter panel scrolls");

  // “重新生成一套”必须真的换顺序：看拼音写字的题目来自文本框，只有打开 shuffle 才会重排。
  await evaluate("location.hash = '#/create/chinese/pinyin-writing-custom'");
  await waitFor("document.querySelector('[data-action=\"regenerate\"]') !== null");
  await evaluate(`(() => { const node = document.querySelector('input[name="gridStyle"][value="tian"]'); if (node && !node.checked) { node.checked = true; node.dispatchEvent(new Event('change', { bubbles: true })); } })()`);
  await waitFor("document.querySelectorAll('#preview-sheets .pinyin-tian-pair:not(.is-placeholder) .pinyin-tian-prompt').length > 1");
  const regenerate = await evaluate(`(async () => {
    const read = () => [...document.querySelectorAll('#preview-sheets .pinyin-tian-pair:not(.is-placeholder) .pinyin-tian-prompt')].map((node) => node.textContent);
    const before = read();
    for (let attempt = 0; attempt < 5; attempt += 1) {
      document.querySelector('[data-action="regenerate"]').click();
      await new Promise((resolve) => setTimeout(resolve, 150));
      const after = read();
      if (after.join('|') !== before.join('|')) return { changed: true, before, after };
    }
    return { changed: false, before, after: read() };
  })()`);
  assert(regenerate.changed, "Regenerate should reshuffle pinyin writing items instead of leaving the preview unchanged");
  assert([...regenerate.after].sort().join('|') === [...regenerate.before].sort().join('|'), "Regenerate should keep the same items and only change their order");

  assert(browserErrors.length === 0, `Browser errors: ${browserErrors.join("; ")}`);
  console.log("浏览器冒烟测试通过：导航、参数联动、保存恢复、模板、PDF 打印和 390px 手机布局均正常。");
} finally {
  try {
    if (socket?.readyState === WebSocket.OPEN) {
      await send("Browser.close");
      socket.close();
    }
  } catch {
    // The process is terminated below as a fallback.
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
