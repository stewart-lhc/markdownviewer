"use client";

import NextLink from "next/link";
import {
  ArrowRight,
  Clipboard,
  Columns2,
  Eye,
  FileUp,
  Link as LinkIcon,
  Pencil,
  UploadCloud,
  X
} from "lucide-react";
import { useContext, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ResumeWorkspace } from "@/components/landing/continue-panel";
import { continueDraftLabel, homeDraftFormId, SetDraftActive } from "@/components/landing/home-draft";
import type { HeroImportActionsHeroMessages } from "@/components/landing/hero-import-actions-view";
import { LightMarkdownPreview } from "@/components/landing/light-markdown-preview";
import {
  getContentSizeBucket,
  getFileSizeBucket,
  getFileType,
  trackProductEvent
} from "@/lib/analytics/product-events";
import { localizePath, type Locale } from "@/lib/i18n/locales";
import type { WorkspaceMessages } from "@/lib/i18n/messages";
import {
  convertDocumentToMarkdown,
  isConvertibleDocumentFile,
  maxConvertedDocumentBytes,
  workspaceFileInputAccept
} from "@/lib/workspace/convert-document";
import { pendingWorkspaceImportKey } from "@/lib/workspace/pending-import";

type WorkbenchMode = "split" | "editor" | "preview";
type PresetId = "readme" | "gfm" | "mermaid";

type WorkbenchPreset = {
  id: PresetId;
  label: string;
  markdown: string;
};

const presetsByLocale: Record<Locale, readonly WorkbenchPreset[]> = {
  en: [
    {
      id: "readme",
      label: "README.md",
      markdown: [
        "# Markdown Feature Atlas",
        "",
        "Edit on the left or drop a `.md` file to inspect live **GitHub Flavored Markdown**, tables, code blocks, and diagrams right in your browser.",
        "",
        "## Quick scan",
        "",
        "- **Bold**, *italic*, ***bold italic***, ~~strikethrough~~, and `inline code`",
        "- [Tables & data](#tables-and-data) and [CommonMark spec](https://commonmark.org)",
        "- Automatic URL preview: https://github.com",
        "- [x] Local Markdown previews stay in your browser",
        "",
        "> Markdown works best when the source stays readable first. It should still feel good after rendering.",
        "",
        "---",
        "",
        "## Tables and data",
        "",
        "| Syntax | Example | Status |",
        "| --- | --- | --- |",
        "| Inline math | `$E = mc^2$` | Ready |",
        "| GitHub tables | `\\| cell \\|` | Ready |",
        "| Mermaid | ` ```mermaid``` ` | Ready |",
        "",
        "## Code blocks",
        "",
        "```ts",
        'type WorkspaceMode = "preview" | "split" | "editor";',
        "",
        "export function greet(name: string) {",
        "  return `Hello, ${name}`;",
        "}",
        "```",
        "",
        "## Mermaid diagrams",
        "",
        "```mermaid",
        "flowchart LR",
        "  A[Paste Markdown] --> B[Live Preview]",
        "  B --> C[Export or Share]",
        "```"
      ].join("\n")
    },
    {
      id: "gfm",
      label: "GFM & Code",
      markdown: [
        "# Release Checklist & API Spec",
        "",
        "- [x] Validate headings, links, and tables before pushing to GitHub",
        "- [x] Inspect fenced TypeScript and JSON payloads",
        "- [ ] Export clean HTML or PDF for review",
        "",
        "## Endpoint summary",
        "",
        "| Route | Purpose | Limit |",
        "| --- | --- | --- |",
        "| `/api/import` | Fetch raw GitHub or Gist Markdown | Public URLs |",
        "| `/api/convert` | Convert DOCX, PPTX, XLSX, PDF to MD | 20 MB max |",
        "| `/share/[id]` | Shareable `noindex` reader view | 500K chars |",
        "",
        "```json",
        "{",
        '  "viewer": "markdownviewer.run",',
        '  "themes": 13,',
        '  "localFirst": true',
        "}",
        "```"
      ].join("\n")
    },
    {
      id: "mermaid",
      label: "Mermaid & Math",
      markdown: [
        "# Architecture & Math Notes",
        "",
        "Preview technical specs that combine diagrams, prose, and formulas in a single document.",
        "",
        "```mermaid",
        "flowchart LR",
        "  Source[Local .md or URL] --> Parser[Browser Parser]",
        "  Parser --> Preview[Split Reader]",
        "  Preview --> Output[HTML / PDF / Share]",
        "```",
        "",
        "## Complexity & Energy",
        "",
        "Inline energy relation: $E = mc^2$ and growth bound $O(n \\log n)$.",
        "",
        "$$",
        "\\int_0^\\infty e^{-x^2}\\,dx = \\frac{\\sqrt{\\pi}}{2}",
        "$$"
      ].join("\n")
    }
  ],
  "zh-CN": [
    {
      id: "readme",
      label: "README.md",
      markdown: [
        "# Markdown 功能全景示例",
        "",
        "在左侧直接编辑或拖入 `.md` 文件，即可在浏览器中实时预览 **GitHub 风格 Markdown**、表格、代码块与 Mermaid 流程图。",
        "",
        "## 快速概览",
        "",
        "- **粗体**、*斜体*、***粗斜体***、~~删除线~~ 与 `行内代码`",
        "- [表格与数据](#表格与数据) 与 [CommonMark 规范](https://commonmark.org)",
        "- 自动链接识别：https://github.com",
        "- [x] 本地 Markdown 直接在浏览器中预览，无需上传",
        "",
        "> 好的 Markdown 源码本身就该清晰易读，渲染之后更应当赏心悦目。",
        "",
        "---",
        "",
        "## 表格与数据",
        "",
        "| 语法 | 示例 | 状态 |",
        "| --- | --- | --- |",
        "| 行内公式 | `$E = mc^2$` | 就绪 |",
        "| GitHub 表格 | `\\| cell \\|` | 就绪 |",
        "| Mermaid 图表 | ` ```mermaid``` ` | 就绪 |",
        "",
        "## 代码块",
        "",
        "```ts",
        'type WorkspaceMode = "preview" | "split" | "editor";',
        "",
        "export function greet(name: string) {",
        "  return `你好，${name}`;",
        "}",
        "```",
        "",
        "## Mermaid 流程图",
        "",
        "```mermaid",
        "flowchart LR",
        "  A[粘贴 Markdown] --> B[实时预览]",
        "  B --> C[导出或分享]",
        "```"
      ].join("\n")
    },
    {
      id: "gfm",
      label: "GFM 与代码",
      markdown: [
        "# 发布检查清单与接口说明",
        "",
        "- [x] 推送到 GitHub 前检查标题、链接与表格排版",
        "- [x] 预览带语法标识的 TypeScript 与 JSON 代码块",
        "- [ ] 导出为干净的 HTML 或打印/PDF",
        "",
        "## 核心接口边界",
        "",
        "| 路由 | 用途 | 限制 |",
        "| --- | --- | --- |",
        "| `/api/import` | 导入 GitHub / Gist / 原始 URL | 公开链接 |",
        "| `/api/convert` | 将 DOCX、PPTX、XLSX、PDF 转为 MD | 最大 20 MB |",
        "| `/share/[id]` | 生成 `noindex` 短链阅读页 | 50 万字符上限 |",
        "",
        "```json",
        "{",
        '  "viewer": "markdownviewer.run",',
        '  "themes": 13,',
        '  "localFirst": true',
        "}",
        "```"
      ].join("\n")
    },
    {
      id: "mermaid",
      label: "图表与公式",
      markdown: [
        "# 架构流程与公式笔记",
        "",
        "在同一篇文档中同步查看 Mermaid 架构流向、段落说明与数学公式。",
        "",
        "```mermaid",
        "flowchart LR",
        "  Source[本地 .md 或 URL] --> Parser[浏览器解析]",
        "  Parser --> Preview[分栏实时预览]",
        "  Preview --> Output[HTML / PDF / 分享]",
        "```",
        "",
        "## 复杂度与积分公式",
        "",
        "行内公式示例：$E = mc^2$ 与时间复杂度 $O(n \\log n)$。",
        "",
        "$$",
        "\\int_0^\\infty e^{-x^2}\\,dx = \\frac{\\sqrt{\\pi}}{2}",
        "$$"
      ].join("\n")
    }
  ]
};

export type HomeWorkbenchProps = {
  heroMessages: HeroImportActionsHeroMessages;
  importUrlPlaceholder: string;
  locale: Locale;
  statusMessages: Pick<WorkspaceMessages["status"], "pasted" | "emptyClipboard" | "pastePermission">;
  toolbarMessages: Pick<WorkspaceMessages["toolbar"], "paste" | "file" | "open">;
};

function countWordsAndLines(text: string) {
  const len = text.length;
  if (len === 0) {
    return { words: 0, lines: 0, characters: 0, containsCjk: false };
  }

  let lines = 1;
  let words = 0;
  let characters = 0;
  let containsCjk = false;
  let inWord = false;

  for (let i = 0; i < len; i += 1) {
    const code = text.charCodeAt(i);
    if (code >= 0x3400 && code <= 0x9fff) containsCjk = true;
    if (code === 13) {
      lines += 1;
      if (i + 1 < len && text.charCodeAt(i + 1) === 10) {
        i += 1;
      }
      inWord = false;
      continue;
    }
    if (code === 10) {
      lines += 1;
      inWord = false;
      continue;
    }
    if (code < 0xdc00 || code > 0xdfff) characters += 1;
    const isWhitespace =
      code === 32 ||
      code === 9 ||
      code === 11 ||
      code === 12 ||
      code === 160 ||
      (code >= 0x2000 && code <= 0x200b) ||
      code === 0x3000 ||
      code === 0xfeff;
    if (isWhitespace) {
      inWord = false;
    } else if (!inWord) {
      inWord = true;
      words += 1;
    }
  }

  return { words, lines, characters, containsCjk };
}

export function HomeWorkbench({
  heroMessages,
  importUrlPlaceholder,
  locale,
  statusMessages,
  toolbarMessages
}: HomeWorkbenchProps) {
  const isChinese = locale === "zh-CN";
  const presets = presetsByLocale[locale];
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const setDraftActive = useContext(SetDraftActive);
  const conversionRef = useRef<HTMLDialogElement>(null);
  const urlRef = useRef<HTMLInputElement>(null);
  const importSequence = useRef(0);
  const [activePreset, setActivePreset] = useState<PresetId | "custom">("readme");
  const [markdown, setMarkdown] = useState<string>(presets[0].markdown);
  const [mode, setMode] = useState<WorkbenchMode>("split");
  const [isDragging, setIsDragging] = useState(false);
  const [status, setStatus] = useState<string>();
  const [sourceLabel, setSourceLabel] = useState<string>(presets[0].label);
  const [fileName, setFileName] = useState<string>();
  const [previousDraft, setPreviousDraft] = useState<{ text: string; label: string; fileName?: string }>();
  const [conversion, setConversion] = useState<File>();
  const [urlVisible, setUrlVisible] = useState(false);
  const isDraft = activePreset === "custom";
  const draftLabel = isChinese ? "我的草稿" : "My draft";

  const workspacePath = localizePath("/workspace", locale);
  const dismissLabel = isChinese ? "关闭提示" : "Dismiss status message";
  const previewMarkdown = useDeferredValue(markdown);
  const stats = useMemo(() => countWordsAndLines(previewMarkdown), [previewMarkdown]);
  const countLabel = isChinese
    ? `${stats.characters} 字符 · ${stats.lines} 行`
    : `${stats.containsCjk ? `${stats.characters} chars` : `${stats.words} words`} · ${stats.lines} lines`;

  useLayoutEffect(() => {
    setDraftActive(isDraft);
  }, [isDraft, setDraftActive]);

  useLayoutEffect(() => {
    const query = window.matchMedia?.("(max-width: 720px)");
    function adapt() {
      if (query?.matches) setMode((current) => current === "split" ? "preview" : current);
    }
    adapt();
    query?.addEventListener?.("change", adapt);
    return () => query?.removeEventListener?.("change", adapt);
  }, []);

  useEffect(() => {
    if (conversion) conversionRef.current?.showModal();
  }, [conversion]);

  useEffect(() => {
    if (urlVisible) urlRef.current?.focus();
  }, [urlVisible]);

  // The browser owns typing and IME composition. Only imports, presets and
  // returning from preview mode need a programmatic textarea write.
  useLayoutEffect(() => {
    const textarea = textareaRef.current;
    if (textarea && textarea.value !== markdown) {
      textarea.value = markdown;
    }
  }, [markdown, mode]);

  useEffect(() => {
    trackProductEvent("landing_view", {
      locale,
      page: "home",
      surface: "home"
    });
  }, [locale]);

  function trackSourceSelected(sourceKind: string) {
    trackProductEvent("source_selected", {
      locale,
      source_kind: sourceKind,
      surface: "home"
    });
  }

  function rememberDraft() {
    if (isDraft && markdown) setPreviousDraft({ text: markdown, label: sourceLabel, fileName });
  }

  function applyLoadedMarkdown(nextMarkdown: string, nextLabel: string, nextStatus?: string, nextFile?: string) {
    rememberDraft();
    setFileName(nextFile);
    setMarkdown(nextMarkdown);
    setActivePreset("custom");
    setSourceLabel(nextLabel);
    setStatus(nextStatus);
  }

  function chooseFile(file: File) {
    if (isConvertibleDocumentFile(file)) {
      if (file.size > maxConvertedDocumentBytes) {
        setStatus(isChinese ? "转换文件最大为 20 MB。" : "Choose a file up to 20 MB for conversion.");
        return;
      }
      setConversion(file);
    } else if (/\.(md|markdown|mdown|mkd|mdx|txt)$/i.test(file.name) || /^text\/(plain|x-markdown|markdown)$/.test(file.type)) {
      void openFile(file);
    } else {
      setStatus(isChinese ? "请选择 Markdown、纯文本或支持转换的文档。" : "Choose a Markdown, plain text or supported document file.");
    }
  }

  async function openFile(file: File) {
    const sequence = ++importSequence.current;
    const convert = isConvertibleDocumentFile(file);
    setStatus(convert ? (isChinese ? "正在转换文档…" : "Converting document…") : undefined);

    try {
      const nextMarkdown = convert ? (await convertDocumentToMarkdown(file)).markdown : await file.text();
      if (sequence !== importSequence.current) return;
      const statusMessage =
        typeof heroMessages.loadedFile === "function"
          ? heroMessages.loadedFile(file.name)
          : heroMessages.loadedFile.replace("{fileName}", file.name);

      applyLoadedMarkdown(nextMarkdown, file.name, statusMessage, convert ? undefined : file.name);
      trackProductEvent("import_success", {
        content_size_bucket: getContentSizeBucket(nextMarkdown.length),
        file_size_bucket: getFileSizeBucket(file.size),
        file_type: getFileType(file.name),
        locale,
        source_kind: convert ? "converted-file" : "file-import",
        surface: "home"
      });
    } catch {
      if (sequence === importSequence.current) {
        setStatus(convert
          ? (isChinese ? "转换失败，请检查文件内容和格式后重试。" : "Conversion failed. Check the file and try again.")
          : heroMessages.readFileError);
      }
    }
  }

  function offerManualPaste(reason: string) {
    const hint = isChinese ? "请在编辑器中手动粘贴。" : "Paste directly into the editor.";
    const message = reason + " " + hint;
    if (isDraft) setStatus(message);
    else applyLoadedMarkdown("", draftLabel, message);
    setMode("editor");
    requestAnimationFrame(() => textareaRef.current?.focus());
  }

  async function handlePaste() {
    const sequence = ++importSequence.current;
    trackSourceSelected("paste");
    setStatus(undefined);

    try {
      if (!navigator.clipboard?.readText) {
        offerManualPaste(statusMessages.pastePermission);
        return;
      }

      const nextMarkdown = await navigator.clipboard.readText();
      if (sequence !== importSequence.current) return;

      if (nextMarkdown.trim().length > 0) {
        applyLoadedMarkdown(
          nextMarkdown,
          isChinese ? "剪贴板" : "Clipboard",
          statusMessages.pasted
        );
        trackProductEvent("import_success", {
          content_size_bucket: getContentSizeBucket(nextMarkdown.length),
          locale,
          source_kind: "paste",
          surface: "home"
        });
        return;
      }

      offerManualPaste(statusMessages.emptyClipboard);
    } catch {
      if (sequence === importSequence.current) offerManualPaste(statusMessages.pastePermission);
    }
  }

  function openInFullWorkspace() {
    try {
      window.localStorage.setItem(
        pendingWorkspaceImportKey,
        JSON.stringify({
          markdown,
          sourceInput: fileName ? `file:${fileName}` : "",
          statusMessage: isChinese ? `已从首页载入 ${sourceLabel}。` : `Loaded ${sourceLabel} from homepage.`
        })
      );
    } catch {
      setStatus(isChinese ? "浏览器无法暂存这份草稿。请先复制正文，或释放浏览器存储空间再试。" : "Could not save this draft locally. Copy your text or free up browser storage before continuing.");
      return;
    }

    window.location.assign(`${workspacePath}?import=file&entry=home`);
  }

  function selectPreset(preset: WorkbenchPreset) {
    ++importSequence.current;
    rememberDraft();
    setFileName(undefined);
    setActivePreset(preset.id);
    setMarkdown(preset.markdown);
    setSourceLabel(preset.label);
    setStatus(undefined);
  }

  function restoreDraft() {
    if (!previousDraft) return;
    ++importSequence.current;
    setPreviousDraft(undefined);
    applyLoadedMarkdown(previousDraft.text, previousDraft.label, undefined, previousDraft.fileName);
  }

  const modeLabels: Array<{ id: WorkbenchMode; label: string; icon: typeof Columns2 }> = [
    { id: "split", label: isChinese ? "分栏" : "Split", icon: Columns2 },
    { id: "editor", label: isChinese ? "编辑" : "Editor", icon: Pencil },
    { id: "preview", label: isChinese ? "预览" : "Preview", icon: Eye }
  ];

  return (
    <section
      aria-label={isChinese ? "在线 Markdown 实时编辑与预览工作台" : "Interactive Markdown viewer and editor"}
      className={`home-workbench${isDragging ? " home-workbench--dragging" : ""}`}
      data-mode={mode}
      onDragOver={(event) => {
        event.preventDefault();
        if (!isDragging) {
          setIsDragging(true);
        }
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setIsDragging(false);
        }
      }}
      onDrop={(event) => {
        event.preventDefault();
        setIsDragging(false);
        const file = event.dataTransfer.files?.[0];

        if (file) {
          trackSourceSelected("file-drop");
          chooseFile(file);
        }
      }}
    >
      <div className="workbench-toolbar">
        <ResumeWorkspace locale={locale} />
        <div className="workbench-toolbar__row workbench-toolbar__row--top">
          <div className="workbench-presets" role="group" aria-label={isChinese ? "示例预设" : "Starter samples"}>
            <span className="workbench-presets-label">{isChinese ? "示例" : "Samples"}</span>
            {presets.map((preset) => (
              <button
                aria-pressed={activePreset === preset.id}
                className="workbench-tab"
                key={preset.id}
                onClick={() => selectPreset(preset)}
                type="button"
              >
                {preset.label}
              </button>
            ))}
          </div>
          <select
            className="workbench-mobile-presets"
            aria-label={isChinese ? "选择示例" : "Choose a sample"}
            value=""
            onChange={(event) => {
              const preset = presets.find((item) => item.id === event.currentTarget.value);
              if (preset) selectPreset(preset);
            }}
          >
            <option value="" disabled>{isChinese ? "示例" : "Samples"}</option>
            {presets.map((preset) => <option key={preset.id} value={preset.id}>{preset.label}</option>)}
          </select>

          <div className="workbench-toolbar__group">
            <div
              className="workbench-mode-switch"
              role="group"
              aria-label={isChinese ? "工作台视图模式" : "Workbench view mode"}
            >
              {modeLabels.map(({ id, label, icon: Icon }) => (
                <button
                  aria-pressed={mode === id}
                  className="workbench-mode-btn"
                  key={id}
                  data-mode={id}
                  onClick={() => {
                    setMode(id);
                    if (id === "editor") requestAnimationFrame(() => textareaRef.current?.focus());
                  }}
                  type="button"
                >
                  <Icon aria-hidden="true" size={14} strokeWidth={2} />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            <form
              id={homeDraftFormId}
              onSubmit={(event) => {
                event.preventDefault();
                openInFullWorkspace();
              }}
            >
              <button className="button-primary workbench-primary-cta" type="submit">
                <span>{isDraft
                  ? continueDraftLabel(locale)
                  : (isChinese ? "在工作区打开" : "Open in Workspace")}</span>
                <ArrowRight aria-hidden="true" size={15} strokeWidth={2.2} />
              </button>
            </form>
          </div>
        </div>

        <div className="workbench-toolbar__row workbench-toolbar__row--import">
          <div className="workbench-actions">
            <button
              className="button-secondary workbench-btn"
              onClick={() => void handlePaste()}
              type="button"
            >
              <Clipboard aria-hidden="true" size={15} strokeWidth={2} />
              <span>{toolbarMessages.paste}</span>
            </button>
            <button
              className="button-secondary workbench-btn"
              onClick={() => {
                trackSourceSelected("file-import");
                fileInputRef.current?.click();
              }}
              type="button"
            >
              <FileUp aria-hidden="true" size={15} strokeWidth={2} />
              <span>{toolbarMessages.file}</span>
            </button>
            <button
              aria-expanded={urlVisible}
              aria-controls="workbench-open-url"
              className="button-secondary workbench-btn workbench-url-toggle"
              onClick={() => setUrlVisible(!urlVisible)}
              type="button"
            >
              <LinkIcon aria-hidden="true" size={15} />
              {isChinese ? "链接" : "URL"}
            </button>
            <NextLink
              className="button-secondary workbench-btn workbench-sample-link"
              href={`${workspacePath}?sample=starter&entry=home`}
              rel="nofollow"
              onClick={() => {
                trackSourceSelected("sample");
                trackProductEvent("import_success", {
                  locale,
                  source_kind: "sample",
                  surface: "home"
                });
              }}
            >
              {heroMessages.openSample}
            </NextLink>
          </div>

          <form
            action={workspacePath}
            className="workbench-url-form"
            id="workbench-open-url"
            data-open={urlVisible}
            onSubmit={() => trackSourceSelected("remote-url")}
          >
            <input name="entry" type="hidden" value="home" />
            <div className="hero-url-field">
              <LinkIcon aria-hidden="true" size={15} strokeWidth={2} />
              <input
                aria-label={heroMessages.sourceUrlLabel}
                className="input hero-url-input"
                aria-describedby="home-data-note"
                ref={urlRef}
                name="source"
                placeholder={importUrlPlaceholder}
                pattern="https?://.+"
                required
                type="url"
              />
            </div>
            <button className="button-secondary workbench-btn" type="submit">
              <span>{toolbarMessages.open}</span>
            </button>
          </form>
        </div>
        <div className="workbench-data-note" id="home-data-note">
          {isChinese
            ? "Markdown 在本机预览。服务器负责读取公开链接、转换文档和创建公开分享。"
            : "Markdown previews are local. Public URLs, file conversions and public shares use the server."}
        </div>
        {previousDraft && (
          <button className="workbench-restore" onClick={restoreDraft} type="button">
            {isChinese ? "恢复上一份草稿" : "Restore previous draft"}
          </button>
        )}
      </div>

      <input
        accept={workspaceFileInputAccept}
        aria-label={heroMessages.uploadLabel}
        className="sr-only"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];

          if (file) {
            chooseFile(file);
          }

          event.currentTarget.value = "";
        }}
        ref={fileInputRef}
        type="file"
      />
      {conversion && (
        <dialog
          aria-labelledby="home-conversion-title"
          aria-describedby="home-conversion-body"
          className="workbench-conversion"
          onCancel={() => setConversion(undefined)}
          ref={conversionRef}
        >
          <h2 id="home-conversion-title">{isChinese ? "上传文件进行转换？" : "Upload file for conversion?"}</h2>
          <p id="home-conversion-body">
            {isChinese
              ? `服务器将接收「${conversion.name}」并转换为 Markdown。请确认文件适合上传。`
              : `The server will receive “${conversion.name}” and convert it to Markdown. Only upload files you are comfortable sending.`}
          </p>
          <div className="workbench-actions">
            <button className="button-secondary" onClick={() => setConversion(undefined)} type="button">
              {isChinese ? "取消" : "Cancel"}
            </button>
            <button className="button-primary" onClick={() => {
              void openFile(conversion);
              setConversion(undefined);
            }} type="button">
              {isChinese ? "上传并转换" : "Upload and convert"}
            </button>
          </div>
        </dialog>
      )}

      {status ? (
        <div aria-live="polite" className="hero-status-alert workbench-status-alert" role="status">
          <span className="hero-status-alert__text">{status}</span>
          <button
            aria-label={dismissLabel}
            className="hero-status-alert__dismiss"
            onClick={() => setStatus(undefined)}
            type="button"
          >
            <X aria-hidden="true" size={16} strokeWidth={2} />
          </button>
        </div>
      ) : null}

      <div className="workbench-split" data-mode={mode}>
        {mode !== "preview" ? (
          <div className="workbench-pane workbench-pane--editor">
            <div className="workbench-pane__head">
              <span className="workbench-pane__label">{isChinese ? "Markdown 源码" : "Markdown Source"}</span>
              <span className="workbench-pane__meta">
                {sourceLabel} ·{" "}
                {countLabel}
              </span>
            </div>
            <textarea
              aria-label={isChinese ? "Markdown 源码编辑器" : "Markdown source editor"}
              className="workbench-textarea"
              onChange={(event) => {
                ++importSequence.current;
                setStatus(undefined);
                setMarkdown(event.currentTarget.value);
                if (activePreset !== "custom") setActivePreset("custom");
                if (!fileName && sourceLabel !== draftLabel) setSourceLabel(draftLabel);
              }}
              placeholder={
                isChinese
                  ? "# 在此输入或粘贴 Markdown，也可以直接拖入 .md 文件..."
                  : "# Type or paste Markdown here, or drop a .md file..."
              }
              defaultValue={presets[0].markdown}
              ref={textareaRef}
              spellCheck={false}
            />
          </div>
        ) : null}

        {mode !== "editor" ? (
          <div className="workbench-pane workbench-pane--preview" aria-label={isChinese ? "实时预览" : "Live preview"}>
            <div className="workbench-pane__head">
              <span className="workbench-pane__label">{isChinese ? "实时渲染预览" : "Live Preview"}</span>
              <span className="workbench-pane__meta">
                {mode === "preview" ? `${sourceLabel} · ${countLabel}` : (isChinese ? "GFM · 代码 · Mermaid · 公式" : "GFM · Code · Mermaid · Math")}
              </span>
            </div>
            <div className="preview-window-scroll workbench-preview-scroll">
              <LightMarkdownPreview
                markdown={previewMarkdown}
                mermaidHint={isChinese ? "工作区支持完整 SVG 图表" : "Full SVG in Workspace"}
              />
            </div>
          </div>
        ) : null}
      </div>

      <div className="workbench-footer-bar">
        <span className="workbench-footer-bar__hint">
          <UploadCloud aria-hidden="true" size={14} strokeWidth={2} />
          <span>
            {isChinese
              ? "拖入 .md 或 .txt 可直接预览。DOCX、PDF 等格式会在确认后上传转换。"
              : "Drop .md or .txt for a local preview. DOCX, PDF and other formats need your approval to upload."}
          </span>
        </span>
        <span className="workbench-footer-bar__upgrade">
          {isChinese
            ? "在工作区使用 13 套阅读主题、文件夹和导出功能。"
            : "Open the workspace for 13 reader themes, local folders and export."}
        </span>
      </div>
    </section>
  );
}
