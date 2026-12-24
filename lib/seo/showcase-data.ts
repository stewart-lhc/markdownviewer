import type { ShowcaseItem } from "@/components/landing/product-showcase";
import type { SeoLandingSlug } from "@/lib/seo/landing-pages";

export const featureStudioItems: readonly ShowcaseItem[] = [
  {
    id: "split-sync",
    label: "Split & Sync",
    badge: "Live Editor",
    title: "Edit in Rich or Raw with two-way sync",
    description: "Type beside the Newsreader preview with synchronized scrolling, caret alignment, and click-to-source navigation.",
    caption: "Split view pairs syntax-aware Rich editing with instant editorial typography.",
    image: "/feature-screenshots/live-preview.webp",
    alt: "Markdownviewer split-pane workspace showing Rich Markdown editing beside Newsreader live preview",
    windowTitle: "markdownviewer.run/workspace · Split · Paper",
    href: "/features/markdown-editor-online",
    ctaLabel: "Editor guide",
    workspaceHref: "/workspace?sample=starter&entry=features-studio"
  },
  {
    id: "gfm-code",
    label: "GFM & Code",
    badge: "Repository",
    title: "GitHub tables, checklists & highlighted code",
    description: "Inspect fenced TypeScript/JSON blocks, task lists, footnotes, and wide tables before committing to GitHub.",
    caption: "GFM rendering keeps tables horizontally scrollable with clean copy-ready code frames.",
    image: "/showcase/feature-gfm.webp",
    alt: "Markdownviewer rendering GitHub Flavored Markdown tables, checklists, and syntax-highlighted code blocks",
    windowTitle: "markdownviewer.run/workspace · GFM & Code",
    href: "/features/github-flavored-markdown-viewer",
    ctaLabel: "GFM guide",
    workspaceHref: "/workspace?intent=preview&entry=features-studio"
  },
  {
    id: "mermaid-math",
    label: "Mermaid & Math",
    badge: "Technical",
    title: "Real Mermaid SVGs & KaTeX equations",
    description: "Render flowcharts, sequence diagrams, integrals, and inline LaTeX right next to your narrative prose.",
    caption: "Diagrams and formulas lazy-load on demand so ordinary notes stay fast.",
    image: "/feature-screenshots/technical-rendering.webp",
    alt: "Markdownviewer rendering real Mermaid SVG diagram and KaTeX mathematical equations side by side with Markdown source",
    windowTitle: "markdownviewer.run/workspace · Mermaid & KaTeX",
    href: "/features/mermaid-markdown-viewer",
    ctaLabel: "Mermaid guide",
    workspaceHref: "/workspace?sample=mermaid&entry=features-studio"
  },
  {
    id: "immersive-toc",
    label: "Immersive Reader",
    badge: "Reading",
    title: "Distraction-free book view & Outline TOC",
    description: "Open any document in a full-screen reader with reading progress, heading navigation, and tuned line length.",
    caption: "Default 18px serif typography and 1.75 line height built for long-form specs and essays.",
    image: "/showcase/feature-immersive.webp",
    alt: "Markdownviewer immersive full-screen reader overlay with reading progress bar and open table of contents panel",
    windowTitle: "markdownviewer.run/workspace · Immersive Reader",
    href: "/use-cases/markdown-file-viewer-online",
    ctaLabel: "Reader guide",
    workspaceHref: "/workspace?sample=starter&entry=features-studio"
  },
  {
    id: "share-export",
    label: "Share & Export",
    badge: "Publishing",
    title: "Clean /share reader links & HTML/PDF export",
    description: "Generate a noindex share page with typography controls, Edit a copy, and Use as template actions.",
    caption: "Export self-contained themed HTML or print-ready PDF directly from your browser.",
    image: "/feature-screenshots/share-export.webp",
    alt: "Markdownviewer public share reader page displaying formatted article with typography toolbar and action bar",
    windowTitle: "markdownviewer.run/share/[id] · Reader View",
    href: "/use-cases/ai-markdown-viewer",
    ctaLabel: "Share workflow",
    workspaceHref: "/workspace?intent=share&entry=features-studio"
  }
];

export const themeSwatchItems: readonly ShowcaseItem[] = [
  {
    id: "paper",
    label: "Paper",
    title: "Paper — White page, deep blue ink",
    description: "Crisp daylight reading designed around Newsreader serif and clean blue accents.",
    image: "/showcase/theme-paper.webp",
    alt: "Markdownviewer Paper light theme displaying formatted technical article",
    swatch: "linear-gradient(135deg, #ffffff 55%, #2258d5 55%)",
    windowTitle: "Theme: Paper · Light"
  },
  {
    id: "sepia",
    label: "Sepia",
    title: "Sepia — Warm amber e-reader calm",
    description: "Soft parchment tones that ease eye strain during long afternoon reviews.",
    image: "/showcase/theme-sepia.webp",
    alt: "Markdownviewer Sepia theme displaying formatted technical article",
    swatch: "linear-gradient(135deg, #fbf2e7 55%, #b86539 55%)",
    windowTitle: "Theme: Sepia · Light"
  },
  {
    id: "night",
    label: "Night",
    title: "Night — Deep slate dark reading",
    description: "Balanced dark ink contrast paired with luminous blue links and subtle hairlines.",
    image: "/showcase/theme-night.webp",
    alt: "Markdownviewer Night dark theme displaying formatted technical article",
    swatch: "linear-gradient(135deg, #121822 55%, #90bcff 55%)",
    windowTitle: "Theme: Night · Dark"
  },
  {
    id: "evergreen",
    label: "Evergreen",
    title: "Evergreen — Forest low-glare focus",
    description: "Muted pine surfaces tuned for late-night writing and technical documentation.",
    image: "/showcase/theme-evergreen.webp",
    alt: "Markdownviewer Evergreen dark theme displaying formatted technical article",
    swatch: "linear-gradient(135deg, #141d17 55%, #8fbe8f 55%)",
    windowTitle: "Theme: Evergreen · Dark"
  }
];

export const useCaseShowcaseItems: readonly ShowcaseItem[] = [
  {
    id: "readme",
    label: "README.md",
    badge: "GitHub",
    title: "Verify README.md before every push",
    description: "Inspect badges, install commands, API tables, and Mermaid diagrams locally without commit churn.",
    caption: "Check both light and dark contrast side by side with your raw README source.",
    image: "/showcase/uc-readme-split.webp",
    alt: "Markdownviewer reviewing a project README.md with badges, code blocks, and tables in split view",
    windowTitle: "markdownviewer.run/workspace · README.md",
    href: "/use-cases/readme-viewer",
    ctaLabel: "README guide",
    workspaceHref: "/workspace?intent=preview&entry=use-cases-hub"
  },
  {
    id: "ai",
    label: "AI Output",
    badge: "ChatGPT & Claude",
    title: "Read AI-generated Markdown cleanly",
    description: "Paste raw specs, tables, and plans from ChatGPT, Claude, or coding agents into a readable editorial layout.",
    caption: "Clean up structure in split view, then send a polished /share link for review.",
    image: "/showcase/uc-ai-split.webp",
    alt: "Markdownviewer rendering an AI-generated architecture RFC beside editable source",
    windowTitle: "markdownviewer.run/workspace · architecture-rfc.md",
    href: "/use-cases/ai-markdown-viewer",
    ctaLabel: "AI reader guide",
    workspaceHref: "/workspace?intent=ai&entry=use-cases-hub"
  },
  {
    id: "files",
    label: "Local .md",
    badge: "Files & Folders",
    title: "Open local Markdown files & folders",
    description: "Keep multi-document drafts in persistent tabs or open a local docs folder directly in desktop Chrome or Edge.",
    caption: "Customize font, size, line height, margins, and 13 reader themes in one click.",
    image: "/showcase/uc-file-typography.webp",
    alt: "Markdownviewer showing typography controls and theme palette menu over a local Markdown document",
    windowTitle: "markdownviewer.run/workspace · Typography & Outline",
    href: "/use-cases/markdown-file-viewer-online",
    ctaLabel: "File viewer guide",
    workspaceHref: "/workspace?sample=starter&entry=use-cases-hub"
  },
  {
    id: "convert",
    label: "Convert Docs",
    badge: "DOCX / PDF",
    title: "Convert Office & PDF into editable Markdown",
    description: "Upload DOCX, PPTX, XLSX, CSV, HTML, JSON, XML, or text-heavy PDF and review the output immediately in a tab.",
    caption: "Temporary files are deleted after conversion; converted tabs persist locally.",
    image: "/showcase/uc-convert-result.webp",
    alt: "Markdownviewer displaying a converted product specification document in live split preview",
    windowTitle: "markdownviewer.run/workspace · converted-spec.md",
    href: "/use-cases/document-to-markdown-converter",
    ctaLabel: "Converter guide",
    workspaceHref: "/workspace?intent=convert&entry=use-cases-hub"
  }
];

export const useCaseCardVisuals: Record<string, { image: string; alt: string; chips: readonly string[] }> = {
  "readme-viewer": {
    image: "/showcase/uc-readme-split.webp",
    alt: "README.md live preview with badges, tables, and installation snippet",
    chips: ["README.md", "GitHub URL", "Badges"]
  },
  "ai-markdown-viewer": {
    image: "/showcase/uc-ai-split.webp",
    alt: "AI-generated architecture RFC rendered in Markdownviewer split pane",
    chips: ["ChatGPT", "Claude", "Cursor"]
  },
  "markdown-file-viewer-online": {
    image: "/feature-screenshots/persistent-tabs.webp",
    alt: "Multiple local Markdown tabs open in Markdownviewer workspace rail",
    chips: [".md", ".mdx", "Folders"]
  },
  "document-to-markdown-converter": {
    image: "/feature-screenshots/document-conversion.webp",
    alt: "Document import and conversion dialog over a converted Markdown workspace tab",
    chips: ["DOCX", "XLSX", "PDF"]
  }
};

export const featureCardVisuals: Record<string, { image: string; alt: string }> = {
  "markdown-editor-online": {
    image: "/feature-screenshots/live-preview.webp",
    alt: "Split-pane Markdown editor with Rich syntax and Newsreader preview"
  },
  "github-flavored-markdown-viewer": {
    image: "/showcase/feature-gfm.webp",
    alt: "GitHub Flavored Markdown tables, task lists, and code blocks"
  },
  "mermaid-markdown-viewer": {
    image: "/showcase/feature-mermaid.webp",
    alt: "Rendered Mermaid SVG flowchart with zoom and pan controls"
  },
  "markdown-math-preview": {
    image: "/showcase/feature-math.webp",
    alt: "KaTeX mathematical formulas and display integrals rendered in Markdownviewer"
  }
};

export const seoShowcaseBySlug: Record<SeoLandingSlug, readonly ShowcaseItem[]> = {
  "readme-viewer": [
    {
      id: "readme-light",
      label: "Split Light",
      badge: "Paper",
      title: "Review README layout beside source",
      description: "Inspect badges, tables, code fences, and headings before pushing a single commit.",
      image: "/showcase/uc-readme-split.webp",
      alt: "README.md reviewed in Markdownviewer Paper light split view",
      windowTitle: "README.md · Split · Paper"
    },
    {
      id: "readme-dark",
      label: "Dark Contrast",
      badge: "Night",
      title: "Check dark-mode readability",
      description: "Switch to Night theme to verify badge contrast, code blocks, and inline links.",
      image: "/showcase/uc-readme-dark.webp",
      alt: "README.md reviewed in Markdownviewer Night dark split view",
      windowTitle: "README.md · Split · Night"
    },
    {
      id: "readme-mermaid",
      label: "Diagrams",
      badge: "Mermaid",
      title: "Preview embedded architecture diagrams",
      description: "Render ```mermaid blocks directly inside the README narrative with zoom and pan.",
      image: "/showcase/feature-mermaid.webp",
      alt: "Mermaid SVG flowchart rendered inside Markdown document preview",
      windowTitle: "README.md · Mermaid Preview"
    }
  ],
  "github-flavored-markdown-viewer": [
    {
      id: "gfm-tables",
      label: "GFM & Code",
      badge: "Repository",
      title: "Inspect tables, tasks & code blocks",
      description: "Review GitHub-style tables, task lists, footnotes, and highlighted fenced code.",
      image: "/showcase/feature-gfm.webp",
      alt: "GFM tables, checklists, and syntax-highlighted code blocks in Markdownviewer",
      windowTitle: "api-spec.md · GFM Preview"
    },
    {
      id: "gfm-split",
      label: "Split View",
      badge: "Editing",
      title: "Fix Markdown beside the rendered output",
      description: "Edit pipes, links, and formatting in Rich or Raw mode with instant visual feedback.",
      image: "/feature-screenshots/live-preview.webp",
      alt: "Markdownviewer split-pane view pairing Rich editor with live preview",
      windowTitle: "workspace · Split · Paper"
    }
  ],
  "markdown-editor-online": [
    {
      id: "editor-split",
      label: "Split Editor",
      badge: "Rich & Raw",
      title: "Write with live split-pane preview",
      description: "Format with toolbar shortcuts, two-way scrolling, and crisp serif typography.",
      image: "/feature-screenshots/live-preview.webp",
      alt: "Online Markdown editor showing Rich editing beside live rendered preview",
      windowTitle: "markdownviewer.run/workspace · Split"
    },
    {
      id: "editor-tabs",
      label: "Multi-Tab",
      badge: "Persistent",
      title: "Keep drafts organized across tabs",
      description: "Switch between READMEs, RFCs, and release notes with automatic browser persistence.",
      image: "/feature-screenshots/persistent-tabs.webp",
      alt: "Workspace showing multiple persistent Markdown tabs in the left sidebar",
      windowTitle: "markdownviewer.run/workspace · 4 Tabs"
    },
    {
      id: "editor-immersive",
      label: "Focus Reader",
      badge: "Immersive",
      title: "Proofread in full-screen book mode",
      description: "Read finished drafts with progress tracking and an on-demand Outline TOC.",
      image: "/showcase/feature-immersive.webp",
      alt: "Immersive full-screen reader overlay with reading progress bar and outline",
      windowTitle: "markdownviewer.run/workspace · Immersive"
    }
  ],
  "mermaid-markdown-viewer": [
    {
      id: "mermaid-svg",
      label: "Live SVG",
      badge: "Zoom & Pan",
      title: "Interactive Mermaid flowcharts in context",
      description: "Render architecture diagrams directly inside Markdown with zoom, pan, and reset controls.",
      image: "/showcase/feature-mermaid.webp",
      alt: "Real Mermaid SVG architecture diagram rendered inside Markdownviewer",
      windowTitle: "architecture.md · Mermaid SVG"
    },
    {
      id: "mermaid-split",
      label: "Technical Spec",
      badge: "Combined",
      title: "Mix diagrams, formulas, and prose",
      description: "Edit diagram nodes beside the rendered spec, KaTeX math, and tables in one workspace.",
      image: "/feature-screenshots/technical-rendering.webp",
      alt: "Split view combining Mermaid diagram, KaTeX equations, and Markdown source",
      windowTitle: "technical-spec.md · Split View"
    }
  ],
  "markdown-math-preview": [
    {
      id: "math-display",
      label: "KaTeX Equations",
      badge: "LaTeX",
      title: "Typeset inline & display formulas",
      description: "Preview integrals, summations, matrices, and complexity bounds with KaTeX accuracy.",
      image: "/showcase/feature-math.webp",
      alt: "KaTeX display equations and inline math rendered cleanly in Markdownviewer",
      windowTitle: "notes.md · KaTeX Preview"
    },
    {
      id: "math-combined",
      label: "Full Context",
      badge: "Docs",
      title: "Keep math inside technical specs",
      description: "Review equations alongside Mermaid diagrams, code fences, and structured prose.",
      image: "/feature-screenshots/technical-rendering.webp",
      alt: "Technical Markdown document with KaTeX math and Mermaid diagram in split view",
      windowTitle: "spec.md · Math & Mermaid"
    }
  ],
  "ai-markdown-viewer": [
    {
      id: "ai-split",
      label: "Clean Reading",
      badge: "Review",
      title: "Turn raw AI replies into structured docs",
      description: "Paste ChatGPT, Claude, or Cursor output and inspect headings, tables, and plans clearly.",
      image: "/showcase/uc-ai-split.webp",
      alt: "AI-generated architecture RFC rendered in Markdownviewer split pane",
      windowTitle: "architecture-rfc.md · Split"
    },
    {
      id: "ai-share",
      label: "Share Link",
      badge: "Collaborate",
      title: "Send a clean /share reader page",
      description: "Create a noindex link with font controls, Edit a copy, and Use as template actions.",
      image: "/showcase/uc-ai-share.webp",
      alt: "Shareable read-only page for reviewing AI-generated Markdown",
      windowTitle: "markdownviewer.run/share/[id]"
    }
  ],
  "markdown-file-viewer-online": [
    {
      id: "file-tabs",
      label: "Tabs & Files",
      badge: "Local-First",
      title: "Open multiple .md files without setup",
      description: "Drop local Markdown files or open a docs folder with persistent browser tabs.",
      image: "/feature-screenshots/persistent-tabs.webp",
      alt: "Markdownviewer workspace displaying four open local Markdown document tabs",
      windowTitle: "markdownviewer.run/workspace · Local Tabs"
    },
    {
      id: "file-type",
      label: "Typography",
      badge: "13 Themes",
      title: "Tune reading font, size & margins",
      description: "Open Typography and Theme controls to customize Newsreader, Source Han Serif, and spacing.",
      image: "/showcase/uc-file-typography.webp",
      alt: "Typography settings and outline panel open over a formatted local Markdown file",
      windowTitle: "markdownviewer.run/workspace · Typography"
    },
    {
      id: "file-immersive",
      label: "Immersive",
      badge: "Reading",
      title: "Read long notes without distractions",
      description: "Jump straight into full-screen dark or light reading with heading outline navigation.",
      image: "/showcase/feature-immersive.webp",
      alt: "Immersive full-screen reading mode in Markdownviewer",
      windowTitle: "markdownviewer.run/workspace · Immersive"
    }
  ],
  "document-to-markdown-converter": [
    {
      id: "convert-dialog",
      label: "Import & Convert",
      badge: "DOCX / PDF",
      title: "Upload Office or PDF directly in Workspace",
      description: "Convert DOCX, PPTX, XLSX, XLS, CSV, HTML, JSON, XML, and text-heavy PDF files.",
      image: "/feature-screenshots/document-conversion.webp",
      alt: "Markdownviewer new tab and document conversion dialog",
      windowTitle: "markdownviewer.run/workspace · Import"
    },
    {
      id: "convert-result",
      label: "Review Result",
      badge: "Live Tab",
      title: "Inspect converted Markdown right away",
      description: "Every conversion opens as an editable tab so you can fix headings and tables before export.",
      image: "/showcase/uc-convert-result.webp",
      alt: "Converted product specification rendered in Markdownviewer split view",
      windowTitle: "quarterly-spec.md · Converted"
    }
  ]
};
