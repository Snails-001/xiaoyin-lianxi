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
    { value: "div", label: "除法" }
  ],
  ranges: [10, 20, 50, 100],
  counts: [20, 30, 40, 50, 60, 80, 100, 120, 150, 160, 200],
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
  }
};

const commonPinyin = {
  天: "tiān", 地: "dì", 人: "rén", 日: "rì", 月: "yuè", 水: "shuǐ", 火: "huǒ", 山: "shān",
  春: "chūn", 夏: "xià", 秋: "qiū", 冬: "dōng", 风: "fēng", 雨: "yǔ", 花: "huā", 草: "cǎo",
  一: "yī", 二: "èr", 三: "sān", 上: "shàng", 下: "xià", 左: "zuǒ", 右: "yòu", 中: "zhōng",
  口: "kǒu", 耳: "ěr", 目: "mù", 手: "shǒu", 足: "zú", 大: "dà", 小: "xiǎo", 多: "duō", 少: "shǎo",
  牛: "niú", 羊: "yáng", 鸟: "niǎo", 虫: "chóng", 云: "yún", 木: "mù", 禾: "hé", 竹: "zhú",
  我: "wǒ", 你: "nǐ", 他: "tā", 她: "tā", 它: "tā", 们: "men", 好: "hǎo", 学: "xué", 习: "xí"
};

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
  { id: "composition", name: "方格作文纸", description: "20×15 方格，附字数提示。" },
  { id: "fourline", name: "英语四线三格", description: "标准四线三格英语书写纸。" },
  { id: "cornell", name: "康奈尔笔记", description: "线索栏、笔记栏与总结区。" },
  { id: "mistake", name: "错题整理本", description: "题目、错因、正解与复盘分区。" },
  { id: "reading", name: "读书笔记", description: "摘要、好词好句与读后感受。" }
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
    div: "表内除法"
  };
  const operations = (config.operations || []).filter((item) => names[item]);
  if (config.title && config.title.trim()) return config.title.trim();
  const range = config.range || 20;
  const vertical = config.displayMode === "vertical" && operations.every((item) => item === "add" || item === "sub");
  if (operations.length === 1) {
    const operation = operations[0];
    if (operation === "timeConvert") return "时间单位换算练习";
    if (operation === "clockRead") return "认识钟表练习";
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
  const columns = Math.min(8, Math.max(2, Number(config.columns) || 4));
  const rows = Math.min(25, Math.max(4, Number(config.rows) || 8));
  const random = makeRandom(config.seed ?? DEFAULT_SEED);
  const displayMode = config.displayMode === "vertical" && safeOperations.every((item) => item === "add" || item === "sub") ? "vertical" : "horizontal";
  const problems = [];
  const seen = new Set();
  let guard = 0;

  while (problems.length < count && guard < count * 150) {
    guard += 1;
    const operation = pick(random, safeOperations);
    const problem = createArithmeticProblem(random, operation, config);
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

function parseChineseContent(content = "") {
  const items = [];
  for (const rawLine of String(content).split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.includes("|")) {
      const [char = "", pinyin = "", word = ""] = line.split("|").map((item) => item.trim());
      if (char) items.push({ char, pinyin, word });
      continue;
    }
    const compact = line.replace(/\s+/g, "");
    for (const char of Array.from(compact)) {
      if (/[\u3400-\u9fff]/u.test(char)) items.push({ char, pinyin: commonPinyin[char] || "", word: "" });
    }
  }
  return items;
}

export function generateChinese(config = {}) {
  const preset = chinesePresets[config.preset];
  const defaultTitles = { basic: "一年级基础字帖", nature: "自然与季节字帖", numbers: "数字与方位字帖", words: "常用双字词字帖", custom: "自定义汉字字帖" };
  const content = String(config.content ?? preset?.content ?? chinesePresets.basic.content);
  const items = parseChineseContent(content);
  const cells = Math.min(12, Math.max(5, Number(config.cellsPerRow) || 8));
  const traceCount = Math.min(cells, Math.max(0, Number(config.traceCount ?? 2)));
  const rowsPerPage = Math.min(9, Math.max(4, Number(config.rowsPerPage) || 7));
  const lines = (items.length ? items : [{ char: "天", pinyin: "tiān", word: "天空" }]);
  const pages = [];
  for (let index = 0; index < lines.length; index += rowsPerPage) {
    pages.push(lines.slice(index, index + rowsPerPage));
  }
  return {
    category: "chinese",
    title: String(config.title || "").trim() || defaultTitles[config.preset] || "汉字书写练习",
    gridStyle: ["tian", "mi", "square"].includes(config.gridStyle) ? config.gridStyle : "tian",
    cellsPerRow: cells,
    traceCount,
    rowsPerPage,
    showPinyin: config.showPinyin !== false,
    showWord: config.showWord !== false,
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
  const items = parsed.length ? parsed : [{ text: "Aa", hint: "" }];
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
