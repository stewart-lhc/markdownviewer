"use client";

import "@/app/workspace.css";
import "@/components/brand/reader.css";
import "./home-workspace.css";
import {
  BookOpen,
  Check,
  ChevronDown,
  CodeXml,
  Clipboard,
  FileText,
  FolderOpen,
  Link as LinkIcon,
  Maximize2,
  Network,
  X
} from "lucide-react";
import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { ResumeWorkspace } from "@/components/landing/continue-panel";
import { continueDraftLabel, homeDraftFormId, SetDraftActive } from "@/components/landing/home-draft";
import type { HeroImportActionsHeroMessages } from "@/components/landing/hero-import-actions-view";
import { usePopupMenu } from "@/components/workspace/use-popup-menu";
import { WorkspaceShellEn } from "@/components/workspace/workspace-shell-en";
import { WorkspaceShellZhCn } from "@/components/workspace/workspace-shell-zh-cn";
import type { WorkspaceEmbeddedDocument } from "@/components/workspace/workspace-shell-view";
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

type PresetId = "journal" | "readme" | "gfm" | "mermaid";

type WorkbenchPreset = {
  id: PresetId;
  label: string;
  markdown: string;
};

const presetsByLocale: Record<Locale, readonly WorkbenchPreset[]> = {
  en: [
    {
      id: "journal",
      label: "Alpine.md",
      markdown: [
        "# Alpine Journal",
        "",
        "![Sunrise in the Alps](/alps.webp)",
        "",
        "At **6:15 am**, the first light reached the Matterhorn.",
        "",
        "## Day one · Zermatt",
        "",
        "- [x] Take the early train to Gornergrat",
        "- [ ] Walk down to Lake Riffelsee"
      ].join("\n")
    },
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
      id: "journal",
      label: "雪山手记.md",
      markdown: [
        "# 雪山手记",
        "",
        "![雪山日出](/alps.webp)",
        "",
        "**清晨 6:15**，第一缕阳光照亮了马特洪峰。",
        "",
        "## 第一天 · 采尔马特",
        "",
        "- [x] 乘早班火车去戈尔内格拉特",
        "- [ ] 沿山路走到里弗尔湖"
      ].join("\n")
    },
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

const sampleIcons = { journal: BookOpen, readme: FileText, gfm: CodeXml, mermaid: Network };

function SampleMenu({
  locale,
  active,
  label,
  onChoose
}: {
  locale: Locale;
  active: PresetId | "custom";
  label: string;
  onChoose: (preset: WorkbenchPreset) => void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const title = locale === "zh-CN" ? "选择示例" : "Choose a sample";
  usePopupMenu(root, open, setOpen);

  return (
    <div className="workbench-presets" ref={root}>
      <button
        ref={trigger}
        className="sample-trigger"
        type="button"
        aria-label={title}
        aria-describedby="active-sample-name"
        aria-haspopup="menu"
        aria-controls={open ? "home-sample-menu" : undefined}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        <FileText aria-hidden size={16} />
        <span id="active-sample-name">{label}</span>
        <ChevronDown aria-hidden size={14} />
      </button>
      {open && (
        <div className="sample-menu" role="menu" aria-label={title} id="home-sample-menu">
          <div aria-hidden="true">{locale === "zh-CN" ? "示例文档" : "Samples"}</div>
          {presetsByLocale[locale].map((preset) => {
            const Icon = sampleIcons[preset.id];
            const selected = preset.id === active;
            return (
              <button
                key={preset.id}
                role="menuitemradio"
                type="button"
                tabIndex={-1}
                aria-checked={selected}
                onClick={() => {
                  setOpen(false);
                  if (!selected) onChoose(preset);
                  trigger.current?.focus({ preventScroll: true });
                }}
              >
                <Icon aria-hidden size={17} />
                {preset.label}
                {selected && <Check aria-hidden size={16} strokeWidth={2.4} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export type HomeWorkbenchProps = {
  heroMessages: HeroImportActionsHeroMessages;
  importUrlPlaceholder: string;
  locale: Locale;
  statusMessages: Pick<WorkspaceMessages["status"], "pasted" | "emptyClipboard" | "pastePermission">;
  toolbarMessages: Pick<WorkspaceMessages["toolbar"], "paste" | "open">;
};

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
  const setDraftActive = useContext(SetDraftActive);
  const conversionRef = useRef<HTMLDialogElement>(null);
  const urlToggleRef = useRef<HTMLButtonElement | null>(null);
  const urlRef = useRef<HTMLInputElement>(null);
  const importSequence = useRef(0);
  const docKeyRef = useRef(0);
  const latestSnapshotRef = useRef<{ markdown: string; title: string; sourceInput: string }>({
    markdown: presets[0].markdown,
    title: presets[0].label,
    sourceInput: ""
  });
  const activePresetMarkdownRef = useRef(presets[0].markdown);
  const [activePreset, setActivePreset] = useState<PresetId | "custom">(presets[0].id);
  const [sourceLabel, setSourceLabel] = useState<string>(presets[0].label);
  const [previousDraft, setPreviousDraft] = useState<{ text: string; label: string; sourceInput: string }>();
  const [externalDocument, setExternalDocument] = useState<WorkspaceEmbeddedDocument>();
  const [conversion, setConversion] = useState<File>();
  const [status, setStatus] = useState<string>();
  const [urlVisible, setUrlVisible] = useState(false);

  const isDraft = activePreset === "custom";
  const draftLabel = isChinese ? "我的草稿" : "My draft";
  const workspacePath = localizePath("/workspace", locale);
  const dismissLabel = isChinese ? "关闭提示" : "Dismiss status message";

  useEffect(() => {
    setDraftActive(isDraft);
  }, [isDraft, setDraftActive]);

  useEffect(() => {
    if (conversion) conversionRef.current?.showModal();
  }, [conversion]);

  useEffect(() => {
    if (urlVisible) urlRef.current?.focus();
  }, [urlVisible]);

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
    const snap = latestSnapshotRef.current;
    if (activePreset === "custom" && snap.markdown) {
      setPreviousDraft({ text: snap.markdown, label: sourceLabel, sourceInput: snap.sourceInput });
    }
  }

  function pushDocument(
    nextMarkdown: string,
    nextLabel: string,
    nextPreset: PresetId | "custom",
    nextSourceInput = "",
    nextStatus?: string
  ) {
    if (nextPreset !== "custom") {
      activePresetMarkdownRef.current = nextMarkdown;
    }
    docKeyRef.current += 1;
    latestSnapshotRef.current = {
      markdown: nextMarkdown,
      title: nextLabel,
      sourceInput: nextSourceInput
    };
    setActivePreset(nextPreset);
    setSourceLabel(nextLabel);
    setExternalDocument({
      key: docKeyRef.current,
      markdown: nextMarkdown,
      sourceInput: nextSourceInput,
      displayName: nextLabel,
      statusMessage: nextStatus
    });
  }

  function chooseFile(file: File) {
    if (isConvertibleDocumentFile(file)) {
      if (file.size > maxConvertedDocumentBytes) {
        setStatus(isChinese ? "转换文件最大为 20 MB。" : "Choose a file up to 20 MB for conversion.");
        return;
      }
      setConversion(file);
    } else if (
      /\.(md|markdown|mdown|mkd|mdx|txt)$/i.test(file.name) ||
      /^text\/(plain|x-markdown|markdown)$/.test(file.type)
    ) {
      void openFile(file);
    } else {
      setStatus(
        isChinese
          ? "请选择 Markdown、纯文本或支持转换的文档。"
          : "Choose a Markdown, plain text or supported document file."
      );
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

      rememberDraft();
      setStatus(undefined);
      pushDocument(nextMarkdown, file.name, "custom", convert ? "" : `file:${file.name}`, statusMessage);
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
        setStatus(
          convert
            ? isChinese
              ? "转换失败，请检查文件内容和格式后重试。"
              : "Conversion failed. Check the file and try again."
            : heroMessages.readFileError
        );
      }
    }
  }

  async function handlePaste() {
    const sequence = ++importSequence.current;
    trackSourceSelected("paste");
    setStatus(undefined);

    try {
      if (!navigator.clipboard?.readText) {
        setStatus(`${statusMessages.pastePermission} ${isChinese ? "请在编辑器中手动粘贴。" : "Paste directly into the editor."}`);
        return;
      }

      const nextMarkdown = await navigator.clipboard.readText();
      if (sequence !== importSequence.current) return;

      if (nextMarkdown.trim().length > 0) {
        rememberDraft();
        pushDocument(nextMarkdown, isChinese ? "剪贴板" : "Clipboard", "custom", "", statusMessages.pasted);
        trackProductEvent("import_success", {
          content_size_bucket: getContentSizeBucket(nextMarkdown.length),
          locale,
          source_kind: "paste",
          surface: "home"
        });
        return;
      }

      setStatus(`${statusMessages.emptyClipboard} ${isChinese ? "请在编辑器中手动粘贴。" : "Paste directly into the editor."}`);
    } catch {
      if (sequence === importSequence.current) {
        setStatus(`${statusMessages.pastePermission} ${isChinese ? "请在编辑器中手动粘贴。" : "Paste directly into the editor."}`);
      }
    }
  }

  function openInFullWorkspace() {
    const snap = latestSnapshotRef.current;
    try {
      window.localStorage.setItem(
        pendingWorkspaceImportKey,
        JSON.stringify({
          markdown: snap.markdown,
          sourceInput: snap.sourceInput,
          statusMessage: isChinese
            ? `已从首页载入 ${snap.title || sourceLabel}。`
            : `Loaded ${snap.title || sourceLabel} from homepage.`
        })
      );
    } catch {
      setStatus(
        isChinese
          ? "浏览器无法暂存这份草稿。请先复制正文，或释放浏览器存储空间再试。"
          : "Could not save this draft locally. Copy your text or free up browser storage before continuing."
      );
      return;
    }

    window.location.assign(`${workspacePath}?import=file&entry=home`);
  }

  function selectPreset(preset: WorkbenchPreset) {
    ++importSequence.current;
    rememberDraft();
    setStatus(undefined);
    pushDocument(preset.markdown, preset.label, preset.id, "");
  }

  function restoreDraft() {
    if (!previousDraft) return;
    ++importSequence.current;
    const restored = previousDraft;
    setPreviousDraft(undefined);
    setStatus(undefined);
    pushDocument(restored.text, restored.label, "custom", restored.sourceInput);
  }

  const handleEmbeddedContentChange = useCallback(
    (snapshot: { markdown: string; title: string; sourceInput: string }) => {
      latestSnapshotRef.current = snapshot;
      if (activePreset !== "custom" && snapshot.markdown !== activePresetMarkdownRef.current) {
        setActivePreset("custom");
        setSourceLabel(draftLabel);
      }
    },
    [activePreset, draftLabel]
  );

  const expandLabel = isDraft
    ? continueDraftLabel(locale)
    : isChinese
      ? "在工作区打开"
      : "Open in Workspace";

  const sampleMenuNode = (
    <SampleMenu
      locale={locale}
      active={activePreset}
      label={sourceLabel}
      onChoose={selectPreset}
    />
  );

  const expandSlotNode = (
    <form
      className="embedded-workspace-expand"
      id={homeDraftFormId}
      onSubmit={(event) => {
        event.preventDefault();
        openInFullWorkspace();
      }}
    >
      <button aria-label={expandLabel} className="workbench-expand" title={expandLabel} type="submit">
        <Maximize2 aria-hidden="true" size={16} />
      </button>
    </form>
  );

  const Shell = isChinese ? WorkspaceShellZhCn : WorkspaceShellEn;

  return (
    <section
      aria-label={isChinese ? "在线 Markdown 实时编辑与预览工作台" : "Interactive Markdown viewer and editor"}
      className="home-workbench"
    >
      <div className="home-import">
        <div className="home-import__actions">
          <button
            className="home-open-file"
            onClick={() => {
              trackSourceSelected("file-import");
              fileInputRef.current?.click();
            }}
            type="button"
          >
            <FolderOpen aria-hidden="true" size={19} />
            {isChinese ? "打开文件" : "Open file"}
          </button>
          <button onClick={() => void handlePaste()} type="button">
            <Clipboard aria-hidden="true" size={17} />
            {toolbarMessages.paste}
          </button>
          <button
            aria-controls="workbench-open-url"
            aria-expanded={urlVisible}
            onClick={() => setUrlVisible(!urlVisible)}
            ref={urlToggleRef}
            type="button"
          >
            <LinkIcon aria-hidden="true" size={17} />
            {isChinese ? "链接" : "From URL"}
          </button>
        </div>

        <form
          action={workspacePath}
          className="workbench-url-form"
          hidden={!urlVisible}
          id="workbench-open-url"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setUrlVisible(false);
              urlToggleRef.current?.focus();
            }
          }}
          onSubmit={() => trackSourceSelected("remote-url")}
        >
          <input name="entry" type="hidden" value="home" />
          <input
            aria-label={heroMessages.sourceUrlLabel}
            aria-describedby="home-data-note"
            ref={urlRef}
            name="source"
            placeholder={importUrlPlaceholder}
            pattern="https?://.+"
            required
            type="url"
          />
          <button type="submit">{toolbarMessages.open}</button>
          <small id="home-data-note">
            {isChinese ? "服务器将读取此公开链接。" : "The server will fetch this public URL."}
          </small>
        </form>
      </div>

      <input
        accept={workspaceFileInputAccept}
        aria-label={heroMessages.uploadLabel}
        hidden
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
            <button
              className="button-primary"
              onClick={() => {
                void openFile(conversion);
                setConversion(undefined);
              }}
              type="button"
            >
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

      <div className="workbench-stage home-workspace-frame">
        <Shell
          embedded
          embeddedExpandSlot={expandSlotNode}
          embeddedHeaderSlot={sampleMenuNode}
          externalDocument={externalDocument}
          initialEditorPresentationMode="rich"
          markdown={presets[0].markdown}
          onEmbeddedContentChange={handleEmbeddedContentChange}
          sourceInput=""
        />
      </div>

      <div className="workbench-footer-bar">
        <span>
          {isChinese
            ? "完整的编辑器、13 套阅读主题、沉浸阅读、目录、导出与分享 — 无需离开首页"
            : "Full editor, 13 themes, immersive reader, outline, export & share — right here"}
        </span>
        {previousDraft && (
          <button className="workbench-restore" onClick={restoreDraft} type="button">
            {isChinese ? "恢复上一份草稿" : "Restore previous draft"}
          </button>
        )}
        <a
          href={`${workspacePath}?sample=starter&entry=home`}
          rel="nofollow"
          onClick={() => {
            trackSourceSelected("sample");
            trackProductEvent("import_success", { locale, source_kind: "sample", surface: "home" });
          }}
        >
          {heroMessages.openSample}
        </a>
      </div>
      <ResumeWorkspace locale={locale} />
    </section>
  );
}
