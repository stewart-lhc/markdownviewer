# markdownviewer.run（在线 Markdown 查看器）

免费在线 Markdown 查看器与实时编辑工作区，支持 README 文件、GitHub Flavored Markdown、Mermaid 图表、KaTeX 数学公式、AI 输出、本地文件与文件夹、Raw URL 加载、文档转换及公开分享链接。

- 规范地址：https://markdownviewer.run/zh-CN
- 英文版：https://markdownviewer.run/
- 开源仓库：https://github.com/stewart-lhc/markdownviewer
- 最新产品版本：26.1224（2026-12-24）

## 核心入口

- [在线 Markdown 工作区](https://markdownviewer.run/zh-CN/workspace) — 首页 Hero 已内嵌无左侧栏完整工作区（主题与会话隔离）；完整工作区另提供多标签持久化、双向源码/预览定位、最近关闭恢复、本地文件夹读写与 HTML/PDF 导出。
- [功能总览](https://markdownviewer.run/features) — 搭载真实 2x Retina 产品截图的交互式演示、4 主题色板切换、Paper/Night 对比滑块、GFM、Mermaid 图表与 KaTeX 公式（英文专题）。
- [使用场景](https://markdownviewer.run/use-cases) — 面向 README、AI 输出、本地 `.md` 文件与文档转换的真实截图交互工作流（英文专题）。
- [定价与 Waitlist](https://markdownviewer.run/zh-CN/pricing) — 当前免费工作区范围，以及 Share Pro 与 Converter API 早期访问 waitlist。
- [更新日志](https://markdownviewer.run/zh-CN/changelog) — 按部署日期记录已上线功能与修复。

## 专题工作流（英文页面）

- [README Viewer Online](https://markdownviewer.run/use-cases/readme-viewer)
- [AI Markdown Viewer](https://markdownviewer.run/use-cases/ai-markdown-viewer)
- [Markdown File Viewer Online](https://markdownviewer.run/use-cases/markdown-file-viewer-online)
- [Document to Markdown Converter](https://markdownviewer.run/use-cases/document-to-markdown-converter)
- [GitHub Flavored Markdown Viewer](https://markdownviewer.run/features/github-flavored-markdown-viewer)
- [Markdown Editor Online](https://markdownviewer.run/features/markdown-editor-online)
- [Mermaid Markdown Viewer](https://markdownviewer.run/features/mermaid-markdown-viewer)
- [Markdown Math Preview](https://markdownviewer.run/features/markdown-math-preview)

## 核心能力与隐私边界

- **默认本地处理**：本地 `.md`、`.markdown`、`.mdown`、`.mkd`、`.mdx`、`.txt` 文件、Chrome/Edge 桌面端本地文件夹，以及直接粘贴的 Markdown 默认仅在浏览器内处理。
- **渲染能力**：支持 GitHub Flavored Markdown（表格、任务列表、脚注、代码高亮）、Mermaid 流程图/架构图（支持缩放与灯箱查看）以及 KaTeX 行内与块级数学公式。
- **13 套阅读主题**：8 套浅色（`paper`、`primer`、`manuscript`、`sepia`、`porcelain`、`aurora`、`blueprint`、`zine`）与 5 套深色（`night`、`graphite`、`evergreen`、`terminal`、`signal`）。
- **文档转 Markdown（`/api/convert`）**：支持 `.docx`、`.pptx`、`.xlsx`、`.xls`、`.csv`、`.html`、`.htm`、`.json`、`.xml` 与文本型 `.pdf`（单文件上限 20 MB，输出上限 2,000,000 字符；不支持扫描件 OCR）。服务端临时文件在转换完成后删除，结果进入本地浏览器标签页。
- **按需服务端能力**：仅在用户主动触发时使用服务端，包括远程 URL / GitHub / Gist 导入（`/api/import`）、文档转换（`/api/convert`）、公开分享链接（`/api/share`，上限 500,000 字符，页面标记 `noindex`）以及 waitlist 提交（`/api/waitlist`）。

## 机器可读资源与政策页面

- [llms.txt](https://markdownviewer.run/llms.txt)
- [llms-full.txt](https://markdownviewer.run/llms-full.txt)
- [AGENTS.md](https://markdownviewer.run/AGENTS.md)
- [关于](https://markdownviewer.run/zh-CN/about) | [联系](https://markdownviewer.run/zh-CN/contact) | [隐私政策](https://markdownviewer.run/zh-CN/privacy) | [服务条款](https://markdownviewer.run/zh-CN/terms)
