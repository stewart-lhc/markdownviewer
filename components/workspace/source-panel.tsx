"use client";

import {
  Bold,
  Code,
  Heading1,
  Image,
  Italic,
  Link2,
  List,
  ListOrdered,
  ListTodo,
  Quote,
  Strikethrough,
  Table2,
  type LucideIcon,
} from "lucide-react";
import {
  memo,
  type KeyboardEvent as ReactKeyboardEvent,
  type MutableRefObject,
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from "react";
import { applyMarkdownAction, type MarkdownEditorAction } from "@/lib/workspace/editor-actions";
import { commonTextEdges } from "@/lib/markdown/text-change";
import "./editor-fixes.css";
import type { WorkspaceMessages } from "@/lib/i18n/messages";
import { getEditorActionShortcutLabel, getEditorShortcutCommand } from "@/lib/workspace/editor-shortcuts";
import { getShortcutPlatform, type ShortcutPlatform } from "@/lib/workspace/keyboard-shortcuts";
import {
  bindStackeditEditor,
  canEditStackeditSectionInPlace,
  ensureStackeditTrailingLf,
  getBoundStackeditEditor,
  getStackeditEditorFactory,
  getStackeditPrism,
  makeStackeditMarkdownGrammar,
  normalizeStackeditContent,
  parseStackeditSections,
  unbindStackeditEditor,
  type StackeditEditor
} from "@/lib/workspace/stackedit-cledit";

export type SourcePanelMode = "paste" | "file" | "url";
export type EditorPresentationMode = "rich" | "raw";

type SourcePanelProps = {
  autoFocus?: boolean;
  editorPresentationMode: EditorPresentationMode;
  headerEnd?: ReactNode;
  headerStart?: ReactNode;
  editorRef?: RefObject<HTMLElement | null>;
  markdown: string;
  messages: WorkspaceMessages["editor"];
  visible: boolean;
  onEditorPresentationModeChange: (mode: EditorPresentationMode) => void;
  onEditorSelectionChange?: (focusOffset: number) => void;
  onEditorScroll?: (element: HTMLTextAreaElement | HTMLDivElement) => void;
  onMarkdownChange: (value: string) => void;
};

const editorActions: Array<{
  action: MarkdownEditorAction;
  Icon: LucideIcon;
}> = [
  { action: "bold", Icon: Bold },
  { action: "heading", Icon: Heading1 },
  { action: "bulletList", Icon: List },
  { action: "link", Icon: Link2 },
  { action: "italic", Icon: Italic },
  { action: "strike", Icon: Strikethrough },
  { action: "orderedList", Icon: ListOrdered },
  { action: "taskList", Icon: ListTodo },
  { action: "quote", Icon: Quote },
  { action: "code", Icon: Code },
  { action: "table", Icon: Table2 },
  { action: "image", Icon: Image }
];

const editorToolButtonEstimateWidth = 40;
const editorToolOverflowEstimateWidth = 40;
const compactEditorVisibleActionLimit = 4;

function getEditorVisibleActionLimit() {
  if (typeof window === "undefined") {
    return editorActions.length;
  }

  const viewportWidth = document.documentElement.clientWidth || window.innerWidth;

  if (viewportWidth <= 720) {
    return compactEditorVisibleActionLimit;
  }

  if (typeof window.matchMedia === "function" && window.matchMedia("(max-width: 720px)").matches) {
    return compactEditorVisibleActionLimit;
  }

  return editorActions.length;
}

function setEditorSurfaceRef(editorRef: SourcePanelProps["editorRef"], node: HTMLElement | null) {
  if (!editorRef) {
    return;
  }

  (editorRef as MutableRefObject<HTMLElement | null>).current = node;
}

function getRichEditorContentLength(editor: StackeditEditor) {
  return Math.max(0, editor.getContent().length - 1);
}

const editorScrollSyncSuppressionKeys = new Set([
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "PageUp",
  "PageDown",
  "Home",
  "End"
]);

type SourcePanelToolbarProps = {
  editorPresentationMode: EditorPresentationMode;
  headerEnd?: ReactNode;
  headerStart?: ReactNode;
  messages: WorkspaceMessages["editor"];
  onEditorAction: (action: MarkdownEditorAction) => void;
  onCaptureSelection: () => void;
  onEditorPresentationModeChange: (mode: EditorPresentationMode) => void;
};

const SourcePanelToolbar = memo(function SourcePanelToolbar({
  editorPresentationMode,
  headerEnd,
  headerStart,
  messages,
  onCaptureSelection,
  onEditorAction,
  onEditorPresentationModeChange
}: SourcePanelToolbarProps) {
  const editorToolbarRef = useRef<HTMLDivElement | null>(null);
  const editorToolsMenuRef = useRef<HTMLDivElement | null>(null);
  const overflowButtonRef = useRef<HTMLButtonElement | null>(null);
  const openAtEnd = useRef(false);
  const [editorToolsMenuOpen, setEditorToolsMenuOpen] = useState(false);
  const [shortcutPlatform, setShortcutPlatform] = useState<ShortcutPlatform>("windows");
  const [visibleEditorActionCount, setVisibleEditorActionCount] = useState(editorActions.length);
  const visibleEditorActions = editorActions.slice(0, visibleEditorActionCount);
  const overflowEditorActions = editorActions.slice(visibleEditorActionCount);

  useEffect(() => {
    setShortcutPlatform(getShortcutPlatform());
  }, []);

  useLayoutEffect(() => {
    const toolbarElement = editorToolbarRef.current;

    if (!toolbarElement) {
      return;
    }

    const toolbarNode: HTMLDivElement = toolbarElement;

    function updateVisibleEditorActions() {
      const width = toolbarNode.clientWidth;
      const visibleActionLimit = getEditorVisibleActionLimit();

      if (width <= 0) {
        return;
      }

      const fullWidth = editorActions.length * editorToolButtonEstimateWidth;

      if (width >= fullWidth && visibleActionLimit >= editorActions.length) {
        setVisibleEditorActionCount(editorActions.length);
        return;
      }

      const nextVisibleCount = Math.max(
        1,
        Math.min(
          visibleActionLimit,
          editorActions.length - 1,
          Math.floor((width - editorToolOverflowEstimateWidth) / editorToolButtonEstimateWidth)
        )
      );

      setVisibleEditorActionCount(nextVisibleCount);
    }

    updateVisibleEditorActions();
    const updateFrame = window.requestAnimationFrame(updateVisibleEditorActions);
    window.addEventListener("resize", updateVisibleEditorActions);

    if (typeof ResizeObserver === "undefined") {
      return () => {
        window.cancelAnimationFrame(updateFrame);
        window.removeEventListener("resize", updateVisibleEditorActions);
      };
    }

    const observer = new ResizeObserver(updateVisibleEditorActions);
    observer.observe(toolbarNode);

    return () => {
      window.cancelAnimationFrame(updateFrame);
      window.removeEventListener("resize", updateVisibleEditorActions);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (overflowEditorActions.length === 0) {
      setEditorToolsMenuOpen(false);
    }
  }, [overflowEditorActions.length]);

  useLayoutEffect(() => {
    if (!editorToolsMenuOpen) return;
    const items = editorToolsMenuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]');
    items?.[openAtEnd.current ? items.length - 1 : 0]?.focus({ preventScroll: true });
    openAtEnd.current = false;
    function handlePointerDown(event: PointerEvent) {
      if (editorToolsMenuRef.current && !editorToolsMenuRef.current.contains(event.target as Node)) {
        setEditorToolsMenuOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [editorToolsMenuOpen]);

  function handleMenuKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const items = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'));
    const index = items.indexOf(event.target as HTMLButtonElement);
    if (event.key === "Escape") {
      setEditorToolsMenuOpen(false);
      overflowButtonRef.current?.focus({ preventScroll: true });
    } else if (event.key === "Tab") {
      setEditorToolsMenuOpen(false);
      overflowButtonRef.current?.focus({ preventScroll: true });
      return;
    } else if (event.key === "Home" || event.key === "End") {
      items[event.key === "Home" ? 0 : items.length - 1]?.focus();
    } else if (["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft"].includes(event.key)) {
      const step = event.key === "ArrowDown" || event.key === "ArrowRight" ? 1 : -1;
      items[(index + step + items.length) % items.length]?.focus();
    } else {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
  }

  function getEditorActionTitle(action: MarkdownEditorAction) {
    const shortcutLabel = getEditorActionShortcutLabel(action, shortcutPlatform);

    return shortcutLabel ? `${messages.actions[action]} (${shortcutLabel})` : messages.actions[action];
  }

  function handleToolbarAction(action: MarkdownEditorAction) {
    setEditorToolsMenuOpen(false);
    onEditorAction(action);
  }

  return (
    <div className="workspace-pane-header workspace-pane-header--editor">
      {headerStart ? <div className="workspace-pane-header-leading">{headerStart}</div> : null}
      <div className="source-pane-controls" onPointerDownCapture={onCaptureSelection}>
        <div
          className="workspace-editor-toolbar"
          ref={editorToolbarRef}
          role="toolbar"
          aria-label={messages.formatting}
        >
          {visibleEditorActions.map((entry) => {
            const Icon = entry.Icon;

            return (
              <button
                aria-label={messages.actions[entry.action]}
                className="editor-tool-button"
                key={entry.action}
                onClick={() => handleToolbarAction(entry.action)}
                onMouseDown={(event) => event.preventDefault()}
                title={getEditorActionTitle(entry.action)}
                type="button"
              >
                <Icon aria-hidden="true" strokeWidth={2.35} />
              </button>
            );
          })}
          {overflowEditorActions.length ? (
            <div className="editor-tools-overflow" ref={editorToolsMenuRef}>
              <button
                aria-expanded={editorToolsMenuOpen}
                aria-haspopup="menu"
                aria-label={messages.moreTools}
                className="editor-tool-button editor-tool-button--overflow"
                ref={overflowButtonRef}
                onKeyDown={(event) => {
                  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
                  event.preventDefault();
                  openAtEnd.current = event.key === "ArrowUp";
                  setEditorToolsMenuOpen(true);
                }}
                onClick={() => setEditorToolsMenuOpen((open) => !open)}
                onMouseDown={(event) => event.preventDefault()}
                title={messages.moreTools}
                type="button"
              >
                <span aria-hidden="true">…</span>
              </button>
              {editorToolsMenuOpen ? (
                <div aria-label={messages.moreTools} className="editor-tools-menu" role="menu" onKeyDown={handleMenuKeyDown}>
                  {overflowEditorActions.map((entry) => {
                    const Icon = entry.Icon;

                    return (
                      <button
                        className="editor-tools-menu-button"
                        key={entry.action}
                        onClick={() => handleToolbarAction(entry.action)}
                        role="menuitem"
                        tabIndex={-1}
                        type="button"
                      >
                        <span aria-hidden="true" className="editor-tools-menu-icon">
                          <Icon strokeWidth={2.35} />
                        </span>
                        <span>{messages.actions[entry.action]}</span>
                        {getEditorActionShortcutLabel(entry.action, shortcutPlatform) ? (
                          <span className="editor-tools-menu-shortcut">
                            {getEditorActionShortcutLabel(entry.action, shortcutPlatform)}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
        <div className="editor-mode-toggle" role="group" aria-label={messages.modeLabel}>
          <button
            className="editor-mode-button"
            aria-pressed={editorPresentationMode === "rich"}
            data-active={editorPresentationMode === "rich"}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onEditorPresentationModeChange("rich")}
            type="button"
          >
            {messages.rich}
          </button>
          <button
            className="editor-mode-button"
            aria-pressed={editorPresentationMode === "raw"}
            data-active={editorPresentationMode === "raw"}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onEditorPresentationModeChange("raw")}
            type="button"
          >
            {messages.raw}
          </button>
        </div>
      </div>
      {headerEnd ? <div className="workspace-pane-header-trailing">{headerEnd}</div> : null}
    </div>
  );
});

export function SourcePanel({
  autoFocus = false,
  editorPresentationMode,
  headerEnd,
  headerStart,
  editorRef,
  markdown,
  messages,
  visible,
  onEditorPresentationModeChange,
  onEditorSelectionChange,
  onEditorScroll,
  onMarkdownChange
}: SourcePanelProps) {
  const rawEditorRef = useRef<HTMLTextAreaElement | null>(null);
  const pendingFocus = useRef(autoFocus);
  const switchPosition = useRef<{ anchor: number; focus: number; fraction: number } | null>(null);
  const richEditorRef = useRef<HTMLDivElement | null>(null);
  const stackeditEditorRef = useRef<StackeditEditor | null>(null);
  const editorPresentationModeRef = useRef(editorPresentationMode);
  const latestMarkdownRef = useRef(markdown);
  const lastSyncedEditorMarkdownRef = useRef(markdown);
  const onEditorScrollRef = useRef(onEditorScroll);
  const onEditorSelectionChangeRef = useRef(onEditorSelectionChange);
  const onMarkdownChangeRef = useRef(onMarkdownChange);
  const suppressEditorScrollSyncRef = useRef(false);
  const suppressEditorScrollSyncTimerRef = useRef<number | null>(null);
  const restoreWindowScrollFrameRef = useRef<number | null>(null);

  editorPresentationModeRef.current = editorPresentationMode;
  latestMarkdownRef.current = markdown;
  onEditorScrollRef.current = onEditorScroll;
  onEditorSelectionChangeRef.current = onEditorSelectionChange;
  onMarkdownChangeRef.current = onMarkdownChange;

  // A toolbar press may move focus before the pending selectionchange frame.
  // The editor can only read the browser selection while it still has focus.
  const captureSelection = useCallback(() => {
    stackeditEditorRef.current?.selectionMgr.saveSelectionState(false, false);
  }, []);

  const changePresentation = useCallback((next: EditorPresentationMode) => {
    const rich = editorPresentationModeRef.current === "rich";
    const surface = rich ? richEditorRef.current : rawEditorRef.current;
    if (next === editorPresentationModeRef.current) {
      surface?.focus({ preventScroll: true });
      return;
    }
    const raw = rawEditorRef.current;
    const manager = stackeditEditorRef.current?.selectionMgr;
    if (rich) manager?.saveSelectionState(false, false);
    if (surface && (raw || manager)) {
      const backwards = raw?.selectionDirection === "backward";
      switchPosition.current = {
        anchor: raw ? (backwards ? raw.selectionEnd : raw.selectionStart) : manager!.selectionStart,
        focus: raw ? (backwards ? raw.selectionStart : raw.selectionEnd) : manager!.selectionEnd,
        fraction: surface.scrollTop / Math.max(1, surface.scrollHeight - surface.clientHeight)
      };
    }
    pendingFocus.current = true;
    onEditorPresentationModeChange(next);
  }, [onEditorPresentationModeChange]);

  function restoreRichPosition(editor: StackeditEditor, surface: HTMLDivElement) {
    if (!pendingFocus.current) return;
    pendingFocus.current = false;
    const pos = switchPosition.current;
    switchPosition.current = null;
    surface.focus({ preventScroll: true });
    editor.selectionMgr.setSelectionStartEnd(pos?.anchor ?? 0, pos?.focus ?? 0);
    if (pos) surface.scrollTop = pos.fraction * (surface.scrollHeight - surface.clientHeight);
  }

  useLayoutEffect(() => {
    setEditorSurfaceRef(editorRef, editorPresentationMode === "rich" ? richEditorRef.current : rawEditorRef.current);
    return () => setEditorSurfaceRef(editorRef, null);
  }, [editorPresentationMode, editorRef]);

  useLayoutEffect(() => {
    const textarea = rawEditorRef.current;
    if (textarea && textarea.value !== markdown) {
      textarea.value = markdown;
    }
    if (textarea && pendingFocus.current) {
      pendingFocus.current = false;
      const pos = switchPosition.current;
      switchPosition.current = null;
      textarea.focus({ preventScroll: true });
      if (pos) {
        textarea.setSelectionRange(Math.min(pos.anchor, pos.focus), Math.max(pos.anchor, pos.focus),
          pos.anchor > pos.focus ? "backward" : "forward");
        textarea.scrollTop = pos.fraction * (textarea.scrollHeight - textarea.clientHeight);
      }
    }
  }, [editorPresentationMode, markdown]);

  useEffect(() => {
    if (editorPresentationMode !== "rich" || !richEditorRef.current) {
      return;
    }

    let cancelled = false;
    const surface = richEditorRef.current;
    let removeSelectionSync: (() => void) | null = null;

    function setupSelectionSync(editor: StackeditEditor) {
      let selectionSyncFrame: number | null = null;

      const flushSelectionSync = () => {
        selectionSyncFrame = null;

        if (cancelled || !surface.isConnected) {
          return;
        }

        const selection = window.getSelection();

        if (!selection || selection.rangeCount === 0) {
          return;
        }

        const anchorNode = selection.anchorNode;
        const focusNode = selection.focusNode;

        if (
          (anchorNode && surface.contains(anchorNode)) ||
          (focusNode && surface.contains(focusNode)) ||
          document.activeElement === surface
        ) {
          editor.selectionMgr.saveSelectionState(false, false);
          onEditorSelectionChangeRef.current?.(editor.selectionMgr.selectionEnd);
        }
      };

      const scheduleSelectionSync = () => {
        if (selectionSyncFrame !== null) {
          return;
        }

        selectionSyncFrame = window.requestAnimationFrame(flushSelectionSync);
      };

      document.addEventListener("selectionchange", scheduleSelectionSync);
      surface.addEventListener("keyup", scheduleSelectionSync);
      surface.addEventListener("click", scheduleSelectionSync);
      surface.addEventListener("focus", scheduleSelectionSync);

      return () => {
        if (selectionSyncFrame !== null) {
          window.cancelAnimationFrame(selectionSyncFrame);
          selectionSyncFrame = null;
        }

        document.removeEventListener("selectionchange", scheduleSelectionSync);
        surface.removeEventListener("keyup", scheduleSelectionSync);
        surface.removeEventListener("click", scheduleSelectionSync);
        surface.removeEventListener("focus", scheduleSelectionSync);
      };
    }

    void Promise.all([
      getStackeditEditorFactory(),
      getStackeditPrism()
    ]).then(([cledit, Prism]) => {
      if (cancelled || !richEditorRef.current || richEditorRef.current !== surface) {
        return;
      }

      const existingEditor = getBoundStackeditEditor(surface);

      if (existingEditor) {
        stackeditEditorRef.current = existingEditor;
        lastSyncedEditorMarkdownRef.current = normalizeStackeditContent(existingEditor.getContent());
        existingEditor.toggleEditable(true);
        removeSelectionSync = setupSelectionSync(existingEditor);
        restoreRichPosition(existingEditor, surface);
        return;
      }

      const grammar = makeStackeditMarkdownGrammar();
      const editor = cledit(surface, surface, true);

      editor.on("contentChanged", (content: unknown) => {
        if (cancelled) return;
        const nextMarkdown = normalizeStackeditContent(String(content ?? ""));

        if (nextMarkdown !== latestMarkdownRef.current) {
          latestMarkdownRef.current = nextMarkdown;
          lastSyncedEditorMarkdownRef.current = nextMarkdown;
          onMarkdownChangeRef.current(nextMarkdown);
        }

        onEditorSelectionChangeRef.current?.(editor.selectionMgr.selectionEnd);
      });
      lastSyncedEditorMarkdownRef.current = latestMarkdownRef.current;
      editor.init({
        content: ensureStackeditTrailingLf(latestMarkdownRef.current),
        canEditSectionInPlace: canEditStackeditSectionInPlace,
        sectionHighlighter: (section: { text: string }) => Prism.highlight(section.text, grammar, "markdown"),
        sectionParser: parseStackeditSections
      });
      stackeditEditorRef.current = editor;
      bindStackeditEditor(surface, editor);
      removeSelectionSync = setupSelectionSync(editor);
      editor.toggleEditable(true);
      restoreRichPosition(editor, surface);
    });

    return () => {
      cancelled = true;
      removeSelectionSync?.();

      const currentEditor = stackeditEditorRef.current;

      queueMicrotask(() => {
        if (!surface.isConnected) {
          unbindStackeditEditor(surface);

          if (stackeditEditorRef.current === currentEditor) {
            stackeditEditorRef.current = null;
          }

          if (typeof window !== "undefined" && typeof window.dispatchEvent === "function") {
            window.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
          }
        }
      });
    };
  }, [editorPresentationMode]);

  useEffect(() => {
    const editor = stackeditEditorRef.current;

    if (editorPresentationMode !== "rich" || !editor || !richEditorRef.current ||
        getBoundStackeditEditor(richEditorRef.current) !== editor) {
      return;
    }

    if (lastSyncedEditorMarkdownRef.current === markdown) {
      return;
    }

    const currentContent = normalizeStackeditContent(editor.getContent());

    if (currentContent !== markdown) {
      editor.undoMgr.clear();
      editor.setContent(ensureStackeditTrailingLf(markdown), true);
    }

    lastSyncedEditorMarkdownRef.current = markdown;
  }, [editorPresentationMode, markdown]);

  useEffect(() => {
    return () => {
      if (suppressEditorScrollSyncTimerRef.current !== null) {
        window.clearTimeout(suppressEditorScrollSyncTimerRef.current);
      }

      if (restoreWindowScrollFrameRef.current !== null) {
        window.cancelAnimationFrame(restoreWindowScrollFrameRef.current);
      }
    };
  }, []);

  function isPlainEditorScrollNavigation(event: ReactKeyboardEvent<HTMLElement>) {
    return (
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey &&
      editorScrollSyncSuppressionKeys.has(event.key)
    );
  }

  function scheduleEditorScrollSyncSuppression() {
    if (suppressEditorScrollSyncTimerRef.current !== null) {
      window.clearTimeout(suppressEditorScrollSyncTimerRef.current);
    }

    suppressEditorScrollSyncRef.current = true;
    suppressEditorScrollSyncTimerRef.current = window.setTimeout(() => {
      suppressEditorScrollSyncRef.current = false;
      suppressEditorScrollSyncTimerRef.current = null;
    }, 250);
  }

  function preserveWindowScrollAfterNavigation(afterNavigation?: () => void) {
    const scrollX = window.scrollX;
    const scrollY = window.scrollY;

    if (restoreWindowScrollFrameRef.current !== null) {
      window.cancelAnimationFrame(restoreWindowScrollFrameRef.current);
    }

    restoreWindowScrollFrameRef.current = window.requestAnimationFrame(() => {
      restoreWindowScrollFrameRef.current = null;

      if (window.scrollX !== scrollX || window.scrollY !== scrollY) {
        const rootStyle = document.documentElement.style;
        const previousScrollBehavior = rootStyle.scrollBehavior;

        rootStyle.scrollBehavior = "auto";
        window.scrollTo(scrollX, scrollY);
        rootStyle.scrollBehavior = previousScrollBehavior;
      }

      afterNavigation?.();
    });
  }

  function handleRichEditorNavigation(editor: StackeditEditor) {
    preserveWindowScrollAfterNavigation(() => {
      editor.selectionMgr.saveSelectionState(false, false);
      onEditorSelectionChangeRef.current?.(editor.selectionMgr.selectionEnd);
    });
  }

  function reportRawCaret(element: HTMLTextAreaElement) {
    onEditorSelectionChangeRef.current?.(element.selectionDirection === "backward" ? element.selectionStart : element.selectionEnd);
  }

  function handleRawEditorNavigation(element: HTMLTextAreaElement) {
    preserveWindowScrollAfterNavigation(() => reportRawCaret(element));
  }

  function maybeHandleEditorScroll(element: HTMLTextAreaElement | HTMLDivElement) {
    if (suppressEditorScrollSyncRef.current) {
      return;
    }

    onEditorScrollRef.current?.(element);
  }

  const handleEditorAction = useCallback((action: MarkdownEditorAction) => {
    if (editorPresentationModeRef.current === "rich") {
      const editor = stackeditEditorRef.current;

      if (!editor) {
        return;
      }

      editor.selectionMgr.saveSelectionState(false, false);
      const currentMarkdown = normalizeStackeditContent(editor.getContent());
      const result = applyMarkdownAction(currentMarkdown, {
        action,
        selectionStart: editor.selectionMgr.selectionStart,
        selectionEnd: editor.selectionMgr.selectionEnd
      });

      latestMarkdownRef.current = result.markdown;
      lastSyncedEditorMarkdownRef.current = result.markdown;
      editor.undoMgr.setCurrentMode("single");
      editor.setContent(ensureStackeditTrailingLf(result.markdown));
      editor.selectionMgr.setSelectionStartEnd(result.selectionStart, result.selectionEnd);
      editor.focus();
      onMarkdownChangeRef.current(result.markdown);
      return;
    }

    const editor = rawEditorRef.current;
    if (!editor) return;
    const currentRawMarkdown = editor.value;
    const result = applyMarkdownAction(currentRawMarkdown, {
      action,
      selectionStart: editor.selectionStart,
      selectionEnd: editor.selectionEnd
    });

    editor.focus({ preventScroll: true });
    // Unlike assigning textarea.value, insertText participates in browser undo.
    // Keep the command local to the changed range even in a long document.
    if (currentRawMarkdown !== result.markdown && document.activeElement === editor &&
        typeof document.execCommand === "function") {
      const { prefix, suffix } = commonTextEdges(currentRawMarkdown, result.markdown);
      editor.setSelectionRange(prefix, currentRawMarkdown.length - suffix);
      try {
        document.execCommand("insertText", false, result.markdown.slice(prefix, result.markdown.length - suffix));
      } catch {
        // Some browsers expose the command but reject it in textareas.
      }
    }
    if (editor.value !== result.markdown) editor.value = result.markdown;
    editor.setSelectionRange(result.selectionStart, result.selectionEnd);
    if (latestMarkdownRef.current !== result.markdown) {
      latestMarkdownRef.current = result.markdown;
      onMarkdownChangeRef.current(result.markdown);
    }
  }, []);

  function handleRichEditorShortcut(event: ReactKeyboardEvent<HTMLDivElement>) {
    const editor = stackeditEditorRef.current;

    if (!editor || event.nativeEvent.isComposing) {
      return;
    }

    if (event.key === "Tab") captureSelection();

    if (isPlainEditorScrollNavigation(event)) {
      event.stopPropagation();
      scheduleEditorScrollSyncSuppression();
      handleRichEditorNavigation(editor);
    }

    const command = getEditorShortcutCommand(event);

    if (!command) {
      return;
    }

    if (command.type === "history") {
      event.preventDefault();
      editor.focus();
      editor.undoMgr[command.direction]();
      return;
    }

    if (command.type === "selectAll") {
      event.preventDefault();
      editor.focus();
      editor.selectionMgr.setSelectionStartEnd(0, getRichEditorContentLength(editor));
      return;
    }

    event.preventDefault();
    handleEditorAction(command.action);
  }

  function handleRawEditorShortcut(event: ReactKeyboardEvent<HTMLTextAreaElement>) {
    if (event.nativeEvent.isComposing) {
      return;
    }

    if (isPlainEditorScrollNavigation(event)) {
      event.stopPropagation();
      scheduleEditorScrollSyncSuppression();
      handleRawEditorNavigation(event.currentTarget);
    }

    const command = getEditorShortcutCommand(event);

    if (!command || command.type === "history") {
      return;
    }

    if (command.type === "selectAll") {
      event.preventDefault();
      event.currentTarget.focus();
      event.currentTarget.setSelectionRange(0, event.currentTarget.value.length);
      return;
    }

    event.preventDefault();
    handleEditorAction(command.action);
  }

  return (
    <section
      className="workspace-card workspace-pane workspace-pane--editor"
      data-editor-view={editorPresentationMode}
      data-visible={visible}
      data-testid="source-panel"
    >
      <SourcePanelToolbar
        editorPresentationMode={editorPresentationMode}
        headerEnd={headerEnd}
        headerStart={headerStart}
        messages={messages}
        onCaptureSelection={captureSelection}
        onEditorAction={handleEditorAction}
        onEditorPresentationModeChange={changePresentation}
      />
      <div className="workspace-editor-shell" data-editor-view={editorPresentationMode}>
        {editorPresentationMode === "rich" ? (
          <div
            aria-label={messages.markdownLabel}
            aria-multiline="true"
            aria-placeholder={messages.placeholder}
            data-placeholder={markdown.length ? undefined : messages.placeholder}
            className="workspace-editor-surface workspace-editor-surface--stackedit notranslate"
            data-testid="editor-rich-surface"
            id="workspace-markdown-editor"
            onKeyDown={handleRichEditorShortcut}
            onBlur={() => stackeditEditorRef.current?.selectionMgr.saveSelectionState(false, false)}
            onScroll={(event) => maybeHandleEditorScroll(event.currentTarget)}
            ref={richEditorRef}
            role="textbox"
            spellCheck={false}
            tabIndex={0}
            translate="no"
          />
        ) : (
          <textarea
            aria-label={messages.markdownLabel}
            className="textarea workspace-editor-input notranslate"
            id="workspace-markdown-editor"
            onChange={(event) => {
              latestMarkdownRef.current = event.currentTarget.value;
              onMarkdownChangeRef.current(event.currentTarget.value);
              reportRawCaret(event.currentTarget);
            }}
            onClick={(event) => reportRawCaret(event.currentTarget)}
            onFocus={(event) => reportRawCaret(event.currentTarget)}
            onKeyDown={handleRawEditorShortcut}
            onKeyUp={(event) => reportRawCaret(event.currentTarget)}
            onScroll={(event) => maybeHandleEditorScroll(event.currentTarget)}
            onSelect={(event) => reportRawCaret(event.currentTarget)}
            placeholder={messages.placeholder}
            ref={rawEditorRef}
            spellCheck={false}
            translate="no"
            defaultValue={markdown}
          />
        )}
      </div>
    </section>
  );
}
