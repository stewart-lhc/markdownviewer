# Changelog

All notable changes to this project are documented in this file.

## 26.717 - 2026-07-17

### Added

- 新增 MIT 许可的 Markdown Rendering Compatibility Fixture v1.0.0 portable bundle，包含 raw `.md`、机器可读 expected results、相对图片/文档资源、12 个稳定 case 和独立版本策略；它是有限测试标准，不声明完整 CommonMark/GitHub conformance，也不包含竞品排名。
- 新增 `/workspace?sample=compatibility-v1` 一键打开入口：直接读取内置 fixture，不触发远程抓取或限流，并使用 canonical fixture context 解析相对资源；英中 workspace metadata 保持 `noindex`。
- 新增 `/compatibility/markdown-rendering` Compatibility Lab：以单一 canonical 静态页公开 fixture hash、复现方法、Markdownviewer、GitHub Web 与 `commonmark.js 0.31.2` 的逐 case 观察结果、已知差异、公开 JSON、commit-pinned inputs、append-only observation record 和真实截图；不计算兼容率或声明排名。
- 为 Compatibility Lab 增加 Dataset/Breadcrumb structured data、真实更新时间 sitemap、首页 research asset 内链，以及只包含低基数 `asset_kind` 的 view/download/open 归因。
- 新增中文开发者发布 runbook、机器可读渠道门禁、五份渠道专属素材和 T+14 测量模板；Show HN 与 r/opensource 只提供事实 brief，保留维护者从空白开始亲自写作和逐渠道人工确认。

### Changed

- 新增 `awesome-list`、`show-hn`、`reddit`、`uneed`、`product-hunt` 五个固定低基数发布入口；合法 query entry 优先于页面 fallback，并从首页或 Compatibility Lab 贯穿 Workspace，同时让 `page` 独立记录实际页面。

### Tests

- 新增 fixture/TypeScript、expected-results/JSON、版本、许可证、UTF-8/LF 与 public asset parity 回归。
- 使用完整 fixture 覆盖 CommonMark 结构、GFM、footnote、syntax highlight、Mermaid、KaTeX、相对资源、危险 URL、长文 checkpoint、raw HTML 边界和 soft-break profile。
- 新增 Lab data/public JSON/case order/hash/screenshot parity、静态主体、metadata、structured data、sitemap、首页发现、StrictMode view 去重和 analytics 隐私回归。

## 26.716 - 2026-07-16

### Fixed

- 加固 `/api/import` 与 `/workspace?source=` 共用的服务端抓取边界：逐跳校验 URL、DNS 和实际 socket 地址，阻止私网、保留地址、DNS rebinding、重定向循环与私网跳转。
- 将远程响应改为带整体 deadline 的有界 byte 流读取，拒绝超限、非 identity 压缩、HTML 和不受支持的媒体类型，同时保留 GitHub raw、Gist、plain Markdown 与多字节文本兼容。
- 修复首页示例预览错误输出第二个 `<h1>`，并为本身没有一级标题的 workspace 文档提供只供辅助技术和搜索引擎使用的页面标题。
- 为带查询参数的 workspace 工具状态增加 `noindex` 与规范 URL，并将这些工具链接标记为不参与正常抓取，消除重复标题、重复描述和无标题参数页。
- 修复空标题锚点、隐藏区域可聚焦、按钮可访问名称、表格缺少名称、缺少跳转主内容入口等可访问性问题。
- 修复失效的示例链接和缩略图链接，移除被 Cloudflare Email Protection 改写的明文邮箱链接。

### Added

- 为经过验证的远程 README 增加来源上下文，使相对图片和文档链接在 workspace、分享页与沉浸阅读中按原仓库或远程文档位置解析。
- 支持直接导入 `https://github.com/owner/repo` 仓库根 URL，通过 GitHub README API 自动识别默认分支，并仅接受 Markdown family、无扩展名和明确的纯文本 README；RST、AsciiDoc 等格式返回稳定的不支持错误。
- 为 GitHub README API 增加 16 MiB 总预算、128 条上限的短 TTL LRU 正负缓存、同仓库并发请求去重和最多 8 个不同仓库的进程内并发保护，减少匿名 API 配额与实例资源消耗。
- 新增 Neon/Postgres 原子远程导入限流，API 与 SSR workspace 入口共享计数，并提供稳定错误 code、`429`、`RateLimit-*` 与 `Retry-After` 响应契约。
- 新增中文远程导入安全 runbook，记录生产必需环境变量、fail-closed 行为、阈值、时钟假设、部署验收与故障排查。
- 为全站补齐 Open Graph 图片和大图 Twitter Card，并优化过长或过短的页面 title、description。
- 新增 CSP、`X-Frame-Options`、`X-Content-Type-Options`、Referrer Policy 与 Permissions Policy 响应头。
- 新增 `/index.md`、`/AGENTS.md`，更新 `/llms.txt`，并支持首页通过 `Accept: text/markdown` 获取机器可读版本。
- 补充隐私页子处理者说明、waitlist 蜜罐字段和 workspace 示例图片预加载提示。
- 新增明确的 `activation_completed` 事件，将真实用户导入与历史 `first_render` 技术渲染事件分开。
- 新增中文 GA4 获取、导入、激活事件契约与 production cutover runbook。
- 新增 Starter、Sample、Landing File/Paste、初始 GitHub/Gist/remote URL、失败归因与隐私边界的组件及集成回归测试。

### Changed

- 让远程来源上下文随标签页恢复、share 创建和从 share 打开 workspace 的流程保留，同时兼容没有该字段的旧 stored、seeded 与 legacy share；普通粘贴、本地文件和旧 share 不会凭空获得远程 base。
- HTML 导出继续读取已渲染的绝对安全 URL，PDF 继续打印同一渲染 DOM，避免形成第二套相对资源重写规则。
- GitHub API 与 raw 回退请求继续复用逐跳 DNS/IP pinning、重定向、deadline、媒体类型和响应大小边界；共享底层请求拥有独立 10 秒 deadline，raw bytes 使用严格 UTF-8 解码。客户端保留稳定错误 code，workspace URL 与剪贴板 URL 失败均发送不含源 URL 的低基数 `import_failed`。
- 将 `/api/import` 收窄为 JSON URL 导入端点；浏览器粘贴 Markdown 继续在本地处理，不进入服务端请求体或远程限流。
- 让 `entry_point` 和低基数 `source_kind` 从 Landing、pending import 和服务端初始文档解析贯穿 Workspace。
- 保留 `first_render`、`import_success` 和 `successful_job` 历史事件，同时避免 Starter、Sample、share 与恢复标签页计入核心激活。
- 将产品事件属性限制在低基数字段白名单内，并阻止正文、完整 URL、文件名、文档标题和 share id 进入 analytics payload。

### Tests

- 新增远程 README 相对图片与链接、share/标签页上下文 round-trip、旧 share 向后兼容、危险 scheme、编码路径与仓库根越界拒绝，以及 HTML/PDF 复用渲染 DOM 的回归覆盖。
- 新增 GitHub 仓库根 URL、非 `main` 默认分支、Markdown/纯文本与 RST 格式边界、404/private/empty/no-README/rate-limit、metadata schema、严格 base64/raw UTF-8、缓存 TTL/总字节/LRU、并发去重/上限和 analytics 隐私回归。
- 新增 DNS 私网/保留地址、DNS rebinding 固定目标、逐跳重定向、整体超时、chunked 超限、媒体类型、HTML sniff、请求体上限、稳定错误与跨实例持久化限流回归。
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
