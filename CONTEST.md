# 【StudyHack】PaperLens — 论文图文与公式关系探索工作台

大家好，我是 **[姓名或昵称]**，来自 **[学校 / 院系 / 专业]**。我报名了 2026 Qoder 高校创造力大赛的 StudyHack（学习科研）赛道。

**Qoder Sites 作品链接**　[完成公开发布后填写]  
**Qoder 账号**　[填写账号昵称或赛事要求的账号标识]

## 为什么做 PaperLens

读论文时，我经常遇到三个具体的问题：

- 正文正在解释 Figure 2，图却在几页以后。翻到图上看一眼，再回来时要重新找到刚才那句话。
- 遇到一个符号，想知道它在哪里定义、在哪些公式里出现，以及作者明确引用了什么，需要在正文之间来回找。
- 图例颜色相似，或者文字对比度过低。凭肉眼很难说清这是哪个位置、哪两个颜色的问题。

PaperLens 围绕一篇 PDF 提供三种视图。读正文的时候可以把图表留在身边，遇到公式就打开关系地图，读不清的图还能直接送去做视觉检查。

## FigureBridge · 图文联动阅读

点击正文中的 Figure 或 Table 引用，右侧会展示从论文页面裁剪出的图表，正文停在原来的位置。可以固定多张图、并排或上下比较，也可以从图表反查正文里的引用。遇到排版复杂的 PDF，就在图表所在页拖动框选，保存编号与区域的对应关系。全文搜索、文字选择和阅读笔记也在同一工作台里。

![FigureBridge 图文联动](docs/screenshots/02-figurebridge.png)

![固定两张图表后并排比较](docs/screenshots/05-comparison.png)

## FormulaMap · 公式关系探索

从正文点击公式编号，打开由公式、符号和定义组成的可交互画布。节点详情可以查看 LaTeX、出处和原文明确给出的引用关系。也可以从空白论文手动添加公式、批量粘贴 LaTeX 或导入 `.tex`，为公式补上 PDF 锚点。共享符号是一种可探索的联系，推导依赖需要原文引用或读者确认。

![FormulaMap 公式图谱与节点详情](docs/screenshots/03-formulamap.png)

![从公式地图返回 PDF 中的式 (7)](docs/screenshots/06-equation-anchor.png)

## ContrastCraft · 图表视觉实验室

从图表卡片点击「视觉分析」，就能看原图与色觉模拟效果的滑块对比。可以取样两个像素，查看这组前景和背景颜色的 WCAG 对比度，框出难辨认的区域，然后试调颜色或标记改进方向。导出的 PNG 包含原图、模拟图、所选颜色与问题区域，报告也会随论文保存在本地。

![ContrastCraft 色觉模拟与对比度](docs/screenshots/04-contrastcraft.png)

## 一分钟体验

1. 打开站点，进入内置的 HORP 示例论文。
2. 用 Figure 1 的「查看引用」定位正文。点击绿色引用查看对应图表，再固定两张图试试比较。
3. 跳到第 4 页，点击公式 (7)。打开地图中的符号或相关公式，再用「查看原文」回到 PDF。
4. 从图表预览进入视觉实验室，拖动滑块，用吸管取样两个颜色，导出一份检查报告。

## 技术与开发过程

项目用 React、TypeScript、Vite 和 Tailwind CSS 构建。PDF.js 提供原文与文字坐标，KaTeX 和 React Flow 负责公式展示与关系探索，Canvas API 实现图像分析。IndexedDB 保存 PDF 和论文记录，localStorage 保存界面偏好。用户导入的文件留在浏览器内。

**[发布前补充实际 Qoder 使用经历]** 可以写一段具体的开发迭代，例如实际如何在 Qoder 预览这套工作台、发现并修正 PDF Worker 的静态资源路径，或者如何用 Qoder Sites 发布 `dist/` 并验证未登录访问。附一张对应的 Qoder 操作截图。

![PaperLens 默认阅读工作台](docs/screenshots/01-workspace.png)
