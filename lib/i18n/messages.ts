import type { Locale } from "@/lib/i18n/locales";
import type { MarkdownEditorAction } from "@/lib/workspace/editor-actions";
import type { WorkspaceTheme } from "@/lib/workspace/themes";

export type LandingLink = {
  href: string;
  label: string;
};

export type LandingCard = {
  description: string;
  title: string;
};

export type Messages = {
  common: {
    brand: string;
    siteName: string;
  };
  meta: {
    homeDescription: string;
    homeTitle: string;
    homeTitleShort: string;
    keywords: string[];
    workspaceDescription: string;
    workspaceTitle: string;
  };
  landing: {
    faq: {
      copy: string;
      eyebrow: string;
      items: Array<{ answer: string; question: string }>;
      title: string;
    };
    features: {
      copy: string;
      eyebrow: string;
      items: LandingCard[];
      title: string;
    };
    footer: {
      ariaLabel: string;
      columns: Array<{ links: LandingLink[]; title: string }>;
      copyright: string;
      description: string;
      tagline: string;
    };
    hero: {
      body: string;
      dropFile: string;
      eyebrow: string;
      loadedFile: (fileName: string) => string;
      openMarkdown: string;
      openSample: string;
      readFileError: string;
      sampleRibbon: string;
      sourceUrlLabel: string;
      sourceUrlPlaceholder: string;
      title: string;
      uploadLabel: string;
    };
    intents: {
      cards: Array<LandingCard & { action: string; href: string }>;
      copy: string;
      eyebrow: string;
      title: string;
    };
    nav: {
      changelog: string;
      github: string;
      pricing: string;
      primary: string;
      privacy: string;
      workspace: string;
    };
    updates: {
      copy: string;
      eyebrow: string;
      link: string;
      title: string;
    };
    sources: {
      ariaLabel: string;
      items: string[];
    };
  };
  schema: {
    faq: Array<{ answer: string; question: string }>;
    featureList: string[];
    softwareDescription: string;
    softwareKeywords: string;
  };
  share: {
    editCopy: string;
    metadataDescription: string;
    metadataTitle: string;
    metadataTitleWithDocument: (title: string) => string;
    openInWorkspace: string;
    readerCtaLabel: string;
    useTemplate: string;
  };
  workspace: {
    document: {
      defaultExportTitle: string;
      localDraft: string;
      untitled: string;
    };
    editor: {
      actions: Record<MarkdownEditorAction, string>;
      formatting: string;
      markdownLabel: string;
      modeLabel: string;
      moreTools: string;
      placeholder: string;
      raw: string;
      rich: string;
    };
    folder: {
      browserUnsupported: string;
      closeSearch: string;
      conflict: string;
      discardBeforeSwitch: string;
      fileMissing: (path: string) => string;
      newFile: string;
      newFileIn: (directory: string) => string;
      noSearchResults: string;
      notFolderFile: string;
      openFolder: string;
      opened: (name: string) => string;
      partial: (skippedCount: number) => string;
      railLabel: string;
      reconnect: string;
      reconnectNeeded: string;
      saved: string;
      saveBeforeSwitch: string;
      saveFailed: string;
      saveToDisk: string;
      saving: string;
      search: string;
      searchInput: string;
      searchPlaceholder: string;
    };
    header: {
      home: string;
    };
    recent: {
      kind: {
        convertedDocument: string;
        shareCopy: string;
        shareCreated: string;
        shareTemplate: string;
      };
      remove: string;
      title: string;
    };
    shortcuts: {
      actions: Record<string, string>;
      button: string;
      categories: Record<string, string>;
      close: string;
      currentPlatform: (platform: string) => string;
      description: string;
      kicker: string;
      mac: string;
      title: string;
      windows: string;
    };
    preview: {
      close: string;
      closeContents: string;
      closeImmersiveReader: string;
      contents: string;
      decreaseFont: string;
      decreaseLineHeight: string;
      decreaseMargin: string;
      font: string;
      fontOptions: Record<string, string>;
      fontSize: string;
      immersiveReader: string;
      immersiveSettings: string;
      increaseFont: string;
      increaseLineHeight: string;
      increaseMargin: string;
      lineHeight: string;
      margin: string;
      resizeLabel: string;
      resizeTitle: string;
      templateButton: (theme: string) => string;
      templatePalette: string;
      themes: Record<WorkspaceTheme, { description: string; label: string }>;
      typography: string;
    };
    status: {
      closedTab: string;
      convertedFile: (fileName: string) => string;
      convertingFile: (fileName: string) => string;
      creatingShare: string;
      exportedHtml: string;
      linkCopied: string;
      loadFailed: string;
      loadedFile: (fileName: string) => string;
      loadedSource: (label: string) => string;
      newTab: string;
      openedPrint: string;
      emptyClipboard: string;
      pastePermission: string;
      pasted: string;
      readFileFailed: string;
      shareFailed: string;
      sharedCopyReady: string;
      sharedMissing: string;
      sharedOpenReady: string;
      sharedTemplateReady: string;
      switchedTo: (title: string) => string;
      urlRequired: string;
    };
    tabs: {
      close: (title: string) => string;
      collapse: string;
      expand: string;
      importDialogTitle: string;
      importUrlPlaceholder: string;
      newTab: string;
      railLabel: string;
      resizeLabel: string;
      resizeTitle: string;
      title: string;
    };
    toolbar: {
      blank: string;
      convertFile: string;
      convertUploadLabel: string;
      exportHtml: string;
      exportPdf: string;
      file: string;
      importAction: string;
      importOptions: string;
      label: string;
      modes: Record<"preview" | "split" | "editor", string>;
      more: string;
      open: string;
      openFolder: string;
      paste: string;
      saveToDisk: string;
      shareLink: string;
      sourceUrlLabel: string;
      uploadLabel: string;
      url: string;
    };
  };
};

const githubRepositoryUrl = "https://github.com/stewart-lhc/markdownviewer";

export const messages: Record<Locale, Messages> = {
  en: {
    common: {
      brand: "Markdownviewer",
      siteName: "markdownviewer.run"
    },
    meta: {
      homeDescription:
        "Free online Markdown viewer for README.md, GitHub Flavored Markdown, Mermaid diagrams, KaTeX math, code blocks, raw URLs, and document-to-Markdown conversion.",
      homeTitle: "Markdown Viewer Online - Live Preview | markdownviewer.run",
      homeTitleShort: "Markdown Viewer Online - Live Preview",
      keywords: [
        "markdown viewer",
        "markdown viewer online",
        "online markdown viewer",
        "markdown preview",
        "markdown previewer",
        "GitHub Flavored Markdown viewer",
        "README viewer",
        "Mermaid markdown viewer",
        "Markdown viewer with math",
        "AI markdown viewer",
        "document to Markdown converter",
        "Word to Markdown converter",
        "PDF to Markdown converter"
      ],
      workspaceDescription:
        "Paste, edit, convert, or load Markdown from files, folders, GitHub, Gists, and raw URLs in a live preview workspace with export and sharing.",
      workspaceTitle: "Online Markdown Viewer Workspace - Live Preview"
    },
    landing: {
      nav: {
        changelog: "Updates",
        github: "GitHub",
        pricing: "Pricing",
        primary: "Primary",
        privacy: "Privacy",
        workspace: "Workspace"
      },
      updates: {
        copy:
          "The product now includes stored share links, full share-page reader controls, document-to-Markdown conversion, local folder editing, installable PWA file handling, persistent tabs, Chinese localization, and mobile layout fixes.",
        eyebrow: "Latest deploys",
        link: "Read the changelog",
        title: "Recent features are already live in the workspace."
      },
      hero: {
        body:
          "Open a README, AI output, or technical Markdown; check the rendering, keep editing, then export or share it in under two minutes.",
        dropFile: "Drop a file",
        eyebrow: "Finish the Markdown you already have",
        loadedFile: (fileName) => `Loaded ${fileName}.`,
        openMarkdown: "Open Markdown Now",
        openSample: "Open sample",
        readFileError: "Could not read the selected Markdown file.",
        sampleRibbon: "Live preview sample",
        sourceUrlLabel: "Markdown source URL",
        sourceUrlPlaceholder: "Paste a GitHub, Gist, or Markdown URL",
        title: "Markdown Viewer Online for documents you can review and send",
        uploadLabel: "Upload markdown file from homepage"
      },
      sources: {
        ariaLabel: "Supported sources",
        items: ["Files", "Folders", "Convert", "Paste", "GitHub/Gist", "Raw URLs", "Share", "Export"]
      },
      features: {
        copy:
          "The first-use path stays obvious, while the rendering surface treats code, diagrams, math, README files, and reading rhythm like first-class material.",
        eyebrow: "Why this wins",
        title: "An online Markdown viewer with editorial standards.",
        items: [
          {
            title: "Live preview",
            description: "Edit or paste Markdown and watch the rendered document update in a polished workspace."
          },
          {
            title: "Local folder workspace",
            description:
              "Open a docs folder in Chrome or Edge desktop, browse Markdown files, follow relative links, and save back to disk."
          },
          {
            title: "PWA file opening",
            description:
              "Install Markdownviewer and open .md, .markdown, .mdx, and text files from the operating system into new tabs."
          },
          {
            title: "Persistent workspace tabs",
            description:
              "Keep multiple Markdown documents open with independent source labels, restored tabs, and import choices."
          },
          {
            title: "Document to Markdown conversion",
            description:
              "Convert DOCX, PPTX, XLSX, CSV, HTML, JSON, XML, and text-heavy PDF files into Markdown and open the result in a new workspace tab."
          },
          {
            title: "Technical-ready rendering",
            description:
              "Code fences, tables, KaTeX math, and Mermaid diagrams stay readable instead of collapsing into plain text."
          },
          {
            title: "Stored sharing and export",
            description:
              "Create short /share links backed by stored Markdown records, open them in a full reader page, or export HTML/PDF."
          },
          {
            title: "README and AI-output friendly",
            description:
              "Preview README.md files, changelogs, API docs, specs, and AI-generated Markdown without a docs-site setup."
          }
        ]
      },
      intents: {
        copy:
          "Start with the outcome you need. Every path opens the same local-first workspace and keeps your Markdown under your control.",
        eyebrow: "Choose the job",
        title: "Preview, convert, or share — without rebuilding a docs site.",
        cards: [
          {
            action: "Preview and check Markdown",
            href: "/workspace?intent=preview&entry=home",
            title: "Preview and check",
            description:
              "Open a README, AI output, file, folder, or URL and verify headings, tables, code, Mermaid, and math before publishing."
          },
          {
            action: "Convert a document",
            href: "/workspace?intent=convert&entry=home",
            title: "Convert to Markdown",
            description:
              "Turn DOCX, PPTX, spreadsheets, HTML, data files, and text-heavy PDFs into editable Markdown, then review the result."
          },
          {
            action: "Create a readable share",
            href: "/workspace?intent=share&entry=home",
            title: "Share or export",
            description:
              "Turn the finished document into a clean reader link, HTML file, or PDF for review and delivery."
          }
        ]
      },
      faq: {
        copy:
          "Straight answers for the README preview, online viewer, Mermaid, editing, source, and privacy questions that bring people here.",
        eyebrow: "Before you open a file",
        title: "FAQ",
        items: [
          {
            question: "How do I preview a README file online?",
            answer:
              "Open a local README.md file, paste its Markdown, or load a GitHub, Gist, or raw URL. You can check headings, tables, code, links, Mermaid diagrams, and math before publishing."
          },
          {
            question: "Can I use it as an online Markdown viewer without installing anything?",
            answer:
              "Yes. The browser workspace opens pasted Markdown, local .md files, and supported URLs with no desktop install required. Installing the PWA is optional."
          },
          {
            question: "Does this Markdown viewer support Mermaid diagrams?",
            answer:
              "Yes. Mermaid code fences render as diagrams alongside GitHub Flavored Markdown, syntax-highlighted code, tables, and KaTeX math."
          },
          {
            question: "Can I edit Markdown while I preview it?",
            answer:
              "Yes. Use the split workspace to edit the Markdown source and inspect the rendered result side by side, or switch to focused editor and preview modes."
          },
          {
            question: "Which Markdown sources can I open?",
            answer:
              "Open local .md, .markdown, .mdx, or text files; paste Markdown; browse a local folder in supported desktop browsers; load GitHub, Gist, or raw URLs; or review converted documents."
          },
          {
            question: "Does Markdownviewer upload my local Markdown?",
            answer:
              "Local files, pasted Markdown, and folder editing stay in the browser unless you choose a server-backed action such as document conversion or creating a stored share link."
          }
        ]
      },
      footer: {
        ariaLabel: "Footer",
        description:
          "markdownviewer.run is a focused Markdown reading and editing workspace for README files, technical notes, AI output, Mermaid diagrams, math, and code.",
        columns: [
          {
            title: "Product",
            links: [
              { label: "Workspace", href: "/workspace" },
              { label: "Sample document", href: "/workspace?sample=starter" },
              { label: "Changelog", href: "/changelog" },
              { label: "GitHub repository", href: githubRepositoryUrl },
              { label: "FAQ", href: "#markdown-viewer-faq" }
            ]
          },
          {
            title: "Company",
            links: [
              { label: "About us", href: "/about" },
              { label: "Contact", href: "/contact" }
            ]
          },
          {
            title: "Legal",
            links: [
              { label: "Terms of service", href: "/terms" },
              { label: "Privacy policy", href: "/privacy" }
            ]
          }
        ],
        copyright: "© 2026 markdownviewer.run",
        tagline: "Online Markdown viewer for polished technical documents."
      }
    },
    workspace: {
      document: {
        defaultExportTitle: "Markdown Document",
        localDraft: "Local draft",
        untitled: "Untitled document"
      },
      status: {
        closedTab: "Closed tab.",
        convertedFile: (fileName) => `Converted ${fileName} to Markdown.`,
        convertingFile: (fileName) => `Converting ${fileName} to Markdown...`,
        creatingShare: "Creating share link...",
        exportedHtml: "Exported HTML.",
        linkCopied: "Link copied.",
        loadFailed: "Failed to load Markdown.",
        loadedFile: (fileName) => `Loaded ${fileName}.`,
        loadedSource: (label) => `Loaded ${label}.`,
        newTab: "Opened a new tab.",
        openedPrint: "Opened print dialog.",
        emptyClipboard: "Clipboard is empty. Editor mode is ready.",
        pastePermission: "Clipboard paste requires browser permission.",
        pasted: "Pasted Markdown.",
        readFileFailed: "Failed to read the selected file.",
        shareFailed: "Failed to create share link.",
        sharedCopyReady: "Opened an editable copy of this shared Markdown.",
        sharedMissing: "Shared document not found.",
        sharedOpenReady: "Opened shared Markdown in the workspace.",
        sharedTemplateReady: "Opened this shared Markdown as a template.",
        switchedTo: (title) => `Switched to ${title}.`,
        urlRequired: "Enter a Markdown URL first."
      },
      tabs: {
        close: (title) => `Close ${title}`,
        collapse: "Collapse tabs sidebar",
        expand: "Expand tabs sidebar",
        importDialogTitle: "New tab",
        importUrlPlaceholder: "Paste a Markdown URL",
        newTab: "New tab",
        railLabel: "Open tabs",
        resizeLabel: "Resize left sidebar",
        resizeTitle: "Drag to resize the left sidebar",
        title: "Tabs"
      },
      header: {
        home: "Markdownviewer home"
      },
      recent: {
        kind: {
          convertedDocument: "Converted",
          shareCopy: "Share copy",
          shareCreated: "Share created",
          shareTemplate: "Template"
        },
        remove: "Remove",
        title: "Continue"
      },
      shortcuts: {
        actions: {
          "close-overlay": "Close popup or reader",
          "decrease-font": "Decrease preview font",
          "decrease-line-height": "Decrease line height",
          "decrease-margin": "Narrow preview margin",
          "editor-bold": "Bold",
          "editor-bullet-list": "Bulleted list",
          "editor-heading": "Heading",
          "editor-italic": "Italic",
          "editor-link": "Link",
          "editor-ordered-list": "Numbered list",
          "editor-redo": "Redo",
          "editor-select-all": "Select all editor text",
          "editor-strike": "Strikethrough",
          "editor-undo": "Undo",
          "editor-mode": "Switch to editor",
          "export-html": "Export HTML",
          "export-pdf": "Export PDF",
          "focus-next-pane": "Focus next pane",
          "focus-previous-pane": "Focus previous pane",
          "folder-search": "Search folder files",
          "immersive-reader": "Open immersive reading",
          "increase-font": "Increase preview font",
          "increase-line-height": "Increase line height",
          "increase-margin": "Widen preview margin",
          "new-tab": "New tab",
          "new-tab-file": "Open file in a new tab",
          "open-folder": "Open folder",
          "paste-markdown": "Paste Markdown",
          "preview-mode": "Switch to preview",
          "save": "Save to disk",
          "share": "Create share link",
          "share-edit-copy": "Edit a copy",
          "share-open-workspace": "Open in workspace",
          "share-use-template": "Use as template",
          "shortcut-help": "Show keyboard shortcuts",
          "split-mode": "Switch to split view",
          "toggle-contents": "Toggle contents",
          "toggle-sidebar": "Toggle sidebar"
        },
        button: "Keyboard shortcuts",
        categories: {
          context: "Context",
          editor: "Editor",
          reading: "Reading",
          view: "View",
          workspace: "Workspace"
        },
        close: "Close keyboard shortcuts",
        currentPlatform: (platform) => `Showing ${platform} shortcuts`,
        description: "Shortcuts follow common desktop patterns and avoid text-entry conflicts when the editor is active.",
        kicker: "Desktop control",
        mac: "Mac",
        title: "Keyboard shortcuts",
        windows: "Windows / Linux"
      },
      toolbar: {
        blank: "Blank",
        convertFile: "Convert",
        convertUploadLabel: "Convert document to Markdown",
        exportHtml: "Export HTML",
        exportPdf: "Export PDF",
        file: "File",
        importAction: "Import",
        importOptions: "Import options",
        label: "Workspace controls",
        modes: {
          editor: "Editor",
          preview: "Preview",
          split: "Split"
        },
        more: "More",
        open: "Open",
        openFolder: "Folder",
        paste: "Paste",
        saveToDisk: "Save to disk",
        shareLink: "Share Link",
        sourceUrlLabel: "Markdown source URL",
        uploadLabel: "Upload Markdown or convertible document",
        url: "URL"
      },
      editor: {
        actions: {
          bold: "Bold",
          bulletList: "Bulleted list",
          code: "Code",
          heading: "Heading",
          image: "Image",
          italic: "Italic",
          link: "Link",
          orderedList: "Numbered list",
          quote: "Quote",
          strike: "Strikethrough",
          table: "Table",
          taskList: "Task list"
        },
        formatting: "Markdown formatting",
        markdownLabel: "Markdown editor",
        modeLabel: "Editor mode",
        moreTools: "More formatting tools",
        placeholder: "# Start writing",
        raw: "Raw",
        rich: "Rich"
      },
      folder: {
        browserUnsupported: "Folder editing is available in Chrome/Edge desktop. You can still open individual files here.",
        closeSearch: "Close file search",
        conflict: "This file changed outside Markdownviewer. Save again only if you want to overwrite it.",
        discardBeforeSwitch: "Discard unsaved local folder changes and switch files?",
        fileMissing: (path) => `Could not find ${path} in this folder.`,
        newFile: "New file",
        newFileIn: (directory) => `New file in ${directory}`,
        noSearchResults: "No matching files.",
        notFolderFile: "This document is not a local folder file.",
        openFolder: "Open folder",
        opened: (name) => `Opened folder ${name}.`,
        partial: (skippedCount) => `Showing partial results. ${skippedCount} entries were skipped.`,
        railLabel: "Local folder files",
        reconnect: "Reconnect folder",
        reconnectNeeded: "Reconnect the local folder to continue folder editing.",
        saved: "Saved to disk.",
        saveBeforeSwitch: "Save changes before switching files?",
        saveFailed: "Could not save to disk. Your draft is still preserved in the browser.",
        saveToDisk: "Save to disk",
        saving: "Saving to disk...",
        search: "Search folder files",
        searchInput: "Search local folder files",
        searchPlaceholder: "Search files by name or path"
      },
      preview: {
        close: "Close",
        closeContents: "Close contents",
        closeImmersiveReader: "Close immersive reading",
        contents: "Contents",
        decreaseFont: "Decrease preview font size",
        decreaseLineHeight: "Decrease preview line height",
        decreaseMargin: "Decrease preview margin",
        font: "Preview font",
        fontOptions: {
          athelas: "Athelas",
          baskerville: "Baskerville",
          charter: "Charter",
          georgia: "Georgia",
          kaiti: "KaiTi",
          "lxgw-wenkai": "LXGW WenKai",
          mono: "Mono",
          palatino: "Palatino",
          pingfang: "PingFang",
          serif: "Serif",
          "source-han-sans": "Source Han Sans",
          "source-han-serif": "Source Han Serif",
          system: "System"
        },
        fontSize: "Preview font size",
        immersiveReader: "Immersive reading",
        immersiveSettings: "Reading settings",
        increaseFont: "Increase preview font size",
        increaseLineHeight: "Increase preview line height",
        increaseMargin: "Increase preview margin",
        lineHeight: "Preview line height",
        margin: "Preview margin",
        resizeLabel: "Resize editor and preview panes",
        resizeTitle: "Drag to resize editor and preview",
        templateButton: (theme) => `Template: ${theme}`,
        templatePalette: "Template palette",
        themes: {
          paper: { label: "Paper", description: "Warm editorial daylight" },
          primer: { label: "Primer", description: "Clean README documentation" },
          manuscript: { label: "Manuscript", description: "Academic serif typesetting" },
          sepia: { label: "Sepia", description: "Soft amber e-reader calm" },
          porcelain: { label: "Porcelain", description: "Cool magazine clarity" },
          aurora: { label: "Aurora", description: "Polished color-forward notes" },
          blueprint: { label: "Blueprint", description: "Measured grid drafting" },
          zine: { label: "Zine", description: "Cut-paper poster energy" },
          night: { label: "Night", description: "Balanced dark reading" },
          graphite: { label: "Graphite", description: "Blue-black studio contrast" },
          evergreen: { label: "Evergreen", description: "Forest low-glare focus" },
          terminal: { label: "Terminal", description: "Mono hacker logbook" },
          signal: { label: "Signal", description: "Scanner glass console" }
        },
        typography: "Preview typography"
      }
    },
    share: {
      editCopy: "Edit a copy",
      metadataDescription: "A shared Markdown preview rendered by markdownviewer.run.",
      metadataTitle: "Shared Markdown",
      metadataTitleWithDocument: (title) => `${title} - Shared Markdown`,
      openInWorkspace: "Open in workspace",
      readerCtaLabel: "Continue in workspace",
      useTemplate: "Use as template"
    },
    schema: {
      softwareDescription:
        "A free online Markdown viewer and live preview workspace for README files, GitHub Flavored Markdown, Mermaid diagrams, KaTeX math, code blocks, local files, local folders, pasted Markdown, raw URLs, and document-to-Markdown conversion.",
      softwareKeywords:
        "markdown viewer, online markdown viewer, markdown preview, GitHub Flavored Markdown viewer, README viewer, Mermaid markdown viewer, markdown viewer with math, document to Markdown converter, Word to Markdown converter, PDF to Markdown converter",
      featureList: [
        "Live Markdown preview",
        "Document to Markdown conversion",
        "GitHub Flavored Markdown",
        "Mermaid diagram rendering",
        "KaTeX math rendering",
        "Syntax highlighted code blocks",
        "Local file, local folder, paste, GitHub, Gist, and raw URL import",
        "Persistent workspace tabs",
        "Installable PWA file handling",
        "Stored share links plus HTML and PDF export"
      ],
      faq: [
        {
          question: "Can I use markdownviewer.run as an online Markdown viewer?",
          answer:
            "Yes. Open the workspace to paste Markdown, load a local .md file, or preview Markdown from GitHub, Gist, and raw URLs."
        },
        {
          question: "Does the Markdown viewer support GitHub Flavored Markdown?",
          answer:
            "Yes. The renderer supports common GitHub Flavored Markdown patterns including tables, task lists, fenced code blocks, links, and README-style documents."
        },
        {
          question: "Can I preview Mermaid diagrams and math in Markdown?",
          answer:
            "Yes. markdownviewer.run renders Mermaid diagrams, syntax-highlighted code blocks, and KaTeX math so technical documents stay readable."
        },
        {
          question: "Can I convert Word or PDF files to Markdown?",
          answer:
            "Yes. The workspace can convert supported DOCX, PPTX, spreadsheet, HTML, JSON, XML, CSV, and text-heavy PDF files into Markdown and open the converted result as a new tab."
        }
      ]
    }
  },
  "zh-CN": {
    common: {
      brand: "Markdownviewer",
      siteName: "markdownviewer.run"
    },
    meta: {
      homeDescription:
        "免费的在线 Markdown 查看器，支持打开或粘贴 README.md、GitHub Flavored Markdown、Mermaid 图表、KaTeX 数学公式、代码块与原始 URL，也可把 DOCX、PPTX、XLSX、HTML 和文本型 PDF 转换为 Markdown 后继续预览和编辑。",
      homeTitle: "在线 Markdown 查看器 - 实时预览 | markdownviewer.run",
      homeTitleShort: "在线 Markdown 查看器 - 实时预览",
      keywords: [
        "Markdown 查看器",
        "在线 Markdown 查看器",
        "Markdown 预览",
        "Markdown 预览器",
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
          "打开 README、AI 输出或技术 Markdown，检查渲染、继续编辑，并在两分钟内完成导出或分享。",
        dropFile: "选择文件",
        eyebrow: "完成你已经拥有的 Markdown",
        loadedFile: (fileName) => `已加载 ${fileName}。`,
        openMarkdown: "立即打开 Markdown",
        openSample: "打开示例",
        readFileError: "无法读取所选 Markdown 文件。",
        sampleRibbon: "实时预览示例",
        sourceUrlLabel: "Markdown 来源 URL",
        sourceUrlPlaceholder: "粘贴 GitHub、Gist 或 Markdown URL",
        title: "在线 Markdown 查看器：把内容变成可检查、可发送的文档",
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
          "从你要完成的结果开始。每条路径都会进入同一个本地优先工作区，Markdown 仍由你掌控。",
        eyebrow: "选择任务",
        title: "预览、转换或分享，不必重新搭建文档站。",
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
        copy: "直接回答 README 预览、在线查看、Mermaid、编辑、来源与隐私这些最常见的问题。",
        eyebrow: "打开文件之前",
        title: "常见问题",
        items: [
          {
            question: "如何在线预览 README 文件？",
            answer: "打开本地 README.md、粘贴 Markdown，或加载 GitHub、Gist 和原始 URL，即可在发布前检查标题、表格、代码、链接、Mermaid 图表和数学公式。"
          },
          {
            question: "不安装应用也能在线查看 Markdown 吗？",
            answer: "可以。浏览器工作区可直接打开粘贴内容、本地 .md 文件和支持的 URL；安装 PWA 只是可选项。"
          },
          {
            question: "这个 Markdown 查看器支持 Mermaid 图表吗？",
            answer: "支持。Mermaid 代码围栏会渲染成图表，也支持 GitHub Flavored Markdown、语法高亮代码、表格和 KaTeX 数学公式。"
          },
          {
            question: "可以一边编辑 Markdown 一边预览吗？",
            answer: "可以。分栏工作区可并排编辑源码和检查渲染结果，也可以切换到专注编辑或预览模式。"
          },
          {
            question: "可以打开哪些 Markdown 来源？",
            answer: "支持本地 .md、.markdown、.mdx 和文本文件、粘贴内容、桌面浏览器中的本地文件夹、GitHub、Gist、原始 URL，以及转换后的文档。"
          },
          {
            question: "Markdownviewer 会上传我的本地 Markdown 吗？",
            answer: "本地文件、粘贴内容和文件夹编辑默认留在浏览器中；只有在你主动使用文档转换或创建存储型分享链接时，才会调用服务端功能。"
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
        exportedHtml: "已导出 HTML。",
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
          "folder-search": "搜索文件夹文件",
          "immersive-reader": "打开沉浸式阅读",
          "increase-font": "增大预览字号",
          "increase-line-height": "增大预览行距",
          "increase-margin": "加宽预览留白",
          "new-tab": "新建标签",
          "new-tab-file": "在新标签打开文件",
          "open-folder": "打开文件夹",
          "paste-markdown": "粘贴 Markdown",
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
          editor: "编辑器",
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
          paper: { label: "纸张", description: "温暖的编辑日光" },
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
  }
};

export function getMessages(locale: Locale) {
  return messages[locale];
}

export type LandingMessages = Messages["landing"];
export type WorkspaceMessages = Messages["workspace"];
