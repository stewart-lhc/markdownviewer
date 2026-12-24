import {
  ArrowRight, ArrowUpRight, BookOpen, Check, FileText, FolderOpen, GitBranch,
  Layers, Share2, Sparkles
} from "lucide-react";
import type { Locale } from "@/lib/i18n/locales";
import { seoLandingPages } from "@/lib/seo/landing-pages";
import "./home-directory.css";

// Keep the links in the server markup, including the examples. The diagrams
// and equation below need no client-side Markdown, Mermaid or math runtime.
function topic(slug: string) {
  const page = seoLandingPages.find((entry) => entry.slug === slug);
  if (!page) throw new Error(`Unknown Markdown topic: ${slug}`);
  return page;
}

function CaseArtwork({ kind }: { kind: "repo" | "chat" | "notes" | "convert" }) {
  return (
    <div className={`case-art case-art--${kind}`} aria-hidden="true">
      {kind === "repo" && (
        <div className="case-sheet">
          <small><GitBranch size={14} /> README.md</small>
          <strong>Getting started</strong>
          <i /><i />
          <code><b>$</b> npm run dev</code>
        </div>
      )}
      {kind === "chat" && (
        <>
          <span className="case-prompt"><i /><i /></span>
          <div className="case-sheet">
            <small><Sparkles size={15} /> Summary</small>
            <i /><i />
            <div className="case-bullets"><i /><i /><i /></div>
          </div>
        </>
      )}
      {kind === "notes" && (
        <div className="case-sheet">
          <strong>Field notes</strong>
          <svg className="case-landscape" viewBox="0 0 160 66" preserveAspectRatio="none">
            <rect width="160" height="66" fill="#f3ede2" />
            <circle cx="112" cy="20" r="11" fill="#e99662" />
            <path d="M0 35 31 22 55 31 75 27 108 39 160 24V66H0Z" fill="#adc1a8" />
            <path d="M0 27Q47 43 79 43T160 34V66H0Z" fill="#5e9184" />
            <path d="M0 62Q85 37 160 54V66H0Z" fill="#285d59" />
          </svg>
          <i /><i /><i />
        </div>
      )}
      {kind === "convert" && (
        <>
          <div className="case-sheet"><small>DOCX</small><i /><i /><i /></div>
          <div className="case-sheet"><small><FileText size={14} /> .md</small><code># Notes</code><i /><i /></div>
          <span className="case-arrow"><ArrowRight size={18} /></span>
        </>
      )}
    </div>
  );
}

export function HomeDirectory({ locale }: { locale: Locale }) {
  const zh = locale === "zh-CN";
  const cases = [
    {
      page: topic("readme-viewer"), art: "repo",
      title: zh ? "检查 README" : "Review a README",
      text: zh ? "发布前，检查 GitHub 文档里的链接、代码和表格。" : "Check links, code and tables before pushing to GitHub."
    },
    {
      page: topic("ai-markdown-viewer"), art: "chat",
      title: zh ? "整理 AI 回复" : "Read AI responses",
      text: zh ? "粘贴对话内容，把标题、列表和公式排成一篇笔记。" : "Paste a reply from a chat and read it as a formatted document."
    },
    {
      page: topic("markdown-file-viewer-online"), art: "notes",
      title: zh ? "阅读本地文件" : "Open a .md file",
      text: zh ? "拖入本地笔记，切换阅读主题，沿目录浏览长文。" : "Drop in a note, pick a reading theme and navigate by heading."
    },
    {
      page: topic("document-to-markdown-converter"), art: "convert",
      title: zh ? "转换办公文档" : "Convert documents",
      text: zh ? "上传 Word、Excel 或文字版 PDF，转成可编辑的 Markdown。" : "Upload a Word file, spreadsheet or text PDF to get editable Markdown."
    }
  ] as const;

  const features = [
    {
      page: topic("markdown-editor-online"),
      title: zh ? "实时预览" : "Live preview",
      text: zh ? "边写边看，点击预览跳回对应的源码。" : "Edit side by side. Click the preview to jump to its source.",
      source: zh ? "## 旅途笔记\n沿着 **湖岸** 走。" : "## Field notes\nWalk by the **lake**.",
      result: <div className="feature-prose"><strong>{zh ? "旅途笔记" : "Field notes"}</strong>
        {zh ? <>沿着<b>湖岸</b>走。</> : <>Walk by the <b>lake</b>.</>}</div>
    },
    {
      page: topic("github-flavored-markdown-viewer"),
      title: zh ? "GitHub 语法" : "GitHub Markdown",
      text: zh ? "核对任务列表、表格和带高亮的代码。" : "Preview task lists, tables and highlighted code blocks.",
      source: zh ? "- [x] 校对文稿\n- [ ] 发布笔记" : "- [x] Proofread draft\n- [ ] Publish notes",
      result: <div className="feature-tasks"><span><Check size={13} strokeWidth={3} />{zh ? "校对文稿" : "Proofread draft"}</span>
        <span><i />{zh ? "发布笔记" : "Publish notes"}</span></div>
    },
    {
      page: topic("mermaid-markdown-viewer"),
      title: zh ? "Mermaid 图表" : "Mermaid diagrams",
      text: zh ? "用几行文本描述流程，直接查看图表。" : "Turn a few lines of text into a flowchart or sequence diagram.",
      source: zh ? "flowchart LR\n  草稿 --> 审阅 --> 发布" : "flowchart LR\n  Draft --> Review --> Ship",
      result: <div className="feature-flow"><span>{zh ? "草稿" : "Draft"}</span><ArrowRight />
        <span>{zh ? "审阅" : "Review"}</span><ArrowRight /><span>{zh ? "发布" : "Ship"}</span></div>
    },
    {
      page: topic("markdown-math-preview"),
      title: zh ? "数学公式" : "Math notation",
      text: zh ? "用 KaTeX 排版行内公式和独立公式。" : "Typeset inline expressions and display equations with KaTeX.",
      source: "$e^{i\\pi} + 1 = 0$",
      result: <div className="feature-equation"><i>e</i><sup>iπ</sup> + 1 = 0</div>
    }
  ];

  return (
    <div className="home-directory">
      <section id="use-cases" aria-labelledby="directory-heading">
        <header>
          <h2 id="directory-heading">{zh ? "使用场景" : "Use cases"}</h2>
          <a href="/use-cases">{zh ? "全部使用场景" : "All use cases"} <ArrowRight /></a>
        </header>
        <div className="case-gallery">
          {cases.map(({ page, art, title, text }) => (
            <article key={page.slug}>
              <CaseArtwork kind={art} />
              <h3><a href={page.path}>{title}<ArrowUpRight /></a></h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="features" aria-labelledby="features-heading">
        <header>
          <h2 id="features-heading">{zh ? "核心功能" : "Features"}</h2>
          <a href="/features">{zh ? "功能总览" : "All features"} <ArrowRight /></a>
        </header>
        <div className="feature-columns" aria-hidden="true">
          <span>{zh ? "功能" : "Feature"}</span><span>Markdown</span><span>{zh ? "预览" : "Preview"}</span>
        </div>
        {features.map(({ page, title, text, source, result }) => (
          <article className="feature-example" key={page.slug}>
            <div>
              <h3><a href={page.path}>{title}<ArrowUpRight /></a></h3>
              <p>{text}</p>
            </div>
            <pre><code>{source}</code></pre>
            <div className="feature-result" aria-hidden="true">{result}</div>
          </article>
        ))}
        <ul className="feature-tools">
          <li><FolderOpen />{zh ? "本地文件夹" : "Local folders"}</li>
          <li><Layers />{zh ? "自动恢复标签页" : "Saved tabs"}</li>
          <li><BookOpen />{zh ? "13 种阅读主题" : "13 reading themes"}</li>
          <li><Share2 />{zh ? "分享与导出" : "Sharing & export"}</li>
        </ul>
      </section>
    </div>
  );
}
