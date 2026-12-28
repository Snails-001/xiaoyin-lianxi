import {
  chinesePresets,
  englishPresets,
  generateWorksheet,
  getAutoMathLayout,
  mathOptions,
  templateList
} from "./generators.js";

const STORAGE_KEY = "xiaoyin-practice-history-v1";
const CATEGORIES = ["math", "chinese", "english", "template"];
const CATEGORY_NAMES = {
  math: "数学练习",
  chinese: "汉字字帖",
  english: "英语书写",
  template: "空白模板"
};
const PAGE_TITLES = {
  home: "小印练习 - 免费生成并打印小学练习纸",
  math: "数学专项练习 - 小印练习",
  chinese: "语文专项字帖 - 小印练习",
  english: "英语书写练习 - 小印练习",
  template: "空白打印模板 - 小印练习",
  history: "我的记录 - 小印练习"
};

const MATH_TYPES = [
  { slug: "add", operation: "add", name: "加法练习", symbol: "＋", description: "10／20／50／100 以内加法口算，可设置进退位与题量。" },
  { slug: "sub", operation: "sub", name: "减法练习", symbol: "−", description: "10／20／50／100 以内减法口算，支持退位规则。" },
  { slug: "chain-add", operation: "chainAdd", name: "连加练习", symbol: "＋＋", description: "三个数连续相加，训练口算步骤与进位判断。" },
  { slug: "chain-sub", operation: "chainSub", name: "连减练习", symbol: "−−", description: "三个数连续相减，训练连续退位与计算顺序。" },
  { slug: "chain-mixed", operation: "chainMixed", name: "加减混合练习", symbol: "±", description: "三个数加减混合运算，包含两种运算顺序。" },
  { slug: "time-convert", operation: "timeConvert", name: "时间单位换算", symbol: "时", description: "天、时、分、秒基础换算与复合单位改写。" },
  { slug: "clock-read", operation: "clockRead", name: "认识钟表", symbol: "钟", description: "随机生成模拟钟面，练习整时、半时和几时几分。" },
  { slug: "mul", operation: "mul", name: "乘法练习", symbol: "×", description: "表内乘法口算，可设置最大因数、题量与版式。" },
  { slug: "div", operation: "div", name: "除法练习", symbol: "÷", description: "表内除法口算，自动生成能够整除的题目。" }
];
const MATH_TYPE_BY_SLUG = Object.fromEntries(MATH_TYPES.map((type) => [type.slug, type]));
const MATH_TYPE_BY_OPERATION = Object.fromEntries(MATH_TYPES.map((type) => [type.operation, type]));

const CHINESE_TYPES = [
  { slug: "basic", preset: "basic", name: "基础汉字字帖", symbol: "字", description: "天、地、人、日、月、水、火、山，带拼音和例词。" },
  { slug: "nature", preset: "nature", name: "自然与季节字帖", symbol: "春", description: "春夏秋冬、风雨花草等自然主题汉字。" },
  { slug: "numbers", preset: "numbers", name: "数字与方位字帖", symbol: "数", description: "一到三、上下左右中等数字与方位字。" },
  { slug: "words", preset: "words", name: "常用双字词字帖", symbol: "词", description: "朋友、学校、老师、阅读等常用双字词。" },
  { slug: "custom", preset: "custom", name: "自定义字帖", symbol: "写", description: "自行输入汉字、词语、拼音和组词，适合姓名与听写练习。" }
];
const ENGLISH_TYPES = [
  { slug: "uppercase", preset: "upper", name: "大写字母", symbol: "A", description: "26 个大写英文字母四线三格书写练习。" },
  { slug: "lowercase", preset: "lower", name: "小写字母", symbol: "a", description: "26 个小写英文字母描红与独立书写练习。" },
  { slug: "sight-words", preset: "words", name: "高频基础词", symbol: "W", description: "the、and、look、good 等高频基础词。" },
  { slug: "colors", preset: "colors", name: "颜色单词", symbol: "C", description: "red、blue、green、yellow 等常用颜色词。" },
  { slug: "sentences", preset: "sentences", name: "日常短句", symbol: "S", description: "问候和学习相关的常用英语短句。" },
  { slug: "custom", preset: "custom", name: "自定义内容", symbol: "✎", description: "输入单词或句子，自行制作英语书写练习。" }
];
const SUBJECT_TYPES = { math: MATH_TYPES, chinese: CHINESE_TYPES, english: ENGLISH_TYPES };
const CHINESE_TYPE_BY_SLUG = Object.fromEntries(CHINESE_TYPES.map((type) => [type.slug, type]));
const CHINESE_TYPE_BY_PRESET = Object.fromEntries(CHINESE_TYPES.map((type) => [type.preset, type]));
const ENGLISH_TYPE_BY_SLUG = Object.fromEntries(ENGLISH_TYPES.map((type) => [type.slug, type]));
const ENGLISH_TYPE_BY_PRESET = Object.fromEntries(ENGLISH_TYPES.map((type) => [type.preset, type]));

function resolveMathType(value) {
  if (value && typeof value === "object") return MATH_TYPE_BY_SLUG[value.slug] || MATH_TYPE_BY_OPERATION[value.operation] || MATH_TYPES[0];
  return MATH_TYPE_BY_SLUG[value] || MATH_TYPE_BY_OPERATION[value] || MATH_TYPES[0];
}

function resolveChineseType(value) {
  if (value && typeof value === "object") return CHINESE_TYPE_BY_SLUG[value.slug] || CHINESE_TYPE_BY_PRESET[value.preset] || CHINESE_TYPES[0];
  return CHINESE_TYPE_BY_SLUG[value] || CHINESE_TYPE_BY_PRESET[value] || CHINESE_TYPES[0];
}

function resolveEnglishType(value) {
  if (value && typeof value === "object") return ENGLISH_TYPE_BY_SLUG[value.slug] || ENGLISH_TYPE_BY_PRESET[value.preset] || ENGLISH_TYPES[0];
  return ENGLISH_TYPE_BY_SLUG[value] || ENGLISH_TYPE_BY_PRESET[value] || ENGLISH_TYPES[0];
}

function resolveSubjectType(category, value) {
  if (category === "math") return resolveMathType(value);
  if (category === "chinese") return resolveChineseType(value);
  if (category === "english") return resolveEnglishType(value);
  return null;
}

function defaultConfig(category, subjectType = null) {
  if (category === "math") {
    const type = resolveMathType(subjectType);
    const layout = getAutoMathLayout(30, [type.operation]);
    return {
      title: "",
      mathType: type.slug,
      operations: [type.operation],
      range: 20,
      count: 30,
      columns: layout.columns,
      rows: layout.rows,
      carryMode: "mixed",
      factorMax: 9,
      timeLevel: "basic",
      clockInterval: "five",
      autoLayout: true,
      showAnswers: false,
      showMeta: true,
      fontScale: 100,
      seed: Date.now()
    };
  }
  if (category === "chinese") {
    const type = resolveChineseType(subjectType);
    return {
      title: "",
      topicType: type.slug,
      preset: type.preset,
      content: type.preset === "custom" ? "" : chinesePresets[type.preset]?.content || "",
      gridStyle: "tian",
      cellsPerRow: 8,
      traceCount: 2,
      rowsPerPage: 7,
      showPinyin: true,
      showWord: true,
      showMeta: true,
      fontScale: 100
    };
  }
  if (category === "english") {
    const type = resolveEnglishType(subjectType);
    return {
      title: "",
      topicType: type.slug,
      preset: type.preset,
      content: type.preset === "custom" ? "" : englishPresets[type.preset]?.content || "",
      traceCount: 3,
      rowsPerPage: 9,
      showHint: true,
      showMeta: true,
      fontScale: 100
    };
  }
  return {
    title: "",
    kind: "tianzige",
    pageCount: 1,
    showHeader: true,
    fontScale: 100
  };
}

function normalizeConfig(category, value = {}, subjectType = null) {
  if (category === "math") {
    const type = resolveMathType(subjectType || value.mathType || value.operations?.[0]);
    const merged = { ...defaultConfig("math", type), ...value, mathType: type.slug, operations: [type.operation] };
    const numericScale = Number(merged.fontScale);
    merged.fontScale = Number.isFinite(numericScale) ? Math.min(140, Math.max(80, numericScale)) : 100;
    return merged;
  }
  if (category === "chinese") {
    const type = resolveChineseType(subjectType || value.topicType || value.preset);
    const merged = { ...defaultConfig("chinese", type), ...value, topicType: type.slug, preset: type.preset };
    const numericScale = Number(merged.fontScale);
    merged.fontScale = Number.isFinite(numericScale) ? Math.min(140, Math.max(80, numericScale)) : 100;
    return merged;
  }
  if (category === "english") {
    const type = resolveEnglishType(subjectType || value.topicType || value.preset);
    const merged = { ...defaultConfig("english", type), ...value, topicType: type.slug, preset: type.preset };
    const numericScale = Number(merged.fontScale);
    merged.fontScale = Number.isFinite(numericScale) ? Math.min(140, Math.max(80, numericScale)) : 100;
    return merged;
  }
  const merged = { ...defaultConfig(category), ...value };
  const numericScale = Number(merged.fontScale);
  merged.fontScale = Number.isFinite(numericScale) ? Math.min(140, Math.max(80, numericScale)) : 100;
  return merged;
}

function getFontScale(config) {
  const numericScale = Number(config.fontScale);
  return (Number.isFinite(numericScale) ? Math.min(140, Math.max(80, numericScale)) : 100) / 100;
}

function applyAutoMathLayout(config) {
  const layout = getAutoMathLayout(config.count, config.operations);
  config.columns = layout.columns;
  config.rows = layout.rows;
  const columnsControl = document.querySelector('[data-config="columns"]');
  const rowsControl = document.querySelector('[data-config="rows"]');
  if (columnsControl) columnsControl.value = String(layout.columns);
  if (rowsControl) rowsControl.value = String(layout.rows);
}

const initialConfigs = Object.fromEntries(CATEGORIES.map((category) => [category, normalizeConfig(category)]));
const subjectConfigs = {
  math: Object.fromEntries(MATH_TYPES.map((type) => [type.slug, normalizeConfig("math", {}, type)])),
  chinese: Object.fromEntries(CHINESE_TYPES.map((type) => [type.slug, normalizeConfig("chinese", {}, type)])),
  english: Object.fromEntries(ENGLISH_TYPES.map((type) => [type.slug, normalizeConfig("english", {}, type)]))
};
initialConfigs.math = subjectConfigs.math.add;
initialConfigs.chinese = subjectConfigs.chinese.basic;
initialConfigs.english = subjectConfigs.english.uppercase;

const state = {
  configs: initialConfigs,
  subjectConfigs,
  results: {},
  history: loadHistory(),
  previewTimer: null
};

const app = document.querySelector("#app");
const printRoot = document.querySelector("#print-root");
const toast = document.querySelector("#toast");
const mobileButton = document.querySelector("#mobile-menu-btn");
const primaryNav = document.querySelector("#primary-nav");

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function loadHistory() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(parsed) ? parsed.filter((item) => item && CATEGORIES.includes(item.category)) : [];
  } catch {
    return [];
  }
}

function persistHistory() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.history));
  } catch {
    showToast("浏览器未允许本地保存，记录可能无法持久保留");
  }
}

let toastTimer;
function showToast(message) {
  window.clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add("show");
  toastTimer = window.setTimeout(() => toast.classList.remove("show"), 2800);
}

function parseRoute() {
  const raw = window.location.hash.replace(/^#\/?/, "").replace(/\/$/, "");
  if (!raw) return { name: "home" };
  if (raw === "history") return { name: "history" };
  const hubMatch = raw.match(/^create\/(math|chinese|english)$/);
  if (hubMatch) return { name: "subject-hub", category: hubMatch[1] };
  const topicMatch = raw.match(/^create\/(math|chinese|english)\/([a-z-]+)$/);
  if (topicMatch) {
    const type = resolveSubjectType(topicMatch[1], topicMatch[2]);
    if (type.slug === topicMatch[2]) return { name: "studio", category: topicMatch[1], typeSlug: topicMatch[2] };
  }
  if (raw === "create/template") return { name: "studio", category: "template" };
  return { name: "home" };
}

function navigate(hash) {
  const target = `#/${hash.replace(/^#?\/?/, "")}`;
  if (window.location.hash === target) render();
  else window.location.hash = target;
}

function updateActiveNav(route) {
  const active = route.name === "studio" || route.name === "subject-hub" ? route.category : route.name === "history" ? "history" : "home";
  document.querySelectorAll("[data-nav]").forEach((link) => {
    const isActive = link.dataset.nav === active;
    link.classList.toggle("active", isActive);
    if (isActive) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

function closeMobileMenu() {
  primaryNav.classList.remove("open");
  mobileButton.setAttribute("aria-expanded", "false");
}

function render() {
  const route = parseRoute();
  updateActiveNav(route);
  closeMobileMenu();

  if (route.name === "home") {
    document.title = PAGE_TITLES.home;
    app.innerHTML = renderHome();
    printRoot.innerHTML = "";
  } else if (route.name === "history") {
    document.title = PAGE_TITLES.history;
    app.innerHTML = renderHistoryPage();
    printRoot.innerHTML = "";
  } else if (route.name === "subject-hub") {
    document.title = PAGE_TITLES[route.category];
    app.innerHTML = renderSubjectHub(route.category);
    printRoot.innerHTML = "";
  } else {
    const typeSpec = route.typeSlug ? resolveSubjectType(route.category, route.typeSlug) : null;
    if (typeSpec) {
      state.configs[route.category] = state.subjectConfigs[route.category][typeSpec.slug];
      document.title = `${typeSpec.name} - 小印练习`;
    } else {
      document.title = PAGE_TITLES[route.category];
    }
    app.innerHTML = renderStudio(route.category, route.typeSlug);
    updatePreview();
  }

  window.scrollTo({ top: 0, behavior: "auto" });
}

function renderHome() {
  const features = [
    ["算", "口算即时生成", "自选加减乘除、连加连减、时间换算与认识钟表，按难度和题量自由组合。"],
    ["格", "中文字帖排版", "支持田字格、米字格和方格，自动生成拼音、例字、描红与留白位置。"],
    ["Aa", "英语书写训练", "字母、高频词、颜色词或自定义短句，标准四线三格支持多遍描红。"],
    ["纸", "常用纸面模板", "作文纸、康奈尔笔记、错题本和读书笔记，打开即可打印。"],
    ["印", "A4 直接打印", "实时预览成品版式，一键打开打印窗口，也可在打印对话框中保存为 PDF。"],
    ["存", "本地记录", "配置与历史保存在当前浏览器中，无需注册账号，断网时依然可以继续使用。"]
  ];

  const categories = [
    ["01", "数学练习", "口算、连加连减、时间单位换算、认识钟表与表内乘除。", "math", "＋"],
    ["02", "语文生字", "拼音、例词、描红与空格完整呈现，适合每日书写练习。", "chinese", "字"],
    ["03", "英语书写", "从 26 个字母到日常短句，练习标准四线三格。", "english", "Aa"],
    ["04", "打印模板", "作文纸、笔记纸、错题本等常用 A4 模板。", "template", "纸"]
  ];

  const templateSymbols = { tianzige: "田", composition: "作", fourline: "Aa", cornell: "C", mistake: "错", reading: "读" };

  return `
    <section class="hero">
      <div class="hero-inner">
        <div class="hero-copy">
          <div class="hero-kicker">免费 · 免登录 · 无需安装</div>
          <h1>高效练习，<span>成就未来</span></h1>
          <p class="hero-lead">小印练习是一款面向幼小学生的练习纸生成工具。数学口算、汉字字帖、英语书写与常用模板，都可以在这里自由配置、实时预览并直接打印。</p>
          <div class="hero-actions">
            <a class="btn btn-primary btn-lg" href="#/create/math">开始制作 <span class="btn-icon">→</span></a>
            <a class="btn btn-outline btn-lg" href="#/create/template">浏览打印模板</a>
          </div>
          <div class="hero-proof">
            <div class="proof-avatars" aria-hidden="true"><span>数</span><span>语</span><span>英</span><span>印</span></div>
            <span>一个本地工具，覆盖日常练习纸制作全流程</span>
          </div>
        </div>

        <div class="hero-board-wrap" aria-hidden="true">
          <div class="hero-board-shadow"></div>
          <div class="hero-board">
            <div class="board-top">
              <div class="board-dots"><i></i><i></i><i></i></div>
              <span>A4 实时预览</span>
            </div>
            <div class="board-content">
              <div class="board-title">
                <h2>日有所进</h2>
                <small>姓名：<u>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</u>　日期：<u>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</u></small>
              </div>
              <div class="board-grid">
                ${["天", "天", "天", "天", "天", "地", "地", "地", "地", "地", "人", "人", "人", "人", "人", "山", "山", "山", "山", "山"].map((char) => `<div class="board-cell">${char}</div>`).join("")}
              </div>
            </div>
          </div>
          <div class="floating-badge badge-one"><b>✓</b> 自动排版</div>
          <div class="floating-badge badge-two"><b>印</b> A4 一键打印</div>
        </div>
      </div>
    </section>

    <section class="section" id="features">
      <div class="container">
        <div class="section-heading">
          <span class="section-label">功能特点</span>
          <h2>为什么选择小印练习？</h2>
          <p>从出题、排版到打印，常用练习纸制作步骤都集中在一个浏览器页面里。</p>
        </div>
        <div class="feature-grid">
          ${features.map(([icon, title, copy]) => `<article class="feature-card"><div class="feature-icon">${icon}</div><h3>${title}</h3><p>${copy}</p></article>`).join("")}
        </div>
      </div>
    </section>

    <section class="section section-soft" id="generators">
      <div class="container">
        <div class="section-heading">
          <span class="section-label">选择练习类型</span>
          <h2>今天想练什么？</h2>
          <p>选择对应工具，调整左侧参数，右侧会自动更新 A4 成品预览。</p>
        </div>
        <div class="category-grid">
          ${categories.map(([number, title, copy, category, art]) => `
            <a class="category-card" href="#/create/${category}">
              <span class="category-number">${number}</span>
              <h3>${title}</h3>
              <p>${copy}</p>
              <span class="category-link">开始生成 <span>→</span></span>
              <span class="category-art" aria-hidden="true">${art}</span>
            </a>
          `).join("")}
        </div>
      </div>
    </section>

    <section class="section" id="templates">
      <div class="container">
        <div class="section-heading">
          <span class="section-label">常用纸面</span>
          <h2>打印模板，打开就能用</h2>
          <p>统一按 A4 纸张设计，适合家庭打印、课堂教学与课后整理。</p>
        </div>
        <div class="template-grid">
          ${templateList.map((template) => `
            <a class="template-card" href="#/create/template" data-template-link="${template.id}">
              <span class="template-thumb">${templateSymbols[template.id]}</span>
              <span><h3>${template.name}</h3><p>${template.description}</p></span>
            </a>
          `).join("")}
        </div>
      </div>
    </section>

    <section class="cta-section">
      <div class="container">
        <div class="cta-panel">
          <h2>现在生成一张专属练习纸</h2>
          <p>无需注册，也不限制使用次数。所有内容都只在你的浏览器中生成和保存。</p>
          <a class="btn btn-lg" href="#/create/math">立即开始 <span class="btn-icon">→</span></a>
        </div>
      </div>
    </section>

    ${renderFooter()}
  `;
}

function renderFooter() {
  return `
    <footer class="site-footer">
      <div class="container">
        <div class="footer-main">
          <div class="footer-brand">
            <a class="brand" href="#/">
              <span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M7 9c11 1 20 7 25 17-8-5-16-7-25-7V9Z" fill="#fff"/><path d="M7 22c12 0 22 5 29 15-9-4-18-5-29-4V22Z" fill="#dff6e9"/><path d="M7 35c10-1 18 1 25 7H7v-7Z" fill="#fff"/></svg></span>
              <span class="brand-name">小印<span>.练习</span></span>
            </a>
            <p>面向小学阶段的免费练习纸生成工具。数学、语文、英语和常用打印模板集中在一个页面中，内容仅在本地生成。</p>
          </div>
          <div class="footer-col"><h4>生成工具</h4><a href="#/create/math">数学口算</a><a href="#/create/chinese">汉字字帖</a><a href="#/create/english">英语书写</a><a href="#/create/template">空白模板</a></div>
          <div class="footer-col"><h4>使用说明</h4><a href="#/history">本地记录</a><a href="#features">功能特点</a><a href="#templates">打印模板</a></div>
        </div>
        <div class="footer-bottom"><span>© ${new Date().getFullYear()} 小印练习 · 本地免费工具</span><span>独立实现 · 与任何商业练习平台无隶属关系</span></div>
      </div>
    </footer>
  `;
}

function renderSubjectHub(category) {
  const info = {
    math: { label: "数学专项练习", title: "选择一种题型开始制作", intro: "九种题型分别使用独立页面和独立设置，打开后即可调整题量、版式、字号并打印 A4 练习纸。", facts: [["9", "种数学题型"], ["A4", "自动排版"], ["随机", "重新出题"]] },
    chinese: { label: "语文专项字帖", title: "选择一种字帖类型", intro: "五种字帖分别使用独立页面和独立设置，包含拼音、例词、描红数量和分页排版。", facts: [["5", "种语文类型"], ["3", "种格线"], ["自定义", "内容"]] },
    english: { label: "英语书写练习", title: "选择一种书写内容", intro: "六种英语练习分别使用独立页面，统一采用四线三格并支持多遍描红和自定义内容。", facts: [["6", "种英语类型"], ["四线", "三格"], ["自定义", "内容"]] }
  }[category];
  const types = SUBJECT_TYPES[category];
  return `
    <div class="page-shell math-hub-shell">
      <div class="math-hub-head">
        <div>
          <span class="section-label">${info.label}</span>
          <h1>${info.title}</h1>
          <p>${info.intro}</p>
        </div>
        <div class="math-hub-facts" aria-label="功能特点">
          ${info.facts.map(([value, label]) => `<span><b>${value}</b> ${label}</span>`).join("")}
        </div>
      </div>
      <div class="math-type-grid">
        ${types.map((type, index) => `
          <a class="math-type-card" href="#/create/${category}/${type.slug}" data-type-slug="${type.slug}">
            <span class="math-type-number">${String(index + 1).padStart(2, "0")}</span>
            <span class="math-type-symbol" aria-hidden="true">${type.symbol}</span>
            <h2>${type.name}</h2>
            <p>${type.description}</p>
            <span class="math-type-link">进入练习 <span>→</span></span>
          </a>
        `).join("")}
      </div>
    </div>
  `;
}

function renderStudio(category, typeSlug = null) {
  const config = state.configs[category];
  const typeSpec = typeSlug ? resolveSubjectType(category, typeSlug) : null;
  const types = SUBJECT_TYPES[category] || [];
  const tabs = typeSpec
    ? types.map((item) => `<a href="#/create/${category}/${item.slug}" class="${item.slug === typeSpec.slug ? "active" : ""}">${category === "math" ? item.name.replace("练习", "") : category === "chinese" ? item.name.replace("字帖", "") : item.name}</a>`).join("")
    : CATEGORIES.map((item) => `<a href="#/create/${item}" class="${item === category ? "active" : ""}">${CATEGORY_NAMES[item]}</a>`).join("");
  return `
    <div class="studio">
      <div class="studio-topbar ${typeSpec ? "math-studio-topbar" : ""}">
        <div class="studio-heading">
          ${typeSpec ? `<a class="studio-back-link" href="#/create/${category}">← ${{ math: "全部数学题型", chinese: "全部语文类型", english: "全部英语类型" }[category]}</a>` : ""}
          <h1>${typeSpec ? typeSpec.name : `${CATEGORY_NAMES[category]}生成器`}</h1><span>${typeSpec ? typeSpec.description : "修改参数后右侧实时预览"}</span>
        </div>
        <nav class="studio-tabs ${typeSpec ? "math-type-tabs" : ""}" aria-label="练习类型">${tabs}</nav>
      </div>
      <div class="studio-layout">
        <aside class="config-panel" aria-label="生成配置">
          ${renderConfigPanel(category, config, typeSpec)}
          <div class="config-actions">
            ${category === "template" ? "" : `<button class="btn btn-primary" type="button" data-action="regenerate">重新生成一套</button>`}
            <button class="btn btn-outline" type="button" data-action="save">保存到我的记录</button>
            <button class="btn btn-soft" type="button" data-action="reset">恢复默认设置</button>
          </div>
        </aside>
        <section class="preview-pane" aria-label="打印预览">
          <div class="preview-toolbar">
            <div class="preview-info"><strong id="preview-title">正在生成预览</strong><span id="preview-meta"></span></div>
            <div class="toolbar-actions">
              <button class="btn btn-outline" type="button" data-action="save">保存配置</button>
              <button class="btn btn-primary" type="button" data-action="print">打印 / 另存为 PDF</button>
            </div>
          </div>
          <div class="preview-stage"><div class="sheet-stack" id="preview-sheets"></div></div>
        </section>
      </div>
    </div>
  `;
}

function titleField(config, placeholder = "例如：周一数学口算") {
  return `
    <label class="field">
      <span class="field-label">练习标题 <small>留空使用默认标题</small></span>
      <input class="input" type="text" maxlength="36" value="${escapeHtml(config.title || "")}" data-config="title" placeholder="${placeholder}" />
    </label>
  `;
}

function choiceChip({ name, value, label, checked, type = "checkbox", multi = false }) {
  return `
    <label class="choice-chip">
      <input type="${type}" name="${name}" value="${escapeHtml(value)}" ${checked ? "checked" : ""} data-config="${name}" ${multi ? "data-multi=\"true\"" : ""} />
      <span>${escapeHtml(label)}</span>
    </label>
  `;
}

function toggleRow(name, title, help, checked) {
  return `
    <div class="toggle-row">
      <div class="toggle-copy"><strong>${title}</strong><small>${help}</small></div>
      <label class="switch"><input type="checkbox" data-config="${name}" data-type="boolean" ${checked ? "checked" : ""} /><span></span></label>
    </div>
  `;
}

function renderConfigPanel(category, config, typeSpec = null) {
  let panel = renderTemplateConfig(config);
  if (category === "math") panel = renderMathConfig(config, typeSpec);
  else if (category === "chinese") panel = renderChineseConfig(config, typeSpec);
  else if (category === "english") panel = renderEnglishConfig(config, typeSpec);
  return `${panel}${renderFontScaleConfig(category, config)}`;
}

function renderFontScaleConfig(category, config) {
  const descriptions = {
    math: "同时调整练习标题和口算题目字号。",
    chinese: "同时调整例字、描红字、拼音和例词字号。",
    english: "同时调整范例、描红字母和中文提示字号。",
    template: "调整模板标题和分区提示文字字号。"
  };
  const value = Math.round(Number(config.fontScale) || 100);
  return `
    <section class="config-section font-config">
      <h2>字体设置</h2>
      <label class="field">
        <span class="field-label">字体大小 <output class="font-output" data-font-output>${value}%</output></span>
        <input class="range" type="range" min="80" max="140" step="10" value="${value}" data-config="fontScale" data-type="number" aria-label="字体大小" />
        <span class="range-scale" aria-hidden="true"><span>较小 80%</span><span>标准 100%</span><span>较大 140%</span></span>
      </label>
      <p class="input-help">${descriptions[category]}屏幕预览与打印结果会同步变化。</p>
    </section>
  `;
}

function renderMathConfig(config, mathSpec) {
  const operation = mathSpec.operation;
  const basicArithmetic = operation === "add" || operation === "sub";
  const chainArithmetic = operation === "chainAdd" || operation === "chainSub" || operation === "chainMixed";
  const multiplyOrDivide = operation === "mul" || operation === "div";
  let topicSettings = "";

  if (basicArithmetic || chainArithmetic) {
    topicSettings = `
      <div class="two-fields">
        <label class="field"><span class="field-label">数值范围</span><select class="select" data-config="range" data-type="number">${mathOptions.ranges.map((value) => `<option value="${value}" ${config.range === value ? "selected" : ""}>${value} 以内</option>`).join("")}</select></label>
        <label class="field"><span class="field-label">进位规则</span><select class="select" data-config="carryMode">${mathOptions.carryModes.map((item) => `<option value="${item.value}" ${config.carryMode === item.value ? "selected" : ""}>${item.label}</option>`).join("")}</select></label>
      </div>
      <p class="input-help">${operation === "sub" || operation === "chainSub" ? "“需要进位／退位”会优先出需要退位的题目。" : chainArithmetic ? "连加、连减和加减混合按先后顺序逐步计算。" : "加减法结果不会超过所选数值范围。"}</p>
    `;
  } else if (multiplyOrDivide) {
    topicSettings = `
      <label class="field"><span class="field-label">最大因数</span><select class="select" data-config="factorMax" data-type="number">${[5, 6, 7, 8, 9].map((value) => `<option value="${value}" ${config.factorMax === value ? "selected" : ""}>${value} 以内</option>`).join("")}</select></label>
      <p class="input-help">${operation === "div" ? "生成能够整除的表内除法题，除数和商均不超过所选最大因数。" : "两个因数均不超过所选最大因数。"}</p>
    `;
  } else if (operation === "timeConvert") {
    topicSettings = `
      <label class="field"><span class="field-label">换算难度</span><select class="select" data-config="timeLevel">${mathOptions.timeLevels.map((item) => `<option value="${item.value}" ${config.timeLevel === item.value ? "selected" : ""}>${item.label}</option>`).join("")}</select></label>
      <p class="input-help">基础模式练习天、时、分、秒之间的直接换算；进阶模式会加入“1时20分＝（ ）分”和“124分＝（ ）时（ ）分”等复合单位题。</p>
    `;
  } else {
    topicSettings = `
      <label class="field"><span class="field-label">钟面刻度</span><select class="select" data-config="clockInterval">${mathOptions.clockIntervals.map((item) => `<option value="${item.value}" ${config.clockInterval === item.value ? "selected" : ""}>${item.label}</option>`).join("")}</select></label>
      <p class="input-help">钟面会按所选刻度随机生成，点击“重新生成一套”可换一批时间。</p>
    `;
  }

  return `
    <section class="config-section">
      <h2>试卷信息</h2>
      ${titleField(config)}
      ${toggleRow("showMeta", "打印姓名栏", "显示姓名、日期和用时横线", config.showMeta)}
    </section>
    <section class="config-section">
      <h2>${mathSpec.name}设置</h2>
      ${topicSettings}
    </section>
    <section class="config-section">
      <h2>题量与版式</h2>
      <div class="two-fields">
        <label class="field"><span class="field-label">题目数量</span><select class="select" data-config="count" data-type="number">${mathOptions.counts.map((value) => `<option value="${value}" ${config.count === value ? "selected" : ""}>${value} 题</option>`).join("")}</select></label>
        <label class="field"><span class="field-label">每行列数</span><select class="select" data-config="columns" data-type="number">${mathOptions.columns.map((value) => `<option value="${value}" ${config.columns === value ? "selected" : ""}>${value} 列</option>`).join("")}</select></label>
      </div>
      <label class="field"><span class="field-label">每页行数</span><select class="select" data-config="rows" data-type="number">${mathOptions.rows.map((value) => `<option value="${value}" ${config.rows === value ? "selected" : ""}>${value} 行</option>`).join("")}</select></label>
      <p class="input-help">选择题量时会自动设置合适的列数和行数，自动分配后仍可手动调整。</p>
      ${toggleRow("showAnswers", "显示参考答案", "在题目或钟面下方直接标出答案", config.showAnswers)}
    </section>
  `;
}

function renderChineseConfig(config, typeSpec) {
  return `
    <section class="config-section">
      <h2>字帖信息</h2>
      ${titleField(config, typeSpec.slug === "custom" ? "例如：我的姓名练习" : "例如：周一语文生字")}
      ${toggleRow("showMeta", "打印姓名栏", "显示姓名、日期和用时横线", config.showMeta)}
    </section>
    <section class="config-section">
      <h2>练习内容</h2>
      <label class="field"><span class="field-label">${typeSpec.slug === "custom" ? "输入练习内容" : "练习内容"} <small>每行一项，可直接修改</small></span><textarea class="textarea" data-config="content" spellcheck="false" placeholder="天|tiān|天空&#10;地|dì|大地">${escapeHtml(config.content)}</textarea><p class="input-help">格式：汉字或词语｜拼音｜组词。只填一列也可以，常用字会自动补拼音。</p></label>
    </section>
    <section class="config-section">
      <h2>格线与描红</h2>
      <div class="field"><span class="field-label">格线类型</span><div class="chip-group">${choiceChip({ name: "gridStyle", value: "tian", label: "田字格", checked: config.gridStyle === "tian", type: "radio" })}${choiceChip({ name: "gridStyle", value: "mi", label: "米字格", checked: config.gridStyle === "mi", type: "radio" })}${choiceChip({ name: "gridStyle", value: "square", label: "方格", checked: config.gridStyle === "square", type: "radio" })}</div></div>
      <div class="two-fields">
        <label class="field"><span class="field-label">每行格数</span><select class="select" data-config="cellsPerRow" data-type="number">${[6, 8, 10, 12].map((value) => `<option value="${value}" ${config.cellsPerRow === value ? "selected" : ""}>${value} 格</option>`).join("")}</select></label>
        <label class="field"><span class="field-label">描红格数</span><select class="select" data-config="traceCount" data-type="number">${[0, 1, 2, 3, 4, 5].map((value) => `<option value="${value}" ${config.traceCount === value ? "selected" : ""}>${value} 格</option>`).join("")}</select></label>
      </div>
      <label class="field"><span class="field-label">每页行数</span><select class="select" data-config="rowsPerPage" data-type="number">${[6, 7, 8, 9].map((value) => `<option value="${value}" ${config.rowsPerPage === value ? "selected" : ""}>${value} 行</option>`).join("")}</select></label>
      ${toggleRow("showPinyin", "显示拼音", "在例字上方显示拼音", config.showPinyin)}
      ${toggleRow("showWord", "显示例词", "在例字下方显示组词", config.showWord)}
    </section>
  `;
}

function renderEnglishConfig(config, typeSpec) {
  return `
    <section class="config-section">
      <h2>书写页信息</h2>
      ${titleField(config, typeSpec.slug === "custom" ? "例如：Unit 1 单词" : "例如：周一英语书写")}
      ${toggleRow("showMeta", "打印姓名栏", "显示姓名、日期和班级横线", config.showMeta)}
    </section>
    <section class="config-section">
      <h2>练习内容</h2>
      <label class="field"><span class="field-label">${typeSpec.slug === "custom" ? "输入练习内容" : "练习内容"} <small>每行一项，可直接修改</small></span><textarea class="textarea" data-config="content" spellcheck="false" placeholder="apple|苹果&#10;good morning">${escapeHtml(config.content)}</textarea><p class="input-help">格式：英文内容｜中文提示。中文提示可省略。</p></label>
    </section>
    <section class="config-section">
      <h2>描红与版式</h2>
      <div class="two-fields">
        <label class="field"><span class="field-label">描红次数</span><select class="select" data-config="traceCount" data-type="number">${[0, 1, 2, 3, 4, 5, 6].map((value) => `<option value="${value}" ${config.traceCount === value ? "selected" : ""}>${value} 遍</option>`).join("")}</select></label>
        <label class="field"><span class="field-label">每页行数</span><select class="select" data-config="rowsPerPage" data-type="number">${[7, 8, 9, 10, 11, 12].map((value) => `<option value="${value}" ${config.rowsPerPage === value ? "selected" : ""}>${value} 行</option>`).join("")}</select></label>
      </div>
      ${toggleRow("showHint", "显示中文提示", "在例词下方显示释义", config.showHint)}
    </section>
  `;
}

function renderTemplateConfig(config) {
  return `
    <section class="config-section">
      <h2>模板类型</h2>
      <div class="field">
        <div class="chip-group">
          ${templateList.map((template) => choiceChip({ name: "kind", value: template.id, label: template.name, checked: config.kind === template.id, type: "radio" })).join("")}
        </div>
      </div>
    </section>
    <section class="config-section">
      <h2>页面设置</h2>
      ${titleField(config, "例如：今日作业")}
      <label class="field"><span class="field-label">页数</span><select class="select" data-config="pageCount" data-type="number">${[1, 2, 3, 4].map((value) => `<option value="${value}" ${config.pageCount === value ? "selected" : ""}>${value} 页</option>`).join("")}</select></label>
      ${toggleRow("showHeader", "显示页面抬头", "包含标题、姓名和日期区域", config.showHeader)}
    </section>
  `;
}

function renderSheetHeader(title, kicker, showMeta, metaLabels = ["姓名", "日期", "用时"]) {
  if (!showMeta) return "";
  return `
    <header class="sheet-header">
      <div class="sheet-title-wrap"><div class="sheet-kicker">${escapeHtml(kicker)}</div><h1 class="sheet-title">${escapeHtml(title)}</h1></div>
      <div class="sheet-meta">${metaLabels.map((label, index) => `<span>${label}<i class="meta-blank${index === 2 ? " short" : ""}"></i></span>`).join("")}</div>
    </header>
  `;
}

function renderSheetFooter(pageNumber, totalPages) {
  return `<footer class="sheet-footer"><span>小印练习 · 可自由打印使用</span><span>第 ${pageNumber} / ${totalPages} 页</span></footer>`;
}

function renderClockSvg(clock) {
  const toPoint = (degrees, radius) => {
    const radians = (degrees * Math.PI) / 180;
    return { x: 60 + Math.cos(radians) * radius, y: 60 + Math.sin(radians) * radius };
  };
  const ticks = Array.from({ length: 60 }, (_, index) => {
    const angle = index * 6 - 90;
    const major = index % 5 === 0;
    const start = toPoint(angle, major ? 48 : 52);
    const end = toPoint(angle, 56);
    return `<line x1="${start.x.toFixed(2)}" y1="${start.y.toFixed(2)}" x2="${end.x.toFixed(2)}" y2="${end.y.toFixed(2)}" stroke="#4f5a54" stroke-width="${major ? 1.5 : 0.65}" stroke-linecap="round"/>`;
  }).join("");
  const numbers = Array.from({ length: 12 }, (_, index) => {
    const value = index + 1;
    const point = toPoint(value * 30 - 90, 39);
    return `<text x="${point.x.toFixed(2)}" y="${(point.y + 3.7).toFixed(2)}" text-anchor="middle" fill="#202522" font-family="Arial, sans-serif" font-size="10.5" font-weight="700">${value}</text>`;
  }).join("");
  const hourAngle = ((clock.hour % 12) + clock.minute / 60) * 30 - 90;
  const minuteAngle = clock.minute * 6 - 90;
  const hourEnd = toPoint(hourAngle, 25);
  const minuteEnd = toPoint(minuteAngle, 37);
  return `
    <svg class="clock-svg" viewBox="0 0 120 120" role="img" aria-label="模拟钟面">
      <circle cx="60" cy="60" r="56" fill="#fff" stroke="#27312c" stroke-width="1.8"/>
      ${ticks}${numbers}
      <line x1="60" y1="60" x2="${hourEnd.x.toFixed(2)}" y2="${hourEnd.y.toFixed(2)}" stroke="#202522" stroke-width="3.4" stroke-linecap="round"/>
      <line x1="60" y1="60" x2="${minuteEnd.x.toFixed(2)}" y2="${minuteEnd.y.toFixed(2)}" stroke="#202522" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="60" cy="60" r="3" fill="#2a9d64"/>
    </svg>
  `;
}

function renderMathProblem(problem, number, showAnswers) {
  const numberHtml = `<span class="problem-number">${number}.</span>`;
  if (problem.kind === "conversion") {
    const slots = problem.slots || [{ answer: problem.answer, after: problem.after }];
    const slotHtml = slots.map((slot) => `<span class="conversion-part"><span class="conversion-slot ${showAnswers ? "revealed" : ""}">（${escapeHtml(showAnswers ? slot.answer : "　")}）</span>${slot.after ? `<span class="conversion-unit">${escapeHtml(slot.after)}</span>` : ""}</span>`).join("");
    return `<div class="math-problem conversion-problem ${slots.length > 1 ? "compound-conversion" : ""}">${numberHtml}<span class="math-expression conversion-expression"><span class="conversion-before">${escapeHtml(problem.before)}</span>${slotHtml}</span></div>`;
  }
  if (problem.kind === "clock") {
    return `<div class="math-problem clock-problem">${numberHtml}<div class="clock-content">${renderClockSvg(problem.clock)}<span class="clock-read ${showAnswers ? "revealed" : ""}">${showAnswers ? escapeHtml(problem.answer) : "（　）时（　）分"}</span></div></div>`;
  }
  return `<div class="math-problem">${numberHtml}<span class="math-expression">${escapeHtml(problem.expression)}</span>${showAnswers ? `<span class="answer">${escapeHtml(problem.answer)}</span>` : ""}</div>`;
}

function renderMathSheets(result, config) {
  const totalPages = result.pages.length;
  const rowHeight = Math.max(8, Math.min(23, 232 / result.rows));
  const scale = getFontScale(config);
  const baseFonts = { 2: 20, 3: 18, 4: 17, 5: 15, 6: 12.5, 7: 11, 8: 9.5 };
  const answerAdjustment = config.showAnswers && result.columns >= 7 ? 0.8 : config.showAnswers && result.columns === 6 ? 0.5 : 0;
  const baseFont = Math.max(8.5, (baseFonts[result.columns] || 17) - answerAdjustment);
  const font = baseFont * scale;
  const conversionFont = Math.max(8.5, font * (result.columns <= 3 ? 0.94 : 0.88));
  const compoundConversionFont = Math.max(7.5, font * (result.columns <= 3 ? 0.68 : result.columns === 4 ? 0.54 : 0.5));
  const columnGap = result.columns >= 8 ? 3 : result.columns === 7 ? 3.5 : result.columns === 6 ? 4.5 : 7;
  const denseClass = result.columns >= 6 ? `dense columns-${result.columns}` : "";
  const onlyTime = result.operations.every((item) => item === "timeConvert" || item === "clockRead");
  const kicker = onlyTime ? "时间与钟表练习" : "数学练习";
  const clockSize = Math.max(7, Math.min(19, rowHeight * 0.64));
  return result.pages.map((problems, pageIndex) => `
    <article class="sheet-page math-sheet" style="--font-scale:${scale}">
      ${renderSheetHeader(result.title, kicker, config.showMeta, ["姓名", "日期", "用时"])}
      ${config.showAnswers ? `<p class="sheet-answer-note">参考答案已显示在题目中，打印前可关闭“显示参考答案”。</p>` : ""}
      <div class="math-grid ${result.perPage > 40 ? "compact" : ""} ${denseClass} ${problems.some((problem) => problem.kind === "clock") ? "has-clocks" : ""}" style="--columns:${result.columns};--math-row-height:${rowHeight.toFixed(2)}mm;--math-font:${font.toFixed(1)}px;--conversion-font:${conversionFont.toFixed(1)}px;--compound-conversion-font:${compoundConversionFont.toFixed(1)}px;--math-column-gap:${columnGap}mm;--clock-size:${clockSize.toFixed(2)}mm">
        ${problems.map((problem, index) => renderMathProblem(problem, pageIndex * result.perPage + index + 1, config.showAnswers)).join("")}
      </div>
      ${renderSheetFooter(pageIndex + 1, totalPages)}
    </article>
  `).join("");
}

function charFontSize(text, model = false) {
  const length = Array.from(text).length;
  if (model) return length > 3 ? 14 : length === 3 ? 18 : length === 2 ? 21 : 26;
  return length > 3 ? 16 : length === 3 ? 21 : length === 2 ? 27 : 35;
}

function renderChineseSheets(result, config) {
  const totalPages = result.pages.length;
  const scale = getFontScale(config);
  return result.pages.map((rows, pageIndex) => {
    const count = Math.max(1, rows.length);
    const cells = result.cellsPerRow;
    let cellSize = Math.min(24, (184 - 23 - Math.max(0, cells - 1) * 1.2) / cells);
    let rowGap = count > 1 ? Math.min(3, (239 - cellSize * count) / (count - 1)) : 3;
    rowGap = Math.max(0.8, rowGap);
    if (cellSize * count + rowGap * (count - 1) > 239) cellSize = (239 - rowGap * (count - 1)) / count;
    return `
    <article class="sheet-page chinese-sheet" style="--font-scale:${scale}">
      ${renderSheetHeader(result.title, "汉字书写练习", config.showMeta, ["姓名", "日期", "用时"])}
      <div class="char-list" style="--char-gap:${rowGap.toFixed(2)}mm">
        ${rows.map((item) => {
          const cells = Array.from({ length: result.cellsPerRow }, (_, cellIndex) => `<div class="grid-cell ${result.gridStyle}"><span class="cell-char ${cellIndex < result.traceCount ? "trace" : "blank"}">${escapeHtml(item.char)}</span></div>`).join("");
          return `
            <div class="char-row chinese-row ${result.gridStyle}" style="--char-cells:${result.cellsPerRow};--cell-size:${cellSize.toFixed(2)}mm;--trace-font:${(charFontSize(item.char) * scale).toFixed(1)}px;--model-font:${(charFontSize(item.char, true) * scale).toFixed(1)}px">
              <div class="char-model">${result.showPinyin ? `<span class="model-pinyin">${escapeHtml(item.pinyin || "")}</span>` : ""}<strong class="model-char">${escapeHtml(item.char)}</strong>${result.showWord ? `<span class="model-word">${escapeHtml(item.word || "")}</span>` : ""}</div>
              ${cells}
            </div>
          `;
        }).join("")}
      </div>
      ${renderSheetFooter(pageIndex + 1, totalPages)}
    </article>
  `;
  }).join("");
}

function englishSizes(text) {
  const length = Array.from(text).length;
  if (length <= 2) return { trace: 27, model: 18 };
  if (length <= 4) return { trace: 23, model: 15 };
  if (length <= 8) return { trace: 19, model: 13 };
  return { trace: 14, model: 11 };
}

function renderEnglishSheets(result, config) {
  const totalPages = result.pages.length;
  const scale = getFontScale(config);
  return result.pages.map((rows, pageIndex) => {
    const count = Math.max(1, rows.length);
    const gap = count > 8 ? 1.2 : 2.2;
    const rowHeight = Math.min(20, (235 - gap * (count - 1)) / count);
    return `
    <article class="sheet-page english-sheet" style="--font-scale:${scale}">
      ${renderSheetHeader(result.title, "英语规范书写", config.showMeta, ["姓名", "班级", "日期"])}
      <div class="english-list" style="--english-gap:${gap}mm">
        ${rows.map((item) => {
          const sizes = englishSizes(item.text);
          const traces = Array.from({ length: result.traceCount }, () => `<span class="english-trace">${escapeHtml(item.text)}</span>`).join("");
          return `
            <div class="english-row" style="--english-row-height:${rowHeight.toFixed(2)}mm;--english-trace-size:${(sizes.trace * scale).toFixed(1)}px;--english-model-size:${(sizes.model * scale).toFixed(1)}px">
              <div class="english-model"><strong>${escapeHtml(item.text)}</strong>${result.showHint && item.hint ? `<small>${escapeHtml(item.hint)}</small>` : ""}</div>
              <div class="english-guide">${traces}</div>
            </div>
          `;
        }).join("")}
      </div>
      ${renderSheetFooter(pageIndex + 1, totalPages)}
    </article>
  `;
  }).join("");
}

function renderTemplateBody(kind) {
  if (kind === "tianzige") {
    return `<div class="tianzi-sheet">${Array.from({ length: 120 }, () => `<div class="grid-cell tian"></div>`).join("")}</div>`;
  }
  if (kind === "composition") {
    return `<div class="composition-sheet">${Array.from({ length: 300 }, (_, index) => `<span>${index === 0 || index === 299 ? `<small class="sr-only">方格</small>` : ""}</span>`).join("")}</div><div class="composition-info"><span>每行 20 格 · 共 15 行</span><span>字数：__________</span></div>`;
  }
  if (kind === "fourline") {
    return `<div class="fourline-sheet">${Array.from({ length: 8 }, () => `<div class="english-guide"></div>`).join("")}</div>`;
  }
  if (kind === "cornell") {
    return `<div class="cornell-sheet"><div class="cornell-box"><span class="cornell-label">线索 / 关键词</span></div><div class="cornell-box"><span class="cornell-label">课堂笔记</span></div><div class="cornell-box"><span class="cornell-label">总结与复习</span></div></div>`;
  }
  if (kind === "mistake") {
    return `<div class="mistake-sheet">${Array.from({ length: 3 }, () => `<div class="mistake-card"><div class="mistake-main"><div class="template-label">题目与我的错误过程</div></div><div class="mistake-side"><div><div class="template-label">错因分析</div></div><div><div class="template-label">正确解法</div></div></div></div>`).join("")}</div>`;
  }
  return `<div class="reading-sheet"><div class="reading-box"><div class="template-label">书名 / 作者 / 阅读时间</div></div><div class="reading-box"><div class="template-label">主要人物与内容摘要</div></div><div class="reading-box wide"><div class="template-label">好词好句摘抄</div></div><div class="reading-box wide" style="min-height:55mm"><div class="template-label">我的感受与思考</div></div></div>`;
}

function renderTemplateSheets(result, config) {
  const scale = getFontScale(config);
  return Array.from({ length: result.pageCount }, (_, pageIndex) => `
    <article class="sheet-page template-sheet template-${result.kind}" style="--font-scale:${scale}">
      ${config.showHeader ? renderSheetHeader(result.title, "A4 打印模板", true, result.kind === "composition" ? ["班级", "姓名", "日期"] : ["姓名", "日期", "班级"]) : ""}
      ${renderTemplateBody(result.kind)}
      ${renderSheetFooter(pageIndex + 1, result.pageCount)}
    </article>
  `).join("");
}

function renderSheets(category, result, config) {
  if (category === "math") return renderMathSheets(result, config);
  if (category === "chinese") return renderChineseSheets(result, config);
  if (category === "english") return renderEnglishSheets(result, config);
  return renderTemplateSheets(result, config);
}

function currentCategory() {
  const route = parseRoute();
  return route.name === "studio" ? route.category : null;
}

function updatePreview() {
  const category = currentCategory();
  if (!category) return;
  const config = state.configs[category];
  const result = generateWorksheet(category, config);
  state.results[category] = result;
  const html = renderSheets(category, result, config);
  const previewContainer = document.querySelector("#preview-sheets");
  if (previewContainer) previewContainer.innerHTML = html;
  printRoot.innerHTML = html;

  const titleNode = document.querySelector("#preview-title");
  const metaNode = document.querySelector("#preview-meta");
  if (titleNode) titleNode.textContent = result.title;
  if (metaNode) {
    let detail = "";
    if (category === "math") detail = `共 ${result.total} 题 · ${result.pages.length} 页 A4`;
    else if (category === "chinese") detail = `共 ${result.total} 个练习项 · ${result.pages.length} 页 A4`;
    else if (category === "english") detail = `共 ${result.total} 项内容 · ${result.pages.length} 页 A4`;
    else detail = `${result.kindName} · ${result.pageCount} 页 A4`;
    metaNode.textContent = detail;
  }
}

function schedulePreview() {
  window.clearTimeout(state.previewTimer);
  state.previewTimer = window.setTimeout(updatePreview, 160);
}

function applyControlValue(control, category) {
  const key = control.dataset.config;
  if (!key) return;
  const config = state.configs[category];
  const type = control.dataset.type;

  if (control.dataset.multi !== undefined) {
    const values = [...document.querySelectorAll(`[data-config="${key}"][data-multi="true"]:checked`)].map((item) => item.value);
    if (!values.length) {
      control.checked = true;
      values.push(control.value);
      showToast("至少保留一种运算类型");
    }
    config[key] = values;
    if (category === "math" && key === "operations" && config.autoLayout) applyAutoMathLayout(config);
    return;
  }

  if (control.type === "radio") config[key] = control.value;
  else if (type === "boolean" || (control.type === "checkbox" && !control.dataset.multi)) config[key] = control.checked;
  else if (type === "number") config[key] = Number(control.value);
  else config[key] = control.value;

  if (category === "math" && (key === "columns" || key === "rows")) config.autoLayout = false;

  if (key === "fontScale") {
    config.fontScale = Math.min(140, Math.max(80, Number(config.fontScale) || 100));
    const output = document.querySelector("[data-font-output]");
    if (output) output.textContent = `${config.fontScale}%`;
  }

  if (key === "count" && category === "math") {
    config.autoLayout = true;
    applyAutoMathLayout(config);
  }

  if (key === "preset" && control.dataset.presetLanguage && control.dataset.presetLanguage !== category) return;

  if (key === "preset") {
    const presets = category === "chinese" ? chinesePresets : englishPresets;
    const preset = presets[control.value];
    if (preset) {
      config.content = preset.content;
      const textarea = document.querySelector(`[data-config="content"]`);
      if (textarea) textarea.value = preset.content;
    }
  }
}

function saveCurrentToHistory(silent = false) {
  const category = currentCategory();
  if (!category) return;
  const result = state.results[category] || generateWorksheet(category, state.configs[category]);
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    category,
    title: result.title,
    config: structuredClone(state.configs[category]),
    savedAt: new Date().toISOString()
  };
  state.history.unshift(entry);
  state.history = state.history.slice(0, 30);
  persistHistory();
  if (!silent) showToast("已保存到“我的记录”");
}

function formatDate(value) {
  try {
    return new Intl.DateTimeFormat("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(value));
  } catch {
    return "";
  }
}

function renderHistoryPage() {
  return `
    <div class="page-shell">
      <div class="page-title-row">
        <div><h1>我的记录</h1><p>最近保存的 ${state.history.length} 份练习配置。记录只存储在当前浏览器中。</p></div>
        ${state.history.length ? `<button class="btn btn-outline" type="button" data-action="clear-history">清空全部记录</button>` : ""}
      </div>
      ${state.history.length ? `<div class="history-grid">${state.history.map((item) => `
        <article class="history-card">
          <span class="history-type">${state.subjectConfigs[item.category] ? resolveSubjectType(item.category, item.config.topicType || item.config.mathType || item.config.preset || item.config.operations?.[0]).name : CATEGORY_NAMES[item.category]}</span>
          <h3>${escapeHtml(item.title)}</h3>
          <time datetime="${escapeHtml(item.savedAt)}">${formatDate(item.savedAt)}</time>
          <div class="history-actions"><button class="btn btn-primary" type="button" data-action="restore-history" data-id="${escapeHtml(item.id)}">恢复并打开</button><button class="btn btn-outline" type="button" data-action="delete-history" data-id="${escapeHtml(item.id)}">删除</button></div>
        </article>
      `).join("")}</div>` : `
        <div class="empty-state"><strong>还没有保存的记录</strong><p>在任意生成器中调整参数后，点击“保存到我的记录”即可在这里再次打开。</p><a class="btn btn-primary" href="#/create/math">去制作第一张练习纸</a></div>
      `}
    </div>
  `;
}

function resetCurrentConfig() {
  const route = parseRoute();
  if (route.name !== "studio") return;
  const { category, typeSlug } = route;
  const fresh = defaultConfig(category, typeSlug);
  state.configs[category] = fresh;
  if (typeSlug) state.subjectConfigs[category][typeSlug] = fresh;
  app.innerHTML = renderStudio(category, typeSlug);
  updatePreview();
  showToast("已恢复默认设置");
}

function restoreHistoryItem(id) {
  const item = state.history.find((entry) => entry.id === id);
  if (!item) return;
  if (state.subjectConfigs[item.category]) {
    const type = resolveSubjectType(item.category, item.config.topicType || item.config.mathType || item.config.preset || item.config.operations?.[0]);
    const restored = normalizeConfig(item.category, structuredClone(item.config), type);
    state.subjectConfigs[item.category][type.slug] = restored;
    state.configs[item.category] = restored;
    navigate(`create/${item.category}/${type.slug}`);
  } else {
    state.configs[item.category] = normalizeConfig(item.category, structuredClone(item.config));
    navigate(item.category === "template" ? "create/template" : `create/${item.category}`);
  }
  showToast("已恢复这份练习配置");
}

document.addEventListener("click", (event) => {
  const templateLink = event.target.closest("[data-template-link]");
  if (templateLink) {
    state.configs.template.kind = templateLink.dataset.templateLink;
    state.configs.template.title = "";
    return;
  }

  if (event.target.closest("#mobile-menu-btn")) {
    const isOpen = primaryNav.classList.toggle("open");
    mobileButton.setAttribute("aria-expanded", String(isOpen));
    return;
  }

  if (event.target.closest("#primary-nav a")) closeMobileMenu();

  const actionButton = event.target.closest("[data-action]");
  if (!actionButton) return;
  const action = actionButton.dataset.action;
  const category = currentCategory();

  if (action === "regenerate" && category) {
    state.configs[category].seed = Date.now() ^ Math.floor(Math.random() * 100000);
    updatePreview();
    showToast("已生成一套新题目");
  } else if (action === "save") {
    saveCurrentToHistory();
  } else if (action === "print") {
    updatePreview();
    saveCurrentToHistory(true);
    window.print();
  } else if (action === "reset") {
    resetCurrentConfig();
  } else if (action === "delete-history") {
    state.history = state.history.filter((entry) => entry.id !== actionButton.dataset.id);
    persistHistory();
    render();
  } else if (action === "restore-history") {
    restoreHistoryItem(actionButton.dataset.id);
  } else if (action === "clear-history") {
    if (window.confirm("确定清空全部本地练习记录吗？此操作无法撤销。")) {
      state.history = [];
      persistHistory();
      render();
    }
  }
});

document.addEventListener("change", (event) => {
  const control = event.target.closest("[data-config]");
  const category = currentCategory();
  if (!control || !category) return;
  applyControlValue(control, category);
  updatePreview();
});

document.addEventListener("input", (event) => {
  const control = event.target.closest("[data-config]");
  const category = currentCategory();
  if (!control || !category) return;
  if (control.tagName === "SELECT" || control.type === "radio" || control.type === "checkbox" || control.type === "number") return;
  applyControlValue(control, category);
  schedulePreview();
});

window.addEventListener("hashchange", render);
window.addEventListener("beforeprint", () => {
  if (currentCategory()) updatePreview();
});

render();
