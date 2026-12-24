import type { Messages } from "@/lib/i18n/messages";

const githubRepositoryUrl = "https://github.com/stewart-lhc/markdownviewer";

export const enMessages: Messages = {
  common: {
    brand: "Markdownviewer",
    siteName: "markdownviewer.run"
  },
  meta: {
    homeDescription:
      "Free, open-source online Markdown viewer and live MD editor. Preview README.md, GFM tables, Mermaid diagrams, and KaTeX math right in your browser.",
    homeTitle: "Markdown Viewer Online — Free, Open-Source MD Viewer & Editor",
    homeTitleShort: "Markdown Viewer Online — Free, Open-Source MD Viewer & Editor",
    keywords: [
      "markdown viewer",
      "markdown viewer online",
      "online markdown viewer",
      "md viewer",
      "md file viewer",
      "markdown preview",
      "markdown previewer",
      "markdown editor",
      "markdown editor online",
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
        "Paste, edit, or drop a .md file to preview GitHub Flavored Markdown, Mermaid diagrams, and KaTeX math instantly in your browser — no login required.",
      dropFile: "Drop a file",
      eyebrow: "Free · Open-Source · Local-First",
      loadedFile: (fileName) => `Loaded ${fileName}.`,
      openMarkdown: "Open Markdown Now",
      openSample: "Open sample",
      readFileError: "Could not read the selected Markdown file.",
      sampleRibbon: "Live preview sample",
      sourceUrlLabel: "Markdown source URL",
      sourceUrlPlaceholder: "Paste a GitHub, Gist, or Markdown URL",
      title: "Markdown Viewer Online",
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
        "Start directly in the browser workbench or launch the full workspace for 13 reader themes, local folder editing, document conversion, and short share links.",
      eyebrow: "MD file viewer & workflows",
      title: "What can you do with this MD file viewer & live preview?",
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
        "Direct answers for README previewing, Mermaid diagrams, online MD editing, supported formats, export, and local-first privacy.",
      eyebrow: "Before you open a file",
      title: "FAQ",
      items: [
        {
          question: "How do I preview a README file online?",
          answer:
            "Drop a local README.md file into the homepage workbench, paste your Markdown, or enter a raw GitHub or Gist URL. You can verify headings, tables, code blocks, links, Mermaid diagrams, and math before pushing."
        },
        {
          question: "Can I use it as an online Markdown viewer without installing anything?",
          answer:
            "Yes. The browser workbench and full workspace open pasted Markdown, local .md files, and supported URLs with zero sign-up or desktop install required. Installing the PWA is optional."
        },
        {
          question: "Does Markdown Viewer support Mermaid files and diagrams?",
          answer:
            "Yes. Fenced ```mermaid blocks render directly inside your Markdown preview alongside GitHub Flavored Markdown, syntax-highlighted code, tables, and KaTeX math."
        },
        {
          question: "Is there a free Mermaid Viewer available, and how can I view a Mermaid file?",
          answer:
            "Yes — markdownviewer.run is free and open-source. Paste your Mermaid diagram or ```mermaid Markdown block into the live editor or open it in the full workspace to inspect the rendered SVG diagram."
        },
        {
          question: "Can I edit Markdown while I preview it?",
          answer:
            "Yes. Both the homepage workbench and the full split workspace keep the Markdown source editor and live rendered preview side by side, or let you switch to focused editor or preview mode."
        },
        {
          question: "Which Markdown sources and document formats can I open?",
          answer:
            "Open local .md, .markdown, .mdown, .mkd, .mdx, or .txt files; paste Markdown; sync a local folder in desktop Chrome or Edge; load GitHub, Gist, or raw URLs; or convert DOCX, PPTX, XLSX, CSV, HTML, JSON, XML, and text-heavy PDFs."
        },
        {
          question: "Does Markdownviewer upload my local Markdown?",
          answer:
            "No. Local files, pasted Markdown, and folder edits stay in your browser by default. Server requests run only when you explicitly import a remote URL, convert a non-Markdown file, or create a share link."
        },
        {
          question: "Can I export Markdown to HTML or PDF and create a share link?",
          answer:
            "Yes. From the full workspace, you can export clean standalone HTML, print or save to PDF, or generate a short /share link (marked noindex) with Edit a copy and Use as template controls."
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
      exportedHtml: "HTML download requested. Check your browser’s downloads.",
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
        "folder-search": "Search folder files outside the editor",
        "immersive-reader": "Open immersive reading",
        "increase-font": "Increase preview font",
        "increase-line-height": "Increase line height",
        "increase-margin": "Widen preview margin",
        "new-tab": "New tab",
        "new-tab-file": "Open file in a new tab",
        "open-folder": "Open folder",
        "paste-markdown": "Paste into a new tab outside the editor",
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
        editor: "In the editor",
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
        reader: "Newsreader",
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
        paper: { label: "Paper", description: "White paper, deep blue ink" },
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
};
