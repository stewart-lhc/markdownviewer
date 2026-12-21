import type { Metadata } from "next";
import { ContinuePanel } from "@/components/landing/continue-panel";
import { HomeDraftProvider } from "@/components/landing/home-draft";
import { HomeWorkbench } from "@/components/landing/home-workbench";
import { SiteFooter } from "@/components/landing/site-footer";
import { SourceStrip } from "@/components/landing/source-strip";
import { LandingTopbar } from "@/components/landing/topbar";
import { defaultLocale, localizePath, type Locale } from "@/lib/i18n/locales";
import { getMessages } from "@/lib/i18n/messages";
import { seoLandingPages } from "@/lib/seo/landing-pages";
import {
  buildFaqJsonLd,
  buildOrganizationJsonLd,
  buildPageMetadata,
  buildSoftwareJsonLd,
  buildWebSiteJsonLd,
  githubRepositoryUrl
} from "@/lib/seo/metadata";

function localizeHref(href: string, locale: Locale) {
  if (href.startsWith("#") || href.startsWith("http") || href.startsWith("mailto:")) {
    return href;
  }

  const [path, query = ""] = href.split("?");
  const localizedPath = localizePath(path, locale);
  return query ? `${localizedPath}?${query}` : localizedPath;
}

const capabilityMatrixCopy: Record<
  Locale,
  {
    eyebrow: string;
    title: string;
    copy: string;
    columns: [string, string, string, string];
    rows: Array<[string, string, string, string]>;
  }
> = {
  en: {
    eyebrow: "Capabilities & boundaries",
    title: "How does Markdown Viewer Online handle formats, limits, and privacy?",
    copy: "Local Markdown stays in the browser by default; server endpoints only run when you import a remote URL, convert a file, or create a share link.",
    columns: ["Capability", "Supported formats & features", "Where it runs", "Limits & notes"],
    rows: [
      [
        "Markdown & technical rendering",
        "GFM tables, task lists, footnotes, syntax-highlighted code, Mermaid diagrams, KaTeX math",
        "Browser (client-side)",
        "Mermaid and KaTeX load lazily only when needed; 13 reader themes (8 light, 5 dark)"
      ],
      [
        "Files, folders & export",
        ".md, .markdown, .mdown, .mkd, .mdx, .txt, persistent tabs, HTML & print/PDF export",
        "Browser (client-side)",
        "Folder read/save uses File System Access API in desktop Chrome and Edge"
      ],
      [
        "Document conversion",
        ".docx, .pptx, .xlsx, .xls, .csv, .html, .htm, .json, .xml, text-heavy .pdf",
        "Server request (/api/convert)",
        "Max 20 MB upload and 2M output chars; temporary file deleted after conversion; no OCR"
      ],
      [
        "Remote URL & sharing",
        "GitHub, Gist, raw Markdown URLs (/api/import); short reader links (/share/[id])",
        "Server request on action",
        "Shared pages are marked noindex and include Edit a copy / Use as template actions"
      ]
    ]
  },
  "zh-CN": {
    eyebrow: "能力与数据边界",
    title: "格式支持、转换上限与隐私边界一览",
    copy: "本地 Markdown 默认在浏览器中完成处理；仅在主动导入远程 URL、转换非 Markdown 文档或生成分享链接时触发服务端请求。",
    columns: ["能力类别", "支持格式与特性", "运行位置", "限制与说明"],
    rows: [
      [
        "Markdown 与技术渲染",
        "GFM 表格、任务列表、脚注、代码高亮、Mermaid 图表、KaTeX 数学公式",
        "浏览器本地",
        "Mermaid 与 KaTeX 按需懒加载；内置 13 套阅读主题（8 浅色 / 5 深色）"
      ],
      [
        "文件、文件夹与导出",
        ".md、.markdown、.mdown、.mkd、.mdx、.txt、持久标签、HTML 与打印/PDF 导出",
        "浏览器本地",
        "本地文件夹读写基于桌面端 Chrome / Edge 的 File System Access API"
      ],
      [
        "文档转 Markdown",
        ".docx、.pptx、.xlsx、.xls、.csv、.html、.htm、.json、.xml 与文本型 .pdf",
        "服务端临时转换 (/api/convert)",
        "单文件上限 20 MB、输出上限 200 万字符；转换后删除临时文件；不支持 OCR"
      ],
      [
        "远程 URL 与分享链接",
        "GitHub、Gist 与原始 URL 导入（/api/import）；短链接阅读页（/share/[id]）",
        "主动触发时请求服务端",
        "分享页默认标记 noindex，支持编辑副本与作为模板打开"
      ]
    ]
  }
};

const aeoSummaryCopy: Record<
  Locale,
  {
    eyebrow: string;
    definition: string;
    sourceLabel: string;
    steps: Array<{ step: string; title: string; detail: string }>;
  }
> = {
  en: {
    eyebrow: "What is Markdown Viewer Online?",
    definition:
      "Markdown Viewer Online (markdownviewer.run) is a free, open-source MD file viewer and live Markdown editor that previews .md files, GitHub READMEs, Mermaid diagrams, and KaTeX math directly in your browser — files never leave your device unless you choose conversion or sharing.",
    sourceLabel: "Bring the source you already have.",
    steps: [
      {
        step: "01",
        title: "Paste, drop, or load URL",
        detail: "Drop a local .md file, paste Markdown, or import a public GitHub, Gist, or raw URL."
      },
      {
        step: "02",
        title: "Preview GFM, Mermaid & math",
        detail: "Inspect headings, tables, code blocks, diagrams, and formulas side by side with the source."
      },
      {
        step: "03",
        title: "Export HTML/PDF or share",
        detail: "Continue in the full workspace for 13 reader themes, HTML/PDF export, or a short /share link."
      }
    ]
  },
  "zh-CN": {
    eyebrow: "什么是 Markdown Viewer Online？",
    definition:
      "Markdown Viewer Online（markdownviewer.run）是一款免费、开源的在线 MD 文件查看器与实时编辑器，可在浏览器中直接预览 .md 文件、GitHub README、Mermaid 图表与 KaTeX 数学公式——本地内容默认不上传。",
    sourceLabel: "把你已有的来源直接带进来。",
    steps: [
      {
        step: "01",
        title: "粘贴、拖入或加载 URL",
        detail: "拖入本地 .md 文件、粘贴 Markdown，或直接读取 GitHub、Gist 与原始链接。"
      },
      {
        step: "02",
        title: "实时预览 GFM、图表与公式",
        detail: "对照源码检查标题层级、表格、代码高亮、Mermaid 流程图与 KaTeX 公式。"
      },
      {
        step: "03",
        title: "导出 HTML/PDF 或生成短链",
        detail: "进入完整工作区可切换 13 套阅读主题、导出 HTML/PDF，或创建短链分享页。"
      }
    ]
  }
};

export function buildHomeMetadata(locale: Locale): Metadata {
  const t = getMessages(locale);

  return buildPageMetadata({
    title: { absolute: t.meta.homeTitleShort },
    description: t.meta.homeDescription,
    path: "/",
    locale,
    keywords: t.meta.keywords
  });
}

type HomePageContentProps = {
  locale?: Locale;
};

export function HomePageContent({ locale = defaultLocale }: HomePageContentProps) {
  const t = getMessages(locale);
  const isChinese = locale === "zh-CN";
  const matrix = capabilityMatrixCopy[locale];
  const aeo = aeoSummaryCopy[locale];

  return (
    <HomeDraftProvider>
    <main className="landing" lang={locale}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(buildSoftwareJsonLd(locale, t)) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(buildFaqJsonLd(t.landing.faq.items)) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(buildWebSiteJsonLd(locale)) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(buildOrganizationJsonLd()) }}
      />
      <LandingTopbar currentPath="/" locale={locale} messages={t.landing.nav} />
      <div className="page-shell" id="main-content">
        <section className="hero-stage" aria-labelledby="home-hero-title">
          <div className="hero-header">
            <div className="hero-header__copy">
              <span className="eyebrow">{t.landing.hero.eyebrow}</span>
              <h1 id="home-hero-title">{t.landing.hero.title}</h1>
              <p className="hero-subtitle">{t.landing.hero.body}</p>
            </div>
            <div className="hero-trust-strip" aria-label={isChinese ? "产品保障与入口" : "Product guarantees"}>
              <a className="trust-pill" href={githubRepositoryUrl} rel="noopener noreferrer" target="_blank">
                {isChinese ? "MIT 开源源码" : "MIT Open Source"}
              </a>
              <a className="trust-pill" href={localizeHref("/privacy", locale)}>
                {isChinese ? "本地预览无需上传" : "Local preview · No upload"}
              </a>
              <a className="trust-pill" href={localizeHref("/pricing", locale)}>
                {isChinese ? "免费使用 · 无需登录" : "Free · No Sign-Up"}
              </a>
              <a className="trust-pill" href={localizeHref("/about", locale)}>
                {isChinese ? "DOCX / PDF 转 MD · 13 套主题" : "DOCX/PDF Convert · 13 Themes"}
              </a>
            </div>
          </div>

          <HomeWorkbench
            heroMessages={{
              loadedFile: t.landing.hero.loadedFile("{fileName}"),
              openSample: t.landing.hero.openSample,
              readFileError: t.landing.hero.readFileError,
              sourceUrlLabel: t.landing.hero.sourceUrlLabel,
              uploadLabel: t.landing.hero.uploadLabel
            }}
            importUrlPlaceholder={t.workspace.tabs.importUrlPlaceholder}
            locale={locale}
            statusMessages={{
              emptyClipboard: t.workspace.status.emptyClipboard,
              pastePermission: t.workspace.status.pastePermission,
              pasted: t.workspace.status.pasted
            }}
            toolbarMessages={{
              file: t.workspace.toolbar.file,
              open: t.workspace.toolbar.open,
              paste: t.workspace.toolbar.paste
            }}
          />
        </section>

        <ContinuePanel locale={locale} messages={t.workspace.recent} activityOnly />

        <section className="aeo-summary-band" aria-labelledby="aeo-definition-heading">
          <div className="aeo-definition">
            <h2 className="eyebrow aeo-definition__eyebrow" id="aeo-definition-heading">
              {aeo.eyebrow}
            </h2>
            <p className="aeo-definition__copy">{aeo.definition}</p>
          </div>
          <div className="aeo-steps" aria-label={isChinese ? "三步使用流程" : "How it works in three steps"}>
            {aeo.steps.map((item) => (
              <div className="aeo-step-card" key={item.step}>
                <span className="aeo-step-card__num" aria-hidden="true">
                  {item.step}
                </span>
                <h3>{item.title}</h3>
                <p>{item.detail}</p>
              </div>
            ))}
          </div>
          <div className="source-band" aria-label={t.landing.sources.ariaLabel}>
            <p>{aeo.sourceLabel}</p>
            <SourceStrip ariaLabel={t.landing.sources.ariaLabel} sources={t.landing.sources.items} />
          </div>
        </section>

        <section className="section section--workflows" aria-labelledby="primary-markdown-jobs">
          <div className="section-head">
            <p className="eyebrow">{t.landing.intents.eyebrow}</p>
            <h2 className="section-title" id="primary-markdown-jobs">
              {t.landing.intents.title}
            </h2>
            <p className="section-copy">{t.landing.intents.copy}</p>
          </div>
          <div className="intent-grid intent-grid--jobs">
            {t.landing.intents.cards.map((card, index) => (
              <article className="surface-card intent-card intent-card--job" key={card.title}>
                <span className="intent-card__index" aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3>{card.title}</h3>
                <p>{card.description}</p>
                <a className="button-secondary" href={localizeHref(card.href, locale)} rel="nofollow">
                  {card.action}
                </a>
              </article>
            ))}
          </div>
          <div className="capability-highlights" aria-label={t.landing.features.title}>
            {t.landing.features.items.slice(0, 6).map((item) => (
              <article className="capability-highlight-card" key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="section section--compact capability-matrix" aria-labelledby="capability-matrix-title">
          <div className="section-head">
            <p className="eyebrow">{matrix.eyebrow}</p>
            <h2 className="section-title" id="capability-matrix-title">
              {matrix.title}
            </h2>
            <p className="section-copy">{matrix.copy}</p>
          </div>
          <div className="capability-matrix__scroll" tabIndex={0}>
            <table className="capability-matrix__table">
              <thead>
                <tr>
                  {matrix.columns.map((column) => (
                    <th key={column} scope="col">
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {matrix.rows.map(([capability, details, scope, notes]) => (
                  <tr key={capability}>
                    <th scope="row">{capability}</th>
                    <td>{details}</td>
                    <td>{scope}</td>
                    <td>{notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="section section--directory" aria-labelledby="directory-heading">
          <div className="section-head">
            <p className="eyebrow">{isChinese ? "专题工具目录" : "Focused Markdown tools"}</p>
            <h2 className="section-title" id="directory-heading">
              {isChinese ? "按你的 Markdown 场景直接进入专题页" : "Which Markdown workflow do you need?"}
            </h2>
            <p className="section-copy">
              {isChinese ? (
                <>
                  从你要解决的任务或功能页进入（英文专题页），也可以先浏览{" "}
                  <a href="/features">功能总览</a> 与 <a href="/use-cases">使用场景</a>。
                </>
              ) : (
                <>
                  Start from the Markdown task you searched for, or browse the{" "}
                  <a href="/features">Features hub</a> and <a href="/use-cases">Use cases hub</a>.
                </>
              )}
            </p>
          </div>
          <div className="intent-grid intent-grid--directory">
            {seoLandingPages.map((page, index) => (
              <article className="surface-card intent-card intent-card--directory" key={page.slug}>
                <span className="intent-card__index" aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3>
                  <a href={page.path}>{page.h1}</a>
                </h3>
                <p>{page.summary}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="section section--compact section--faq" aria-labelledby="markdown-viewer-faq">
          <div className="section-head">
            <p className="eyebrow">{t.landing.faq.eyebrow}</p>
            <h2 className="section-title" id="markdown-viewer-faq">
              {t.landing.faq.title}
            </h2>
            <p className="section-copy">{t.landing.faq.copy}</p>
          </div>
          <div className="faq-accordion-list">
            {t.landing.faq.items.map((faq, index) => (
              <details className="faq-accordion" key={faq.question} open={index < 2}>
                <summary className="faq-accordion__summary">
                  <span className="faq-accordion__index" aria-hidden="true">
                    {`Q${index + 1}`}
                  </span>
                  <h3>{faq.question}</h3>
                </summary>
                <div className="faq-accordion__body">
                  <p>{faq.answer}</p>
                </div>
              </details>
            ))}
          </div>
        </section>

        <SiteFooter currentPath="/" locale={locale} messages={t.landing.footer} />
      </div>
    </main>
    </HomeDraftProvider>
  );
}
