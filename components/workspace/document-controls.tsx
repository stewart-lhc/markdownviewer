"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { SlidersHorizontal } from "lucide-react";

export function TypographyPanel({ zh, children, reset }: { zh: boolean; children: ReactNode; reset: () => void }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    function close(event: Event) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", close);
    document.addEventListener("focusin", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("focusin", close);
    };
  }, [open]);

  return (
    <div className="document-typography" ref={root} onKeyDown={event => {
      if (event.key !== "Escape" || !open) return;
      event.stopPropagation();
      setOpen(false);
      root.current?.querySelector("button")?.focus();
    }}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
        <SlidersHorizontal aria-hidden size={16} />{zh ? "排版" : "Typography"}
      </button>
      {open && <div className="document-popover">
        {children}
        <button className="document-reset" type="button" onClick={reset}>{zh ? "恢复默认值" : "Reset typography"}</button>
      </div>}
    </div>
  );
}

export function shortTitle(title: string) {
  const chars = Array.from(title);
  if (chars.length <= 26) return title;
  return chars.slice(0, 12).join("") + "…" + chars.slice(-12).join("");
}

export function TextCount({ markdown, zh }: { markdown: string; zh: boolean }) {
  const count = useMemo(() => {
    if (zh) return Array.from(markdown.replace(/\s+/gu, "")).length;
    return markdown.match(/\S+/gu)?.length ?? 0;
  }, [markdown, zh]);
  return <span className="document-count">{count.toLocaleString(zh ? "zh-CN" : "en")} {zh ? "字" : count === 1 ? "word" : "words"}</span>;
}


export function ShareConfirmation({ zh, title, onCancel, onConfirm }: {
  zh: boolean; title: string; onCancel: () => void; onConfirm: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (el.showModal) el.showModal();
    else el.setAttribute("open", "");
    return () => el.close?.();
  }, []);
  return (
    <dialog className="share-confirmation" ref={dialog} aria-labelledby="share-title" aria-describedby="share-permissions"
      onCancel={onCancel} onKeyDown={event => event.stopPropagation()}>
      <h2 id="share-title">{zh ? "分享文档" : "Share document"}</h2>
      <strong>{title}</strong>
      <p id="share-permissions">{zh
        ? "将上传并保存当前文档，任何获得链接的人都能阅读。创建后无法自行撤回，删除需联系站点管理员。请勿分享敏感内容。"
        : "This uploads and stores the document. Anyone with the link can read it. Contact the site administrator to remove it. Do not share sensitive information."}</p>
      <div>
        <button type="button" onClick={onCancel}>{zh ? "取消" : "Cancel"}</button>
        <button type="button" onClick={onConfirm}>{zh ? "创建公开链接" : "Create public link"}</button>
      </div>
    </dialog>
  );
}
