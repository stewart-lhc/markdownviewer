"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent
} from "react";
import { X } from "lucide-react";
import { OutlinePanel } from "@/components/workspace/outline-panel";
import { followReadingPosition, jumpToHeading } from "@/lib/workspace/reading-position";
import { MarkdownRenderer } from "@/components/markdown/markdown-renderer";
import type { Locale } from "@/lib/i18n/locales";
import type { WorkspaceMessages } from "@/lib/i18n/messages";
import type { ExtractedHeading } from "@/lib/markdown/extract-headings";
import type { RemoteDocumentContext } from "@/lib/markdown/remote-document-context";

type ImmersiveReaderOverlayProps = {
  documentTitle: string;
  headings: ExtractedHeading[];
  initialScrollTop?: number;
  getPreview?: () => HTMLElement | null;
  onRestoreReadingPosition?: (reader: HTMLElement) => void;
  locale: Locale;
  markdown: string;
  messages: WorkspaceMessages["preview"];
  onClose: () => void;
  onLinkClick?: (href: string) => boolean | void;
  readerStyle: CSSProperties;
  sourceContext?: RemoteDocumentContext;
};

function setScroll(element: HTMLElement, top: number) {
  element.scrollTop = top;
}

const initialProgressBarStyle: CSSProperties = {
  transform: "scaleX(0)"
};

export function ImmersiveReaderOverlay({
  documentTitle,
  headings,
  initialScrollTop = 0,
  getPreview,
  onRestoreReadingPosition,
  locale,
  markdown,
  messages,
  onClose,
  onLinkClick,
  readerStyle,
  sourceContext
}: ImmersiveReaderOverlayProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLSpanElement | null>(null);
  const progressFrameRef = useRef<number | null>(null);
  const getScrollContainer = useCallback(() => scrollRef.current, []);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = () => {
    const reader = scrollRef.current;
    if (reader) {
      if (onRestoreReadingPosition) onRestoreReadingPosition(reader);
      else {
        const preview = document.querySelector<HTMLElement>("[data-testid='preview-scroll-region']");
        if (preview) followReadingPosition(reader, preview, setScroll);
      }
    }
    onClose();
  };
  const hideControlsTimerRef = useRef<number | undefined>(undefined);
  const [controlsVisible, setControlsVisible] = useState(false);
  const [navOpen, setNavOpen] = useState(false);

  const controlsLockedOpen = navOpen;

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus({ preventScroll: true });

    return () => {
      window.clearTimeout(hideControlsTimerRef.current);
      if (progressFrameRef.current !== null) {
        window.cancelAnimationFrame(progressFrameRef.current);
      }
      document.body.style.overflow = previousOverflow;
      if (previousFocus?.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, []);

  useLayoutEffect(() => {
    const scrollRegion = scrollRef.current;

    if (!scrollRegion) {
      return;
    }

    const preview = getPreview?.() ?? document.querySelector<HTMLElement>("[data-testid='preview-scroll-region']");
    if (!preview || !followReadingPosition(preview, scrollRegion, setScroll)) {
      scrollRegion.scrollTop = Math.max(0, Math.round(initialScrollTop));
    }
    applyProgressTransform(scrollRegion);
  }, [initialScrollTop, getPreview]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") {
        return;
      }

      event.preventDefault();
      event.stopImmediatePropagation();

      if (navOpen) {
        setNavOpen(false);
        scrollRef.current?.focus({ preventScroll: true });
        setControlsVisible(true);
        return;
      }

      onCloseRef.current();
    }

    window.addEventListener("keydown", handleKeyDown, true);

    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [navOpen]);

  useEffect(() => {
    if (controlsLockedOpen) {
      window.clearTimeout(hideControlsTimerRef.current);
      setControlsVisible(true);
      return;
    }

    scheduleControlsHide();
  }, [controlsLockedOpen]);

  function applyProgressTransform(scrollRegion: HTMLDivElement) {
    const progressBar = progressBarRef.current;

    if (!progressBar) {
      return;
    }

    const maxScrollTop = Math.max(0, scrollRegion.scrollHeight - scrollRegion.clientHeight);
    const nextRatio = maxScrollTop > 0 ? Math.min(1, Math.max(0, scrollRegion.scrollTop / maxScrollTop)) : 0;

    progressBar.style.transform = `scaleX(${nextRatio})`;
  }

  function scheduleProgressUpdate() {
    if (progressFrameRef.current !== null) {
      return;
    }

    progressFrameRef.current = window.requestAnimationFrame(() => {
      progressFrameRef.current = null;

      if (scrollRef.current) {
        applyProgressTransform(scrollRef.current);
      }
    });
  }

  function revealControls() {
    setControlsVisible(true);

    if (!controlsLockedOpen) {
      scheduleControlsHide();
    }
  }

  function scheduleControlsHide() {
    window.clearTimeout(hideControlsTimerRef.current);

    hideControlsTimerRef.current = window.setTimeout(() => {
      setControlsVisible(false);
    }, 1800);
  }

  function handleOverlayPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse") {
      revealControls();
    }
  }

  function handleOverlayPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") {
      revealControls();
    }
  }

  function navigateToHeading(id: string) {
    const scrollRegion = scrollRef.current;
    const target = Array.from(scrollRegion?.querySelectorAll<HTMLElement>("[id]") ?? []).find(node => node.id === id);
    if (scrollRegion && target) {
      jumpToHeading(scrollRegion, target, null, setScroll);
      revealControls();
    }
  }

  return (
    <div
      aria-label={messages.immersiveReader}
      aria-modal="true"
      className="immersive-reader-overlay"
      data-controls-visible={controlsVisible || controlsLockedOpen}
      onPointerDown={handleOverlayPointerDown}
      onPointerMove={handleOverlayPointerMove}
      role="dialog"
    >
      <div aria-hidden="true" className="immersive-reader-progress" data-testid="immersive-reader-progress">
        <span ref={progressBarRef} style={initialProgressBarStyle} />
      </div>
      <div className="immersive-reader-chrome">
        <button
          aria-label={messages.closeImmersiveReader}
          className="immersive-reader-icon-button"
          onClick={() => onCloseRef.current()}
          ref={closeButtonRef}
          title={`${messages.closeImmersiveReader} (Esc)`}
          type="button"
        >
          <X aria-hidden="true" size={20} strokeWidth={2} />
        </button>
      </div>
      <OutlinePanel
        documentTitle={documentTitle}
        getScrollContainer={getScrollContainer}
        headings={headings}
        immersive
        locale={locale}
        messages={messages}
        onClose={() => setNavOpen(false)}
        onNavigate={navigateToHeading}
        onToggle={() => setNavOpen(open => !open)}
        open={navOpen}
      />
      <div
        className="workspace-reader-body immersive-reader-scroll"
        data-locale={locale}
        data-testid="immersive-reader-scroll-region"
        onScroll={scheduleProgressUpdate}
        ref={scrollRef}
        tabIndex={0}
        style={readerStyle}
      >
        <article aria-label={documentTitle} className="immersive-reader-document">
          <MarkdownRenderer locale={locale} markdown={markdown} onLinkClick={onLinkClick} sourceContext={sourceContext} />
        </article>
      </div>
    </div>
  );
}
