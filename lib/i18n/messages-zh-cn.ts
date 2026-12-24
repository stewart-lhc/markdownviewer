import type { Messages } from "@/lib/i18n/messages";

const githubRepositoryUrl = "https://github.com/stewart-lhc/markdownviewer";

export const zhCnMessages: Messages = {
  common: {
    brand: "Markdownviewer",
    siteName: "markdownviewer.run"
  },
  meta: {
    homeDescription:
      "免费开源的在线 Markdown 查看器与实时编辑器。无需登录，直接在浏览器中预览 README.md、GFM 表格、Mermaid 图表与 KaTeX 公式，支持文档转换与短链分享。",
    homeTitle: "在线 Markdown 查看器 — 免费开源 MD 实时预览与编辑器",
    homeTitleShort: "在线 Markdown 查看器 — 免费开源 MD 实时预览与编辑器",
    keywords: [
      "Markdown 查看器",
      "在线 Markdown 查看器",
      "Markdown 预览",
      "Markdown 预览器",
      "Markdown 在线编辑器",
      "GitHub Flavored Markdown 查看器",
      "README 查看器",
      "Mermaid Markdown 查看器",
      "支持数学公式的 Markdown 查看器",
      "AI Markdown 查看器",
      "文档转 Markdown",
      "Word 转 Markdown",
      "PDF 转 Markdown"
    ],
    workspaceDescription:
      "在实时在线 Markdown 预览工作区中粘贴、编辑或转换文档，也可以从本地文件、文件夹、GitHub、Gist 和原始 URL 加载内容；完成检查后可继续导出、创建分享链接，或保存在浏览器工作区中。工作区支持 GFM 表格、代码、Mermaid 图表、数学公式与多标签编辑。",
    workspaceTitle: "在线 Markdown 查看器工作区 - 实时预览、编辑与导出"
  },
  landing: {
    nav: {
      changelog: "更新",
      github: "GitHub",
      pricing: "定价",
      primary: "主导航",
      privacy: "隐私",
      workspace: "工作区"
    },
    updates: {
      copy:
        "产品现在已经包含服务端存储分享链接、完整分享页阅读控制、文档转 Markdown、本地文件夹编辑、可安装 PWA 文件打开、持久 tabs、中文界面和移动端布局修复。",
      eyebrow: "最新部署",
      link: "查看更新日志",
      title: "最近上线的功能已经进入工作区。"
    },
    hero: {
      body:
        "粘贴、编辑或拖入 .md 文件，直接在浏览器中实时预览 GitHub 风格 Markdown、Mermaid 图表与 KaTeX 数学公式，无需注册登录。",
      dropFile: "选择文件",
      eyebrow: "免费 · 开源 · 本地优先",
      loadedFile: (fileName) => `已加载 ${fileName}。`,
      openMarkdown: "立即打开 Markdown",
      openSample: "打开示例",
      readFileError: "无法读取所选 Markdown 文件。",
      sampleRibbon: "实时预览示例",
      sourceUrlLabel: "Markdown 来源 URL",
      sourceUrlPlaceholder: "粘贴 GitHub、Gist 或 Markdown URL",
      title: "在线 Markdown 查看器",
      uploadLabel: "从首页上传 Markdown 文件"
    },
    sources: {
      ariaLabel: "支持的来源",
      items: ["文件", "文件夹", "转换", "粘贴", "GitHub/Gist", "原始 URL", "分享", "导出"]
    },
    features: {
      copy: "首次使用路径足够清楚，渲染界面也认真对待代码、图表、数学公式、README 文件和阅读节奏。",
      eyebrow: "为什么好用",
      title: "一个有编辑质感的在线 Markdown 查看器。",
      items: [
        { title: "实时预览", description: "编辑或粘贴 Markdown，在精致工作区中即时查看渲染后的文档。" },
        {
          title: "本地文件夹工作区",
          description: "在 Chrome 或 Edge 桌面版中打开 docs 文件夹，浏览 Markdown 文件、跳转相对 links，并保存回磁盘。"
        },
        {
          title: "PWA 文件打开",
          description: "安装 Markdownviewer 后，可从系统把 .md、.markdown、.mdx 和文本文件打开到新的工作区标签。"
        },
        {
          title: "持久 workspace tabs",
          description: "同时保留多个 Markdown 文档，每个 tab 都有独立来源、恢复状态和导入方式。"
        },
        {
          title: "文档转 Markdown",
          description: "把 DOCX、PPTX、XLSX、CSV、HTML、JSON、XML 和文本型 PDF 转成 Markdown，并在新的 workspace tab 中打开。"
        },
        {
          title: "面向技术文档",
          description: "代码围栏、表格、KaTeX 公式和 Mermaid 图表都能保持清晰，而不是退化成纯文本。"
        },
        {
          title: "正式分享和导出",
          description: "生成基于存储记录的短 /share 链接，在完整阅读页中打开，也可以继续导出 HTML/PDF。"
        },
        {
          title: "适合 README 和 AI 输出",
          description: "无需搭建文档站，也能预览 README.md、更新日志、API 文档、规格说明和 AI 生成的 Markdown。"
        }
      ]
    },
    intents: {
      copy:
        "直接在首页工作台开始编辑预览，或一键进入完整工作区启用 13 套阅读主题、本地文件夹同步、文档转换与短链分享。",
      eyebrow: "MD 文件查看与核心工作流",
      title: "这款在线 Markdown 查看器能完成哪些文档任务？",
      cards: [
        {
          action: "预览并检查 Markdown",
          href: "/workspace?intent=preview&entry=home",
          title: "预览与检查",
          description: "打开 README、AI 输出、文件、文件夹或 URL，发布前检查标题、表格、代码、Mermaid 和公式。"
        },
        {
          action: "转换一个文档",
          href: "/workspace?intent=convert&entry=home",
          title: "转换为 Markdown",
          description: "把 DOCX、PPTX、电子表格、HTML、数据文件和文本型 PDF 转成可编辑 Markdown，再检查结果。"
        },
        {
          action: "创建可读分享",
          href: "/workspace?intent=share&entry=home",
          title: "分享或导出",
          description: "把完成后的文档生成干净阅读链接、HTML 或 PDF，用于审阅和交付。"
        }
      ]
    },
    faq: {
      copy: "直接回答 README 预览、Mermaid 图表、在线编辑、来源格式、导出与本地隐私这些高频问题。",
      eyebrow: "打开文件之前",
      title: "常见问题",
      items: [
        {
          question: "如何在线预览 README 文件？",
          answer: "把本地 README.md 拖入首页工作台、粘贴 Markdown，或输入 GitHub / Gist / 原始 URL，即可在提交前核对标题、表格、代码、链接、Mermaid 图表与数学公式。"
        },
        {
          question: "不安装应用也能在线查看 Markdown 吗？",
          answer: "可以。无需登录也无需安装桌面软件，浏览器内即可打开粘贴文本、本地 .md 文件与公开 URL；安装 PWA 仅作可选增强。"
        },
        {
          question: "这个 Markdown 查看器支持 Mermaid 文件和图表吗？",
          answer: "支持。文档中的 ```mermaid 代码块会直接渲染为图表，并与 GitHub Flavored Markdown、高亮代码、表格和 KaTeX 公式同页呈现。"
        },
        {
          question: "有免费的 Mermaid 查看器吗？如何查看 Mermaid 内容？",
          answer: "有 —— markdownviewer.run 完全免费且开源。将 Mermaid 代码粘贴到首页编辑器或点击进入完整工作区，即可直接渲染并检查完整的 SVG 图表。"
        },
        {
          question: "可以一边编辑 Markdown 一边预览吗？",
          answer: "可以。首页工作台和完整工作区都支持分栏实时对照编辑与预览，也可随时切换为专注编辑或纯预览模式。"
        },
        {
          question: "支持打开或转换哪些文件格式与来源？",
          answer: "支持本地 .md、.markdown、.mdown、.mkd、.mdx、.txt 文件、剪贴板粘贴、桌面浏览器本地文件夹、GitHub/Gist/原始 URL，以及 DOCX、PPTX、XLSX、CSV、HTML、JSON、XML 和文本型 PDF 转换。"
        },
        {
          question: "Markdownviewer 会上传我的本地 Markdown 吗？",
          answer: "不会。本地文件、粘贴内容与文件夹编辑默认全部留在浏览器内完成；只有当你主动导入远程 URL、转换非 Markdown 文档或生成分享链接时才会触发服务端请求。"
        },
        {
          question: "可以把 Markdown 导出为 HTML / PDF 或生成分享链接吗？",
          answer: "可以。在完整工作区中可导出独立 HTML 文件、打印/保存 PDF，或生成带 `noindex` 保护的短 `/share` 阅读链接（支持编辑副本与作为模板打开）。"
        }
      ]
    },
    footer: {
      ariaLabel: "页脚",
      description:
        "markdownviewer.run 是一个专注的 Markdown 阅读和编辑工作区，适合 README、技术笔记、AI 输出、Mermaid 图表、数学公式和代码。",
      columns: [
        {
          title: "产品",
          links: [
            { label: "工作区", href: "/workspace" },
            { label: "示例文档", href: "/workspace?sample=starter" },
            { label: "更新日志", href: "/changelog" },
            { label: "GitHub 仓库", href: githubRepositoryUrl },
            { label: "常见问题", href: "#markdown-viewer-faq" }
          ]
        },
        {
          title: "公司",
          links: [
            { label: "关于我们", href: "/about" },
            { label: "联系", href: "/contact" }
          ]
        },
        {
          title: "法律",
          links: [
            { label: "服务条款", href: "/terms" },
            { label: "隐私政策", href: "/privacy" }
          ]
        }
      ],
      copyright: "© 2026 markdownviewer.run",
      tagline: "为精致技术文档打造的在线 Markdown 查看器。"
    }
  },
  workspace: {
    document: {
      defaultExportTitle: "Markdown 文档",
      localDraft: "本地草稿",
      untitled: "未命名文档"
    },
    status: {
      closedTab: "已关闭标签。",
      convertedFile: (fileName) => `已将 ${fileName} 转换为 Markdown。`,
      convertingFile: (fileName) => `正在将 ${fileName} 转换为 Markdown...`,
      creatingShare: "正在生成分享链接...",
      exportedHtml: "已发起 HTML 下载，请查看浏览器下载记录。",
      linkCopied: "链接已复制。",
      loadFailed: "加载 Markdown 失败。",
      loadedFile: (fileName) => `已加载 ${fileName}。`,
      loadedSource: (label) => `已加载 ${label}。`,
      newTab: "已打开新标签。",
      openedPrint: "已打开打印对话框。",
      emptyClipboard: "剪贴板没有内容，已打开编辑模式。",
      pastePermission: "从剪贴板粘贴需要浏览器权限。",
      pasted: "已粘贴 Markdown。",
      readFileFailed: "读取所选文件失败。",
      shareFailed: "生成分享链接失败。",
      sharedCopyReady: "已打开分享副本，可安全编辑。",
      sharedMissing: "未找到分享文档。",
      sharedOpenReady: "已在工作区打开分享文档。",
      sharedTemplateReady: "已将分享文档作为模板打开。",
      switchedTo: (title) => `已切换到 ${title}。`,
      urlRequired: "请先输入 Markdown URL。"
    },
    tabs: {
      close: (title) => `关闭 ${title}`,
      collapse: "收起标签侧栏",
      expand: "展开标签侧栏",
      importDialogTitle: "新建标签",
      importUrlPlaceholder: "粘贴 Markdown URL",
      newTab: "新建标签",
      railLabel: "打开的标签",
      resizeLabel: "调整左侧栏宽度",
      resizeTitle: "拖动以调整左侧栏宽度",
      title: "标签"
    },
    header: {
      home: "Markdownviewer 首页"
    },
    recent: {
      kind: {
        convertedDocument: "已转换",
        shareCopy: "分享副本",
        shareCreated: "已分享",
        shareTemplate: "模板"
      },
      remove: "移除",
      title: "继续"
    },
    shortcuts: {
      actions: {
        "close-overlay": "关闭弹窗或阅读器",
        "decrease-font": "减小预览字号",
        "decrease-line-height": "减小预览行距",
        "decrease-margin": "收窄预览留白",
        "editor-bold": "加粗",
        "editor-bullet-list": "无序列表",
        "editor-heading": "标题",
        "editor-italic": "斜体",
        "editor-link": "链接",
        "editor-ordered-list": "有序列表",
        "editor-redo": "重做",
        "editor-select-all": "全选编辑器文本",
        "editor-strike": "删除线",
        "editor-undo": "撤销",
        "editor-mode": "切到编辑器",
        "export-html": "导出 HTML",
        "export-pdf": "导出 PDF",
        "focus-next-pane": "聚焦下一个窗格",
        "focus-previous-pane": "聚焦上一个窗格",
        "folder-search": "在编辑器外搜索文件夹文件",
        "immersive-reader": "打开沉浸式阅读",
        "increase-font": "增大预览字号",
        "increase-line-height": "增大预览行距",
        "increase-margin": "加宽预览留白",
        "new-tab": "新建标签",
        "new-tab-file": "在新标签打开文件",
        "open-folder": "打开文件夹",
        "paste-markdown": "在编辑器外粘贴为新标签",
        "preview-mode": "切到预览",
        "save": "保存到磁盘",
        "share": "生成分享链接",
        "share-edit-copy": "编辑副本",
        "share-open-workspace": "在工作区打开",
        "share-use-template": "作为模板使用",
        "shortcut-help": "查看快捷键",
        "split-mode": "切到分屏",
        "toggle-contents": "显示/隐藏目录",
        "toggle-sidebar": "显示/隐藏侧栏"
      },
      button: "快捷键",
      categories: {
        context: "上下文",
        editor: "编辑器内",
        reading: "阅读",
        view: "视图",
        workspace: "工作区"
      },
      close: "关闭快捷键",
      currentPlatform: (platform) => `当前显示 ${platform} 快捷键`,
      description: "快捷键遵循桌面端常用习惯，并在编辑器输入时避开文本输入冲突。",
      kicker: "桌面操作",
      mac: "Mac",
      title: "快捷键",
      windows: "Windows / Linux"
    },
    toolbar: {
      blank: "空白",
      convertFile: "转换",
      convertUploadLabel: "转换文档为 Markdown",
      exportHtml: "导出 HTML",
      exportPdf: "导出 PDF",
      file: "文件",
      importAction: "导入",
      importOptions: "导入选项",
      label: "工作区控制",
      modes: {
        editor: "编辑器",
        preview: "预览",
        split: "分屏"
      },
      more: "更多",
      open: "打开",
      openFolder: "打开文件夹",
      paste: "粘贴",
      saveToDisk: "保存到磁盘",
      shareLink: "分享链接",
      sourceUrlLabel: "Markdown 来源 URL",
      uploadLabel: "上传 Markdown 或可转换文档",
      url: "URL"
    },
    editor: {
      actions: {
        bold: "加粗",
        bulletList: "无序列表",
        code: "代码",
        heading: "标题",
        image: "图片",
        italic: "斜体",
        link: "链接",
        orderedList: "有序列表",
        quote: "引用",
        strike: "删除线",
        table: "表格",
        taskList: "任务列表"
      },
      formatting: "Markdown 格式工具",
      markdownLabel: "Markdown 编辑器",
      modeLabel: "编辑器模式",
      moreTools: "更多格式工具",
      placeholder: "# 开始写作",
      raw: "源码",
      rich: "富文本"
    },
    folder: {
      browserUnsupported: "文件夹编辑需要 Chrome/Edge 桌面浏览器。你仍然可以在这里打开单个文件。",
      closeSearch: "关闭文件搜索",
      conflict: "这个文件已在 Markdownviewer 外部变更。只有确认要覆盖时才再次保存。",
      discardBeforeSwitch: "放弃未保存的本地文件夹更改并切换文件？",
      fileMissing: (path) => `在当前文件夹中找不到 ${path}。`,
      newFile: "新建文件",
      newFileIn: (directory) => `在 ${directory} 中新建文件`,
      noSearchResults: "没有匹配的文件。",
      notFolderFile: "当前文档不是本地文件夹文件。",
      openFolder: "打开文件夹",
      opened: (name) => `已打开文件夹 ${name}。`,
      partial: (skippedCount) => `当前只显示部分结果，已跳过 ${skippedCount} 个条目。`,
      railLabel: "本地文件夹文件",
      reconnect: "重新连接文件夹",
      reconnectNeeded: "请重新连接本地文件夹以继续文件夹编辑。",
      saved: "已保存到磁盘。",
      saveBeforeSwitch: "切换文件前是否保存更改？",
      saveFailed: "无法保存到磁盘。你的草稿仍已保存在浏览器中。",
      saveToDisk: "保存到磁盘",
      saving: "正在保存到磁盘...",
      search: "搜索文件夹文件",
      searchInput: "搜索本地文件夹文件",
      searchPlaceholder: "按文件名或路径搜索"
    },
    preview: {
      close: "关闭",
      closeContents: "关闭目录",
      closeImmersiveReader: "关闭沉浸式阅读",
      contents: "目录",
      decreaseFont: "减小预览字体",
      decreaseLineHeight: "减小预览行距",
      decreaseMargin: "减小预览留白",
      font: "预览字体",
      fontOptions: {
        reader: "书刊体 · 思源宋体",
        athelas: "Athelas",
        baskerville: "Baskerville",
        charter: "Charter",
        georgia: "Georgia",
        kaiti: "楷体",
        "lxgw-wenkai": "霞鹜文楷",
        mono: "等宽",
        palatino: "Palatino",
        pingfang: "苹方",
        serif: "衬线",
        "source-han-sans": "思源黑体",
        "source-han-serif": "思源宋体",
        system: "系统"
      },
      fontSize: "预览字号",
      immersiveReader: "沉浸式阅读",
      immersiveSettings: "阅读设置",
      increaseFont: "增大预览字体",
      increaseLineHeight: "增大预览行距",
      increaseMargin: "增大预览留白",
      lineHeight: "预览行距",
      margin: "预览留白",
      resizeLabel: "调整编辑器和预览窗格大小",
      resizeTitle: "拖动以调整编辑器和预览大小",
      templateButton: (theme) => `模板：${theme}`,
      templatePalette: "模板配色",
      themes: {
        paper: { label: "纸张", description: "白纸，深蓝墨色" },
        primer: { label: "Primer", description: "清爽的 README 文档风格" },
        manuscript: { label: "手稿", description: "学术感衬线排版" },
        sepia: { label: "棕褐", description: "柔和的电子书阅读感" },
        porcelain: { label: "瓷白", description: "冷调杂志式清晰感" },
        aurora: { label: "极光", description: "色彩更突出的精致笔记" },
        blueprint: { label: "蓝图", description: "带网格结构的制图感" },
        zine: { label: "剪贴", description: "海报式拼贴能量" },
        night: { label: "夜间", description: "均衡的深色阅读" },
        graphite: { label: "石墨", description: "蓝黑工作室对比度" },
        evergreen: { label: "常青", description: "低眩光森林专注感" },
        terminal: { label: "终端", description: "等宽黑客日志风格" },
        signal: { label: "信号", description: "扫描玻璃控制台" }
      },
      typography: "预览排版"
    }
  },
  share: {
    editCopy: "编辑副本",
    metadataDescription: "由 markdownviewer.run 渲染的分享 Markdown 预览。",
    metadataTitle: "分享的 Markdown",
    metadataTitleWithDocument: (title) => `${title} - 分享的 Markdown`,
    openInWorkspace: "在工作区打开",
    readerCtaLabel: "继续到工作区",
    useTemplate: "作为模板使用"
  },
  schema: {
    softwareDescription:
      "免费的在线 Markdown 查看器和实时预览工作区，适合 README 文件、GitHub Flavored Markdown、Mermaid 图表、KaTeX 数学公式、代码块、本地文件、本地文件夹、粘贴的 Markdown、原始 URL 和文档转 Markdown。",
    softwareKeywords:
      "Markdown 查看器,在线 Markdown 查看器,Markdown 预览,GitHub Flavored Markdown 查看器,README 查看器,Mermaid Markdown 查看器,支持数学公式的 Markdown 查看器,文档转 Markdown,Word 转 Markdown,PDF 转 Markdown",
    featureList: [
      "实时 Markdown 预览",
      "文档转 Markdown",
      "GitHub Flavored Markdown",
      "Mermaid 图表渲染",
      "KaTeX 数学公式渲染",
      "语法高亮代码块",
      "本地文件、本地文件夹、粘贴、GitHub、Gist 和原始 URL 导入",
      "持久 workspace tabs",
      "可安装 PWA 文件处理",
      "服务端存储分享链接以及 HTML/PDF 导出"
    ],
    faq: [
      {
        question: "我可以把 markdownviewer.run 当作在线 Markdown 查看器使用吗？",
        answer: "可以。打开工作区即可粘贴 Markdown、加载本地 .md 文件，或预览来自 GitHub、Gist 和原始 URL 的 Markdown。"
      },
      {
        question: "这个 Markdown 查看器支持 GitHub Flavored Markdown 吗？",
        answer: "支持。渲染器支持常见的 GitHub Flavored Markdown 模式，包括表格、任务列表、代码围栏、链接和 README 风格文档。"
      },
      {
        question: "可以预览 Markdown 里的 Mermaid 图表和数学公式吗？",
        answer: "可以。markdownviewer.run 会渲染 Mermaid 图表、语法高亮代码块和 KaTeX 数学公式，让技术文档保持易读。"
      },
      {
        question: "可以把 Word 或 PDF 转成 Markdown 吗？",
        answer:
          "可以。工作区可把支持的 DOCX、PPTX、电子表格、HTML、JSON、XML、CSV 和文本型 PDF 转成 Markdown，并把转换结果打开为新的标签页。"
      }
    ]
  }
};
