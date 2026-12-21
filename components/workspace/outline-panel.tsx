"use client";

import {
  useEffect, useId, useLayoutEffect, useMemo, useRef, useState,
  type WheelEvent as ReactWheelEvent
} from "react";
import { ListTree, Pin, PinOff, X } from "lucide-react";
import type { Locale } from "@/lib/i18n/locales";
import type { WorkspaceMessages } from "@/lib/i18n/messages";
import type { ExtractedHeading } from "@/lib/markdown/extract-headings";
import { isReadingJumpActive } from "@/lib/workspace/reading-position";
import "./reading.css";

type OutlinePanelProps = {
  headings: ExtractedHeading[];
  documentTitle: string;
  getScrollContainer?: () => HTMLElement | null;
  immersive?: boolean;
  locale?: Locale;
  messages: WorkspaceMessages["preview"];
  onClose: () => void;
  open: boolean;
  onNavigate: (id: string) => void;
  onToggle: () => void;
  scrollContainer?: HTMLElement | null;
  triggerTitle?: string;
};

export function OutlinePanel({
  headings,
  documentTitle,
  getScrollContainer,
  immersive = false,
  locale,
  messages,
  onClose,
  onNavigate,
  onToggle,
  open,
  scrollContainer,
  triggerTitle
}: OutlinePanelProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [pinned, setPinned] = useState(false);
  const [canPin, setCanPin] = useState(true);
  const [compact, setCompact] = useState(false);
  const [query, setQuery] = useState("");
  const panelRootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const zh = locale === "zh-CN" || messages.contents === "目录";
  const hasHeadings = headings.length > 0;
  const hasSubheadings = open && headings.some(h => h.depth > 2);
  const visibleHeadings = useMemo(() => {
    if (!open) return [];
    const term = query.trim().toLowerCase();
    if (term) return headings.filter(h => h.text.toLowerCase().includes(term));
    return compact ? headings.filter(h => h.depth <= 2) : headings;
  }, [query, compact, open, headings]);

  useEffect(() => {
    if (!open) {
      setQuery("");
      return;
    }
    const narrow = window.matchMedia?.("(max-width: 960px)");
    const shell = panelRootRef.current?.closest<HTMLElement>(".workspace-shell-card");
    function syncWidth() {
      // The sidebar may be resized independently of the viewport. Leave room
      // for both panes and the divider when the outline sits alongside them.
      const split = shell?.querySelector('.workspace-grid[data-mode="split"]');
      const room = !shell?.clientWidth || shell.clientWidth >= (split ? 930 : 620);
      setCanPin(!narrow?.matches && room);
      if (narrow?.matches || !room) setPinned(false);
    }
    syncWidth();
    const observer = shell && typeof ResizeObserver !== "undefined" ? new ResizeObserver(syncWidth) : null;
    if (shell) observer?.observe(shell);
    narrow?.addEventListener?.("change", syncWidth);
    return () => {
      observer?.disconnect();
      narrow?.removeEventListener?.("change", syncWidth);
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!open || !hasHeadings) return;
    const root = getScrollContainer?.() ?? scrollContainer ?? document.querySelector<HTMLElement>("[data-testid='preview-scroll-region']");
    if (!root) return;
    const nodes = root.querySelectorAll<HTMLElement>("h1[id],h2[id],h3[id],h4[id],h5[id],h6[id]");
    if (!nodes.length) return;
    let frame: number | undefined;
    function sync() {
      frame = undefined;
      if (!root || isReadingJumpActive(root)) return;
      // Compare against the reader's top edge, not the middle of the page.
      // Only measure log(n) headings while the outline is actually visible.
      const edge = root.getBoundingClientRect().top + 24;
      let left = 0;
      let right = nodes.length;
      while (left < right) {
        const mid = (left + right) >>> 1;
        if (nodes[mid].getBoundingClientRect().top <= edge) left = mid + 1;
        else right = mid;
      }
      const id = nodes[Math.max(0, left - 1)].id;
      setActiveId(id);
    }
    function scheduleSync() {
      if (!frame) frame = window.requestAnimationFrame(sync);
    }
    sync();
    root.addEventListener("scroll", scheduleSync, { passive: true });
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      root.removeEventListener("scroll", scheduleSync);
    };
  }, [getScrollContainer, headings, hasHeadings, open, scrollContainer]);

  useLayoutEffect(() => {
    if (!open || query) return;
    const current = panelRootRef.current?.querySelector<HTMLButtonElement>('[aria-current="location"]');
    const list = current?.parentElement;
    if (current && list) {
      const row = current.getBoundingClientRect();
      const viewport = list.getBoundingClientRect();
      if (row.top < viewport.top || row.bottom > viewport.bottom) {
        list.scrollTop += row.top - viewport.top - list.clientHeight / 2;
      }
    }
  }, [activeId, open, compact, query]);

  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: PointerEvent) {
      const target = event.target;
      if (!pinned && target instanceof Node && !panelRootRef.current?.contains(target)) onClose();
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      const inside = panelRootRef.current?.contains(document.activeElement);
      event.preventDefault();
      onClose();
      if (inside) triggerRef.current?.focus({ preventScroll: true });
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose, open, pinned]);

  if (!hasHeadings) return null;

  function handlePanelWheel(event: ReactWheelEvent<HTMLElement>) {
    event.stopPropagation();
  }

  const pinLabel = pinned ? (zh ? "取消固定目录" : "Unpin outline") : (zh ? "固定目录" : "Pin outline");
  const displayActive = compact && !query && !visibleHeadings.some(h => h.id === activeId)
    ? headings.slice(0, headings.findIndex(h => h.id === activeId)).reverse().find(h => h.depth <= 2)?.id
    : activeId;
  const rootIsTitle = headings[0]?.text.trim() === documentTitle.trim();

  return (
    <div className={immersive ? "workspace-toc immersive-reader-toc" : "workspace-toc"}
      data-open={open} data-pinned={open && pinned} data-testid={immersive ? "immersive-toc" : "floating-toc"}
      ref={panelRootRef}>
      <button
        aria-controls={panelId}
        aria-expanded={open}
        aria-label={open ? messages.closeContents : messages.contents}
        className="workspace-toc-trigger"
        onClick={onToggle}
        ref={triggerRef}
        title={triggerTitle ?? (open ? messages.closeContents : messages.contents)}
        type="button"
      >
        {open ? (
          <X aria-hidden="true" className="workspace-toc-trigger-icon" size={20} strokeWidth={2} />
        ) : (
          <ListTree aria-hidden="true" className="workspace-toc-trigger-icon" size={20} strokeWidth={2} />
        )}
        <span>{open ? messages.closeContents : messages.contents}</span>
      </button>
      <aside id={panelId} className="workspace-toc-panel" aria-label={messages.contents} hidden={!open} onWheel={handlePanelWheel}>
        {open ? (
          <>
            <div className="workspace-toc-title">
              <span>{rootIsTitle ? messages.contents : documentTitle}</span>
              {hasSubheadings && headings.some(h => h.depth <= 2) && (
                <button type="button" aria-pressed={compact} disabled={!!query.trim()} onClick={() => setCompact(!compact)}>
                  {compact ? (zh ? "展开全部" : "Show all") : (zh ? "仅主标题" : "Top levels")}
                </button>
              )}
              {!immersive && canPin && (
                <button className="outline-pin" aria-pressed={pinned} title={pinLabel} aria-label={pinLabel}
                  type="button" onClick={() => setPinned(!pinned)}>
                  {pinned ? <PinOff size={16} /> : <Pin size={16} />}
                </button>
              )}
            </div>
            {headings.length > 7 && (
              <input type="search" className="outline-search" autoComplete="off"
                aria-label={zh ? "查找标题" : "Find heading"} placeholder={zh ? "查找标题" : "Find heading"}
                value={query} onChange={e => setQuery(e.currentTarget.value)}
                onKeyDown={e => {
                  if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    panelRootRef.current?.querySelector<HTMLButtonElement>(".outline-item")?.click();
                  }
                }}
              />
            )}
            <div className="outline-list">
              {visibleHeadings.length === 0 && <p className="outline-empty" role="status">{zh ? "没有匹配的标题" : "No matching headings"}</p>}
              {visibleHeadings.map(heading => (
                <button
                  aria-current={displayActive === heading.id ? "location" : undefined}
                  className="outline-item"
                  data-depth={heading.depth}
                  key={heading.id}
                  onClick={() => {
                    setActiveId(heading.id);
                    onNavigate(heading.id);
                    if (!pinned) {
                      onClose();
                      (getScrollContainer?.() ?? scrollContainer ?? triggerRef.current)?.focus({ preventScroll: true });
                    }
                  }}
                  type="button"
                >
                  {heading.text}
                </button>
              ))}
            </div>
          </>
        ) : null}
      </aside>
    </div>
  );
}
