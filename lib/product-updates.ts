import type { Locale } from "@/lib/i18n/locales";

type LocalizedUpdate = {
  highlights: string[];
  summary: string;
  title: string;
};

export type ProductUpdate = {
  date: string;
  version: string;
  en: LocalizedUpdate;
  "zh-CN": LocalizedUpdate;
};

export const productUpdates: ProductUpdate[] = [
  {
    version: "26.1224",
    date: "2026-12-24",
    en: {
      title: "Full embedded Workspace on the homepage and real-screenshot showcases",
      summary:
        "The homepage hero now embeds the full Markdownviewer Workspace without the left sidebar rail, and the Features, Use Cases, and all eight guide pages showcase freshly captured 2x Retina workspace screenshots with interactive walkthroughs.",
      highlights: [
        "Try Rich/Raw editing, formatting tools, split pane, 13 isolated reading themes, typography, Immersive Reader, outline TOC, real Mermaid SVGs, KaTeX math, export, and share links right inside the / and /zh-CN hero.",
        "Refreshed the brand system around a blue-ink editorial palette with Newsreader, IBM Plex Mono, and a lazy-subset Chinese title font, synced across light and dark HTML exports.",
        "Redesigned /features, /use-cases, and all eight detail pages with 24 real 1440×855 product screenshots, auto-advancing walkthroughs, a 4-theme swatch switcher, a Paper vs. Night comparison slider, and click-to-zoom lightbox.",
        "Added import/share rate limiting, privacy-masked analytics path handling, a share:admin CLI, updated sitemap image entries, and refreshed llms.txt / llms-full.txt / AGENTS.md discovery docs."
      ]
    },
    "zh-CN": {
      title: "首页首屏嵌入完整工作区，场景与功能页全面升级为真实截图动态演示",
      summary:
        "首页 Hero 区域现已直接嵌入去掉左侧栏的完整 Markdownviewer 工作区；功能页、场景页及全部 8 个专题内页均已替换为 2x Retina 真实产品截图与交互式动态演示。",
      highlights: [
        "在英文与中文首页首屏即可体验富文本/源码双模编辑、格式工具栏、可拖拽分屏、13 套独立隔离主题、排版控制、沉浸式阅读、悬浮目录、真实 Mermaid SVG 与 KaTeX 公式、导出与分享。",
        "全面升级为蓝墨编辑视觉体系，搭配 Newsreader、IBM Plex Mono 与按需加载的中文字体子集，并同步浅色与深色 HTML 导出样式。",
        "重做 /features、/use-cases 及全部 8 个详情内页，内置 24 张 1440×855 真实产品截图、多步骤自动轮播导览、4 主题色板切换、Paper/Night 可拖拽对比滑块与原生灯箱放大预览。",
        "补齐导入/分享接口限流、隐私脱敏统计配置与 share:admin 管理脚本，并同步更新站点地图图片条目及 llms.txt / llms-full.txt / AGENTS.md。"
      ]
    }
  },
  {
    version: "26.1221",
    date: "2026-12-21",
    en: {
      title: "Click the preview to edit the matching Markdown",
      summary:
        "Split view now keeps the active line at the same height in both panes. Click preview text, a table row or a line of code to move the caret back to its source.",
      highlights: [
        "Jump from Mermaid flowchart nodes, edges and sequence messages to their definitions. Drag to pan the diagram.",
        "Inline math stays aligned with the surrounding text. Click a display equation to edit the formula inside its delimiters.",
        "Reopen up to ten recently closed documents and see whether edits are stored in the browser or saved to a file.",
        "Search the outline, keep your place when entering immersive reading and print long documents across multiple pages."
      ]
    },
    "zh-CN": {
      title: "单击预览，回到对应的 Markdown 源码",
      summary:
        "分屏时，编辑行与预览行会在同一高度高亮。单击右侧正文、表格行或代码，左侧光标就会回到对应位置。",
      highlights: [
        "单击 Mermaid 流程图节点、连线或时序图消息可定位到对应定义，拖动仍可平移图表。",
        "行内公式和正文一起高亮。单击独立公式可直接编辑定界符之间的内容。",
        "可以恢复最近关闭的 10 份文档。保存状态会区分浏览器暂存和写回文件。",
        "目录支持搜索，切换沉浸阅读时保留阅读位置，长文档打印会自动分页。"
      ]
    }
  },
  {
    version: "26.1216",
    date: "2026-12-16",
    en: {
      title: "Interactive homepage workbench, performance overhaul, and SEO/AEO upgrade",
      summary:
        "Redesigned the homepage around an instant split-pane Markdown viewer and editor, cut public CSS and client bundle payloads, and expanded technical SEO and AI-engine optimization across all routes.",
      highlights: [
        "Launched an above-the-fold interactive split-pane Markdown workbench on / and /zh-CN with live typing, sample presets, drag-and-drop .md loading, and one-click Workspace handoff.",
        "Split workspace styles into app/workspace.css (-70% public CSS), lazy-loaded KaTeX and workspace dialogs, and isolated EN/zh-CN dictionaries to accelerate initial load.",
        "Added /features, /use-cases, and /features/markdown-editor-online landing pages, upgraded /use-cases/readme-viewer, unified semantic <details> FAQs, and added MIT license metadata and x-default sitemap alternates.",
        "Published llms-full.txt, bilingual index.md / index.zh-CN.md content negotiation with Vary: Accept, and a homepage capability matrix."
      ]
    },
    "zh-CN": {
      title: "首页交互式工作台重构、性能大幅减负与 SEO/AEO 全面升级",
      summary:
        "将首页重构为首屏即用的分栏 Markdown 查看与编辑工作台，大幅削减公共 CSS 与客户端 JS 体积，并全面完善搜索引擎与 AI 检索（AEO）结构化发现能力。",
      highlights: [
        "在英文与中文首页首屏上线交互式分栏工作台，支持实时输入预览、多组示例预设、拖入 .md 文件及一键带入完整工作区。",
        "将工作区样式拆分至 app/workspace.css（公共首屏阻塞 CSS 缩减 70%），实现 KaTeX 与弹窗按需懒加载及中英文词典隔离。",
        "新增 /features、/use-cases 与 /features/markdown-editor-online 专题页，重点升级 /use-cases/readme-viewer，统一语义化 <details> 问答折叠并补全 sitemap x-default 与开源协议结构化数据。",
        "同步完善 llms-full.txt、中英文 index.md / index.zh-CN.md 协商与首页能力对比矩阵。"
      ]
    }
  },
  {
    version: "26.716",
    date: "2026-07-16",
    en: {
      title: "Full-site SEO, accessibility, and crawler hardening",
      summary:
        "A production-led audit corrected homepage heading structure, consolidated crawlable workspace URLs, completed social metadata, and hardened the site for search engines, assistive technology, and machine-readable discovery.",
      highlights: [
        "Restored one H1 per canonical page, including the homepage live sample and workspace documents without their own top-level heading.",
        "Marked parameterized workspace states noindex with canonical URLs and removed utility-state links from the crawl graph.",
        "Completed Open Graph images, metadata, heading anchors, table labels, skip navigation, focus behavior, privacy disclosures, and security response headers.",
        "Published current llms.txt, AGENTS.md, and Markdown content negotiation while adding regression coverage for the corrected SEO and accessibility behavior."
      ]
    },
    "zh-CN": {
      title: "全站 SEO、可访问性与爬虫治理",
      summary:
        "基于生产站全量抓取修复首页标题层级，收敛可抓取的 workspace URL，补齐社交元数据，并加强搜索引擎、辅助技术与机器可读发现能力。",
      highlights: [
        "恢复每个规范页面只有一个 H1，并处理首页示例预览和缺少一级标题的 workspace 文档。",
        "为带参数的 workspace 状态增加 noindex 与规范 URL，同时把工具状态链接移出正常抓取图。",
        "补齐 Open Graph 图片、元数据、标题锚点、表格标签、跳转主内容、焦点行为、隐私披露与安全响应头。",
        "更新 llms.txt、AGENTS.md 与 Markdown 内容协商，并为已修复的 SEO 和可访问性行为增加回归测试。"
      ]
    }
  },
  {
    version: "26.714",
    date: "2026-07-14",
    en: {
      title: "Query-led README preview and direct activation",
      summary:
        "The README viewer page now matches the search intents already reaching it and lets visitors paste, open, sample, or load a README URL without an extra handoff.",
      highlights: [
        "Rewrote README metadata and opening copy around the live README viewer, file preview, online preview, and reader queries appearing in Search Console.",
        "Added a six-question README FAQ with matching FAQ structured data for local files, raw GitHub URLs, GFM rendering, editing, and browser-local privacy.",
        "Moved Paste, File, Sample, and URL actions directly onto the README landing page and preserved the readme-viewer entry point through workspace activation events.",
        "Added focused SEO route and content regression coverage while leaving the recently fixed homepage Hero layout unchanged."
      ]
    },
    "zh-CN": {
      title: "查询词驱动的 README 预览与直接激活",
      summary:
        "README viewer 页面现在直接匹配已产生展示的搜索意图，并允许访客无需额外跳转即可粘贴、打开、载入示例或输入 README URL。",
      highlights: [
        "根据 Search Console 已出现的 README viewer、file preview、online preview 和 reader 查询重写元数据与首屏文案。",
        "新增 6 个 README FAQ，并同步 FAQ 结构化数据，覆盖本地文件、GitHub raw URL、GFM、编辑和浏览器本地隐私。",
        "将 Paste、File、Sample、URL 操作直接放到 README 落地页，并让 readme-viewer 入口参数贯穿 workspace 激活事件。",
        "补充 SEO 路由与内容回归测试，同时保持刚修复的首页 Hero 布局不变。"
      ]
    }
  },
  {
    version: "26.713",
    date: "2026-07-13",
    en: {
      title: "Task-first landing and anchored workspace navigation",
      summary:
        "Markdownviewer now leads with the job users need to finish, keeps workspace navigation anchored at the upper-left edge, and gives README, online viewer, Mermaid, editing, source, and privacy questions clearer answers.",
      highlights: [
        "Reframed the landing page around preview, conversion, and sharing workflows with direct import paths and clearer local-first guidance.",
        "Balanced the focused Markdown directory into a responsive 4 + 3 layout and expanded the FAQ with synchronized structured data.",
        "Kept the collapsed tabs-sidebar toggle at the workspace upper-left edge in split, editor, and preview modes.",
        "Added privacy-safe product funnel events, stronger workspace session handling, and a complete store-submission asset and policy package.",
        "Fixed the landing Hero so URL controls stay inside the left card, Continue starts below it, and the sample preview keeps a stable scrollable height.",
        "Added regression coverage for landing layout, FAQ content, workspace navigation placement, PWA behavior, analytics, and session restoration."
      ]
    },
    "zh-CN": {
      title: "任务优先的首页与稳定的 workspace 导航",
      summary:
        "Markdownviewer 现在优先呈现用户要完成的任务，将 workspace 导航稳定锚定在页面左上角，并更直接地回答 README、在线预览、Mermaid、编辑、来源与隐私问题。",
      highlights: [
        "首页按预览、转换和分享三类任务重新组织，补充直接导入路径与更清晰的 local-first 说明。",
        "将 Markdown 专题目录调整为响应式 4 + 3 布局，并扩充 FAQ，同时同步结构化数据。",
        "侧栏折叠后，tabs sidebar 按钮在 split、editor 和 preview 模式中始终保持在 workspace 左上角。",
        "新增隐私安全的产品漏斗事件、更可靠的 workspace session 恢复，以及完整的应用商店提交资产与政策材料。",
        "修复首页 Hero 的 URL 控件越框和 Continue 重叠问题，并为示例预览恢复稳定的可滚动高度。",
        "补充首页布局、FAQ、workspace 导航位置、PWA 行为、analytics 和 session 恢复的回归测试。"
      ]
    }
  },
  {
    version: "26.709",
    date: "2026-07-09",
    en: {
      title: "PWABuilder-ready install and sharing metadata",
      summary:
        "Markdownviewer now exposes a richer PWA package surface with early service worker registration, install screenshots, workspace shortcuts, Share Target handling, and fuller manifest metadata for PWABuilder validation.",
      highlights: [
        "Moved production service worker registration into the initial HTML so PWA scanners can detect the active worker reliably.",
        "Added desktop and mobile manifest screenshots, orientation, language, direction, display override, related-application preference, Edge side panel, and note-taking metadata.",
        "Added app shortcuts for the workspace, README workflow, and Markdown feature page.",
        "Added a Share Target route for shared URLs, text, and Markdown files, plus a web+markdownviewer protocol handler that flows into existing workspace imports."
      ]
    },
    "zh-CN": {
      title: "面向 PWABuilder 的安装和分享元数据",
      summary:
        "Markdownviewer 扩展了 PWA 打包表面：更早注册 service worker，补齐安装截图、workspace 快捷入口、Share Target 和更完整的 manifest 元数据，用于通过 PWABuilder 校验。",
      highlights: [
        "将生产环境 service worker 注册提前到首屏 HTML，让 PWA 扫描器可以稳定识别已激活的 worker。",
        "新增桌面和移动端 manifest 截图，并补齐 orientation、lang、dir、display_override、related application preference、Edge side panel 和 note-taking 元数据。",
        "新增 workspace、README workflow 和 Markdown feature page 的应用快捷入口。",
        "新增 Share Target 路由，支持从系统分享 URL、文本和 Markdown 文件，同时加入 web+markdownviewer protocol handler 并复用现有 workspace 导入流程。"
      ]
    }
  },
  {
    version: "26.705",
    date: "2026-07-05",
    en: {
      title: "Bolder workspace reader templates",
      summary:
        "Markdownviewer now gives the workspace three more expressive reader templates: Blueprint, Zine, and Signal, each with distinct HTML texture, export styling, and localized controls.",
      highlights: [
        "Added Blueprint, Zine, and Signal reader templates with blueprint grids, collage paper, scanlines, terminal panels, and template-specific Markdown treatments.",
        "Extended workspace theme memory, share readers, preview controls, swatches, and HTML export so the new templates behave like first-class reading modes.",
        "Added English and Chinese theme labels plus focused tests for template classification, export HTML, workspace rendering, night-mode CSS, and landing style coverage."
      ]
    },
    "zh-CN": {
      title: "更大胆的 workspace 阅读模板",
      summary:
        "Markdownviewer 为 workspace 新增 Blueprint、Zine 和 Signal 三套更有表现力的阅读模板，带有独立 HTML 纹理、导出样式和本地化控制。",
      highlights: [
        "新增 Blueprint、Zine、Signal 阅读模板，覆盖蓝图网格、拼贴纸张、扫描线、终端面板和模板专属 Markdown 表现。",
        "扩展 workspace 模板记忆、分享阅读器、预览控制、色板和 HTML 导出，让新模板成为完整的一等阅读模式。",
        "新增英文和中文主题文案，并补充模板分类、HTML 导出、workspace 渲染、夜间模式 CSS 和首页样式测试。"
      ]
    }
  },
  {
    version: "26.630",
    date: "2026-06-30",
    en: {
      title: "Browser extension crash guard for Markdown readers",
      summary:
        "Markdownviewer now protects the workspace and share readers from translation and writing-assistant extensions that rewrite React-managed Markdown DOM while files or tabs are changing.",
      highlights: [
        "Added an early DOM guard for extension-induced removeChild and insertBefore parent mismatches.",
        "Marked Markdown preview and editor surfaces as non-translatable to reduce third-party DOM rewrites.",
        "Kept local Markdown file opening, Mermaid rendering, and the preview reader stable when extension-mutated nodes are present."
      ]
    },
    "zh-CN": {
      title: "Markdown 阅读器浏览器扩展崩溃防护",
      summary:
        "Markdownviewer 现在可以防止翻译和写作助手类浏览器扩展在文件或 tab 切换时改写 React 管理的 Markdown DOM，从而拖垮 workspace 和分享阅读器。",
      highlights: [
        "新增首屏 DOM guard，处理扩展导致的 removeChild 和 insertBefore 父子关系错位。",
        "将 Markdown 预览和编辑器 surface 标记为不可翻译，降低第三方扩展改写活动文档树的概率。",
        "在存在扩展改写节点的情况下，保持本地 Markdown 文件打开、Mermaid 渲染和预览阅读器稳定。"
      ]
    }
  },
  {
    version: "26.620",
    date: "2026-06-20",
    en: {
      title: "Platform-aware keyboard shortcuts",
      summary:
        "Markdownviewer added desktop keyboard shortcuts across the workspace, editor, preview reader, and share reader, with Mac/Windows shortcut hints and a dedicated shortcut help popup.",
      highlights: [
        "Added workspace shortcuts for new tabs, imports, folder opening, save, share, export, search, sidebar toggling, mode switching, contents, immersive reading, typography, and pane focus.",
        "Added editor shortcut hints for common formatting actions while preserving the existing rich and raw editor behavior.",
        "Added share-reader shortcuts for reading controls and share actions using modified combinations instead of global single-letter keys.",
        "Tooltips now show the active platform shortcut, and the shortcut help popup lists both Mac and Windows combinations.",
        "Shortcut platform detection now updates after client mount to avoid Mac/Windows hydration mismatches.",
        "HTML export from editor-only mode now waits for the preview to mount before downloading, preventing empty shortcut-triggered exports."
      ]
    },
    "zh-CN": {
      title: "平台感知快捷键",
      summary: "Markdownviewer 为 workspace、编辑器、预览阅读器和分享阅读器新增桌面快捷键，并通过 tooltip 与专门弹窗区分 Mac / Windows 快捷键。",
      highlights: [
        "新增 workspace 快捷键，覆盖新建 tab、导入、打开文件夹、保存、分享、导出、搜索、sidebar、模式切换、目录、沉浸阅读、排版调整和面板聚焦。",
        "编辑器常用格式化动作现在会显示快捷键提示，同时保留现有 rich/raw 编辑行为。",
        "分享阅读器新增阅读控制和分享动作快捷键，并使用带修饰键的组合，避免全局单字母误触。",
        "按钮 tooltip 会显示当前平台快捷键，快捷键弹窗同时列出 Mac 和 Windows 组合。",
        "快捷键平台识别改为 client mount 后更新，避免 Mac / Windows 首屏 hydration mismatch。",
        "editor-only 模式下触发 HTML 导出时会先等待预览挂载，避免快捷键导出空 HTML。"
      ]
    }
  },
  {
    version: "26.619",
    date: "2026-06-19",
    en: {
      title: "Workspace chrome, reader controls, and Mermaid stability",
      summary:
        "Markdownviewer tightened the workspace reader chrome with icon-only controls, steadier sidebar resizing, predictable mobile overlays, stable Mermaid diagrams, and a cleaner mobile preview control bar.",
      highlights: [
        "Desktop and mobile preview controls now use the same icon-first language for theme, typography, margin, and sharing actions.",
        "The left workspace sidebar no longer jumps on pointer-down and now collapses when dragged past the minimum width.",
        "Mobile tab and contents overlays now close predictably when the reader taps outside the active panel.",
        "Mermaid diagrams now settle in preview instead of staying in a rendering state or flashing while the document scrolls.",
        "Wide mobile tables keep horizontal scrolling instead of squeezing too many columns into the viewport.",
        "Editor and split mode transitions now default back to rich editing.",
        "The mobile preview bottom control bar is shorter, fills the available width with equal buttons, and no longer shows the dark top edge.",
        "Immersive reading keeps the normal preview width and line-height, removes the extra settings button, and leaves only a lightly transparent centered close action."
      ]
    },
    "zh-CN": {
      title: "Workspace 控制层、阅读控制和 Mermaid 稳定性",
      summary: "Markdownviewer 优化了 workspace 阅读控制层：统一图标按钮、稳定 sidebar 拖拽、修复移动端覆盖层关闭、稳定 Mermaid 图表，并压低移动端预览底部控制栏。",
      highlights: [
        "桌面端和移动端预览控制统一为图标优先，包括主题、排版、留白和分享动作。",
        "左侧 workspace sidebar 点击分隔条不再跳动，并支持向左拖过最小宽度后自动整栏收起。",
        "移动端 tab 和目录覆盖层现在点击面板外部会稳定关闭。",
        "Mermaid 图表不再卡在 rendering 状态，也不会在文档滚动时反复闪烁。",
        "移动端宽表格保留横向滚动，不再强行挤压过多列。",
        "切换到 editor 或 split mode 时默认回到 rich 编辑。",
        "移动端预览底部控制栏更矮，按钮等宽铺满，并移除了顶部黑边。",
        "沉浸阅读保持原预览宽度和行距，移除额外设置按钮，中间只保留带透明度的关闭按钮。"
      ]
    }
  },
  {
    version: "26.617",
    date: "2026-06-17",
    en: {
      title: "Share growth, theme polish, screenshots, and mobile navigation",
      summary:
        "Markdownviewer shipped the share growth loop, local recent activity, public-site theme controls, real feature screenshots, and a cleaned-up mobile breadcrumbs menu in one June 17 update.",
      highlights: [
        "Share pages now offer Open in workspace, Edit a copy, and Use as template actions.",
        "The workspace and homepage now surface local Recent and Continue activity for shares, share copies/templates, and converted documents.",
        "Added System, Light, and Dark controls for the public site and fixed the washed-gray dark mode palette.",
        "Expanded the mobile and tablet live preview sample and replaced decorative feature cards with real product screenshots.",
        "Rebuilt the PWA file opening and stored sharing/export feature screenshots without the Next.js development overlay.",
        "Kept Workspace directly to the left of the mobile breadcrumbs trigger.",
        "Changed the breadcrumbs panel to an opaque full-width mobile sheet with equal-width controls.",
        "Reordered the menu to Pricing, Updates, and GitHub with visible GitHub text.",
        "Placed language and System/Light/Dark theme controls on one equal-width settings row.",
        "Added a book-style immersive reading overlay from workspace preview and share reader surfaces.",
        "Added tests for recent activity, feature screenshot assets, theme switching, and mobile breadcrumbs behavior."
      ]
    },
    "zh-CN": {
      title: "分享增长、主题修复、真实截图和移动端导航",
      summary: "Markdownviewer 将分享增长闭环、本地最近记录、公开站点主题控制、真实功能截图和移动端 breadcrumbs 菜单修复合并为 6 月 17 日的一次更新。",
      highlights: [
        "分享页新增在工作区打开、编辑副本、作为模板使用三个动作。",
        "workspace 和首页现在会显示本地 Recent / Continue 记录，覆盖分享、分享副本/模板和转换文档。",
        "公开站点新增 System、Light、Dark 控制，并修复灰蒙蒙的深色模式配色。",
        "放大移动端和平板首页 live preview sample，并用真实产品截图替换装饰性功能图。",
        "重新生成 PWA file opening 和 Stored sharing/export 功能截图，去掉 Next.js development overlay。",
        "Workspace 保持紧挨在移动端 breadcrumbs 触发按钮左边。",
        "breadcrumbs 面板改为移动端全宽实体背景，所有控制等宽铺满。",
        "菜单顺序调整为 Pricing、Updates、GitHub，并给 GitHub 加上可见文字。",
        "语言切换和 System/Light/Dark 主题控制放在同一行并等宽排列。",
        "workspace 预览和分享页新增书本式沉浸阅读层，只保留正文、排版、导航和细进度条。",
        "新增最近记录、功能截图资产、主题切换和移动端 breadcrumbs 行为测试。"
      ]
    }
  },
  {
    version: "26.612",
    date: "2026-06-12",
    en: {
      title: "System-aware site theming and workspace template memory",
      summary:
        "Markdownviewer now follows the user's system light/dark preference on public pages and remembers separate workspace templates for light and dark reading modes.",
      highlights: [
        "Added automatic light/dark site theming from the user's system color-scheme preference.",
        "Added separate workspace template memory for the most recent light template and the most recent dark template.",
        "Workspace startup now selects the saved light or dark template that matches the current system color scheme.",
        "Kept legacy workspace template storage keys compatible for returning users."
      ]
    },
    "zh-CN": {
      title: "跟随系统的站点主题和 workspace 模板记忆",
      summary: "Markdownviewer 现在会让公开页面跟随用户系统的亮/暗偏好，并为 workspace 的亮色和暗色阅读模式分别记住最近模板。",
      highlights: [
        "新增跟随系统 color-scheme 的自动亮/暗站点主题。",
        "为最近使用的亮色模板和暗色模板分别保存 workspace 模板记忆。",
        "workspace 启动时会选择与当前系统色彩偏好匹配的已保存模板。",
        "保留旧版 workspace 模板存储键，避免影响回访用户。"
      ]
    }
  },
  {
    version: "26.611",
    date: "2026-06-11",
    en: {
      title: "Early-access waitlist and verified email capture",
      summary:
        "Markdownviewer added a pricing waitlist for future Share Pro and Converter API workflows while keeping the free workspace open.",
      highlights: [
        "Added a /pricing early-access waitlist page for Share Pro and Converter API interest.",
        "Added waitlist email validation, Resend confirmation email delivery, and confirmation-link handling before verification.",
        "Added Neon/Postgres waitlist storage through DATABASE_URL or POSTGRES_URL in production.",
        "Kept Cloudflare D1 and local JSONL storage as compatibility and development fallbacks.",
        "Updated Share Pro intent links from the share workflow to route into the waitlist page."
      ]
    },
    "zh-CN": {
      title: "早期访问 waitlist 和邮箱确认",
      summary: "Markdownviewer 为未来的 Share Pro 和 Converter API 工作流加入定价页 waitlist，同时保持免费 workspace 开放。",
      highlights: [
        "新增 `/pricing` 早期访问 waitlist，用于收集 Share Pro 和 Converter API 兴趣。",
        "新增邮箱校验、Resend 确认邮件和确认链接处理，确认后才标记为 verified。",
        "生产环境新增通过 DATABASE_URL 或 POSTGRES_URL 使用 Neon/Postgres 存储 waitlist。",
        "保留 Cloudflare D1 和本地 JSONL 存储作为兼容和开发 fallback。",
        "分享工作流里的 Share Pro 意向入口现在会进入 waitlist 页面。"
      ]
    }
  },
  {
    version: "26.610",
    date: "2026-06-10",
    en: {
      title: "Desktop workspace reading controls",
      summary:
        "Markdownviewer now keeps long workspace sessions steadier with per-tab reading positions, cleaner import choices, and more precise reader typography.",
      highlights: [
        "Each workspace tab now remembers its own preview scroll position and restores it when you switch back.",
        "New tabs open at the top of the document instead of inheriting the previous tab's scroll position.",
        "The left tab sidebar can now be resized with the same drag-and-keyboard feel as the editor/preview split.",
        "The new-tab dialog now uses four equal vertical actions: Paste, Blank, File, and Folder.",
        "Editor toolbar actions now use consistent SVG icons, including a proper strikethrough icon.",
        "Preview typography controls now include L- and L+ line-height controls that persist with the reader settings.",
        "Idle workspace status messages now disappear automatically after three seconds, while loading statuses stay visible.",
        "The floating contents panel scrollbar now follows dark workspace theme colors."
      ]
    },
    "zh-CN": {
      title: "桌面端 workspace 阅读控制",
      summary: "Markdownviewer 现在让长文档 workspace 更稳定：每个 tab 保留自己的阅读位置，导入入口更干净，预览排版也能细调。",
      highlights: [
        "每个 workspace tab 都会记住自己的预览滚动位置，切回时自动恢复。",
        "新建 tab 默认从文档顶部打开，不再继承上一个 tab 的滚动位置。",
        "左侧 tab 栏现在可以拖拽调整宽度，交互与编辑器/预览分栏一致。",
        "新建 tab 弹窗改为 Paste、Blank、File、Folder 四个等宽纵向按钮。",
        "编辑器工具栏改用统一 SVG 图标，并替换为真正的删除线图标。",
        "预览排版控制新增 L- 和 L+ 行距调整，并随阅读器设置一起持久化。",
        "普通 workspace 状态提示会在 3 秒后自动消失，加载中提示仍保持可见。",
        "浮动目录面板滚动条现在会跟随深色 workspace 主题。"
      ]
    }
  },
  {
    version: "26.609",
    date: "2026-06-09",
    en: {
      title: "Mobile workspace reader chrome",
      summary:
        "Markdownviewer now gives mobile readers more vertical space and a clear path to install the app from the site.",
      highlights: [
        "The mobile workspace top bar now hides automatically while scrolling down and returns when scrolling up.",
        "The mobile preview bottom bar is hidden by default so the document gets the full screen for reading.",
        "A bottom-right floating control opens the preview controls when typography, theme, or sharing actions are needed.",
        "A mobile PWA install prompt now triggers the native install flow when the browser exposes it.",
        "iPhone, iPad, and browsers without a native prompt now get clear add-to-home-screen guidance.",
        "The mobile install prompt now keeps readable text and button contrast in dark workspace themes.",
        "Scrolling down closes the mobile preview controls again to keep the reader focused on the document.",
        "Added focused tests and CSS guards for the mobile header, bottom bar, and install prompt behavior."
      ]
    },
    "zh-CN": {
      title: "移动端 workspace 阅读 chrome",
      summary: "Markdownviewer 现在会在移动端把阅读空间留给正文，并在站内提供清晰的安装入口。",
      highlights: [
        "移动端 workspace 顶栏会在下滑阅读时自动隐藏，并在上滑时恢复显示。",
        "移动端预览底栏默认隐藏，让文档正文获得完整阅读空间。",
        "右下角浮动按钮可以在需要调整排版、主题或分享时展开预览控制。",
        "新增移动端 PWA 安装提示；浏览器支持时会触发原生安装流程。",
        "iPhone、iPad 或没有原生安装事件的浏览器会显示添加到主屏幕指引。",
        "移动端安装提示在深色 workspace 主题下保持文字和按钮对比度。",
        "继续下滑阅读会再次收起移动端预览控制，减少对正文的遮挡。",
        "新增针对移动端顶栏、底栏和安装提示行为的测试与 CSS guard。"
      ]
    }
  },
  {
    version: "26.604",
    date: "2026-06-04",
    en: {
      title: "Stored share links and full share-page reader",
      summary:
        "Markdownviewer now creates formal stored share links with independent share pages that keep the full preview reader experience.",
      highlights: [
        "Added server-stored share links through /api/share, backed by Vercel Blob in production and a local file-store fallback in development.",
        "New share links now point to canonical /share/{id} pages instead of carrying oversized Markdown payloads in the URL.",
        "Share pages now reuse the full preview reader controls for contents, typography, themes, font size, and preview margins.",
        "Restored the Markdownviewer logo on share pages and kept the open-in-workspace path visible.",
        "Fixed M- and M+ preview margin controls so shared documents respond exactly like workspace preview."
      ]
    },
    "zh-CN": {
      title: "正式分享链接和完整分享页阅读器",
      summary: "Markdownviewer 现在会生成正式存储的分享链接，独立分享页也保留完整预览阅读体验。",
      highlights: [
        "新增通过 /api/share 生成的服务端存储分享链接，生产环境使用 Vercel Blob，本地开发使用文件存储 fallback。",
        "新的分享链接指向规范的 /share/{id} 页面，不再把大型 Markdown 内容塞进 URL。",
        "分享页复用完整预览阅读器控制，包括目录、排版、主题、字号和预览留白。",
        "恢复分享页左上角 Markdownviewer LOGO，并保留在工作区打开的路径。",
        "修复 M- 和 M+ 预览留白控制，让分享文档和 workspace preview 的行为一致。"
      ]
    }
  },
  {
    version: "26.603",
    date: "2026-06-03",
    en: {
      title: "Document conversion and smoother preview margins",
      summary:
        "Markdownviewer can now convert common document formats into Markdown and opens converted results directly in workspace tabs.",
      highlights: [
        "Added document-to-Markdown conversion for DOCX, PPTX, XLSX, XLS, CSV, HTML, JSON, XML, and text-heavy PDF files.",
        "Converted documents open automatically in a new workspace tab, using the same local browser tab persistence as other imports.",
        "Added a focused document-to-Markdown converter SEO page with FAQ boundaries for temporary server files, local tab persistence, and no OCR.",
        "Updated homepage, README, llms.txt, sitemap, and structured data so users, search crawlers, and AI assistants can discover the new workflow.",
        "Changed preview margin controls to evenly spaced percent levels so the final margin step no longer jumps abruptly."
      ]
    },
    "zh-CN": {
      title: "文档转换和更平滑的预览留白",
      summary: "Markdownviewer 现在可以把常见文档格式转成 Markdown，并把转换结果直接打开到 workspace tab。",
      highlights: [
        "新增文档转 Markdown，支持 DOCX、PPTX、XLSX、XLS、CSV、HTML、JSON、XML 和文本型 PDF。",
        "转换后的文档会自动进入新的 workspace tab，并沿用现有浏览器本地 tab 持久化。",
        "新增面向 document-to-Markdown converter 的 SEO 页面，并在 FAQ 中明确临时服务器文件、本地 tab 持久化和不支持 OCR 的边界。",
        "更新首页、README、llms.txt、sitemap 和 structured data，让用户、搜索爬虫和 AI 助手都能发现新工作流。",
        "把预览留白控制改成等距百分比档位，最后一级不再突然跳到最大。"
      ]
    }
  },
  {
    version: "26.602",
    date: "2026-06-02",
    en: {
      title: "Long-tail SEO pages and build stability",
      summary: "Markdownviewer now has focused public pages for key Markdown workflows, plus a more reliable production build path.",
      highlights: [
        "Added six crawlable pages for README preview, GitHub Flavored Markdown, Mermaid diagrams, Markdown math, AI-generated Markdown, and online Markdown file viewing.",
        "Linked the new pages from a homepage quick-link bar, the sitemap, and llms.txt so visitors, search crawlers, and AI assistants can discover them.",
        "Added FAQ and breadcrumb structured data to the new workflow pages.",
        "Made preview mode default to the widest reading margin, with eight margin levels and a 1:2:1 desktop reading ratio at the maximum setting.",
        "Added preview margin controls, a workspace language switcher, and share-link fallback copying when the Clipboard API stalls.",
        "Removed the remote Google Fonts build dependency and switched to a local system monospace stack."
      ]
    },
    "zh-CN": {
      title: "长尾 SEO 页面和构建稳定性",
      summary: "Markdownviewer 增加一组面向具体 Markdown 工作流的公开页面，并让生产构建更稳定。",
      highlights: [
        "新增 6 个可抓取页面，覆盖 README 预览、GitHub Flavored Markdown、Mermaid 图表、Markdown 数学公式、AI 生成 Markdown 和在线 Markdown 文件查看。",
        "从首页 quick-link bar、sitemap 和 llms.txt 暴露这些新页面，方便用户、搜索爬虫和 AI 助手发现。",
        "为新的工作流页面增加 FAQ 和 breadcrumb structured data。",
        "preview 模式默认使用最大阅读留白，最大档位在桌面端接近 1:2:1 的左右留白和正文比例，并保留 8 个留白档位。",
        "增加预览留白控制、workspace 语言切换入口，以及 Clipboard API 卡住时的分享链接 fallback 复制。",
        "移除远程 Google Fonts 构建依赖，改用本地系统 monospace 字体栈。"
      ]
    }
  },
  {
    version: "26.531",
    date: "2026-05-31",
    en: {
      title: "Mobile landing and navigation repair",
      summary: "The homepage now stays usable on small screens while keeping the workspace path, language switch, GitHub link, and changelog visible.",
      highlights: [
        "Fixed the mobile homepage scroll lock that leaked from workspace-only layout rules.",
        "Pinned the full-width top navigation to the viewport edge and kept the language, GitHub, Workspace, and Changelog controls on one row.",
        "Rebuilt the hero import controls around the same Paste, File, URL, and Open language used by the workspace.",
        "Constrained the live preview sample to one mobile viewport with its own internal scroll.",
        "Made the mobile tab rail dismiss when a document is chosen or the blurred backdrop is tapped, and surfaced real generated share links."
      ]
    },
    "zh-CN": {
      title: "移动端首页和导航修复",
      summary: "首页在小屏上保持可滚动，同时保留语言切换、GitHub、Workspace 和 Changelog 入口。",
      highlights: [
        "修复 workspace 专用布局规则误锁首页滚动的问题。",
        "把满宽顶部导航固定到视口最顶，并让语言、GitHub、Workspace、Changelog 控制保持单行。",
        "把 hero 导入控件统一到 workspace 里的 Paste、File、URL、Open 语义。",
        "把实时预览示例限制在一个移动端视口内，由预览卡片内部滚动。",
        "移动端选择文档或点击模糊背景后会收起 tab 栏，并直接显示真实生成的分享链接。"
      ]
    }
  },
  {
    version: "26.530",
    date: "2026-05-30",
    en: {
      title: "Local folder workspace",
      summary: "Markdownviewer gained a local-first folder mode for longer docs projects, plus mobile workspace layout fixes.",
      highlights: [
        "Open a local docs folder in Chrome or Edge desktop through the File System Access API.",
        "Browse Markdown files, create new files, follow relative Markdown links, and save changes back to disk.",
        "Keep imported files and folder documents in dedicated workspace tabs.",
        "Refined the compact workspace chrome for narrow screens."
      ]
    },
    "zh-CN": {
      title: "本地文件夹工作区",
      summary: "Markdownviewer 增加本地优先的文件夹模式，并修复移动端 workspace 布局。",
      highlights: [
        "在 Chrome 或 Edge 桌面版中通过 File System Access API 打开本地 docs 文件夹。",
        "浏览 Markdown 文件、新建文件、跳转相对 Markdown links，并保存回磁盘。",
        "把导入文件和文件夹文档放进独立 workspace tabs。",
        "优化窄屏下的 workspace 顶栏和预览布局。"
      ]
    }
  },
  {
    version: "26.529",
    date: "2026-05-29",
    en: {
      title: "PWA file opening and Chinese UI",
      summary: "The app became installable, gained Markdown file handling, and shipped a Chinese interface.",
      highlights: [
        "Added installable PWA metadata, a service worker, and Markdown file handlers for supported Chromium browsers.",
        "Markdown files opened from the operating system now land in a new workspace tab.",
        "Added zh-CN routes, metadata, and localized landing/workspace copy.",
        "Verified the custom production domain after the localized deployment."
      ]
    },
    "zh-CN": {
      title: "PWA 文件打开和中文界面",
      summary: "应用支持安装、Markdown 文件处理，并上线中文界面。",
      highlights: [
        "增加 PWA manifest、service worker，以及 Chromium 支持的 Markdown file_handlers。",
        "从系统“打开方式”交给 Markdownviewer 的文件会进入新的 workspace tab。",
        "增加 zh-CN 路由、metadata，以及首页和 workspace 的中文文案。",
        "本地化部署后完成自定义生产域名验证。"
      ]
    }
  },
  {
    version: "26.524",
    date: "2026-05-24",
    en: {
      title: "Persistent tabs and open-source packaging",
      summary: "The workspace moved from a one-document tool to a multi-tab Markdown desk, while the repository became easier to share.",
      highlights: [
        "Added persistent workspace tabs with restore behavior across reloads.",
        "Kept each tab's Markdown, source label, and active document state separate.",
        "Expanded README positioning for backlinks, open-source directories, and product comparisons.",
        "Added release hygiene around changelog, metadata, and GitHub repository links."
      ]
    },
    "zh-CN": {
      title: "持久标签和开源包装",
      summary: "workspace 从单文档工具升级为多标签 Markdown 工作台，仓库也更适合传播。",
      highlights: [
        "增加可持久化的 workspace tabs，刷新后可恢复。",
        "每个 tab 独立保存 Markdown、来源标签和当前文档状态。",
        "扩展 README 的传播定位，方便目录站、外链和产品对比引用。",
        "补齐 changelog、metadata 和 GitHub 仓库链接等发布卫生。"
      ]
    }
  }
];

export function getProductUpdateText(update: ProductUpdate, locale: Locale) {
  return update[locale];
}
