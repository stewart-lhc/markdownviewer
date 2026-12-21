"use client";

import { useEffect, useRef, useState } from "react";
import { Clipboard, FileText, FileUp, FolderOpen, X } from "lucide-react";
import type { Locale } from "@/lib/i18n/locales";
import type { WorkspaceMessages } from "@/lib/i18n/messages";

export type NewTabDialogProps = {
  closeShortcutTitle: string;
  fileShortcutTitle: string;
  folderShortcutTitle: string;
  locale: Locale;
  messages: WorkspaceMessages;
  newTabShortcutTitle: string;
  onBlank: () => void;
  onClose: () => void;
  onFile: () => void;
  onFolder: () => void;
  onPaste: () => void;
  onUrl: (url: string) => Promise<boolean>;
  error: string;
  showFolder: boolean;
  pasteShortcutTitle: string;
};

export function NewTabDialog({
  closeShortcutTitle,
  fileShortcutTitle,
  folderShortcutTitle,
  locale,
  messages,
  newTabShortcutTitle,
  onBlank,
  onClose,
  onFile,
  onFolder,
  onPaste, onUrl, error, showFolder,
  pasteShortcutTitle
}: NewTabDialogProps) {
  const zh = locale === "zh-CN";
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const cancelled = useRef(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const firstChoiceRef = useRef<HTMLButtonElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    firstChoiceRef.current?.focus({ preventScroll: true });

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Tab") {
        const choices = dialogRef.current?.querySelectorAll<HTMLElement>("button:not(:disabled), input:not(:disabled)");
        if (!choices?.length) return;
        const first = choices[0];
        const last = choices[choices.length - 1];
        if (!dialogRef.current?.contains(document.activeElement) ||
            (event.shiftKey && document.activeElement === first) || (!event.shiftKey && document.activeElement === last)) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
        }
      }
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        cancelled.current = true;
        onCloseRef.current();
      }
    }

    window.addEventListener("keydown", handleKeyDown, true);

    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
      if (cancelled.current && previousFocus?.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, []);

  return (
    <>
      <button
        aria-label={locale === "zh-CN" ? "关闭新建标签" : "Close new tab dialog"}
        className="workspace-popup-backdrop workspace-new-tab-dialog-backdrop"
        onClick={() => { cancelled.current = true; onClose(); }}
        title={closeShortcutTitle}
        type="button"
      />
      <div
        aria-label={messages.tabs.importDialogTitle}
        aria-modal="true"
        ref={dialogRef}
        className="workspace-new-tab-dialog"
        role="dialog"
      >
        <div className="workspace-new-tab-dialog-header">
          <h2>{messages.tabs.importDialogTitle}</h2>
          <button
            aria-label={messages.preview.close}
            className="workspace-new-tab-dialog-close"
            onClick={() => { cancelled.current = true; onClose(); }}
            title={closeShortcutTitle}
            type="button"
          >
            <X aria-hidden="true" size={18} strokeWidth={2} />
          </button>
        </div>
        <p>{zh ? "在新标签打开，保留当前文档。粘贴到光标处请在编辑器中使用系统粘贴。" : "Opens in a new tab. To paste at the cursor, use Paste inside the editor."}</p>
        <div className="workspace-new-tab-choices">
          <button
            className="workspace-new-tab-choice"
            disabled={loading}
            onClick={onPaste}
            ref={firstChoiceRef}
            title={pasteShortcutTitle}
            type="button"
          >
            <Clipboard aria-hidden="true" size={18} strokeWidth={2} />
            <span>{messages.toolbar.paste}</span>
          </button>
          <button
            className="workspace-new-tab-choice"
            disabled={loading}
            onClick={onBlank}
            title={newTabShortcutTitle}
            type="button"
          >
            <FileText aria-hidden="true" size={18} strokeWidth={2} />
            <span>{messages.toolbar.blank}</span>
          </button>
          <button
            className="workspace-new-tab-choice"
            disabled={loading}
            onClick={onFile}
            title={fileShortcutTitle}
            type="button"
          >
            <FileUp aria-hidden="true" size={18} strokeWidth={2} />
            <span>{messages.toolbar.file}</span>
          </button>
          {showFolder && <button
            className="workspace-new-tab-choice"
            disabled={loading}
            onClick={onFolder}
            title={folderShortcutTitle}
            type="button"
          >
            <FolderOpen aria-hidden="true" size={18} strokeWidth={2} />
            <span>{messages.toolbar.openFolder}</span>
          </button>}
        </div>
        <form className="document-url" onSubmit={async event => {
          event.preventDefault();
          if (loading) return;
          setLoading(true);
          setFailed(false);
          if (await onUrl(url)) onClose();
          else setFailed(true);
          setLoading(false);
        }}>
          <label htmlFor="document-url">{zh ? "公开链接 · 由服务器读取" : "Public URL · fetched by the server"}</label>
          <div>
            <input id="document-url" aria-label={messages.toolbar.sourceUrlLabel} value={url} inputMode="url"
              placeholder="https://…" disabled={loading} onChange={event => { setUrl(event.target.value); setFailed(false); }} />
            <button type="submit" disabled={loading}>{loading ? "…" : messages.toolbar.open}</button>
          </div>
          {failed && <p role="alert">{error}</p>}
        </form>
      </div>
    </>
  );
}
