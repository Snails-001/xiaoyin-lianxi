import test from "node:test";
import assert from "node:assert/strict";
import {
  autoTonePinyin,
  chinesePresets,
  englishPresets,
  generateChinese,
  generateEnglish,
  generateMath,
  generatePictureWriting,
  generateWorksheet,
  getAutoMathLayout,
  getPinyinParenRowCount,
  getPictureWritingModePool,
  getResponsiveMathLayout,
  mathOptions,
  pictureWritingScenes,
  templateList
} from "../src/generators.js";

function evaluate(expression) {
  const tokens = expression.replace("=", "").trim().split(/\s+/);
  let value = Number(tokens[0]);
  for (let index = 1; index < tokens.length; index += 2) {
    const operator = tokens[index];
    const operand = Number(tokens[index + 1]);
    if (operator === "+") value += operand;
    else if (operator === "−") value -= operand;
    else if (operator === "×") value *= operand;
    else if (operator === "÷") value /= operand;
    else throw new Error(`Unexpected operator: ${operator}`);
  }
  return value;
}

test("数学口算支持四则运算并生成正确、完整的题目", () => {
  for (const operation of ["add", "sub", "mul", "div"]) {
    const result = generateMath({ operations: [operation], range: 20, count: 50, columns: 4, rows: 8, seed: 42 });
    const problems = result.pages.flat();
    assert.equal(problems.length, 50);
    assert.equal(problems.length, result.total);
    assert.equal(problems.length, result.pages.reduce((sum, page) => sum + page.length, 0));
    for (const problem of problems) {
      assert.equal(problem.answer, evaluate(problem.expression), problem.expression);
      if (operation === "div") assert.ok(Number.isInteger(problem.answer));
      if (operation === "sub") assert.ok(problem.answer >= 0);
    }
  }
});

test("加法与减法支持切换横式口算和竖式计算", () => {
  assert.deepEqual(mathOptions.displayModes, [
    { value: "horizontal", label: "横式口算" },
    { value: "vertical", label: "竖式计算" }
  ]);

  for (const operation of ["add", "sub"]) {
    const horizontal = generateMath({ operations: [operation], range: 20, count: 20, displayMode: "horizontal", seed: 17 });
    const vertical = generateMath({ operations: [operation], range: 20, count: 20, displayMode: "vertical", seed: 17 });
    assert.equal(horizontal.displayMode, "horizontal");
    assert.equal(vertical.displayMode, "vertical");
    assert.match(horizontal.title, /口算练习$/);
    assert.match(vertical.title, /竖式练习$/);
  }

  assert.equal(generateMath({ operations: ["chainAdd"], displayMode: "vertical" }).displayMode, "horizontal");
});

test("数学口算严格遵守不进位与必须进位规则", () => {
  const noCarry = generateMath({ operations: ["add"], range: 20, carryMode: "without", count: 30, seed: 7 }).pages.flat();
  for (const problem of noCarry) {
    const [a, , b] = problem.expression.split(" ");
    assert.ok((Number(a) % 10) + (Number(b) % 10) < 10, problem.expression);
  }

  const withCarry = generateMath({ operations: ["add"], range: 20, carryMode: "with", count: 30, seed: 7 }).pages.flat();
  assert.equal(withCarry.length, 30);
  for (const problem of withCarry) {
    const [a, , b] = problem.expression.split(" ");
    assert.ok((Number(a) % 10) + (Number(b) % 10) >= 10, problem.expression);
  }
});

test("数学口算在窄约束下仍会补足题量，且同页遵循行列分页", () => {
  const result = generateMath({ operations: ["add", "sub"], range: 10, carryMode: "with", count: 40, columns: 4, rows: 5, seed: 9 });
  assert.equal(result.total, 40);
  assert.equal(result.perPage, 20);
  assert.deepEqual(result.pages.map((page) => page.length), [20, 20]);
  assert.equal(mathOptions.operations.length, 10);
});

test("一年级应用题支持 18 类题型和混合题且同页题目不重复", () => {
  assert.equal(mathOptions.wordProblemTypes.length, 19);
  for (const [index, item] of mathOptions.wordProblemTypes.entries()) {
    const result = generateMath({ operations: ["wordProblem"], wordProblemType: item.value, count: 20, columns: 2, rows: 10, seed: 500 + index });
    const problems = result.pages.flat();
    assert.equal(result.title, `一年级${item.label}练习`);
    assert.equal(problems.length, 20);
    assert.equal(new Set(problems.map((problem) => problem.prompt)).size, 20);
    assert.ok(problems.every((problem) => problem.kind === "word" && problem.answer && problem.explanation));
  }
  const mixed = generateMath({ operations: ["wordProblem"], wordProblemType: "mixed", count: 30, columns: 2, rows: 15, seed: 909 });
  const mixedProblems = mixed.pages.flat();
  assert.equal(new Set(mixedProblems.map((problem) => problem.prompt)).size, 30);
  assert.ok(new Set(mixedProblems.map((problem) => problem.wordType)).size >= 5);
  assert.ok(mixedProblems.every((problem) => problem.wordType !== "mixed"));
});

test("数学练习支持扩展后的列数、行数和题量选项", () => {
  assert.deepEqual(mathOptions.columns, [2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(mathOptions.rows, [4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20, 21, 22, 23, 24, 25]);
  assert.ok(mathOptions.counts.includes(10) && mathOptions.counts.includes(120) && mathOptions.counts.includes(200));

  const highDensity = generateMath({ operations: ["add"], range: 20, count: 160, columns: 8, rows: 20, seed: 66 });
  assert.equal(highDensity.total, 160);
  assert.equal(highDensity.perPage, 160);
  assert.equal(highDensity.pages.length, 1);

  const clamped = generateMath({ operations: ["sub"], range: 20, count: 20, columns: 99, rows: 99, seed: 66 });
  assert.equal(clamped.columns, 8);
  assert.equal(clamped.rows, 25);

  const maxRows = generateMath({ operations: ["chainAdd"], range: 20, count: 50, columns: 2, rows: 25, seed: 67 });
  assert.equal(maxRows.rows, 25);
  assert.equal(maxRows.perPage, 50);
  assert.equal(maxRows.pages.length, 1);
});

test("选择题量时自动分配平衡的列数与行数", () => {
  assert.deepEqual(getAutoMathLayout(20), { columns: 4, rows: 5 });
  assert.deepEqual(getAutoMathLayout(30), { columns: 5, rows: 6 });
  assert.deepEqual(getAutoMathLayout(50), { columns: 5, rows: 10 });
  assert.deepEqual(getAutoMathLayout(80), { columns: 5, rows: 16 });
  assert.deepEqual(getAutoMathLayout(100), { columns: 5, rows: 20 });
  assert.deepEqual(getAutoMathLayout(120), { columns: 6, rows: 20 });
  assert.deepEqual(getAutoMathLayout(160), { columns: 8, rows: 20 });
  assert.deepEqual(getAutoMathLayout(200), { columns: 8, rows: 20 });
  assert.deepEqual(getAutoMathLayout(30, ["clockRead"]), { columns: 4, rows: 8 });
  assert.deepEqual(getAutoMathLayout(30, ["timeConvert"]), { columns: 3, rows: 10 });
  assert.deepEqual(getAutoMathLayout(10, ["wordProblem"]), { columns: 1, rows: 10 });
  assert.deepEqual(getAutoMathLayout(20, ["wordProblem"]), { columns: 1, rows: 10 });
  assert.deepEqual(getAutoMathLayout(30, ["wordProblem"]), { columns: 1, rows: 10 });
  assert.deepEqual(getAutoMathLayout(50, ["timeConvert"]), { columns: 3, rows: 18 });
  assert.deepEqual(getAutoMathLayout(80, ["timeConvert", "clockRead"]), { columns: 3, rows: 14 });
  assert.deepEqual(getAutoMathLayout(120, ["clockRead"]), { columns: 4, rows: 16 });
});

test("数学字体达到 140% 时自动减少列数并增加页数", () => {
  assert.deepEqual(getResponsiveMathLayout(50, ["chainMixed"], 130), { columns: 5, rows: 10 });
  assert.deepEqual(getResponsiveMathLayout(50, ["chainMixed"], 140), { columns: 3, rows: 10 });
  assert.deepEqual(getResponsiveMathLayout(50, ["chainMixed"], 150), { columns: 3, rows: 10 });
  assert.deepEqual(getResponsiveMathLayout(50, ["chainMixed"], 180), { columns: 2, rows: 10 });
  assert.deepEqual(getResponsiveMathLayout(50, ["add"], 180), { columns: 4, rows: 10 });
  assert.deepEqual(getResponsiveMathLayout(50, ["add"], 140), { columns: 5, rows: 10 });
  const largeChain = getResponsiveMathLayout(200, ["chainMixed"], 200);
  assert.deepEqual(largeChain, { columns: 2, rows: 20 });
  assert.equal(Math.ceil(200 / (largeChain.columns * largeChain.rows)), 5);
  assert.deepEqual(getResponsiveMathLayout(30, ["timeConvert"], 180), getAutoMathLayout(30, ["timeConvert"]));
});

test("连加、连减和加减混合题库包含三项运算并给出正确答案", () => {
  for (const operation of ["chainAdd", "chainSub", "chainMixed"]) {
    const result = generateMath({ operations: [operation], range: 20, count: 40, carryMode: "mixed", seed: 88 });
    const problems = result.pages.flat();
    assert.equal(problems.length, 40);
    for (const problem of problems) {
      const tokens = problem.expression.replace("=", "").trim().split(/\s+/);
      assert.equal(tokens.length, 5, problem.expression);
      assert.equal(problem.answer, evaluate(problem.expression), problem.expression);
      assert.ok(problem.answer >= 0 && problem.answer <= 20, problem.expression);
    }
  }

  assert.equal(generateMath({ operations: ["chainAdd"], range: 20 }).title, "20以内连加口算练习");
  assert.equal(generateMath({ operations: ["chainSub"], range: 20 }).title, "20以内连减口算练习");
  assert.equal(generateMath({ operations: ["chainMixed"], range: 20 }).title, "20以内加减混合运算练习");
  assert.equal(generateMath({ operations: ["chainAdd", "chainSub"], range: 20 }).title, "20以内连加连减练习");
});

test("连加连减支持需要进位退位与无需进位退位两种规则", () => {
  const addWithout = generateMath({ operations: ["chainAdd"], range: 20, carryMode: "without", count: 30, seed: 3 }).pages.flat();
  const addWith = generateMath({ operations: ["chainAdd"], range: 20, carryMode: "with", count: 30, seed: 3 }).pages.flat();
  for (const problem of addWithout) {
    const [a, , b, , c] = problem.expression.split(" ");
    const firstCarry = (Number(a) % 10) + (Number(b) % 10) >= 10;
    const secondCarry = ((Number(a) + Number(b)) % 10) + (Number(c) % 10) >= 10;
    assert.ok(!firstCarry && !secondCarry, problem.expression);
  }
  for (const problem of addWith) {
    const [a, , b, , c] = problem.expression.split(" ");
    const firstCarry = (Number(a) % 10) + (Number(b) % 10) >= 10;
    const secondCarry = ((Number(a) + Number(b)) % 10) + (Number(c) % 10) >= 10;
    assert.ok(firstCarry || secondCarry, problem.expression);
  }

  const subWithout = generateMath({ operations: ["chainSub"], range: 20, carryMode: "without", count: 30, seed: 5 }).pages.flat();
  const subWith = generateMath({ operations: ["chainSub"], range: 20, carryMode: "with", count: 30, seed: 5 }).pages.flat();
  for (const problem of subWithout) {
    const [a, , b, , c] = problem.expression.split(" ");
    const firstBorrow = (Number(a) % 10) < (Number(b) % 10);
    const secondBorrow = ((Number(a) - Number(b)) % 10) < (Number(c) % 10);
    assert.ok(!firstBorrow && !secondBorrow, problem.expression);
  }
  for (const problem of subWith) {
    const [a, , b, , c] = problem.expression.split(" ");
    const firstBorrow = (Number(a) % 10) < (Number(b) % 10);
    const secondBorrow = ((Number(a) - Number(b)) % 10) < (Number(c) % 10);
    assert.ok(firstBorrow || secondBorrow, problem.expression);
  }
});

function verifyTimeConversion(problem) {
  const before = problem.before;
  const after = problem.after;
  const slots = problem.slots || [];
  let match;

  if ((match = before.match(/^(\d+)天 =$/)) && after === "时") return Number(problem.answer) === Number(match[1]) * 24;
  if ((match = before.match(/^(\d+)时 =$/)) && after === "分") return Number(problem.answer) === Number(match[1]) * 60;
  if ((match = before.match(/^(\d+)分 =$/)) && after === "秒") return Number(problem.answer) === Number(match[1]) * 60;
  if ((match = before.match(/^(\d+)分 =$/)) && after === "时") return Number(problem.answer) * 60 === Number(match[1]);
  if ((match = before.match(/^(\d+)秒 =$/)) && after === "分") return Number(problem.answer) * 60 === Number(match[1]);
  if ((match = before.match(/^(\d+)时 =$/)) && after === "天") return Number(problem.answer) * 24 === Number(match[1]);
  if ((match = before.match(/^(\d+)时(\d+)分 =$/)) && after === "分") return Number(problem.answer) === Number(match[1]) * 60 + Number(match[2]);
  if ((match = before.match(/^(\d+)分(\d+)秒 =$/)) && after === "秒") return Number(problem.answer) === Number(match[1]) * 60 + Number(match[2]);
  if ((match = before.match(/^(\d+)分 =$/)) && after === undefined && slots.length === 2 && slots[0].after === "时" && slots[1].after === "分") {
    return Number(match[1]) === Number(slots[0].answer) * 60 + Number(slots[1].answer);
  }
  if ((match = before.match(/^(\d+)秒 =$/)) && after === undefined && slots.length === 2 && slots[0].after === "分" && slots[1].after === "秒") {
    return Number(match[1]) === Number(slots[0].answer) * 60 + Number(slots[1].answer);
  }
  return false;
}

test("时间单位换算支持基础与复合单位换算", () => {
  const basic = generateMath({ operations: ["timeConvert"], timeLevel: "basic", count: 50, seed: 101 });
  assert.equal(basic.title, "时间单位换算练习");
  assert.equal(basic.total, 50);
  for (const problem of basic.pages.flat()) {
    assert.equal(problem.kind, "conversion");
    assert.ok(verifyTimeConversion(problem), problem.expression);
    assert.match(problem.expression, /[天时分秒]$/);
  }

  const advanced = generateMath({ operations: ["timeConvert"], timeLevel: "advanced", count: 60, seed: 102 });
  const advancedProblems = advanced.pages.flat();
  assert.equal(advancedProblems.length, 60);
  assert.ok(advancedProblems.some((problem) => /^\d+时\d+分 =$/.test(problem.before) || /^\d+分\d+秒 =$/.test(problem.before) || problem.slots.length === 2));
  assert.ok(advancedProblems.some((problem) => problem.slots.length === 2 && /^\d+分 =$/.test(problem.before)));
  assert.ok(advancedProblems.some((problem) => problem.slots.length === 2 && /^\d+秒 =$/.test(problem.before)));
  for (const problem of advancedProblems) {
    assert.ok(verifyTimeConversion(problem), problem.expression);
    assert.ok(problem.slots.every((slot) => ["天", "时", "分", "秒"].includes(slot.after)));
    assert.match(problem.expression, /[天时分秒]$/);
  }
  assert.equal(generateMath({ operations: ["timeConvert", "clockRead"] }).title, "时间与钟表练习");
});

test("认识钟表可生成整时半时、5分钟和任意分钟钟面", () => {
  const cases = [
    ["basic", (minute) => minute === 0 || minute === 30],
    ["five", (minute) => minute % 5 === 0],
    ["exact", (minute) => minute >= 0 && minute <= 59]
  ];
  for (const [clockInterval, accepts] of cases) {
    const result = generateMath({ operations: ["clockRead"], clockInterval, count: 30, seed: 303 });
    assert.equal(result.title, "认识钟表练习");
    assert.equal(result.total, 30);
    for (const problem of result.pages.flat()) {
      assert.equal(problem.kind, "clock");
      assert.ok(problem.clock.hour >= 1 && problem.clock.hour <= 12);
      assert.ok(accepts(problem.clock.minute), problem.expression);
      assert.equal(problem.answer, problem.clock.minute === 0 ? `${problem.clock.hour}时` : `${problem.clock.hour}时${problem.clock.minute}分`);
    }
  }
});

test("汉字字帖解析预设、拼音与自定义词语", () => {
  const result = generateChinese({ content: chinesePresets.basic.content, cellsPerRow: 8, traceCount: 2, rowsPerPage: 6 });
  assert.equal(result.total, 8);
  assert.equal(result.pages.length, 2);
  assert.deepEqual(result.pages[0][0], { char: "天", pinyin: "tiān", word: "天空" });

  const custom = generateChinese({ content: "天 地\n朋友|péng you|好朋友", cellsPerRow: 6, traceCount: 0, rowsPerPage: 6 });
  const items = custom.pages.flat();
  assert.equal(items.length, 3);
  assert.equal(items[0].pinyin, "tiān");
  assert.equal(items[1].pinyin, "dì");
  assert.equal(items[2].char, "朋友");
  assert.equal(custom.traceCount, 0);
});

test("看拼音写字支持内置题库、自定义内容和提示开关", () => {
  const builtIn = generateChinese({ preset: "pinyin-writing", rowsPerPage: 8 });
  assert.equal(builtIn.kind, "pinyinWriting");
  assert.equal(builtIn.title, "看拼音写字");
  assert.equal(builtIn.total, 16);
  assert.equal(builtIn.pages.length, 1);
  assert.equal(builtIn.showWord, false);
  assert.equal(builtIn.showAnswer, false);

  assert.equal(autoTonePinyin("peng you", "朋友"), "péng you");
  assert.equal(autoTonePinyin("xue2 xiao4", "学校"), "xué xiào");
  assert.equal(autoTonePinyin("", "苹果"), "píng guǒ");
  assert.equal(autoTonePinyin("gong1gong"), "gōng gong");
  assert.equal(autoTonePinyin("ban"), "ban");
  assert.equal(autoTonePinyin("ge"), "ge");
  assert.equal(autoTonePinyin("bange"), "ban ge");
  assert.equal(autoTonePinyin("you4lai2le"), "yòu lái le");
  assert.equal(autoTonePinyin("kai1men2jian4kang1"), "kāi mén jiàn kāng");
  const custom = generateChinese({ preset: "pinyin-writing-custom", content: "朋友|peng you|一起学习、玩耍的人\n学校|xue2 xiao4|学习的地方", rowsPerPage: 6, showWord: true, showAnswer: true });
  assert.equal(custom.kind, "pinyinWriting");
  assert.equal(custom.title, "看拼音写字");
  assert.equal(custom.total, 2);
  assert.deepEqual(custom.pages.flat().map((item) => item.pinyin), ["péng you", "xué xiào"]);
  assert.equal(custom.showWord, true);
  assert.equal(custom.showAnswer, true);

  const flexible = generateChinese({ preset: "pinyin-writing-custom", content: "苹果\n朋友 peng you\npeng you", rowsPerPage: 8 });
  assert.deepEqual(flexible.pages.flat().map((item) => item.pinyin), ["píng guǒ", "péng you", "peng", "you"]);
  const spaced = generateChinese({ preset: "pinyin-writing-custom", content: "zhong1li4 feng1yue4", rowsPerPage: 8 });
  assert.deepEqual(spaced.pages.flat().map((item) => item.pinyin), ["zhōng lì", "fēng yuè"]);
  const spacedPlaceholder = generateChinese({ preset: "pinyin-writing-custom", content: "zhong1li4  feng1yue4", rowsPerPage: 8 });
  assert.deepEqual(spacedPlaceholder.pages.flat().map((item) => item.pinyin), ["zhōng lì", "", "fēng yuè"]);
  const separatedBange = generateChinese({ preset: "pinyin-writing-custom", content: "ban ge", rowsPerPage: 8 });
  assert.deepEqual(separatedBange.pages.flat().map((item) => item.pinyin), ["ban", "ge"]);
  const joinedBange = generateChinese({ preset: "pinyin-writing-custom", content: "bange", rowsPerPage: 8 });
  assert.deepEqual(joinedBange.pages.flat().map((item) => item.pinyin), ["ban ge"]);
  const pinyinWithHint = generateChinese({ preset: "pinyin-writing-custom", content: "peng2you3|一起学习的人", gridStyle: "paren" });
  assert.deepEqual(pinyinWithHint.pages.flat().map((item) => [item.char, item.pinyin, item.word]), [["", "péng yǒu", "一起学习的人"]]);

  const parentheses = generateChinese({ preset: "pinyin-writing", gridStyle: "paren", parenSize: 22, rowsPerPage: 8 });
  assert.equal(parentheses.gridStyle, "paren");
  assert.equal(parentheses.parenSize, 22);
  assert.equal(parentheses.pages.length, 1);
  assert.equal(parentheses.total, 16);
  assert.equal(getPinyinParenRowCount(8, false, 1, false).rows, 8);
  assert.equal(getPinyinParenRowCount(8, false, 1, true).rows, 8);
  assert.equal(getPinyinParenRowCount(8, false, 1.6, true).rows, 7);
  assert.equal(getPinyinParenRowCount(8, true, 1, true).rows, 6);
});

test("一年级看图写话随机分配原创场景并支持引导与横线模式", () => {
  assert.equal(pictureWritingScenes.length, 144);
  assert.equal(new Set(pictureWritingScenes.map((scene) => [scene.templateId || scene.id, scene.place, scene.event].join("|"))).size, pictureWritingScenes.length);
  for (const mode of ["model", "guided", "independent"]) {
    const pool = getPictureWritingModePool(mode);
    assert.equal(pool.length, 144);
    assert.ok(pool.every((scene) => scene.modes.includes(mode)));
  }
  assert.equal(new Set(pictureWritingScenes.map((scene) => scene.id)).size, pictureWritingScenes.length);
  assert.equal(new Set(pictureWritingScenes.map((scene) => scene.title)).size, pictureWritingScenes.length);
  assert.equal(new Set(pictureWritingScenes.map((scene) => scene.sentence)).size, pictureWritingScenes.length);
  assert.equal(new Set(pictureWritingScenes.map((scene) => scene.story.cause)).size, pictureWritingScenes.length);
  for (const scene of pictureWritingScenes) {
    assert.deepEqual(scene.modes, ["model", "guided", "independent"]);
    assert.ok(scene.id && scene.title && scene.time && scene.place && scene.people && scene.event);
    assert.ok(scene.words.length >= 4 && scene.starter);
    assert.equal(scene.choices.who.length, 2);
    assert.equal(scene.choices.place.length, 2);
    assert.equal(scene.choices.event.length, 2);
    assert.ok(scene.sentence && scene.modelLines.length >= 4);
    assert.ok(scene.modelLines.every((line) => line.text && line.pinyin));
    assert.ok(scene.story.cause && scene.story.process && scene.story.result);
    assert.ok(scene.weather && scene.personTags.length === 2);
  }

  const guided = generatePictureWriting({ pictureCount: 3, pictureMode: "guided", writingStyle: "square", seed: 77 });
  assert.equal(guided.kind, "pictureWriting");
  assert.equal(guided.title, "一年级看图写话专项训练");
  assert.equal(guided.total, 3);
  assert.equal(new Set(guided.pages.map((scene) => scene.id)).size, 3);
  assert.equal(guided.pictureMode, "guided");
  assert.equal(guided.writingStyle, "square");
  const anotherSeed = generatePictureWriting({ pictureCount: 6, seed: 78 });
  assert.notDeepEqual(guided.pages.map((scene) => scene.id), anotherSeed.pages.slice(0, 3).map((scene) => scene.id));

  const independent = generateWorksheet("chinese", { preset: "picture-writing", pictureCount: 8, pictureMode: "independent", writingStyle: "lines", title: "周末写话", seed: 88 });
  assert.equal(independent.kind, "pictureWriting");
  assert.equal(independent.title, "周末写话");
  assert.equal(independent.total, 4);
  assert.equal(independent.pictureMode, "independent");
  assert.equal(independent.writingStyle, "lines");

  const model = generatePictureWriting({ pictureCount: 2, pictureMode: "model", seed: 99 });
  assert.equal(model.pictureMode, "model");
  assert.equal(model.pages.length, 2);
});

test("英语书写支持字母、自定义内容和分页", () => {
  const alphabet = generateEnglish({ content: englishPresets.upper.content, traceCount: 3, rowsPerPage: 9 });
  assert.equal(alphabet.total, 26);
  assert.deepEqual(alphabet.pages.map((page) => page.length), [9, 9, 8]);

  const custom = generateEnglish({ content: "apple|苹果\nGood morning.", traceCount: 2, rowsPerPage: 9 });
  assert.deepEqual(custom.pages.flat()[0], { text: "apple", hint: "苹果" });
  assert.equal(custom.total, 2);
});

test("重新生成一套会打乱语文与英语的题目顺序，默认保持原文顺序", () => {
  const content = "天|tiān|天空\n地|dì|大地\n人|rén|人们\n你|nǐ|你好\n我|wǒ|我们\n手|shǒu|双手";
  const original = ["天", "地", "人", "你", "我", "手"];

  const base = generateChinese({ preset: "pinyin-writing-custom", content, rowsPerPage: 8 });
  assert.deepEqual(base.pages.flat().map((item) => item.char), original);

  const shuffled = generateChinese({ preset: "pinyin-writing-custom", content, rowsPerPage: 8, shuffle: true, seed: 12345 });
  const order = shuffled.pages.flat().map((item) => item.char);
  assert.equal(shuffled.total, original.length);
  assert.deepEqual([...order].sort(), [...original].sort());
  assert.notDeepEqual(order, original);

  const repeated = generateChinese({ preset: "pinyin-writing-custom", content, rowsPerPage: 8, shuffle: true, seed: 12345 });
  assert.deepEqual(repeated.pages.flat().map((item) => item.char), order);

  const reseeded = generateChinese({ preset: "pinyin-writing-custom", content, rowsPerPage: 8, shuffle: true, seed: 987654 });
  assert.notDeepEqual(reseeded.pages.flat().map((item) => item.char), order);

  const englishContent = "apple|苹果\nbook|书\ncat|猫";
  const englishBase = generateEnglish({ content: englishContent, rowsPerPage: 9 });
  assert.deepEqual(englishBase.pages.flat().map((item) => item.text), ["apple", "book", "cat"]);

  const englishShuffled = generateEnglish({ content: englishContent, rowsPerPage: 9, shuffle: true, seed: 4242 });
  const englishOrder = englishShuffled.pages.flat().map((item) => item.text);
  assert.deepEqual([...englishOrder].sort(), ["apple", "book", "cat"]);
  assert.notDeepEqual(englishOrder, ["apple", "book", "cat"]);
});

test("打印模板提供十种有效纸面并限制页数范围", () => {
  assert.equal(templateList.length, 10);
  assert.equal(generateWorksheet("template", { kind: "cornell", pageCount: 20, showHeader: false }).pageCount, 4);
  assert.equal(generateWorksheet("template", { kind: "not-exist", pageCount: 0 }).kind, "tianzige");
  assert.equal(generateWorksheet("template", { kind: "reading", pageCount: 2 }).pageCount, 2);
  for (const kind of ["pinyin-tian", "lined", "dotted", "blank"]) {
    assert.equal(generateWorksheet("template", { kind }).kind, kind);
  }
});
