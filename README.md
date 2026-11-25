# PaperLens

**论文图文与公式关系探索工作台 · A workspace for reading papers and exploring figures and equations**

[中文](#中文) · [English](#english) · [在线体验 / Live demo](https://paperlens-4sr9voiwami.qoder.website/)

![PaperLens 界面：左侧文献库、中间 PDF 阅读区和右侧图表预览 / PaperLens with its library, PDF reader, and figure preview](docs/readme/01-reading-workspace.png)

## 中文

PaperLens 把 PDF 阅读、图表引用、公式关系和视觉检查放在同一个浏览器工作台里。读到图号时可以在侧边查看图表，遇到公式时可以沿着符号和引用找出处，读不清的图可以直接送入视觉实验室。

### 快速体验

1. 打开内置的 HORP 示例，也可以点击「导入论文」或拖入自己的 PDF。
2. 在示例第 3 页点击正文中的 `Fig. 1`，在右侧预览原图。固定 Figure 1 和 Figure 2 后可并排比较。
3. 到第 4 页点击式 (7) 打开公式地图，选择一个相关节点，再用「查看原文」返回对应位置。
4. 回到图表预览，点「视觉分析」。拖动分割线、取样颜色，再导出 PNG 检查报告。

### 文献库与 PDF 阅读

- **管理本地文献。** 导入、搜索、重开和删除 PDF。左侧显示当前论文、最近阅读和进度，右上角「当前论文」可查看标题、作者及可用的来源信息。
- **导航与缩放。** 连续滚动、上一页或下一页、按页码跳转、调整缩放并重置到适应宽度。示例自带章节大纲，点击条目可定位原文。
- **全文搜索。** 点工具栏「搜索原文」或按 `Ctrl+F`，输入关键词后在命中结果间切换。可提取的文本层支持选择及复制。
- **调整阅读布局。** 可以收起文献栏或阅读助手。桌面端可拖动助手分隔线调整宽度，手机端通过图标打开侧栏。

![PDF 全文检索、高亮命中和章节大纲](docs/readme/07-pdf-search-outline.png)

<details>
<summary>查看手机阅读界面</summary>

![手机上的 PDF 阅读区和紧凑工具栏](docs/readme/14-mobile-reader.png)

</details>

### 原文摘录与阅读笔记

选中 PDF 里的文字可收藏摘录或追加笔记，也可以通过工具栏给当前页面添加笔记。右侧「标注」列出这篇论文的记录，点击页码回到原文，或删除不再需要的标注。

![原文摘录和带页码的阅读笔记](docs/readme/08-reading-notes.png)

### 图文联动 · FigureBridge

- **正文与图表互相定位。** 点击识别出的 Figure 或 Table 引用，右侧显示实际的 PDF 裁剪图，正文停在原处。图表索引可快速切换，图卡页码可跳至图表所在区域，「查看引用」可返回提到它的位置。
- **检查图表细节。** 在图卡中查看说明、展开可用的原文图注、放大缩小，或全屏查看。
- **固定与比较。** 固定常看的图表，可按标签切换，也可以挑选两项并排或上下比较，各自单独缩放。
- **手动框选。** 自动定位偏差时，在 PDF 中拖出区域，检查裁剪预览，填写图表编号和说明并保存。之后点击该编号会使用新的区域。

![点击正文中的图号后，原文和对应图表同屏显示](docs/readme/02-figure-link.png)

<details>
<summary>查看多图比较和手动框选</summary>

![固定 Figure 1 和 Figure 2 后并排比较](docs/readme/03-figure-comparison.png)

![手动框选后的图表裁剪预览与绑定](docs/readme/09-figure-binding.png)

</details>

### 公式关系地图 · FormulaMap

- **探索关系图。** 通过搜索、公式列表或点选节点定位公式。画布支持平移、缩放、拖动节点和自动布局。符号、定义及共享关系可单独开关，图例区分显式引用、包含符号、共享符号和手动关联。
- **检查节点详情。** 公式卡显示数学排版、相关符号、引用与被引用的条目、关联图表及可用的原文位置。可以展开或复制 LaTeX。符号详情列出定义和出现过该符号的公式。
- **录入和维护公式。** 手动添加、编辑或删除公式，也可以导入 `.tex` 文件或批量粘贴 LaTeX。可填写编号、名称、标签、说明和 PDF 页码，并预览 KaTeX 渲染效果。导入支持 `equation`、`align`、`gather` 和常见陈列公式，使用 `\label`、`\ref`、`\eqref` 建立可识别的引用。
- **补充定义和手动关联。** 添加或编辑符号说明，也能给两个公式建立有方向、带说明的关联。共享符号代表两处使用了同一符号，推导关系需根据论文原文判断。
- **连接公式与原文。** 从已识别或绑定的 PDF 公式位置打开地图。点「查看原文」定位并高亮公式。如果跳转不准，可给节点指定页码或在 PDF 中重新框选区域。节点中的已关联图表也可以回到阅读区查看。

![式 (11) 的公式渲染、符号及引向式 (3) 和式 (7) 的关系](docs/readme/04-formula-map.png)

<details>
<summary>查看公式编辑、符号定义及返回原文</summary>

![公式编辑器中的页码、标签与 KaTeX 预览](docs/readme/10-formula-editor.png)

![折扣因子的定义和使用该符号的公式](docs/readme/11-symbol-definitions.png)

![从公式地图返回原文，并高亮 PDF 中的式 (7)](docs/readme/05-formula-source.png)

</details>

### 图表视觉实验室 · ContrastCraft

- **打开或导入图像。** 从论文图卡进入视觉分析，也可上传或拖入 PNG、JPEG、WebP、GIF、AVIF 或 BMP。来自论文的图表可一键返回阅读区。
- **模拟和对照。** 支持原色、灰度、红色、绿色及蓝黄色觉差异模拟。可用分割滑块、并排、原图或模拟图视图，并调整画面缩放。
- **颜色取样和对比度。** 可使用吸管取前景或背景的像素，也可通过颜色选择器指定。面板显示取样颜色的 HEX、RGB，按 WCAG 相对亮度计算对比度，并分别检查普通文字、大文字的 AA 与 AAA 阈值及非文本元素阈值。结果适用于选中的颜色对。
- **调整和标记。** 调整亮度、饱和度和对比度，或按容差替换相近颜色，可应用到整张图片或框选区域。可把难辨认的文字、相近的曲线、难对应的图例或依赖颜色的信息框起来，查看相应改进建议。
- **生成与重下载报告。** 导出包含原图、模拟或调整图、颜色对比结果和问题标记的 PNG。报告保存在当前论文的「记录」中，可再次下载。

![将原图与灰度模拟放在同一画面，并查看颜色取样和 WCAG 判定](docs/readme/06-visual-lab.png)

<details>
<summary>查看局部调整和报告记录</summary>

![局部亮度调整和近似颜色替换工具](docs/readme/12-image-adjustments.png)

![图表上的问题标记和已导出的报告记录](docs/readme/13-report-history.png)

</details>

### 本地数据

导入的 PDF 和图像由当前浏览器处理。IndexedDB 保存 PDF、阅读进度、图表绑定和固定状态、标注、公式关系及导出的报告。localStorage 保存当前论文和界面偏好。在同一浏览器、同一站点地址重新打开即可继续阅读。

### 本地运行、构建与测试

使用 Node.js 20.19+（20.x）或 22.12+。运行 TypeScript 单元测试请使用 Node.js 22.12+。

```bash
npm ci
npm run dev
```

打开终端显示的本地地址。构建和测试命令如下。

```bash
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

`npm run build` 输出 `dist/`，其中包含 PDF.js Worker、字符映射、字体资源和示例。可用 `npm run preview` 预览，也可以将 `dist/` 部署到静态托管服务，通过 HTTP(S) 访问。

### 技术与示例

| 模块 | 技术和入口 |
| --- | --- |
| 界面与构建 | React、TypeScript、Tailwind CSS、Vite |
| PDF 渲染、文本层与图表裁剪 | PDF.js、Canvas · [src/pdf.ts](src/pdf.ts)、[src/Reader.tsx](src/Reader.tsx) |
| 公式解析、渲染与关系图 | KaTeX、React Flow · [src/latex.ts](src/latex.ts)、[src/FormulaMap.tsx](src/FormulaMap.tsx) |
| 色觉模拟、对比度与报告 | Canvas、线性 sRGB · [src/VisualLab.tsx](src/VisualLab.tsx)、[src/visualMath.ts](src/visualMath.ts) |
| 本地数据 | IndexedDB、localStorage · [src/storage.ts](src/storage.ts) |

图表识别依赖可提取的文本和常见图注布局。扫描件可浏览和手动框选，全文搜索需要文本层。复杂的 LaTeX 宏可在展开后导入。色觉模拟用于比较图像在不同条件下的可辨识度。 [W3C 相对亮度计算](https://www.w3.org/WAI/WCAG21/Understanding/relative-luminance.html) · [色觉模拟模型](https://doi.org/10.1109/TVCG.2009.113)

内置示例使用 Qinglong Chen 和 Fei Zhu 的 HORP 论文。示例包含 7 张图、1 张表、9 条公式及 13 个符号定义。`public/demo-paper.pdf` 首页载有 IEEE 再分发许可说明，公开分发示例 PDF 或相关素材前请核实对应权限。 [论文 DOI](https://doi.org/10.1109/TNNLS.2026.3670947)

## English

PaperLens brings PDF reading, figure references, equation relationships, and visual checks into one browser workspace. Open a cited figure next to its paragraph, trace a formula back to its source, or inspect a figure that is difficult to read.

### Quick tour

1. Open the built-in HORP paper or import your own PDF.
2. On page 3 of the sample, click `Fig. 1` to preview the figure. Pin Figure 1 and Figure 2 to compare them side by side.
3. On page 4, click equation (7) to explore the graph, then use **View original** to return to the PDF.
4. From a figure preview, open **Visual analysis**. Drag the comparison divider, sample colors, and export a PNG report.

### Library and PDF reader

- **Manage local papers.** Import, search, reopen, and remove PDFs. The library shows the active paper, recent reading, and progress. Open the paper information from the top bar to see the title, authors, and available source details.
- **Navigate and zoom.** Scroll continuously, move between pages, enter a page number, change zoom, and reset to fit width. The sample includes a clickable section outline.
- **Find and select text.** Use the toolbar search or `Ctrl+F` to locate a term and step through highlighted results. Select and copy text from PDFs with an extractable text layer.
- **Make room for reading.** Collapse the library or reading assistant. On desktop, drag the assistant divider to resize it. On mobile, the side panels open from icons.

![PDF search highlights and the section outline](docs/readme/07-pdf-search-outline.png)

<details>
<summary>Mobile reader</summary>

![The PDF reader and compact toolbar on mobile](docs/readme/14-mobile-reader.png)

</details>

### Quotes and notes

Select PDF text to save a quote or add a note. The toolbar also lets you attach a note to the current page. Open **Notes** in the reading assistant to return to a saved location or remove a note.

![A saved quote and page-linked reading note](docs/readme/08-reading-notes.png)

### FigureBridge

- **Follow citations in either direction.** Click a recognized Figure or Table reference to see a crop of the PDF in the side panel while staying on the original paragraph. Use the index to switch figures, the page badge to open the figure in the PDF, or **View references** to return to places that cite it.
- **Inspect the figure.** Read its caption, expand the original caption where available, change the image zoom, or open the full-size preview.
- **Pin and compare.** Keep frequently used figures as tabs, or choose two to compare side by side or vertically. Each preview has its own zoom controls.
- **Bind a region manually.** If automatic detection misses a figure, draw a rectangle in the PDF, inspect the crop, and save it with a figure or table number and caption. Future clicks on that reference open the saved crop.

![A cited figure appears next to the PDF paragraph that references it](docs/readme/02-figure-link.png)

<details>
<summary>Pinned comparisons and manual crops</summary>

![Two pinned figures shown side by side](docs/readme/03-figure-comparison.png)

![PDF region preview with figure binding controls](docs/readme/09-figure-binding.png)

</details>

### FormulaMap

- **Explore the graph.** Find a formula through search or the formula list, or select a node on the canvas. Pan, zoom, drag nodes, and reset the layout. Toggle symbols, definitions, and shared-symbol edges. The legend identifies explicit references, symbol membership, shared symbols, and manual relations.
- **Inspect a node.** Formula details show rendered math, symbols, incoming and outgoing references, related figures, and available PDF locations. Expand or copy the original LaTeX. Symbol details show its definition and the formulas that use it.
- **Add and edit formulas.** Create, update, and remove individual entries, import a `.tex` file, or paste LaTeX in bulk. Set the number, title, label, description, and PDF page while previewing the KaTeX output. The importer handles `equation`, `align`, `gather`, and common display-math blocks. It reads `\label`, `\ref`, and `\eqref` links.
- **Add definitions and relations.** Write or edit symbol definitions and add labeled, directional edges between formulas. A shared symbol tells you where it occurs in more than one expression. Use the source text to assess whether the formulas depend on each other.
- **Navigate between formulas and the PDF.** Open the map from an identified or bound equation, or return through **View original** to highlight its source. Set a page or rebind a precise PDF region when needed. A supported figure reference in the node details can take you back to its preview.

![Equation 11 with rendered math, symbol nodes, and references to equations 3 and 7](docs/readme/04-formula-map.png)

<details>
<summary>Formula editor, symbol definitions, and PDF source</summary>

![Equation editor with a PDF page, label, and KaTeX preview](docs/readme/10-formula-editor.png)

![Discount factor definition and its related equations](docs/readme/11-symbol-definitions.png)

![Equation 7 highlighted at its location in the source PDF](docs/readme/05-formula-source.png)

</details>

### ContrastCraft

- **Open or import an image.** Start with a figure cropped from a paper, or upload or drop a PNG, JPEG, WebP, GIF, AVIF, or BMP. For a paper figure, use **Back to paper** to return to the reader.
- **Simulate and compare.** Switch between original colors, grayscale, and protan, deutan, or tritan simulations. Use a comparison divider, side-by-side view, or either image alone. Zoom when you need to inspect a detail.
- **Sample colors and check contrast.** Pick foreground and background pixels with the eyedropper, or set them in the color picker. The inspector shows HEX and RGB for the sampled pixel and calculates the WCAG relative-luminance contrast ratio. It compares the selected pair against AA and AAA thresholds for normal and large text, plus the non-text threshold.
- **Adjust and mark.** Change brightness, saturation, or contrast and replace nearby colors using a tolerance setting. Apply adjustments to the full image or a selected region. Mark hard-to-read text, similar line colors, unclear legends, or color-only cues and see suggestions for the marked issue.
- **Export and revisit reports.** Download a PNG with the original and processed figures, contrast results, and marked issues. The report stays in that paper’s history so you can download it again.

![Original and simulated figure views with pixel sampling and WCAG contrast results](docs/readme/06-visual-lab.png)

<details>
<summary>Region adjustments and report history</summary>

![Regional brightness adjustment and color replacement controls](docs/readme/12-image-adjustments.png)

![A marked issue and an exported report in the paper history](docs/readme/13-report-history.png)

</details>

### Local data

Imported PDFs and images are processed in the browser. IndexedDB stores PDFs, reading progress, figure bindings and pins, annotations, formula relationships, and exported reports. localStorage keeps the selected paper and interface preferences. Reopen the same site in the same browser to continue where you left off.

### Run, build, and test

Use Node.js 20.19+ (20.x) or 22.12+. Running the TypeScript unit tests requires Node.js 22.12+.

```bash
npm ci
npm run dev
```

Open the local address printed by Vite. Build and test with the following commands.

```bash
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

The production build in `dist/` includes the PDF.js worker, character maps, font assets, and the sample. Run `npm run preview` to preview it or deploy `dist/` to a static host over HTTP(S).

### Implementation and sample paper

| Area | Technology and entry points |
| --- | --- |
| Interface and build | React, TypeScript, Tailwind CSS, and Vite |
| PDF rendering, text layer, and crops | PDF.js and Canvas · [src/pdf.ts](src/pdf.ts), [src/Reader.tsx](src/Reader.tsx) |
| Equation parsing, rendering, and graph | KaTeX and React Flow · [src/latex.ts](src/latex.ts), [src/FormulaMap.tsx](src/FormulaMap.tsx) |
| Vision simulation, contrast, and reports | Canvas and linear sRGB · [src/VisualLab.tsx](src/VisualLab.tsx), [src/visualMath.ts](src/visualMath.ts) |
| Local data | IndexedDB and localStorage · [src/storage.ts](src/storage.ts) |

Automatic figure detection relies on text extraction and common caption layouts. Scanned papers can be read and cropped manually. Full-text search requires a text layer. Expand complex LaTeX macros before import. The vision simulations help compare how distinguishable image elements are under different conditions. [W3C relative luminance](https://www.w3.org/WAI/WCAG21/Understanding/relative-luminance.html) · [Color vision simulation model](https://doi.org/10.1109/TVCG.2009.113)

The built-in HORP sample is from the paper by Qinglong Chen and Fei Zhu. It includes 7 figures, 1 table, 9 equations, and 13 symbol definitions. See the IEEE redistribution notice on the first page of `public/demo-paper.pdf` before publicly distributing the sample PDF or related material. [Paper DOI](https://doi.org/10.1109/TNNLS.2026.3670947)
