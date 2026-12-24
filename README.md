<div align="center">

# Markdown Viewer Online

**A polished online Markdown viewer for README files, GitHub Flavored Markdown, Mermaid diagrams, KaTeX math, code blocks, AI output, local files, GitHub URLs, Gists, raw Markdown links, document-to-Markdown conversion, and stored share links.**

[![Live Website](https://img.shields.io/badge/Live-markdownviewer.run-111827?style=for-the-badge)](https://markdownviewer.run/)
[![Workspace](https://img.shields.io/badge/Open-Workspace-2563eb?style=for-the-badge)](https://markdownviewer.run/workspace)
[![License: MIT](https://img.shields.io/badge/License-MIT-16a34a?style=for-the-badge)](LICENSE)
[![Built with Next.js](https://img.shields.io/badge/Built%20with-Next.js-000000?style=for-the-badge&logo=nextdotjs)](https://nextjs.org/)

[Live Markdown Viewer](https://markdownviewer.run/) - [Open the Workspace](https://markdownviewer.run/workspace) - [Changelog](https://markdownviewer.run/changelog) - [Star the Project](https://github.com/stewart-lhc/markdownviewer)

Product update **26.1224** · Package **v0.2.0** · [Release notes](CHANGELOG.md) · [中文更新日志](https://markdownviewer.run/zh-CN/changelog)

</div>

## English

### Short Pitch

[markdownviewer.run](https://markdownviewer.run/) is a free, open-source Markdown viewer built for people who care how technical Markdown looks before it ships. Paste Markdown, drop a file, convert a document to Markdown, open a local docs folder, load a GitHub README, load a Gist, or preview a raw URL and get a clean live preview in the browser.

It is designed to be more than a plain textarea preview. Markdownviewer gives README files, AI-generated Markdown, converted DOCX/PPTX/XLSX/CSV/HTML/JSON/XML/text-heavy PDF files, specs, changelogs, Mermaid diagrams, math notes, and code-heavy documents a focused reading surface with persistent tabs, stored share links, HTML/PDF export, PWA file opening, and a local folder workspace.

### Why Developers Use It

| Need | What Markdownviewer gives you |
| --- | --- |
| Preview README.md online | Open README files before publishing to GitHub, npm, docs pages, or product sites. |
| Read AI-generated Markdown | Turn raw ChatGPT, Claude, Cursor, Copilot, or coding-agent output into a clean document. |
| Check GitHub Flavored Markdown | Review tables, task lists, links, code fences, and README-style formatting. |
| Render technical Markdown | Preview Mermaid diagrams, KaTeX math, and syntax-highlighted code blocks. |
| Open Markdown from anywhere | Load local files, local folders, pasted Markdown, GitHub content, Gists, and raw URLs. |
| Convert documents to Markdown | Turn DOCX, PPTX, spreadsheets, HTML, JSON, XML, CSV, and text-heavy PDF files into Markdown tabs. |
| Share Markdown properly | Create short stored `/share/{id}` links, then let readers open the document, edit a local copy, or use it as a template. |
| Keep docs organized | Use persistent workspace tabs, a local Continue list, folder browsing, relative Markdown links, and save-to-disk on supported browsers. |

### Edit from either side of the split view

Open the [workspace](https://markdownviewer.run/workspace) and choose **Split**. In either editor, moving the caret aligns the matching preview line at the same height. Click a paragraph, table row or line of code in the preview to move the caret back to its source. Scroll the preview to pause following. Move the caret to resume.

| In the preview | In the editor |
| --- | --- |
| Click a Mermaid flowchart node, edge or sequence message | Jump to its definition. For a named node, type inside the label to change the displayed name. Drag the diagram to pan. |
| Click a display equation | Jump inside the delimiters. The highlight covers the equation, including the limits of an integral. |
| Click inline math | Return to the formula in its paragraph. Superscripts and subscripts stay inside the line highlight. |

### Open, save and recover documents

- **Open** keeps the current tab. Choose a file, paste a document, or submit a public URL. **Blank** starts an empty editor. To paste at the cursor, use the editor’s paste command.
- **Ctrl+S** or **Cmd+S** writes back to a connected folder with permission. For other documents it downloads a Markdown copy. Keep a copy of important work outside browser storage.
- Use **Reopen** after closing a tab, or select a document in **Closed** in the sidebar. The browser retains up to ten closed documents. Restoring a folder document creates a draft without write access.
- URL loading and conversion use a server. Creating a public link uploads the current document. Anyone with the link can read it.

### Feature Highlights

- **Full embedded homepage workspace** - try Rich/Raw editing, split view, 13 isolated reading themes, typography controls, Immersive Reader, outline TOC, Mermaid SVGs, KaTeX math, export, and sharing directly inside the `/` and `/zh-CN` hero without a left sidebar.
- **Interactive real-screenshot showcases** - explore `/features`, `/use-cases`, and all eight guide pages through 24 real `1440×855` workspace screenshots, step-by-step walkthroughs, theme swatches, a Paper vs. Night comparison slider, and lightbox zoom.
- **Live Markdown preview** - edit or paste Markdown and see the rendered document update immediately.
- **Task-first landing flow** - start from preview, conversion, or sharing, then bring in a file, folder, paste, GitHub/Gist source, or raw URL without learning a separate tool.
- **README-first workflow** - built for README.md, changelogs, API docs, product notes, specs, and long-form technical writing.
- **Direct README activation** - paste Markdown, open a local README file, load the sample, or enter a raw README URL directly from the focused README viewer page, with query-informed FAQ answers and entry-point analytics.
- **GitHub Flavored Markdown support** - tables, task lists, links, fenced code blocks, and common README patterns.
- **Mermaid diagram rendering** - preview flowcharts and architecture diagrams inside Markdown.
- **KaTeX math rendering** - read inline and display formulas in technical notes.
- **Syntax-highlighted code blocks** - keep code-heavy documents readable.
- **Multiple import paths** - local files, local folders, pasted Markdown, GitHub URLs, Gists, raw Markdown URLs, and sample documents.
- **Document-to-Markdown conversion** - convert DOCX, PPTX, XLSX, XLS, CSV, HTML, JSON, XML, and text-heavy PDF files, then open the converted Markdown in a new workspace tab.
- **Local Folder Workspace** - open a local docs folder in supported desktop browsers, browse Markdown files, follow relative links, and save changes back to disk.
- **Persistent workspace tabs** - keep multiple Markdown documents open with independent source labels and restored tab state.
- **Anchored workspace navigation** - keep the tabs-sidebar control at the upper-left edge in split, editor, and preview modes, even after the sidebar is collapsed.
- **Stored share links** - generate canonical `/share/{id}` pages through `/api/share`, backed by Vercel Blob in production and a local file-store fallback in development.
- **Share growth loop** - shared pages include open, edit-copy, and use-as-template workspace actions with lightweight event tracking.
- **Local Recent and Continue** - recent shares, share copies/templates, and converted documents are kept in local browser storage and surfaced on the homepage and workspace.
- **Early-access waitlists** - collect verified email interest for future Share Pro and Converter API workflows without putting the free workspace behind a paywall.
- **Full share-page reader** - shared documents keep the logo, table of contents, typography controls, themes, font size controls, preview margin controls, and open-in-workspace behavior.
- **Immersive reading** - open workspace previews and shared documents in a book-style reader with text, typography controls, navigation, and a thin progress bar.
- **Bold workspace templates** - switch between classic reading skins and more expressive Blueprint, Zine, and Signal templates with grids, collage paper, scanlines, and export-ready HTML effects.
- **Platform-aware keyboard shortcuts** - use desktop shortcuts for workspace, reading, editor, sharing, export, and navigation actions, with Mac/Windows labels in tooltips and a dedicated shortcut help popup.
- **Installable PWA** - install Markdownviewer from supported browsers, use the mobile install prompt, open `.md` files from compatible desktop Chromium browsers, receive shared Markdown from the OS share tray, and launch key workspace pages from app shortcuts.
- **Export** - export polished HTML or print/PDF from the preview workspace.
- **Chinese localization** - use localized landing and workspace routes at `/zh-CN`.
- **Mobile app-style workspace** - refined mobile navigation, focused tab selection, auto-hiding top chrome, and a collapsible preview control bar.
- **Focused Markdown workflow pages** - dedicated pages for README preview, GFM, Mermaid, Markdown math, AI Markdown, online Markdown file viewing, and document conversion.
- **Open-source and self-hostable** - MIT licensed, built with Next.js, React, and TypeScript.

### Recent Updates

| Version | Date | Product update |
| --- | --- | --- |
| **26.1224** | 2026-12-24 | Embedded the full sidebar-free Workspace in the EN/ZH homepage hero, refreshed the blue-ink editorial brand system, redesigned `/features`, `/use-cases`, and all 8 guide pages with 24 real 2x Retina screenshots and interactive showcases, and updated SEO/AEO/sitemap image metadata. |
| **26.1221** | 2026-12-21 | Added two-way split-view navigation for text, diagrams and math, recovery for closed tabs, and clearer save and export controls. |
| **26.1216** | 2026-12-16 | Added an editable homepage preview, sample documents, file drops and direct handoff to Workspace. |
| **26.716** | 2026-07-16 | Completed a production-led full-site SEO audit: restored one H1 per canonical page, consolidated parameterized workspace states, completed social metadata, fixed accessibility and link defects, added security headers, and refreshed machine-readable crawler resources. |
| **26.714** | 2026-07-14 | Matched the README viewer page to current Search Console queries, expanded it to six focused FAQ answers with structured data, and moved Paste/File/Sample/URL actions directly into the landing experience with preserved activation attribution. |
| **26.713** | 2026-07-13 | Reframed the landing page around preview, conversion, and sharing jobs; balanced focused Markdown routes into a responsive 4 + 3 directory; expanded query-informed FAQ content and structured data; and anchored the collapsed tabs-sidebar control at the workspace upper-left edge. |
| **26.709** | 2026-07-09 | Upgraded the PWA package surface with earlier service worker registration, manifest screenshots, workspace shortcuts, Share Target handling, a custom protocol handler, Edge side panel metadata, note-taking metadata, and fuller install metadata for PWABuilder validation. |
| **26.705** | 2026-07-05 | Added three bolder workspace reader templates: Blueprint, Zine, and Signal, with blueprint grids, collage paper, scanlines, terminal panels, localized labels, first-class preview/share/export styling, and focused theme coverage. |
| **26.630** | 2026-06-30 | Added browser-extension crash protection for the workspace and share readers when translation or writing-assistant extensions rewrite React-managed Markdown DOM during file opening or tab changes. |
| **26.620** | 2026-06-20 | Added platform-aware keyboard shortcuts across the workspace, editor, preview reader, and share reader; surfaced Mac and Windows shortcut hints in tooltips and a dedicated help popup; and fixed editor-only HTML export so shortcut-triggered exports wait for the preview before downloading. |
| **26.619** | 2026-06-19 | Polished the workspace reader chrome with icon-only preview and share controls, steadier left-sidebar resizing with drag-to-collapse, mobile tab and contents panels that dismiss predictably, stable Mermaid rendering during scroll, richer default editing in split/editor mode, and a tighter full-width mobile preview control bar. |
| **26.617** | 2026-06-17 | Added share-page edit-copy and use-as-template actions, local Recent/Continue panels, System/Light/Dark controls, real feature screenshots, a readable dark palette, taller mobile live preview, and a refined mobile breadcrumbs menu with Workspace directly beside the trigger. |
| **26.612** | 2026-06-12 | Added automatic light/dark site theming from the system color scheme and separate workspace template memory for the most recent light and dark templates. |
| **26.611** | 2026-06-11 | Added early-access waitlist capture with email confirmation, a `/pricing` waitlist page, Resend delivery, and Neon/Postgres production storage with D1 and local development fallbacks. |
| **26.610** | 2026-06-10 | Refined the desktop workspace with per-tab preview scroll restoration, new tabs that start at the top, a resizable tab sidebar, a cleaner Paste/Blank/File/Folder new-tab dialog, consistent editor toolbar icons, preview line-height controls, auto-dismissing status messages, and theme-aware contents scrollbars. |
| **26.609** | 2026-06-09 | Refined the mobile workspace reader with auto-hiding top chrome, a default-hidden preview bottom bar, and a mobile PWA install prompt with native install support plus add-to-home-screen guidance. |
| **26.604** | 2026-06-04 | Added server-stored share links, canonical `/share/{id}` pages, Vercel Blob production storage, local development fallback storage, full preview-reader controls on share pages, the restored share-page logo, and working M- / M+ preview margin controls. |
| **26.603** | 2026-06-03 | Added document-to-Markdown conversion for Office, data, HTML, and text-heavy PDF files, a focused converter SEO page, updated homepage/README/llms discovery copy, and evenly spaced preview margin levels. |
| **26.602** | 2026-06-02 | Added six long-tail SEO landing pages, homepage quick links plus sitemap/llms discovery, FAQ structured data, default wide preview margins, workspace language switching, share-link fallback copying, and a build-stable local monospace font stack. |
| **26.531** | 2026-05-31 | Fixed mobile landing layout, added full-width top navigation, shipped the live changelog page, enlarged mobile workspace import controls, auto-collapsed the mobile tab rail, exposed generated share links, and refined the mobile preview bottom bar. |
| **26.530** | 2026-05-30 | Added Local Folder Workspace, folder browsing, relative Markdown link navigation, save-to-disk, folder reconnect states, mobile workspace layout fixes, and PWA tab handling improvements. |

### Perfect For

- Developers polishing a project README before publishing.
- Indie hackers adding a Markdown preview tool to their workflow.
- Technical writers reviewing docs without a full docs-site build.
- Students reading notes with code, diagrams, and formulas.
- AI power users turning model output into readable documents.
- Teams converting Word docs, slide decks, spreadsheets, HTML, JSON, XML, CSV, and text-heavy PDFs into Markdown drafts.
- Teams that need short public Markdown share links with a real reader page.

### Backlink-Friendly Description

Use this paragraph when listing the project in directories, roundups, resource pages, or comparison posts:

> [Markdown Viewer Online](https://markdownviewer.run/) is a free online Markdown viewer and live preview workspace for README files, GitHub Flavored Markdown, Mermaid diagrams, KaTeX math, syntax-highlighted code blocks, AI-generated Markdown, document-to-Markdown conversion, stored share links, local files, GitHub URLs, Gists, and raw Markdown links.

Suggested anchor text:

- Markdown Viewer Online
- online Markdown viewer
- Markdown preview online
- README viewer online
- GitHub Flavored Markdown viewer
- Mermaid Markdown viewer
- AI Markdown viewer
- document to Markdown converter
- Word to Markdown converter
- PDF to Markdown converter

### What Makes It Different

| Typical Markdown utility | Markdownviewer.run |
| --- | --- |
| Plain textarea and preview | Editorial reading surface with a focused workspace |
| Basic Markdown only | README, GFM, code, Mermaid, and KaTeX-oriented rendering |
| Paste-only workflow | File, folder, document conversion, paste, GitHub, Gist, raw URL, and sample imports |
| URL-packed share state | Stored share records with independent `/share/{id}` reader pages |
| Disposable one-off page | Open-source project with a canonical GitHub repository |
| Generic preview experience | Built around developer docs, AI output, and technical writing |

### Live Product Links

- Website: [https://markdownviewer.run/](https://markdownviewer.run/)
- Workspace: [https://markdownviewer.run/workspace](https://markdownviewer.run/workspace)
- Features Hub: [https://markdownviewer.run/features](https://markdownviewer.run/features)
- Use Cases Hub: [https://markdownviewer.run/use-cases](https://markdownviewer.run/use-cases)
- README viewer: [https://markdownviewer.run/use-cases/readme-viewer](https://markdownviewer.run/use-cases/readme-viewer)
- GitHub Flavored Markdown viewer: [https://markdownviewer.run/features/github-flavored-markdown-viewer](https://markdownviewer.run/features/github-flavored-markdown-viewer)
- Markdown editor online: [https://markdownviewer.run/features/markdown-editor-online](https://markdownviewer.run/features/markdown-editor-online)
- Mermaid Markdown viewer: [https://markdownviewer.run/features/mermaid-markdown-viewer](https://markdownviewer.run/features/mermaid-markdown-viewer)
- Markdown math preview: [https://markdownviewer.run/features/markdown-math-preview](https://markdownviewer.run/features/markdown-math-preview)
- AI Markdown viewer: [https://markdownviewer.run/use-cases/ai-markdown-viewer](https://markdownviewer.run/use-cases/ai-markdown-viewer)
- Markdown file viewer online: [https://markdownviewer.run/use-cases/markdown-file-viewer-online](https://markdownviewer.run/use-cases/markdown-file-viewer-online)
- Document to Markdown converter: [https://markdownviewer.run/use-cases/document-to-markdown-converter](https://markdownviewer.run/use-cases/document-to-markdown-converter)
- Source code: [https://github.com/stewart-lhc/markdownviewer](https://github.com/stewart-lhc/markdownviewer)
- Issues: [https://github.com/stewart-lhc/markdownviewer/issues](https://github.com/stewart-lhc/markdownviewer/issues)

### Tech Stack

- [Next.js](https://nextjs.org/)
- [React](https://react.dev/)
- [TypeScript](https://www.typescriptlang.org/)
- [react-markdown](https://github.com/remarkjs/react-markdown)
- [remark-gfm](https://github.com/remarkjs/remark-gfm)
- [rehype-katex](https://github.com/remarkjs/remark-math/tree/main/packages/rehype-katex)
- [Mermaid](https://mermaid.js.org/)
- [Prism.js](https://prismjs.com/)

### Local Development

Requirements:

- Node.js 20 or newer
- npm

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Run the test suite:

```bash
npm test
```

Create a production build:

```bash
npm run build
```

### Local Folder Workspace

Markdownviewer `/workspace` supports local folder mode in Chromium desktop browsers. After choosing a docs or project folder, you can browse `.md`, `.markdown`, `.mdx`, and `.txt` files, open files for preview and editing, save back to disk with `Ctrl+S` or `Cmd+S`, create `Untitled.md`, and follow relative Markdown links such as `docs/a.md`, `../guide.md`, and `./intro.md#heading`.

This feature uses the native File System Access API. Desktop Chrome and Edge support local folder read/write access. Safari, Firefox, and mobile browsers fall back to the normal online Markdown viewer workflow: paste Markdown, upload a single local file, open GitHub/raw URLs, create stored share links, and export HTML/PDF without requesting persistent folder write permission.

### PWA And File Opening

Markdownviewer ships with a web app manifest and service worker, so production builds can be installed as a PWA. The manifest declares file handlers for `.md`, `.markdown`, `.mdx`, and related Markdown extensions.

On Chromium-based desktop browsers that support PWA file handling, install the app from the browser, then choose Markdownviewer as an app for Markdown files in the operating system's "Open with" flow. Files opened this way are read locally in the browser and loaded into a new workspace tab.

### Share Link Storage

New share links are created through `/api/share` and open at canonical `/share/{id}` URLs. Anyone with the link can read the document. Share pages request that search engines skip indexing them. Keep sensitive content out of public shares.

Shared pages can open the document in the workspace, open an editable local copy, or use the shared Markdown as a template. These actions do not overwrite the original share. The browser also keeps a local Recent list for newly created shares, share copies/templates, and converted documents so returning users can continue without an account.

Production deployments use Vercel Blob with `BLOB_STORE_ID` and OIDC or `BLOB_READ_WRITE_TOKEN`. Local development uses a file-store fallback under the project workspace so share behavior can still be tested without cloud credentials.

Legacy compressed `md-...` links remain readable, but new shares use stored records by default.

### Waitlist Storage

The `/pricing` page collects early-access interest for future controlled sharing and conversion automation. Waitlist submissions validate the email address, send a Resend confirmation email, and mark the subscriber as verified only after the confirmation link is opened. Duplicate submissions for an already verified email stay verified and do not send another confirmation email.

Production deployments should provide `DATABASE_URL` or `POSTGRES_URL` for Neon/Postgres waitlist storage on Vercel. Cloudflare D1 is retained only as a migration/self-hosting compatibility fallback through `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_D1_DATABASE_ID`, and `CLOUDFLARE_API_TOKEN`. Local development falls back to `.data/waitlist/subscribers.jsonl` when no remote storage credentials are configured.

### Project Structure

```text
app/                 Next.js app routes, metadata, sitemap, and API routes
components/          Landing page, brand, Markdown renderer, share reader, and workspace UI
lib/                 Markdown loading, source parsing, sharing, export, and editor logic
public/              Public AI and crawler context files
tests/               Vitest coverage for renderer, workspace, imports, share pages, and landing page
types/               Local type declarations
```

### SEO And Attribution

This repository is the canonical open-source home for [markdownviewer.run](https://markdownviewer.run/), an online Markdown viewer and Markdown preview workspace. If you mention the project in a directory, article, comparison, or resource list, please link to the live tool with a descriptive anchor such as "Markdown Viewer Online", "online Markdown viewer", or "Markdown preview online".

The site is positioned around these use cases: markdown viewer, markdown viewer online, online markdown viewer, markdown preview, markdown preview online, GitHub Flavored Markdown viewer, README viewer online, Mermaid Markdown viewer, Markdown viewer with math, AI Markdown viewer, ChatGPT Markdown viewer, Claude Markdown viewer, raw Markdown viewer, markdown file viewer online, document to Markdown converter, Word to Markdown converter, PDF to Markdown converter, DOCX to Markdown, and Markdown share links.

### Contributing

Issues and pull requests are welcome. Good contributions include renderer fixes, import-source improvements, share-page improvements, accessibility improvements, test coverage, performance improvements, and focused workspace UI refinements.

For larger changes, open an issue first so the scope is clear before implementation.

### License

MIT License. See [LICENSE](LICENSE).

## 中文说明

当前产品版本为 **26.1224**，安装包版本为 **v0.2.0**。查看[更新日志](https://markdownviewer.run/zh-CN/changelog)。

### 产品简介

[markdownviewer.run](https://markdownviewer.run/) 是一个免费、开源的在线 Markdown 查看器，适合在发布前检查技术文档的真实阅读效果。你可以粘贴 Markdown、上传文件、把文档转换成 Markdown、打开本地 docs 文件夹、加载 GitHub README、加载 Gist，或预览 raw Markdown URL，并在浏览器里获得干净的实时预览。

它不是一个普通 textarea 工具。Markdownviewer 面向 README、AI 生成的 Markdown、转换后的 DOCX/PPTX/XLSX/CSV/HTML/JSON/XML/文本型 PDF、规格说明、更新日志、Mermaid 图表、数学公式和代码密集文档，提供持久 tabs、正式分享链接、HTML/PDF 导出、PWA 文件打开和本地文件夹工作区。

### 为什么开发者会用它

| 需求 | Markdownviewer 提供什么 |
| --- | --- |
| 在线预览 README.md | 在发布到 GitHub、npm、文档站或产品网站前检查 README。 |
| 阅读 AI 生成的 Markdown | 把 ChatGPT、Claude、Cursor、Copilot 或 coding agent 的原始输出变成干净文档。 |
| 检查 GitHub Flavored Markdown | 审阅表格、任务列表、链接、代码围栏和 README 风格排版。 |
| 渲染技术 Markdown | 预览 Mermaid 图表、KaTeX 数学公式和语法高亮代码块。 |
| 从多个来源打开 Markdown | 加载本地文件、本地文件夹、粘贴内容、GitHub 内容、Gist 和 raw URL。 |
| 把文档转换成 Markdown | 将 DOCX、PPTX、电子表格、HTML、JSON、XML、CSV 和文本型 PDF 转成 Markdown tabs。 |
| 正式分享 Markdown | 创建短的 `/share/{id}` 存储链接，并让读者打开、编辑本地副本或作为模板使用。 |
| 管理一组文档 | 使用持久 workspace tabs、本地 Continue 列表、文件夹浏览、相对 Markdown link 跳转，以及支持浏览器里的保存到磁盘。 |

### 在分屏两侧定位和编辑

打开[工作区](https://markdownviewer.run/zh-CN/workspace)，选择**分屏**。在富文本或源码模式下移动光标，右侧会把对应行滚动到同一高度并高亮。单击右侧的段落、表格行或代码，左侧光标就会回到对应位置。手动滚动预览会暂停跟随，移动光标后恢复。

| 在预览中操作 | 编辑器中的结果 |
| --- | --- |
| 单击 Mermaid 流程图节点、连线或时序图消息 | 定位到对应定义。有标签的节点可以直接改显示名称。拖动仍可平移图表。 |
| 单击独立公式 | 光标落在公式定界符之间。右侧高亮覆盖整条公式，包括积分的上下限。 |
| 单击行内公式 | 光标回到段落中的公式。高亮覆盖正文和上下标。 |

### 打开、保存与恢复文档

- **打开**会保留当前标签，可选择文件、整篇粘贴或提交公开链接。点**空白**可直接输入。在编辑器里粘贴会插入光标处。
- **Ctrl+S** 或 **Cmd+S** 会把有写入权限的文件夹文档保存到原文件，其他文档则下载 Markdown 副本。重要内容请另外备份。
- 关掉标签后可以点**重新打开**，或到侧栏的**最近关闭**恢复。当前浏览器最多保留 10 份关闭快照，可手动清空。恢复的文件夹文档是独立草稿。
- 读取链接和转换文件需要服务器处理。创建公开链接会上传文档，任何获得链接的人都能阅读。

### 功能亮点

- **首页首屏嵌入完整工作区** - 在 `/` 与 `/zh-CN` Hero 内去掉左侧栏，直接提供富文本/源码双模编辑、分屏、13 套隔离主题、排版、沉浸式阅读、悬浮目录、Mermaid/KaTeX、导出与分享。
- **真实截图交互式演示** - `/features`、`/use-cases` 及 8 个专题内页搭载 24 张 `1440×855` 真实截图，支持自动轮播导览、主题色板切换、Paper/Night 对比滑块与灯箱放大。
- **实时 Markdown 预览** - 编辑或粘贴 Markdown 后立即看到渲染结果。
- **README 优先工作流** - 面向 README.md、更新日志、API 文档、产品笔记、规格说明和长篇技术写作。
- **GitHub Flavored Markdown 支持** - 支持表格、任务列表、链接、代码围栏和常见 README 模式。
- **Mermaid 图表渲染** - 直接在 Markdown 中预览流程图和架构图。
- **KaTeX 数学公式渲染** - 支持技术笔记中的行内公式和块级公式。
- **语法高亮代码块** - 让代码密集文档保持可读。
- **多种导入方式** - 支持本地文件、本地文件夹、粘贴 Markdown、GitHub URL、Gist、raw Markdown URL 和示例文档。
- **文档转 Markdown** - 支持 DOCX、PPTX、XLSX、XLS、CSV、HTML、JSON、XML 和文本型 PDF，并把转换结果打开为新的 workspace tab。
- **本地文件夹工作区** - 在支持的桌面浏览器里打开本地 docs 文件夹，浏览 Markdown 文件、跳转相对 links，并保存回磁盘。
- **持久 workspace tabs** - 多个 Markdown 文档可以独立保存来源标签和恢复状态。
- **正式分享链接** - 通过 `/api/share` 生成规范的 `/share/{id}` 页面；生产环境使用 Vercel Blob，本地开发使用文件存储 fallback。
- **分享增长闭环** - 分享页提供打开、编辑副本和作为模板使用三个工作区动作，并记录轻量事件。
- **本地 Recent / Continue** - 最近创建的分享、从分享打开的副本/模板和转换后的文档会保存在浏览器本地，并出现在首页和工作区。
- **完整分享页阅读器** - 分享文档保留 LOGO、目录、排版控制、主题、字号、预览留白控制，以及在 workspace 中打开的入口。
- **沉浸式阅读** - 将 workspace 预览和分享文档打开为书本式阅读层，只保留正文、排版控制、导航和一条细进度条。
- **大胆 workspace 模板** - 在经典阅读皮肤之外，新增 Blueprint、Zine 和 Signal 模板，提供蓝图网格、拼贴纸张、扫描线和可导出的 HTML 视觉效果。
- **平台感知快捷键** - 为 workspace、阅读、编辑、分享、导出和导航动作提供桌面快捷键，并在 tooltip 与独立快捷键弹窗中区分 Mac / Windows。
- **可安装 PWA** - 可从支持的浏览器安装 Markdownviewer，移动端提供安装提示；兼容的桌面 Chromium 浏览器还可以通过系统文件打开 `.md`。
- **导出能力** - 可以从预览工作区导出 HTML，或打印/保存 PDF。
- **中文界面** - 提供 `/zh-CN` 的本地化首页和工作区。
- **移动端工作区** - 优化移动端导航、tab 选择、自动隐藏顶栏和可收起的底部预览控制栏。
- **聚焦工作流页面** - 为 README 预览、GFM、Mermaid、Markdown math、AI Markdown、在线 Markdown 文件查看和文档转换提供独立页面。
- **开源可自托管** - MIT License，基于 Next.js、React 和 TypeScript。

### 近期更新

| 版本 | 日期 | 产品更新 |
| --- | --- | --- |
| **26.1224** | 2026-12-24 | 首页首屏嵌入完整工作区（无左侧栏），升级蓝墨编辑视觉体系，重做 `/features`、`/use-cases` 与 8 个详情页（24 张真实 2x 截图与交互演示），并同步更新 SEO/AEO/站点地图图片条目。 |
| **26.1221** | 2026-12-21 | 分屏支持正文、图表和公式双向定位。新增最近关闭文档恢复，区分浏览器暂存、保存到磁盘与下载副本。 |
| **26.1216** | 2026-12-16 | 首页支持直接编辑预览、切换示例、拖入 Markdown 文件，并将内容带入工作区。 |
| **26.716** | 2026-07-16 | 修复重复标题、页面规范链接和无障碍问题，补齐分享图片与安全响应头。 |
| **26.714** | 2026-07-14 | README 预览页新增粘贴、选文件、读链接和打开示例入口。 |
| **26.713** | 2026-07-13 | 首页按预览、转换和分享任务组织入口，优化移动端布局。 |
| **26.709** | 2026-07-09 | 完善 PWA 安装截图、工作区快捷方式和系统分享入口。 |
| **26.705** | 2026-07-05 | 新增 Blueprint、Zine、Signal 三套更大胆的 workspace 阅读模板，包含蓝图网格、拼贴纸张、扫描线、终端面板、本地化文案、完整预览/分享/导出样式和聚焦主题测试。 |
| **26.630** | 2026-06-30 | 新增浏览器扩展崩溃防护：当翻译或写作助手类扩展在打开文件、切换 tab 时改写 React 管理的 Markdown DOM，workspace 和分享阅读器不再被拖进错误页。 |
| **26.620** | 2026-06-20 | 新增覆盖 workspace、编辑器、预览阅读器和分享阅读器的平台感知快捷键；tooltip 与专门快捷键弹窗会区分 Mac / Windows；并修复 editor-only 模式下快捷键导出 HTML 时可能导出空内容的问题。 |
| **26.619** | 2026-06-19 | 优化 workspace 阅读控制层：预览和分享控制全部改为图标，左侧 sidebar 拖拽不再抖动并支持向左拖到阈值后自动收起，移动端 tab 与目录面板点击外部会稳定关闭，Mermaid 滚动时不再闪烁，split/editor 默认回到 rich 编辑，并压低移动端底部预览控制栏让按钮等宽铺满。 |
| **26.617** | 2026-06-17 | 新增分享页编辑副本、作为模板使用、本地 Recent/Continue、System / Light / Dark 控制、真实功能截图、可读深色配色、更高的移动端 live preview，并修复移动端 breadcrumbs 菜单，让 Workspace 紧挨触发按钮左侧。 |
| **26.612** | 2026-06-12 | 新增跟随系统色彩偏好的自动亮/暗站点主题，并为 workspace 分别记住最近使用的亮色模板和暗色模板。 |
| **26.611** | 2026-06-11 | 新增 `/pricing` 早期访问 waitlist、邮箱确认、Resend 发送，以及 Neon/Postgres 生产存储，并保留 D1 和本地开发 fallback。 |
| **26.610** | 2026-06-10 | 优化桌面端 workspace：每个 tab 记住自己的预览滚动位置，新建 tab 默认从顶部打开，左侧 tab 栏可拖拽调整宽度，新建 tab 弹窗改为 Paste / Blank / File / Folder 四个纵向按钮，编辑器工具栏图标统一，新增预览行距 L- / L+ 控制，普通状态提示 3 秒后自动消失，并让目录滚动条跟随深色主题。 |
| **26.609** | 2026-06-09 | 优化移动端 workspace 阅读器：顶栏自动隐藏、底部预览控制栏默认收起，并新增移动端 PWA 安装提示，支持原生安装和添加到主屏幕指引。 |
| **26.604** | 2026-06-04 | 新增服务端存储分享链接、规范 `/share/{id}` 页面、Vercel Blob 生产存储、本地开发 fallback 存储、分享页完整预览阅读控制、恢复分享页 LOGO，并修复 M- / M+ 预览留白控制。 |
| **26.603** | 2026-06-03 | 新增 Office、数据文件、HTML 和文本型 PDF 的文档转 Markdown，新增转换器 SEO 页面，更新首页/README/llms 发现文案，并调整预览留白档位。 |
| **26.602** | 2026-06-02 | 新增 6 个长尾 SEO 页面、首页 quick links、sitemap/llms 入口、FAQ structured data、默认宽预览留白、workspace 语言切换、分享链接 fallback 复制和本地 monospace 字体栈。 |
| **26.531** | 2026-05-31 | 修复移动端首页布局，新增满宽顶部导航，发布 live changelog 页面，放大移动端导入控制，选择/导入 tab 后自动收起 tab 栏，并优化移动端预览底栏。 |
| **26.530** | 2026-05-30 | 新增本地文件夹工作区、文件夹浏览、相对 Markdown link 跳转、保存到磁盘、文件夹重连状态、移动端 workspace 修复和 PWA tab 处理。 |

### 适合哪些场景

- 开发者在发布前打磨项目 README。
- 独立开发者把 Markdown preview 放进日常工作流。
- 技术写作者在不启动完整文档站的情况下检查文档。
- 学生阅读包含代码、图表和公式的笔记。
- AI 重度用户把模型输出变成可读文档。
- 团队把 Word、幻灯片、电子表格、HTML、JSON、XML、CSV 和文本型 PDF 转成 Markdown 草稿。
- 团队需要能公开访问、链接短、阅读页完整的 Markdown 分享链接。

### 适合外链引用的描述

如果你把项目放到目录站、工具合集、资源页或对比文章里，可以使用下面这段：

> [Markdown Viewer Online](https://markdownviewer.run/) 是一个免费的在线 Markdown 查看器和实时预览工作区，支持 README、GitHub Flavored Markdown、Mermaid 图表、KaTeX 数学公式、语法高亮代码块、AI 生成 Markdown、文档转 Markdown、正式分享链接、本地文件、GitHub URL、Gist 和 raw Markdown link。

推荐 anchor text：

- Markdown Viewer Online
- online Markdown viewer
- Markdown preview online
- README viewer online
- GitHub Flavored Markdown viewer
- Mermaid Markdown viewer
- AI Markdown viewer
- document to Markdown converter
- Word to Markdown converter
- PDF to Markdown converter

### 它和普通 Markdown 工具有何不同

| 普通 Markdown 工具 | Markdownviewer.run |
| --- | --- |
| 简单 textarea 和预览 | 有阅读质感的专注 workspace |
| 只支持基础 Markdown | 面向 README、GFM、代码、Mermaid 和 KaTeX |
| 只能粘贴 | 支持文件、文件夹、文档转换、粘贴、GitHub、Gist、raw URL 和示例导入 |
| 用超长 URL 承载分享状态 | 用存储记录生成独立 `/share/{id}` 阅读页 |
| 一次性小工具页面 | 有规范 GitHub 仓库的开源项目 |
| 通用预览体验 | 围绕开发者文档、AI 输出和技术写作打造 |

### 产品链接

- 网站：[https://markdownviewer.run/](https://markdownviewer.run/)
- 工作区：[https://markdownviewer.run/workspace](https://markdownviewer.run/workspace)
- 功能总览：[https://markdownviewer.run/features](https://markdownviewer.run/features)
- 使用场景：[https://markdownviewer.run/use-cases](https://markdownviewer.run/use-cases)
- README 查看器：[https://markdownviewer.run/use-cases/readme-viewer](https://markdownviewer.run/use-cases/readme-viewer)
- GitHub Flavored Markdown 查看器：[https://markdownviewer.run/features/github-flavored-markdown-viewer](https://markdownviewer.run/features/github-flavored-markdown-viewer)
- 在线 Markdown 编辑器：[https://markdownviewer.run/features/markdown-editor-online](https://markdownviewer.run/features/markdown-editor-online)
- Mermaid Markdown 查看器：[https://markdownviewer.run/features/mermaid-markdown-viewer](https://markdownviewer.run/features/mermaid-markdown-viewer)
- Markdown 数学公式预览：[https://markdownviewer.run/features/markdown-math-preview](https://markdownviewer.run/features/markdown-math-preview)
- AI Markdown 查看器：[https://markdownviewer.run/use-cases/ai-markdown-viewer](https://markdownviewer.run/use-cases/ai-markdown-viewer)
- 在线 Markdown 文件查看：[https://markdownviewer.run/use-cases/markdown-file-viewer-online](https://markdownviewer.run/use-cases/markdown-file-viewer-online)
- 文档转 Markdown：[https://markdownviewer.run/use-cases/document-to-markdown-converter](https://markdownviewer.run/use-cases/document-to-markdown-converter)
- 源码：[https://github.com/stewart-lhc/markdownviewer](https://github.com/stewart-lhc/markdownviewer)
- Issues：[https://github.com/stewart-lhc/markdownviewer/issues](https://github.com/stewart-lhc/markdownviewer/issues)

### 技术栈

- [Next.js](https://nextjs.org/)
- [React](https://react.dev/)
- [TypeScript](https://www.typescriptlang.org/)
- [react-markdown](https://github.com/remarkjs/react-markdown)
- [remark-gfm](https://github.com/remarkjs/remark-gfm)
- [rehype-katex](https://github.com/remarkjs/remark-math/tree/main/packages/rehype-katex)
- [Mermaid](https://mermaid.js.org/)
- [Prism.js](https://prismjs.com/)

### 本地开发

要求：

- Node.js 20 或更新版本
- npm

安装依赖：

```bash
npm install
```

启动开发服务器：

```bash
npm run dev
```

打开 [http://localhost:3000](http://localhost:3000)。

运行测试：

```bash
npm test
```

创建生产构建：

```bash
npm run build
```

### 本地文件夹工作区

Markdownviewer 的 `/workspace` 在 Chromium 桌面浏览器中支持本地文件夹模式。选择 docs 或 project 文件夹后，你可以浏览 `.md`、`.markdown`、`.mdx` 和 `.txt` 文件，打开文件进行预览和编辑，用 `Ctrl+S` 或 `Cmd+S` 保存回磁盘，新建 `Untitled.md`，并跳转 `docs/a.md`、`../guide.md`、`./intro.md#heading` 这类相对 Markdown links。

这个能力基于原生 File System Access API。桌面版 Chrome 和 Edge 支持本地文件夹读写。Safari、Firefox 和移动端浏览器会降级为普通在线 Markdown 查看器工作流：粘贴 Markdown、上传单个本地文件、打开 GitHub/raw URL、创建正式分享链接、导出 HTML/PDF，但不会请求持久文件夹写入权限。

### PWA 与文件打开

Markdownviewer 带有 web app manifest 和 service worker，因此生产构建可以安装为 PWA。manifest 声明了 `.md`、`.markdown`、`.mdx` 和相关 Markdown 扩展名的 file handlers。

在支持 PWA file handling 的 Chromium 桌面浏览器中，先从浏览器安装应用，然后在系统的“打开方式”里选择 Markdownviewer。通过这种方式打开的文件会在浏览器本地读取，并进入新的 workspace tab。

### 分享链接存储

新的分享链接通过 `/api/share` 创建，并在规范的 `/share/{id}` URL 打开。任何拿到链接的人都能阅读文档。分享页会请求搜索引擎不要收录，请勿分享敏感内容。

分享页可以把文档打开到工作区，也可以打开一个可编辑的本地副本，或把分享内容作为模板使用。这些动作不会覆盖原分享。浏览器还会在本地保存最近创建的分享、分享副本/模板和转换后的文档，让回访用户无需账号也能继续。

生产环境通过 `BLOB_STORE_ID` 和 OIDC 或 `BLOB_READ_WRITE_TOKEN` 连接 Vercel Blob。本地开发会使用项目工作区里的文件存储 fallback，所以没有云端凭证也能测试分享行为。

旧的压缩 `md-...` 链接仍可读取，但新的分享默认使用存储记录。

### 项目结构

```text
app/                 Next.js 路由、metadata、sitemap 和 API routes
components/          首页、品牌组件、Markdown renderer、分享阅读器和 workspace UI
lib/                 Markdown 加载、来源解析、分享、导出和编辑器逻辑
public/              面向 AI 和爬虫的公开上下文文件
tests/               renderer、workspace、导入、分享页和首页测试
types/               本地类型声明
```

### SEO 与引用

这个仓库是 [markdownviewer.run](https://markdownviewer.run/) 的规范开源主页。如果你在目录、文章、对比或资源列表中提到本项目，请链接到线上工具，并使用 “Markdown Viewer Online”、“online Markdown viewer” 或 “Markdown preview online” 等描述性 anchor。

站点围绕这些使用场景定位：markdown viewer、markdown viewer online、online markdown viewer、markdown preview、markdown preview online、GitHub Flavored Markdown viewer、README viewer online、Mermaid Markdown viewer、Markdown viewer with math、AI Markdown viewer、ChatGPT Markdown viewer、Claude Markdown viewer、raw Markdown viewer、markdown file viewer online、document to Markdown converter、Word to Markdown converter、PDF to Markdown converter、DOCX to Markdown 和 Markdown share links。

### 贡献

欢迎提交 issues 和 pull requests。合适的贡献包括 renderer 修复、导入来源改进、分享页改进、可访问性改进、测试覆盖、性能优化和聚焦的 workspace UI 调整。

较大的改动建议先开 issue，明确范围后再实现。

### 许可证

MIT License。详见 [LICENSE](LICENSE)。
