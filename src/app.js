import {
  chinesePresets,
  englishPresets,
  generateWorksheet,
  getAutoMathLayout,
  getPinyinParenRowCount,
  getResponsiveMathLayout,
  mathOptions,
  pictureWritingScenes,
  templateList
} from "./generators.js?v=20261229-93";
import {
  authState,
  clearHistory as clearCloudHistory,
  deleteHistoryItem as deleteCloudHistoryItem,
  fetchHistory as fetchCloudHistory,
  importHistoryItems,
  isLoggedIn,
  login as authLogin,
  logout as authLogout,
  probeAuth,
  register as authRegister,
  saveHistoryItem as saveCloudHistoryItem
} from "./auth.js?v=20261229-93";

const STORAGE_KEY = "xiaoyin-practice-history-v1";
const THEME_STORAGE_KEY = "xiaoyin-practice-theme-v1";
const THEMES = ["emerald", "ocean", "indigo", "violet", "rose", "orange", "teal"];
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
  history: "我的记录 - 小印练习",
  account: "账号 - 小印练习"
};

const TEMPLATE_THEMES = {
  default: { label: "默认主题", lineColor: "#808080" },
  night: { label: "夜间主题", lineColor: "#475569" },
  vintageBrown: { label: "复古棕", lineColor: "#8b5e3c" },
  vintage: { label: "复古风", lineColor: "#8c6d46" },
  pastel: { label: "柔和色", lineColor: "#bd7a90" },
  classic: { label: "经典风", lineColor: "#77837d" },
  minimal: { label: "极简风", lineColor: "#64748b" },
  ocean: { label: "海洋风", lineColor: "#3b82f6" },
  forest: { label: "森林风", lineColor: "#4b7f52" },
  sunset: { label: "日落风", lineColor: "#d97757" },
  tech: { label: "科技风", lineColor: "#4f6bed" },
  elegant: { label: "优雅风", lineColor: "#8b6fb3" },
  creative: { label: "创意风", lineColor: "#5b8def" },
  cream: { label: "暖纸黄", lineColor: "#9a8972" },
  eye: { label: "护眼绿", lineColor: "#81917b" },
  mint: { label: "薄荷绿", lineColor: "#76988a" },
  rose: { label: "淡粉", lineColor: "#a8848e" }
};

const TEMPLATE_BACKGROUND_SWATCHES = [
  { value: "#ffffff", label: "白色" },
  { value: "#fffaf0", label: "米色" },
  { value: "#f3f4f6", label: "浅灰" },
  { value: "#eff7ff", label: "浅蓝" },
  { value: "#f0f7f0", label: "浅绿" },
  { value: "#fff4f8", label: "浅粉" },
  { value: "#fff8dc", label: "浅黄" }
];

const TEMPLATE_SYMBOLS = { tianzige: "田", composition: "作", fourline: "Aa", cornell: "C", mistake: "错", reading: "读", "pinyin-tian": "拼", lined: "线", dotted: "点", blank: "空" };

const TEMPLATE_SIZE_META = {
  tianzige: { label: "田字格大小", help: "控制田字格边长，常用 15–20mm；网格会自动铺满页面。", min: 10, max: 25, step: 1, defaultSize: 15, defaultMargin: 15, defaultLineWidth: 0.5 },
  composition: { label: "方格大小", help: "每行格数和行数会随方格大小自动调整，整页方格纸会铺满可用区域。", min: 5, max: 15, step: 0.5, defaultSize: 8, defaultMargin: 25, defaultLineWidth: 0.5 },
  fourline: { label: "四线间距", help: "英语四线三格中相邻线条的距离，常用 4–6mm。", min: 3, max: 8, step: 0.5, defaultSize: 5, defaultMargin: 25, defaultLineWidth: 0.5 },
  cornell: { label: "行间距", help: "正文笔记区的行距，常用 7–9mm。", min: 6, max: 15, step: 0.5, defaultSize: 7, defaultMargin: 20, defaultLineWidth: 0.5 },
  mistake: { label: "错题本行距", help: "错题整理区域的行距，建议不小于 8mm。", min: 6, max: 15, step: 0.5, defaultSize: 8, defaultMargin: 15, defaultLineWidth: 0.4 },
  reading: { label: "行间距", help: "摘抄和阅读感受区的行距，常用 7–9mm。", min: 6, max: 15, step: 0.5, defaultSize: 8, defaultMargin: 20, defaultLineWidth: 0.4 },
  "pinyin-tian": { label: "田字格大小", help: "拼音栏会按田字格高度的约 60% 自动生成，常用 18–22mm。", min: 15, max: 30, step: 1, defaultSize: 20, defaultMargin: 15, defaultLineWidth: 0.5 },
  lined: { label: "行间距", help: "横线之间的间距，常用 6–10mm，支持 4–20mm。", min: 4, max: 20, step: 0.5, defaultSize: 8, defaultMargin: 20, defaultLineWidth: 0.5 },
  dotted: { label: "点间距", help: "点阵的横纵间距，常用 4–6mm。", min: 3, max: 15, step: 0.5, defaultSize: 5, defaultMargin: 20, defaultLineWidth: 0.3 },
  blank: { label: "辅助间距", help: "空白纸不绘制网格，该数值会在切换到其他模板时继续使用。", min: 3, max: 20, step: 0.5, defaultSize: 8, defaultMargin: 20, defaultLineWidth: 0.5 }
};

function getTemplateSizeMeta(kind) {
  return TEMPLATE_SIZE_META[kind] || TEMPLATE_SIZE_META.tianzige;
}

function getTemplateKindDefaults(kind) {
  const meta = getTemplateSizeMeta(kind);
  return { lineSpacing: meta.defaultSize, margin: meta.defaultMargin, lineWidth: meta.defaultLineWidth };
}

function clampTemplateNumber(value, min, max, fallback) {
  const numeric = Number(value);
  return Math.min(max, Math.max(min, Number.isFinite(numeric) ? numeric : fallback));
}

function applyTemplateKindDefaults(config, previousKind = config.kind) {
  const previous = getTemplateKindDefaults(previousKind);
  const next = getTemplateKindDefaults(config.kind);
  if (Number(config.lineSpacing) === previous.lineSpacing) config.lineSpacing = next.lineSpacing;
  if (Number(config.margin) === previous.margin) config.margin = next.margin;
  if (Number(config.lineWidth) === previous.lineWidth) config.lineWidth = next.lineWidth;
  const meta = getTemplateSizeMeta(config.kind);
  config.lineSpacing = clampTemplateNumber(config.lineSpacing, meta.min, meta.max, meta.defaultSize);
  config.margin = clampTemplateNumber(config.margin, 8, 30, meta.defaultMargin);
  config.lineWidth = clampTemplateNumber(config.lineWidth, 0.1, 5, meta.defaultLineWidth);
}

const MATH_TYPES = [
  {
    slug: "add-sub",
    name: "加减练习",
    symbol: "±",
    description: "10／20／50／100 以内加法、减法或加减混合，支持横式和竖式。",
    defaultOperations: ["add"],
    presets: [
      { slug: "add", label: "加法练习", operations: ["add"] },
      { slug: "sub", label: "减法练习", operations: ["sub"] },
      { slug: "mixed", label: "加减混合", operations: ["add", "sub"] }
    ]
  },
  {
    slug: "chain",
    name: "连加连减",
    symbol: "＋＋",
    description: "连加、连减和三项加减混合运算，可在设置中选择练习类型。",
    defaultOperations: ["chainAdd"],
    presets: [
      { slug: "chain-add", label: "连加练习", operations: ["chainAdd"] },
      { slug: "chain-sub", label: "连减练习", operations: ["chainSub"] },
      { slug: "chain-mixed", label: "加减混合练习", operations: ["chainMixed"] }
    ]
  },
  { slug: "time-convert", operation: "timeConvert", name: "时间单位换算", symbol: "时", description: "天、时、分、秒基础换算与复合单位改写。" },
  { slug: "clock-read", operation: "clockRead", name: "认识钟表", symbol: "钟", description: "随机生成模拟钟面，练习整时、半时和几时几分。" },
  { slug: "mul", operation: "mul", name: "乘法练习", symbol: "×", description: "表内乘法口算，可设置最大因数、题量与版式。" },
  { slug: "div", operation: "div", name: "除法练习", symbol: "÷", description: "表内除法口算，自动生成能够整除的题目。" },
  { slug: "word-problems", operation: "wordProblem", name: "一年级应用题", symbol: "题", description: "排队、植树、年龄、间隔、盈亏、鸡兔同笼等18类应用题及混合题。" }
];
const MATH_TYPE_BY_SLUG = {};
const MATH_TYPE_BY_OPERATION = {};
const MATH_OPERATIONS_BY_SLUG = {};
for (const type of MATH_TYPES) {
  MATH_TYPE_BY_SLUG[type.slug] = type;
  const presets = type.presets || [{ slug: type.slug, operations: [type.operation] }];
  for (const preset of presets) {
    MATH_TYPE_BY_SLUG[preset.slug] = type;
    MATH_OPERATIONS_BY_SLUG[preset.slug] = [...preset.operations];
    for (const operation of preset.operations) MATH_TYPE_BY_OPERATION[operation] = type;
  }
}

const CHINESE_TYPES = [
  { slug: "basic", preset: "basic", name: "基础汉字字帖", symbol: "字", description: "天、地、人、日、月、水、火、山，带拼音和例词。" },
  { slug: "nature", preset: "nature", name: "自然与季节字帖", symbol: "春", description: "春夏秋冬、风雨花草等自然主题汉字。" },
  { slug: "numbers", preset: "numbers", name: "数字与方位字帖", symbol: "数", description: "一到三、上下左右中等数字与方位字。" },
  { slug: "words", preset: "words", name: "常用双字词字帖", symbol: "词", description: "朋友、学校、老师、阅读等常用双字词。" },
  { slug: "pinyin-writing-custom", preset: "pinyin-writing-custom", name: "看拼音写字", symbol: "拼", description: "内置 16 组词语，开箱即可打印；内容可直接修改，也可清空后自行输入词语、拼音和提示语。" },
  { slug: "picture-writing", preset: "picture-writing", name: "看图写话（一年级）", symbol: "图", description: "原创生活场景配四要素引导、词语宝库和写话方格。" },
  { slug: "custom", preset: "custom", name: "自定义字帖", symbol: "写", description: "自行输入汉字、词语、拼音和组词，适合姓名与听写练习。" }
];
const ENGLISH_TYPES = [
  {
    slug: "letters",
    name: "字母书写",
    symbol: "Aa",
    description: "26 个大写或小写英文字母四线三格书写练习。",
    defaultPreset: "upper",
    options: [
      { slug: "uppercase", label: "大写字母", preset: "upper" },
      { slug: "lowercase", label: "小写字母", preset: "lower" }
    ]
  },
  { slug: "sight-words", preset: "words", name: "高频基础词", symbol: "W", description: "the、and、look、good 等高频基础词。" },
  { slug: "colors", preset: "colors", name: "颜色单词", symbol: "C", description: "red、blue、green、yellow 等常用颜色词。" },
  { slug: "sentences", preset: "sentences", name: "日常短句", symbol: "S", description: "问候和学习相关的常用英语短句。" },
  { slug: "custom", preset: "custom", name: "自定义内容", symbol: "✎", description: "输入单词或句子，自行制作英语书写练习。" }
];
const SUBJECT_TYPES = { math: MATH_TYPES, chinese: CHINESE_TYPES, english: ENGLISH_TYPES };
const CHINESE_TYPE_BY_SLUG = Object.fromEntries(CHINESE_TYPES.map((type) => [type.slug, type]));
const CHINESE_TYPE_BY_PRESET = Object.fromEntries(CHINESE_TYPES.map((type) => [type.preset, type]));
const ENGLISH_TYPE_BY_SLUG = {};
const ENGLISH_TYPE_BY_PRESET = {};
const ENGLISH_PRESET_BY_SLUG = {};
for (const type of ENGLISH_TYPES) {
  ENGLISH_TYPE_BY_SLUG[type.slug] = type;
  if (type.options) ENGLISH_PRESET_BY_SLUG[type.slug] = type.defaultPreset || type.options[0].preset;
  const options = type.options || [{ slug: type.slug, preset: type.preset }];
  for (const option of options) {
    ENGLISH_TYPE_BY_SLUG[option.slug] = type;
    ENGLISH_TYPE_BY_PRESET[option.preset] = type;
    ENGLISH_PRESET_BY_SLUG[option.slug] = option.preset;
  }
}

function resolveMathType(value) {
  if (value && typeof value === "object") {
    const key = value.slug || value.mathType || value.operation || value.operations?.[0];
    return MATH_TYPE_BY_SLUG[key] || MATH_TYPE_BY_OPERATION[value.operation] || MATH_TYPE_BY_OPERATION[key] || MATH_TYPES[0];
  }
  return MATH_TYPE_BY_SLUG[value] || MATH_TYPE_BY_OPERATION[value] || MATH_TYPES[0];
}

function getMathDefaultOperations(type) {
  return [...(type.defaultOperations || type.presets?.[0]?.operations || [type.operation])];
}

function normalizeMathOperations(type, value = {}) {
  const allowed = new Set(type.presets ? type.presets.flatMap((preset) => preset.operations) : [type.operation]);
  const direct = Array.isArray(value.operations) ? [...new Set(value.operations.filter((operation) => allowed.has(operation)))] : [];
  if (direct.length) return direct;
  const legacySlug = typeof value === "string" ? value : value.mathType;
  const legacy = legacySlug ? MATH_OPERATIONS_BY_SLUG[legacySlug] : null;
  if (legacy?.length && legacy.every((operation) => allowed.has(operation))) return [...legacy];
  return getMathDefaultOperations(type);
}

function getMathPresetSlug(type, operations) {
  if (!type.presets) return "";
  const signature = [...operations].sort().join(",");
  return (type.presets.find((preset) => [...preset.operations].sort().join(",") === signature) || type.presets[0]).slug;
}

// 已下线的类型别名：旧链接与旧记录里的 "pinyin-writing" 归到看拼音写字，
// 避免 resolveChineseType 找不到时静默回落到基础汉字字帖。
const LEGACY_CHINESE_SLUGS = { "pinyin-writing": "pinyin-writing-custom" };

function resolveChineseType(value) {
  if (value && typeof value === "object") {
    const slug = value.slug || value.preset;
    return CHINESE_TYPE_BY_SLUG[slug] || CHINESE_TYPE_BY_SLUG[LEGACY_CHINESE_SLUGS[slug]] || CHINESE_TYPE_BY_PRESET[value.preset] || CHINESE_TYPES[0];
  }
  return CHINESE_TYPE_BY_SLUG[value] || CHINESE_TYPE_BY_SLUG[LEGACY_CHINESE_SLUGS[value]] || CHINESE_TYPE_BY_PRESET[value] || CHINESE_TYPES[0];
}

function resolveEnglishType(value) {
  if (value && typeof value === "object") return ENGLISH_TYPE_BY_SLUG[value.slug] || ENGLISH_TYPE_BY_SLUG[value.topicType] || ENGLISH_TYPE_BY_PRESET[value.preset] || ENGLISH_TYPES[0];
  return ENGLISH_TYPE_BY_SLUG[value] || ENGLISH_TYPE_BY_PRESET[value] || ENGLISH_TYPES[0];
}

function normalizeEnglishPreset(type, value = {}) {
  if (!type.options) return type.preset;
  const raw = typeof value === "string" ? value : value.preset ?? value.topicType;
  const mapped = ENGLISH_PRESET_BY_SLUG[raw] || (type.options.some((option) => option.preset === raw) ? raw : null);
  return type.options.some((option) => option.preset === mapped) ? mapped : type.defaultPreset;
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
    const source = typeof subjectType === "string" ? { mathType: subjectType } : subjectType || {};
    const operations = normalizeMathOperations(type, source);
    const defaultCount = type.operation === "wordProblem" ? 20 : 30;
    const layout = getAutoMathLayout(defaultCount, operations);
    return {
      title: "",
      mathType: type.slug,
      mathPreset: getMathPresetSlug(type, operations),
      operations,
      range: 20,
      count: defaultCount,
      columns: layout.columns,
      rows: layout.rows,
      carryMode: "mixed",
      factorMax: 9,
      timeLevel: "basic",
      clockInterval: "five",
      displayMode: "horizontal",
      wordProblemType: "queue",
      wordProblemDiagram: false,
      autoLayout: true,
      showAnswers: false,
      showMeta: true,
      fontScale: 100,
      fontWeight: "regular",
      seed: Date.now()
    };
  }
  if (category === "chinese") {
    const type = resolveChineseType(subjectType);
    const pinyinWriting = type.slug === "pinyin-writing" || type.slug === "pinyin-writing-custom";
    return {
      title: "",
      topicType: type.slug,
      preset: type.preset,
      content: type.preset === "custom" ? "" : chinesePresets[type.preset]?.content || (type.slug === "pinyin-writing-custom" ? chinesePresets["pinyin-writing"].content : ""),
      gridStyle: "tian",
      cellsPerRow: 8,
      parenSize: 18,
      traceCount: pinyinWriting ? 0 : 2,
      rowsPerPage: pinyinWriting ? 8 : 7,
      showPinyin: true,
      showWord: pinyinWriting ? false : true,
      showAnswer: false,
      showMeta: true,
      pictureMode: "guided",
      writingStyle: "square",
      pictureCount: 1,
      seed: Date.now(),
      printLayout: "standard",
      bookletDuplex: "double",
      bookletCover: true,
      fontScale: 100,
      fontWeight: "regular"
    };
  }
  if (category === "english") {
    const type = resolveEnglishType(subjectType);
    const preset = normalizeEnglishPreset(type, typeof subjectType === "string" ? subjectType : subjectType || {});
    return {
      title: "",
      topicType: type.slug,
      preset,
      content: preset === "custom" ? "" : englishPresets[preset]?.content || "",
      traceCount: 3,
      rowsPerPage: 9,
      showHint: true,
      showMeta: true,
      fontScale: 100,
      fontWeight: "regular"
    };
  }
  return {
    title: "",
    kind: "tianzige",
    pageCount: 1,
    showHeader: true,
    paperTheme: "classic",
    backgroundColor: "#ffffff",
    lineColor: "#77837d",
    lineStyle: "solid",
    lineWidth: 0.5,
    lineSpacing: 15,
    margin: 15,
    pageFrame: "none",
    pageFrameColor: "#8b5e3c",
    pageFrameWidth: 0.8,
    pageFrameInset: 0,
    pageFrameScope: "content",
    pageFrameTop: true,
    pageFrameRight: true,
    pageFrameBottom: true,
    pageFrameLeft: true,
    paperColumns: "one",
    watermark: "",
    showPageNumbers: true,
    printLayout: "standard",
    bookletDuplex: "double",
    bookletCover: true,
    fontScale: 100,
    fontWeight: "regular"
  };
}

function normalizeFontFields(merged) {
  const numericScale = Number(merged.fontScale);
  merged.fontScale = Number.isFinite(numericScale) ? Math.min(200, Math.max(60, numericScale)) : 100;
  merged.fontWeight = ["regular", "medium", "bold"].includes(merged.fontWeight) ? merged.fontWeight : "regular";
  return merged;
}

function normalizeConfig(category, value = {}, subjectType = null) {
  if (category === "math") {
    const requestedType = subjectType || value.mathType || value.operations?.[0];
    const type = resolveMathType(requestedType);
    const source = typeof subjectType === "string" && !value.mathType ? { ...value, mathType: subjectType } : value;
    const operations = normalizeMathOperations(type, source);
    const merged = { ...defaultConfig("math", type), ...value, mathType: type.slug, mathPreset: getMathPresetSlug(type, operations), operations };
    merged.displayMode = ["horizontal", "vertical"].includes(merged.displayMode) ? merged.displayMode : "horizontal";
    merged.wordProblemType = mathOptions.wordProblemTypes.some((item) => item.value === merged.wordProblemType) ? merged.wordProblemType : "queue";
    merged.wordProblemDiagram = merged.wordProblemDiagram === true;
    const normalized = normalizeFontFields(merged);
    if (normalized.fontScale >= 140) {
      normalized.columns = Math.min(normalized.columns, getResponsiveMathLayout(normalized.count, normalized.operations, normalized.fontScale).columns);
    }
    return normalized;
  }
  if (category === "chinese") {
    const type = resolveChineseType(subjectType || value.topicType || value.preset);
    const merged = { ...defaultConfig("chinese", type), ...value, topicType: type.slug, preset: type.preset };
    if (type.slug === "pinyin-writing" || type.slug === "pinyin-writing-custom") {
      merged.cellsPerRow = [6, 8, 10, 12].includes(Number(merged.cellsPerRow)) ? Number(merged.cellsPerRow) : 8;
      merged.rowsPerPage = [6, 8, 10, 12].includes(Number(merged.rowsPerPage)) ? Number(merged.rowsPerPage) : 8;
      merged.parenSize = clampTemplateNumber(merged.parenSize, 10, 24, 18);
      merged.showWord = merged.showWord === true;
      merged.showAnswer = merged.showAnswer === true;
    }
    return normalizeFontFields(merged);
  }
  if (category === "english") {
    const type = resolveEnglishType(subjectType || value.topicType || value.preset);
    const source = typeof subjectType === "string" && !value.topicType && !value.preset ? { ...value, topicType: subjectType } : value;
    const preset = normalizeEnglishPreset(type, source);
    const merged = { ...defaultConfig("english", type), ...value, topicType: type.slug, preset };
    return normalizeFontFields(merged);
  }
  const merged = { ...defaultConfig(category), ...value };
  const normalizedKind = templateList.some((template) => template.id === merged.kind) ? merged.kind : "tianzige";
  merged.kind = normalizedKind;
  const kindDefaults = getTemplateKindDefaults(normalizedKind);
  if (value.lineSpacing == null) merged.lineSpacing = kindDefaults.lineSpacing;
  if (value.margin == null) merged.margin = kindDefaults.margin;
  if (value.lineWidth == null) merged.lineWidth = kindDefaults.lineWidth;
  const theme = TEMPLATE_THEMES[merged.paperTheme];
  if (theme) {
    merged.lineColor = theme.lineColor;
  } else {
    merged.paperTheme = "custom";
  }
  const isHexColor = (color) => /^#[0-9a-f]{6}$/i.test(String(color || ""));
  if (!isHexColor(merged.backgroundColor)) merged.backgroundColor = "#ffffff";
  if (!isHexColor(merged.lineColor)) merged.lineColor = "#77837d";
  merged.lineStyle = ["solid", "dashed", "dotted"].includes(merged.lineStyle) ? merged.lineStyle : "solid";
  const sizeMeta = getTemplateSizeMeta(normalizedKind);
  merged.lineWidth = clampTemplateNumber(merged.lineWidth, 0.1, 5, kindDefaults.lineWidth);
  merged.lineSpacing = clampTemplateNumber(merged.lineSpacing, sizeMeta.min, sizeMeta.max, kindDefaults.lineSpacing);
  merged.margin = clampTemplateNumber(merged.margin, 8, 30, kindDefaults.margin);
  merged.pageFrame = ["none", "classic", "rounded", "dashed", "dotted", "double"].includes(merged.pageFrame) ? merged.pageFrame : "none";
  if (!isHexColor(merged.pageFrameColor)) merged.pageFrameColor = "#8b5e3c";
  merged.pageFrameWidth = clampTemplateNumber(merged.pageFrameWidth, 0.1, 5, 0.8);
  merged.pageFrameInset = clampTemplateNumber(merged.pageFrameInset, 0, 20, 0);
  merged.pageFrameScope = merged.pageFrameScope === "page" ? "page" : "content";
  merged.pageFrameTop = merged.pageFrameTop !== false;
  merged.pageFrameRight = merged.pageFrameRight !== false;
  merged.pageFrameBottom = merged.pageFrameBottom !== false;
  merged.pageFrameLeft = merged.pageFrameLeft !== false;
  merged.paperColumns = merged.paperColumns === "two" ? "two" : "one";
  merged.watermark = String(merged.watermark || "").trim().slice(0, 24);
  merged.showPageNumbers = merged.showPageNumbers !== false;
  const templateBookletTarget = getTemplateBookletPageTarget(merged);
  if (templateBookletTarget) merged.pageCount = templateBookletTarget;
  return normalizeFontFields(merged);
}

function getFontScale(config) {
  const numericScale = Number(config.fontScale);
  return (Number.isFinite(numericScale) ? Math.min(200, Math.max(60, numericScale)) : 100) / 100;
}

function getFontWeight(config) {
  return { regular: 400, medium: 500, bold: 700 }[config.fontWeight] || 400;
}

function getBookletPictureTarget(config) {
  if (config.printLayout !== "booklet32") return null;
  const doubleSided = config.bookletDuplex !== "single";
  const hasCover = config.bookletCover !== false;
  if (doubleSided) return hasCover ? 3 : 4;
  return hasCover ? 1 : 2;
}

function getTemplateBookletPageTarget(config) {
  if (config.printLayout !== "booklet32") return null;
  const doubleSided = config.bookletDuplex !== "single";
  const hasCover = config.bookletCover !== false;
  if (doubleSided) return hasCover ? 3 : 4;
  return hasCover ? 1 : 2;
}

function applyAutoMathLayout(config) {
  const layout = getResponsiveMathLayout(config.count, config.operations, config.fontScale);
  config.columns = layout.columns;
  config.rows = layout.rows;
  const columnsControl = document.querySelector('[data-config="columns"]');
  const rowsControl = document.querySelector('[data-config="rows"]');
  if (columnsControl) columnsControl.value = String(layout.columns);
  if (rowsControl) rowsControl.value = String(layout.rows);
}

function enforceMathColumnLimit(config) {
  const layout = getResponsiveMathLayout(config.count, config.operations, config.fontScale);
  if (config.columns <= layout.columns) return false;
  config.columns = layout.columns;
  const columnsControl = document.querySelector('[data-config="columns"]');
  if (columnsControl) columnsControl.value = String(config.columns);
  return true;
}

const initialConfigs = Object.fromEntries(CATEGORIES.map((category) => [category, normalizeConfig(category)]));
const subjectConfigs = {
  math: Object.fromEntries(MATH_TYPES.map((type) => [type.slug, normalizeConfig("math", {}, type)])),
  chinese: Object.fromEntries(CHINESE_TYPES.map((type) => [type.slug, normalizeConfig("chinese", {}, type)])),
  english: Object.fromEntries(ENGLISH_TYPES.map((type) => [type.slug, normalizeConfig("english", {}, type)]))
};
initialConfigs.math = subjectConfigs.math["add-sub"];
initialConfigs.chinese = subjectConfigs.chinese.basic;
initialConfigs.english = subjectConfigs.english.letters;

const state = {
  configs: initialConfigs,
  subjectConfigs,
  results: {},
  history: loadHistory(),
  historyMode: "local", // "local" 未登录或后端不可用；"cloud" 已登录
  previewTimer: null
};
const pinyinAnswerDrafts = new Map();

const app = document.querySelector("#app");
const printRoot = document.querySelector("#print-root");
const toast = document.querySelector("#toast");
const mobileButton = document.querySelector("#mobile-menu-btn");
const primaryNav = document.querySelector("#primary-nav");
const themeButton = document.querySelector("#theme-trigger");
const themeMenu = document.querySelector("#theme-menu");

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
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) =>
      item &&
      CATEGORIES.includes(item.category) &&
      typeof item.id === "string" &&
      item.config &&
      typeof item.config === "object"
    );
  } catch {
    return [];
  }
}

function persistHistory() {
  const write = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(state.history));
  try {
    write();
    return { ok: true, trimmed: false };
  } catch (error) {
    const quotaError = error?.name === "QuotaExceededError" || error?.code === 22 || error?.code === 1014;
    if (!quotaError) {
      showToast("浏览器未允许本地保存，记录可能无法持久保留");
      return { ok: false, trimmed: false };
    }
  }

  let trimmed = false;
  while (state.history.length > 1) {
    state.history.pop();
    trimmed = true;
    try {
      write();
      return { ok: true, trimmed };
    } catch (error) {
      if (error?.name !== "QuotaExceededError" && error?.code !== 22 && error?.code !== 1014) break;
    }
  }

  state.history = [];
  try {
    write();
  } catch {
    showToast("浏览器未允许本地保存，记录可能无法持久保留");
    return { ok: false, trimmed };
  }
  showToast("当前记录内容过大，无法保存到本地");
  return { ok: false, trimmed };
}

function clearLocalHistory() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // 隐私模式下可能不可写，忽略即可
  }
}

function isValidHistoryItem(item) {
  return Boolean(
    item &&
    CATEGORIES.includes(item.category) &&
    typeof item.id === "string" &&
    item.config &&
    typeof item.config === "object"
  );
}

// 已登录时载入服务端记录；失败时退回本地记录，保证离线仍可用。
async function syncHistoryFromCloud() {
  if (!isLoggedIn()) {
    state.historyMode = "local";
    state.history = loadHistory();
    return;
  }
  const items = await fetchCloudHistory();
  if (!items) {
    state.historyMode = "local";
    state.history = loadHistory();
    showToast("无法连接账号服务，已切换为本机记录");
    return;
  }
  state.historyMode = "cloud";
  state.history = items.filter(isValidHistoryItem);
}

// 登录成功后把本机记录导入当前账号，导入成功后清空本机，避免重复导入。
async function migrateLocalHistoryToCloud() {
  const local = loadHistory().filter(isValidHistoryItem);
  if (!local.length) return 0;
  const result = await importHistoryItems(local);
  if (!result || !result.imported) return 0;
  clearLocalHistory();
  return result.imported;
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
  if (raw === "account") return { name: "account" };
  const hubMatch = raw.match(/^create\/(math|chinese|english)$/);
  if (hubMatch) return { name: "subject-hub", category: hubMatch[1] };
  const topicMatch = raw.match(/^create\/(math|chinese|english)\/([a-z-]+)$/);
  if (topicMatch) {
    const type = resolveSubjectType(topicMatch[1], topicMatch[2]);
    const legacyMathOperations = topicMatch[1] === "math" && topicMatch[2] !== type.slug ? MATH_OPERATIONS_BY_SLUG[topicMatch[2]] : null;
    const legacyEnglishPreset = topicMatch[1] === "english" && topicMatch[2] !== type.slug ? ENGLISH_PRESET_BY_SLUG[topicMatch[2]] : null;
    const legacyChineseSlug = topicMatch[1] === "chinese" && topicMatch[2] !== type.slug ? LEGACY_CHINESE_SLUGS[topicMatch[2]] : null;
    if (type.slug === topicMatch[2] || legacyMathOperations || legacyEnglishPreset || legacyChineseSlug) {
      return { name: "studio", category: topicMatch[1], typeSlug: type.slug, legacyMathOperations, legacyEnglishPreset };
    }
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
  const active = route.name === "studio" || route.name === "subject-hub" ? route.category : route.name === "history" ? "history" : route.name === "account" ? "account" : "home";
  document.querySelectorAll("[data-nav]").forEach((link) => {
    const isActive = link.dataset.nav === active;
    link.classList.toggle("active", isActive);
    if (isActive) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

function closeMobileMenu() {
  setMobileMenuState(false);
}

function setMobileMenuState(isOpen) {
  primaryNav.classList.toggle("open", isOpen);
  mobileButton.setAttribute("aria-expanded", String(isOpen));
  const label = document.querySelector("#mobile-menu-label");
  if (label) label.textContent = isOpen ? "关闭导航" : "打开导航";
}

function setThemeMenuState(isOpen) {
  themeMenu.hidden = !isOpen;
  themeButton.setAttribute("aria-expanded", String(isOpen));
}

function applyTheme(value, persist = true) {
  const theme = THEMES.includes(value) ? value : "emerald";
  document.documentElement.dataset.theme = theme;
  const accent = getComputedStyle(document.documentElement).getPropertyValue("--green").trim();
  const meta = document.querySelector("#theme-color-meta");
  if (meta && accent) meta.setAttribute("content", accent);
  document.querySelectorAll("[data-theme-option]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.themeOption === theme));
  });
  if (persist) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {}
  }
}

applyTheme(document.documentElement.dataset.theme, false);

function render() {
  const route = parseRoute();
  updateActiveNav(route);
  closeMobileMenu();
  setThemeMenuState(false);
  if (route.name !== "studio") setPrintPageStyle();

  if (route.name === "home") {
    document.title = PAGE_TITLES.home;
    app.innerHTML = renderHome();
    printRoot.innerHTML = "";
  } else if (route.name === "history") {
    document.title = PAGE_TITLES.history;
    app.innerHTML = renderHistoryPage();
    printRoot.innerHTML = "";
  } else if (route.name === "account") {
    document.title = PAGE_TITLES.account;
    app.innerHTML = renderAccountPage();
    printRoot.innerHTML = "";
  } else if (route.name === "subject-hub") {
    document.title = PAGE_TITLES[route.category];
    app.innerHTML = renderSubjectHub(route.category);
    printRoot.innerHTML = "";
  } else if (requiresAuth()) {
    // 未登录时工作台不可用，但允许浏览到这一步。
    document.title = "请先登录 - 小印练习";
    app.innerHTML = renderLockedPage("练习纸生成器", "登录后即可出题、保存和打印练习纸。");
    printRoot.innerHTML = "";
  } else {
    const typeSpec = route.typeSlug ? resolveSubjectType(route.category, route.typeSlug) : null;
    if (typeSpec) {
      const config = state.subjectConfigs[route.category][typeSpec.slug];
      if (route.category === "math" && route.legacyMathOperations) {
        config.operations = [...route.legacyMathOperations];
        config.mathPreset = getMathPresetSlug(typeSpec, config.operations);
        if (config.autoLayout) applyAutoMathLayout(config);
        window.history.replaceState(null, "", `#/create/math/${typeSpec.slug}`);
      }
      if (route.category === "english" && route.legacyEnglishPreset) {
        config.preset = route.legacyEnglishPreset;
        config.content = englishPresets[config.preset]?.content || "";
        window.history.replaceState(null, "", `#/create/english/${typeSpec.slug}`);
      }
      state.configs[route.category] = config;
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
    ["格", "中文字帖排版", "支持田字格、米字格、方格与看拼音写字，自动生成拼音、例字、提示和留白位置。"],
    ["Aa", "英语书写训练", "字母、高频词、颜色词或自定义短句，标准四线三格支持多遍描红。"],
    ["纸", "10 种常用纸面", "田字格、横线、点阵、作文纸和笔记模板，纸色、线条、边框与水印均可调整。"],
    ["印", "A4 直接打印", "实时预览成品版式，一键打开打印窗口，也可在打印对话框中保存为 PDF。"],
    ["存", "本地记录", "配置与历史保存在当前浏览器中，无需注册账号，断网时依然可以继续使用。"]
  ];

  const categories = [
    ["01", "数学练习", "口算、连加连减、时间单位换算、认识钟表与表内乘除。", "math", "＋"],
    ["02", "语文练习", "汉字字帖、看拼音写字、拼音例词与一年级看图写话，适合每日语文训练。", "chinese", "字"],
    ["03", "英语书写", "从 26 个字母到日常短句，练习标准四线三格。", "english", "Aa"],
    ["04", "打印模板", "作文纸、笔记纸、错题本等常用 A4 模板。", "template", "纸"]
  ];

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
              <span class="template-thumb">${TEMPLATE_SYMBOLS[template.id]}</span>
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
          <div class="footer-col"><h4>生成工具</h4><a href="#/create/math">数学口算</a><a href="#/create/chinese">语文练习</a><a href="#/create/english">英语书写</a><a href="#/create/template">空白模板</a></div>
          <div class="footer-col"><h4>使用说明</h4><a href="#/history">本地记录</a><a href="#features">功能特点</a><a href="#templates">打印模板</a></div>
        </div>
        <div class="footer-bottom"><span>© ${new Date().getFullYear()} 小印练习 · 本地免费工具</span><span>独立实现 · 与任何商业练习平台无隶属关系</span></div>
      </div>
    </footer>
  `;
}

function renderSubjectHub(category) {
  const info = {
    math: { label: "数学专项练习", title: "选择一种题型开始制作", intro: "七种练习页面覆盖加减、连加连减、时间换算、钟表、乘除法和18类一年级应用题，打开后即可调整题型、题量、版式并打印 A4 练习纸。", facts: [["7", "种数学练习"], ["18", "类应用题"], ["A4", "自动排版"]] },
    chinese: { label: "语文专项字帖", title: "选择一种字帖类型", intro: "七种语文练习分别使用独立页面，包含字帖、看拼音写字、描红、拼音例词和一年级看图写话。", facts: [["7", "种语文类型"], ["3", "种格线"], ["原创", "写话场景"]] },
    english: { label: "英语书写练习", title: "选择一种书写内容", intro: "五种英语练习统一采用四线三格，字母书写卡片可切换大写与小写，并支持多遍描红和自定义内容。", facts: [["5", "种英语类型"], ["四线", "三格"], ["自定义", "内容"]] }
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
  let panel = "";
  if (category === "math") panel = renderMathConfig(config, typeSpec);
  else if (category === "chinese") {
    panel = typeSpec.slug === "picture-writing" ? renderPictureWritingConfig(config) : typeSpec.slug.startsWith("pinyin-writing") ? renderPinyinWritingConfig(config) : renderChineseConfig(config, typeSpec);
    panel += renderPrintLayoutConfig(config);
  }
  else if (category === "english") panel = renderEnglishConfig(config, typeSpec);
  else if (category === "template") {
    panel = renderTemplateConfig(config);
    panel += renderTemplateStyleConfig(config);
    panel += renderTemplateFrameConfig(config);
    panel += renderPrintLayoutConfig(config, "A4 模式按所选页数生成标准纸张；小册子模式生成 130×185mm 小页并拼成 A4 横向版式，按单双面和封面自动补足内容页，避免半张空白。双面按短边翻转打印对折，单面沿中线裁开后叠放。");
  }
  return category === "template" ? panel : `${panel}${renderFontScaleConfig(category, config)}`;
}

function renderFontScaleConfig(category, config) {
  const descriptions = {
    math: "同时调整练习标题和题目的字号与粗细。",
    chinese: "同时调整例字、描红字、拼音和例词的字号与粗细。",
    english: "同时调整范例、描红字母和中文提示的字号与粗细。"
  };
  const value = Math.round(Number(config.fontScale) || 100);
  return `
    <section class="config-section font-config">
      <h2>字体设置</h2>
      <label class="field">
        <span class="field-label">字体大小 <output class="font-output" data-font-output>${value}%</output></span>
        <input class="range" type="range" min="60" max="200" step="10" value="${value}" data-config="fontScale" data-type="number" aria-label="字体大小" />
        <span class="range-scale" aria-hidden="true"><span>较小 60%</span><span>标准 100%</span><span>较大 200%</span></span>
      </label>
      <label class="field"><span class="field-label">字体粗细</span><select class="select" data-config="fontWeight"><option value="regular" ${config.fontWeight !== "medium" && config.fontWeight !== "bold" ? "selected" : ""}>常规（400）</option><option value="medium" ${config.fontWeight === "medium" ? "selected" : ""}>中等（500）</option><option value="bold" ${config.fontWeight === "bold" ? "selected" : ""}>加粗（700）</option></select></label>
      <p class="input-help">${descriptions[category]}屏幕预览与打印结果会同步变化。</p>
    </section>
  `;
}

function renderMathConfig(config, mathSpec) {
  const operation = mathSpec.operation;
  const basicArithmetic = mathSpec.slug === "add-sub";
  const chainArithmetic = mathSpec.slug === "chain";
  const multiplyOrDivide = operation === "mul" || operation === "div";
  const columnOptions = operation === "wordProblem" ? [1, ...mathOptions.columns] : mathOptions.columns;
  let topicSettings = "";

  if (basicArithmetic || chainArithmetic) {
    topicSettings = `
      ${mathSpec.presets ? `<div class="field"><span class="field-label">练习类型</span><div class="chip-group">${mathSpec.presets.map((item) => choiceChip({ name: "mathPreset", value: item.slug, label: item.label, checked: config.mathPreset === item.slug, type: "radio" })).join("")}</div></div>` : ""}
      ${basicArithmetic ? `<div class="field"><span class="field-label">算式形式</span><div class="chip-group">${mathOptions.displayModes.map((item) => choiceChip({ name: "displayMode", value: item.value, label: item.label, checked: config.displayMode === item.value, type: "radio" })).join("")}</div></div>` : ""}
      <div class="two-fields">
        <label class="field"><span class="field-label">数值范围</span><select class="select" data-config="range" data-type="number">${mathOptions.ranges.map((value) => `<option value="${value}" ${config.range === value ? "selected" : ""}>${value} 以内</option>`).join("")}</select></label>
        <label class="field"><span class="field-label">进位规则</span><select class="select" data-config="carryMode">${mathOptions.carryModes.map((item) => `<option value="${item.value}" ${config.carryMode === item.value ? "selected" : ""}>${item.label}</option>`).join("")}</select></label>
      </div>
      <p class="input-help">${chainArithmetic ? "连加、连减和三项加减混合按先后顺序逐步计算；进位／退位规则会应用到每道题。" : "加减法结果不会超过所选数值范围；进位／退位规则会应用到每道题。"}</p>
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
  } else if (operation === "wordProblem") {
    topicSettings = `
      <label class="field"><span class="field-label">应用题类型</span><select class="select" data-config="wordProblemType">${mathOptions.wordProblemTypes.map((item) => `<option value="${item.value}" ${config.wordProblemType === item.value ? "selected" : ""}>${item.label}</option>`).join("")}</select></label>
      ${toggleRow("wordProblemDiagram", "画图思路", "显示答案时在右侧展示点图、线段图、集合图等示意图", config.wordProblemDiagram)}
      <p class="input-help">支持 18 类题型和混合题；每次随机生成情境和数字，题目会自动去重；开启“显示参考答案”后会同时显示答案和简短解题思路。</p>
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
        <label class="field"><span class="field-label">每行列数</span><select class="select" data-config="columns" data-type="number">${columnOptions.map((value) => `<option value="${value}" ${config.columns === value ? "selected" : ""}>${value} 列</option>`).join("")}</select></label>
      </div>
      <label class="field"><span class="field-label">每页行数</span><select class="select" data-config="rows" data-type="number">${mathOptions.rows.map((value) => `<option value="${value}" ${config.rows === value ? "selected" : ""}>${value} 行</option>`).join("")}</select></label>
      <p class="input-help">选择题量时会自动设置合适的列数和行数，自动分配后仍可手动调整；字体达到 140% 及以上时会自动减少列数并按需增加页数，避免算式换行。</p>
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

function renderPinyinWritingConfig(config) {
  return `
    <section class="config-section">
      <h2>字帖信息</h2>
      ${titleField(config, "例如：今日看拼音写字")}
      ${toggleRow("showMeta", "打印姓名栏", "显示姓名、日期和用时横线", config.showMeta)}
    </section>
    <section class="config-section">
      <h2>练习内容</h2>
      <label class="field"><span class="field-label">看拼音写字内容 <small>每行一题，可直接修改</small></span><textarea class="textarea" data-config="content" spellcheck="false" placeholder="朋友|peng you|一起学习、玩耍的人&#10;学校|xue2 xiao4|学习的地方">${escapeHtml(config.content)}</textarea><p class="input-help">格式：汉字或词语｜拼音｜提示语；也可直接输入“汉字 拼音”、只输入汉字或只输入拼音。只输入拼音时，空格后会自动进入下一个括号。按词补全拼音：朋友｜peng you → péng you；纯拼音只转换带数字的音节，如 xue2 xiao4 → xué xiào，不加数字的音节保持原样。也可用“拼音｜提示语”，如 peng you｜一起学习的人。</p></label>
    </section>
    <section class="config-section">
      <h2>格线与提示</h2>
      <div class="field"><span class="field-label">格线类型</span><div class="chip-group">${choiceChip({ name: "gridStyle", value: "tian", label: "田字格", checked: config.gridStyle === "tian", type: "radio" })}${choiceChip({ name: "gridStyle", value: "mi", label: "米字格", checked: config.gridStyle === "mi", type: "radio" })}${choiceChip({ name: "gridStyle", value: "square", label: "方格", checked: config.gridStyle === "square", type: "radio" })}${choiceChip({ name: "gridStyle", value: "paren", label: "括号格", checked: config.gridStyle === "paren", type: "radio" })}</div></div>
      <div class="two-fields">
        <label class="field"><span class="field-label">每行格数</span><select class="select" data-config="cellsPerRow" data-type="number">${[6, 8, 10, 12].map((value) => `<option value="${value}" ${Number(config.cellsPerRow) === value ? "selected" : ""}>${value} 格</option>`).join("")}</select></label>
        <label class="field"><span class="field-label">每页题数</span><select class="select" data-config="rowsPerPage" data-type="number">${[6, 8, 10, 12].map((value) => `<option value="${value}" ${Number(config.rowsPerPage) === value ? "selected" : ""}>${value} 题</option>`).join("")}</select></label>
      </div>
      <label class="field"><span class="field-label">括号格大小 <small>10–24mm</small></span><select class="select" data-config="parenSize" data-type="number">${Array.from({ length: 15 }, (_, index) => index + 10).map((value) => `<option value="${value}" ${Number(config.parenSize) === value ? "selected" : ""}>${value} mm</option>`).join("")}</select></label>
      ${toggleRow("showWord", "显示提示语", "在题目下方显示词语或意义提示", config.showWord === true)}
      ${toggleRow("showAnswer", "显示答案", "在空格中浅色显示正确汉字，便于核对", config.showAnswer === true)}
      <p class="input-help">每行格数会完整铺满页面，不足一页的题目会自动补空白方格；括号格大小仅对“括号格”生效，并会按每页行数自动限制最大尺寸。</p>
    </section>
  `;
}

function renderPictureWritingConfig(config) {
  return `
    <section class="config-section">
      <h2>写话页信息</h2>
      ${titleField(config, "例如：周末看图写话")}
      ${toggleRow("showMeta", "打印姓名栏", "显示姓名、日期和用时横线", config.showMeta)}
    </section>
    <section class="config-section">
      <h2>一年级专项设置</h2>
      <label class="field"><span class="field-label">训练模式</span><select class="select" data-config="pictureMode"><option value="model" ${config.pictureMode === "model" ? "selected" : ""}>范文学习（五要素示范）</option><option value="guided" ${config.pictureMode === "guided" ? "selected" : ""}>一句话启蒙（抓要素写句子）</option><option value="independent" ${config.pictureMode === "independent" ? "selected" : ""}>六要素提高（起因经过结果）</option></select></label>
      <div class="two-fields">
        <label class="field"><span class="field-label">写话格式</span><select class="select" data-config="writingStyle"><option value="square" ${config.writingStyle === "square" ? "selected" : ""}>写话方格</option><option value="lines" ${config.writingStyle === "lines" ? "selected" : ""}>横线</option></select></label>
        <label class="field"><span class="field-label">训练题数</span><select class="select" data-config="pictureCount" data-type="number">${[1, 2, 3, 4].map((value) => `<option value="${value}" ${Number(config.pictureCount) === value ? "selected" : ""}>${value} 题</option>`).join("")}</select></label>
      </div>
      <p class="input-help">内置 144 道不重复题目，三种模式均可使用全部题目，每页一道，场景会随机分配；点击“重新生成一套”可更换题目。范文模式带拼音和五要素，一句话模式带选择题和句式填空，六要素模式带双图与起因、经过、结果。</p>
    </section>
  `;
}

function renderPrintLayoutConfig(config, helpText = "小册子只显示真实内容页。单面关闭封面自动排 2 页，开启封面排“封面＋1 页”；双面关闭封面自动排 4 页，开启封面排“封面＋3 页”，让 A4 正反面充分利用。看图写话自动生成对应数量的随机题，字帖自动平均分配行数；双面按“短边翻转”打印对折，单面沿中线裁开后叠放装订。") {
  return `
    <section class="config-section">
      <h2>打印版式</h2>
      <label class="field"><span class="field-label">页面规格</span><select class="select" data-config="printLayout"><option value="standard" ${config.printLayout !== "booklet32" ? "selected" : ""}>A4 标准练习纸（210×297mm）</option><option value="booklet32" ${config.printLayout === "booklet32" ? "selected" : ""}>32 开练习本小册子（130×185mm）</option></select></label>
      <label class="field"><span class="field-label">小册子打印方式</span><select class="select" data-config="bookletDuplex"><option value="double" ${config.bookletDuplex !== "single" ? "selected" : ""}>双面打印（正面／反面拼版）</option><option value="single" ${config.bookletDuplex === "single" ? "selected" : ""}>单面打印（连续两页拼版）</option></select></label>
      ${toggleRow("bookletCover", "生成小册子封面", "关闭后直接从第一个有内容的练习页开始", config.bookletCover !== false)}
      <p class="input-help">${helpText}</p>
    </section>
  `;
}

function renderEnglishConfig(config, typeSpec) {
  return `
    ${typeSpec.options ? `<section class="config-section"><h2>字母设置</h2><div class="field"><span class="field-label">练习类型</span><div class="chip-group">${typeSpec.options.map((item) => choiceChip({ name: "preset", value: item.preset, label: item.label, checked: config.preset === item.preset, type: "radio" })).join("")}</div></div><p class="input-help">切换后会同步更新 26 个英文字母的练习内容。</p></section>` : ""}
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
  const bookletPageCount = getTemplateBookletPageTarget(config);
  const pageCount = bookletPageCount || config.pageCount;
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
      <label class="field"><span class="field-label">页数</span><select class="select" data-config="pageCount" data-type="number" ${bookletPageCount ? "disabled" : ""}>${[1, 2, 3, 4].map((value) => `<option value="${value}" ${pageCount === value ? "selected" : ""}>${value} 页</option>`).join("")}</select></label>
      ${bookletPageCount ? `<p class="input-help">小册子模式已按单双面和封面自动补足 ${bookletPageCount} 张内容页，避免拼版留白。</p>` : ""}
      ${toggleRow("showHeader", "显示页面抬头", "包含标题、姓名和日期区域", config.showHeader)}
    </section>
  `;
}

function renderTemplateStyleConfig(config) {
  const sizeMeta = getTemplateSizeMeta(config.kind);
  const backgroundColor = String(config.backgroundColor || "").toLowerCase();
  const hasPresetBackground = TEMPLATE_BACKGROUND_SWATCHES.some((item) => item.value === backgroundColor);
  const numberInput = (key, value, min, max, step, unit, extra = "") => `<div class="unit-input"><input class="input" type="number" min="${min}" max="${max}" step="${step}" value="${value}" data-config="${key}" data-type="number" ${extra} /><span>${unit}</span></div>`;
  return `
    <section class="config-section">
      <h2>纸张样式</h2>
      <label class="field"><span class="field-label">模板主题</span><select class="select" data-config="paperTheme">${Object.entries(TEMPLATE_THEMES).map(([value, item]) => `<option value="${value}" ${config.paperTheme === value ? "selected" : ""}>${item.label}</option>`).join("")}<option value="custom" ${config.paperTheme === "custom" ? "selected" : ""}>自定义</option></select></label>
      <p class="input-help">主题只切换线条色，标题、页眉和标签同步使用该颜色；背景请用下方色卡独立搭配。</p>
      <div class="field">
        <span class="field-label">背景颜色</span>
        <div class="color-swatch-grid" role="radiogroup" aria-label="背景颜色">
          ${TEMPLATE_BACKGROUND_SWATCHES.map((item) => `<label class="color-swatch-option${item.value === backgroundColor ? " selected" : ""}" title="${item.label}"><input type="radio" name="templateBackgroundColor" value="${item.value}" data-config="backgroundColor" ${item.value === backgroundColor ? "checked" : ""} /><span class="color-swatch-chip" style="--swatch-color:${item.value}" aria-hidden="true"></span><small>${item.label}</small></label>`).join("")}
          <label class="color-swatch-option color-swatch-custom${hasPresetBackground ? "" : " selected"}" title="自定义背景颜色"><input type="color" value="${escapeHtml(config.backgroundColor)}" data-config="backgroundColor" aria-label="自定义背景颜色" /><span class="color-swatch-chip" style="--swatch-color:${escapeHtml(config.backgroundColor)}" aria-hidden="true"></span><small>自定义</small></label>
        </div>
      </div>
      <div class="two-fields">
        <label class="field"><span class="field-label">线条颜色</span><input class="color-input" type="color" value="${escapeHtml(config.lineColor)}" data-config="lineColor" /></label>
        <label class="field"><span class="field-label">线条样式</span><select class="select" data-config="lineStyle"><option value="solid" ${config.lineStyle === "solid" ? "selected" : ""}>实线</option><option value="dashed" ${config.lineStyle === "dashed" ? "selected" : ""}>虚线</option><option value="dotted" ${config.lineStyle === "dotted" ? "selected" : ""}>点线</option></select></label>
      </div>
      <div class="two-fields">
        <label class="field"><span class="field-label">线条粗细</span>${numberInput("lineWidth", config.lineWidth, 0.1, 5, 0.1, "px")}</label>
        <label class="field"><span class="field-label" data-template-size-label>${sizeMeta.label}</span>${numberInput("lineSpacing", config.lineSpacing, sizeMeta.min, sizeMeta.max, sizeMeta.step, "mm", config.kind === "blank" ? "disabled" : "")}</label>
      </div>
      <div class="two-fields">
        <label class="field"><span class="field-label">页边距</span>${numberInput("margin", config.margin, 8, 30, 1, "mm")}</label>
        <label class="field"><span class="field-label">纸张分栏</span><select class="select" data-config="paperColumns"><option value="one" ${config.paperColumns !== "two" ? "selected" : ""}>单栏</option><option value="two" ${config.paperColumns === "two" ? "selected" : ""}>左右两栏</option></select></label>
      </div>
      <p class="input-help" data-template-size-help>${sizeMeta.help} 页边距用于 A4 模式；左右两栏适用于横线纸、点阵纸和空白纸。</p>
    </section>
    <section class="config-section">
      <h2>水印与页码</h2>
      <label class="field"><span class="field-label">水印文字 <small>留空不显示</small></span><input class="input" type="text" maxlength="24" value="${escapeHtml(config.watermark || "")}" data-config="watermark" placeholder="例如：小印练习" /></label>
      ${toggleRow("showPageNumbers", "显示页码", "在页脚右侧显示当前页码和总页数", config.showPageNumbers !== false)}
    </section>
  `;
}

function renderTemplateFrameConfig(config) {
  const frameSides = [
    ["pageFrameTop", "上边", config.pageFrameTop !== false],
    ["pageFrameRight", "右边", config.pageFrameRight !== false],
    ["pageFrameBottom", "下边", config.pageFrameBottom !== false],
    ["pageFrameLeft", "左边", config.pageFrameLeft !== false]
  ];
  const numberInput = (key, value, min, max, step, unit) => `<div class="unit-input"><input class="input" type="number" min="${min}" max="${max}" step="${step}" value="${value}" data-config="${key}" data-type="number" /><span>${unit}</span></div>`;
  return `
    <section class="config-section template-frame-config">
      <h2>页面边框 / 装饰</h2>
      <div class="template-frame-card">
        <label class="field"><span class="field-label">边框样式</span><select class="select" data-config="pageFrame"><option value="none" ${config.pageFrame === "none" ? "selected" : ""}>无边框</option><option value="classic" ${config.pageFrame === "classic" ? "selected" : ""}>简约方框</option><option value="rounded" ${config.pageFrame === "rounded" ? "selected" : ""}>圆角方框</option><option value="dashed" ${config.pageFrame === "dashed" ? "selected" : ""}>虚线方框</option><option value="dotted" ${config.pageFrame === "dotted" ? "selected" : ""}>点线方框</option><option value="double" ${config.pageFrame === "double" ? "selected" : ""}>双线方框</option></select></label>
        <div class="field">
          <span class="field-label">显示边线</span>
          <div class="frame-side-grid">
            ${frameSides.map(([name, label, checked]) => choiceChip({ name, value: "true", label, checked, type: "checkbox" })).join("")}
          </div>
        </div>
        <div class="two-fields">
          <label class="field"><span class="field-label">作用范围</span><select class="select" data-config="pageFrameScope"><option value="content" ${config.pageFrameScope !== "page" ? "selected" : ""}>内容区（边距内）</option><option value="page" ${config.pageFrameScope === "page" ? "selected" : ""}>纸张边缘</option></select></label>
          <label class="field"><span class="field-label">内缩</span>${numberInput("pageFrameInset", config.pageFrameInset, 0, 20, 0.5, "mm")}</label>
        </div>
        <div class="two-fields">
          <label class="field"><span class="field-label">装饰线颜色</span><input class="color-input" type="color" value="${escapeHtml(config.pageFrameColor)}" data-config="pageFrameColor" /></label>
          <label class="field"><span class="field-label">装饰线粗细</span>${numberInput("pageFrameWidth", config.pageFrameWidth, 0.1, 5, 0.1, "px")}</label>
        </div>
        <p class="input-help">内缩会在所选作用范围基础上继续向内收紧；关闭单条边线可制作只保留竖线或横线的版式。</p>
      </div>
    </section>
  `;
}

function syncTemplateStyleControls(config) {
  const meta = getTemplateSizeMeta(config.kind);
  const label = document.querySelector("[data-template-size-label]");
  const help = document.querySelector("[data-template-size-help]");
  const sizeInput = document.querySelector('[data-config="lineSpacing"]');
  const marginInput = document.querySelector('[data-config="margin"]');
  const widthInput = document.querySelector('[data-config="lineWidth"]');
  if (label) label.textContent = meta.label;
  if (help) help.textContent = `${meta.help} 页边距用于 A4 模式。`;
  if (sizeInput) {
    sizeInput.min = String(meta.min);
    sizeInput.max = String(meta.max);
    sizeInput.step = String(meta.step);
    sizeInput.value = String(config.lineSpacing);
    sizeInput.disabled = config.kind === "blank";
  }
  if (marginInput) marginInput.value = String(config.margin);
  if (widthInput) widthInput.value = String(config.lineWidth);
}

function syncTemplateBackgroundControls(config) {
  const backgroundColor = String(config.backgroundColor || "").toLowerCase();
  let matchedPreset = false;
  document.querySelectorAll('input[type="radio"][data-config="backgroundColor"]').forEach((control) => {
    const selected = control.value.toLowerCase() === backgroundColor;
    control.checked = selected;
    control.closest(".color-swatch-option")?.classList.toggle("selected", selected);
    if (selected) matchedPreset = true;
  });
  const customControl = document.querySelector('input[type="color"][data-config="backgroundColor"]');
  if (customControl) {
    customControl.value = backgroundColor;
    customControl.closest(".color-swatch-option")?.classList.toggle("selected", !matchedPreset);
  }
}

function renderSheetHeader(title, kicker, showMeta, metaLabels = ["姓名", "日期", "用时"]) {
  if (!showMeta) return "";
  const kickerHtml = kicker ? `<div class="sheet-kicker">${escapeHtml(kicker)}</div>` : "";
  return `
    <header class="sheet-header">
      <div class="sheet-title-wrap">${kickerHtml}<h1 class="sheet-title">${escapeHtml(title)}</h1></div>
      <div class="sheet-meta">${metaLabels.map((label, index) => `<span>${label}<i class="meta-blank${index === 2 ? " short" : ""}"></i></span>`).join("")}</div>
    </header>
  `;
}

function renderSheetFooter(pageNumber, totalPages, showPageNumbers = true) {
  return `<footer class="sheet-footer"><span>小印练习 · 可自由打印使用</span>${showPageNumbers ? `<span>第 ${pageNumber} / ${totalPages} 页</span>` : ""}</footer>`;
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

function renderWordDiagram(problem) {
  const answerNumber = Math.min(12, Math.max(2, Number((problem.answer.match(/\d+/) || [])[0]) || 4));
  const numbers = (problem.prompt.match(/\d+/g) || []).map(Number);
  const accent = "#2f8f5b";
  const line = "stroke='#405149' stroke-width='1.6' stroke-linecap='round'";
  let art = "";
  if (problem.wordType === "queue") {
    const count = Math.min(11, Math.max(4, answerNumber));
    const dots = Array.from({ length: count }, (_, index) => {
      const x = 14 + index * (152 / Math.max(1, count - 1));
      return `<circle cx='${x.toFixed(1)}' cy='36' r='${index === Math.floor(count / 2) ? 6 : 4.5}' fill='${index === Math.floor(count / 2) ? accent : "#d5ddd8"}' stroke='#33443b'/><text x='${x.toFixed(1)}' y='58' text-anchor='middle' font-size='7'>${index + 1}</text>`;
    }).join("");
    art = `<line x1='8' y1='36' x2='172' y2='36' ${line}/>${dots}<text x='90' y='76' text-anchor='middle' font-size='8'>先数两边，再加本人</text>`;
  } else if (problem.wordType === "planting") {
    const count = Math.min(10, Math.max(3, answerNumber));
    const points = Array.from({ length: count }, (_, index) => `<circle cx='${16 + index * (148 / Math.max(1, count - 1))}' cy='38' r='5' fill='${index === 0 || index === count - 1 ? accent : "#78b889"}'/>`).join("");
    art = `<line x1='10' y1='38' x2='170' y2='38' ${line}/>${points}<path d='M24 56H156' stroke='#86968d' stroke-dasharray='4 3'/><text x='90' y='74' text-anchor='middle' font-size='8'>先数间隔，再看两端</text>`;
  } else if (problem.wordType === "age") {
    art = `<text x='35' y='20' text-anchor='middle' font-size='8'>年龄小</text><rect x='18' y='28' width='34' height='24' rx='4' fill='#9fc8e8'/><text x='132' y='20' text-anchor='middle' font-size='8'>年龄大</text><rect x='112' y='16' width='40' height='36' rx='4' fill='#f0b77c'/><path d='M58 42h48' stroke='${accent}' stroke-width='2'/><text x='90' y='37' text-anchor='middle' font-size='8'>相差不变</text><text x='90' y='74' text-anchor='middle' font-size='8'>两人每年一起长1岁</text>`;
  } else if (problem.wordType === "interval") {
    const count = Math.min(8, Math.max(3, answerNumber + (problem.prompt.includes("锯") || problem.prompt.includes("剪") ? 1 : 0)));
    const ticks = Array.from({ length: count }, (_, index) => `<line x1='${18 + index * (144 / Math.max(1, count - 1))}' y1='27' x2='${18 + index * (144 / Math.max(1, count - 1))}' y2='50' stroke='#405149' stroke-width='1.5'/>`).join("");
    art = `<line x1='14' y1='39' x2='166' y2='39' ${line}/>${ticks}<text x='90' y='72' text-anchor='middle' font-size='8'>点与点之间就是间隔</text>`;
  } else if (problem.wordType === "multiple") {
    const small = Math.min(5, Math.max(2, numbers[0] || 3));
    const rows = [0, 1].map((row) => Array.from({ length: row === 0 ? small : Math.min(10, small * 2) }, (_, index) => `<circle cx='${26 + index * 15}' cy='${26 + row * 24}' r='4.5' fill='${row === 0 ? "#8fc5e4" : accent}'/>`).join("")).join("");
    art = `${rows}<text x='8' y='29' font-size='7'>1份</text><text x='8' y='53' font-size='7'>几倍</text><text x='90' y='76' text-anchor='middle' font-size='8'>先找1份，再数有几个1份</text>`;
  } else if (problem.wordType === "inclusion") {
    art = `<circle cx='68' cy='39' r='31' fill='#8fc5e4' fill-opacity='.55' stroke='#405149'/><circle cx='112' cy='39' r='31' fill='#f0b77c' fill-opacity='.55' stroke='#405149'/><text x='45' y='42' font-size='9'>A</text><text x='135' y='42' font-size='9'>B</text><text x='90' y='43' text-anchor='middle' font-size='8'>重复</text><text x='90' y='80' text-anchor='middle' font-size='8'>中间部分只能算一次</text>`;
  } else if (problem.wordType === "profitLoss") {
    art = `<text x='32' y='23' text-anchor='middle' font-size='8'>多出的</text><g fill='#8fc5e4'>${Array.from({ length: 4 }, (_, index) => `<circle cx='${16 + index * 11}' cy='37' r='4'/>`).join("")}</g><text x='138' y='23' text-anchor='middle' font-size='8'>缺少的</text><g fill='#f0b77c'>${Array.from({ length: 3 }, (_, index) => `<circle cx='${122 + index * 11}' cy='37' r='4'/>`).join("")}</g><path d='M55 55h70' stroke='${accent}' stroke-width='2'/><text x='90' y='73' text-anchor='middle' font-size='8'>多＋少＝两次相差总数</text>`;
  } else if (problem.wordType === "sumDiff") {
    art = `<rect x='16' y='22' width='74' height='17' rx='4' fill='#8fc5e4'/><rect x='16' y='45' width='116' height='17' rx='4' fill='#f0b77c'/><path d='M90 50h42' stroke='${accent}' stroke-width='2'/><text x='111' y='47' text-anchor='middle' font-size='7'>多出的</text><text x='90' y='78' text-anchor='middle' font-size='8'>去掉多出的，剩下的平均分</text>`;
  } else if (problem.wordType === "payment") {
    art = `<circle cx='42' cy='38' r='23' fill='#f0c86c' stroke='#9a7b32'/><text x='42' y='43' text-anchor='middle' font-size='13'>¥</text><path d='M72 38h42' stroke='${accent}' stroke-width='2'/><path d='M106 32l8 6-8 6' fill='none' stroke='${accent}' stroke-width='2'/><circle cx='142' cy='38' r='17' fill='#b9dcc8'/><text x='142' y='42' text-anchor='middle' font-size='8'>找零</text><text x='90' y='75' text-anchor='middle' font-size='8'>付出的钱－用掉的钱</text>`;
  } else if (problem.wordType === "grocery") {
    art = `<path d='M46 35h88l-9 31H55Z' fill='#e5bd8a' stroke='#805f3e'/><path d='M64 36c3-20 49-20 52 0' fill='none' stroke='#805f3e' stroke-width='2'/><circle cx='70' cy='49' r='7' fill='#ef8c73'/><circle cx='93' cy='51' r='8' fill='#83bf70'/><circle cx='116' cy='48' r='7' fill='#f0c75e'/><text x='90' y='79' text-anchor='middle' font-size='8'>先看单价、数量或总数</text>`;
  } else if (problem.wordType === "stairs") {
    art = `<path d='M18 66h25V55h25V44h25V33h25V22h29' fill='none' stroke='#405149' stroke-width='2'/><path d='M22 22h25v11h25v11h25v11h25v11h25' fill='none' stroke='${accent}' stroke-width='2' stroke-dasharray='4 3'/><text x='90' y='79' text-anchor='middle' font-size='8'>从1楼到几楼，只走几减1层</text>`;
  } else if (problem.wordType === "rope") {
    const cuts = Math.min(6, Math.max(1, numbers[0] || 3));
    const marks = Array.from({ length: cuts }, (_, index) => { const x = 22 + index * (136 / (cuts + 1)); return `<path d='M${x} 28l8 22M${x + 8} 28l-8 22' stroke='#d95c50' stroke-width='2'/>`; }).join("");
    art = `<line x1='12' y1='39' x2='168' y2='39' stroke='#9a6b45' stroke-width='5' stroke-linecap='round'/>${marks}<text x='90' y='74' text-anchor='middle' font-size='8'>段数比剪的次数多1</text>`;
  } else if (problem.wordType === "overlap") {
    art = `<rect x='22' y='24' width='86' height='34' rx='5' fill='#8fc5e4' fill-opacity='.75' stroke='#405149'/><rect x='72' y='24' width='86' height='34' rx='5' fill='#f0b77c' fill-opacity='.72' stroke='#405149'/><text x='90' y='45' text-anchor='middle' font-size='8'>重叠算1次</text><text x='90' y='75' text-anchor='middle' font-size='8'>总长要减去一次重叠</text>`;
  } else if (problem.wordType === "returnTrip") {
    art = `<circle cx='20' cy='41' r='8' fill='#78b889'/><circle cx='157' cy='41' r='8' fill='#f0b77c'/><path d='M30 34h118' stroke='${accent}' stroke-width='2'/><path d='M139 28l9 6-9 6' fill='none' stroke='${accent}' stroke-width='2'/><path d='M150 50H32' stroke='#d95c50' stroke-width='2' stroke-dasharray='5 3'/><path d='M41 44l-9 6 9 6' fill='none' stroke='#d95c50' stroke-width='2'/><text x='90' y='76' text-anchor='middle' font-size='8'>去了又回，同一段路走了2次</text>`;
  } else if (problem.wordType === "half") {
    art = `<circle cx='90' cy='38' r='29' fill='#f5f0df' stroke='#405149' stroke-width='1.5'/><path d='M90 9a29 29 0 0 1 0 58Z' fill='#8fc5e4'/><line x1='90' y1='9' x2='90' y2='67' stroke='#405149'/><text x='65' y='42' text-anchor='middle' font-size='8'>一半</text><text x='116' y='42' text-anchor='middle' font-size='8'>一半</text><text x='90' y='79' text-anchor='middle' font-size='8'>平均分成2份，取其中1份</text>`;
  } else if (problem.wordType === "chickenRabbit") {
    art = `<rect x='14' y='18' width='66' height='40' rx='6' fill='#e7f1ea' stroke='#405149'/><text x='47' y='34' text-anchor='middle' font-size='9'>假设全是鸡</text><text x='47' y='50' text-anchor='middle' font-size='8'>每只2条腿</text><path d='M84 38h17' stroke='${accent}' stroke-width='2'/><path d='M94 32l8 6-8 6' fill='none' stroke='${accent}' stroke-width='2'/><rect x='105' y='18' width='62' height='40' rx='6' fill='#fff0df' stroke='#405149'/><text x='136' y='34' text-anchor='middle' font-size='9'>换成兔</text><text x='136' y='50' text-anchor='middle' font-size='8'>每只多2条</text><text x='90' y='76' text-anchor='middle' font-size='8'>多出的腿每2条对应1只兔</text>`;
  } else if (problem.wordType === "cowGrass") {
    art = `<rect x='20' y='42' width='35' height='24' fill='#8fcf74'/><rect x='61' y='29' width='35' height='37' fill='#b8df84'/><rect x='102' y='16' width='35' height='50' fill='#e2c06c'/><text x='37' y='76' text-anchor='middle' font-size='7'>原有</text><text x='78' y='76' text-anchor='middle' font-size='7'>新长</text><text x='119' y='76' text-anchor='middle' font-size='7'>牛吃掉</text><circle cx='154' cy='34' r='14' fill='#f0e7d6' stroke='#405149'/><text x='154' y='38' text-anchor='middle' font-size='11'>牛</text>`;
  } else {
    art = `<rect x='22' y='20' width='38' height='44' rx='5' fill='#8fc5e4' stroke='#405149'/><rect x='70' y='20' width='38' height='44' rx='5' fill='#f0b77c' stroke='#405149'/><rect x='118' y='20' width='38' height='44' rx='5' fill='#b9dca5' stroke='#405149'/><text x='41' y='47' text-anchor='middle' font-size='14'>百</text><text x='89' y='47' text-anchor='middle' font-size='14'>十</text><text x='137' y='47' text-anchor='middle' font-size='14'>个</text><text x='90' y='77' text-anchor='middle' font-size='8'>先确定每一位有几种选法</text>`;
  }
  return `<svg class="word-diagram-svg" viewBox="0 0 180 84" role="img" aria-label="${escapeHtml(problem.typeLabel)}画图思路">${art}</svg>`;
}

function renderMathProblem(problem, number, showAnswers, displayMode = "horizontal", diagramMode = false) {
  const numberHtml = `<span class="problem-number">${number}.</span>`;
  if (problem.kind === "word") {
    const diagram = showAnswers && diagramMode ? `<div class="word-problem-diagram">${renderWordDiagram(problem)}</div>` : "";
    return `<div class="math-problem word-problem ${diagram ? "has-diagram" : ""}">${numberHtml}<div class="word-problem-content"><div class="word-problem-copy"><p class="word-problem-text">${escapeHtml(problem.prompt)}</p>${showAnswers ? `<div class="word-problem-answer"><b>答：</b>${escapeHtml(problem.answer)}<span>思路：${escapeHtml(problem.explanation)}</span></div>` : ""}</div>${diagram}</div></div>`;
  }
  if (problem.kind === "conversion") {
    const slots = problem.slots || [{ answer: problem.answer, after: problem.after }];
    const slotHtml = slots.map((slot) => `<span class="conversion-part"><span class="conversion-slot ${showAnswers ? "revealed" : ""}">（${escapeHtml(showAnswers ? slot.answer : "　")}）</span>${slot.after ? `<span class="conversion-unit">${escapeHtml(slot.after)}</span>` : ""}</span>`).join("");
    return `<div class="math-problem conversion-problem ${slots.length > 1 ? "compound-conversion" : ""}">${numberHtml}<span class="math-expression conversion-expression"><span class="conversion-before">${escapeHtml(problem.before)}</span>${slotHtml}</span></div>`;
  }
  if (problem.kind === "clock") {
    return `<div class="math-problem clock-problem">${numberHtml}<div class="clock-content">${renderClockSvg(problem.clock)}<span class="clock-read ${showAnswers ? "revealed" : ""}">${showAnswers ? escapeHtml(problem.answer) : "（　）时（　）分"}</span></div></div>`;
  }
  if (displayMode === "vertical") {
    const match = problem.expression.match(/^(\d+)\s*([+−-])\s*(\d+)\s*=$/);
    if (match) {
      const [, top, operator, bottom] = match;
      return `<div class="math-problem arithmetic-problem vertical-problem">${numberHtml}<div class="vertical-calc"><span class="vertical-number vertical-top">${top}</span><span class="vertical-row"><b class="vertical-operator">${operator === "-" ? "−" : operator}</b><span class="vertical-number vertical-bottom">${bottom}</span></span><span class="vertical-rule"></span><span class="vertical-number vertical-result">${showAnswers ? escapeHtml(problem.answer) : ""}</span></div></div>`;
    }
  }
  return `<div class="math-problem arithmetic-problem">${numberHtml}<span class="math-expression-wrap"><span class="math-expression">${escapeHtml(problem.expression)}</span>${showAnswers ? `<span class="answer">${escapeHtml(problem.answer)}</span>` : ""}</span></div>`;
}

function renderMathSheets(result, config) {
  const totalPages = result.pages.length;
  const verticalMode = result.displayMode === "vertical";
  const wordMode = result.operations.includes("wordProblem");
  const rowHeight = Math.max(8, Math.min(wordMode ? 46 : verticalMode ? 32 : 23, 232 / result.rows));
  const scale = getFontScale(config);
  const contentWeight = getFontWeight(config);
  const baseFonts = { 2: 20, 3: 18, 4: 17, 5: 15, 6: 12.5, 7: 11, 8: 9.5 };
  const wordBaseFonts = { 1: 15, 2: 15, 3: 12 };
  const wordBaseFont = result.columns === 2 && result.rows >= 10 ? 10 : wordBaseFonts[result.columns] || 10;
  const baseFont = Math.max(8.5, wordMode ? wordBaseFont : baseFonts[result.columns] || 17);
  const scaledFont = baseFont * scale;
  const verticalFontCap = Math.max(8.5, ((rowHeight / 25.4) * 96 - 3) / 3.3);
  const wordFontCap = Math.min(result.columns <= 2 ? 18 : 14, Math.max(8.5, ((rowHeight / 25.4) * 96 - 4) / 3.8));
  const font = wordMode ? Math.min(scaledFont, wordFontCap) : verticalMode ? Math.min(scaledFont, verticalFontCap) : scaledFont;
  const conversionFont = Math.max(8.5, font * (result.columns <= 3 ? 0.94 : 0.88));
  const compoundConversionFont = Math.max(7.5, font * (result.columns <= 3 ? 0.68 : result.columns === 4 ? 0.54 : 0.5));
  const columnGap = result.columns >= 8 ? 3 : result.columns === 7 ? 3.5 : result.columns === 6 ? 4.5 : 7;
  const denseClass = result.columns >= 6 ? `dense columns-${result.columns}` : "";
  const onlyTime = result.operations.every((item) => item === "timeConvert" || item === "clockRead");
  const kicker = onlyTime ? "时间与钟表练习" : "数学练习";
  const clockSize = Math.max(7, Math.min(19, rowHeight * 0.64));
  return result.pages.map((problems, pageIndex) => `
    <article class="sheet-page math-sheet" style="--font-scale:${scale};--content-weight:${contentWeight}">
      ${renderSheetHeader(result.title, kicker, config.showMeta, ["姓名", "日期", "用时"])}
      <div class="math-grid ${wordMode ? "word-grid" : ""} ${result.perPage > 40 ? "compact" : ""} ${denseClass} ${problems.some((problem) => problem.kind === "clock") ? "has-clocks" : ""}" style="--columns:${result.columns};--math-row-height:${rowHeight.toFixed(2)}mm;--math-font:${font.toFixed(1)}px;--conversion-font:${conversionFont.toFixed(1)}px;--compound-conversion-font:${compoundConversionFont.toFixed(1)}px;--math-column-gap:${columnGap}mm;--clock-size:${clockSize.toFixed(2)}mm">
        ${problems.map((problem, index) => renderMathProblem(problem, pageIndex * result.perPage + index + 1, config.showAnswers, result.displayMode, config.wordProblemDiagram)).join("")}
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

function pictureChild(x, groundY, shirt, pants = "#425b76", hair = "#3a2a22") {
  return `
    <g transform="translate(${x} ${groundY})">
      <ellipse cx="0" cy="1" rx="25" ry="6" fill="rgba(45,79,57,.14)"/>
      <line x1="-7" y1="-29" x2="-9" y2="-3" stroke="${pants}" stroke-width="8" stroke-linecap="round"/>
      <line x1="7" y1="-29" x2="9" y2="-3" stroke="${pants}" stroke-width="8" stroke-linecap="round"/>
      <line x1="-14" y1="-56" x2="-28" y2="-39" stroke="#f0bd98" stroke-width="6" stroke-linecap="round"/>
      <line x1="14" y1="-56" x2="28" y2="-39" stroke="#f0bd98" stroke-width="6" stroke-linecap="round"/>
      <rect x="-17" y="-68" width="34" height="42" rx="12" fill="${shirt}"/>
      <circle cx="0" cy="-84" r="17" fill="#f3c6a5"/>
      <path d="M-17-87c2-17 31-19 35 0-9-5-23-6-35 0Z" fill="${hair}"/>
      <circle cx="-6" cy="-84" r="1.8" fill="#3b332e"/><circle cx="6" cy="-84" r="1.8" fill="#3b332e"/>
      <path d="M-5-77c4 4 8 4 11 0" fill="none" stroke="#b9685f" stroke-width="1.8" stroke-linecap="round"/>
    </g>
  `;
}

function pictureFlower(x, y, petal = "#f58da1", center = "#ffd35a", scale = 1) {
  return `<g transform="translate(${x} ${y}) scale(${scale})"><path d="M0 2v16" stroke="#4da66a" stroke-width="2.5" stroke-linecap="round"/><path d="M0 11c-9-1-12-7-10-11 6 0 10 4 10 11Zm0 3c9-1 12-7 10-11-6 0-10 4-10 11Z" fill="#65b975"/><circle cx="0" cy="-3" r="3.4" fill="${center}"/><circle cx="0" cy="-11" r="5" fill="${petal}"/><circle cx="8" cy="-4" r="5" fill="${petal}"/><circle cx="5" cy="6" r="5" fill="${petal}"/><circle cx="-5" cy="6" r="5" fill="${petal}"/><circle cx="-8" cy="-4" r="5" fill="${petal}"/></g>`;
}

function pictureGrass(x, y, color = "#67b86d") {
  return `<path d="M${x} ${y}c-5-11-8-13-12-16 8 2 12 7 14 12 1-10 5-15 11-19-3 9-4 15-4 23Zm16 0c-2-8 0-13 5-18-1 7 0 12 4 18Z" fill="${color}" opacity=".9"/>`;
}

function pictureButterfly(x, y, wing = "#f6a0bc", scale = 1) {
  return `<g transform="translate(${x} ${y}) scale(${scale})"><path d="M0 0c-19-19-29-3-20 8 5 6 14 3 20-8Zm0 0c19-19 29-3 20 8-5 6-14 3-20-8Zm0 2c-12 5-16 17-7 18 5 1 7-6 7-18Zm0 0c12 5 16 17 7 18-5 1-7-6-7-18Z" fill="${wing}"/><circle cx="0" cy="0" r="2.4" fill="#6e5364"/></g>`;
}

function pictureBird(x, y, color = "#6b7f8a", scale = 1) {
  return `<path transform="translate(${x} ${y}) scale(${scale})" d="M-14 2c6-7 12-8 17-2 5-7 13-7 19 1-7-2-13 0-19 5-5-5-10-7-17-4Z" fill="${color}" opacity=".88"/>`;
}

function pictureSparkle(x, y, color = "#7cc7a0", scale = 1) {
  return `<path transform="translate(${x} ${y}) scale(${scale})" d="M0-10 2.5-2.5 10 0 2.5 2.5 0 10-2.5 2.5-10 0-2.5-2.5Z" fill="${color}" opacity=".8"/>`;
}

function getPictureScene(sceneOrId) {
  if (sceneOrId && typeof sceneOrId === "object") return sceneOrId;
  const id = String(sceneOrId || "").replace(/-outcome$/, "");
  return pictureWritingScenes.find((scene) => scene.id === id) || pictureWritingScenes.find((scene) => scene.templateId === id) || pictureWritingScenes[0];
}

function getPicturePalette(scene) {
  const index = Number(scene?.paletteIndex) || 0;
  const outfits = ["#ff9d7b", "#6eb5e8", "#7e94e6", "#f49b86", "#79bd82", "#d98fb0", "#e6b85c"];
  const pants = ["#425b76", "#4b527d", "#76547b", "#79566e", "#5d6c8c"];
  const accents = ["#f25f5c", "#ef9d45", "#7c6bd8", "#34b6a2", "#ef7da1", "#4a91dc"];
  const foliage = ["#78c77a", "#67bd78", "#8ccf76", "#5daf6d", "#7fca8c"];
  return {
    outfitA: outfits[index % outfits.length],
    outfitB: outfits[(index + 2) % outfits.length],
    pantsA: pants[index % pants.length],
    pantsB: pants[(index + 1) % pants.length],
    accent: accents[index % accents.length],
    foliageA: foliage[index % foliage.length],
    foliageB: foliage[(index + 1) % foliage.length]
  };
}

function renderPictureSceneDetails(sceneId) {
  const scene = getPictureScene(sceneId);
  const templateId = scene.templateId || scene.id;
  if (templateId === "spring-planting") {
    return `${pictureBird(305, 76, "#68818d")}${pictureBird(337, 91, "#78919b", .8)}${pictureButterfly(212, 91, "#f6a0bc", .85)}${pictureFlower(24, 219)}${pictureFlower(46, 225, "#ffb36b", "#fff", .82)}${pictureFlower(445, 219, "#f58da1")}${pictureFlower(421, 229, "#b590e5", "#fff", .75)}${pictureGrass(88, 240)}${pictureGrass(286, 241, "#5eaf68")}${pictureGrass(398, 239)}<g fill="#fff" opacity=".8"><circle cx="226" cy="205" r="3"/><circle cx="218" cy="214" r="2"/><circle cx="231" cy="215" r="2"/></g>`;
  }
  if (templateId === "classroom-cleaning") {
    return `<g><rect x="22" y="34" width="94" height="67" rx="4" fill="#b9e1ef" stroke="#fff" stroke-width="5"/><path d="M69 35v65M23 68h92" stroke="#fff" stroke-width="4"/><path d="M22 34h94" stroke="#d6b88e" stroke-width="7"/><circle cx="34" cy="72" r="4" fill="#fff" opacity=".7"/></g><g transform="translate(218 42)"><rect width="48" height="58" rx="4" fill="#fff" stroke="#b78b62" stroke-width="4"/><path d="M8 42 20 24l8 10 6-6 7 14Z" fill="#8bc78e"/><circle cx="35" cy="17" r="6" fill="#f5c15f"/></g><g transform="translate(432 190)"><path d="M0 34h38l-5-22H5Z" fill="#d98669"/><path d="M19 12v-14M19 0c-12-8-19 3-13 8 5 4 9 0 13-8Zm0 0c12-8 19 3 13 8-5 4-9 0-13-8Z" fill="#63b572"/></g>${pictureSparkle(236, 130, "#f0b955", .9)}${pictureSparkle(420, 144, "#6fc29a", .72)}`;
  }
  if (templateId === "park-kite") {
    return `${pictureBird(205, 58, "#718591", .82)}${pictureBird(237, 78, "#81949d", .65)}${pictureButterfly(145, 104, "#f6a0bc", .8)}${pictureButterfly(366, 139, "#f8c35f", .72)}${pictureFlower(25, 218)}${pictureFlower(49, 226, "#f5b56c", "#fff", .82)}${pictureFlower(444, 220, "#b590e5", "#fff")}${pictureFlower(418, 230, "#f58da1", "#ffd35a", .72)}${pictureGrass(107, 242)}${pictureGrass(312, 239)}${pictureGrass(405, 241, "#5eaf68")}`;
  }
  if (templateId === "helping-home") {
    return `<g transform="translate(20 28)"><rect width="215" height="48" rx="5" fill="#d8aa7b"/><path d="M54 0v48M108 0v48M162 0v48" stroke="#b78054" stroke-width="4"/><circle cx="43" cy="25" r="3" fill="#7d5c45"/><circle cx="97" cy="25" r="3" fill="#7d5c45"/><circle cx="151" cy="25" r="3" fill="#7d5c45"/><circle cx="205" cy="25" r="3" fill="#7d5c45"/></g><g transform="translate(26 132)"><path d="M0 7h46l-7 18H7Z" fill="#f1c76b"/><circle cx="12" cy="4" r="6" fill="#ee8f8f"/><circle cx="25" cy="2" r="6" fill="#f0b15d"/><circle cx="37" cy="5" r="6" fill="#8bc78e"/></g><g transform="translate(430 186)"><path d="M0 0h22l5 28H-5Z" fill="#8fc9dd"/><path d="M11-3c-10-16 6-24 11-9" fill="none" stroke="#6da6b8" stroke-width="4"/></g>${pictureSparkle(406, 86, "#f0b955", .8)}${pictureSparkle(244, 122, "#6fc29a", .68)}`;
  }
  if (templateId === "rainy-umbrella") {
    return `<g fill="#78ad88"><circle cx="35" cy="192" r="24"/><circle cx="66" cy="195" r="20"/><circle cx="430" cy="191" r="24"/><circle cx="401" cy="198" r="18"/></g><g fill="none" stroke="#8fc9dc" stroke-width="3"><ellipse cx="78" cy="232" rx="39" ry="9"/><ellipse cx="405" cy="235" rx="42" ry="8"/><path d="M65 232h26M398 235h16"/></g><g fill="#eaf7ff"><circle cx="388" cy="216" r="3"/><circle cx="398" cy="207" r="2"/><circle cx="83" cy="216" r="2.5"/></g><path d="M31 181c8-19 24-20 27-11 10-14 26-8 25 7Z" fill="#95c49d"/><path d="M414 180c8-17 23-19 26-10 10-13 25-7 24 7Z" fill="#95c49d"/>${pictureFlower(451, 222, "#f58da1", "#ffd35a", .68)}`;
  }
  return `<g transform="translate(231 8)"><path d="M0-5v17" stroke="#8c755f" stroke-width="2"/><path d="M-27 24c4-22 16-31 27-31s23 9 27 31Z" fill="#f2c86c"/><ellipse cx="0" cy="25" rx="27" ry="5" fill="#fff2bd"/></g><g transform="translate(222 202)"><rect width="36" height="8" rx="2" fill="#eab36a"/><rect x="4" y="-8" width="28" height="8" rx="2" fill="#8ebfd9"/><rect x="8" y="-16" width="20" height="8" rx="2" fill="#ef9b8a"/></g><g transform="translate(77 195)"><rect x="0" y="17" width="31" height="22" rx="6" fill="#c97d62"/><path d="M15 17V0c-12-9-20 4-13 11 5 5 10 3 13-4Zm0 0c12-9 20 4 13 11-5 5-10 3-13-4Z" fill="#63b572"/></g><ellipse cx="240" cy="204" rx="164" ry="8" fill="#d9c5d2" opacity=".7"/>${pictureSparkle(407, 146, "#f0b955", .78)}${pictureSparkle(72, 142, "#6fc29a", .7)}`;
}

function renderPictureOutcomeDetails(sceneId) {
  const scene = getPictureScene(sceneId);
  const templateId = scene.templateId || scene.id;
  if (templateId === "spring-planting") return `${pictureBird(300, 73, "#68818d", .82)}${pictureFlower(28, 220)}${pictureFlower(449, 220, "#b590e5", "#fff")}${pictureGrass(92, 241)}${pictureGrass(392, 240)}${pictureButterfly(212, 96, "#f6a0bc", .78)}`;
  if (templateId === "classroom-cleaning") return `<g><rect x="22" y="34" width="94" height="67" rx="4" fill="#b9e1ef" stroke="#fff" stroke-width="5"/><path d="M69 35v65M23 68h92" stroke="#fff" stroke-width="4"/></g><g transform="translate(423 187)"><path d="M0 34h38l-5-22H5Z" fill="#d98669"/><path d="M19 12V-2c-12-8-19 3-13 8 5 4 9 0 13-8Zm0 0c12-8 19 3 13 8-5 4-9 0-13-8Z" fill="#63b572"/></g>${pictureSparkle(112, 118, "#f0b955", .8)}${pictureSparkle(232, 144, "#6fc29a", .72)}`;
  if (templateId === "park-kite") return `${pictureBird(123, 58, "#718591", .8)}${pictureBird(151, 79, "#81949d", .6)}${pictureFlower(28, 220)}${pictureFlower(447, 221, "#b590e5", "#fff")}${pictureGrass(92, 240)}${pictureGrass(383, 240, "#5eaf68")}${pictureButterfly(255, 125, "#f8c35f", .74)}`;
  if (templateId === "helping-home") return `<g transform="translate(24 32)"><rect width="190" height="44" rx="5" fill="#d8aa7b"/><path d="M48 0v44M96 0v44M144 0v44" stroke="#b78054" stroke-width="4"/></g><g fill="#fff" stroke="#92c8d9" stroke-width="3"><ellipse cx="350" cy="139" rx="24" ry="8"/><ellipse cx="402" cy="138" rx="24" ry="8"/></g>${pictureSparkle(170, 108, "#f0b955", .82)}${pictureSparkle(282, 95, "#6fc29a", .68)}${pictureFlower(28, 222, "#f58da1", "#ffd35a", .72)}`;
  if (templateId === "rainy-umbrella") return `<g fill="none" stroke="#8fc9dc" stroke-width="3"><ellipse cx="83" cy="235" rx="40" ry="8"/><ellipse cx="401" cy="236" rx="42" ry="7"/></g>${pictureFlower(27, 220)}${pictureFlower(451, 220, "#f5b56c", "#fff", .8)}${pictureButterfly(108, 104, "#f6a0bc", .8)}${pictureButterfly(379, 111, "#f8c35f", .72)}${pictureBird(142, 58, "#68818d", .72)}`;
  return `<g><rect x="22" y="36" width="92" height="67" rx="4" fill="#b9e1ef" stroke="#fff" stroke-width="5"/><path d="M68 37v65M23 69h90" stroke="#fff" stroke-width="4"/></g><g transform="translate(61 194)"><rect x="0" y="17" width="31" height="22" rx="6" fill="#c97d62"/><path d="M15 17V0c-12-9-20 4-13 11 5 5 10 3 13-4Zm0 0c12-9 20 4 13 11-5 5-10 3-13-4Z" fill="#63b572"/></g><g transform="translate(390 196)"><rect width="29" height="9" rx="2" fill="#eaa965"/><rect x="3" y="-9" width="25" height="9" rx="2" fill="#86bdd7"/><rect x="7" y="-18" width="20" height="9" rx="2" fill="#ea8d8d"/></g>${pictureSparkle(221, 144, "#f0b955", .8)}${pictureSparkle(317, 154, "#6fc29a", .7)}`;
}

function renderPictureLabelPill(text, x, y, align = "start", fontSize = 11.5, fontWeight = 700) {
  const height = Math.max(16, fontSize * 1.9);
  const width = Array.from(text).length * fontSize + 15;
  const left = align === "center" ? x - width / 2 : align === "end" ? x - width : x;
  return `<g><rect x="${left.toFixed(1)}" y="${y.toFixed(1)}" width="${width.toFixed(1)}" height="${height.toFixed(1)}" rx="${(height / 2).toFixed(1)}" fill="#ffffff" fill-opacity=".9" stroke="#82ad92" stroke-width="1"/><text x="${(left + width / 2).toFixed(1)}" y="${(y + height / 2 + fontSize * 0.365).toFixed(1)}" text-anchor="middle" fill="#2d4437" font-family="Microsoft YaHei, PingFang SC, sans-serif" font-size="${fontSize.toFixed(1)}" font-weight="${fontWeight}">${escapeHtml(text)}</text></g>`;
}

function renderPictureLabels(sceneId, { includePersonTags = true, includeGroupTag = false, fontScale = 1, fontWeight = 700, labelScale = 1 } = {}) {
  const scene = getPictureScene(sceneId);
  const fontSize = 11.5 * fontScale * labelScale;
  const pillHeight = Math.max(16, fontSize * 1.9);
  const bottomY = 250 - pillHeight;
  const placeText = `地点：${scene.place}`;
  const eventText = `事件：${scene.event}`;
  const placeWidth = Array.from(placeText).length * fontSize + 15;
  const eventWidth = Array.from(eventText).length * fontSize + 15;
  const stackBottomLabels = placeWidth + eventWidth + 24 + 12 > 480;
  const eventY = bottomY;
  const placeY = stackBottomLabels ? bottomY - pillHeight - 6 : bottomY;
  const personTags = scene.personTags.map((tag) => ({ ...tag, width: Array.from(tag.text).length * fontSize + 15, y: tag.y + 4 - pillHeight }));
  let previousRight = -Infinity;
  for (const tag of [...personTags].sort((left, right) => left.x - right.x)) {
    const left = tag.x - tag.width / 2;
    if (left < previousRight + 4) tag.y -= pillHeight + 4;
    previousRight = tag.x + tag.width / 2;
  }
  const fixedLabels = [
    renderPictureLabelPill(`时间：${scene.time}`, 12, 10, "start", fontSize, fontWeight),
    renderPictureLabelPill(`天气：${scene.weather}`, 468, 10, "end", fontSize, fontWeight),
    renderPictureLabelPill(placeText, 12, placeY, "start", fontSize, fontWeight),
    renderPictureLabelPill(eventText, 468, eventY, "end", fontSize, fontWeight),
    ...(includeGroupTag ? [renderPictureLabelPill(`人物：${scene.people}`, 240, 10 + pillHeight + 6, "center", fontSize, fontWeight)] : []),
    ...(includePersonTags ? personTags.map((tag) => renderPictureLabelPill(tag.text, tag.x, tag.y, "center", fontSize, fontWeight)) : [])
  ];
  return `<g class="picture-readable-labels">${fixedLabels.join("")}</g>`;
}

function appendPictureDetails(svg, details) {
  return svg.replace("</svg>", `${details}</svg>`);
}

function renderPictureScene(sceneId, config = {}, labelScale = 1) {
  const currentScene = getPictureScene(sceneId);
  const templateId = currentScene.templateId || currentScene.id;
  const palette = getPicturePalette(currentScene);
  const commonSky = `
    <rect width="480" height="260" fill="#eaf7ff"/>
    <circle cx="414" cy="46" r="25" fill="#ffd76a"/>
    <g fill="#fff" opacity=".95"><ellipse cx="86" cy="48" rx="37" ry="17"/><ellipse cx="112" cy="42" rx="29" ry="21"/><ellipse cx="62" cy="53" rx="25" ry="13"/></g>
  `;
  let scene = "";

  if (templateId === "spring-planting") {
    scene = `
      ${commonSky}
      <path d="M0 185c92-24 173-21 265-4 86-17 145-13 215 3v76H0Z" fill="#cfe9bd"/>
      <circle cx="60" cy="110" r="43" fill="${palette.foliageA}"/><circle cx="31" cy="128" r="29" fill="${palette.foliageB}"/><circle cx="88" cy="131" r="32" fill="${palette.foliageA}"/>
      <rect x="54" y="145" width="13" height="63" rx="5" fill="#9a6b45"/>
      <rect x="242" y="163" width="8" height="43" rx="3" fill="#9a6b45"/>
      <path d="M246 165c-23-14-29-32-18-43 16 8 21 25 18 43Z" fill="#59b568"/><path d="M246 174c20-17 32-19 40-8-10 14-24 18-40 8Z" fill="#75c77b"/>
      ${pictureChild(155, 222, palette.outfitA, palette.pantsA)}${pictureChild(332, 222, palette.outfitB, palette.pantsB)}
      <path d="M181 186h30l-4 22h-22l-4-12h10Z" fill="${palette.accent}"/><path d="M211 191l20-10" stroke="${palette.accent}" stroke-width="7" stroke-linecap="round"/>
      <path d="M349 184l32 37M371 179l13 10" stroke="#8b6b4c" stroke-width="6" stroke-linecap="round"/>
    `;
  } else if (templateId === "classroom-cleaning") {
    scene = `
      <rect width="480" height="260" fill="#fff8e9"/><rect y="182" width="480" height="78" fill="#e7d7bd"/>
      <rect x="284" y="34" width="160" height="90" rx="4" fill="#3f665c"/><rect x="293" y="43" width="142" height="72" rx="2" fill="#6c9284"/>
      <path d="M310 62h104M310 78h80M310 94h92" stroke="#d6ece3" stroke-width="4" stroke-linecap="round"/>
      <rect x="35" y="52" width="108" height="24" rx="4" fill="#fff"/><rect x="49" y="84" width="78" height="18" rx="3" fill="#fff"/>
      <rect x="45" y="166" width="130" height="12" rx="4" fill="#c68f5d"/><rect x="58" y="178" width="9" height="44" fill="#9a6b45"/><rect x="151" y="178" width="9" height="44" fill="#9a6b45"/>
      ${pictureChild(155, 219, palette.outfitA, palette.pantsA)}${pictureChild(322, 219, palette.outfitB, palette.pantsB)}
      <path d="M184 129l17 78" stroke="#b0794c" stroke-width="6" stroke-linecap="round"/><path d="M184 207h31l-6 15h-25Z" fill="#d6a259"/>
      <rect x="346" y="148" width="42" height="28" rx="4" fill="#8cc8db"/><path d="M350 154h34" stroke="#fff" stroke-width="3"/>
      <circle cx="438" cy="216" r="13" fill="#9ed8e8" opacity=".55"/><circle cx="459" cy="229" r="9" fill="#9ed8e8" opacity=".5"/>
    `;
  } else if (templateId === "park-kite") {
    scene = `
      ${commonSky}
      <path d="M0 190c97-23 183-22 269-5 77-15 145-10 211 5v70H0Z" fill="#bfe4ad"/>
      <circle cx="64" cy="116" r="41" fill="#78c77a"/><circle cx="35" cy="132" r="29" fill="#61ba6f"/><circle cx="92" cy="135" r="30" fill="#91d58b"/><rect x="58" y="145" width="12" height="62" rx="5" fill="#996a46"/>
      ${pictureChild(190, 220, palette.outfitA, palette.pantsA)}${pictureChild(265, 221, palette.outfitB, palette.pantsB)}
      <path d="M212 142c15-44 58-67 103-61" fill="none" stroke="#7c857c" stroke-width="2"/>
      <path d="M315 80l31 15-13 34-35 8-13-32Z" fill="${palette.accent}"/><path d="M315 80l-17 25 35 24M298 105l-35-10M333 129l-5 32M333 129l22 17" stroke="#ffd166" stroke-width="2.5" fill="none"/>
    `;
  } else if (templateId === "helping-home") {
    scene = `
      <rect width="480" height="260" fill="#fff3e5"/><rect y="190" width="480" height="70" fill="#e7cfb4"/>
      <rect x="278" y="34" width="146" height="92" rx="5" fill="#b8e1f0"/><path d="M351 34v92M278 80h146" stroke="#fff" stroke-width="4"/>
      <rect x="42" y="148" width="248" height="16" rx="5" fill="#c99261"/><rect x="58" y="164" width="13" height="64" fill="#9f6e49"/><rect x="252" y="164" width="13" height="64" fill="#9f6e49"/>
      <path d="M96 113h92l-12 39H108Z" fill="#8fc9dd"/><path d="M119 112v-26h46v26" fill="none" stroke="#8b9fa8" stroke-width="8"/>
      ${pictureChild(335, 222, palette.outfitB, palette.pantsB)}${pictureChild(184, 222, palette.outfitA, palette.pantsA)}
      <circle cx="120" cy="116" r="9" fill="#fff" opacity=".85"/><circle cx="145" cy="106" r="7" fill="#fff" opacity=".85"/><circle cx="165" cy="120" r="5" fill="#fff" opacity=".85"/>
      <ellipse cx="137" cy="140" rx="23" ry="8" fill="#fff"/><ellipse cx="137" cy="137" rx="15" ry="5" fill="#c6e8f2"/>
    `;
  } else if (templateId === "rainy-umbrella") {
    const drops = [[35,68],[70,88],[101,62],[136,96],[178,67],[225,90],[276,65],[319,91],[365,68],[414,88],[453,60]].map(([x,y]) => `<line x1="${x}" y1="${y}" x2="${x-7}" y2="${y+20}" stroke="#84b9db" stroke-width="3" stroke-linecap="round"/>`).join("");
    scene = `
      <rect width="480" height="260" fill="#dcebf3"/>
      <g fill="#a9b8c1"><ellipse cx="100" cy="42" rx="70" ry="26"/><ellipse cx="158" cy="48" rx="55" ry="23"/><ellipse cx="365" cy="38" rx="74" ry="27"/><ellipse cx="311" cy="49" rx="48" ry="20"/></g>
      ${drops}<rect y="206" width="480" height="54" fill="#b6d5bf"/>
      ${pictureChild(193, 215, palette.outfitA, palette.pantsA)}${pictureChild(284, 215, palette.outfitB, palette.pantsB)}
      <path d="M101 123c29-68 168-78 205 0Z" fill="${palette.accent}"/><path d="M101 123c16-22 43-22 55 0 17-23 46-23 62 0 18-22 51-22 68 0 6-9 13-12 20 0" fill="none" stroke="#ffd0c7" stroke-width="5"/>
      <path d="M203 123v79c0 14-22 14-22 2" fill="none" stroke="#594c48" stroke-width="4" stroke-linecap="round"/>
    `;
  } else {
    scene = `
      <rect width="480" height="260" fill="#fff8ed"/><rect y="195" width="480" height="65" fill="#e4d4bd"/>
      <g fill="#bd8a5e"><rect x="28" y="34" width="116" height="150" rx="5"/><rect x="344" y="34" width="108" height="150" rx="5"/></g>
      <g fill="#fff"><rect x="39" y="47" width="23" height="32"/><rect x="68" y="47" width="23" height="32" fill="#f7c873"/><rect x="97" y="47" width="23" height="32" fill="#9dd2e4"/><rect x="39" y="86" width="23" height="32" fill="#ed9a92"/><rect x="68" y="86" width="23" height="32"/><rect x="97" y="86" width="23" height="32" fill="#b5d99c"/><rect x="354" y="47" width="22" height="32" fill="#f5c36f"/><rect x="382" y="47" width="22" height="32"/><rect x="410" y="47" width="22" height="32" fill="#a8d5e3"/><rect x="354" y="86" width="22" height="32"/><rect x="382" y="86" width="22" height="32" fill="#ec9b8f"/><rect x="410" y="86" width="22" height="32"/></g>
      <rect x="130" y="170" width="220" height="14" rx="5" fill="#bf895c"/><rect x="146" y="184" width="12" height="46" fill="#966845"/><rect x="322" y="184" width="12" height="46" fill="#966845"/>
      ${pictureChild(188, 210, palette.outfitA, palette.pantsA)}${pictureChild(294, 210, palette.outfitB, palette.pantsB)}
      <path d="M160 150l20-9 20 9-20 9Z" fill="#f1c75b"/><path d="M220 150l20-9 20 9-20 9Z" fill="#8fc6dd"/>
    `;
  }
  return appendPictureDetails(`<svg class="picture-scene-svg" viewBox="0 0 480 260" role="img" aria-label="一年级看图写话场景">${scene}</svg>`, `${renderPictureSceneDetails(currentScene)}${renderPictureLabels(currentScene, { includePersonTags: true, fontScale: getFontScale(config), fontWeight: getFontWeight(config), labelScale })}`);
}

function highlightPictureWords(text, words = []) {
  let html = escapeHtml(text);
  for (const word of [...words].sort((left, right) => right.length - left.length)) {
    const escaped = escapeHtml(word);
    if (escaped && html.includes(escaped)) html = html.replaceAll(escaped, `<mark>${escaped}</mark>`);
  }
  return html;
}

function renderPictureOutcomeBase(sceneId) {
  const currentScene = getPictureScene(sceneId);
  const templateId = currentScene.templateId || currentScene.id;
  const palette = getPicturePalette(currentScene);
  const sky = `<rect width="480" height="260" fill="#edf9ff"/><circle cx="410" cy="44" r="23" fill="#ffd76a"/><path d="M0 190c100-25 205-21 300-4 72-10 126-8 180 4v70H0Z" fill="#cfe9bd"/>`;
  if (templateId === "spring-planting") {
    return `<svg class="picture-scene-svg" viewBox="0 0 480 260" role="img" aria-label="种好的小树">${sky}<circle cx="240" cy="120" r="45" fill="${palette.foliageA}"/><circle cx="211" cy="135" r="30" fill="${palette.foliageB}"/><circle cx="271" cy="138" r="32" fill="${palette.foliageA}"/><rect x="234" y="148" width="12" height="59" rx="4" fill="#996a46"/>${pictureChild(140, 223, palette.outfitA, palette.pantsA)}${pictureChild(345, 223, palette.outfitB, palette.pantsB)}<path d="M110 62l8 10 19-24M340 64l8 10 19-24" stroke="#39ad6e" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }
  if (templateId === "classroom-cleaning") {
    return `<svg class="picture-scene-svg" viewBox="0 0 480 260" role="img" aria-label="整洁的教室"><rect width="480" height="260" fill="#fff9eb"/><rect y="185" width="480" height="75" fill="#e7d7bd"/><rect x="260" y="34" width="170" height="94" rx="4" fill="#3f665c"/><rect x="269" y="43" width="152" height="76" rx="2" fill="#6c9284"/><path d="M286 66h118M286 84h86M286 102h104" stroke="#e5f3ee" stroke-width="4" stroke-linecap="round"/><rect x="48" y="168" width="142" height="12" rx="4" fill="#c68f5d"/><rect x="61" y="180" width="9" height="42" fill="#9a6b45"/><rect x="167" y="180" width="9" height="42" fill="#9a6b45"/><path d="M78 56l7 9 17-21M160 77l6 8 15-19M338 152l8 10 20-24" stroke="#39ad6e" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }
  if (templateId === "park-kite") {
    return `<svg class="picture-scene-svg" viewBox="0 0 480 260" role="img" aria-label="飞高的风筝">${sky}<path d="M389 69l31 15-13 34-35 8-13-32Z" fill="${palette.accent}"/><path d="M389 69l-17 25 35 24M372 94l-35-10M407 118l-5 32M407 118l22 17" stroke="#ffd166" stroke-width="2.5" fill="none"/><path d="M194 153c28-47 76-66 171-72" fill="none" stroke="#788078" stroke-width="2"/>${pictureChild(185, 221, palette.outfitA, palette.pantsA)}<path d="M180 151l-2-25 17 10Z" fill="#ffd06a"/></svg>`;
  }
  if (templateId === "helping-home") {
    return `<svg class="picture-scene-svg" viewBox="0 0 480 260" role="img" aria-label="洗干净的碗筷"><rect width="480" height="260" fill="#fff3e5"/><rect y="190" width="480" height="70" fill="#e7cfb4"/><rect x="42" y="148" width="278" height="16" rx="5" fill="#c99261"/><rect x="60" y="164" width="13" height="64" fill="#9f6e49"/><rect x="282" y="164" width="13" height="64" fill="#9f6e49"/><g fill="#fff" stroke="${palette.accent}" stroke-width="3"><ellipse cx="102" cy="137" rx="26" ry="9"/><ellipse cx="158" cy="135" rx="26" ry="9"/><ellipse cx="214" cy="138" rx="26" ry="9"/></g><path d="M248 81l7 9 16-20M116 86l7 9 16-20M301 101l6 8 15-19" stroke="#39ad6e" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${pictureChild(365, 223, palette.outfitB, palette.pantsB)}</svg>`;
  }
  if (templateId === "rainy-umbrella") {
    return `<svg class="picture-scene-svg" viewBox="0 0 480 260" role="img" aria-label="雨后彩虹"><rect width="480" height="260" fill="#e8f5fb"/><g fill="none" stroke-width="10"><path d="M80 190c40-137 273-139 320 0" stroke="#f47a7a"/><path d="M100 190c35-108 232-109 278 0" stroke="#f6bd62"/><path d="M121 190c30-81 188-81 235 0" stroke="#79c983"/><path d="M142 190c25-53 144-53 191 0" stroke="#73b5e6"/></g><rect y="207" width="480" height="53" fill="#b9d9c2"/><path d="M132 130c35-74 199-74 234 0Z" fill="${palette.accent}"/>${pictureChild(215, 221, palette.outfitA, palette.pantsA)}${pictureChild(293, 221, palette.outfitB, palette.pantsB)}<path d="M238 132v72" stroke="#594c48" stroke-width="4"/></svg>`;
  }
  return `<svg class="picture-scene-svg" viewBox="0 0 480 260" role="img" aria-label="认真阅读图书"><rect width="480" height="260" fill="#fff8ed"/><rect y="196" width="480" height="64" fill="#e4d4bd"/><rect x="30" y="36" width="125" height="154" rx="5" fill="#bd8a5e"/><rect x="335" y="36" width="115" height="154" rx="5" fill="#bd8a5e"/><g fill="#fff"><rect x="43" y="50" width="23" height="33"/><rect x="73" y="50" width="23" height="33" fill="#f7c873"/><rect x="103" y="50" width="23" height="33" fill="#9dd2e4"/><rect x="43" y="91" width="23" height="33" fill="#ed9a92"/><rect x="73" y="91" width="23" height="33"/><rect x="103" y="91" width="23" height="33" fill="#b5d99c"/><rect x="348" y="50" width="22" height="33" fill="#f5c36f"/><rect x="378" y="50" width="22" height="33"/><rect x="408" y="50" width="22" height="33" fill="#a8d5e3"/><rect x="348" y="91" width="22" height="33"/><rect x="378" y="91" width="22" height="33" fill="#ec9b8f"/><rect x="408" y="91" width="22" height="33"/></g><rect x="145" y="171" width="200" height="14" rx="5" fill="#bf895c"/><rect x="160" y="185" width="12" height="45" fill="#966845"/><rect x="318" y="185" width="12" height="45" fill="#966845"/>${pictureChild(244, 212, palette.outfitA, palette.pantsA)}<path d="M211 146l33-15 33 15-33 15Z" fill="${palette.accent}"/><path d="M110 76l7 9 17-21M360 146l7 9 17-21" stroke="#39ad6e" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

function renderPictureOutcome(sceneId, config = {}, labelScale = 1) {
  const currentScene = getPictureScene(sceneId);
  return appendPictureDetails(renderPictureOutcomeBase(currentScene), `${renderPictureOutcomeDetails(currentScene)}${renderPictureLabels(currentScene, { includePersonTags: false, includeGroupTag: true, fontScale: getFontScale(config), fontWeight: getFontWeight(config), labelScale })}`);
}

function getPictureWritingAreaCounts(result, mode) {
  const baseRows = mode === "guided" ? (result.writingStyle === "lines" ? 3 : 2) : 7;
  return { lineRows: baseRows, squareCells: baseRows * 16 };
}

function renderPictureWritingArea(style, { lineRows, squareCells }) {
  if (style === "lines") return `<div class="picture-writing-lines">${Array.from({ length: lineRows }, () => "<span></span>").join("")}</div>`;
  return `<div class="picture-writing-squares">${Array.from({ length: squareCells }, () => "<span></span>").join("")}</div>`;
}

function renderPictureWritingExercise(result, pageIndex, config, areaOverride = null) {
  const scene = result.pages[pageIndex];
  const mode = result.pictureMode;
  const area = { ...getPictureWritingAreaCounts(result, mode), ...(areaOverride || {}) };
  let body = "";
  if (mode === "model") {
    body = `
      <div class="picture-scene-frame" data-scene-id="${scene.id}">${renderPictureScene(scene.id, config)}</div>
      <div class="model-elements">
        <span><b>时间</b>${escapeHtml(scene.time)}</span>
        <span><b>地点</b>${escapeHtml(scene.place)}</span>
        <span><b>人物</b>${escapeHtml(scene.people)}</span>
        <span><b>事件</b>${escapeHtml(scene.event)}</span>
        <span><b>心情</b>${escapeHtml(scene.mood)}</span>
      </div>
      <div class="model-reading">
        <div class="model-reading-head"><strong>${escapeHtml(scene.title)}</strong><span>范文欣赏 · 红色词语可以积累</span></div>
        ${scene.modelLines.map((line) => `<div class="model-reading-line"><div class="model-reading-pinyin">${escapeHtml(line.pinyin)}</div><p>${highlightPictureWords(line.text, scene.words)}</p></div>`).join("")}
      </div>
    `;
  } else if (mode === "guided") {
    const ordered = (options) => pageIndex % 2 === 0 ? options : [options[1], options[0]];
    const choiceRow = (number, question, options) => `<div class="picture-choice-row"><b>${number}.</b><span class="choice-question">${question}</span><div class="choice-options">${ordered(options).map((option) => `<span><i></i>${escapeHtml(option)}</span>`).join("")}</div></div>`;
    body = `
      <div class="picture-scene-frame" data-scene-id="${scene.id}">${renderPictureScene(scene.id, config)}</div>
      <div class="picture-section-caption"><b>一、抓要素</b><span>看图选一选</span></div>
      <div class="picture-choice-list">
        ${choiceRow(1, "图中有谁？", scene.choices.who)}
        ${choiceRow(2, "他们在哪里？", scene.choices.place)}
        ${choiceRow(3, "他们在做什么？", scene.choices.event)}
      </div>
      <div class="one-sentence-card">
        <div class="picture-section-caption"><b>二、写一句话</b><span>把选择的内容写进句子</span></div>
        <div class="sentence-template">
          <span class="sentence-part"><i></i><small>（谁）</small></span><span>在</span><span class="sentence-part"><i></i><small>（哪里）</small></span><span class="sentence-part"><i></i><small>（做什么）</small></span><b>。</b>
        </div>
      </div>
      <div class="picture-writing-heading"><b>三、写一写</b><span>不会写的字可以用拼音代替</span></div>
      ${renderPictureWritingArea(result.writingStyle, area)}
    `;
  } else {
    body = `
      <div class="storyboard-grid">
        <div class="storyboard-panel"><span>图 1</span><div data-scene-id="${scene.id}">${renderPictureScene(scene.id, config, 1.25)}</div></div>
        <div class="storyboard-panel"><span>图 2</span><div data-scene-id="${scene.id}-outcome">${renderPictureOutcome(scene.id, config, 1.25)}</div></div>
      </div>
      <div class="picture-section-caption"><b>一、找要素</b><span>六要素训练</span></div>
      <div class="six-element-rows">
        <div><b>①</b><span>时间（什么时候）</span><i></i></div>
        <div><b>②</b><span>人物（谁）</span><i></i></div>
        <div><b>③</b><span>地点（在哪里）</span><i></i></div>
        <div><b>④</b><span>事情（做什么）</span><i></i></div>
      </div>
      <div class="picture-section-caption"><b>二、补细节</b><span>起因 · 经过 · 结果</span></div>
      <div class="detail-rows">
        <div><b>①</b><span>图 1 中的人物在做什么？遇到了什么困难？<small>（起因）</small></span><i></i></div>
        <div><b>②</b><span>谁帮助了主人公？事情是怎样发展的？<small>（经过）</small></span><i></i></div>
        <div><b>③</b><span>最后结果怎样？大家会说些什么？<small>（结果）</small></span><i></i></div>
      </div>
      <div class="picture-section-caption writing"><b>三、小练笔</b><span>结合上面的提示，把图画中的事情写清楚</span></div>
      ${renderPictureWritingArea(result.writingStyle, area)}
    `;
  }
  return `
    <section class="picture-exercise">
      <div class="picture-exercise-head"><strong>第 ${pageIndex + 1} 题</strong><span>${mode === "model" ? "先找五要素，再读范文，注意积累好词好句。" : mode === "guided" ? "先选一选，再把句子补充完整。" : "先观察两幅图，再按起因、经过、结果写清楚。"}</span></div>
      ${body}
    </section>
  `;
}

function renderPictureWritingSheets(result, config) {
  const scale = getFontScale(config);
  const contentWeight = getFontWeight(config);
  const totalPages = result.pages.length;
  const mode = result.pictureMode;
  const modeCopy = { model: "范文学习 · 五要素示范", guided: "一句话启蒙 · 抓要素写句子", independent: "六要素提高 · 起因经过结果" }[mode];
  return result.pages.map((scene, pageIndex) => `
    <article class="sheet-page picture-writing-sheet picture-mode-${mode}" style="--font-scale:${scale};--content-weight:${contentWeight}">
      ${renderSheetHeader(result.title, `一年级看图写话 · ${modeCopy}`, config.showMeta, ["姓名", "日期", "用时"])}
      ${renderPictureWritingExercise(result, pageIndex, config)}
      ${renderSheetFooter(pageIndex + 1, totalPages)}
      <div class="picture-page-index-below">${String(pageIndex + 1).padStart(2, "0")}</div>
    </article>
  `).join("");
}

function getBookletPictureAreaCounts(result, config) {
  const mode = result.pictureMode;
  const base = getPictureWritingAreaCounts(result, mode);
  const fontScale = getFontScale(config);
  const guidedRows = fontScale >= 1.8 ? 4 : fontScale >= 1.35 ? 5 : 6;
  const independentRows = fontScale >= 1.8 ? 6 : fontScale >= 1.35 ? 7 : 8;
  const targetSquareCells = mode === "guided" ? guidedRows * 14 : mode === "independent" ? independentRows * 14 : 0;
  const targetLineRows = mode === "guided" || mode === "independent" ? 9 : 0;
  return {
    lineRows: Math.max(base.lineRows, targetLineRows),
    squareCells: targetSquareCells || base.squareCells
  };
}

function renderBookletPageFrame(content, className = "", fontStyle = "", showPageNumbers = true) {
  return `<article class="booklet-page ${className}"${fontStyle ? ` style="${fontStyle}"` : ""}>${content}<footer class="booklet-page-footer"><span>小印练习 · 可自由打印使用</span>${showPageNumbers ? `<span>第 {{PAGE}} / {{TOTAL}} 页</span>` : ""}</footer>${showPageNumbers ? `<div class="booklet-page-number-below">{{PAGE_PAD}}</div>` : ""}</article>`;
}

function renderBookletPageHeader(title, showMeta = true) {
  return `
    <header class="booklet-page-header${showMeta ? " with-meta" : ""}">
      <h2>${escapeHtml(title)}</h2>
      ${showMeta ? `<div class="booklet-page-meta"><span>姓名<i></i></span><span>日期<i></i></span></div>` : ""}
    </header>
  `;
}

function renderBookletCover(title, symbol, fontStyle = "", showMeta = true) {
  return `
    <article class="booklet-page booklet-cover"${fontStyle ? ` style="${fontStyle}"` : ""}>
      <div class="booklet-cover-brand">小印练习</div>
      <div class="booklet-cover-symbol">${escapeHtml(symbol)}</div>
      <h1>${escapeHtml(title)}</h1>
      <p>32开练习本 · 130 × 185 mm</p>
      ${showMeta ? `<div class="booklet-cover-fields"><span>姓名</span><i></i><span>班级</span><i></i><span>日期</span><i></i></div>` : ""}
      <div class="booklet-cover-note">认真书写 · 每天进步</div>
    </article>
  `;
}

function renderCopybookBookletContent(result, rows, pageIndex, fontStyle = "", showMeta = true) {
  const cells = Math.min(result.cellsPerRow, 6);
  const cellSize = Math.min(17, (116 - 18 - Math.max(0, cells - 1) * 0.8) / cells);
  const rowGap = rows.length > 1 ? Math.max(0.7, Math.min(24, (132 - cellSize * rows.length) / (rows.length - 1))) : 2;
  return renderBookletPageFrame(`
    ${renderBookletPageHeader(result.title, showMeta)}
    <div class="booklet-char-list" style="--booklet-row-gap:${rowGap.toFixed(2)}mm">
      ${rows.map((item) => `
        <div class="char-row chinese-row ${result.gridStyle}" style="--char-cells:${cells};--cell-size:${cellSize.toFixed(2)}mm;--trace-font:${charFontSize(item.char)}px;--model-font:${charFontSize(item.char, true)}px">
          <div class="char-model">${result.showPinyin ? `<span class="model-pinyin">${escapeHtml(item.pinyin || "")}</span>` : ""}<strong class="model-char">${escapeHtml(item.char)}</strong>${result.showWord ? `<span class="model-word">${escapeHtml(item.word || "")}</span>` : ""}</div>
          ${Array.from({ length: cells }, (_, cellIndex) => `<div class="grid-cell ${result.gridStyle}"><span class="cell-char ${cellIndex < Math.min(result.traceCount, cells - 1) ? "trace" : "blank"}">${escapeHtml(item.char)}</span></div>`).join("")}
        </div>
      `).join("")}
    </div>
  `, "booklet-copy-page", fontStyle);
}

function renderPinyinWritingRow(item, result, columns, cellSize, booklet = false) {
  const characters = Array.from(item?.char || "");
  const syllables = String(item?.pinyin || "").trim().split(/\s+/).filter(Boolean);
  const promptCount = characters.length || syllables.length;
  const prompts = Array.from({ length: columns }, (_, index) => `<span>${index < promptCount ? escapeHtml(syllables[index] || (promptCount === 1 ? syllables.join(" ") : "")) : ""}</span>`).join("");
  const cells = Array.from({ length: columns }, (_, index) => `<div class="grid-cell ${result.gridStyle}">${item && result.showAnswer && index < characters.length ? `<span class="pinyin-answer">${escapeHtml(characters[index])}</span>` : ""}</div>`).join("");
  const hint = result.showWord ? `<div class="pinyin-writing-hint">${item?.word ? escapeHtml(item.word) : "&nbsp;"}</div>` : "";
  return `
    <div class="pinyin-writing-row${item ? "" : " is-placeholder"}"${item ? "" : ' aria-hidden="true"'} style="--pinyin-writing-count:${columns};--pinyin-writing-cell:${cellSize.toFixed(2)}mm">
      <div class="pinyin-writing-syllables">${prompts}</div>
      <div class="pinyin-writing-cells">${cells}</div>
      ${hint}
    </div>
  `;
}

function pinyinWritingColumns(result, rows) {
  return Math.max(result.cellsPerRow, ...rows.map((item) => Array.from(item.char || "").length));
}

function renderPinyinWritingBookletContent(result, rows, fontStyle = "", showMeta = true) {
  const columns = pinyinWritingColumns(result, rows);
  const rowCount = Math.min(8, Math.max(6, rows.length));
  const gap = rowCount >= 8 ? 1.6 : 2.2;
  const rowHeight = (146 - gap * (rowCount - 1)) / rowCount;
  const horizontalSize = (116 - (columns - 1) * 0.8) / columns;
  const cellSize = result.gridStyle === "tian"
    ? Math.max(8, Math.min(14, horizontalSize, (rowHeight - (result.showWord ? 3.5 : 0)) / 1.38))
    : Math.max(9, Math.min(14, horizontalSize, rowHeight - (result.showWord ? 8 : 4.5)));
  const displayRows = Array.from({ length: rowCount }, (_, index) => rows[index] || null);
  return renderBookletPageFrame(`
    ${renderBookletPageHeader(result.title, showMeta)}
    <div class="booklet-pinyin-writing-list" style="--pinyin-writing-row-gap:${gap}mm">${displayRows.map((item) => renderPinyinWritingRow(item, result, columns, cellSize, true)).join("")}</div>
  `, "booklet-copy-page booklet-pinyin-writing-page", fontStyle);
}

function getPinyinTianCells(items, result) {
  const cells = [];
  for (const item of items) {
    const characters = Array.from(item.char || "");
    const syllables = String(item.pinyin || "").trim().split(/\s+/).filter(Boolean);
    const count = Math.max(characters.length, syllables.length);
    for (let index = 0; index < count; index += 1) {
      cells.push({
        pinyin: characters.length ? syllables[index] || (count === 1 ? syllables.join(" ") : "") : syllables[index] || "",
        char: characters[index] || "",
        hint: index === 0 ? item.word || "" : ""
      });
    }
  }
  return cells;
}

function renderPinyinTianPair(cell, result) {
  const placeholder = !cell;
  return `
    <div class="pinyin-tian-pair${placeholder ? " is-placeholder" : ""}"${placeholder ? ' aria-hidden="true"' : ""}>
      <div class="pinyin-tian-prompt">${cell?.pinyin ? escapeHtml(cell.pinyin) : "&nbsp;"}</div>
      <div class="grid-cell tian">
        ${cell && result.showAnswer && cell.char ? `<span class="pinyin-answer">${escapeHtml(cell.char)}</span>` : ""}
        ${cell && result.showWord && cell.hint ? `<small class="pinyin-tian-hint">${escapeHtml(cell.hint)}</small>` : ""}
      </div>
    </div>
  `;
}

function renderPinyinTianGrid(result, rows, booklet = false) {
  const source = getPinyinTianCells(rows, result);
  const capacity = booklet ? 56 : 143;
  const display = Array.from({ length: capacity }, (_, index) => source[index] || null);
  return `<div class="pinyin-tian-grid${booklet ? " booklet-pinyin-tian-grid" : ""}">${display.map((cell) => renderPinyinTianPair(cell, result)).join("")}</div>`;
}

function pinyinPromptUnits(prompt) {
  return Array.from(prompt).reduce((total, character) => total + (character === " " ? 0.3 : /[iljI]/i.test(character) ? 0.28 : /[mw]/i.test(character) ? 0.76 : 0.5), 0);
}

function isWidePinyinPrompt(prompt) {
  return String(prompt || "").trim().split(/\s+/).filter(Boolean).length >= 3;
}

function pinyinPromptScale(units, booklet, fontScale) {
  if (!units) return 1;
  const available = (booklet ? 8.5 : 9.8) / Math.max(0.6, fontScale);
  return Math.min(1, Math.max(0.35, available / units));
}

function pinyinParenContentWidth(syllables, booklet, fontScale, promptScale = 1) {
  if (!syllables.length) return 0;
  const syllableGap = syllables.length > 1 ? 0.8 : 0;
  const textUnits = syllables.reduce((total, syllable) => total + Math.max(0.6, pinyinPromptUnits(syllable)), 0);
  const textWidth = textUnits * (booklet ? 11 : 10) * fontScale * promptScale / (96 / 25.4) + Math.max(0, syllables.length - 1) * syllableGap;
  const answerGlyphWidth = (booklet ? 15 : 20) * fontScale / (96 / 25.4);
  const minimumInputWidth = syllables.length > 1 ? syllables.length * answerGlyphWidth + (syllables.length - 1) * syllableGap : 0;
  return Math.max(textWidth, minimumInputWidth);
}

function renderPinyinParenItem(item, result, { booklet = false, fontScale = 1, answerWidthUnit = 5.2, maxAnswerWidth = 18.5, fullAnswerWidth = 18.5, answerSlot = 0 } = {}) {
  const characters = Array.from(item?.char || "");
  const prompt = String(item?.pinyin || "").trim();
  const syllables = prompt.split(/\s+/).filter(Boolean);
  const syllableCount = Math.max(1, syllables.length);
  const syllableUnits = syllables.length ? syllables.map((syllable) => Math.max(0.6, pinyinPromptUnits(syllable))) : [0];
  const syllableColumns = syllableUnits.map((units) => `${units.toFixed(2)}fr`).join(" ");
  const answerKey = item && prompt ? `${location.hash}|${answerSlot}|${prompt}|${item.char || ""}` : "";
  const answerValues = Array.from({ length: syllableCount }, (_, index) => {
    const key = answerKey ? `${answerKey}|${index}` : "";
    if (result.showAnswer) return syllableCount > 1 ? characters[index] || "" : item?.char || "";
    return key && pinyinAnswerDrafts.has(key) ? pinyinAnswerDrafts.get(key) : "";
  });
  const hint = result.showWord ? `<div class="pinyin-paren-hint">${item?.word ? escapeHtml(item.word) : "&nbsp;"}</div>` : "";
  const promptUnits = pinyinPromptUnits(prompt);
  const widePinyin = isWidePinyinPrompt(prompt);
  const promptScale = widePinyin ? 1 : pinyinPromptScale(promptUnits, booklet, fontScale);
  const promptWidth = pinyinParenContentWidth(syllables, booklet, fontScale, promptScale);
  const typedWidth = syllableCount > 1 ? Math.max(...answerValues.map((value) => Array.from(value).length)) : Array.from(answerValues[0]).length;
  const availableAnswerWidth = widePinyin ? fullAnswerWidth : maxAnswerWidth;
  const answerWidth = Math.min(availableAnswerWidth / answerWidthUnit, Math.max(2, characters.length, typedWidth, promptWidth / answerWidthUnit));
  const promptMarkup = syllableCount > 1
    ? `<div class="pinyin-paren-prompt is-syllable-grid" style="--pinyin-syllable-columns:${syllableColumns}">${syllables.map((syllable) => `<span>${escapeHtml(syllable)}</span>`).join(" ")}</div>`
    : `<div class="pinyin-paren-prompt">${prompt ? escapeHtml(prompt) : "&nbsp;"}</div>`;
  const inputMarkup = answerValues.map((value, index) => {
    const key = `${answerKey}|${index}`;
    const label = syllables.length > 1 ? `填写 ${syllables[index]} 对应的汉字或拼音` : `填写 ${prompt} 的答案，可输入汉字或拼音`;
    return `<input class="pinyin-answer-input" type="text" value="${escapeHtml(value)}" data-pinyin-answer="${escapeHtml(key)}" data-pinyin-syllable="${syllableCount > 1}" aria-label="${escapeHtml(label)}" maxlength="12" autocomplete="off" spellcheck="false" />`;
  }).join("");
  const answerMarkup = answerKey
    ? `<span class="pinyin-paren-answer${syllableCount > 1 ? " is-syllable-grid" : ""}"${syllableCount > 1 ? ` style="--pinyin-syllable-columns:${syllableColumns}"` : ""}>${inputMarkup}</span>`
    : `<span class="pinyin-paren-answer">${escapeHtml(answerValues[0] || "")}</span>`;
  return `
    <div class="pinyin-paren-item${item ? "" : " is-placeholder"}${widePinyin ? " is-wide-pinyin" : ""}"${item ? "" : ' aria-hidden="true"'} data-min-answer-width="${answerWidth.toFixed(2)}" style="--pinyin-answer-width:${answerWidth.toFixed(2)};--pinyin-prompt-scale:${promptScale.toFixed(2)}">
      ${promptMarkup}
      <div class="pinyin-paren-line"><span>（</span>${answerMarkup}<span>）</span></div>
      ${hint}
    </div>
  `;
}

function paginatePinyinParenItems(items, columns, rowCount, { booklet = false, gridWidth = booklet ? 116 : 184, columnGap = booklet ? 2 : 4, fontScale = 1 } = {}) {
  const pages = [];
  const categoryOf = (item) => {
    const count = String(item?.pinyin || "").trim().split(/\s+/).filter(Boolean).length;
    if (count === 3) return "three";
    return count >= 4 ? "four" : "short";
  };
  const scale = Math.max(0.6, Number(fontScale) || 1);
  const glyphWidth = (booklet ? 16 : 22) * scale * 2 / (96 / 25.4);
  const itemBlockWidth = (item) => {
    const prompt = String(item?.pinyin || "").trim();
    const syllables = prompt.split(/\s+/).filter(Boolean);
    const promptWidth = pinyinParenContentWidth(syllables, booklet, scale, 1);
    return promptWidth + glyphWidth;
  };
  const categoryWidths = new Map();
  for (const item of items) {
    const category = categoryOf(item);
    if (category === "short") continue;
    categoryWidths.set(category, Math.max(categoryWidths.get(category) || 0, itemBlockWidth(item)));
  }
  const shortCellWidth = (gridWidth - (columns - 1) * columnGap) / columns;
  const referenceGap = Math.max(columnGap, shortCellWidth - (2 * 5.2 + glyphWidth) + columnGap);
  const rowColumns = (category) => {
    if (category === "short") return columns;
    const width = categoryWidths.get(category) || gridWidth;
    const capacity = Math.floor((gridWidth + referenceGap) / (width + referenceGap));
    if (category === "three") return Math.max(1, Math.min(columns - 1, capacity));
    return Math.max(1, Math.min(Math.floor(columns / 2), capacity));
  };
  let itemIndex = 0;
  while (itemIndex < items.length && rowCount > 0) {
    const rows = [];
    while (itemIndex < items.length && rows.length < rowCount) {
      const category = categoryOf(items[itemIndex]);
      const capacity = rowColumns(category);
      const rowItems = [];
      while (itemIndex < items.length && rowItems.length < capacity && categoryOf(items[itemIndex]) === category) {
        rowItems.push(items[itemIndex]);
        itemIndex += 1;
      }
      while (rowItems.length < capacity) rowItems.push(null);
      rows.push({ columns: capacity, items: rowItems, itemWidth: category === "short" ? null : categoryWidths.get(category), gap: category === "short" ? null : referenceGap });
    }
    while (rows.length < rowCount) {
      rows.push({ columns, items: Array(columns).fill(null) });
    }
    pages.push(rows);
  }
  return pages.length ? pages : [Array.from({ length: rowCount }, () => ({ columns, items: Array(columns).fill(null) }))];
}

function renderPinyinParenGrid(result, rows, { booklet = false, columns = booklet ? 4 : 6, rowCount = result.rowsPerPage, fontScale = 1, answerPrefix = 0, layoutRows = null } = {}) {
  const scale = Number(fontScale) || 1;
  const layout = getPinyinParenRowCount(rowCount, result.showWord, scale, booklet);
  const gap = layout.gap;
  const answerHeight = layout.answerHeight;
  const preferredWidth = Math.min(24, Math.max(10, Number(result.parenSize) || 18));
  const answerWidthUnit = (5.2 * preferredWidth) / 18;
  const renderRows = layoutRows || Array.from({ length: layout.rows }, () => ({ columns, items: Array(columns).fill(null) }));
  const columnWidth = ((booklet ? 116 : 184) - (booklet ? 2 : 4) * (columns - 1)) / columns;
  const parenGlyphsWidth = ((booklet ? 16 : 22) * scale * 2) / (96 / 25.4);
  const maxAnswerWidth = Math.max(8, columnWidth - parenGlyphsWidth - 0.5);
  const fullAnswerWidth = Math.max(8, (booklet ? 116 : 184) - parenGlyphsWidth - 0.5);
  return `<div class="pinyin-paren-grid${booklet ? " booklet-pinyin-paren-grid" : ""}" style="--pinyin-paren-column-gap:${booklet ? 2 : 4}mm;--pinyin-paren-row-gap:${gap}mm;--pinyin-paren-height:${answerHeight.toFixed(2)}mm;--pinyin-paren-answer-unit:${answerWidthUnit.toFixed(2)}mm;--pinyin-paren-font-size:${((booklet ? 16 : 22) * scale).toFixed(1)}px;--pinyin-paren-answer-font-size:${((booklet ? 15 : 20) * scale).toFixed(1)}px">${renderRows.map((row, rowIndex) => `<div class="pinyin-paren-row${row.itemWidth ? " is-fitted-row" : ""}" style="--pinyin-row-columns:${row.columns};--pinyin-row-item-width:${Number(row.itemWidth || 0).toFixed(2)}mm;--pinyin-row-gap:${Number(row.gap || 0).toFixed(2)}mm">${row.items.map((item, cellIndex) => renderPinyinParenItem(item, result, { booklet, fontScale: scale, answerWidthUnit, maxAnswerWidth, fullAnswerWidth, answerSlot: `${answerPrefix}:${rowIndex}:${cellIndex}` })).join("")}</div>`).join("")}</div>`;
}

function imposeBookletPages(rawPages, duplex = "double") {
  const logicalTotal = rawPages.length;
  const numbered = rawPages.map((page, index) => page.replaceAll("{{PAGE}}", String(index + 1)).replaceAll("{{TOTAL}}", String(logicalTotal)).replaceAll("{{PAGE_PAD}}", String(index + 1).padStart(2, "0")));
  const blankSlot = '<div class="booklet-page booklet-blank-slot" aria-hidden="true"></div>';
  const sheets = [];
  if (duplex === "single") {
    for (let sheetIndex = 0; sheetIndex < Math.ceil(numbered.length / 2); sheetIndex += 1) {
      const first = numbered[sheetIndex * 2];
      const second = numbered[sheetIndex * 2 + 1] || blankSlot;
      sheets.push(`<article class="booklet-spread-sheet single-sided"><div class="booklet-spread-caption">第 ${sheetIndex + 1} 张 · 单面（沿中线裁开，按页码叠放）</div><div class="booklet-spread-pages">${first}${second}</div></article>`);
    }
    return sheets.join("");
  }
  const slots = [...numbered];
  while (slots.length % 4 !== 0) slots.push(blankSlot);
  const physicalTotal = slots.length;
  const sheetCount = physicalTotal / 4;
  for (let sheetIndex = 0; sheetIndex < sheetCount; sheetIndex += 1) {
    const front = [slots[physicalTotal - 1 - sheetIndex * 2], slots[sheetIndex * 2]];
    const back = [slots[1 + sheetIndex * 2], slots[physicalTotal - 2 - sheetIndex * 2]];
    sheets.push(`<article class="booklet-spread-sheet"><div class="booklet-spread-caption">第 ${sheetIndex + 1} 张 · 正面（外侧）</div><div class="booklet-spread-pages">${front.join("")}</div></article>`);
    sheets.push(`<article class="booklet-spread-sheet"><div class="booklet-spread-caption">第 ${sheetIndex + 1} 张 · 反面（内侧）</div><div class="booklet-spread-pages">${back.join("")}</div></article>`);
  }
  return sheets.join("");
}

function renderChineseBookletSheets(result, config) {
  const coverSymbol = result.kind === "pictureWriting" ? "图" : result.kind === "pinyinWriting" ? "拼" : "字";
  const fontStyle = `--font-scale:${getFontScale(config)};--content-weight:${getFontWeight(config)}`;
  const rawPages = config.bookletCover !== false ? [renderBookletCover(result.title, coverSymbol, fontStyle, config.showMeta !== false)] : [];

  if (result.kind === "pictureWriting") {
    const areaOverride = getBookletPictureAreaCounts(result, config);
    result.pages.forEach((scene, index) => {
      rawPages.push(renderBookletPageFrame(`
        ${renderBookletPageHeader(result.title, config.showMeta !== false)}
        ${renderPictureWritingExercise(result, index, { ...config, printLayout: "standard" }, areaOverride)}
      `, "booklet-picture-page picture-mode-" + result.pictureMode, fontStyle));
    });
  } else if (result.kind === "pinyinWriting" && result.gridStyle === "paren") {
    const allRows = result.pages.flat();
    const layout = getPinyinParenRowCount(result.rowsPerPage, result.showWord, getFontScale(config), true);
    const pages = paginatePinyinParenItems(allRows, 4, layout.rows, { booklet: true, gridWidth: 116, columnGap: 2, fontScale: getFontScale(config) });
    const doubleSided = config.bookletDuplex !== "single";
    const hasCover = config.bookletCover !== false;
    const targetPages = doubleSided ? (hasCover ? 3 : 4) : hasCover ? 1 : 2;
    const requiredPages = allRows.length > 1 || config.preset === "pinyin-writing-custom" ? targetPages : 1;
    while (pages.length < requiredPages) pages.push(Array.from({ length: layout.rows }, () => ({ columns: 4, items: Array(4).fill(null) })));
    pages.forEach((pageRows, pageIndex) => {
      rawPages.push(renderBookletPageFrame(
        `${renderBookletPageHeader(result.title, config.showMeta !== false)}${renderPinyinParenGrid(result, [], { booklet: true, fontScale: getFontScale(config), answerPrefix: pageIndex, layoutRows: pageRows })}`,
        "booklet-copy-page booklet-pinyin-writing-page",
        fontStyle
      ));
    });
  } else {
    const allRows = result.pages.flat();
    const sequentialCustomPinyin = config.preset === "pinyin-writing-custom" && result.kind === "pinyinWriting" && result.gridStyle === "paren";
    const rowsPerPage = result.kind === "pinyinWriting" && result.gridStyle === "paren"
      ? getPinyinParenRowCount(result.rowsPerPage, result.showWord, getFontScale(config), true).rows * 4
      : 8;
    let contentPageCount = Math.max(1, Math.ceil(allRows.length / rowsPerPage));
    if (config.printLayout === "booklet32" && (allRows.length > 1 || sequentialCustomPinyin)) {
      const doubleSided = config.bookletDuplex !== "single";
      const hasCover = config.bookletCover !== false;
      const targetPages = doubleSided ? (hasCover ? 3 : 4) : hasCover ? 1 : 2;
      contentPageCount = Math.max(contentPageCount, sequentialCustomPinyin ? targetPages : Math.min(targetPages, allRows.length));
    }
    const baseRows = Math.floor(allRows.length / contentPageCount);
    const extraRows = allRows.length % contentPageCount;
    let cursor = 0;
    for (let pageIndex = 0; pageIndex < contentPageCount; pageIndex += 1) {
      const count = baseRows + (pageIndex < extraRows ? 1 : 0);
      const pageRows = sequentialCustomPinyin
        ? allRows.slice(pageIndex * rowsPerPage, (pageIndex + 1) * rowsPerPage)
        : allRows.slice(cursor, cursor + count);
      let pageHtml;
      if (result.kind === "pinyinWriting" && result.gridStyle === "paren") {
        pageHtml = renderBookletPageFrame(`${renderBookletPageHeader(result.title, config.showMeta !== false)}${renderPinyinParenGrid(result, pageRows, { booklet: true, fontScale: getFontScale(config), answerPrefix: pageIndex })}`, "booklet-copy-page booklet-pinyin-writing-page", fontStyle);
      } else if (result.kind === "pinyinWriting" && result.gridStyle === "tian") {
        pageHtml = renderBookletPageFrame(`${renderBookletPageHeader(result.title, config.showMeta !== false)}${renderPinyinTianGrid(result, pageRows, true)}`, "booklet-copy-page booklet-pinyin-writing-page booklet-pinyin-tian-page", fontStyle);
      } else if (result.kind === "pinyinWriting") {
        pageHtml = renderPinyinWritingBookletContent(result, pageRows, fontStyle, config.showMeta !== false);
      } else {
        pageHtml = renderCopybookBookletContent(result, pageRows, pageIndex + 1, fontStyle, config.showMeta !== false);
      }
      rawPages.push(pageHtml);
      if (!sequentialCustomPinyin) cursor += count;
    }
  }
  return imposeBookletPages(rawPages, config.bookletDuplex === "single" ? "single" : "double");
}

function renderChineseSheets(result, config) {
  if (result.kind === "pinyinWriting") return result.gridStyle === "paren" ? renderPinyinParenSheets(result, config) : result.gridStyle === "tian" ? renderPinyinTianSheets(result, config) : renderPinyinWritingSheets(result, config);
  const totalPages = result.pages.length;
  const scale = getFontScale(config);
  const contentWeight = getFontWeight(config);
  return result.pages.map((rows, pageIndex) => {
    const count = Math.max(1, rows.length);
    const cells = result.cellsPerRow;
    let cellSize = Math.min(24, (184 - 23 - Math.max(0, cells - 1) * 1.2) / cells);
    let rowGap = count > 1 ? Math.min(3, (239 - cellSize * count) / (count - 1)) : 3;
    rowGap = Math.max(0.8, rowGap);
    if (cellSize * count + rowGap * (count - 1) > 239) cellSize = (239 - rowGap * (count - 1)) / count;
    return `
    <article class="sheet-page chinese-sheet" style="--font-scale:${scale};--content-weight:${contentWeight}">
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

function renderPinyinWritingSheets(result, config) {
  const totalPages = result.pages.length;
  const scale = getFontScale(config);
  const contentWeight = getFontWeight(config);
  return result.pages.map((rows, pageIndex) => {
    const columns = pinyinWritingColumns(result, rows);
    const rowCount = result.rowsPerPage;
    const gap = rowCount >= 10 ? 1.2 : 2;
    const rowHeight = (239 - gap * (rowCount - 1)) / rowCount;
    const horizontalSize = (184 - (columns - 1) * 1.2) / columns;
    const cellSize = result.gridStyle === "tian"
      ? Math.max(9, Math.min(24, horizontalSize, (rowHeight - (result.showWord ? 4.5 : 0)) / 1.38))
      : Math.max(9, Math.min(24, horizontalSize, rowHeight - (result.showWord ? 9.5 : 5.5)));
    const displayRows = Array.from({ length: rowCount }, (_, index) => rows[index] || null);
    return `
      <article class="sheet-page chinese-sheet pinyin-writing-sheet" style="--font-scale:${scale};--content-weight:${contentWeight}">
        ${renderSheetHeader(result.title, "看拼音写字", config.showMeta, ["姓名", "日期", "用时"])}
        <div class="pinyin-writing-list" style="--pinyin-writing-row-gap:${gap}mm">${displayRows.map((item) => renderPinyinWritingRow(item, result, columns, cellSize)).join("")}</div>
        ${renderSheetFooter(pageIndex + 1, totalPages)}
      </article>
    `;
  }).join("");
}

function renderPinyinTianSheets(result, config) {
  const totalPages = result.pages.length;
  const scale = getFontScale(config);
  const contentWeight = getFontWeight(config);
  return result.pages.map((rows, pageIndex) => `
    <article class="sheet-page chinese-sheet pinyin-writing-sheet pinyin-tian-sheet" style="--font-scale:${scale};--content-weight:${contentWeight}">
      ${renderSheetHeader(result.title, "看拼音写字", config.showMeta, ["姓名", "日期", "用时"])}
      ${renderPinyinTianGrid(result, rows)}
      ${renderSheetFooter(pageIndex + 1, totalPages)}
    </article>
  `).join("");
}

function renderPinyinParenSheets(result, config) {
  const scale = getFontScale(config);
  const layout = getPinyinParenRowCount(result.rowsPerPage, result.showWord, getFontScale(config), false);
  const pages = paginatePinyinParenItems(result.pages.flat(), 6, layout.rows, { booklet: false, gridWidth: 184, columnGap: 4, fontScale: scale });
  const totalPages = pages.length;
  const contentWeight = getFontWeight(config);
  return pages.map((pageRows, pageIndex) => `
    <article class="sheet-page chinese-sheet pinyin-writing-sheet pinyin-paren-sheet" style="--font-scale:${scale};--content-weight:${contentWeight}">
      ${renderSheetHeader(result.title, "看拼音写字", config.showMeta, ["姓名", "日期", "用时"])}
      ${renderPinyinParenGrid(result, [], { fontScale: scale, answerPrefix: pageIndex, layoutRows: pageRows })}
      ${renderSheetFooter(pageIndex + 1, totalPages)}
    </article>
  `).join("");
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
  const contentWeight = getFontWeight(config);
  return result.pages.map((rows, pageIndex) => {
    const count = Math.max(1, rows.length);
    const gap = count > 8 ? 1.2 : 2.2;
    const rowHeight = Math.min(20, (235 - gap * (count - 1)) / count);
    return `
    <article class="sheet-page english-sheet" style="--font-scale:${scale};--content-weight:${contentWeight}">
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

function templateStyleVars(config) {
  const booklet = config.printLayout === "booklet32";
  const margin = Number(config.margin) || 15;
  const extraInset = Number(config.pageFrameInset) || 0;
  const contentFrame = config.pageFrameScope !== "page";
  const frameTop = (contentFrame ? (booklet ? 7 : margin) : 0) + extraInset;
  const frameRight = (contentFrame ? (booklet ? 7 : margin) : 0) + extraInset;
  const frameBottom = (contentFrame ? (booklet ? 17 : 15) : 0) + extraInset;
  const frameLeft = (contentFrame ? (booklet ? 7 : margin) : 0) + extraInset;
  const requestedFrameWidth = Number(config.pageFrameWidth) || 0.8;
  const frameWidth = config.pageFrame === "double" ? Math.max(3, requestedFrameWidth * 3) : requestedFrameWidth;
  return `--font-scale:1;--content-weight:400;--template-bg:${config.backgroundColor};--template-line:${config.lineColor};--template-line-style:${config.lineStyle};--template-line-width:${Number(config.lineWidth).toFixed(2)}px;--template-line-spacing:${Number(config.lineSpacing).toFixed(1)}mm;--template-margin:${Number(config.margin).toFixed(1)}mm;--template-frame-color:${config.pageFrameColor};--template-frame-width:${frameWidth.toFixed(2)}px;--template-frame-top:${frameTop.toFixed(1)}mm;--template-frame-right:${frameRight.toFixed(1)}mm;--template-frame-bottom:${frameBottom.toFixed(1)}mm;--template-frame-left:${frameLeft.toFixed(1)}mm`;
}

function getTemplatePageMetrics(config) {
  const booklet = config.printLayout === "booklet32";
  const margin = booklet ? 7 : clampTemplateNumber(config.margin, 8, 30, 15);
  return {
    booklet,
    margin,
    width: booklet ? 116 : 210 - margin * 2,
    height: booklet ? 160 - (config.showHeader ? 13.5 : 0) : 282 - margin - (config.showHeader ? 30 : 0)
  };
}

function renderTemplateOverlays(config) {
  const watermarkText = String(config.watermark || "").trim();
  const watermarkSize = Math.max(24, Math.min(72, 540 / Math.max(2, Array.from(watermarkText).length)));
  const watermark = watermarkText
    ? `<div class="template-watermark" style="--watermark-font-size:${watermarkSize.toFixed(1)}px" aria-hidden="true">${escapeHtml(watermarkText)}</div>`
    : "";
  const frameSides = [["pageFrameTop", "top"], ["pageFrameRight", "right"], ["pageFrameBottom", "bottom"], ["pageFrameLeft", "left"]]
    .filter(([key]) => config[key] !== false)
    .map(([, side]) => `frame-side-${side}`)
    .join(" ");
  const frame = config.pageFrame && config.pageFrame !== "none"
    ? `<div class="template-frame template-frame-${config.pageFrame} ${frameSides}" aria-hidden="true"></div>`
    : "";
  return `${frame}${watermark}`;
}

function renderTemplateBody(kind, config = {}) {
  const metrics = getTemplatePageMetrics(config);
  const sizeMeta = getTemplateSizeMeta(kind);
  const spacing = clampTemplateNumber(config.lineSpacing, sizeMeta.min, sizeMeta.max, sizeMeta.defaultSize);
  if (kind === "tianzige") {
    const gap = Math.max(1, Math.round(spacing * 0.1 * 10) / 10);
    const columns = Math.max(1, Math.floor((metrics.width + gap) / (spacing + gap)));
    const rows = Math.max(1, Math.floor((metrics.height + gap) / (spacing + gap)));
    return `<div class="tianzi-sheet" style="--template-grid-cols:${columns};--template-cell-size:${spacing}mm;--template-cell-gap:${gap}mm">${Array.from({ length: columns * rows }, () => `<div class="grid-cell tian"></div>`).join("")}</div>`;
  }
  if (kind === "composition") {
    const rowGap = Math.round(spacing * 0.36 * 100) / 100;
    const columns = Math.max(1, Math.floor(metrics.width / spacing));
    const reservedInfoHeight = metrics.booklet ? 5 : 8;
    const rows = Math.max(1, Math.floor((metrics.height - reservedInfoHeight + rowGap) / (spacing + rowGap)));
    const rowHtml = Array.from({ length: rows }, () => `<div class="composition-row">${Array.from({ length: columns }, () => `<span><small class="sr-only">方格</small></span>`).join("")}</div>`).join("");
    return `<div class="composition-sheet" style="--composition-cols:${columns};--composition-cell:${spacing}mm;--composition-gap:${rowGap}mm" aria-label="每行 ${columns} 格，共 ${rows} 行">${rowHtml}</div><div class="composition-info"><span>每行 ${columns} 格 · 共 ${rows} 行</span><span>字数：__________</span></div>`;
  }
  if (kind === "fourline") {
    return `<div class="fourline-sheet">${Array.from({ length: 8 }, () => `<div class="english-guide"></div>`).join("")}</div>`;
  }
  if (kind === "cornell") {
    const leftRowHeight = spacing * 1.5;
    const summaryHeight = Math.max(1, Math.round((metrics.booklet ? 30 : 48) / spacing)) * spacing;
    const mainHeight = metrics.height - summaryHeight;
    const ruleLines = (height, step) => Array.from({ length: Math.max(0, Math.ceil(height / step - 0.0001) - 1) }, (_, index) => `<span class="template-rule-line" style="top:${((index + 1) * step).toFixed(3)}mm"></span>`).join("");
    return `<div class="cornell-sheet" style="--cornell-row-height:${spacing.toFixed(3)}mm;--cornell-left-row-height:${leftRowHeight.toFixed(3)}mm;--cornell-summary-height:${summaryHeight.toFixed(3)}mm"><div class="cornell-box"><span class="cornell-label">线索</span>${ruleLines(mainHeight, leftRowHeight)}</div><div class="cornell-box"><span class="cornell-label">笔记</span>${ruleLines(mainHeight, spacing)}</div><div class="cornell-box"><span class="cornell-label">总结</span>${ruleLines(summaryHeight, spacing)}</div></div>`;
  }
  if (kind === "mistake") {
    return `<div class="mistake-sheet">${Array.from({ length: 3 }, () => `<div class="mistake-card"><div class="mistake-main"><div class="template-label">题目与我的错误过程</div></div><div class="mistake-side"><div><div class="template-label">错因分析</div></div><div><div class="template-label">正确解法</div></div></div></div>`).join("")}</div>`;
  }
  if (kind === "pinyin-tian") {
    const cellSize = metrics.booklet ? Math.min(spacing, 17) : spacing;
    const guideHeight = Math.round(cellSize * 0.6 * 10) / 10;
    const columnGap = metrics.booklet ? 1 : 1.5;
    const minimumRowGap = 2;
    const columns = Math.max(1, Math.floor((metrics.width + columnGap) / (cellSize + columnGap)));
    const rows = Math.max(1, Math.floor((metrics.height + minimumRowGap) / (cellSize + guideHeight + minimumRowGap)));
    return `<div class="pinyin-tian-sheet" style="--pinyin-cols:${columns};--pinyin-cell-size:${cellSize}mm;--pinyin-guide-height:${guideHeight}mm">${Array.from({ length: rows }, () => `<div class="pinyin-tian-row">${Array.from({ length: columns }, () => `<div class="pinyin-tian-cell"><span class="pinyin-guide"></span><div class="grid-cell tian"></div></div>`).join("")}</div>`).join("")}</div>`;
  }
  if (kind === "lined") {
    const lineCount = Math.max(1, Math.floor(metrics.height / spacing));
    const column = `<div class="lined-column">${Array.from({ length: lineCount }, () => "<span></span>").join("")}</div>`;
    return `<div class="lined-sheet ${config.paperColumns === "two" ? "two-column" : ""}">${column}${config.paperColumns === "two" ? column : ""}</div>`;
  }
  if (kind === "dotted") {
    return `<div class="dotted-sheet ${config.paperColumns === "two" ? "two-column" : ""}"></div>`;
  }
  if (kind === "blank") {
    return `<div class="blank-sheet ${config.paperColumns === "two" ? "two-column" : ""}"></div>`;
  }
  return `<div class="reading-sheet"><div class="reading-box"><div class="template-label">书名 / 作者 / 阅读时间</div></div><div class="reading-box"><div class="template-label">主要人物与内容摘要</div></div><div class="reading-box wide"><div class="template-label">好词好句摘抄</div></div><div class="reading-box wide"><div class="template-label">我的感受与思考</div></div></div>`;
}

function renderTemplateSheets(result, config) {
  return Array.from({ length: result.pageCount }, (_, pageIndex) => `
    <article class="sheet-page template-sheet template-${result.kind} paper-lines-${config.lineStyle} paper-columns-${config.paperColumns}" style="${templateStyleVars(config)}">
      ${renderTemplateOverlays(config)}
      ${config.showHeader ? renderSheetHeader(result.title, "", true, result.kind === "composition" ? ["班级", "姓名", "日期"] : ["姓名", "日期", "班级"]) : ""}
      <div class="template-body">${renderTemplateBody(result.kind, config)}</div>
      ${renderSheetFooter(pageIndex + 1, result.pageCount, config.showPageNumbers !== false)}
    </article>
  `).join("");
}

function renderTemplateBookletSheets(result, config) {
  const fontStyle = templateStyleVars(config);
  const rawPages = config.bookletCover !== false ? [renderBookletCover(result.title, TEMPLATE_SYMBOLS[result.kind] || "纸", fontStyle, config.showHeader !== false)] : [];
  const contentPageCount = getTemplateBookletPageTarget(config) || result.pageCount;
  for (let pageIndex = 0; pageIndex < contentPageCount; pageIndex += 1) {
    rawPages.push(renderBookletPageFrame(`
      ${renderTemplateOverlays(config)}
      ${config.showHeader ? renderBookletPageHeader(result.title, true) : ""}
      <div class="booklet-template-body">${renderTemplateBody(result.kind, config)}</div>
    `, `booklet-template-page template-${result.kind} paper-lines-${config.lineStyle} paper-columns-${config.paperColumns}`, fontStyle, config.showPageNumbers !== false));
  }
  return imposeBookletPages(rawPages, config.bookletDuplex === "single" ? "single" : "double");
}

function renderSheets(category, result, config) {
  if (category === "math") return renderMathSheets(result, config);
  if (category === "chinese" && config.printLayout === "booklet32") return renderChineseBookletSheets(result, config);
  if (category === "chinese") return result.kind === "pictureWriting" ? renderPictureWritingSheets(result, config) : renderChineseSheets(result, config);
  if (category === "english") return renderEnglishSheets(result, config);
  if (category === "template" && config.printLayout === "booklet32") return renderTemplateBookletSheets(result, config);
  return renderTemplateSheets(result, config);
}

function currentCategory() {
  const route = parseRoute();
  return route.name === "studio" ? route.category : null;
}

function setPrintPageStyle(category = null, config = null) {
  let style = document.querySelector("#dynamic-print-page");
  if (!style) {
    style = document.createElement("style");
    style.id = "dynamic-print-page";
    document.head.appendChild(style);
  }
  const landscapeBooklet = (category === "chinese" || category === "template") && config?.printLayout === "booklet32";
  style.textContent = landscapeBooklet
    ? "@page { size: A4 landscape; margin: 0; } @media print { html, body { width: 297mm !important; } }"
    : "@page { size: A4 portrait; margin: 0; } @media print { html, body { width: 210mm !important; } }";
}

let printRootReady = false;

function renderPrintRoot() {
  const category = currentCategory();
  if (!category) return;
  const config = state.configs[category];
  const result = generateWorksheet(category, config);
  state.results[category] = result;
  printRoot.innerHTML = renderSheets(category, result, config);
  printRootReady = true;
}

function updatePreview() {
  const category = currentCategory();
  if (!category) return;
  const config = state.configs[category];
  setPrintPageStyle(category, config);
  const result = generateWorksheet(category, config);
  state.results[category] = result;
  const html = renderSheets(category, result, config);
  const previewContainer = document.querySelector("#preview-sheets");
  if (previewContainer) previewContainer.innerHTML = html;
  printRootReady = false;

  const titleNode = document.querySelector("#preview-title");
  const metaNode = document.querySelector("#preview-meta");
  if (titleNode) titleNode.textContent = result.title;
  if (metaNode) {
    let detail = "";
    if (category === "math") detail = `共 ${result.total} 题 · ${result.pages.length} 页 A4${result.displayMode === "vertical" ? " · 竖式" : ""}`;
    else if (category === "chinese" && result.kind === "pictureWriting") detail = `共 ${result.total} 道看图写话 · ${result.pages.length} 页 A4`;
    else if (category === "chinese") detail = `共 ${result.total} 个练习项 · ${result.pages.length} 页 A4`;
    else if (category === "english") detail = `共 ${result.total} 项内容 · ${result.pages.length} 页 A4`;
    else {
      const displayedPageCount = category === "template" ? getTemplateBookletPageTarget(config) || result.pageCount : result.pageCount;
      detail = `${result.kindName} · ${displayedPageCount} 页${category === "template" && config.printLayout === "booklet32" ? "" : " A4"}`;
    }
    if ((category === "chinese" || category === "template") && config.printLayout === "booklet32") detail += " · 32开小册子拼版";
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
  const previousFontScale = category === "math" ? Number(config.fontScale) || 100 : 100;
  const previousTemplateKind = category === "template" ? config.kind : null;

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

  if (category === "math" && key === "mathPreset") {
    const mathType = resolveMathType(config.mathType);
    const preset = mathType.presets?.find((item) => item.slug === config.mathPreset);
    if (preset) {
      config.operations = [...preset.operations];
      if (config.autoLayout) applyAutoMathLayout(config);
      else if (category === "math" && config.fontScale >= 140) enforceMathColumnLimit(config);
    }
  }

  if (category === "math" && (key === "columns" || key === "rows")) config.autoLayout = false;

  if (category === "math" && key === "columns" && config.operations.includes("wordProblem")) {
    if (config.columns === 1) config.rows = 10;
    else if (config.columns === 2) config.rows = Math.min(25, Math.max(5, Math.ceil(config.count / 2)));
    const rowsControl = document.querySelector('[data-config="rows"]');
    if (rowsControl) rowsControl.value = String(config.rows);
  }

  if (category === "math" && key === "columns" && config.fontScale >= 140 && enforceMathColumnLimit(config)) {
    showToast("140% 及以上字号会自动减少列数，避免算式换行");
  }

  if (key === "fontScale") {
    config.fontScale = Math.min(200, Math.max(60, Number(config.fontScale) || 100));
    const output = document.querySelector("[data-font-output]");
    if (output) output.textContent = `${config.fontScale}%`;
    if (category === "math") {
      if (config.fontScale >= 140) {
        if (config.autoLayout) applyAutoMathLayout(config);
        else enforceMathColumnLimit(config);
      } else if (previousFontScale >= 140 && config.autoLayout) {
        applyAutoMathLayout(config);
      }
    }
  }

  if (category === "chinese" && key === "parenSize") {
    config.parenSize = clampTemplateNumber(config.parenSize, 10, 24, 18);
    control.value = String(config.parenSize);
  }

  if (key === "count" && category === "math") {
    config.autoLayout = true;
    applyAutoMathLayout(config);
  }

  if (category === "chinese" && config.preset === "picture-writing") {
    const targetCount = getBookletPictureTarget(config);
    const modeChanged = ["bookletDuplex", "bookletCover", "printLayout"].includes(key);
    if (targetCount && (modeChanged || Number(config.pictureCount) < targetCount)) {
      config.pictureCount = targetCount;
      const pictureCountControl = document.querySelector('[data-config="pictureCount"]');
      if (pictureCountControl) pictureCountControl.value = String(targetCount);
    }
  }

  if (category === "template") {
    if (key === "kind" && previousTemplateKind !== config.kind) {
      applyTemplateKindDefaults(config, previousTemplateKind);
      syncTemplateStyleControls(config);
    } else if (key === "lineSpacing") {
      const meta = getTemplateSizeMeta(config.kind);
      config.lineSpacing = clampTemplateNumber(config.lineSpacing, meta.min, meta.max, meta.defaultSize);
      control.value = String(config.lineSpacing);
    } else if (key === "margin") {
      config.margin = clampTemplateNumber(config.margin, 8, 30, getTemplateSizeMeta(config.kind).defaultMargin);
      control.value = String(config.margin);
    } else if (key === "lineWidth") {
      config.lineWidth = clampTemplateNumber(config.lineWidth, 0.1, 5, getTemplateSizeMeta(config.kind).defaultLineWidth);
      control.value = String(config.lineWidth);
    } else if (key === "pageFrameInset") {
      config.pageFrameInset = clampTemplateNumber(config.pageFrameInset, 0, 20, 0);
      control.value = String(config.pageFrameInset);
    } else if (key === "pageFrameWidth") {
      config.pageFrameWidth = clampTemplateNumber(config.pageFrameWidth, 0.1, 5, 0.8);
      control.value = String(config.pageFrameWidth);
    }
    if (key === "paperTheme") {
      const palette = TEMPLATE_THEMES[config.paperTheme];
      if (palette) {
        config.lineColor = palette.lineColor;
        const lineControl = document.querySelector('[data-config="lineColor"]');
        if (lineControl) lineControl.value = config.lineColor;
      }
    } else if (key === "backgroundColor") {
      syncTemplateBackgroundControls(config);
    } else if (key === "lineColor") {
      config.paperTheme = "custom";
      const themeControl = document.querySelector('[data-config="paperTheme"]');
      if (themeControl) themeControl.value = "custom";
    }
    const targetCount = getTemplateBookletPageTarget(config);
    const pageCountControl = document.querySelector('[data-config="pageCount"]');
    if (targetCount) {
      config.pageCount = targetCount;
      if (pageCountControl) {
        pageCountControl.value = String(targetCount);
        pageCountControl.disabled = true;
      }
    } else if (pageCountControl) {
      pageCountControl.disabled = false;
    }
  }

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
  if (requiresAuth()) {
    showToast("请先登录后再保存记录");
    return;
  }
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

  if (state.historyMode === "cloud") {
    saveCloudHistoryItem(entry).then((ok) => {
      if (ok) {
        if (!silent) showToast("已保存到“我的记录”");
      } else {
        state.history = state.history.filter((item) => item.id !== entry.id);
        showToast("保存到账号失败，请检查网络后重试");
      }
    });
    return;
  }

  const status = persistHistory();
  if (!silent && status.ok) showToast(status.trimmed ? "存储空间不足，已移除最旧记录并保存" : "已保存到“我的记录”");
}

function formatDate(value) {
  try {
    return new Intl.DateTimeFormat("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(value));
  } catch {
    return "";
  }
}

// 访问控制：仅当部署了账号服务时生效。
// 后端不可用（静态托管、离线）时不做拦截，否则纯静态部署将完全无法使用。
function requiresAuth() {
  return authState.available && !isLoggedIn();
}

function renderLockedPage(title, description) {
  return `
    <div class="page-shell">
      <div class="page-title-row"><div><h1>${escapeHtml(title)}</h1><p>${escapeHtml(description)}</p></div></div>
      <div class="empty-state">
        <strong>请先登录</strong>
        <p>登录后即可使用该功能。账号服务已启用，练习记录会保存在你的账号中。</p>
        <a class="btn btn-primary" href="#/account">前往登录或注册</a>
      </div>
    </div>
  `;
}

function renderHistoryPage() {
  if (requiresAuth()) {
    return renderLockedPage("我的记录", "登录后可以查看并恢复你保存的练习配置。");
  }
  const cloudMode = state.historyMode === "cloud";
  const scopeText = cloudMode
    ? `已同步到账号“${escapeHtml(authState.user?.displayName || authState.user?.username || "")}”，其他设备登录后也能看到。`
    : "记录只存储在当前浏览器中。";
  return `
    <div class="page-shell">
      <div class="page-title-row">
        <div><h1>我的记录</h1><p>最近保存的 ${state.history.length} 份练习配置。${scopeText}</p></div>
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

function renderAccountPage() {
  if (!authState.available) {
    return `
      <div class="page-shell">
        <div class="page-title-row"><div><h1>账号</h1><p>当前部署没有启用账号服务，练习记录只保存在本机浏览器中。</p></div></div>
        <div class="empty-state">
          <strong>未检测到账号服务</strong>
          <p>需要多人档案隔离和跨设备同步时，请使用带后端的部署方式（见 README 的“账号与同步”一节）。</p>
          <a class="btn btn-primary" href="#/history">查看本机记录</a>
        </div>
      </div>
    `;
  }

  if (isLoggedIn()) {
    const user = authState.user;
    return `
      <div class="page-shell">
        <div class="page-title-row"><div><h1>账号</h1><p>练习记录保存在账号中，换一台设备登录同一账号即可看到。</p></div></div>
        <div class="account-card">
          <dl class="account-info">
            <div><dt>用户名</dt><dd>${escapeHtml(user.username)}</dd></div>
            <div><dt>显示名称</dt><dd>${escapeHtml(user.displayName || user.username)}</dd></div>
            <div><dt>记录数量</dt><dd>${state.history.length} 份</dd></div>
          </dl>
          <div class="account-actions">
            <a class="btn btn-outline" href="#/history">查看我的记录</a>
            <button class="btn btn-outline" type="button" data-action="logout">退出登录</button>
          </div>
          <p class="account-hint">退出后本机恢复为本机记录模式，账号里的记录不会被删除。</p>
        </div>
      </div>
    `;
  }

  return `
    <div class="page-shell">
      <div class="page-title-row"><div><h1>账号</h1><p>登录后练习记录保存在账号里，可以在其他设备登录查看；不登录时记录只存在本机浏览器。</p></div></div>
      <div class="account-grid">
        <form class="account-card" data-auth-form="login">
          <h2>登录</h2>
          <label class="account-field"><span>用户名</span><input type="text" name="username" autocomplete="username" maxlength="24" required /></label>
          <label class="account-field"><span>密码</span><input type="password" name="password" autocomplete="current-password" minlength="8" maxlength="128" required /></label>
          <button class="btn btn-primary" type="submit">登录</button>
        </form>
        <form class="account-card" data-auth-form="register">
          <h2>注册新账号</h2>
          <label class="account-field"><span>用户名</span><input type="text" name="username" autocomplete="username" maxlength="24" required /></label>
          <label class="account-field"><span>显示名称（可选）</span><input type="text" name="displayName" maxlength="24" /></label>
          <label class="account-field"><span>密码（至少 8 位）</span><input type="password" name="password" autocomplete="new-password" minlength="8" maxlength="128" required /></label>
          <button class="btn btn-primary" type="submit">注册并登录</button>
        </form>
      </div>
      <p class="account-hint">用户名可用中文、字母、数字和下划线，长度 2–24 位。登录或注册成功后，本机已有的记录会自动导入该账号。</p>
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
  pinyinAnswerDrafts.clear();
  app.innerHTML = renderStudio(category, typeSlug);
  updatePreview();
  showToast("已恢复默认设置");
}

function restoreHistoryItem(id) {
  const item = state.history.find((entry) => entry.id === id);
  if (!item) return;
  pinyinAnswerDrafts.clear();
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
  if (event.target.closest("#theme-trigger")) {
    closeMobileMenu();
    setThemeMenuState(themeMenu.hidden);
    return;
  }

  const themeOption = event.target.closest("[data-theme-option]");
  if (themeOption) {
    applyTheme(themeOption.dataset.themeOption);
    setThemeMenuState(false);
    showToast(`已切换为${themeOption.dataset.themeLabel}主题`);
    return;
  }

  if (!event.target.closest(".theme-control")) setThemeMenuState(false);

  const templateLink = event.target.closest("[data-template-link]");
  if (templateLink) {
    const previousKind = state.configs.template.kind;
    state.configs.template.kind = templateLink.dataset.templateLink;
    applyTemplateKindDefaults(state.configs.template, previousKind);
    state.configs.template.title = "";
    return;
  }

  if (event.target.closest("#mobile-menu-btn")) {
    setMobileMenuState(!primaryNav.classList.contains("open"));
    return;
  }

  if (event.target.closest("#primary-nav a")) closeMobileMenu();

  const actionButton = event.target.closest("[data-action]");
  if (!actionButton) return;
  const action = actionButton.dataset.action;
  const category = currentCategory();

  if (action === "regenerate" && category) {
    state.configs[category].seed = Date.now() ^ Math.floor(Math.random() * 100000);
    // 语文与英语的题目来自文本框，生成器本身不随机；必须显式打开 shuffle 才会换顺序。
    state.configs[category].shuffle = true;
    pinyinAnswerDrafts.clear();
    updatePreview();
    showToast("已生成一套新题目");
  } else if (action === "save") {
    saveCurrentToHistory();
  } else if (action === "print") {
    renderPrintRoot();
    saveCurrentToHistory(true);
    window.print();
  } else if (action === "reset") {
    resetCurrentConfig();
  } else if (action === "delete-history") {
    const targetId = actionButton.dataset.id;
    state.history = state.history.filter((entry) => entry.id !== targetId);
    if (state.historyMode === "cloud") {
      deleteCloudHistoryItem(targetId).then((ok) => {
        if (!ok) showToast("删除失败，请检查网络后重试");
      });
    } else {
      persistHistory();
    }
    render();
  } else if (action === "restore-history") {
    restoreHistoryItem(actionButton.dataset.id);
  } else if (action === "clear-history") {
    const message = state.historyMode === "cloud"
      ? "确定清空账号中的全部练习记录吗？此操作无法撤销。"
      : "确定清空全部本地练习记录吗？此操作无法撤销。";
    if (window.confirm(message)) {
      state.history = [];
      if (state.historyMode === "cloud") {
        clearCloudHistory().then((ok) => {
          if (!ok) showToast("清空失败，请检查网络后重试");
        });
      } else {
        persistHistory();
      }
      render();
    }
  } else if (action === "logout") {
    authLogout().then(async () => {
      await syncHistoryFromCloud();
      render();
      showToast("已退出登录");
    });
  }
});

document.addEventListener("submit", async (event) => {
  const form = event.target.closest("[data-auth-form]");
  if (!form) return;
  event.preventDefault();

  const mode = form.dataset.authForm;
  const data = new FormData(form);
  const username = String(data.get("username") || "").trim();
  const password = String(data.get("password") || "");
  const displayName = String(data.get("displayName") || "").trim();
  if (!username || !password) {
    showToast("请填写用户名和密码");
    return;
  }

  const submitButton = form.querySelector('button[type="submit"]');
  if (submitButton) submitButton.disabled = true;
  const result = mode === "register"
    ? await authRegister({ username, password, displayName })
    : await authLogin({ username, password });
  if (submitButton) submitButton.disabled = false;

  if (!result.ok) {
    showToast(result.error || "操作失败");
    return;
  }

  const imported = await migrateLocalHistoryToCloud();
  await syncHistoryFromCloud();
  render();
  showToast(imported ? `已登录，并导入 ${imported} 份本机记录` : "已登录");
});

document.addEventListener("change", (event) => {
  const control = event.target.closest("[data-config]");
  const category = currentCategory();
  if (!control || !category) return;
  applyControlValue(control, category);
  updatePreview();
});

document.addEventListener("input", (event) => {
  const answerInput = event.target.closest("[data-pinyin-answer]");
  if (answerInput) {
    if (answerInput.dataset.pinyinSyllable !== "true") {
      const item = answerInput.closest(".pinyin-paren-item");
      const minimum = Number(item?.dataset.minAnswerWidth) || 2;
      item?.style.setProperty("--pinyin-answer-width", Math.max(minimum, Array.from(answerInput.value).length).toFixed(2));
    }
    pinyinAnswerDrafts.set(answerInput.dataset.pinyinAnswer, answerInput.value);
    if (pinyinAnswerDrafts.size > 500) pinyinAnswerDrafts.clear();
    return;
  }
  const control = event.target.closest("[data-config]");
  const category = currentCategory();
  if (!control || !category) return;
  if (control.tagName === "SELECT" || control.type === "radio" || control.type === "checkbox" || control.type === "number") return;
  applyControlValue(control, category);
  schedulePreview();
});

window.addEventListener("hashchange", render);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !themeMenu.hidden) {
    setThemeMenuState(false);
    themeButton.focus();
  }
});
window.addEventListener("beforeprint", () => {
  if (requiresAuth()) return;
  if (!printRootReady) renderPrintRoot();
  printRootReady = false;
});

render();

// 启动后探测账号服务；可用且已登录时切换到云端记录。
// 探测失败或未部署后端时保持本机模式，不影响离线使用。
probeAuth().then(async () => {
  if (isLoggedIn()) await syncHistoryFromCloud();
  const route = parseRoute();
  if (route.name === "history" || route.name === "account") render();
});
