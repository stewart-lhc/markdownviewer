"use client";

import { useRef, useState } from "react";
import { ChevronDown, Columns2, Download, Eye, Pencil, Save, Share2 } from "lucide-react";
import type { WorkspaceMessages } from "@/lib/i18n/messages";
import type { ShortcutId } from "@/lib/workspace/keyboard-shortcuts";
import { usePopupMenu } from "./use-popup-menu";

type Mode = "preview" | "split" | "editor";
const icons = { editor: Pencil, split: Columns2, preview: Eye };
const shortcuts: Record<Mode, ShortcutId> = {
  editor: "editor-mode", preview: "preview-mode", split: "split-mode"
};

type WorkspaceToolbarProps = {
  zh: boolean;
  compact: boolean;
  mode: Mode;
  messages: WorkspaceMessages["toolbar"];
  titleFor: (label: string, shortcut: ShortcutId) => string;
  onModeChange: (mode: Mode) => void;
  onExportHtml: () => void;
  onExportPdf: () => void;
  onShare: () => void;
  onSaveToDisk: () => void;
  folderFile: boolean;
};

export function WorkspaceToolbar({
  zh, compact, mode, messages, titleFor, onModeChange, onExportHtml, onExportPdf, onShare, onSaveToDisk, folderFile
}: WorkspaceToolbarProps) {
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  usePopupMenu(menu, open, setOpen);
  const save = folderFile ? messages.saveToDisk : zh ? "下载 Markdown" : "Download Markdown";
  const exportText = zh ? "导出" : "Export";
  const modes: Mode[] = compact ? ["editor", "preview"] : ["editor", "split", "preview"];

  function run(action: () => void) {
    setOpen(false);
    menu.current?.querySelector("button")?.focus();
    action();
  }

  return (
    <>
      <div className="document-modes" role="group" aria-label={zh ? "视图" : "View"}>
        {modes.map(entry => {
          const Icon = icons[entry];
          return (
            <button key={entry} type="button" aria-label={messages.modes[entry]}
              title={titleFor(messages.modes[entry], shortcuts[entry])} aria-pressed={mode === entry}
              onClick={() => onModeChange(entry)}>
              <Icon aria-hidden size={16} /><span>{messages.modes[entry]}</span>
            </button>
          );
        })}
      </div>
      <div className="document-actions">
        <button aria-label={save} className="document-save" title={titleFor(save, "save")} onClick={onSaveToDisk} type="button">
          {folderFile ? <Save aria-hidden size={17} /> : <Download aria-hidden size={17} />}
          <span>{folderFile ? (zh ? "保存" : "Save") : ".md"}</span>
        </button>
        <div className="document-export" ref={menu}>
          <button aria-expanded={open} aria-haspopup="menu" onClick={() => setOpen(!open)} type="button">
            {exportText}<ChevronDown aria-hidden size={14} />
          </button>
          {open && <div className="document-popover" role="menu" aria-label={exportText}>
            <button role="menuitem" title={titleFor(messages.exportHtml, "export-html")} type="button" onClick={() => run(onExportHtml)}>{messages.exportHtml}</button>
            <button role="menuitem" title={titleFor(messages.exportPdf, "export-pdf")} type="button" onClick={() => run(onExportPdf)}>{messages.exportPdf}</button>
          </div>}
        </div>
        <button aria-label={messages.shareLink} title={titleFor(messages.shareLink, "share")} type="button" onClick={onShare}>
          <Share2 aria-hidden size={17} />
        </button>
      </div>
    </>
  );
}
