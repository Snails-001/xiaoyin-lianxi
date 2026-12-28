# Xiaoyin Practice

[简体中文](README.md) | **English**

A zero-dependency, offline-capable worksheet generator inspired by [DaYin.page](https://www.dayin.page/). It provides arithmetic practice, Chinese character copybooks, English handwriting sheets, and common printable templates for preschool and primary school learners.

This is an independent implementation. It does not use the reference website's source code, logo, images, or paid content, and it does not copy its brand name.

## Features

- **Math worksheet generator**: addition, subtraction, chained addition, chained subtraction, mixed addition and subtraction, multiplication, and division within multiplication tables. Supports ranges of 10/20/50/100, carry and borrow rules, 20–200 questions, 2–8 columns, 4–20 rows, multiplication/division factor limits, and answer keys.
- **Chinese copybook generator**: Tianzi grids, Mi grids, and square grids, with preset character sets, custom “character | pinyin | word” entries, tracing cells, pinyin, example words, and pagination.
- **English handwriting generator**: uppercase letters, lowercase letters, high-frequency words, color words, daily sentences, or custom content, laid out on standard four-line handwriting guides with multiple tracing repetitions.
- **Printable templates**: Tianzi practice paper, square composition paper, English four-line paper, Cornell notes, mistake review sheets, and reading notes.
- **Live A4 preview**: automatically paginates in portrait A4 format and supports direct printing or saving as PDF through the browser print dialog.
- **Font size control**: every generator includes an 80%–140% font-size slider. Screen previews, printed output, and restored history entries keep the same scale.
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
README.md                  Chinese documentation
README_EN.md               English documentation
index.html                 Page shell and accessible navigation
assets/styles.css          Landing page, studio, A4 paper, and print styles
src/generators.js          Math, Chinese, English, and template data generation
src/app.js                 Routing, rendering, live preview, printing, and local history
server.js                  Zero-dependency static file server for Node.js
server.ps1                 Local static server powered by built-in Windows PowerShell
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
