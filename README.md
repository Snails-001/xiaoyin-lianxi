# 小印练习

<a id="zh"></a>

**语言 / Language：** [简体中文](#zh) · [English](#english)

一个零依赖、可离线使用的练习纸生成网站，功能定位参考 [答印（DaYin.page）](https://www.dayin.page/)：面向幼小学生提供数学口算、汉字字帖、英语书写练习纸和常用打印模板。

本项目是独立实现，没有使用参考网站的源码、Logo、图片或付费内容，也没有复制其品牌名称。

## 已实现功能

- **数学练习生成器**：加减练习、连加连减、时间单位换算、认识钟表、乘法、除法、一年级应用题共 7 个页面；支持 10/20/50/100 范围、进退位规则、10–200 题、2–8 列、4–25 行、题量与大字号自动匹配版式、乘除因数上限和参考答案。一年级应用题包含排队、植树、年龄、间隔、倍数、容斥、盈亏、和差、给钱、买菜、爬楼、剪绳子、重叠、返回、一半、鸡兔同笼、牛吃草和组数 18 类题型，另提供跨题型随机组合的混合题；每类提供多种情境并保证同页不重复，显示答案时还可开启“画图思路”查看对应示意图，一列和两列模式下开关答案和画图思路都不会改变版式。
- **时间专项练习**：支持天、时、分、秒的基础与复合单位换算，以及整时、半时、5 分钟间隔和任意分钟的模拟钟面读数练习。
- **语文练习生成器**：基础汉字、自然季节、数字方位、常用双字词、看拼音写字、一年级看图写话和自定义字帖共 7 个独立页面；字帖支持田字格、米字格、方格、自定义“汉字｜拼音｜组词”、描红格数、拼音和例词。看拼音写字支持提示语和答案开关；田字格固定 14×14mm、拼音栏固定 8×14mm，A4 自动铺 13 列×11 行，32 开小册子铺 8 列×7 行并自动补满空白格；米字格／方格整页填充；括号格每行六组，A4 高度固定 18mm、小册子固定 13mm，不随字体大小改变；字体增大时通过减少行数保持括号高度，10–24mm 大小下拉框只调节括号之间的书写宽度。自定义输入会实时显示在右侧，兼容“汉字｜拼音｜提示”“汉字 拼音”、纯汉字和纯拼音；纯拼音输入时，空格后自动进入下一个括号。带数字的音节会转换为对应声调，不加数字的音节保持原样；带汉字词语的内容可按词自动补全拼音，并生成 32 开小册子。语文与英语页面默认按内容框原文顺序出题，点击“重新生成一套”会打乱题目顺序换一套（题目不变，只换顺序）；“恢复默认”回到原文顺序。
- **32开练习本小册子**：所有语文练习都可切换为 130×185mm 小册子版式，只显示真实内容页；封面可开启或关闭。单面关闭封面自动生成 2 页，开启封面生成“封面＋1 页”；双面关闭封面自动生成 4 页，开启封面生成“封面＋3 页”。看图写话自动生成对应数量的随机题，字帖自动平均分配行数，双面装订需要时仅在拼版中保留不可见空白位置。页面排成 A4 横向双页拼版，可选双面打印（短边翻转、对折装订）或单面打印（沿中线裁开、按页码叠放装订）。
- **一年级看图写话**：内置 144 道不重复题目，覆盖植树、打扫、放风筝、家务、雨天互助和阅读 6 类原创矢量场景，同一场景类型中每道题的地点与事件组合均不重复；人物、时间、地点、天气、事件和配色会自动变化。144 道题同时支持范文学习（五要素与带拼音范文）、一句话启蒙（选择题与句式填空）、六要素提高（双图、起因经过结果与小练笔）三种模式，图内直接标注人物姓名、时间、地点、天气和事件，不包含账号、二维码、时钟、日历或水印，支持写话方格、横线和随机换题。
- **英语书写生成器**：字母书写、高频词、颜色词、日常短句和自定义内容共 5 个页面；字母书写卡片可切换大写与小写，使用标准四线三格并支持多遍描红。
- **打印模板**：提供田字格、拼音田字格、方格作文纸、英语四线三格、横线纸、点阵纸、空白纸、康奈尔笔记、错题整理本和读书笔记共 10 种纸面；各模板采用对应尺寸与默认参数，并按页面可用高度自动计算行列，使网格、线条和分区铺满整页。支持 17 套模板主题、7 个背景色卡与自定义背景；主题只切换线条、页眉和标签颜色，背景可独立搭配。页面边框支持简约、圆角、虚线、点线、双线 5 种装饰样式，可单独显示四条边线，选择内容区或纸张边缘作用范围，并设置内缩距离、装饰线颜色和粗细；同时支持模板间距、页边距、左右两栏、水印和页码开关，以及 A4 与 32 开小册子两种版式及单双面、封面设置。
- **A4 实时预览**：自动按 A4 纵向分页，可直接打印，或在浏览器打印窗口中另存为 PDF。
- **字体大小与粗细调节**：数学、语文和英语生成器提供 60%–200% 字号滑块，以及常规、中等、加粗三种字重；屏幕预览、打印内容、小册子和历史恢复会保持相同设置。打印模板使用固定排版。
- **插图标签同步调节**：看图写话图片内的人物姓名、时间、地点、天气和事件标签会跟随字号与字重设置，标签卡片自动缩放并保持图文不重叠。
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

### 账号与同步（可选）

账号功能需要后端服务，启用后可以多人档案隔离（同一台电脑各自账号）和跨设备同步（不同设备登录同一账号看到同一份记录）。

未部署后端时（`start.cmd`、`node server.js`、静态托管），网站照常可用，记录只保存在本机浏览器，也不会出现登录拦截。

本地同时启动后端与前端：

```powershell
# 终端 1：账号服务（Node 22.5+，使用内置 node:sqlite，零 npm 依赖）
npm run start:api

# 终端 2：静态服务，把 /api 反代到上面的账号服务
$env:API_ORIGIN="http://127.0.0.1:3000"
node server.js
```

然后访问 <http://127.0.0.1:8080>。账号数据默认写入项目下的 `data/xiaoyin.db`。

**访问控制**：检测到账号服务时，未登录可以浏览首页、科目列表和账号页，但不能进入生成器出题、不能保存或打印、不能查看记录。

### 使用 Docker 容器运行

Windows 和 macOS 需要先安装并启动 [Docker Desktop](https://www.docker.com/products/docker-desktop/)；Linux 需要安装 Docker Engine 和 Compose 插件。基础镜像使用 `nginxinc/nginx-unprivileged:1.27-alpine`，默认从官方 `ghcr.io` 拉取并固定了 digest（`sha256:e234d4f7…`），不依赖 Docker Hub；容器内部端口为 `8080`。

如果访问 `ghcr.io` 较慢，可以改用 GHCR 南京大学镜像站构建（镜像站上同一 tag 的 digest 与官方一致）：

```powershell
docker compose build --build-arg REGISTRY=ghcr.nju.edu.cn
docker compose up -d
```

在项目目录运行：

```powershell
docker compose up -d --build
```

然后访问 <http://localhost:8080>。容器端口默认只绑定本机回环地址 `127.0.0.1`，局域网内其他设备无法直接访问；如需让其他设备访问，在项目目录新建 `.env` 写入 `XIAOYIN_BIND=0.0.0.0` 后重新 `docker compose up -d`，并注意由此带来的暴露风险（`.env` 不受版本控制，用压缩包覆盖部署也不会被冲掉）。查看日志和停止容器：

```powershell
docker compose logs -f
docker compose down
```

如果不使用 Compose，也可以直接构建并运行：

```powershell
docker build -t xiaoyin-practice .
docker run -d --name xiaoyin-practice --restart unless-stopped -p 127.0.0.1:8080:8080 xiaoyin-practice
```

停止并删除该容器：

```powershell
docker rm -f xiaoyin-practice
```

如果 `8080` 端口已被本机启动脚本占用，可以改用其他端口：

```powershell
$env:XIAOYIN_PORT=8090
docker compose up -d --build
```

更新代码后重新构建并替换容器：

```powershell
git pull
docker compose up -d --build
```

容器只提供静态文件，不保存用户数据；练习记录仍保存在访问者自己的浏览器 `localStorage` 中。

启用账号功能后（`compose.yaml` 默认包含 `api` 服务），记录改为保存在账号中，跨设备登录可见。账号数据存放在 Docker 卷 `xiaoyin-data`，备份方式：

```powershell
docker compose stop api
docker run --rm -v xiaoyin-data:/data -v ${PWD}:/backup alpine tar czf /backup/xiaoyin-data.tar.gz -C /data .
docker compose start api
```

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

账号功能的端到端测试（访问控制、注册登录、记录隔离、本机记录迁移、跨设备同步）需要先启动后端与前端：

```powershell
npm run start:api                                   # 终端 1
$env:API_ORIGIN="http://127.0.0.1:3000"; node server.js   # 终端 2
$env:TEST_URL="http://127.0.0.1:8080"; npm run test:auth
```

## 项目结构

```text
README.md                  中英文项目说明（同页切换）
index.html                 页面外壳与无障碍导航
assets/styles.css          首页、工作台、A4 纸张和打印样式
src/generators.js          数学、语文、英语与模板数据生成逻辑
src/app.js                 路由、界面渲染、实时预览、打印与本地历史
server.js                  零依赖静态文件服务器
server.ps1                 Windows 自带 PowerShell 本地静态服务器
server/api.js              账号与历史记录 API（node:sqlite，零 npm 依赖）
Dockerfile.api             账号服务容器镜像
src/auth.js                前端认证与云端记录接口封装
Dockerfile / compose.yaml  容器镜像与一键启动配置
nginx.conf                 Nginx 静态服务、压缩与安全响应头配置
.dockerignore              容器构建时排除测试和开发文件
tests/generators.test.mjs  生成逻辑单元测试
tests/browser-smoke.mjs    无头 Edge 端到端冒烟测试
tests/auth-smoke.mjs       账号功能端到端测试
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

---

<a id="english"></a>

# Xiaoyin Practice

[简体中文](#zh) | **English**

A zero-dependency, offline-capable worksheet generator inspired by [DaYin.page](https://www.dayin.page/). It provides arithmetic practice, Chinese character copybooks, English handwriting sheets, and common printable templates for preschool and primary school learners.

This is an independent implementation. It does not use the reference website's source code, logo, images, or paid content, and it does not copy its brand name.

## Features

- **Math worksheet generator**: seven pages for addition/subtraction, chained addition/subtraction, time-unit conversion, clock reading, multiplication, division, and grade-one word problems. Supports ranges of 10/20/50/100, carry and borrow rules, 10–200 questions, 2–8 columns, 4–25 rows, automatic layout for question count and large fonts, multiplication/division factor limits, and answer keys. Grade-one word problems cover 18 categories—queues, planting, age, intervals, multiples, inclusion-exclusion, surplus/shortage, sum/difference, payments, groceries, stairs, cutting rope, overlap, return trips, halves, chickens and rabbits, cow-and-grass, and digit arrangements—plus a mixed mode that randomly combines all categories, with several contexts per category and no repeated prompts on the same page; an optional diagram mode adds a matching visual model when answers are shown, and toggling answers or diagrams keeps the same layout in both one-column and two-column modes.
- **Time practice**: basic and compound conversions between days, hours, minutes, and seconds, plus printable analog-clock exercises using whole hours, half hours, five-minute intervals, or any minute.
- **Chinese practice generator**: eight independent pages cover basic characters, nature and seasons, numbers and directions, common two-character words, pinyin-to-character writing, custom pinyin-to-character writing, grade-one picture-based writing, and custom copybooks. Copybook pages support Tianzi, Mi, and square grids, “character | pinyin | word” entries, tracing cells, pinyin, and example words. Pinyin-writing pages use fixed 14×14 mm Tianzi squares and 8×14 mm pinyin bars, filling A4 pages with 13×11 grids and 32K booklets with 8×7 grids plus blank slots; Mi and square modes fill rows, while the parentheses mode shows six items per row with fixed height—18 mm on A4 and 13 mm in booklets—independent of font size; rows reduce when needed, and the 10–24 mm selector changes only the writing width. Custom input updates the preview immediately and accepts character-pinyin-hint, character plus pinyin, characters only, or pinyin only; spaces in pinyin-only input advance to the next answer row, and accented, numbered, or common unaccented pinyin receives automatic tone restoration, including 32K booklet output.
- **32K exercise-book booklets**: every Chinese worksheet can switch to a 130×185 mm booklet layout with only real content displayed and an optional cover. Single-sided printing automatically creates either two practice pages without a cover or a cover plus one practice page; double-sided printing creates either four practice pages without a cover or a cover plus three practice pages. Picture writing generates the matching number of random exercises, while copybooks distribute their rows evenly. Invisible blank slots are used only when required by binding. Pages are imposed on landscape A4 spreads for double-sided folding or single-sided trimming and stacking.
- **Grade-one picture writing**: 144 deduplicated prompts across six original vector scene families—planting, cleaning, kite flying, housework, rainy-day help, and reading—with a unique place-and-event combination within each scene family, plus varied characters, time, weather, and colors. All 144 prompts support all three modes: model study with five elements and pinyin text, one-sentence introduction with multiple-choice elements and a sentence frame, and six-element development with two sequential pictures, cause/process/result prompts, and extended writing. Readable in-picture labels cover character names, time, place, weather, and event, without account names, QR codes, clocks, calendars, or watermarks. Square and line writing areas are supported, and scenes can be regenerated randomly.
- **English handwriting generator**: five pages for letter writing, high-frequency words, color words, daily sentences, and custom content; the letter-writing card switches between uppercase and lowercase on standard four-line handwriting guides with multiple tracing repetitions.
- **Printable templates**: Ten paper types cover Tianzi grids, pinyin-Tianzi grids, composition grids, English four-line paper, ruled paper, dot grid paper, blank paper, Cornell notes, mistake review sheets, and reading notes. Each type uses its own default dimensions and automatically calculates rows and columns so grids, rules, and sections fill the usable page. Seventeen theme presets change only rules, headers, and labels, while seven background swatches and a custom picker set the paper background independently. Page frames offer simple, rounded, dashed, dotted, and double styles with independent top/right/bottom/left sides, content or page-edge scope, inset, decoration color, and thickness. Line style/thickness, template spacing, margins, one/two-column layouts, watermarks, and page-number visibility remain configurable in A4 and 32K booklet layouts with single/double-sided printing and an optional cover.
- **Live A4 preview**: automatically paginates in portrait A4 format and supports direct printing or saving as PDF through the browser print dialog.
- **Font size and weight controls**: math, Chinese, and English generators include a 60%–200% font-size slider and regular, medium, and bold weight options. Screen previews, printed pages, booklets, and restored history entries keep the same settings; printable templates use fixed typography.
- **Scalable in-picture labels**: character names, time, place, weather, and event labels inside picture-writing scenes follow the selected font size and weight, with pill cards resizing and repositioning automatically.
- **Local history**: the 30 most recent configurations are stored in browser `localStorage` and can be restored or deleted without an account.
- **Responsive interface**: the desktop layout combines a settings panel with a paper preview, while mobile devices switch to a vertical layout.

The website does not load third-party fonts, analytics, advertisements, or CDN assets. Every page and generated question runs locally in the browser.

## Getting Started

On Windows, neither Node.js nor any additional runtime is required. The launcher uses the built-in Windows PowerShell to serve the static website locally.

Double-click `start.cmd`. It starts the local server and opens the website in your default browser. You can also run it from Command Prompt:

```bat
start.cmd
```

Then open <http://127.0.0.1:8080>. To use a different port:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File server.ps1 -Port 8090
```

An optional Node.js static server is also included. If Node.js 20 or newer is installed, run `node server.js`; this is mainly intended for cross-platform development and automated testing.

### Run with Docker

On Windows and macOS, install and start [Docker Desktop](https://www.docker.com/products/docker-desktop/) first. On Linux, install Docker Engine and the Compose plugin. The base image is `nginxinc/nginx-unprivileged:1.27-alpine`, pulled from the official `ghcr.io` by default and pinned to a digest (`sha256:e234d4f7…`), so Docker Hub is not required; the container listens on internal port `8080`.

If `ghcr.io` is slow to reach, build through the Nanjing University GHCR mirror instead (the digest for the same tag matches the official one):

```powershell
docker compose build --build-arg REGISTRY=ghcr.nju.edu.cn
docker compose up -d
```

From the project directory, run:

```powershell
docker compose up -d --build
```

Then open <http://localhost:8080>. The container port is bound to the loopback address `127.0.0.1` by default, so other devices on the local network cannot reach it directly; for LAN access create a `.env` file in the project directory containing `XIAOYIN_BIND=0.0.0.0` and run `docker compose up -d` again, and be aware of the exposure that brings (`.env` is not version controlled, so deploying by extracting an archive over the directory will not overwrite it). View logs or stop the container with:

```powershell
docker compose logs -f
docker compose down
```

You can also run the container without Compose:

```powershell
docker build -t xiaoyin-practice .
docker run -d --name xiaoyin-practice --restart unless-stopped -p 127.0.0.1:8080:8080 xiaoyin-practice
```

Stop and remove that container with:

```powershell
docker rm -f xiaoyin-practice
```

If port `8080` is already used by the local launcher, choose another port:

```powershell
$env:XIAOYIN_PORT=8090
docker compose up -d --build
```

After updating the source code, rebuild and replace the container:

```powershell
git pull
docker compose up -d --build
```

The container serves static files only and does not store user data. Worksheet history remains in each visitor's browser `localStorage`.

The static files `index.html`, `assets/`, and `src/` can also be deployed to any static hosting service, including GitHub Pages, Cloudflare Pages, and Netlify. The application uses hash-based routing, so no additional rewrite rules are required.

## Usage

1. Choose Math, Chinese, English, or Blank Templates from the home page.
2. Adjust worksheet or layout settings on the left; the A4 page on the right updates immediately.
3. Click **Print / Save as PDF**. Select a physical printer to print, or choose “Save as PDF” in the browser print dialog.
4. Click **Save to My History** to keep the current configuration. Worksheet content is never uploaded to a server.

In private browsing mode or when local storage is disabled, history may only remain available in the current tab.

## Testing

Automated tests require Node.js 20 or newer only during development. Run the generator unit tests with:

```powershell
node --test
```

On Windows with Microsoft Edge installed, you can also run the real-browser smoke test. It launches a temporary headless browser and verifies parameter updates, saving and restoring, template switching, PDF printing, and the 390px mobile layout. Start the website with `start.cmd` or `node server.js` first:

```powershell
node tests/browser-smoke.mjs
```

If Edge is installed in a non-default location, set `EDGE_PATH` to its executable path.

## Project Structure

```text
README.md                  Chinese and English documentation (in-page switch)
index.html                 Page shell and accessible navigation
assets/styles.css          Landing page, studio, A4 paper, and print styles
src/generators.js          Math, Chinese, English, and template data generation
src/app.js                 Routing, rendering, live preview, printing, and local history
server.js                  Zero-dependency static file server for Node.js
server.ps1                 Local static server powered by built-in Windows PowerShell
Dockerfile / compose.yaml  Container image and one-command launch configuration
nginx.conf                 Nginx static serving, compression, and security headers
.dockerignore              Files excluded from the container build context
tests/generators.test.mjs  Generator unit tests
tests/browser-smoke.mjs    End-to-end smoke test using headless Edge
start.cmd                  One-click Windows launcher
```

## Related Open-Source Projects on GitHub

The information below was collected through GitHub's public API on 2026-12-28. Refer to each repository for its current features and license terms.

| Project | Language | Stars at search time | License | Best use |
| --- | --- | ---: | --- | --- |
| [januschung/math-worksheet-generator](https://github.com/januschung/math-worksheet-generator) | Python | 545 | GPL-2.0 | Addition, subtraction, multiplication, and division worksheets with answer sheets; the most established math-focused option |
| [lucivpav/cwg](https://github.com/lucivpav/cwg) | Python | 95 | GPL-3.0 | Chinese worksheet generation |
| [lewdev/hw-gen](https://github.com/lewdev/hw-gen) | JavaScript | 30 | MIT | Random printable math homework in the browser |
| [rickytan/HanZiFun](https://github.com/rickytan/HanZiFun) | JavaScript | 19 | Not declared | Offline Chinese handwriting workbook generation; closely aligned in purpose, but commercial use or redistribution requires confirming permission |
| [jmablog/simple-worksheets-generator](https://github.com/jmablog/simple-worksheets-generator) | HTML / Quarto | 15 | MIT | Generate Word, HTML, and PDF worksheet templates from Markdown |
| [januschung/asian-character-worksheet-generator](https://github.com/januschung/asian-character-worksheet-generator) | Python | 9 | GPL-3.0 | Grid-based writing practice for Chinese and other Asian characters |

No single open-source project covers the complete combination of math, Chinese, English, blank templates, local history, and a full A4 workspace. For math worksheets alone, try `januschung/math-worksheet-generator` first. For Chinese copybooks alone, review `HanZiFun` and its licensing terms. For a ready-to-use all-in-one website, use this project.

Note: the public pages of `dayin.page` do not provide a verifiable source-code license or an official source repository, so its production frontend files should not be treated as freely reusable open-source code. This project uses independently written code, an original interface, and original embedded graphics.

## License

This project is licensed under the [PolyForm Noncommercial License 1.0.0](LICENSE), and **commercial use is prohibited**.

- Personal study, research, experimentation, education, charitable work, and other noncommercial purposes are permitted.
- Changes and distribution are permitted for noncommercial purposes, provided the license and `Required Notice` are retained.
- Use in commercial products, paid services, for-profit distribution, or any other commercial activity is not permitted.

This is a source-available license, not an OSI-approved open-source license. Rights already granted to recipients of older copies under the previous MIT License are not automatically revoked by this change; the current and future versions are governed by PolyForm Noncommercial 1.0.0.
