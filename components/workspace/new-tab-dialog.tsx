"use client";

import { useEffect, useRef } from "react";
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
  onPaste,
  pasteShortcutTitle
}: NewTabDialogProps) {
  const firstChoiceRef = useRef<HTMLButtonElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    firstChoiceRef.current?.focus({ preventScroll: true });

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        onCloseRef.current();
      }
    }

    window.addEventListener("keydown", handleKeyDown, true);

    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
      if (previousFocus?.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, []);

  return (
    <>
      <button
        aria-label={locale === "zh-CN" ? "关闭新建 tab" : "Close new tab dialog"}
        className="workspace-popup-backdrop workspace-new-tab-dialog-backdrop"
        onClick={onClose}
        title={closeShortcutTitle}
        type="button"
      />
      <div
        aria-label={messages.tabs.importDialogTitle}
        aria-modal="true"
        className="workspace-new-tab-dialog"
        role="dialog"
      >
        <div className="workspace-new-tab-dialog-header">
          <h2>{messages.tabs.importDialogTitle}</h2>
          <button
            aria-label={messages.preview.close}
            className="workspace-new-tab-dialog-close"
            onClick={onClose}
            title={closeShortcutTitle}
            type="button"
          >
            <X aria-hidden="true" size={18} strokeWidth={2} />
          </button>
        </div>
        <div className="workspace-new-tab-choices">
          <button
            className="workspace-new-tab-choice"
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
            onClick={onBlank}
            title={newTabShortcutTitle}
            type="button"
          >
            <FileText aria-hidden="true" size={18} strokeWidth={2} />
            <span>{messages.toolbar.blank}</span>
          </button>
          <button
            className="workspace-new-tab-choice"
            onClick={onFile}
            title={fileShortcutTitle}
            type="button"
          >
            <FileUp aria-hidden="true" size={18} strokeWidth={2} />
            <span>{messages.toolbar.file}</span>
          </button>
          <button
            className="workspace-new-tab-choice"
            onClick={onFolder}
            title={folderShortcutTitle}
            type="button"
          >
            <FolderOpen aria-hidden="true" size={18} strokeWidth={2} />
            <span>{messages.toolbar.openFolder}</span>
          </button>
        </div>
      </div>
    </>
  );
}
