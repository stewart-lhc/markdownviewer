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
import { useEffect, useMemo, useRef, useState } from "react";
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
        "- [x] Local-first browser rendering — files never leave your device",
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
        "- [x] 本地优先渲染 —— 文档内容默认不离开你的设备",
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
  const normalized = text.replace(/\r\n?/g, "\n");
  const lines = normalized.length === 0 ? 0 : normalized.split("\n").length;
  const words = normalized.trim() ? normalized.trim().split(/\s+/).length : 0;
  return { words, lines };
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
  const [activePreset, setActivePreset] = useState<PresetId | "custom">("readme");
  const [markdown, setMarkdown] = useState<string>(presets[0].markdown);
  const [mode, setMode] = useState<WorkbenchMode>("split");
  const [isDragging, setIsDragging] = useState(false);
  const [status, setStatus] = useState<string>();
  const [sourceLabel, setSourceLabel] = useState<string>(presets[0].label);

  const workspacePath = localizePath("/workspace", locale);
  const dismissLabel = isChinese ? "关闭提示" : "Dismiss status message";
  const stats = useMemo(() => countWordsAndLines(markdown), [markdown]);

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

  function applyLoadedMarkdown(nextMarkdown: string, nextLabel: string, nextStatus: string) {
    setMarkdown(nextMarkdown);
    setActivePreset("custom");
    setSourceLabel(nextLabel);
    setStatus(nextStatus);
  }

  async function openFile(file: File) {
    setStatus(undefined);

    try {
      const nextMarkdown = await file.text();
      const statusMessage =
        typeof heroMessages.loadedFile === "function"
          ? heroMessages.loadedFile(file.name)
          : heroMessages.loadedFile.replace("{fileName}", file.name);

      applyLoadedMarkdown(nextMarkdown, file.name, statusMessage);
      trackProductEvent("import_success", {
        content_size_bucket: getContentSizeBucket(nextMarkdown.length),
        file_size_bucket: getFileSizeBucket(file.size),
        file_type: getFileType(file.name),
        locale,
        source_kind: "file-import",
        surface: "home"
      });
    } catch {
      setStatus(heroMessages.readFileError);
    }
  }

  async function handlePaste() {
    trackSourceSelected("paste");
    setStatus(undefined);

    try {
      if (!navigator.clipboard?.readText) {
        setStatus(statusMessages.pastePermission);
        return;
      }

      const nextMarkdown = await navigator.clipboard.readText();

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

      setStatus(statusMessages.emptyClipboard);
    } catch {
      setStatus(statusMessages.pastePermission);
    }
  }

  function openInFullWorkspace() {
    try {
      window.localStorage.setItem(
        pendingWorkspaceImportKey,
        JSON.stringify({
          markdown,
          sourceInput: sourceLabel.endsWith(".md") ? `file:${sourceLabel}` : "",
          statusMessage: isChinese ? `已从首页载入 ${sourceLabel}。` : `Loaded ${sourceLabel} from homepage.`
        })
      );
    } catch {
      // Ignore storage quota issues and still open workspace
    }

    window.location.assign(`${workspacePath}?import=file&entry=home`);
  }

  function selectPreset(preset: WorkbenchPreset) {
    setActivePreset(preset.id);
    setMarkdown(preset.markdown);
    setSourceLabel(preset.label);
    setStatus(undefined);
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
          void openFile(file);
        }
      }}
    >
      <div className="workbench-toolbar">
        <div className="workbench-toolbar__row workbench-toolbar__row--top">
          <div className="workbench-presets" role="group" aria-label={isChinese ? "示例预设" : "Starter samples"}>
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
                  onClick={() => setMode(id)}
                  type="button"
                >
                  <Icon aria-hidden="true" size={14} strokeWidth={2} />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            <button
              className="button-primary workbench-primary-cta"
              onClick={openInFullWorkspace}
              type="button"
            >
              <span>{isChinese ? "在工作区打开" : "Open in Workspace"}</span>
              <ArrowRight aria-hidden="true" size={15} strokeWidth={2.2} />
            </button>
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
            <NextLink
              className="button-secondary workbench-btn"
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
            onSubmit={() => trackSourceSelected("remote-url")}
          >
            <input name="entry" type="hidden" value="home" />
            <div className="hero-url-field">
              <LinkIcon aria-hidden="true" size={15} strokeWidth={2} />
              <input
                aria-label={heroMessages.sourceUrlLabel}
                className="input hero-url-input"
                name="source"
                placeholder={importUrlPlaceholder}
                type="url"
              />
            </div>
            <button className="button-secondary workbench-btn" type="submit">
              <span>{toolbarMessages.open}</span>
            </button>
          </form>
        </div>
      </div>

      <input
        accept=".md,.markdown,.mdx,.txt,text/markdown,text/plain"
        aria-label={heroMessages.uploadLabel}
        className="sr-only"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];

          if (file) {
            void openFile(file);
          }

          event.currentTarget.value = "";
        }}
        ref={fileInputRef}
        type="file"
      />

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
                {isChinese ? `${stats.words} 词 · ${stats.lines} 行` : `${stats.words} words · ${stats.lines} lines`}
              </span>
            </div>
            <textarea
              aria-label={isChinese ? "Markdown 源码编辑器" : "Markdown source editor"}
              className="workbench-textarea"
              onChange={(event) => {
                setMarkdown(event.currentTarget.value);
                if (activePreset !== "custom") {
                  setActivePreset("custom");
                  setSourceLabel(isChinese ? "实时草稿" : "Live draft");
                }
              }}
              placeholder={
                isChinese
                  ? "# 在此输入或粘贴 Markdown，也可以直接拖入 .md 文件..."
                  : "# Type or paste Markdown here, or drop a .md file..."
              }
              spellCheck={false}
              value={markdown}
            />
          </div>
        ) : null}

        {mode !== "editor" ? (
          <div className="workbench-pane workbench-pane--preview" aria-label={isChinese ? "实时预览" : "Live preview"}>
            <div className="workbench-pane__head">
              <span className="workbench-pane__label">{isChinese ? "实时渲染预览" : "Live Preview"}</span>
              <span className="workbench-pane__meta">
                {isChinese ? "GFM · 代码 · Mermaid · 公式" : "GFM · Code · Mermaid · Math"}
              </span>
            </div>
            <div className="preview-window-scroll workbench-preview-scroll">
              <LightMarkdownPreview
                markdown={markdown}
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
              ? "提示：支持直接拖入 .md / .markdown / .txt 文件；本地内容仅保留在浏览器中。"
              : "Tip: Drag & drop .md / .markdown / .txt files here — local Markdown stays in your browser."}
          </span>
        </span>
        <span className="workbench-footer-bar__upgrade">
          {isChinese
            ? "需要 13 套主题、文件夹同步、DOCX/PDF 转 MD 或分享链接？点击右上角「在工作区打开」。"
            : "Need 13 reader themes, folder sync, DOCX/PDF conversion, or share links? Open in Workspace."}
        </span>
      </div>
    </section>
  );
}
