const DEFAULT_SEED = 20260901;

export const mathOptions = {
  operations: [
    { value: "add", label: "加法" },
    { value: "sub", label: "减法" },
    { value: "chainAdd", label: "连加" },
    { value: "chainSub", label: "连减" },
    { value: "chainMixed", label: "加减混合" },
    { value: "timeConvert", label: "时间换算" },
    { value: "clockRead", label: "认识钟表" },
    { value: "mul", label: "乘法" },
    { value: "div", label: "除法" },
    { value: "wordProblem", label: "应用题" }
  ],
  ranges: [10, 20, 50, 100],
  counts: [10, 20, 30, 40, 50, 60, 80, 100, 120, 150, 160, 200],
  columns: [2, 3, 4, 5, 6, 7, 8],
  rows: [4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20, 21, 22, 23, 24, 25],
  carryModes: [
    { value: "mixed", label: "综合出题" },
    { value: "with", label: "需要进位／退位" },
    { value: "without", label: "无需进位／退位" }
  ],
  displayModes: [
    { value: "horizontal", label: "横式口算" },
    { value: "vertical", label: "竖式计算" }
  ],
  wordProblemTypes: [
    { value: "queue", label: "排队问题" },
    { value: "planting", label: "植树问题" },
    { value: "age", label: "年龄问题" },
    { value: "interval", label: "间隔问题" },
    { value: "multiple", label: "倍数问题" },
    { value: "inclusion", label: "容斥问题" },
    { value: "profitLoss", label: "盈亏问题" },
    { value: "sumDiff", label: "和差问题" },
    { value: "payment", label: "给钱问题" },
    { value: "grocery", label: "买菜问题" },
    { value: "stairs", label: "爬楼问题" },
    { value: "rope", label: "剪绳子问题" },
    { value: "overlap", label: "重叠问题" },
    { value: "returnTrip", label: "返回问题" },
    { value: "half", label: "一半问题" },
    { value: "chickenRabbit", label: "鸡兔同笼问题" },
    { value: "cowGrass", label: "牛吃草问题" },
    { value: "digits", label: "组数问题" },
    { value: "mixed", label: "混合题" }
  ],
  timeLevels: [
    { value: "basic", label: "基础换算（天／时／分／秒）" },
    { value: "advanced", label: "进阶换算（含复合单位）" }
  ],
  clockIntervals: [
    { value: "basic", label: "整时与半时" },
    { value: "five", label: "5 分钟间隔" },
    { value: "exact", label: "任意分钟" }
  ]
};

const autoLayoutRanges = [
  { max: 20, columns: 4, rows: 5 },
  { max: 30, columns: 5, rows: 6 },
  { max: 40, columns: 5, rows: 8 },
  { max: 50, columns: 5, rows: 10 },
  { max: 60, columns: 5, rows: 12 },
  { max: 80, columns: 5, rows: 16 },
  { max: 100, columns: 5, rows: 20 },
  { max: 120, columns: 6, rows: 20 },
  { max: 160, columns: 8, rows: 20 }
];

export function getAutoMathLayout(count, operations = []) {
  const normalized = Math.max(5, Math.min(200, Number(count) || 30));
  const matched = autoLayoutRanges.find((item) => normalized <= item.max) || autoLayoutRanges[autoLayoutRanges.length - 1];
  if (operations.includes("wordProblem")) return { columns: 1, rows: 10 };
  const hasTimePractice = operations.some((item) => item === "timeConvert" || item === "clockRead");
  if (hasTimePractice) {
    const maxColumns = operations.includes("timeConvert") ? 3 : 4;
    const columnChoices = Array.from({ length: maxColumns - 1 }, (_, index) => maxColumns - index);
    const candidates = [];
    for (const columns of columnChoices) {
      for (const rows of mathOptions.rows) {
        const capacity = columns * rows;
        const pages = Math.ceil(normalized / capacity);
        const waste = pages * capacity - normalized;
        candidates.push({ columns, rows, pages, waste });
      }
    }
    candidates.sort((left, right) => left.pages - right.pages || right.columns - left.columns || left.waste - right.waste || left.rows - right.rows);
    return { columns: candidates[0].columns, rows: candidates[0].rows };
  }
  return { columns: matched.columns, rows: matched.rows };
}

export function getResponsiveMathLayout(count, operations = [], fontScale = 100) {
  const base = getAutoMathLayout(count, operations);
  const scale = Number(fontScale) || 100;
  if (scale < 140) return base;
  if (operations.includes("wordProblem")) return { columns: 1, rows: 10 };
  const arithmeticOperations = new Set(["add", "sub", "chainAdd", "chainSub", "chainMixed", "mul", "div"]);
  if (!operations.some((operation) => arithmeticOperations.has(operation))) return base;
  const hasChain = operations.some((operation) => ["chainAdd", "chainSub", "chainMixed"].includes(operation));
  if (!hasChain && scale <= 140) return base;
  const maxColumns = hasChain ? (scale > 165 ? 2 : 3) : (scale > 180 ? 3 : 4);
  return { columns: Math.min(base.columns, maxColumns), rows: base.rows };
}

export const chinesePresets = {
  basic: {
    label: "一年级基础字",
    content: "天|tiān|天空\n地|dì|大地\n人|rén|人们\n日|rì|日出\n月|yuè|月亮\n水|shuǐ|水果\n火|huǒ|火车\n山|shān|高山"
  },
  nature: {
    label: "自然与季节",
    content: "春|chūn|春天\n夏|xià|夏日\n秋|qiū|秋风\n冬|dōng|冬雪\n风|fēng|微风\n雨|yǔ|雨滴\n花|huā|花朵\n草|cǎo|小草"
  },
  numbers: {
    label: "数字与方位",
    content: "一|yī|一个\n二|èr|二月\n三|sān|三天\n上|shàng|上下\n下|xià|下雨\n左|zuǒ|左手\n右|yòu|右手\n中|zhōng|中心"
  },
  words: {
    label: "常用双字词",
    content: "朋友|péng you|好朋友\n学校|xué xiào|去学校\n老师|lǎo shī|老师好\n阅读|yuè dú|爱阅读\n认真|rèn zhēn|认真学习\n快乐|kuài lè|快乐成长"
  },
  "pinyin-writing": {
    label: "看拼音写字",
    content: "天|tiān|头顶的天空\n地|dì|脚下的大地\n人|rén|会说话、会劳动\n你|nǐ|称呼对方\n我|wǒ|称呼自己\n手|shǒu|用来拿东西\n朋友|péng you|一起学习、玩耍的人\n学校|xué xiào|学习的地方\n老师|lǎo shī|教我们知识的人\n同学|tóng xué|一起上学的人\n读书|dú shū|看着书本学习\n写字|xiě zì|用笔在纸上写\n春天|chūn tiān|万物生长的季节\n花朵|huā duǒ|植物开放的部分\n白云|bái yún|天空中白色的云\n小鸟|xiǎo niǎo|会飞的小动物"
  }
};

const commonPinyin = {
  天: "tiān", 地: "dì", 人: "rén", 日: "rì", 月: "yuè", 水: "shuǐ", 火: "huǒ", 山: "shān",
  春: "chūn", 夏: "xià", 秋: "qiū", 冬: "dōng", 风: "fēng", 雨: "yǔ", 花: "huā", 草: "cǎo",
  一: "yī", 二: "èr", 三: "sān", 上: "shàng", 下: "xià", 左: "zuǒ", 右: "yòu", 中: "zhōng",
  口: "kǒu", 耳: "ěr", 目: "mù", 手: "shǒu", 足: "zú", 大: "dà", 小: "xiǎo", 多: "duō", 少: "shǎo",
  牛: "niú", 羊: "yáng", 鸟: "niǎo", 虫: "chóng", 云: "yún", 木: "mù", 禾: "hé", 竹: "zhú",
  我: "wǒ", 你: "nǐ", 他: "tā", 她: "tā", 它: "tā", 们: "men", 好: "hǎo", 学: "xué", 习: "xí",
  朋: "péng", 友: "yǒu", 校: "xiào", 师: "shī", 同: "tóng", 读: "dú", 书: "shū", 写: "xiě", 字: "zì",
  朵: "duǒ", 白: "bái", 空: "kōng", 红: "hóng", 绿: "lǜ", 黄: "huáng", 蓝: "lán", 色: "sè", 苹: "píng", 果: "guǒ"
};

const PINYIN_TONE_VOWELS = {
  a: ["ā", "á", "ǎ", "à", "a"],
  e: ["ē", "é", "ě", "è", "e"],
  i: ["ī", "í", "ǐ", "ì", "i"],
  o: ["ō", "ó", "ǒ", "ò", "o"],
  u: ["ū", "ú", "ǔ", "ù", "u"],
  ü: ["ǖ", "ǘ", "ǚ", "ǜ", "ü"]
};
const PINYIN_TONE_PATTERN = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/i;

function pinyinBase(value = "") {
  return String(value)
    .replace(/[ǖǘǚǜü]/gi, "v")
    .replace(/u:/gi, "v")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

const commonPinyinWords = new Map();
const commonSyllableTones = new Map();
const DEFAULT_PINYIN_TONES = `
a1 ai4 an1 ang2 ao4 ba1 bai2 ban4 bang4 bao4 bei4 ben3 beng1 bi4 bian4 biang2 biao3 bie2 bin1 bing1 bo2 bong4
bu4 ca1 cai2 can1 cang2 cao3 ce4 cei4 cen1 ceng2 cha2 chai1 chan3 chang2 chao2 che1 chen2 cheng2 chi3 chong2
chou2 chu1 chua1 chuai3 chuan2 chuang4 chui2 chun2 chuo4 ci2 cong2 cou4 cu4 cuan2 cui1 cun4 cuo4 da4 dai4 dan1
dang1 dao4 de2 dei3 den4 deng1 di4 dia3 dian4 diao4 die2 din4 ding4 diu1 dong4 dou4 du2 duan3 dui4 dun4 duo1
e4 ei2 en1 eng1 er2 fa1 fan3 fang1 fei1 fen1 feng1 fiao4 fo2 fou3 fu4 ga1 gai4 gan1 gang1 gao1 ge4 gei3 gen1
geng1 gong1 gou3 gu3 gua1 guai4 guan1 guang1 gui1 gun4 guo4 ha1 hai3 han2 hang2 hao4 he2 hei1 hen4 heng2 hm5
hng5 hong2 hou4 hu2 hua4 huai2 huan2 huang2 hui4 hun2 huo3 ji1 jia1 jian4 jiang1 jiao3 jie2 jin4 jing1 jiong3
jiu3 ju4 juan4 jue2 jun1 ka3 kai1 kan4 kang4 kao3 ke3 kei1 ken3 keng1 kong1 kou3 ku3 kua1 kuai4 kuan1 kuang4
kui4 kun4 kuo4 la1 lai2 lan2 lang2 lao3 le4 lei4 len4 leng3 li4 lia3 lian2 liang2 liao3 lie4 lin2 ling4 liu2
lo5 long2 lou4 lu4 luan4 lun4 luo4 lv4 lve4 ma3 mai4 man4 mang2 mao2 me5 mei2 men2 meng2 mi2 mian4 miao4 mie4
min2 ming2 miu4 mo4 mou2 mu4 na4 nai4 nan2 nang2 nao3 ne5 nei4 nen4 neng2 ni2 nia1 nian2 niang2 niao3 nie4
nin2 ning2 niu2 nong4 nou4 nu4 nuan3 nun2 nuo4 nv3 nve4 o1 ou3 pa2 pai2 pan2 pang2 pao4 pei4 pen1 peng2 pi2
pian4 piao4 pie3 pin2 ping2 po4 pou1 pu3 qi2 qia4 qian1 qiang2 qiao2 qie4 qin1 qing1 qiong2 qiu2 qu1 quan2
que4 qun2 ran2 rang3 rao2 re4 ren2 reng2 ri4 rong2 rou4 ru2 rua2 ruan3 rui4 run4 ruo4 sa1 sai1 san1 sang4 sao3
se4 sen1 seng1 sha1 shai1 shan1 shang4 shao3 she4 shei2 shen1 sheng1 shi2 shou3 shu4 shua1 shuai1 shuan1
shuang1 shui3 shun4 shuo1 si1 song4 sou1 su4 suan4 sui4 sun1 suo3 ta4 tai2 tan2 tang2 tao2 te4 tei1 teng2 ti3
tian1 tiao2 tie3 ting2 tong2 tou2 tu3 tuan2 tui4 tun2 tuo1 wa3 wai4 wan4 wang2 wei2 wen2 weng1 wo4 wong4 wu2
xi1 xia4 xian4 xiang1 xiao3 xie2 xin1 xing2 xiong1 xiu1 xu1 xuan2 xue4 xun2 ya1 yan2 yang2 yao4 ye4 yi1 yin1
ying4 yo1 yong4 you3 yu3 yuan2 yue4 yun2 za2 zai4 zan4 zang4 zao4 ze2 zei2 zen3 zeng1 zha4 zhai1 zhan4 zhang3
zhao1 zhe2 zhei4 zhen1 zheng4 zhi1 zhong1 zhou1 zhu4 zhua1 zhuai4 zhuan3 zhuang4 zhui1 zhun3 zhuo2 zi5 zong4
zou3 zu2 zuan1 zui4 zun1 zuo4
`.trim().split(/\s+/);

function indexPinyinWord(word, pinyin) {
  const cleanWord = String(word || "").trim();
  const cleanPinyin = String(pinyin || "").trim();
  if (!cleanWord || !cleanPinyin) return;
  const syllables = cleanPinyin.split(/\s+/).filter(Boolean);
  if (Array.from(cleanWord).length > 1 && syllables.length === Array.from(cleanWord).length) commonPinyinWords.set(cleanWord, syllables.join(" "));
  for (const syllable of syllables) {
    const key = pinyinBase(syllable);
    if (key && !commonSyllableTones.has(key)) commonSyllableTones.set(key, syllable.replace(/[^a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]/gi, "").replace(/u:/gi, "ü"));
  }
}

for (const [character, pinyin] of Object.entries(commonPinyin)) indexPinyinWord(character, pinyin);
for (const preset of Object.values(chinesePresets)) {
  for (const line of String(preset.content || "").split(/\r?\n/)) {
    const [word = "", pinyin = ""] = line.split("|");
    indexPinyinWord(word, pinyin);
  }
}
commonSyllableTones.set("you", "yǒu");

function applyPinyinTone(syllable, tone) {
  const letters = Array.from(String(syllable).toLowerCase().replace(/u:/g, "ü").replace(/v/g, "ü"));
  let index = letters.indexOf("a");
  if (index < 0) index = letters.indexOf("e");
  if (index < 0 && letters.includes("o") && letters.includes("u")) index = letters.indexOf("o");
  if (index < 0) {
    for (let cursor = letters.length - 1; cursor >= 0; cursor -= 1) {
      if (PINYIN_TONE_VOWELS[letters[cursor]]) {
        index = cursor;
        break;
      }
    }
  }
  if (index >= 0 && tone >= 1 && tone <= 5 && PINYIN_TONE_VOWELS[letters[index]]) letters[index] = PINYIN_TONE_VOWELS[letters[index]][tone - 1];
  return letters.join("");
}

function convertNumberedPinyin(value) {
  const token = String(value).trim();
  const match = /^([a-zü:]+)([0-5])$/i.exec(token);
  if (!match) return null;
  return applyPinyinTone(match[1], Number(match[2]));
}

for (const entry of DEFAULT_PINYIN_TONES) {
  const base = entry.slice(0, -1);
  if (!commonSyllableTones.has(base)) commonSyllableTones.set(base, applyPinyinTone(base, Number(entry.slice(-1))));
}
const sortedPinyinSyllables = [...commonSyllableTones.keys()].sort((left, right) => right.length - left.length || left.localeCompare(right));

function dictionaryPinyin(word) {
  const cleanWord = String(word || "").trim();
  if (commonPinyinWords.has(cleanWord)) return commonPinyinWords.get(cleanWord);
  const characters = Array.from(cleanWord);
  if (!characters.length || !characters.every((character) => commonPinyin[character])) return "";
  return characters.map((character) => commonPinyin[character]).join(" ");
}

function toneJoinedPinyin(value) {
  const compact = String(value).toLowerCase().replace(/\s+/g, "").replace(/u:/g, "v").replace(/[üǖǘǚǜ]/g, "v");
  const failed = new Set();
  const walk = (index) => {
    if (index === compact.length) return { singles: 0, count: 0, parts: [] };
    if (failed.has(index)) return null;
    let best = null;
    for (const syllable of sortedPinyinSyllables) {
      if (!compact.startsWith(syllable, index)) continue;
      let cursor = index + syllable.length;
      let tone = null;
      if (/\d/.test(compact[cursor] || "")) {
        tone = Number(compact[cursor]);
        if (tone > 5) continue;
        cursor += 1;
      }
      const rest = walk(cursor);
      if (!rest) continue;
      const candidate = {
        singles: rest.singles + (syllable.length === 1 ? 1 : 0),
        count: rest.count + 1,
        parts: [{ base: syllable, tone }, ...rest.parts]
      };
      if (!best || candidate.singles < best.singles || (candidate.singles === best.singles && candidate.count < best.count)) best = candidate;
    }
    if (best) return best;
    failed.add(index);
    return null;
  };
  const result = walk(0);
  return result?.parts || null;
}

function formatJoinedPinyin(parts, useDefaults = false) {
  return parts.map(({ base, tone }) => {
    if (tone !== null) return applyPinyinTone(base, tone);
    return useDefaults ? commonSyllableTones.get(base) || base.replace(/v/g, "ü") : base.replace(/v/g, "ü");
  }).join(" ");
}

export function autoTonePinyin(rawPinyin = "", word = "") {
  const input = String(rawPinyin || "").trim().replace(/u:/gi, "ü").replace(/v/gi, "ü");
  if (!input) return dictionaryPinyin(word);
  if (PINYIN_TONE_PATTERN.test(input)) return input;
  if (/\d/.test(input)) {
    const joined = toneJoinedPinyin(input);
    if (joined) return formatJoinedPinyin(joined);
    const converted = input.split(/\s+/).map((token) => convertNumberedPinyin(token) || token).join(" ");
    if (converted !== input) return converted;
  }
  const dictionary = dictionaryPinyin(word);
  const compactInput = pinyinBase(input.replace(/\s+/g, ""));
  if (dictionary && compactInput === pinyinBase(dictionary.replace(/\s+/g, ""))) return dictionary;
  if (!/\s/.test(input)) {
    const joined = toneJoinedPinyin(input);
    if (joined?.length > 1) return formatJoinedPinyin(joined, Boolean(String(word || "").trim()));
  }
  const syllables = input.split(/\s+/).filter(Boolean);
  if (syllables.length === 1 && syllables[0].length > 5) {
    const characterPinyin = Array.from(word || "").map((character) => commonPinyin[character]).filter(Boolean);
    if (characterPinyin.length === Array.from(word || "").length && pinyinBase(syllables[0]) === characterPinyin.map(pinyinBase).join("")) return characterPinyin.join(" ");
  }
  return syllables.map((syllable) => String(word || "").trim() ? commonSyllableTones.get(pinyinBase(syllable)) || syllable : syllable).join(" ");
}

export const englishPresets = {
  upper: {
    label: "大写字母 A–Z",
    content: Array.from({ length: 26 }, (_, index) => String.fromCharCode(65 + index)).join("\n")
  },
  lower: {
    label: "小写字母 a–z",
    content: Array.from({ length: 26 }, (_, index) => String.fromCharCode(97 + index)).join("\n")
  },
  words: {
    label: "高频基础词",
    content: "the|这个\nand|和\nlook|看\ngood|好的\ncome|来\nlike|喜欢\nplay|玩\nread|阅读"
  },
  colors: {
    label: "颜色单词",
    content: "red|红色\nblue|蓝色\ngreen|绿色\nyellow|黄色\nblack|黑色\nwhite|白色\norange|橙色\npurple|紫色"
  },
  sentences: {
    label: "日常短句",
    content: "Good morning.\nHow are you?\nI like reading.\nLet us learn.\nHave a nice day."
  }
};

const basePictureWritingScenes = [
  {
    id: "spring-planting",
    title: "春天植树",
    time: "春天",
    place: "公园里",
    people: "小明和小红",
    event: "一起种树",
    mood: "开心",
    weather: "晴朗",
    personTags: [{ text: "小明", x: 155, y: 108 }, { text: "小红", x: 332, y: 108 }],
    words: ["阳光明媚", "碧空如洗", "兴致勃勃", "满头大汗"],
    starter: "春天来了，……",
    choices: { who: ["小明和小红", "老师"], place: ["公园里", "教室里"], event: ["种树", "看书"] },
    sentence: "小明和小红在公园里种树。",
    modelLines: [
      { text: "春天来了，公园里的景色真美。", pinyin: "chūn tiān lái le, gōng yuán lǐ de jǐng sè zhēn měi." },
      { text: "天空蓝蓝的，小鸟在枝头唱歌。", pinyin: "tiān kōng lán lán de, xiǎo niǎo zài zhī tóu chàng gē." },
      { text: "小明和小红一起种树。", pinyin: "xiǎo míng hé xiǎo hóng yì qǐ zhòng shù." },
      { text: "虽然满头大汗，但是他们开心极了。", pinyin: "suī rán mǎn tóu dà hàn, dàn shì tā men kāi xīn jí le." }
    ],
    story: { cause: "春天到了，小明和小红想在公园里种一棵小树。", process: "小明挖坑，小红扶树苗，然后一起培土、浇水。", result: "小树种好了，他们虽然满头大汗，却开心地笑了。" }
  },
  {
    id: "classroom-cleaning",
    title: "打扫教室",
    time: "放学后",
    place: "教室里",
    people: "小明和小红",
    event: "分工打扫卫生",
    mood: "自豪",
    weather: "晴",
    personTags: [{ text: "小明", x: 155, y: 112 }, { text: "小红", x: 322, y: 112 }],
    words: ["干干净净", "分工合作", "认真", "整洁"],
    starter: "放学后，同学们留在教室里，……",
    choices: { who: ["小明和小红", "医生"], place: ["教室里", "操场上"], event: ["打扫卫生", "放风筝"] },
    sentence: "小明和小红在教室里打扫卫生。",
    modelLines: [
      { text: "放学后，小明和小红留在教室里打扫卫生。", pinyin: "fàng xué hòu, xiǎo míng hé xiǎo hóng liú zài jiào shì lǐ dǎ sǎo wèi shēng." },
      { text: "有的擦黑板，有的扫地，还有的擦桌子。", pinyin: "yǒu de cā hēi bǎn, yǒu de sǎo dì, hái yǒu de cā zhuō zi." },
      { text: "大家分工合作，教室很快变得干干净净。", pinyin: "dà jiā fēn gōng hé zuò, jiào shì hěn kuài biàn de gān gān jìng jìng." },
      { text: "看着整洁的教室，他们开心地笑了。", pinyin: "kàn zhe zhěng jié de jiào shì, tā men kāi xīn de xiào le." }
    ],
    story: { cause: "放学后，教室有些脏，同学们决定一起打扫。", process: "有的同学擦黑板，有的扫地、擦桌子，大家分工合作。", result: "教室变得干干净净，同学们开心地笑了。" }
  },
  {
    id: "park-kite",
    title: "公园放风筝",
    time: "星期天",
    place: "公园草地上",
    people: "我和妹妹",
    event: "一起放风筝",
    mood: "兴高采烈",
    weather: "有风",
    personTags: [{ text: "我", x: 190, y: 112 }, { text: "妹妹", x: 265, y: 112 }],
    words: ["春风拂面", "五颜六色", "越飞越高", "兴高采烈"],
    starter: "星期天，我和妹妹来到公园，……",
    choices: { who: ["我和妹妹", "老师"], place: ["公园草地上", "教室里"], event: ["放风筝", "打扫卫生"] },
    sentence: "我和妹妹在公园草地上放风筝。",
    modelLines: [
      { text: "星期天，春风轻轻地吹着，我和妹妹来到公园放风筝。", pinyin: "xīng qī tiān, chūn fēng qīng qīng de chuī zhe, wǒ hé mèi mei lái dào gōng yuán fàng fēng zheng." },
      { text: "妹妹举着风筝，我拉着线向前跑。", pinyin: "mèi mei jǔ zhe fēng zheng, wǒ lā zhe xiàn xiàng qián pǎo." },
      { text: "风筝越飞越高，像一只美丽的小鸟。", pinyin: "fēng zheng yuè fēi yuè gāo, xiàng yì zhī měi lì de xiǎo niǎo." },
      { text: "我们兴高采烈地欢呼起来。", pinyin: "wǒ men xìng gāo cǎi liè de huān hū qǐ lái." }
    ],
    story: { cause: "星期天，我和妹妹带着风筝来到公园。", process: "妹妹举着风筝，我拉着线迎风奔跑，风筝慢慢飞上天空。", result: "风筝越飞越高，我们兴高采烈地欢呼起来。" }
  },
  {
    id: "helping-home",
    title: "帮妈妈做家务",
    time: "晚饭后",
    place: "家里",
    people: "小红和妈妈",
    event: "一起洗碗",
    mood: "开心",
    weather: "晴",
    personTags: [{ text: "小红", x: 184, y: 115 }, { text: "妈妈", x: 335, y: 115 }],
    words: ["主动", "亮晶晶", "干干净净", "开心"],
    starter: "晚饭后，小红看见妈妈正在洗碗，……",
    choices: { who: ["小红和妈妈", "老师和同学"], place: ["家里", "学校里"], event: ["一起洗碗", "一起种树"] },
    sentence: "小红和妈妈在家里一起洗碗。",
    modelLines: [
      { text: "晚饭后，小红看见妈妈正在洗碗。", pinyin: "wǎn fàn hòu, xiǎo hóng kàn jiàn mā ma zhèng zài xǐ wǎn." },
      { text: "她主动走过去说：“妈妈，我来帮您。”", pinyin: "tā zhǔ dòng zǒu guò qù shuō, mā ma, wǒ lái bāng nín." },
      { text: "小红认真地擦着碗，妈妈在旁边冲洗。", pinyin: "xiǎo hóng rèn zhēn de cā zhe wǎn, mā ma zài páng biān chōng xǐ." },
      { text: "妈妈夸小红长大了，小红心里甜甜的。", pinyin: "mā ma kuā xiǎo hóng zhǎng dà le, xiǎo hóng xīn lǐ tián tián de." }
    ],
    story: { cause: "晚饭后，妈妈正在厨房里洗碗，小红想帮妈妈分担家务。", process: "小红主动拿起碗认真擦洗，妈妈在旁边用清水冲洗。", result: "碗筷变得亮晶晶，妈妈夸小红长大了。" }
  },
  {
    id: "rainy-umbrella",
    title: "雨中共伞",
    time: "放学时",
    place: "学校门口",
    people: "小刚和小花",
    event: "共撑一把伞回家",
    mood: "暖暖的",
    weather: "大雨",
    personTags: [{ text: "小刚", x: 193, y: 110 }, { text: "小花", x: 284, y: 110 }],
    words: ["倾盆大雨", "急忙", "互相帮助", "暖暖的"],
    starter: "放学时，天空突然下起了大雨，……",
    choices: { who: ["小刚和小花", "同学们"], place: ["学校门口", "公园里"], event: ["共撑一把伞", "放风筝"] },
    sentence: "小刚和小花在学校门口共撑一把伞。",
    modelLines: [
      { text: "放学时，天空突然下起了大雨。", pinyin: "fàng xué shí, tiān kōng tū rán xià qǐ le dà yǔ." },
      { text: "小刚没有带伞，正站在校门口发愁。", pinyin: "xiǎo gāng méi yǒu dài sǎn, zhèng zhàn zài xiào mén kǒu fā chóu." },
      { text: "小花看见了，急忙走过去说：“我们一起走吧！”", pinyin: "xiǎo huā kàn jiàn le, jí máng zǒu guò qù shuō, wǒ men yì qǐ zǒu ba." },
      { text: "他们把伞举得高高的，一起走进雨中。", pinyin: "tā men bǎ sǎn jǔ de gāo gāo de, yì qǐ zǒu jìn yǔ zhōng." },
      { text: "虽然雨很大，但是他们的心里暖暖的。", pinyin: "suī rán yǔ hěn dà, dàn shì tā men de xīn lǐ nuǎn nuǎn de." }
    ],
    story: { cause: "放学时突然下起大雨，小刚没有带伞，站在校门口发愁。", process: "小花看见了，急忙走过去邀请小刚一起撑伞回家。", result: "两个人共撑一把伞走进雨中，心里都觉得暖暖的。" }
  },
  {
    id: "library-reading",
    title: "图书馆阅读",
    time: "周末",
    place: "图书馆里",
    people: "小明和小红",
    event: "安静地看书",
    mood: "有收获",
    weather: "晴",
    personTags: [{ text: "小明", x: 188, y: 116 }, { text: "小红", x: 294, y: 116 }],
    words: ["安静", "津津有味", "整整齐齐", "收获"],
    starter: "周末，同学们来到图书馆，……",
    choices: { who: ["小明和小红", "医生"], place: ["图书馆里", "操场上"], event: ["安静地看书", "踢足球"] },
    sentence: "小明和小红在图书馆里安静地看书。",
    modelLines: [
      { text: "周末，小明和小红来到图书馆看书。", pinyin: "zhōu mò, xiǎo míng hé xiǎo hóng lái dào tú shū guǎn kàn shū." },
      { text: "图书馆里十分安静，书架上的图书摆得整整齐齐。", pinyin: "tú shū guǎn lǐ shí fēn ān jìng, shū jià shàng de tú shū bǎi de zhěng zhěng qí qí." },
      { text: "小明选了一本故事书，坐在桌边津津有味地读起来。", pinyin: "xiǎo míng xuǎn le yì běn gù shi shū, zuò zài zhuō biān jīn jīn yǒu wèi de dú qǐ lái." },
      { text: "大家都很遵守规则，度过了一个有收获的下午。", pinyin: "dà jiā dōu hěn zūn shǒu guī zé, dù guò le yí gè yǒu shōu huò de xià wǔ." }
    ],
    story: { cause: "周末，同学们想利用休息时间读一些课外书。", process: "大家来到安静的图书馆，选好书后坐在桌边认真阅读。", result: "同学们遵守规则，度过了一个有收获的下午。" }
  }
];

const pictureTimeOptions = [
  { text: "星期天上午", py: "xīng qī tiān shàng wǔ", word: "阳光正好" },
  { text: "星期六下午", py: "xīng qī liù xià wǔ", word: "轻松愉快" },
  { text: "周末早晨", py: "zhōu mò zǎo chén", word: "空气清新" },
  { text: "放学后", py: "fàng xué hòu", word: "夕阳西下" },
  { text: "午饭后", py: "wǔ fàn hòu", word: "饭后闲暇" },
  { text: "傍晚", py: "bàng wǎn", word: "晚霞满天" },
  { text: "体育课上", py: "tǐ yù kè shàng", word: "精神饱满" },
  { text: "自习课上", py: "zì xí kè shàng", word: "安静专注" }
];

const pictureWeatherOptions = [
  { text: "晴朗", py: "qíng lǎng", word: "阳光明媚" },
  { text: "有微风", py: "yǒu wēi fēng", word: "微风习习" },
  { text: "多云", py: "duō yún", word: "云淡风轻" },
  { text: "小雨", py: "xiǎo yǔ", word: "细雨绵绵" }
];

const pictureMoodOptions = [
  { text: "开心", py: "kāi xīn", word: "喜笑颜开" },
  { text: "自豪", py: "zì háo", word: "自豪满满" },
  { text: "温暖", py: "wēn nuǎn", word: "暖意融融" },
  { text: "满足", py: "mǎn zú", word: "心满意足" }
];

const pictureVariationSpecs = {
  "spring-planting": {
    people: [
      { text: "小明和小红", py: "xiǎo míng hé xiǎo hóng", names: ["小明", "小红"] },
      { text: "小刚和小丽", py: "xiǎo gāng hé xiǎo lì", names: ["小刚", "小丽"] },
      { text: "我和妹妹", py: "wǒ hé mèi mei", names: ["我", "妹妹"] },
      { text: "小宇和小花", py: "xiǎo yǔ hé xiǎo huā", names: ["小宇", "小花"] }
    ],
    places: [
      { text: "公园里", py: "gōng yuán lǐ", short: "公园里" },
      { text: "校园花坛边", py: "xiào yuán huā tán biān", short: "花坛边" },
      { text: "河边草地上", py: "hé biān cǎo dì shàng", short: "河边" },
      { text: "社区花园里", py: "shè qū huā yuán lǐ", short: "花园里" },
      { text: "学校植物角", py: "xué xiào zhí wù jiǎo", short: "植物角" },
      { text: "郊外小山坡", py: "jiāo wài xiǎo shān pō", short: "小山坡" },
      { text: "院子里", py: "yuàn zi lǐ", short: "院子里" },
      { text: "田野边", py: "tián yě biān", short: "田野边" }
    ],
    events: [
      { text: "一起种树", py: "yì qǐ zhòng shù", short: "种树", word: "兴致勃勃", process: "先挖坑，再扶正树苗、培土浇水", processPy: "xiān wā kēng, zài fú zhèng shù miáo, péi tǔ jiāo shuǐ" },
      { text: "一起给花浇水", py: "yì qǐ gěi huā jiāo shuǐ", short: "浇花", word: "细心认真", process: "提来清水，轻轻浇在花根旁", processPy: "tí lái qīng shuǐ, qīng qīng jiāo zài huā gēn páng" },
      { text: "一起播种", py: "yì qǐ bō zhǒng", short: "播种", word: "满怀期待", process: "先松土，再撒下种子并盖好薄土", processPy: "xiān sōng tǔ, zài sǎ xià zhǒng zi bìng gài hǎo báo tǔ" }
    ]
  },
  "classroom-cleaning": {
    people: [
      { text: "小明和小红", py: "xiǎo míng hé xiǎo hóng", names: ["小明", "小红"] },
      { text: "小刚和小花", py: "xiǎo gāng hé xiǎo huā", names: ["小刚", "小花"] },
      { text: "小宇和小丽", py: "xiǎo yǔ hé xiǎo lì", names: ["小宇", "小丽"] },
      { text: "我和同桌", py: "wǒ hé tóng zhuō", names: ["我", "同桌"] }
    ],
    places: [
      { text: "教室里", py: "jiào shì lǐ", short: "教室里" },
      { text: "图书角", py: "tú shū jiǎo", short: "图书角" },
      { text: "走廊上", py: "zǒu láng shàng", short: "走廊" },
      { text: "活动室里", py: "huó dòng shì lǐ", short: "活动室" },
      { text: "美术教室里", py: "měi shù jiào shì lǐ", short: "美术室" },
      { text: "科学实验室里", py: "kē xué shí yàn shì lǐ", short: "实验室" },
      { text: "午休室里", py: "wǔ xiū shì lǐ", short: "午休室" },
      { text: "楼梯转角处", py: "lóu tī zhuǎn jiǎo chù", short: "楼梯口" }
    ],
    events: [
      { text: "打扫卫生", py: "dǎ sǎo wèi shēng", short: "打扫", word: "分工合作", process: "有的擦桌子，有的扫地，还有的整理物品", processPy: "yǒu de cā zhuō zi, yǒu de sǎo dì, hái yǒu de zhěng lǐ wù pǐn" },
      { text: "整理图书", py: "zhěng lǐ tú shū", short: "整理图书", word: "整整齐齐", process: "把书本按大小摆放整齐，再擦净书架", processPy: "bǎ shū běn àn dà xiǎo bǎi fàng zhěng qí, zài cā jìng shū jià" },
      { text: "擦洗桌椅", py: "cā xǐ zhuō yǐ", short: "擦洗", word: "认真细致", process: "先擦桌面，再把椅子摆成一条直线", processPy: "xiān cā zhuō miàn, zài bǎ yǐ zi bǎi chéng yì tiáo zhí xiàn" }
    ]
  },
  "park-kite": {
    people: [
      { text: "我和妹妹", py: "wǒ hé mèi mei", names: ["我", "妹妹"] },
      { text: "小明和小红", py: "xiǎo míng hé xiǎo hóng", names: ["小明", "小红"] },
      { text: "小刚和小丽", py: "xiǎo gāng hé xiǎo lì", names: ["小刚", "小丽"] },
      { text: "小宇和小花", py: "xiǎo yǔ hé xiǎo huā", names: ["小宇", "小花"] }
    ],
    places: [
      { text: "公园草地上", py: "gōng yuán cǎo dì shàng", short: "草地" },
      { text: "河堤边", py: "hé dī biān", short: "河堤" },
      { text: "广场上", py: "guǎng chǎng shàng", short: "广场" },
      { text: "山坡草地上", py: "shān pō cǎo dì shàng", short: "山坡" },
      { text: "湖边小路上", py: "hú biān xiǎo lù shàng", short: "湖边" },
      { text: "郊外草坪上", py: "jiāo wài cǎo píng shàng", short: "草坪" },
      { text: "小树林边", py: "xiǎo shù lín biān", short: "树林边" },
      { text: "校园操场上", py: "xiào yuán cāo chǎng shàng", short: "操场" }
    ],
    events: [
      { text: "一起放风筝", py: "yì qǐ fàng fēng zheng", short: "放风筝", word: "欢呼雀跃", process: "一个人举着风筝，一个人拉着线迎风奔跑", processPy: "yí gè rén jǔ zhe fēng zheng, yí gè rén lā zhe xiàn yíng fēng bēn pǎo" },
      { text: "一起做游戏", py: "yì qǐ zuò yóu xì", short: "做游戏", word: "你追我赶", process: "在草地上你追我赶，笑声传得很远", processPy: "zài cǎo dì shàng nǐ zhuī wǒ gǎn, xiào shēng chuán de hěn yuǎn" },
      { text: "一起找春天", py: "yì qǐ zhǎo chūn tiān", short: "找春天", word: "兴致盎然", process: "看看新芽，闻闻花香，把发现记在心里", processPy: "kàn kan xīn yá, wén wen huā xiāng, bǎ fā xiàn jì zài xīn lǐ" }
    ]
  },
  "helping-home": {
    people: [
      { text: "小红和妈妈", py: "xiǎo hóng hé mā ma", names: ["小红", "妈妈"] },
      { text: "小明和爸爸", py: "xiǎo míng hé bà ba", names: ["小明", "爸爸"] },
      { text: "我和奶奶", py: "wǒ hé nǎi nai", names: ["我", "奶奶"] },
      { text: "小刚和姐姐", py: "xiǎo gāng hé jiě jie", names: ["小刚", "姐姐"] }
    ],
    places: [
      { text: "家里", py: "jiā lǐ", short: "家里" },
      { text: "厨房里", py: "chú fáng lǐ", short: "厨房" },
      { text: "客厅里", py: "kè tīng lǐ", short: "客厅" },
      { text: "阳台上", py: "yáng tái shàng", short: "阳台" },
      { text: "书房里", py: "shū fáng lǐ", short: "书房" },
      { text: "餐厅里", py: "cān tīng lǐ", short: "餐厅" },
      { text: "卫生间里", py: "wèi shēng jiān lǐ", short: "卫生间" },
      { text: "家门口", py: "jiā mén kǒu", short: "家门口" }
    ],
    events: [
      { text: "一起洗碗", py: "yì qǐ xǐ wǎn", short: "洗碗", word: "亮晶晶", process: "先把碗认真擦洗，再用清水冲干净", processPy: "xiān bǎ wǎn rèn zhēn cā xǐ, zài yòng qīng shuǐ chōng gān jìng" },
      { text: "一起整理房间", py: "yì qǐ zhěng lǐ fáng jiān", short: "整理房间", word: "井井有条", process: "把玩具收进箱子，把衣服叠放整齐", processPy: "bǎ wán jù shōu jìn xiāng zi, bǎ yī fu dié fàng zhěng qí" },
      { text: "一起择菜", py: "yì qǐ zhái cài", short: "择菜", word: "干干净净", process: "把黄叶摘掉，再用清水洗得干干净净", processPy: "bǎ huáng yè zhāi diào, zài yòng qīng shuǐ xǐ de gān gān jìng jìng" }
    ]
  },
  "rainy-umbrella": {
    people: [
      { text: "小刚和小花", py: "xiǎo gāng hé xiǎo huā", names: ["小刚", "小花"] },
      { text: "小明和小红", py: "xiǎo míng hé xiǎo hóng", names: ["小明", "小红"] },
      { text: "我和同学", py: "wǒ hé tóng xué", names: ["我", "同学"] },
      { text: "小宇和小丽", py: "xiǎo yǔ hé xiǎo lì", names: ["小宇", "小丽"] }
    ],
    places: [
      { text: "学校门口", py: "xué xiào mén kǒu", short: "校门口" },
      { text: "公交站旁", py: "gōng jiāo zhàn páng", short: "公交站" },
      { text: "回家路上", py: "huí jiā lù shàng", short: "回家路" },
      { text: "图书馆门前", py: "tú shū guǎn mén qián", short: "图书馆" },
      { text: "小区门口", py: "xiǎo qū mén kǒu", short: "小区门口" },
      { text: "超市门前", py: "chāo shì mén qián", short: "超市门口" },
      { text: "少年宫门口", py: "shào nián gōng mén kǒu", short: "少年宫" },
      { text: "过街天桥下", py: "guò jiē tiān qiáo xià", short: "天桥下" }
    ],
    events: [
      { text: "共撑一把伞", py: "gòng chēng yì bǎ sǎn", short: "共撑伞", word: "互相帮助", process: "把伞举得高高的，一起慢慢向前走", processPy: "bǎ sǎn jǔ de gāo gāo de, yì qǐ màn màn xiàng qián zǒu" },
      { text: "一起避雨", py: "yì qǐ bì yǔ", short: "避雨", word: "互相照顾", process: "躲在屋檐下等雨小一些，再互相提醒路滑", processPy: "duǒ zài wū yán xià děng yǔ xiǎo yì xiē, zài hù xiāng tí xǐng lù huá" },
      { text: "互相送回家", py: "hù xiāng sòng huí jiā", short: "送回家", word: "暖暖的", process: "先陪对方走到楼下，再挥手说再见", processPy: "xiān péi duì fāng zǒu dào lóu xià, zài huī shǒu shuō zài jiàn" }
    ]
  },
  "library-reading": {
    people: [
      { text: "小明和小红", py: "xiǎo míng hé xiǎo hóng", names: ["小明", "小红"] },
      { text: "小宇和小花", py: "xiǎo yǔ hé xiǎo huā", names: ["小宇", "小花"] },
      { text: "我和同桌", py: "wǒ hé tóng zhuō", names: ["我", "同桌"] },
      { text: "小刚和小丽", py: "xiǎo gāng hé xiǎo lì", names: ["小刚", "小丽"] }
    ],
    places: [
      { text: "图书馆里", py: "tú shū guǎn lǐ", short: "图书馆" },
      { text: "阅览室里", py: "yuè lǎn shì lǐ", short: "阅览室" },
      { text: "教室里", py: "jiào shì lǐ", short: "教室" },
      { text: "社区书屋里", py: "shè qū shū wū lǐ", short: "书屋" },
      { text: "书店里", py: "shū diàn lǐ", short: "书店" },
      { text: "绘本馆里", py: "huì běn guǎn lǐ", short: "绘本馆" },
      { text: "自习室里", py: "zì xí shì lǐ", short: "自习室" },
      { text: "校园阅读角", py: "xiào yuán yuè dú jiǎo", short: "阅读角" }
    ],
    events: [
      { text: "安静地看书", py: "ān jìng de kàn shū", short: "看书", word: "津津有味", process: "各自挑选喜欢的书，坐在桌边认真阅读", processPy: "gè zì tiāo xuǎn xǐ huan de shū, zuò zài zhuō biān rèn zhēn yuè dú" },
      { text: "整理书架", py: "zhěng lǐ shū jià", short: "整理书架", word: "整整齐齐", process: "把书本按类别放回书架，再把借阅卡摆整齐", processPy: "bǎ shū běn àn lèi bié fàng huí shū jià, zài bǎ jiè yuè kǎ bǎi zhěng qí" },
      { text: "分享故事", py: "fēn xiǎng gù shi", short: "分享故事", word: "收获满满", process: "读完后轻声交流，把有趣的情节讲给同伴听", processPy: "dú wán hòu qīng shēng jiāo liú, bǎ yǒu qù de qíng jié jiǎng gěi tóng bàn tīng" }
    ]
  }
};

function buildPictureWritingVariations() {
  const byTemplate = Object.fromEntries(basePictureWritingScenes.map((scene) => [scene.id, scene]));
  const generated = [];
  for (const [templateId, spec] of Object.entries(pictureVariationSpecs)) {
    const base = byTemplate[templateId];
    const coreScenes = spec.places.flatMap((place, placeIndex) => spec.events.map((event, eventIndex) => ({ place, placeIndex, event, eventIndex })))
      .filter(({ place, event }) => !(place.text === base.place && (event.text === base.event || base.event.includes(event.text) || event.text.includes(base.event))));
    for (const [index, { place, placeIndex, event, eventIndex }] of coreScenes.entries()) {
      const variantNumber = index + 1;
      const people = spec.people[index % spec.people.length];
      const time = pictureTimeOptions[(index * 5 + 1) % pictureTimeOptions.length];
      const weather = pictureWeatherOptions[(index * 3) % pictureWeatherOptions.length];
      const mood = pictureMoodOptions[index % pictureMoodOptions.length];
      const alternativePeople = spec.people[(index + 1) % spec.people.length];
      const alternativePlace = spec.places[(placeIndex + 1) % spec.places.length];
      const alternativeEvent = spec.events[(eventIndex + 1) % spec.events.length];
      const title = `${time.text}，${people.text}在${place.short}${event.short}`;
      generated.push({
        id: `${templateId}-v${String(variantNumber).padStart(2, "0")}`,
        templateId,
        paletteIndex: variantNumber,
        title,
        time: time.text,
        place: place.text,
        people: people.text,
        event: event.text,
        mood: mood.text,
        weather: weather.text,
        personTags: people.names.map((name, tagIndex) => ({ text: name, x: tagIndex === 0 ? 155 : 332, y: 108 })),
        words: [...new Set([time.word, weather.word, event.word, mood.word, ...base.words])].slice(0, 4),
        starter: `${time.text}，${people.text}来到${place.text}，……`,
        choices: { who: [people.text, alternativePeople.text], place: [place.text, alternativePlace.text], event: [event.text, alternativeEvent.text] },
        sentence: `${people.text}在${place.text}${event.text}。`,
        modelLines: [
          { text: `${time.text}，${weather.text}。`, pinyin: `${time.py}, ${weather.py}.` },
          { text: `${people.text}来到${place.text}。`, pinyin: `${people.py} lái dào ${place.py}.` },
          { text: `${people.text}${event.text}，${event.process}。`, pinyin: `${people.py} ${event.py}, ${event.processPy}.` },
          { text: `虽然有些累，但是大家都${mood.text}。`, pinyin: `suī rán yǒu xiē lèi, dàn shì dà jiā dōu ${mood.py}.` }
        ],
        story: {
          cause: `${time.text}，${people.text}在${place.text}${event.text}。`,
          process: `${people.text}${event.process}，大家互相配合。`,
          result: `活动结束后，大家都${mood.text}。`
        }
      });
    }
  }
  return generated;
}

const PICTURE_WRITING_MODES = ["model", "guided", "independent"];

function getPictureWritingSceneModes(scene) {
  const checks = {
    model: Array.isArray(scene.modelLines) && scene.modelLines.length >= 4 && scene.modelLines.every((line) => line.text && line.pinyin),
    guided: ["who", "place", "event"].every((key) => scene.choices?.[key]?.length >= 2) && Boolean(scene.sentence && scene.starter),
    independent: Boolean(scene.story?.cause && scene.story?.process && scene.story?.result && scene.personTags?.length === 2)
  };
  return PICTURE_WRITING_MODES.filter((mode) => checks[mode]);
}

export const pictureWritingScenes = [
  ...basePictureWritingScenes.map((scene) => ({ ...scene, templateId: scene.id, paletteIndex: 0 })),
  ...buildPictureWritingVariations()
].map((scene) => ({ ...scene, modes: getPictureWritingSceneModes(scene) }));

export function getPictureWritingModePool(mode = "guided") {
  const normalizedMode = PICTURE_WRITING_MODES.includes(mode) ? mode : "guided";
  return pictureWritingScenes.filter((scene) => scene.modes.includes(normalizedMode));
}

export const templateList = [
  { id: "tianzige", name: "田字格练习纸", description: "规范汉字占位，适合低年级练字。" },
  { id: "composition", name: "方格作文纸", description: "20×20 方格，按纸张尺寸自动铺满并附字数提示。" },
  { id: "fourline", name: "英语四线三格", description: "标准四线三格英语书写纸。" },
  { id: "cornell", name: "康奈尔笔记", description: "线索栏、笔记栏与总结区。" },
  { id: "mistake", name: "错题整理本", description: "题目、错因、正解与复盘分区。" },
  { id: "reading", name: "读书笔记", description: "摘要、好词好句与读后感受。" },
  { id: "pinyin-tian", name: "拼音田字格", description: "拼音练习与田字格汉字书写组合。" },
  { id: "lined", name: "横线纸", description: "适合日常书写、摘抄和课堂笔记。" },
  { id: "dotted", name: "点阵纸", description: "适合手账、思维整理与自由记录。" },
  { id: "blank", name: "空白纸", description: "无格线空白页，适合绘画和自由排版。" }
];

function hashString(value) {
  let hash = 2166136261;
  for (const char of String(value)) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function makeRandom(seed) {
  let value = typeof seed === "number" ? seed >>> 0 : hashString(seed);
  return () => {
    value += 0x6d2b79f5;
    let result = value;
    result = Math.imul(result ^ (result >>> 15), result | 1);
    result ^= result + Math.imul(result ^ (result >>> 7), result | 61);
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
  };
}

function randomInt(random, min, max) {
  return Math.floor(random() * (max - min + 1)) + min;
}

function pick(random, list) {
  return list[randomInt(random, 0, list.length - 1)];
}

// 语文与英语的内容来自文本框，本身没有随机性。只有用户点过“重新生成一套”
// （config.shuffle === true）才按 seed 打乱顺序，默认打开仍保持原文顺序。
function shuffleItems(items, seed) {
  const random = makeRandom(seed ?? DEFAULT_SEED);
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = randomInt(random, 0, index);
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

function carries(a, b) {
  return (a % 10) + (b % 10) >= 10;
}

function borrows(a, b) {
  return (a % 10) < (b % 10);
}

function matchCarryMode(isCarry, mode) {
  if (mode === "with") return isCarry;
  if (mode === "without") return !isCarry;
  return true;
}

function chainAddCarries(a, b, c) {
  return carries(a, b) || carries(a + b, c);
}

function chainSubBorrows(a, b, c) {
  return borrows(a, b) || borrows(a - b, c);
}

function makeConversionProblem(before, answer, after) {
  const slot = { answer: String(answer), after };
  return {
    kind: "conversion",
    expression: `${before}（ ）${after}`,
    before,
    after,
    slots: [slot],
    answer: String(answer)
  };
}

function makeCompoundConversionProblem(before, answerParts) {
  const slots = answerParts.map((part) => ({ answer: String(part.answer), after: part.after }));
  return {
    kind: "conversion",
    expression: `${before}${slots.map((slot) => `（ ）${slot.after}`).join("")}`,
    before,
    slots,
    answer: slots.map((slot) => `${slot.answer}${slot.after}`).join("")
  };
}

function createTimeConversionProblem(random, config) {
  const basicFactories = [
    () => {
      const days = randomInt(random, 1, 5);
      return makeConversionProblem(`${days}天 =`, days * 24, "时");
    },
    () => {
      const hours = randomInt(random, 1, 8);
      return makeConversionProblem(`${hours}时 =`, hours * 60, "分");
    },
    () => {
      const minutes = randomInt(random, 1, 8);
      return makeConversionProblem(`${minutes}分 =`, minutes * 60, "秒");
    },
    () => {
      const hours = randomInt(random, 2, 8);
      return makeConversionProblem(`${hours * 60}分 =`, hours, "时");
    },
    () => {
      const minutes = randomInt(random, 2, 8);
      return makeConversionProblem(`${minutes * 60}秒 =`, minutes, "分");
    },
    () => {
      const days = randomInt(random, 1, 4);
      return makeConversionProblem(`${days * 24}时 =`, days, "天");
    }
  ];

  const advancedFactories = [
    () => {
      const hours = randomInt(random, 1, 4);
      const minutes = randomInt(random, 1, 11) * 5;
      return makeConversionProblem(`${hours}时${minutes}分 =`, hours * 60 + minutes, "分");
    },
    () => {
      const minutes = randomInt(random, 1, 5);
      const seconds = randomInt(random, 1, 11) * 5;
      return makeConversionProblem(`${minutes}分${seconds}秒 =`, minutes * 60 + seconds, "秒");
    },
    () => {
      const totalMinutes = randomInt(random, 65, 180);
      const hours = Math.floor(totalMinutes / 60);
      const minutes = totalMinutes % 60;
      return makeCompoundConversionProblem(`${totalMinutes}分 =`, [
        { answer: hours, after: "时" },
        { answer: minutes, after: "分" }
      ]);
    },
    () => {
      const totalSeconds = randomInt(random, 65, 180);
      const minutes = Math.floor(totalSeconds / 60);
      const seconds = totalSeconds % 60;
      return makeCompoundConversionProblem(`${totalSeconds}秒 =`, [
        { answer: minutes, after: "分" },
        { answer: seconds, after: "秒" }
      ]);
    }
  ];

  const useAdvanced = config.timeLevel === "advanced" && random() < 0.72;
  return pick(random, useAdvanced ? advancedFactories : basicFactories)();
}

function createClockProblem(random, config) {
  const interval = ["basic", "five", "exact"].includes(config.clockInterval) ? config.clockInterval : "five";
  let minute;
  if (interval === "basic") minute = random() < 0.5 ? 0 : 30;
  else if (interval === "five") minute = randomInt(random, 0, 11) * 5;
  else minute = randomInt(random, 0, 59);
  const hour = randomInt(random, 1, 12);
  const answer = minute === 0 ? `${hour}时` : `${hour}时${minute}分`;
  return {
    kind: "clock",
    expression: `钟面 ${hour}:${String(minute).padStart(2, "0")}`,
    clock: { hour, minute },
    answer
  };
}

function createArithmeticProblem(random, operation, config) {
  const range = Math.max(10, Number(config.range) || 20);
  const mode = config.carryMode || "mixed";

  if (operation === "add") {
    for (let attempt = 0; attempt < 120; attempt += 1) {
      const a = randomInt(random, 1, range - 1);
      const b = randomInt(random, 1, range - a);
      if (matchCarryMode(carries(a, b), mode)) return { expression: `${a} + ${b} =`, answer: a + b };
    }
    return { expression: `1 + 1 =`, answer: 2 };
  }

  if (operation === "sub") {
    for (let attempt = 0; attempt < 120; attempt += 1) {
      const a = randomInt(random, 2, range);
      const b = randomInt(random, 1, a);
      if (matchCarryMode(borrows(a, b), mode)) return { expression: `${a} − ${b} =`, answer: a - b };
    }
    return { expression: `2 − 1 =`, answer: 1 };
  }

  if (operation === "chainAdd") {
    for (let attempt = 0; attempt < 180; attempt += 1) {
      const a = randomInt(random, 1, range - 2);
      const b = randomInt(random, 1, range - a - 1);
      const c = randomInt(random, 1, range - a - b);
      if (matchCarryMode(chainAddCarries(a, b, c), mode)) {
        return { expression: `${a} + ${b} + ${c} =`, answer: a + b + c };
      }
    }
    return mode === "with" ? { expression: "4 + 3 + 3 =", answer: 10 } : { expression: "1 + 1 + 1 =", answer: 3 };
  }

  if (operation === "chainSub") {
    for (let attempt = 0; attempt < 180; attempt += 1) {
      const a = randomInt(random, 3, range);
      const b = randomInt(random, 1, a - 2);
      const c = randomInt(random, 1, a - b);
      if (matchCarryMode(chainSubBorrows(a, b, c), mode)) {
        return { expression: `${a} − ${b} − ${c} =`, answer: a - b - c };
      }
    }
    return mode === "with" ? { expression: "10 − 2 − 1 =", answer: 7 } : { expression: "3 − 1 − 1 =", answer: 1 };
  }

  if (operation === "chainMixed") {
    for (let attempt = 0; attempt < 180; attempt += 1) {
      if (random() < 0.5) {
        const a = randomInt(random, 1, range - 2);
        const b = randomInt(random, 1, range - a - 1);
        const c = randomInt(random, 1, a + b);
        if (matchCarryMode(carries(a, b), mode)) {
          return { expression: `${a} + ${b} − ${c} =`, answer: a + b - c };
        }
      } else {
        const a = randomInt(random, 3, range);
        const b = randomInt(random, 1, a - 2);
        const c = randomInt(random, 1, range - a + b);
        if (matchCarryMode(borrows(a, b), mode)) {
          return { expression: `${a} − ${b} + ${c} =`, answer: a - b + c };
        }
      }
    }
    return mode === "with" ? { expression: "8 + 3 − 1 =", answer: 10 } : { expression: "3 − 1 + 1 =", answer: 3 };
  }

  if (operation === "timeConvert") return createTimeConversionProblem(random, config);
  if (operation === "clockRead") return createClockProblem(random, config);

  if (operation === "mul") {
    const factorMax = Math.min(9, Math.max(2, Number(config.factorMax) || 9));
    const a = randomInt(random, 2, factorMax);
    const b = randomInt(random, 2, factorMax);
    return { expression: `${a} × ${b} =`, answer: a * b };
  }

  const factorMax = Math.min(9, Math.max(2, Number(config.factorMax) || 9));
  const divisor = randomInt(random, 2, factorMax);
  const quotient = randomInt(random, 2, factorMax);
  return { expression: `${divisor * quotient} ÷ ${divisor} =`, answer: quotient };
}

function makeWordProblem(type, prompt, answer, explanation) {
  const label = mathOptions.wordProblemTypes.find((item) => item.value === type)?.label || "应用题";
  return { kind: "word", wordType: type, typeLabel: label, expression: prompt, prompt, answer: String(answer), explanation };
}

function makeWordSteps(...steps) {
  return steps.map((text, index) => `${["①", "②", "③", "④", "⑤"][index]}${text}`).join("；") + "。";
}

function createWordProblem(random, config) {
  const requestedType = mathOptions.wordProblemTypes.some((item) => item.value === config.wordProblemType) ? config.wordProblemType : "queue";
  if (requestedType === "mixed") {
    const pool = mathOptions.wordProblemTypes.filter((item) => item.value !== "mixed");
    return createWordProblem(random, { ...config, wordProblemType: pick(random, pool).value });
  }
  const type = requestedType;
  const variant = randomInt(random, 0, 2);
  const context = randomInt(random, 0, 1);

  if (type === "queue") {
    if (variant === 0) {
      const before = randomInt(random, 1, 12);
      const after = randomInt(random, 1, 12);
      const prompt = context === 0 ? `同学们排成一队，小明前面有${before}人，后面有${after}人。这一队一共有多少人？` : `做操时，小红站的这一列前面有${before}人，后面有${after}人。这一列一共有多少人？`;
      return makeWordProblem(type, prompt, `${before + after + 1}人`, makeWordSteps(`先数前面${before}人，再数后面${after}人`, "小明自己也要算进队伍里", `所以一共有${before}＋${after}＋1＝${before + after + 1}人`));
    }
    if (variant === 1) {
      const front = randomInt(random, 2, 12);
      const back = randomInt(random, 2, 12);
      const prompt = context === 0 ? `排队时，小红从前面数是第${front}个，从后面数是第${back}个。这一队一共有多少人？` : `买票的队伍里，小刚从前面数是第${front}个，从后面数是第${back}个。队伍一共有多少人？`;
      return makeWordProblem(type, prompt, `${front + back - 1}人`, makeWordSteps(`从前面数到第${front}个，从后面数到第${back}个时，这个人都被数了1次`, "同一个人不能算两次，所以要减去1", `${front}＋${back}－1＝${front + back - 1}人`));
    }
    const total = randomInt(random, 8, 20);
    const position = randomInt(random, 1, total);
    const prompt = context === 0 ? `一排有${total}名同学，小刚从左边数是第${position}个。他的右边有多少人？` : `候场时有${total}名同学坐成一排，小丽从右边数是第${position}个。她的左边有多少人？`;
    return makeWordProblem(type, prompt, `${total - position}人`, makeWordSteps(`这一排共有${total}人`, "从总数里去掉数到的人和这个人自己", `${total}－${position}＝${total - position}人`));
  }

  if (type === "planting") {
    const spacing = randomInt(random, 2, 5);
    const intervals = randomInt(random, 3, 7);
    const length = spacing * intervals;
    if (variant === 0) {
      const unit = context === 0 ? "棵" : "盆";
      return makeWordProblem(type, context === 0 ? `在一条长${length}米的小路一边栽树，每隔${spacing}米栽一棵，两端都栽。一共要栽多少棵？` : `走廊长${length}米，每隔${spacing}米摆一盆绿植，两头都摆。一共摆多少盆？`, `${intervals + 1}${unit}`, makeWordSteps(`每${spacing}米是一段，${length}米里有${intervals}个间隔`, `两端都有时，数量比间隔数多1`, `${intervals}＋1＝${intervals + 1}${unit}`));
    }
    if (variant === 1) {
      const unit = context === 0 ? "棵" : "台";
      return makeWordProblem(type, context === 0 ? `小路长${length}米，每隔${spacing}米栽一棵树，只有一端栽。一共要栽多少棵？` : `电脑室一边长${length}米，每隔${spacing}米放一台电脑，只有一头放。一共放多少台？`, `${intervals}${unit}`, makeWordSteps(`每${spacing}米是一个间隔，共有${intervals}个间隔`, "只有一端有时，每个间隔正好对应1个", `所以有${intervals}${unit}`));
    }
    {
      const unit = context === 0 ? "盆" : "面";
      return makeWordProblem(type, context === 0 ? `一个圆形花坛一周长${length}米，每隔${spacing}米放一盆花。一共要放多少盆？` : `圆形跑道一周长${length}米，每隔${spacing}米插一面彩旗。一共要插多少面？`, `${intervals}${unit}`, makeWordSteps(`围着圆圈放，一共有${intervals}个间隔`, `首尾相接，每个间隔正好对应1${unit}`, `所以一共有${intervals}${unit}`));
    }
  }

  if (type === "age") {
    if (variant === 0) {
      const child = randomInt(random, 3, 10);
      const parent = randomInt(random, 25, 40);
      return makeWordProblem(type, context === 0 ? `今年小明${child}岁，爸爸${parent}岁。爸爸比小明大多少岁？` : `今年妹妹${child}岁，爷爷${parent}岁。爷爷比妹妹大多少岁？`, `${parent - child}岁`, makeWordSteps(`求年龄差，就是用年龄大的减去年龄小的`, `${parent}－${child}＝${parent - child}岁`));
    }
    if (variant === 1) {
      const child = randomInt(random, 3, 10);
      const diff = randomInt(random, 22, 32);
      return makeWordProblem(type, context === 0 ? `今年小红${child}岁，妈妈比她大${diff}岁。妈妈今年多少岁？` : `今年弟弟${child}岁，姐姐比他大${diff}岁。姐姐今年多少岁？`, `${child + diff}岁`, makeWordSteps(`妈妈或姐姐的年龄更大`, `用较小的年龄加上相差的${diff}岁`, `${child}＋${diff}＝${child + diff}岁`));
    }
    const older = randomInt(random, 7, 13);
    const younger = randomInt(random, 2, older - 2);
    return makeWordProblem(type, context === 0 ? `今年哥哥${older}岁，弟弟${younger}岁。3年后哥哥比弟弟大多少岁？` : `今年姐姐${older}岁，妹妹${younger}岁。5年后姐姐比妹妹大多少岁？`, `${older - younger}岁`, makeWordSteps("过一年，两个人都会长大1岁", "所以两人的年龄差一直不变", `${older}－${younger}＝${older - younger}岁`));
  }

  if (type === "interval") {
    const spacing = randomInt(random, 2, 5);
    if (variant === 0) {
      const pieces = randomInt(random, 3, 8);
      return makeWordProblem(type, context === 0 ? `一根木条长${spacing * pieces}米，每${spacing}米锯成一段。一共要锯多少次？` : `一根彩带长${spacing * pieces}米，每${spacing}米剪成一段。一共要剪多少次？`, `${pieces - 1}次`, makeWordSteps(`每${spacing}米一段，一共能分成${pieces}段`, "最后一段不用再锯，次数比段数少1", `${pieces}－1＝${pieces - 1}次`));
    }
    if (variant === 1) {
      const posts = randomInt(random, 4, 10);
      return makeWordProblem(type, context === 0 ? `从第1盆花到第${posts}盆花，每两盆之间相隔${spacing}米。第1盆到第${posts}盆相距多少米？` : `从第1棵树到第${posts}棵树，每两棵树之间相隔${spacing}米。第1棵到第${posts}棵相距多少米？`, `${(posts - 1) * spacing}米`, makeWordSteps(`${posts}盆之间比盆数少1个间隔，共有${posts - 1}个间隔`, `每个间隔长${spacing}米`, `${posts - 1}×${spacing}＝${(posts - 1) * spacing}米`));
    }
    const strikes = randomInt(random, 4, 8);
    const seconds = randomInt(random, 1, 3);
    return makeWordProblem(type, context === 0 ? `钟敲${strikes}下，每两下之间相隔${seconds}秒。从第一下到最后一下一共经过多少秒？` : `路灯从第1盏亮到第${strikes}盏，每两盏间隔${seconds}秒。一共经过多少秒？`, `${(strikes - 1) * seconds}秒`, makeWordSteps(`${strikes}次之间一共有${strikes - 1}个间隔`, `每个间隔用${seconds}秒`, `${strikes - 1}×${seconds}＝${(strikes - 1) * seconds}秒`));
  }

  if (type === "multiple") {
    const base = randomInt(random, 2, 9);
    const times = randomInt(random, 2, 4);
    if (variant === 0) {
      const unit = context === 0 ? "支" : "个";
      return makeWordProblem(type, context === 0 ? `一盒彩笔有${base}支，${times}盒彩笔的数量是一盒的${times}倍。${times}盒一共有多少支？` : `每盘放${base}个苹果，${times}盘的总数是每盘的${times}倍。一共有多少个苹果？`, `${base * times}${unit}`, makeWordSteps(`${times}倍就是有${times}个${base}`, "求几个相同加数的和，用乘法更简便", `${base}×${times}＝${base * times}${unit}`));
    }
    if (variant === 1) {
      const unit = context === 0 ? "颗" : "本";
      return makeWordProblem(type, context === 0 ? `小红有${base}颗糖，小明的糖是小红的${times}倍。小明比小红多多少颗？` : `书架一层有${base}本书，二层是一层的${times}倍。二层比一层多多少本？`, `${base * (times - 1)}${unit}`, makeWordSteps(`先把一份数${base}看成1份`, `${times}倍就是${times}份，比1份多${times - 1}份`, `${base}×${times - 1}＝${base * (times - 1)}${unit}`));
    }
    const baskets = times;
    {
      const unit = context === 0 ? "个" : "本";
      return makeWordProblem(type, context === 0 ? `${base * baskets}个苹果平均放进${baskets}个盘子，每盘放几个？` : `${base * baskets}本书平均分给${baskets}个小组，每组几本？`, `${base}${unit}`, makeWordSteps(`总数是${base * baskets}`, `平均分成${baskets}份`, `每份是${base * baskets}÷${baskets}＝${base}${unit}`));
    }
  }

  if (type === "inclusion") {
    const a = randomInt(random, 5, 15);
    const b = randomInt(random, 5, 15);
    const both = randomInt(random, 1, Math.min(a, b));
    const answer = a + b - both;
    const prompts = [
      `班里有${a}人会跳绳，${b}人会踢毽子，其中${both}人两项都会。至少会一项的有多少人？`,
      `参加绘画小组的有${a}人，参加唱歌小组的有${b}人，两项都参加的有${both}人。一共有多少人？`,
      `喜欢苹果的有${a}人，喜欢香蕉的有${b}人，两种都喜欢的有${both}人。至少喜欢一种的有多少人？`,
      `会游泳的有${a}人，会骑车的有${b}人，两项都会的有${both}人。至少会一项的有多少人？`,
      `参加书法组的有${a}人，参加棋类组的有${b}人，两组都参加的有${both}人。一共有多少人？`,
      `喜欢足球的有${a}人，喜欢篮球的有${b}人，两种都喜欢的有${both}人。至少喜欢一种的有多少人？`
    ];
    return makeWordProblem(type, prompts[variant * 2 + context], `${answer}人`, makeWordSteps(`先把第一组${a}人和第二组${b}人相加`, `两项都会的${both}人被重复算了1次，要减去`, `${a}＋${b}－${both}＝${answer}人`));
  }

  if (type === "profitLoss") {
    const more = randomInt(random, 1, 8);
    const less = randomInt(random, 1, 8);
    const count = more + less;
    if (variant === 0) {
      const unit = context === 0 ? "颗" : "张";
      const target = context === 0 ? "个" : "人";
      return makeWordProblem(type, context === 0 ? `老师给小朋友分糖：每人分2颗，多${more}颗；每人分3颗，少${less}颗。有几个小朋友？` : `分贴纸时，每人2张多${more}张，每人3张少${less}张。一共有多少人？`, `${count}${target}`, makeWordSteps(`第二种分法每人多1${unit}，才会从多${more}${unit}变成少${less}${unit}`, `两次相差的总数是${more}＋${less}＝${count}${unit}`, `每人相差1${unit}，所以一共有${count}${target}`));
    }
    if (variant === 1) {
      const unit = context === 0 ? "支" : "块";
      return makeWordProblem(type, context === 0 ? `分铅笔时，每人分1支，多${more}支；每人分2支，少${less}支。一共有多少人？` : `分橡皮时，每人1块多${more}块，每人2块少${less}块。一共有多少人？`, `${count}人`, makeWordSteps(`第二次每人多分1${unit}`, `多出的${more}${unit}和缺少的${less}${unit}合起来是${count}${unit}`, `每人多1${unit}，所以有${count}人`));
    }
    return makeWordProblem(type, context === 0 ? `分练习本时，每人分3本，多${more}本；每人分4本，少${less}本。一共有多少人？` : `分故事书时，每人3本多${more}本，每人4本少${less}本。一共有多少人？`, `${count}人`, makeWordSteps(`第二次每人多分1本`, `前后相差的总数是${more}＋${less}＝${count}本`, `每人多1本，所以有${count}人`));
  }

  if (type === "sumDiff") {
    const small = randomInt(random, 2, 12);
    const diff = randomInt(random, 1, 8);
    const big = small + diff;
    const sum = big + small;
    if (variant === 0) {
      const unit = context === 0 ? "个" : "本";
      return makeWordProblem(type, context === 0 ? `两筐苹果一共有${sum}个，大筐比小筐多${diff}个。大筐有多少个？` : `两个书架共有${sum}本书，上层比下层多${diff}本。上层有多少本？`, `${big}${unit}`, makeWordSteps(`先从总数中去掉多出的${diff}${unit}：${sum}－${diff}＝${sum - diff}${unit}`, `剩下的可以平均分成2份，每份${small}${unit}`, `较多的那份再加上${diff}${unit}，是${small}＋${diff}＝${big}${unit}`));
    }
    if (variant === 1) {
      const unit = context === 0 ? "元" : "张";
      return makeWordProblem(type, context === 0 ? `哥哥和弟弟一共有${sum}元，哥哥比弟弟多${diff}元。弟弟有多少元？` : `姐姐和妹妹一共有${sum}张卡片，姐姐比妹妹多${diff}张。妹妹有多少张？`, `${small}${unit}`, makeWordSteps(`去掉多出的${diff}${unit}，剩下的就一样多`, `${sum}－${diff}＝${sum - diff}${unit}，再平均分成2份`, `较少的一份是${sum - diff}÷2＝${small}${unit}`));
    }
    {
      const unit = context === 0 ? "朵" : "根";
      return makeWordProblem(type, context === 0 ? `小明和小红一共有${sum}朵花，小明比小红少${diff}朵。小明有多少朵？` : `一班和二班共有${sum}根跳绳，一班比二班少${diff}根。一班有多少根？`, `${small}${unit}`, makeWordSteps(`先给较少的一份补上${diff}${unit}，两份就一样多`, `这时总数是${sum}＋${diff}＝${sum + diff}${unit}`, `同样多时每份${big}${unit}，原来较少的一份是${big}－${diff}＝${small}${unit}`));
    }
  }

  if (type === "payment") {
    if (variant === 0) {
      const given = randomInt(random, 1, 30);
      return makeWordProblem(type, context === 0 ? `小明给小红${given}元后，两人的钱同样多。原来小明比小红多多少元？` : `哥哥给弟弟${given}元后，两人的零花钱同样多。原来哥哥比弟弟多多少元？`, `${given * 2}元`, makeWordSteps(`给钱的人少了${given}元，收钱的人多了${given}元`, `这一少一多，两人的差就缩小了2个${given}元`, `原来相差${given}×2＝${given * 2}元`));
    }
    if (variant === 1) {
      const price = randomInt(random, 3, 18);
      const paid = randomInt(random, price + 1, 25);
      return makeWordProblem(type, context === 0 ? `买一本书要${price}元，小明付了${paid}元。应找回多少元？` : `买一个文具盒要${price}元，小红付了${paid}元。应找回多少元？`, `${paid - price}元`, makeWordSteps(`付出的钱是${paid}元，商品只要${price}元`, "多付的钱就是要找回的钱", `${paid}－${price}＝${paid - price}元`));
    }
    const pen = randomInt(random, 2, 9);
    const eraser = randomInt(random, 1, 9);
    return makeWordProblem(type, context === 0 ? `一支笔${pen}元，一块橡皮${eraser}元。付了20元，应找回多少元？` : `一本练习本${pen}元，一把尺子${eraser}元。付了20元，应找回多少元？`, `${20 - pen - eraser}元`, makeWordSteps(`先算两样东西一共多少元：${pen}＋${eraser}＝${pen + eraser}元`, `付出的钱比总价多多少，就找回多少`, `20－${pen + eraser}＝${20 - pen - eraser}元`));
  }

  if (type === "grocery") {
    if (variant === 0) {
      const price = randomInt(random, 2, 9);
      const weight = randomInt(random, 2, 6);
      return makeWordProblem(type, context === 0 ? `白菜每千克${price}元，妈妈买了${weight}千克。一共要付多少元？` : `苹果每千克${price}元，爸爸买了${weight}千克。一共要付多少元？`, `${price * weight}元`, makeWordSteps(`每千克${price}元，买1千克就付${price}元`, `买${weight}千克就是求${weight}个${price}元`, `${price}×${weight}＝${price * weight}元`));
    }
    if (variant === 1) {
      const potato = randomInt(random, 3, 15);
      const tomato = randomInt(random, 3, 15);
      return makeWordProblem(type, context === 0 ? `妈妈买了${potato}千克土豆和${tomato}千克西红柿。一共买了多少千克？` : `食堂买了${potato}千克黄瓜和${tomato}千克茄子。一共买了多少千克？`, `${potato + tomato}千克`, makeWordSteps(`第一种买了${potato}千克，第二种买了${tomato}千克`, "求一共多少，要把两部分合起来", `${potato}＋${tomato}＝${potato + tomato}千克`));
    }
    const money = randomInt(random, 12, 30);
    const cost = randomInt(random, 2, money - 1);
    return makeWordProblem(type, context === 0 ? `妈妈带了${money}元，买菜用了${cost}元。还剩多少元？` : `奶奶带了${money}元，买水果用了${cost}元。还剩多少元？`, `${money - cost}元`, makeWordSteps(`原来带了${money}元，用掉了${cost}元`, "从原来的钱里去掉用掉的钱", `${money}－${cost}＝${money - cost}元`));
  }

  if (type === "stairs") {
    const perFloor = randomInt(random, 1, 3);
    if (variant === 0) {
      const start = randomInt(random, 2, 5);
      const end = randomInt(random, start + 2, 8);
      return makeWordProblem(type, context === 0 ? `小明从1楼走到${start}楼用了${(start - 1) * perFloor}分钟。照这样的速度，从1楼走到${end}楼要用多少分钟？` : `小丽从1楼走到${start}楼用了${(start - 1) * perFloor}分钟。按同样速度走到${end}楼，要用多少分钟？`, `${(end - 1) * perFloor}分钟`, makeWordSteps(`从1楼到${start}楼只走了${start - 1}层，每层用${perFloor}分钟`, `从1楼到${end}楼要走${end - 1}层`, `${end - 1}×${perFloor}＝${(end - 1) * perFloor}分钟`));
    }
    if (variant === 1) {
      const steps = randomInt(random, 2, 5);
      return makeWordProblem(type, context === 0 ? `每层楼有${steps}级台阶。从1楼走到5楼，一共要走多少级台阶？` : `每两层之间有${steps}级台阶。从1楼走到5楼，一共要走多少级？`, `${steps * 4}级`, makeWordSteps(`从1楼到5楼不是走5层，而是走5－1＝4层`, `每层有${steps}级台阶`, `${steps}×4＝${steps * 4}级`));
    }
    const end = randomInt(random, 5, 9);
    return makeWordProblem(type, context === 0 ? `小丽每走一层楼用${perFloor}分钟。她从1楼走到${end}楼要用多少分钟？` : `小明每上一层楼用${perFloor}分钟。他从1楼走到${end}楼要用多少分钟？`, `${(end - 1) * perFloor}分钟`, makeWordSteps(`从1楼到${end}楼要走${end - 1}层`, `每层用${perFloor}分钟`, `${end - 1}×${perFloor}＝${(end - 1) * perFloor}分钟`));
  }

  if (type === "rope") {
    if (variant === 0) {
      const pieces = randomInt(random, 3, 10);
      const length = randomInt(random, 2, 6);
      return makeWordProblem(type, context === 0 ? `一根绳子长${pieces * length}米，每${length}米剪成一段。一共要剪多少次？` : `一根彩带长${pieces * length}米，每${length}米剪一段。一共要剪多少次？`, `${pieces - 1}次`, makeWordSteps(`每${length}米一段，一共能分成${pieces}段`, "最后一段已经分开，不用再剪", `${pieces}－1＝${pieces - 1}次`));
    }
    if (variant === 1) {
      const cuts = randomInt(random, 2, 8);
      const length = randomInt(random, 2, 6);
      return makeWordProblem(type, context === 0 ? `一根绳子剪了${cuts}次，剪成同样长的小段，每段长${length}米。这根绳子原来长多少米？` : `一根丝带剪了${cuts}次，每段长${length}米。这根丝带原来长多少米？`, `${(cuts + 1) * length}米`, makeWordSteps(`剪1次要得到2段，所以剪${cuts}次得到${cuts + 1}段`, `每段长${length}米`, `${cuts + 1}×${length}＝${(cuts + 1) * length}米`));
    }
    const pieces = randomInt(random, 4, 12);
    return makeWordProblem(type, context === 0 ? `把一根绳子剪成${pieces}段，一共要剪多少次？` : `把一根彩带分成${pieces}段，一共要剪多少次？`, `${pieces - 1}次`, makeWordSteps(`剪成${pieces}段，最后一段不用再剪`, "剪的次数总比段数少1", `${pieces}－1＝${pieces - 1}次`));
  }

  if (type === "overlap") {
    const a = randomInt(random, 5, 15);
    const b = randomInt(random, 5, 15);
    const overlap = randomInt(random, 1, Math.min(a, b) - 1);
    if (variant === 0) return makeWordProblem(type, context === 0 ? `两根同样长的纸条各长${a}厘米，粘在一起重叠${overlap}厘米。粘好后长多少厘米？` : `两条同样长的彩带各长${a}厘米，重叠${overlap}厘米后粘在一起。粘好后长多少厘米？`, `${a * 2 - overlap}厘米`, makeWordSteps(`两根纸条不重叠时一共长${a}×2＝${a * 2}厘米`, `重叠的${overlap}厘米被算了两次`, `只能算一次，所以减去${overlap}，得${a * 2 - overlap}厘米`));
    if (variant === 1) return makeWordProblem(type, context === 0 ? `两根木条分别长${a}厘米和${b}厘米，重叠${overlap}厘米后接在一起。接好后长多少厘米？` : `两块纸板分别长${a}厘米和${b}厘米，重叠${overlap}厘米后拼在一起。拼好后长多少厘米？`, `${a + b - overlap}厘米`, makeWordSteps(`先把两根长度相加：${a}＋${b}＝${a + b}厘米`, `重叠部分被计算了两次`, `减去一次${overlap}，得${a + b - overlap}厘米`));
    const small = randomInt(random, 3, 10);
    const gap = randomInt(random, 1, Math.min(3, small - 1));
    return makeWordProblem(type, context === 0 ? `三根纸条各长${small}厘米，粘在一起时每处重叠${gap}厘米。粘好后长多少厘米？` : `三根彩带各长${small}厘米，每两处重叠${gap}厘米。连起来一共多长？`, `${small * 3 - gap * 2}厘米`, makeWordSteps(`三根纸条一共${small}×3＝${small * 3}厘米`, `三根粘在一起有2处重叠，每处重叠${gap}厘米`, `减去重复的${gap}×2＝${gap * 2}厘米，得${small * 3 - gap * 2}厘米`));
  }

  if (type === "returnTrip") {
    if (variant === 0) {
      const minutes = randomInt(random, 4, 20);
      return makeWordProblem(type, context === 0 ? `小明从家到学校要走${minutes}分钟。到学校后发现忘带书，又走回家。他一共走了多少分钟？` : `小丽从家到图书馆要走${minutes}分钟。到门口发现没带借书卡，又返回家。她一共走了多少分钟？`, `${minutes * 2}分钟`, makeWordSteps(`去学校或图书馆走了一次，用了${minutes}分钟`, `回家又走了一次，还是${minutes}分钟`, `两次合起来：${minutes}×2＝${minutes * 2}分钟`));
    }
    if (variant === 1) {
      const go = randomInt(random, 5, 20);
      const back = randomInt(random, 1, go - 1);
      return makeWordProblem(type, context === 0 ? `小红从家向东走了${go}米，又向西返回了${back}米。现在她离家多少米？` : `小刚从家向前走了${go}米，又原路返回了${back}米。现在他离家多少米？`, `${go - back}米`, makeWordSteps(`先离家走了${go}米`, `往回走${back}米，离家就少了${back}米`, `${go}－${back}＝${go - back}米`));
    }
    const distance = randomInt(random, 3, 15);
    const again = randomInt(random, 1, 15);
    return makeWordProblem(type, context === 0 ? `小猫从家走了${distance}米，发现玩具没带，返回家后又走到${again}米处。它一共走了多少米？` : `小明走了${distance}米，想起水杯没带，回家取后又走了${again}米。他一共走了多少米？`, `${distance * 2 + again}米`, makeWordSteps(`先走出去${distance}米，再返回家，往返是${distance}×2＝${distance * 2}米`, `后来又向外走了${again}米`, `一共走了${distance * 2}＋${again}＝${distance * 2 + again}米`));
  }

  if (type === "half") {
    const total = randomInt(random, 2, 15) * 2;
    if (variant === 0) {
      const unit = context === 0 ? "个" : "块";
      return makeWordProblem(type, context === 0 ? `篮子里有${total}个苹果，吃掉一半后还剩多少个？` : `盘子里有${total}块饼干，吃掉一半后还剩多少块？`, `${total / 2}${unit}`, makeWordSteps(`一半就是把${total}平均分成2份`, "吃掉其中1份，剩下另1份", `${total}÷2＝${total / 2}${unit}`));
    }
    if (variant === 1) return makeWordProblem(type, context === 0 ? `一本书有${total}页，小明看了一半。还剩多少页没有看？` : `一本画册有${total}页，小红看了一半。还剩多少页？`, `${total / 2}页`, makeWordSteps(`看了一半，说明看了和没看的一样多`, `把总页数平均分成2份`, `${total}÷2＝${total / 2}页`));
    const blocks = randomInt(random, 2, 10) * 4;
    return makeWordProblem(type, context === 0 ? `妈妈买了${blocks}个橘子，第一天吃了一半，第二天吃了剩下的一半。还剩多少个？` : `果园里有${blocks}个梨，上午送走一半，下午又送走剩下的一半。还剩多少个？`, `${blocks / 4}个`, makeWordSteps(`第一次取走一半后，还剩${blocks / 2}个`, `第二次再取走剩下的一半`, `最后剩下${blocks / 2}÷2＝${blocks / 4}个`));
  }

  if (type === "chickenRabbit") {
    const rabbits = randomInt(random, 1, 7);
    const chickens = randomInt(random, 1, 10);
    const heads = rabbits + chickens;
    const legs = rabbits * 4 + chickens * 2;
    if (variant === 0) return makeWordProblem(type, context === 0 ? `笼子里有鸡和兔共${heads}只，一共有${legs}条腿。兔有多少只？` : `农场里的鸡和兔共${heads}只，数一数共有${legs}条腿。兔有多少只？`, `${rabbits}只`, makeWordSteps(`先假设全是鸡，应该有${heads}×2＝${heads * 2}条腿`, `实际多了${legs}－${heads * 2}＝${legs - heads * 2}条腿`, `每只兔比鸡多2条腿，多出的腿每2条对应1只兔，所以兔有${rabbits}只`));
    return makeWordProblem(type, context === 0 ? `鸡和兔一共有${heads}只，从下面数共有${legs}条腿。鸡有多少只？` : `院里养着鸡和兔共${heads}只，一共有${legs}条腿。鸡有多少只？`, `${chickens}只`, makeWordSteps(`先假设全是兔，应该有${heads}×4＝${heads * 4}条腿`, `实际少了${heads * 4}－${legs}＝${heads * 4 - legs}条腿`, `每只鸡比兔少2条腿，少出的腿每2条对应1只鸡，所以鸡有${chickens}只`));
  }

  if (type === "cowGrass") {
    const candidates = [];
    for (let growth = 1; growth <= 2; growth += 1) {
      for (let firstDays = 4; firstDays <= 12; firstDays += 2) {
        for (let firstCows = growth + 2; firstCows <= 8; firstCows += 1) {
          const original = (firstCows - growth) * firstDays;
          for (let secondCows = firstCows + 1; secondCows <= 12; secondCows += 1) {
            const secondNet = secondCows - growth;
            if (original % secondNet !== 0) continue;
            const secondDays = original / secondNet;
            if (secondDays < 2 || secondDays >= firstDays) continue;
            for (let thirdCows = secondCows + 1; thirdCows <= 14; thirdCows += 1) {
              const thirdNet = thirdCows - growth;
              if (original % thirdNet !== 0) continue;
              const answerDays = original / thirdNet;
              if (answerDays >= 1 && answerDays < secondDays) candidates.push({ growth, firstDays, firstCows, original, secondDays, secondCows, thirdCows, answerDays });
            }
          }
        }
      }
    }
    const item = pick(random, candidates);
    const scenarios = ["草地", "牧场", "公园草坪"];
    return makeWordProblem(type, `${scenarios[randomInt(random, 0, 2)]}每天新长${item.growth}份草。现有草够${item.firstCows}头牛吃${item.firstDays}天，也够${item.secondCows}头牛吃${item.secondDays}天。够${item.thirdCows}头牛吃几天？`, `${item.answerDays}天`, makeWordSteps(`${item.firstCows}头牛${item.firstDays}天共吃${item.firstCows * item.firstDays}份，新长${item.growth * item.firstDays}份，原有${item.original}份`, `${item.thirdCows}头牛每天净减少${item.thirdCows}－${item.growth}＝${item.thirdCows - item.growth}份`, `${item.original}÷${item.thirdCows - item.growth}＝${item.answerDays}天`));
  }

  const digits = Array.from({ length: 9 }, (_, index) => index + 1);
  for (let index = digits.length - 1; index > 0; index -= 1) {
    const swapIndex = randomInt(random, 0, index);
    [digits[index], digits[swapIndex]] = [digits[swapIndex], digits[index]];
  }
  if (variant === 0) {
    const chosen = digits.slice(0, 3).sort((a, b) => a - b);
    return makeWordProblem(type, context === 0 ? `用数字卡片${chosen.join("、")}中的两张组成两位数，每个数字只能用一次。能组成多少个不同的两位数？` : `从数字卡片${chosen.join("、")}中选两张摆出两位数，每张只用一次。一共能摆出多少个？`, "6个", makeWordSteps("先摆十位，3张卡片都可以选，有3种", "十位选好后还剩2张，个位有2种选择", "一共有3×2＝6个不同的两位数"));
  }
  if (variant === 1) {
    const chosen = digits.slice(0, 2).sort((a, b) => a - b);
    return makeWordProblem(type, context === 0 ? `用数字卡片0、${chosen[0]}、${chosen[1]}中的两张组成两位数，每个数字只能用一次。能组成多少个不同的两位数？` : `用卡片0、${chosen[0]}、${chosen[1]}中的两张摆两位数，每张只能用一次。能摆出多少个？`, "4个", makeWordSteps("十位不能放0，只能从另外2个数字中选，有2种", "十位选好后还剩2个数字，个位有2种", "一共有2×2＝4个不同的两位数"));
  }
  const chosen = digits.slice(0, 3).sort((a, b) => a - b);
  return makeWordProblem(type, context === 0 ? `用数字卡片${chosen.join("、")}组成三位数，每个数字只能用一次。能组成多少个不同的三位数？` : `从卡片${chosen.join("、")}中选三张摆三位数，每张只用一次。一共能摆出多少个？`, "6个", makeWordSteps("百位有3种选择", "十位还剩2个数字可选，个位只剩1个", "一共有3×2×1＝6个不同的三位数"));
}

function mathTitle(config) {
  const names = {
    add: "加法",
    sub: "减法",
    chainAdd: "连加",
    chainSub: "连减",
    chainMixed: "加减混合",
    timeConvert: "时间换算",
    clockRead: "认识钟表",
    mul: "乘法",
    div: "表内除法",
    wordProblem: "应用题"
  };
  const operations = (config.operations || []).filter((item) => names[item]);
  if (config.title && config.title.trim()) return config.title.trim();
  const range = config.range || 20;
  const vertical = config.displayMode === "vertical" && operations.every((item) => item === "add" || item === "sub");
  if (operations.length === 1) {
    const operation = operations[0];
    if (operation === "timeConvert") return "时间单位换算练习";
    if (operation === "clockRead") return "认识钟表练习";
    if (operation === "wordProblem") {
      const label = mathOptions.wordProblemTypes.find((item) => item.value === config.wordProblemType)?.label || "数学应用题";
      return `一年级${label}练习`;
    }
    if (operation === "chainMixed") return `${range}以内加减混合运算练习`;
    if (operation === "mul" || operation === "div") return `${names[operation]}口算练习`;
    return `${range}以内${names[operation]}${vertical ? "竖式" : "口算"}练习`;
  }
  const onlyAdditionAndSubtraction = operations.every((item) => item === "add" || item === "sub");
  const onlyChains = operations.every((item) => item === "chainAdd" || item === "chainSub" || item === "chainMixed");
  const onlyTime = operations.every((item) => item === "timeConvert" || item === "clockRead");
  if (onlyAdditionAndSubtraction) return `${range}以内加减混合${vertical ? "竖式" : "口算"}练习`;
  if (onlyChains) {
    const topic = operations.includes("chainMixed") ? "连加连减与加减混合" : "连加连减";
    return `${range}以内${topic}练习`;
  }
  if (onlyTime) return "时间与钟表练习";
  if (operations.some((item) => item === "timeConvert" || item === "clockRead")) return "数学综合练习";
  return `${range}以内综合运算练习`;
}

export function generateMath(config = {}) {
  const validOperations = mathOptions.operations.map((item) => item.value);
  const operations = (config.operations || ["add", "sub"]).filter((item) => validOperations.includes(item));
  const safeOperations = operations.length ? operations : ["add"];
  const count = Math.min(200, Math.max(5, Number(config.count) || 30));
  const minColumns = safeOperations.includes("wordProblem") ? 1 : 2;
  const columns = Math.min(8, Math.max(minColumns, Number(config.columns) || 4));
  const rows = Math.min(25, Math.max(4, Number(config.rows) || 8));
  const random = makeRandom(config.seed ?? DEFAULT_SEED);
  const displayMode = config.displayMode === "vertical" && safeOperations.every((item) => item === "add" || item === "sub") ? "vertical" : "horizontal";
  const problems = [];
  const seen = new Set();
  let guard = 0;

  while (problems.length < count && guard < count * 150) {
    guard += 1;
    const operation = pick(random, safeOperations);
    const problem = operation === "wordProblem" ? createWordProblem(random, config) : createArithmeticProblem(random, operation, config);
    const previous = problems[problems.length - 1]?.expression;
    const allowRepeat = guard > count * 45 && previous !== problem.expression;
    if (!seen.has(problem.expression) || allowRepeat) {
      seen.add(problem.expression);
      problems.push(problem);
    }
  }

  const perPage = columns * rows;
  const pages = [];
  for (let index = 0; index < problems.length; index += perPage) {
    pages.push(problems.slice(index, index + perPage));
  }

  return {
    category: "math",
    title: mathTitle({ ...config, operations: safeOperations }),
    operations: safeOperations,
    displayMode,
    columns,
    rows,
    perPage,
    pages,
    total: problems.length
  };
}

function parseChineseContent(content = "", autoTone = false) {
  const items = [];
  for (const rawLine of String(content).split(/\r?\n/)) {
    const line = rawLine.trim().replaceAll("｜", "|");
    if (!line) continue;
    if (line.includes("|")) {
      const columns = line.split("|").map((item) => item.trim());
      let [char = "", rawPinyin = "", word = ""] = columns;
      const pinyinPattern = /^[a-züÜāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ0-9 '’-]+$/i;
      if (columns.length === 2 && pinyinPattern.test(char) && !pinyinPattern.test(rawPinyin)) {
        word = rawPinyin;
        rawPinyin = char;
        char = "";
      } else if (columns.length === 3 && pinyinPattern.test(char) && !rawPinyin) {
        rawPinyin = char;
        char = "";
      }
      if (char || rawPinyin || word) items.push({ char, pinyin: autoTone ? autoTonePinyin(rawPinyin, char) : rawPinyin, word });
      continue;
    }
    if (autoTone) {
      const hanCharacters = (line.match(/[\u3400-\u9fff]+/gu) || []).join("");
      if (hanCharacters) {
        const rawPinyin = line.replace(hanCharacters, "").replace(/[\t,，]/g, " ").trim();
        items.push({ char: hanCharacters, pinyin: autoTonePinyin(rawPinyin, hanCharacters), word: "" });
        continue;
      }
      const rawPinyin = rawLine.replaceAll("｜", "|").replace(/[\t,，]/g, " ");
      if (/^[a-züÜāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ0-9 '’-]+$/i.test(rawPinyin)) {
        for (const token of rawPinyin.split(" ")) {
          const pinyin = autoTonePinyin(token, "");
          items.push({ char: "", pinyin, word: "" });
        }
      }
      continue;
    }
    const compact = line.replace(/\s+/g, "");
    for (const char of Array.from(compact)) {
      if (/[\u3400-\u9fff]/u.test(char)) items.push({ char, pinyin: commonPinyin[char] || "", word: "" });
    }
  }
  return items;
}

export function getPinyinParenRowCount(rowsPerPage, showWord = false, fontScale = 1, booklet = false) {
  const requestedRows = Math.min(12, Math.max(1, Math.round(Number(rowsPerPage) || 8)));
  const scale = Math.min(2, Math.max(0.6, Number(fontScale) || 1));
  const height = booklet ? 146 : 239;
  const targetHeight = booklet ? 13 : 18;
  const overhead = (booklet ? 2.1 : 2.65) * scale + (showWord ? 2.85 * scale + 1 : 0) + 1.5;
  for (let rows = requestedRows; rows >= 1; rows -= 1) {
    const gap = booklet ? 1.5 : rows >= 10 ? 1.2 : 2;
    const answerHeight = (height - gap * (rows - 1)) / rows - overhead;
    if (answerHeight + 0.2 >= targetHeight) return { rows, gap, answerHeight: Math.min(targetHeight, answerHeight) };
  }
  return { rows: 1, gap: booklet ? 1.5 : 2, answerHeight: Math.max(7.5, Math.min(targetHeight, height - overhead)) };
}

export function generateChinese(config = {}) {
  const preset = chinesePresets[config.preset];
  const pinyinWriting = config.preset === "pinyin-writing" || config.preset === "pinyin-writing-custom";
  const defaultTitles = { basic: "一年级基础字帖", nature: "自然与季节字帖", numbers: "数字与方位字帖", words: "常用双字词字帖", "pinyin-writing": "看拼音写字", "pinyin-writing-custom": "看拼音写字", custom: "自定义汉字字帖" };
  const content = String(config.content ?? preset?.content ?? chinesePresets.basic.content);
  const parsedItems = parseChineseContent(content, pinyinWriting);
  const items = config.shuffle === true ? shuffleItems(parsedItems, config.seed) : parsedItems;
  const cells = Math.min(12, Math.max(5, Number(config.cellsPerRow) || 8));
  const traceCount = Math.min(cells, Math.max(0, Number(config.traceCount ?? 2)));
  const rowsPerPage = Math.min(pinyinWriting ? 12 : 9, Math.max(4, Number(config.rowsPerPage) || (pinyinWriting ? 8 : 7)));
  const gridStyle = ["tian", "mi", "square", "paren"].includes(config.gridStyle) ? config.gridStyle : "tian";
  const parenSize = Math.min(24, Math.max(10, Number(config.parenSize) || 18));
  const parenRows = pinyinWriting && gridStyle === "paren"
    ? getPinyinParenRowCount(rowsPerPage, config.showWord === true, (Number(config.fontScale) || 100) / 100, false).rows
    : rowsPerPage;
  const lines = (items.length ? items : [{ char: "天", pinyin: "tiān", word: "天空" }]);
  const perPage = pinyinWriting && gridStyle === "tian" ? 143 : pinyinWriting && gridStyle === "paren" ? parenRows * 6 : rowsPerPage;
  const pages = [];
  for (let index = 0; index < lines.length; index += perPage) {
    pages.push(lines.slice(index, index + perPage));
  }
  return {
    category: "chinese",
    kind: pinyinWriting ? "pinyinWriting" : "copybook",
    title: String(config.title || "").trim() || defaultTitles[config.preset] || "汉字书写练习",
    gridStyle,
    parenSize: pinyinWriting ? parenSize : 18,
    cellsPerRow: cells,
    traceCount,
    rowsPerPage,
    showPinyin: pinyinWriting ? true : config.showPinyin !== false,
    showWord: pinyinWriting ? config.showWord === true : config.showWord !== false,
    showAnswer: pinyinWriting ? config.showAnswer === true : config.showAnswer === true,
    pages,
    total: lines.length
  };
}

function parseEnglishContent(content = "") {
  const items = [];
  for (const rawLine of String(content).split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const [text = "", hint = ""] = line.split("|").map((item) => item.trim());
    if (text) items.push({ text, hint });
  }
  return items;
}

export function generateEnglish(config = {}) {
  const preset = englishPresets[config.preset];
  const defaultTitles = { upper: "大写字母书写练习", lower: "小写字母书写练习", words: "高频基础词书写练习", colors: "颜色单词书写练习", sentences: "日常短句书写练习", custom: "自定义英语书写练习" };
  const parsed = parseEnglishContent(config.content ?? preset?.content ?? englishPresets.upper.content);
  const ordered = config.shuffle === true ? shuffleItems(parsed, config.seed) : parsed;
  const items = ordered.length ? ordered : [{ text: "Aa", hint: "" }];
  const traceCount = Math.min(8, Math.max(0, Number(config.traceCount ?? 3)));
  const rowsPerPage = Math.min(12, Math.max(5, Number(config.rowsPerPage) || 9));
  const pages = [];
  for (let index = 0; index < items.length; index += rowsPerPage) {
    pages.push(items.slice(index, index + rowsPerPage));
  }
  return {
    category: "english",
    title: String(config.title || "").trim() || defaultTitles[config.preset] || "英语书写练习",
    traceCount,
    rowsPerPage,
    showHint: config.showHint !== false,
    pages,
    total: items.length
  };
}

export function generatePictureWriting(config = {}) {
  const count = Math.min(4, Math.max(1, Number(config.pictureCount) || 1));
  const pictureMode = ["model", "guided", "independent"].includes(config.pictureMode) ? config.pictureMode : "guided";
  const random = makeRandom(config.seed ?? DEFAULT_SEED);
  const shuffled = [...getPictureWritingModePool(pictureMode)];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = randomInt(random, 0, index);
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  const pages = Array.from({ length: count }, (_, index) => shuffled[index % shuffled.length]);
  return {
    category: "chinese",
    kind: "pictureWriting",
    title: String(config.title || "").trim() || "一年级看图写话专项训练",
    pictureMode,
    writingStyle: config.writingStyle === "lines" ? "lines" : "square",
    pages,
    total: pages.length
  };
}

export function generateWorksheet(category, config = {}) {
  if (category === "math") return generateMath(config);
  if (category === "chinese") return config.preset === "picture-writing" ? generatePictureWriting(config) : generateChinese(config);
  if (category === "english") return generateEnglish(config);
  if (category === "template") {
    const found = templateList.find((item) => item.id === config.kind) || templateList[0];
    return {
      category: "template",
      title: String(config.title || "").trim() || found.name,
      kind: found.id,
      kindName: found.name,
      showHeader: config.showHeader !== false,
      pageCount: Math.min(4, Math.max(1, Number(config.pageCount) || 1))
    };
  }
  throw new Error(`Unsupported category: ${category}`);
}
