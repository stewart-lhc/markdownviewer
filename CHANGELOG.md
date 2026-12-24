# Changelog

All notable changes to this project are documented in this file.

## 26.1224 - 2026-12-24

### 首页与视觉升级

- 首页 `/` 与 `/zh-CN` 的 Hero 区域直接嵌入完整 `/workspace` 体验（移除左侧栏）：支持富文本/源码双模编辑、格式工具栏、可拖拽分屏、13 套阅读主题、排版控制、沉浸式阅读、悬浮目录、真实 Mermaid SVG 与 KaTeX 公式、导出 `.md`/HTML/PDF、分享链接和示例切换。
- Hero 内置工作区与整站主题及已保存的 `/workspace` 会话完全隔离；预览区标题自动降级为 `h2–h6`，全页严格保持单个 `<h1>`。
- 升级为蓝墨编辑视觉体系，搭配 Newsreader、IBM Plex Mono 与按需加载的中文标题子集字体（英文首页不加载中文字体，中文首页首屏仅加载 `song-titles.woff2`），并同步更新浅色/深色 HTML 导出配色。

### 功能页、场景页与真实截图演示

- 重新截取 24 张 2x Retina（`1440×855`）真实产品 WebP 截图（替换 8 张 `feature-screenshots` 并新增 16 张 `showcase` 截图）。
- 重做 `/features`、`/use-cases` 及全部 8 个专题详情页，新增多步骤交互轮播导览、4 主题色板切换、Paper vs. Night 可拖拽对比滑块、点击放大灯箱预览与 12 栏 Bento 功能网格。

### SEO、AEO、PWA 与工程治理

- 更新 `SoftwareApplication`、`ItemList` 结构化数据，为 `sitemap.xml` 首页及专题页补齐 `<image:image>` 图片条目并将 `lastModified` 更新至 `2026-12-24`。
- 刷新 `llms.txt`、`llms-full.txt`、`AGENTS.md`、`index.md` 和 `index.zh-CN.md`，同步隐私政策子处理者说明。
- 更新 PWA manifest 桌面截图尺寸至 `1440×855`，并将 Service Worker 缓存版本升级至 `markdownviewer-pwa-v8`。
- 新增 `/api/import` 与 `/api/share` 限流保护、`share:admin` 管理脚本以及支持路径脱敏的隐私统计配置。

## 26.1221 - 2026-12-21

### 工作区

- 分屏支持双向定位。移动左侧光标会对齐并高亮预览中的对应行，单击右侧正文、表格或代码可回到源码继续输入。手动滚动预览会暂停跟随。
- Mermaid 流程图可定位到节点、连线和连线标签，时序图可定位到参与者和消息。修复编辑节点名称后图表偶尔变空白的问题。
- 修复行内公式高亮偏向上标、独立公式误选上一段的问题。单击积分等独立公式会定位到定界符之间的源码。
- 首页进入工作区时保留当前编辑内容。工作区支持新建空白文档、重命名标签、恢复最近关闭的 10 份文档，并取消原先恢复时的 24 个标签上限。
- 明确区分浏览器暂存、写回文件和下载副本。切换编辑模式保留光标与选区，修复格式化后的撤销、仅编辑模式导出 HTML 和长文打印分页。
- 目录支持搜索，切换沉浸阅读时保留阅读位置。宽表格增加横向滚动提示，任务项可跳回源码。

### 导入、阅读与分享

- 转换文件和创建公开链接前说明上传范围。导入远程文档后，按来源地址解析相对链接和图片。
- 优化长文档分块渲染、输入响应和滚动。复测方法与结果见[工作台性能记录](docs/workbench-performance-2026-12-18.md)。

## 26.1216 - 2026-12-16

- 首页新增实时分屏编辑、示例切换、拖放打开文件及进入工作区的入口。
- 拆分工作区样式，按需加载公式和弹窗。新增功能与使用场景目录，完善 README 预览页、结构化数据和多语言站点地图。

## 26.716 - 2026-07-16

### Fixed

- 修复首页示例预览错误输出第二个 `<h1>`，并为本身没有一级标题的 workspace 文档提供只供辅助技术和搜索引擎使用的页面标题。
- 为带查询参数的 workspace 工具状态增加 `noindex` 与规范 URL，并将这些工具链接标记为不参与正常抓取，消除重复标题、重复描述和无标题参数页。
- 修复空标题锚点、隐藏区域可聚焦、按钮可访问名称、表格缺少名称、缺少跳转主内容入口等可访问性问题。
- 修复失效的示例链接和缩略图链接，移除被 Cloudflare Email Protection 改写的明文邮箱链接。

### Added

- 为全站补齐 Open Graph 图片和大图 Twitter Card，并优化过长或过短的页面 title、description。
- 新增 CSP、`X-Frame-Options`、`X-Content-Type-Options`、Referrer Policy 与 Permissions Policy 响应头。
- 新增 `/index.md`、`/AGENTS.md`，更新 `/llms.txt`，并支持首页通过 `Accept: text/markdown` 获取机器可读版本。
- 补充隐私页子处理者说明、waitlist 蜜罐字段和 workspace 示例图片预加载提示。

### Tests

- 使用 SquirrelScan 对生产基线和修复后站点执行全站抓取，并逐页核对 sitemap 中的规范 URL、H1、canonical、Open Graph 与 HTTP 状态。
- 新增首页、workspace、Markdown 渲染、站点信息页、waitlist 与安全响应头回归测试。

## 26.714 - 2026-07-14

### Changed

- 根据最新 GSC 查询重写 README viewer 页面的 title、description、首屏说明与关键词覆盖，重点匹配 `readme viewer`、`readme online preview`、`readme file viewer` 和 `readme reader`。
- 将 README 页面 FAQ 扩充为 6 个自然语言问题，并同步 FAQPage 结构化数据。
- 将 Paste、File、Sample 和 URL 导入操作直接放到 README 落地页，减少进入首次渲染前的额外跳转。
- 让 `readme-viewer` entry point 和 `seo-landing` surface 贯穿首页曝光、来源选择与导入成功事件，便于后续按入口验证激活率。

### Tests

- 新增 README 查询覆盖、FAQ 数量、直接导入入口和 workspace 参数的回归测试。
- 保持其他 SEO 页面与刚修复的首页 Hero/Continue 布局行为不变。

## 26.713 - 2026-07-13

### Added

- Added a task-first landing flow for previewing, converting, and sharing Markdown, with direct file, folder, paste, GitHub/Gist, raw URL, share, and export entry paths.
- Added a six-question FAQ covering README preview, online Markdown viewing, Mermaid support, live editing, supported sources, and local-file privacy, with matching FAQ structured data.
- Added privacy-safe product funnel events, stronger workspace session restoration, and a complete store-submission asset and policy package.

### Changed

- Rebalanced the focused Markdown directory into a responsive four-card first row and three-card second row.
- Tightened workspace and PWA behavior around importing, session continuity, mobile installation, sharing, and performance.

### Fixed

- Fixed landing workflow actions that could overflow their cards at desktop widths.
- Fixed uneven landing-card geometry and expanded the FAQ beyond the previous three-item block.
- Fixed the collapsed tabs-sidebar button so it stays at the workspace upper-left edge in split, editor, and preview modes.
- 修复首页 Hero 被视口高度锁定后 URL 输入框与 `Open` 按钮溢出左侧卡片，以及 `Continue` 面板与表单重叠的问题。
- 收紧 Hero 标题比例，固定右侧示例预览高度并保留内部滚动，使 1376px、1179px、平板和移动端布局保持完整。
- 新增 Hero 自动高度、URL 表单边界、Continue 间距和响应式预览高度的 CSS 回归断言。

## 26.709 - 2026-07-09

### Added

- Added PWABuilder-ready manifest screenshots for desktop and mobile workspace surfaces.
- Added manifest shortcuts for the workspace, README workflow page, and Markdown feature page.
- Added a PWA Share Target route that opens shared URLs, text, and Markdown files in the workspace.
- Added a `web+markdownviewer:` protocol handler that resolves into the existing workspace source import flow.
- Added orientation, language, text direction, related-application preference, Edge side panel, note-taking, and display override manifest metadata.
- Added focused tests for the richer manifest, Share Target route, and protocol-handler source parsing.

### Changed

- Moved production service worker registration into an early inline HTML script so PWABuilder and browser scanners can detect it reliably.
- Bumped the service worker cache name for the updated app shell.

## 26.705 - 2026-07-05

### Added

- Added three bolder workspace reader templates: Blueprint, Zine, and Signal.
- Added template-specific reader, editor, preview-control, swatch, share-reader, and HTML export styling for blueprint grids, collage paper, scanlines, and terminal panels.
- Added English and Chinese labels and descriptions for the new templates.
- Added focused coverage for template classification, workspace rendering, night-mode styling, export HTML, and landing style guards.

### Changed

- Expanded the workspace theme system beyond conventional document skins so reader templates can carry more distinct visual texture and motion while still exporting clean HTML.
- Classified Signal as a dark workspace template so it participates in the saved dark-template preference flow.

## 26.630 - 2026-06-30

### Fixed

- Prevented translation and writing-assistant browser extensions from crashing the workspace or share readers when they rewrite React-managed Markdown DOM during file opening, tab changes, or reader updates.
- Marked the Markdown preview and editor surfaces as non-translatable so browser extensions are less likely to mutate the active document tree.

## 26.620 - 2026-06-20

### Added

- Added platform-aware keyboard shortcuts across the workspace, editor toolbar, preview reader, and share reader.
- Added a dedicated keyboard shortcuts popup that lists workspace, view, reading, editor, and context shortcuts with Mac and Windows columns.
- Added shortcut hints to toolbar buttons, reader controls, share actions, typography controls, tabs, dialogs, and overlay close affordances.

### Changed

- Changed shortcut labels to resolve safely after client mount so Mac users see Command-style hints without hydration mismatches.
- Changed share-reader shortcuts to use modified key combinations instead of global single-letter actions.

### Fixed

- Fixed shortcut-triggered HTML export from editor-only mode so the workspace mounts the preview before exporting instead of downloading empty HTML.

## 26.619 - 2026-06-19

### Changed

- Reworked workspace preview controls into the same icon-first control language on desktop and mobile, including the theme, typography, margin, and share actions.
- Changed editor and split mode transitions to default back to rich editing so formatting tools open on the styled editing surface.
- Tightened the mobile preview bottom control bar so its buttons fill the available width, the bar is shorter, and the former dark top edge is removed.
- Simplified immersive reading chrome by keeping only the centered close action in the top overlay and restoring the contents trigger to its original right-side floating position.
- Kept immersive reading at the normal preview width and line-height instead of narrowing the document while reading.

### Fixed

- Fixed left-sidebar resizing so pointer-down no longer jumps the separator, and dragging past the minimum width collapses the whole sidebar.
- Fixed mobile tab and contents overlays so tapping outside the active panel closes it predictably.
- Fixed Mermaid preview rendering so diagrams settle instead of staying in a rendering state or flashing while the reader scrolls.
- Fixed wide mobile tables by preserving horizontal scrolling instead of forcing too many columns into the viewport.
- Fixed the desktop preview share button and header controls so text labels no longer reappear beside the icons.

## 26.617 - 2026-06-17

### Added

- Added share-page workspace actions for opening a shared document, editing a local copy, and using a share as a template.
- Added local Recent/Continue panels on the homepage and workspace, backed by browser local storage.
- Added recent activity records for created shares, share copies/templates, and converted documents.
- Added share reader CTA tracking, workspace share-source tracking, and `share_created` events.
- Added a public-site color mode switcher with System, Light, and Dark controls in the landing navigation.
- Added real product screenshots for the homepage feature cards under `public/feature-screenshots/`.
- Added feature screenshot asset coverage for the corrected production WebP files.
- Added mobile breadcrumbs behavior coverage and CSS guards for the compact navigation layout.
- Added a book-style immersive reading overlay from workspace preview and share reader surfaces.

### Changed

- Expanded the homepage live preview sample height on tablet and mobile so it stays useful instead of collapsing into a short strip.
- Collapsed the mobile landing top-bar secondary actions into a breadcrumbs menu.
- Kept `Workspace` directly to the left of the mobile breadcrumbs trigger as the only standalone mobile top-bar action.
- Rebuilt the mobile breadcrumbs panel as an opaque, full-width menu with equal-width controls.
- Reordered mobile breadcrumbs menu links to `Pricing`, `Updates`, and `GitHub`, with visible GitHub text.
- Placed the language switcher and System/Light/Dark theme controls on one equal-width settings row.
- Updated README, the repository changelog, and the live changelog data as a single date-based update.

### Fixed

- Fixed the public-site dark mode palette so dark mode remains dark without the washed-gray low-contrast appearance.
- Replaced decorative/fake feature-card imagery with screenshots captured from the real homepage, workspace, share reader, install prompt, editor, and rendered Markdown surfaces.
- Rebuilt the `PWA file opening` feature screenshot from a production workspace capture without the Next.js development issue badge.
- Rebuilt the `Stored sharing and export` feature screenshot from a production share-reader capture without the Next.js development issue badge.

## 26.612 - 2026-06-12

### Added

- Added automatic light/dark site theming from the user's system color-scheme preference.
- Added separate workspace template memory for the user's most recent light template and most recent dark template.

### Changed

- Changed workspace startup to pick the saved light or dark template that matches the current system color scheme, while preserving the legacy template storage keys for compatibility.

## 26.611 - 2026-06-11

### Added

- Added a `/pricing` early-access waitlist page for Share Pro and Converter API interest without putting the free workspace behind a paywall.
- Added waitlist email validation, Resend confirmation email delivery, and confirmation-link handling before marking an address as verified.
- Added Neon/Postgres waitlist storage through `DATABASE_URL` or `POSTGRES_URL`, with Cloudflare D1 and local JSONL storage retained as fallbacks.

### Changed

- Updated Share Pro intent links from the share workflow to route into the waitlist page instead of sending users directly to the workspace.
- Updated waitlist API responses so failed confirmation email delivery returns an error instead of a false success state.
- Updated duplicate waitlist submissions so already verified emails stay verified and do not receive another confirmation email.

## 26.610 - 2026-06-10

### Added

- Added per-tab preview scroll restoration so each workspace tab reopens at the last reading position.
- Added a resizable workspace tab sidebar, matching the editor/preview split resize behavior.
- Added a direct Blank option to the new-tab dialog.
- Added preview line-height controls with L- and L+ buttons, persisted with the existing reader typography settings.

### Changed

- Changed new tabs to open at the top of the document instead of inheriting the previous tab's scroll position.
- Rebuilt the new-tab dialog around four equal vertical actions: Paste, Blank, File, and Folder.
- Replaced the editor toolbar's small text glyphs with consistent SVG icons, including a proper strikethrough icon.
- Updated workspace status messages so idle notifications disappear automatically after three seconds while loading statuses remain visible.
- Updated the floating contents panel scrollbar to follow dark workspace theme scrollbar colors.

## 26.609 - 2026-06-09

### Changed

- Updated the mobile workspace reader so the top bar automatically hides while scrolling down and returns when scrolling up.
- Changed the mobile preview bottom bar to stay hidden by default, with a floating bottom-right control that opens the reader controls only when needed.
- Added a mobile PWA install prompt that uses the native install flow when available and falls back to iOS/browser add-to-home-screen guidance.
- Improved the mobile PWA install prompt colors so its action buttons and text remain readable in dark workspace themes.
- Added focused workspace tests and layout guards for mobile header auto-hide behavior and the collapsible preview bottom bar.

## 26.604 - 2026-06-04

### Added

- Added server-stored share links through `/api/share`, with Vercel Blob support in production and a local file-store fallback for development.
- Added canonical `/share/{id}` pages for saved Markdown shares so shared documents have independent URLs instead of oversized client-only payloads.
- Added the full workspace preview reader controls to shared pages, including contents, typography, theme, font size, preview margin, and open-in-workspace behavior.

### Changed

- Changed sharing from compressed URL-state links to stored share records, improving link size, reliability, and public page crawlability.
- Kept legacy `md-...` share URLs readable while making new share links use the formal stored-share flow.
- Restored the top-left Markdownviewer logo on share pages.
- Fixed preview margin decrease/increase controls so M- and M+ update the actual reader margin instead of leaving the share page unchanged.
- Updated homepage, README, and product update copy for the production sharing workflow.

## 26.603 - 2026-06-03

### Added

- Added document-to-Markdown conversion for DOCX, PPTX, XLSX, XLS, CSV, HTML, JSON, XML, and text-heavy PDF files.
- Added a focused `/use-cases/document-to-markdown-converter` SEO page with FAQ coverage for supported formats, temporary server files, local tab persistence, and the no-OCR PDF boundary.
- Added homepage, README, `llms.txt`, sitemap, and structured-data discovery copy for the new conversion workflow.

### Changed

- Changed workspace preview margin controls to use evenly spaced percent levels so the final increase step no longer jumps abruptly to the widest layout.
- Converted files now appear in release copy as a workspace import path that opens directly in a new persistent local tab.

## 26.602 - 2026-06-02

### Added

- Added six focused long-tail SEO landing pages for README preview, GitHub Flavored Markdown, Mermaid diagrams, Markdown math, AI-generated Markdown, and online Markdown file viewing.
- Added homepage discovery links, sitemap entries, and `llms.txt` entries for the new SEO pages.
- Added FAQ and breadcrumb structured data to each SEO landing page.
- Added workspace preview margin controls and a workspace language switcher.
- Added homepage quick links for the six focused Markdown workflow pages.

### Changed

- Changed preview mode to default to the widest preview margin, with a 1:2:1 side/content/side reading ratio on desktop.
- Updated folder Markdown link handling so preview links remain stable during fast local-folder interactions.
- Improved share-link copying with a timeout and textarea fallback so the generated share link still appears when the Clipboard API stalls.
- Removed the remote Google Fonts build dependency and switched the monospace stack to local system fonts for more reliable production builds.

## 26.531 - 2026-05-31

### Added

- Added a public `/changelog` page and `/zh-CN/changelog` route with date-based product versions.
- Added latest deploy summaries to the homepage so new capabilities are visible without opening the repository.
- Added fixed top navigation on landing-style pages with language, GitHub, Workspace, and Changelog controls.

### Changed

- Updated homepage positioning to include local folder editing, persistent workspace tabs, PWA file handling, sharing, export, Chinese localization, and mobile layout fixes.
- Enlarged the mobile workspace new-tab import buttons for Paste, File, Folder, and URL.
- Refined the mobile preview bottom bar into larger app-style controls that use the available width.
- Mobile workspace now collapses the tab rail after a tab is created, imported, or selected so the reader can focus on the document.
- Mobile workspace now blurs the background when the tab rail is open and collapses it when the reader taps outside the rail.
- Landing and mobile workspace top navigation now sit flush to the top edge and span the viewport width.
- Share actions now expose the generated `/share/md-...` link as a visible, clickable URL after copying it.

## 26.530 - 2026-05-30

### Added

- Added Local Folder Workspace support for Chromium desktop browsers through the File System Access API.
- Added folder file browsing, new Markdown file creation, relative Markdown link navigation, and save-to-disk behavior.
- Added folder conflict handling and reconnect states for local folder sessions.

### Changed

- Refined the mobile workspace chrome, preview mode, and tab import flow.
- Improved PWA file tab handling so operating-system-opened Markdown files land in dedicated workspace tabs.

## 26.529 - 2026-05-29

### Added

- Added zh-CN landing and workspace routes with localized metadata and controls.
- Added installable PWA metadata, service worker support, and Markdown file handlers.
- Added desktop launch handling for Markdown files opened through the operating system.

## 0.2.0 - 2026-05-30

### Added

- Added installable PWA metadata through `manifest.webmanifest`.
- Added a service worker for the app shell and static assets.
- Added desktop PWA file handling for Markdown files, including `.md`, `.markdown`, `.mdx`, `.mdown`, `.mkd`, and `.txt`.
- Added workspace launch handling so files opened from the operating system load into a new Markdown workspace tab.
- Added test coverage for the PWA manifest and launch queue file opening path.

### Changed

- Documented PWA installation and Markdown file opening behavior in the README.

### Notes

- System-level file association depends on browser support. Chromium-based desktop browsers support this path; iOS Safari does not support manifest file handlers.

## 0.1.0 - 2026-04-18

### Added

- Initial open-source Markdown viewer workspace.
- Live Markdown editing and preview.
- GitHub Flavored Markdown, Mermaid diagrams, KaTeX math, syntax-highlighted code blocks, local files, pasted Markdown, and remote URL import.
