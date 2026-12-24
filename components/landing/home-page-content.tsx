import type { Metadata } from "next";
import { ContinuePanel } from "@/components/landing/continue-panel";
import { HomeDraftProvider } from "@/components/landing/home-draft";
import { HomeWorkbench } from "@/components/landing/home-workbench";
import { HomeDirectory } from "@/components/landing/home-directory";
import { SiteFooter } from "@/components/landing/site-footer";
import { LandingTopbar } from "@/components/landing/topbar";
import { defaultLocale, localizePath, type Locale } from "@/lib/i18n/locales";
import { getMessages } from "@/lib/i18n/messages";
import {
  buildFaqJsonLd,
  buildOrganizationJsonLd,
  buildPageMetadata,
  buildSoftwareJsonLd,
  buildWebSiteJsonLd
} from "@/lib/seo/metadata";
import "./home.css";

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
    title: string;
    copy: string;
    columns: [string, string, string, string];
    rows: Array<[string, string, string, string]>;
  }
> = {
  en: {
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
    steps: Array<{ step: string; title: string; detail: string }>;
  }
> = {
  en: {
    eyebrow: "What is Markdown Viewer Online?",
    definition:
      "Markdown Viewer Online (markdownviewer.run) is a free, open-source MD file viewer and live Markdown editor that previews .md files, GitHub READMEs, Mermaid diagrams, and KaTeX math directly in your browser — files never leave your device unless you choose conversion or sharing.",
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
  const accentWord = isChinese ? "Markdown" : "Online";

  return (
    <HomeDraftProvider>
      <main className="landing home" lang={locale}>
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
            <header className="hero-header">
              <h1 id="home-hero-title">
                {t.landing.hero.title.split(/(\S+)/).map((word, index) =>
                  word === accentWord ? <em key={index}>{word}</em> : word
                )}
              </h1>
              <p>{isChinese ? "打开 .md 文件，在浏览器里边写边预览。" : "Edit and preview .md files right in your browser."}</p>
            </header>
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
                open: t.workspace.toolbar.open,
                paste: t.workspace.toolbar.paste
              }}
            />
          </section>

          <ContinuePanel locale={locale} messages={t.workspace.recent} activityOnly />

          <HomeDirectory locale={locale} />

          <div className="home-guide">
            <details className="aeo-definition" name="home-guide">
              <summary><h2 id="aeo-definition-heading">{aeo.eyebrow}</h2></summary>
              <div>
                <p>{aeo.definition}</p>
                <ol>
                  {aeo.steps.map((item) => (
                    <li key={item.step}>
                      <h3>{item.title}</h3>
                      <p>{item.detail}</p>
                    </li>
                  ))}
                </ol>
              </div>
            </details>

            <details name="home-guide">
              <summary><h2 id="primary-markdown-jobs">{t.landing.intents.title}</h2></summary>
              <div>
                {t.landing.intents.cards.map((card) => (
                  <div key={card.title}>
                    <h3>
                      <a href={localizeHref(card.href, locale)} rel="nofollow">{card.action}</a>
                    </h3>
                    <p>{card.description}</p>
                  </div>
                ))}
              </div>
            </details>

            <details name="home-guide">
              <summary><h2 id="capability-matrix-title">{matrix.title}</h2></summary>
              <div className="capability-matrix">
                <p>{matrix.copy}</p>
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
              </div>
            </details>

            <details name="home-guide">
              <summary><h2>{t.landing.faq.title}</h2></summary>
              <section id="markdown-viewer-faq" aria-label={t.landing.faq.title}>
                {t.landing.faq.items.map((faq) => (
                  <details className="faq-accordion" key={faq.question}>
                    <summary><h3>{faq.question}</h3></summary>
                    <p>{faq.answer}</p>
                  </details>
                ))}
              </section>
            </details>
          </div>

          <SiteFooter currentPath="/" locale={locale} messages={t.landing.footer} />
        </div>
      </main>
    </HomeDraftProvider>
  );
}
