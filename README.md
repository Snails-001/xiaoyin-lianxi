# 小印练习

**简体中文** | [English](README_EN.md)

一个零依赖、可离线使用的练习纸生成网站，功能定位参考 [答印（DaYin.page）](https://www.dayin.page/)：面向幼小学生提供数学口算、汉字字帖、英语书写练习纸和常用打印模板。

本项目是独立实现，没有使用参考网站的源码、Logo、图片或付费内容，也没有复制其品牌名称。

## 已实现功能

- **数学练习生成器**：加法、减法、连加、连减、加减混合、乘法、表内除法，支持 10/20/50/100 范围、进退位规则、20–200 题、2–8 列、4–20 行、乘除因数上限和参考答案。
- **汉字字帖生成器**：田字格、米字格、方格，支持预设字库、自定义“汉字｜拼音｜组词”、描红格数、拼音、例词和分页。
- **英语书写生成器**：大写字母、小写字母、高频词、颜色词、日常短句或自定义内容，使用标准四线三格并支持多遍描红。
- **打印模板**：田字格纸、方格作文纸、英语四线三格、康奈尔笔记、错题整理本、读书笔记。
- **A4 实时预览**：自动按 A4 纵向分页，可直接打印，或在浏览器打印窗口中另存为 PDF。
- **字体大小调节**：每个生成器的设置面板均提供 80%–140% 字号滑块，屏幕预览、打印内容和历史恢复会保持相同字号。
- **本地记录**：最近 30 份配置保存在浏览器 `localStorage`，可恢复或删除，不需要账号。
- **响应式界面**：桌面端为参数面板加纸张预览，手机端自动改为纵向布局。

网站不加载第三方字体、统计脚本、广告或 CDN，所有页面和题目均在本地浏览器中运行。

## 启动方式

Windows 下不需要安装 Node.js 或任何运行库，启动脚本使用系统自带的 Windows PowerShell 提供本地静态服务。

直接双击 `start.cmd`，脚本会启动本地服务并自动打开浏览器。也可以在命令提示符中运行：

```bat
start.cmd
```

然后访问 <http://127.0.0.1:8080>。如需修改端口：

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File server.ps1 -Port 8090
```

项目仍保留一个可选的 Node.js 静态服务器。安装了 Node.js 20 或更高版本时，也可以运行 `node server.js` 启动，主要用于跨平台开发和自动化测试。

也可以把 `index.html`、`assets/` 和 `src/` 上传到任意静态托管平台（如 GitHub Pages、Cloudflare Pages、Netlify）。页面使用 Hash 路由，静态托管不需要额外的重写规则。

## 使用说明

1. 从首页选择数学、语文、英语或空白模板。
2. 在左侧修改题目或版式参数，右侧纸张会实时更新。
3. 点击“打印 / 另存为 PDF”。在浏览器的打印窗口中，目标选择实体打印机即可打印，选择“另存为 PDF”即可导出 PDF。
4. 需要保留当前配置时，点击“保存到我的记录”。练习内容不会上传到服务器。

若浏览器处于隐私模式或禁用了本地存储，历史记录可能只在当前标签页有效。

## 测试

自动化测试只在开发时需要 Node.js 20 或更高版本。安装 Node.js 后运行生成逻辑单元测试：

```powershell
node --test
```

已安装 Microsoft Edge 的 Windows 环境还可以运行真实浏览器冒烟测试。测试脚本会启动临时无头浏览器，验证参数联动、保存与恢复、模板切换、PDF 打印以及 390px 手机布局；需要先通过 `start.cmd` 或 `node server.js` 启动网站：

```powershell
node tests/browser-smoke.mjs
```

如果 Edge 不在默认路径，可通过 `EDGE_PATH` 指定可执行文件。

## 项目结构

```text
README.md                  中文项目说明
README_EN.md               英文项目说明
index.html                 页面外壳与无障碍导航
assets/styles.css          首页、工作台、A4 纸张和打印样式
src/generators.js          数学、语文、英语与模板数据生成逻辑
src/app.js                 路由、界面渲染、实时预览、打印与本地历史
server.js                  零依赖静态文件服务器
server.ps1                 Windows 自带 PowerShell 本地静态服务器
tests/generators.test.mjs  生成逻辑单元测试
tests/browser-smoke.mjs    无头 Edge 端到端冒烟测试
start.cmd                  Windows 一键启动脚本
```

## GitHub 同类开源项目选型

以下信息通过 GitHub 公开 API 于 2026-12-28 检索。开源项目的功能和许可证以各自仓库的最新说明为准。

| 项目 | 语言 | 检索时星标 | 许可证 | 适合的用途 |
| --- | --- | ---: | --- | --- |
| [januschung/math-worksheet-generator](https://github.com/januschung/math-worksheet-generator) | Python | 545 | GPL-2.0 | 生成加减乘除练习及答案页，是数学单科里最成熟的选择 |
| [lucivpav/cwg](https://github.com/lucivpav/cwg) | Python | 95 | GPL-3.0 | 中文练习纸生成 |
| [lewdev/hw-gen](https://github.com/lewdev/hw-gen) | JavaScript | 30 | MIT | 浏览器端随机生成可打印数学作业 |
| [rickytan/HanZiFun](https://github.com/rickytan/HanZiFun) | JavaScript | 19 | 未声明 | 离线汉字书写练习本生成，功能贴合但商用或再分发前需先确认授权 |
| [jmablog/simple-worksheets-generator](https://github.com/jmablog/simple-worksheets-generator) | HTML / Quarto | 15 | MIT | 从 Markdown 生成 Word、HTML、PDF 练习纸模板 |
| [januschung/asian-character-worksheet-generator](https://github.com/januschung/asian-character-worksheet-generator) | Python | 9 | GPL-3.0 | 按田字格形式生成汉字或亚洲文字书写练习 |

没有检索到一个开源项目同时覆盖答印的数学、语文、英语、空白模板、本地历史记录和完整 A4 工作台。若只需要生成数学题，优先试用 `januschung/math-worksheet-generator`；若只需要汉字字帖，可先评估 `HanZiFun` 的许可证；如果需要开箱即用的综合网站，可直接使用本项目。

注意：参考网站 `dayin.page` 的公开页面没有提供可确认的源码许可证或官方源码仓库，因此不能把它的线上前端文件视为可自由复用的开源代码。本项目采用了独立编写的代码、原创界面和原创内嵌图形。

## 许可证

本项目采用 [PolyForm Noncommercial License 1.0.0](LICENSE)，**禁止商业用途**。

- 允许个人学习、研究、实验、教学、公益及其他非商业用途。
- 允许为非商业目的修改和分发，但必须保留许可证及 `Required Notice`。
- 不允许将本项目或修改版本用于商业产品、收费服务、营利性分发或其他商业用途。

该许可证属于“源码可用（source-available）”，不属于 OSI 定义的开源许可证。此前已经依据旧 MIT 许可证获得副本的人，其对旧版本的权利不会因本次变更而自动撤销；当前版本及后续版本适用 PolyForm Noncommercial 1.0.0。
