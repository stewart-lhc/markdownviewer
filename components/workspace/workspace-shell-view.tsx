"use client";

import { archiveTab, readClosedTabs, storeClosedTabs, markdownFilename, downloadDocument } from "@/lib/workspace/document-actions";
import { ShareConfirmation, TypographyPanel, shortTitle, TextCount } from "./document-controls";
import "./document-controls.css";
import dynamic from "next/dynamic";
import {
  memo,
  type CSSProperties,
  type ChangeEvent,
  type DragEvent as ReactDragEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type RefObject,
  useCallback,
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from "react";
import {
  BookOpen,
  FolderOpen,
  Keyboard,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Plus,

  X
} from "lucide-react";
import { BrandLink } from "@/components/brand/brand-link";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { MarkdownRenderer } from "@/components/markdown/markdown-renderer";
import { OutlinePanel } from "@/components/workspace/outline-panel";
import { RecentActivityPanel } from "@/components/workspace/recent-activity-panel";
import { EditorPresentationMode, SourcePanel, SourcePanelMode } from "@/components/workspace/source-panel";
import {
  getWorkspacePreviewFontStack,
  isWorkspacePreviewFont,
  WorkspacePreviewTypographyControls,
  type WorkspacePreviewFont
} from "@/components/workspace/workspace-preview-typography-controls";
import { WorkspaceThemeSelector } from "@/components/workspace/workspace-theme-selector";
import { WorkspaceToolbar } from "@/components/workspace/workspace-toolbar";
import {
  getContentSizeBucket,
  getFileSizeBucket,
  getFileType,
  trackProductEvent,
  trackSuccessfulJob
} from "@/lib/analytics/product-events";
import { defaultLocale, localizePath, type Locale } from "@/lib/i18n/locales";
import type { WorkspaceMessages } from "@/lib/i18n/messages";
import { extractHeadings, type ExtractedHeading } from "@/lib/markdown/extract-headings";
import type { RemoteDocumentContext } from "@/lib/markdown/remote-document-context";
import { createShareViaApi, type CreateShareResult } from "@/lib/share/share-client";
import {
  convertDocumentToMarkdown,
  decodeFileName,
  isConvertibleDocumentFile,
  workspaceFileInputAccept
} from "@/lib/workspace/convert-document";
import { getFolderCapability, queryFolderPermission, requestFolderPermission, type FolderPermissionState } from "@/lib/workspace/folder-capabilities";
import {
  createUntitledMarkdownDocument,
  hashMarkdown,
  readFolderDocument,
  writeFolderDocument
} from "@/lib/workspace/folder-documents";
import { readRootFolderHandle, saveRootFolderHandle } from "@/lib/workspace/folder-handles";
import {
  getFolderPathDirectory,
  resolveMarkdownLink
} from "@/lib/workspace/folder-paths";
import { scanMarkdownFolder, type FolderFileEntry } from "@/lib/workspace/folder-scan";
import {
  editorShortcutDefinitions,
  getShortcutById,
  getShortcutPlatform,
  isEditableShortcutTarget,
  matchesShortcut,
  shortcutTitle,
  workspaceShortcutDefinitions,
  type ShortcutId,
  type ShortcutPlatform
} from "@/lib/workspace/keyboard-shortcuts";
import { loadMarkdownSourceViaApi, LoadedMarkdownSource } from "@/lib/workspace/load-markdown-source";
import { parsePendingWorkspaceImport, pendingWorkspaceImportKey } from "@/lib/workspace/pending-import";
import {
  clampPreviewFontSize,
  clampPreviewLineHeight,
  clampPreviewMargin,
  readerDefaultsKey,
  readPreviewSettings,
  defaultPreviewFont,
  defaultPreviewFontSize,
  defaultPreviewLineHeight,
  defaultPreviewMargin,
  getPreviewMarginCss,
  maxPreviewFontSize,
  maxPreviewLineHeight,
  maxPreviewMargin,
  minPreviewFontSize,
  minPreviewLineHeight,
  minPreviewMargin,
  workspacePreviewFontSizeStorageKey,
  workspacePreviewFontStorageKey,
  workspacePreviewLineHeightStorageKey,
  workspacePreviewMarginStorageKey
} from "@/lib/workspace/preview-settings";
import {
  createConvertedRecentActivityItem,
  createShareCopyRecentActivityItem,
  createShareRecentActivityItem,
  createShareTemplateRecentActivityItem,
  upsertRecentActivity
} from "@/lib/workspace/recent-activity";
import {
  getWorkspaceThemeColorScheme,
  isWorkspaceTheme,
  resolvePreferredWorkspaceTheme,
  getReaderColorScheme,
  workspaceThemeStorageKeys,
  type WorkspaceTheme
} from "@/lib/workspace/themes";
import { createPreviewCaret } from "@/lib/workspace/preview-caret";
import { alignEditorWithBlock, focusTaskSource, followReadingPosition, isReadingJumpActive, jumpToHeading } from "@/lib/workspace/reading-position";
import {
  areHeadingsEqual,
  clampSplitPercent,
  clampTabsWidth,
  copyShareUrlToClipboard,
  createExplicitImportTab,
  createInitialWorkspaceTab,
  createWorkspaceTab,
  defaultTabsWidth,
  deriveDocumentTitle,
  deriveImportMode,
  deriveRecentActivityTitle,
  describeSource,
  findPreviewTargetById,
  getActiveWorkspaceTabsSnapshot,
  getAnalyticsSourceKind,
  getShareWorkspaceHref,
  getWorkspaceTabSourceLabel,
  getWorkspaceTabTitle,
  initialWorkspaceTabId,
  isWorkspaceMode,
  maxTabsWidth,
  minTabsWidth,
  normalizePreviewMarkdownHref,
  parseShareSourceInput,
  readCompactViewport,
  readFolderPathFromSourceInput,
  readRenderedPreviewHeadings,
  readStoredWorkspaceTabs,
  shouldImportPastedTextAsUrl,
  splitMaxPercent,
  splitMinPercent,
  statusAutoDismissDelayMs,
  tabsCollapseDragThreshold,
  workspaceDraftStorageKey,
  workspaceModeStorageKey,
  workspaceSplitStorageKey,
  workspaceTabsCollapsedStorageKey,
  workspaceTabsWidthStorageKey,
  writeStoredWorkspaceTabs,
  type FolderSaveState,
  type PaneScrollPair,
  type PwaLaunchWindow,
  type ShareCopyState,
  type ShareProIntent,
  type WorkspaceMode,
  type WorkspaceTab,
  type WorkspaceTabRestoreStrategy
} from "@/lib/workspace/workspace-tabs";

const FolderRail = dynamic(
  () => import("@/components/workspace/folder-rail").then((mod) => mod.FolderRail),
  { ssr: false }
);

const ImmersiveReaderOverlay = dynamic(
  () => import("@/components/workspace/immersive-reader-overlay").then((mod) => mod.ImmersiveReaderOverlay),
  { ssr: false }
);

const ShortcutHelpDialog = dynamic(
  () => import("@/components/workspace/shortcut-help").then((mod) => mod.ShortcutHelpDialog),
  { ssr: false }
);

const ShareLinkDialog = dynamic(
  () => import("@/components/workspace/share-link-dialog").then((mod) => mod.ShareLinkDialog),
  { ssr: false }
);

const NewTabDialog = dynamic(
  () => import("@/components/workspace/new-tab-dialog").then((mod) => mod.NewTabDialog),
  { ssr: false }
);

const MemoRecentActivityPanel = memo(RecentActivityPanel);
const MemoWorkspaceToolbar = memo(WorkspaceToolbar);
const MemoOutlinePanel = memo(OutlinePanel);
const MemoMarkdownRenderer = memo(MarkdownRenderer);
const MemoSourcePanel = memo(SourcePanel);
const MemoWorkspaceThemeSelector = memo(WorkspaceThemeSelector);
const MemoWorkspacePreviewTypographyControls = memo(WorkspacePreviewTypographyControls);

type WorkspaceTabListItem = WorkspaceTab & {
  sourceLabel: string;
  title: string;
};

type WorkspaceTabsRailProps = {
  activeTabId: string;
  compactWorkspace: boolean;
  messages: WorkspaceMessages["tabs"];
  onCloseTab: (tabId: string) => void;
  onNewTab: () => void;
  onSelectTab: (tabId: string) => void;
  railFooterControls: ReactNode;
  railImportControls: ReactNode;
  railNavigation: ReactNode;
  tabs: WorkspaceTabListItem[];
  tabsCollapsed: boolean;
  newTabButtonTitle: string;
  blankLabel: string;
};

const WorkspaceTabsRail = memo(function WorkspaceTabsRail({
  activeTabId,
  compactWorkspace,
  messages,
  newTabButtonTitle, blankLabel,
  onCloseTab,
  onNewTab,
  onSelectTab,
  railFooterControls,
  railImportControls,
  railNavigation,
  tabs,
  tabsCollapsed
}: WorkspaceTabsRailProps) {
  return (
    <aside
      aria-hidden={compactWorkspace && tabsCollapsed ? true : undefined}
      aria-label={messages.railLabel}
      className="workspace-tabs-rail"
      data-open={!tabsCollapsed}
    >
      {railNavigation}
      {railImportControls}
      <div className="workspace-tabs-list-actions">
        <button
          aria-label={blankLabel}
          className="workspace-new-tab-button workspace-new-tab-button--list"
          onClick={onNewTab}
          title={newTabButtonTitle}
          type="button"
        >
          <Plus aria-hidden="true" size={17} strokeWidth={2.2} />{blankLabel}
        </button>
      </div>
      <div aria-label={messages.railLabel} className="workspace-tabs-list">
        {tabs.map((tab) => (
          <div className="workspace-tab-row" data-active={tab.id === activeTabId} key={tab.id}>
            <button
              aria-current={tab.id === activeTabId ? "page" : undefined}
              className="workspace-tab-button"
              onClick={() => onSelectTab(tab.id)}
              title={tab.title}
              type="button"
            >
              <span className="workspace-tab-title" aria-label={tab.title}>
                {tab.title.length > 16 && /\.[a-z0-9]{1,9}$/i.test(tab.title) ? (
                  <><span>{tab.title.slice(0, -11)}</span><span>{tab.title.slice(-11)}</span></>
                ) : shortTitle(tab.title)}
              </span>
              <span className="workspace-tab-meta">{tab.sourceLabel}</span>
            </button>
            <button
              aria-label={messages.close(tab.title)}
              className="workspace-tab-close"
              onClick={() => onCloseTab(tab.id)}
              title={messages.close(tab.title)}
              type="button"
            >
              <X aria-hidden="true" size={14} strokeWidth={2.2} />
            </button>
          </div>
        ))}
      </div>
      {railFooterControls}
    </aside>
  );
});

type WorkspacePreviewPaneProps = {
  locale: Locale;
  onTaskSource: (line: number) => void;
  onLinkClick: (href: string) => boolean | void;
  onPreviewScroll: (element: HTMLDivElement) => void;
  previewHeader: ReactNode;
  previewMarkdown: string;
  previewReaderStyle: CSSProperties;
  previewRef: RefObject<HTMLDivElement | null>;
  guideRef: RefObject<HTMLDivElement | null>;
  shiftHeadings?: boolean;
  sourceContext?: RemoteDocumentContext;
};

const WorkspacePreviewPane = memo(function WorkspacePreviewPane({
  locale, guideRef, onLinkClick, onTaskSource, onPreviewScroll, previewHeader, previewMarkdown, previewReaderStyle, previewRef, shiftHeadings = false, sourceContext
}: WorkspacePreviewPaneProps) {
  return (
    <section
      className="workspace-card workspace-pane workspace-pane--preview workspace-preview-shell"
      data-testid="preview-panel"
      data-visible
    >
      {previewHeader}
      <div
        className="workspace-reader-body"
        data-locale={locale}
        data-testid="preview-scroll-region"
        onScroll={(event) => onPreviewScroll(event.currentTarget)}
        ref={previewRef}
        style={previewReaderStyle}
        tabIndex={0}
      >
        <MemoMarkdownRenderer
          onTaskSource={onTaskSource}
          locale={locale}
          markdown={previewMarkdown}
          onLinkClick={onLinkClick}
          shiftHeadings={shiftHeadings}
          sourceContext={sourceContext}
        />
      </div>
      <div ref={guideRef} className="workspace-caret-guide" aria-hidden="true" hidden />
    </section>
  );
});

// A full storage quota must not take down the editor or the download action.
function storePreference(key: string, value: string) {
  try { window.localStorage.setItem(key, value); } catch { /* Preferences are optional. */ }
}

function readPreference(key: string) {
  try { return window.localStorage.getItem(key); } catch { return null; }
}

export type WorkspaceEmbeddedDocument = {
  key: number;
  markdown: string;
  sourceInput: string;
  displayName?: string;
  statusMessage?: string;
};

export type WorkspaceShellViewProps = {
  sourceInput: string;
  markdown: string;
  sourceContext?: RemoteDocumentContext;
  messages: WorkspaceMessages;
  mode?: WorkspaceMode;
  initialStatusMessage?: string;
  initialEditorPresentationMode?: EditorPresentationMode;
  locale?: Locale;
  createShare?: (
    markdown: string,
    title?: string,
    sourceContext?: RemoteDocumentContext
  ) => Promise<CreateShareResult>;
  loadSource?: (input: string) => Promise<LoadedMarkdownSource>;
  tabRestoreStrategy?: WorkspaceTabRestoreStrategy;
  embedded?: boolean;
  embeddedHeaderSlot?: ReactNode;
  embeddedExpandSlot?: ReactNode;
  externalDocument?: WorkspaceEmbeddedDocument;
  onEmbeddedContentChange?: (snapshot: { markdown: string; title: string; sourceInput: string }) => void;
};

export function WorkspaceShellView({
  sourceInput,
  markdown,
  sourceContext,
  messages,
  mode = "split",
  initialStatusMessage,
  initialEditorPresentationMode = "rich",
  locale = defaultLocale,
  createShare = createShareViaApi,
  loadSource = loadMarkdownSourceViaApi,
  tabRestoreStrategy = "restore",
  embedded = false,
  embeddedHeaderSlot,
  embeddedExpandSlot,
  externalDocument,
  onEmbeddedContentChange
}: WorkspaceShellViewProps) {
  const zh = locale === "zh-CN";
  const [recentlyClosed, setRecentlyClosed] = useState<WorkspaceTab[]>([]);
  const [focusTabId, setFocusTabId] = useState("");
  const [storageState, setStorageState] = useState<"pending" | "stored" | "error">("pending");
  const [confirmShare, setConfirmShare] = useState(false);
  const [showFolder, setShowFolder] = useState(true);
  const [tabs, setTabs] = useState<WorkspaceTab[]>(() => [
    createInitialWorkspaceTab(markdown, sourceInput, sourceContext)
  ]);
  const [activeTabId, setActiveTabId] = useState(initialWorkspaceTabId);
  const [currentMarkdown, setEditorText] = useState(markdown);
  const [previewInput, setPreviewInput] = useState(markdown);
  const previewTimerRef = useRef<number | undefined>(undefined);
  const previewDeadlineRef = useRef(0);
  const setCurrentMarkdown = useCallback((value: string) => {
    window.clearTimeout(previewTimerRef.current);
    previewTimerRef.current = undefined;
    setEditorText(value);
    setPreviewInput(value);
  }, []);
  const [currentSource, setCurrentSource] = useState(sourceInput);
  const [currentMode, setCurrentMode] = useState<WorkspaceMode>(mode);
  const [theme, setTheme] = useState<WorkspaceTheme>(() => resolvePreferredWorkspaceTheme({ systemColorScheme: "light" }));
  const [themeStorageReady, setThemeStorageReady] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | undefined>(initialStatusMessage);
  const [documentConversionPending, setDocumentConversionPending] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const [shareCopyState, setShareCopyState] = useState<ShareCopyState>("idle");
  const [editorPresentationMode, setEditorPresentationMode] =
    useState<EditorPresentationMode>(initialEditorPresentationMode);
  const [compactWorkspace, setCompactWorkspace] = useState(false);
  const [previewFont, setPreviewFont] = useState<WorkspacePreviewFont>(defaultPreviewFont);
  const [previewFontSize, setPreviewFontSize] = useState(defaultPreviewFontSize);
  const [previewLineHeight, setPreviewLineHeight] = useState(defaultPreviewLineHeight);
  const [previewMargin, setPreviewMargin] = useState(defaultPreviewMargin);
  const [splitEditorPercent, setSplitEditorPercent] = useState(50);
  const [splitResizing, setSplitResizing] = useState(false);
  const [tabsWidth, setTabsWidth] = useState(defaultTabsWidth);
  const [tabsResizing, setTabsResizing] = useState(false);
  const [tabsCollapsed, setTabsCollapsed] = useState(embedded);
  const autoCollapsedSplitRef = useRef(false);
  const lastExternalDocKeyRef = useRef<number | undefined>(externalDocument?.key);
  const onEmbeddedContentChangeRef = useRef(onEmbeddedContentChange);
  onEmbeddedContentChangeRef.current = onEmbeddedContentChange;
  const [mobileHeaderVisible, setMobileHeaderVisible] = useState(true);
  const [immersiveReaderOpen, setImmersiveReaderOpen] = useState(false);
  const [shortcutHelpOpen, setShortcutHelpOpen] = useState(false);
  const [shortcutPlatform, setShortcutPlatform] = useState<ShortcutPlatform>("windows");
  const [tabsStorageReady, setTabsStorageReady] = useState(false);
  const [tocOpen, setTocOpen] = useState(false);
  const [folderRootHandle, setFolderRootHandle] = useState<FileSystemDirectoryHandle | null>(null);
  const [folderRootName, setFolderRootName] = useState("");
  const [folderFiles, setFolderFiles] = useState<FolderFileEntry[]>([]);
  const [folderPermission, setFolderPermission] = useState<FolderPermissionState>(getFolderCapability());
  const [folderPartial, setFolderPartial] = useState(false);
  const [folderSkippedCount, setFolderSkippedCount] = useState(0);
  const [folderSearchOpen, setFolderSearchOpen] = useState(false);
  const [folderSearchQuery, setFolderSearchQuery] = useState("");
  const [newTabDialogOpen, setNewTabDialogOpen] = useState(false);
  const importRequest = useRef(0);
  const [fileDragActive, setFileDragActive] = useState(false);
  const [saveState, setSaveState] = useState<FolderSaveState>("idle");
  const pageRef = useRef<HTMLDivElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const editorRef = useRef<HTMLElement | null>(null);
  const previewRef = useRef<HTMLDivElement | null>(null);
  const newTabFileInputRef = useRef<HTMLInputElement | null>(null);
  const [exportTarget, setExportTarget] = useState<"html" | "pdf" | null>(null);
  const exportRef = useRef<HTMLDivElement>(null);
  const statusAutoDismissTimeoutRef = useRef<number | undefined>(undefined);
  const shareCopyResetTimeoutRef = useRef<number | undefined>(undefined);
  const skipNextModePersistRef = useRef(false);
  const skipNextTabsWidthPersistRef = useRef(false);
  const tabsResizeStartRef = useRef<{ clientX: number; width: number } | null>(null);
  const guideRef = useRef<HTMLDivElement>(null);
  const caretTracker = useRef<ReturnType<typeof createPreviewCaret> | null>(null);
  const lastMobilePreviewScrollTopRef = useRef(0);
  const processedShareSourceRef = useRef("");
  const renderedDocumentKeysRef = useRef(new Set<string>());
  const shareUrlRef = useRef(shareUrl);
  shareUrlRef.current = shareUrl;
  const shareCopyStateRef = useRef<ShareCopyState>("idle");
  const currentModeRef = useRef<WorkspaceMode>(currentMode);
  currentModeRef.current = currentMode;

  const handleWorkspaceModeChange = useCallback((nextMode: WorkspaceMode) => {
    autoCollapsedSplitRef.current = false;
    setMobileHeaderVisible(true);
    setCurrentMode(nextMode === "split" && readCompactViewport() ? "preview" : nextMode);
  }, []);

  const handleTaskSource = useCallback((line: number) => {
    setEditorPresentationMode("raw");
    setCurrentMode(mode => mode === "split" ? "split" : "editor");
    setMobileHeaderVisible(true);
    requestAnimationFrame(() => focusTaskSource(editorRef.current, line));
  }, []);

  const showShareCopyState = useCallback((state: ShareCopyState) => {
    window.clearTimeout(shareCopyResetTimeoutRef.current);

    if (shareCopyStateRef.current !== state) {
      shareCopyStateRef.current = state;
      setShareCopyState(state);
    }

    if (state !== "idle") {
      shareCopyResetTimeoutRef.current = window.setTimeout(() => {
        shareCopyStateRef.current = "idle";
        setShareCopyState("idle");
      }, 1500);
    }
  }, []);

  const tabsSaveTimerRef = useRef<number | undefined>(undefined);
  const lastTabsSaveScheduledAtRef = useRef(0);
  const idleTabsSaveHandleRef = useRef<{ id: number; kind: "idle" | "timeout" } | null>(null);
  const draftSaveTimerRef = useRef<number | undefined>(undefined);
  const lastDraftSaveScheduledAtRef = useRef(0);
  const tabsStorageReadyRef = useRef(false);
  const pendingPreviewScrollRestoreRef = useRef<number | null>(0);
  const activePreviewScrollTopRef = useRef(0);
  const pendingProgrammaticScrollCountRef = useRef(0);
  const programmaticScrollSuppressionRef = useRef(
    new WeakMap<
      HTMLElement,
      {
        expiresAt: number;
        targetTop: number;
      }
    >()
  );
  const paneScrollFrameRef = useRef<number | null>(null);
  const pendingPaneScrollRef = useRef<PaneScrollPair | null>(null);
  const tabsRef = useRef(tabs);
  const activeTabIdRef = useRef(activeTabId);
  const restoredStoredTabsRef = useRef(false);
  const latestMarkdownRef = useRef(currentMarkdown);
  const latestSourceRef = useRef(currentSource);
  latestMarkdownRef.current = currentMarkdown;
  latestSourceRef.current = currentSource;
  tabsRef.current = tabs;
  activeTabIdRef.current = activeTabId;
  const tabMetadataCacheRef = useRef(
    new WeakMap<
      WorkspaceTab,
      {
        messages: WorkspaceMessages;
        sourceLabel: string;
        title: string;
      }
    >()
  );
  const lastExternalMarkdownRef = useRef(markdown);
  const lastExternalSourceContextRef = useRef(sourceContext);
  const pendingFolderHashRef = useRef<string | undefined>(undefined);
  const lastStoredDraftRef = useRef<string | null>(null);
  const openFolderFileRef = useRef<((path: string, hash?: string) => Promise<boolean>) | null>(null);
  const previewLinkContextRef = useRef({
    activeFolderPath: undefined as string | undefined,
    folderFiles: [] as FolderFileEntry[],
    folderMessages: messages.folder
  });
  const previewMarkdown = useDeferredValue(previewInput);
  const previewMarkdownRef = useRef(previewMarkdown);
  // A deferred render may yield before the preview DOM has the new source positions.
  useLayoutEffect(() => {
    previewMarkdownRef.current = previewMarkdown;
  }, [previewMarkdown]);
  const markdownHeadings = useMemo(() => extractHeadings(previewMarkdown), [previewMarkdown]);
  const [renderedHeadings, setRenderedHeadings] = useState<ExtractedHeading[]>([]);
  const stableHeadingsRef = useRef<ExtractedHeading[]>([]);
  const headings = useMemo(() => {
    const nextHeadings = markdownHeadings.length > 0 ? markdownHeadings : renderedHeadings;

    if (areHeadingsEqual(stableHeadingsRef.current, nextHeadings)) {
      return stableHeadingsRef.current;
    }

    stableHeadingsRef.current = nextHeadings;
    return nextHeadings;
  }, [markdownHeadings, renderedHeadings]);
  const hasHeadings = headings.length > 0;
  const documentTitle = useMemo(
    () => deriveDocumentTitle(previewMarkdown, currentSource, headings, messages),
    [currentSource, headings, messages, previewMarkdown]
  );
  const sourceLabel = useMemo(() => describeSource(currentSource), [currentSource]);
  const hasCurrentDocument = currentMarkdown.length > 0 && /\S/.test(currentMarkdown);
  const activeTab = tabs.find((tab) => tab.id === activeTabId) ?? tabs[0];
  const activeTabFolderPath = activeTab?.sourceKind === "folder-file" ? activeTab.folderFilePath : undefined;
  const activeSourceFolderPath = folderRootHandle ? readFolderPathFromSourceInput(currentSource) : undefined;
  const activeFolderPath = activeTabFolderPath ?? activeSourceFolderPath;
  previewLinkContextRef.current = {
    activeFolderPath,
    folderFiles,
    folderMessages: messages.folder
  };
  const selectedFolderDirectory = activeFolderPath ? getFolderPathDirectory(activeFolderPath) : "/";
  const activeFolderEntry = activeFolderPath
    ? folderFiles.find((file) => file.path === activeFolderPath)
    : undefined;
  const isActiveFolderDocument = Boolean(activeFolderPath && activeFolderEntry);
  const activeFolderDirty = useMemo(
    () => isActiveFolderDocument && activeTab?.savedMarkdownHash !== hashMarkdown(currentMarkdown),
    [activeTab?.savedMarkdownHash, isActiveFolderDocument, currentMarkdown]
  );
  const activeTabSourceLabel = useMemo(
    () => sourceLabel || messages.document.localDraft,
    [messages.document.localDraft, sourceLabel]
  );
  const tabItems = useMemo(
    () =>
      tabs.map((tab) => {
        if (
          tab.id === activeTabId &&
          !(latestMarkdownRef.current === tab.markdown && previewMarkdownRef.current !== tab.markdown)
        ) {
          return {
            ...tab,
            sourceLabel: activeTabSourceLabel,
            title: tab.displayName || documentTitle
          };
        }

        const cached = tabMetadataCacheRef.current.get(tab);

        if (cached && cached.messages === messages) {
          return {
            ...tab,
            sourceLabel: cached.sourceLabel,
            title: cached.title
          };
        }

        const nextMeta = {
          messages,
          sourceLabel: getWorkspaceTabSourceLabel(tab, messages),
          title: getWorkspaceTabTitle(tab, messages)
        };
        tabMetadataCacheRef.current.set(tab, nextMeta);

        return {
          ...tab,
          sourceLabel: nextMeta.sourceLabel,
          title: nextMeta.title
        };
      }),
    [activeTabId, activeTabSourceLabel, documentTitle, messages, tabs]
  );
  const workspaceGridStyle = useMemo(
    () =>
      currentMode === "split"
        ? ({
            "--workspace-editor-fr": `${splitEditorPercent}fr`,
            "--workspace-preview-fr": `${100 - splitEditorPercent}fr`
          } as CSSProperties)
        : undefined,
    [currentMode, splitEditorPercent]
  );
  const workspacePageStyle = useMemo(
    () =>
      ({
        "--workspace-tabs-width": `${tabsWidth}px`
      }) as CSSProperties,
    [tabsWidth]
  );
  const previewReaderStyle = useMemo(
    () =>
      ({
        "--workspace-preview-font-family": getWorkspacePreviewFontStack(previewFont),
        "--workspace-preview-font-size": `${previewFontSize}px`,
        "--workspace-preview-line-height": `${previewLineHeight / 100}`,
        "--workspace-preview-inline-margin": getPreviewMarginCss(previewMargin)
      }) as CSSProperties,
    [previewFont, previewFontSize, previewLineHeight, previewMargin]
  );
  const shortcutHelpDefinitions = useMemo(
    () => [...workspaceShortcutDefinitions.filter(item =>
      (item.id !== "folder-search" || folderRootHandle) && (item.id !== "split-mode" || !compactWorkspace)
    ), ...editorShortcutDefinitions],
    [folderRootHandle, compactWorkspace]
  );

  useEffect(() => {
    setShortcutPlatform(getShortcutPlatform());
  }, []);

  useEffect(() => {
    if (!exportTarget || previewMarkdown !== latestMarkdownRef.current) return;
    const preview = previewRef.current ?? exportRef.current;
    if (!preview) return;
    if (exportTarget === "html") void exportCurrentPreviewHtml(preview);
    else printPreview();
    setExportTarget(null);
  }, [exportTarget, previewMarkdown]);

  const getWorkspaceShortcutTitle = useCallback(
    (label: string, id: ShortcutId) => {
      const shortcut = getShortcutById(workspaceShortcutDefinitions, id);

      return shortcut ? shortcutTitle(label, shortcut.combo, shortcutPlatform) : label;
    },
    [shortcutPlatform]
  );

  const previewTypographyShortcutTitles = useMemo(
    () => ({
      decreaseFont: getWorkspaceShortcutTitle(messages.preview.decreaseFont, "decrease-font"),
      increaseFont: getWorkspaceShortcutTitle(messages.preview.increaseFont, "increase-font"),
      decreaseLineHeight: getWorkspaceShortcutTitle(messages.preview.decreaseLineHeight, "decrease-line-height"),
      increaseLineHeight: getWorkspaceShortcutTitle(messages.preview.increaseLineHeight, "increase-line-height"),
      decreaseMargin: getWorkspaceShortcutTitle(messages.preview.decreaseMargin, "decrease-margin"),
      increaseMargin: getWorkspaceShortcutTitle(messages.preview.increaseMargin, "increase-margin")
    }),
    [getWorkspaceShortcutTitle, messages.preview]
  );

  function collapseTabsForReading() {
    if (compactWorkspace) {
      setTabsCollapsed(true);
    }
  }

  const getCurrentPreviewScrollTop = useCallback(() => {
    return Math.max(0, Math.round(previewRef.current?.scrollTop ?? activePreviewScrollTopRef.current ?? 0));
  }, []);

  const flushStoredWorkspaceTabs = useCallback(() => {
    if (embedded || !tabsStorageReadyRef.current) {
      return;
    }

    try {
      writeStoredWorkspaceTabs(
        getActiveWorkspaceTabsSnapshot(
          tabsRef.current, activeTabIdRef.current, latestMarkdownRef.current,
          latestSourceRef.current, getCurrentPreviewScrollTop()
        ),
        activeTabIdRef.current
      );
      setStorageState("stored");
      return true;
    } catch {
      setStorageState("error");
    }
  }, [getCurrentPreviewScrollTop]);

  const cancelIdleWorkspaceTabsWrite = useCallback(() => {
    const pending = idleTabsSaveHandleRef.current;

    if (!pending) {
      return;
    }

    idleTabsSaveHandleRef.current = null;

    if (pending.kind === "idle" && typeof window.cancelIdleCallback === "function") {
      window.cancelIdleCallback(pending.id);
      return;
    }

    window.clearTimeout(pending.id);
  }, []);

  const scheduleStoredWorkspaceTabsWrite = useCallback(() => {
    if (embedded || !tabsStorageReadyRef.current) {
      return;
    }

    const now = typeof performance !== "undefined" ? performance.now() : Date.now();

    if (tabsSaveTimerRef.current !== undefined && now - lastTabsSaveScheduledAtRef.current < 60) {
      return;
    }

    lastTabsSaveScheduledAtRef.current = now;
    cancelIdleWorkspaceTabsWrite();
    window.clearTimeout(tabsSaveTimerRef.current);
    tabsSaveTimerRef.current = window.setTimeout(() => {
      tabsSaveTimerRef.current = undefined;
      flushStoredWorkspaceTabs();
    }, 260);
  }, [cancelIdleWorkspaceTabsWrite, flushStoredWorkspaceTabs]);

  const scheduleIdleWorkspaceTabsWrite = useCallback(() => {
    if (!tabsStorageReadyRef.current || tabsSaveTimerRef.current !== undefined) {
      return;
    }

    // Idle callbacks can run between every two scroll frames. Coalesce a
    // gesture first so serializing all open documents stays out of scrolling.
    cancelIdleWorkspaceTabsWrite();
    const flush = () => {
      idleTabsSaveHandleRef.current = null;
      flushStoredWorkspaceTabs();
    };
    const id = window.setTimeout(() => {
      if (typeof window.requestIdleCallback === "function") {
        const idleId = window.requestIdleCallback(flush, { timeout: 1200 });
        idleTabsSaveHandleRef.current = { id: idleId, kind: "idle" };
      } else {
        flush();
      }
    }, 220);
    idleTabsSaveHandleRef.current = { id, kind: "timeout" };
  }, [cancelIdleWorkspaceTabsWrite, flushStoredWorkspaceTabs]);

  const setProgrammaticScrollTop = useCallback((target: HTMLElement, nextScrollTop: number) => {
    const now = typeof performance !== "undefined" ? performance.now() : Date.now();
    const hadEntry = programmaticScrollSuppressionRef.current.has(target);
    const entry = {
      targetTop: nextScrollTop,
      expiresAt: now + 120
    };

    programmaticScrollSuppressionRef.current.set(target, entry);
    if (!hadEntry) {
      pendingProgrammaticScrollCountRef.current += 1;
    }
    target.scrollTop = nextScrollTop;
    entry.targetTop = target.scrollTop;
  }, []);

  const consumeProgrammaticScrollEcho = useCallback((element: HTMLElement) => {
    if (pendingProgrammaticScrollCountRef.current === 0) {
      return false;
    }

    const suppression = programmaticScrollSuppressionRef.current.get(element);

    if (!suppression) {
      return false;
    }

    programmaticScrollSuppressionRef.current.delete(element);
    pendingProgrammaticScrollCountRef.current = Math.max(0, pendingProgrammaticScrollCountRef.current - 1);

    const now = typeof performance !== "undefined" ? performance.now() : Date.now();

    if (now > suppression.expiresAt) {
      return false;
    }

    return Math.abs(element.scrollTop - suppression.targetTop) <= 2;
  }, []);

  function queuePreviewScrollRestore(scrollTop = 0) {
    const normalizedScrollTop = Math.max(0, Math.round(scrollTop));

    activePreviewScrollTopRef.current = normalizedScrollTop;
    pendingPreviewScrollRestoreRef.current = normalizedScrollTop;
    lastMobilePreviewScrollTopRef.current = normalizedScrollTop;
  }

  const handlePreviewScroll = useCallback(
    (scrollTop: number) => {
      const normalizedScrollTop = Math.max(0, Math.round(scrollTop));

      if (activePreviewScrollTopRef.current === normalizedScrollTop) {
        return;
      }

      activePreviewScrollTopRef.current = normalizedScrollTop;
      scheduleIdleWorkspaceTabsWrite();
    },
    [scheduleIdleWorkspaceTabsWrite]
  );

  const compactWorkspaceRef = useRef(compactWorkspace);
  compactWorkspaceRef.current = compactWorkspace;

  const updateMobileChromeFromPreviewScroll = useCallback((scrollTop: number) => {
    if (!compactWorkspaceRef.current) {
      return;
    }

    const lastScrollTop = lastMobilePreviewScrollTopRef.current;
    const delta = scrollTop - lastScrollTop;

    lastMobilePreviewScrollTopRef.current = scrollTop;

    if (scrollTop <= 12) {
      setMobileHeaderVisible(true);
      return;
    }

    if (delta > 8) {
      setMobileHeaderVisible(false);
      return;
    }

    if (delta < -8) {
      setMobileHeaderVisible(true);
    }
  }, []);

  function isCompactViewport() {
    return readCompactViewport();
  }

  function persistWorkspaceDraft(nextMarkdown: string) {
    if (embedded || lastStoredDraftRef.current === nextMarkdown) {
      return;
    }

    try {
      window.localStorage.setItem(workspaceDraftStorageKey, nextMarkdown);
      lastStoredDraftRef.current = nextMarkdown;
    } catch {
      // Tab storage is authoritative. The single-document fallback may exceed quota.
      setStorageState("error");
    }
  }

  useLayoutEffect(() => {
    if (typeof window.matchMedia !== "function") {
      return;
    }

    const query = window.matchMedia("(max-width: 720px)");

    function syncCompactWorkspace() {
      if (window.innerWidth > 0 && window.innerWidth < 100) {
        return;
      }

      const nextCompact = query.matches;
      const isNarrow = nextCompact || window.matchMedia?.("(max-width: 900px)").matches;

      setCompactWorkspace(nextCompact);

      if (embedded) {
        setTabsCollapsed(true);
        if (isNarrow) {
          setCurrentMode((current) => {
            if (current !== "split") return current;
            autoCollapsedSplitRef.current = true;
            return "preview";
          });
        } else if (autoCollapsedSplitRef.current) {
          autoCollapsedSplitRef.current = false;
          setCurrentMode((current) => (current === "preview" ? "split" : current));
        }
        return;
      }

      if (nextCompact || window.matchMedia?.("(max-width: 1100px)").matches) setTabsCollapsed(true);
      if (isNarrow) {
        setCurrentMode((current) => (current === "split" ? "preview" : current));
      }
    }

    syncCompactWorkspace();
    query.addEventListener("change", syncCompactWorkspace);
    const tablet = window.matchMedia("(max-width: 1100px)");
    const narrow = window.matchMedia("(max-width: 900px)");
    tablet.addEventListener("change", syncCompactWorkspace);
    narrow.addEventListener("change", syncCompactWorkspace);

    return () => {
      query.removeEventListener("change", syncCompactWorkspace);
      tablet.removeEventListener("change", syncCompactWorkspace);
      narrow.removeEventListener("change", syncCompactWorkspace);
    };
  }, []);

  useLayoutEffect(() => {
    if (currentMode === "editor" || markdownHeadings.length > 0) {
      setRenderedHeadings((current) => (current.length > 0 ? [] : current));
      return;
    }

    const nextHeadings = readRenderedPreviewHeadings(previewRef.current);

    setRenderedHeadings((current) => (areHeadingsEqual(current, nextHeadings) ? current : nextHeadings));
  }, [currentMode, markdownHeadings.length, previewMarkdown]);

  useEffect(() => {
    const shareSource = parseShareSourceInput(currentSource);

    if (!shareSource || processedShareSourceRef.current === currentSource) {
      return;
    }

    processedShareSourceRef.current = currentSource;

    trackProductEvent("workspace_share_source_opened", {
      locale,
      share_action: shareSource.action,
      source_kind: "share"
    });

    if (shareSource.action === "copy") {
      upsertRecentActivity(
        createShareCopyRecentActivityItem({
          shareId: shareSource.shareId,
          title: deriveRecentActivityTitle(latestMarkdownRef.current, currentSource, messages),
          href: getShareWorkspaceHref(shareSource.shareId, "copy", locale)
        })
      );
    }

    if (shareSource.action === "template") {
      upsertRecentActivity(
        createShareTemplateRecentActivityItem({
          shareId: shareSource.shareId,
          title: deriveRecentActivityTitle(latestMarkdownRef.current, currentSource, messages),
          href: getShareWorkspaceHref(shareSource.shareId, "template", locale)
        })
      );
    }
  }, [currentSource, locale, messages]);

  useEffect(() => {
    if (!hasCurrentDocument) {
      return;
    }

    const sourceKind = getAnalyticsSourceKind(currentSource, activeTab?.sourceKind);
    const documentKey = `${activeTabId}:${sourceKind}:${currentSource}`;

    if (renderedDocumentKeysRef.current.has(documentKey)) {
      return;
    }

    renderedDocumentKeysRef.current.add(documentKey);
    trackProductEvent("first_render", {
      content_size_bucket: getContentSizeBucket(latestMarkdownRef.current.length),
      locale,
      source_kind: sourceKind,
      surface: "workspace"
    });
  }, [activeTab?.sourceKind, activeTabId, currentSource, hasCurrentDocument, locale]);

  useEffect(() => {
    if (shareUrlRef.current) {
      shareUrlRef.current = "";
      setShareUrl("");
    }
    if (shareCopyStateRef.current !== "idle") {
      showShareCopyState("idle");
    }
  }, [currentMarkdown, showShareCopyState]);

  useEffect(() => {
    if (embedded) {
      return;
    }

    setRecentlyClosed(readClosedTabs());
    const storedTabs = readStoredWorkspaceTabs();

    if (!storedTabs) {
      tabsStorageReadyRef.current = true;
      setTabsStorageReady(true);
      return;
    }

    restoredStoredTabsRef.current = true;

    if (tabRestoreStrategy === "merge") {
      const initialTab = createWorkspaceTab(markdown, sourceInput, undefined, sourceContext);
      const nextTabs = [initialTab, ...storedTabs.tabs];

      tabsRef.current = nextTabs;
      activeTabIdRef.current = initialTab.id;
      latestMarkdownRef.current = initialTab.markdown;
      latestSourceRef.current = initialTab.sourceInput;
      setTabs(nextTabs);
      setActiveTabId(initialTab.id);
      setCurrentMarkdown(initialTab.markdown);
      setCurrentSource(initialTab.sourceInput);
      queuePreviewScrollRestore(initialTab.previewScrollTop ?? 0);
      tabsStorageReadyRef.current = true;
      setTabsStorageReady(true);
      return;
    }

    const activeStoredTab =
      storedTabs.tabs.find((tab) => tab.id === storedTabs.activeTabId) ?? storedTabs.tabs[0];

    tabsRef.current = storedTabs.tabs;
    activeTabIdRef.current = activeStoredTab.id;
    latestMarkdownRef.current = activeStoredTab.markdown;
    latestSourceRef.current = activeStoredTab.sourceInput;
    setTabs(storedTabs.tabs);
    setActiveTabId(activeStoredTab.id);
    setCurrentMarkdown(activeStoredTab.markdown);
    setCurrentSource(activeStoredTab.sourceInput);
    queuePreviewScrollRestore(activeStoredTab.previewScrollTop ?? 0);
    tabsStorageReadyRef.current = true;
    setTabsStorageReady(true);
  }, []);

  useEffect(() => {
    if (embedded || !tabsStorageReady) {
      return;
    }

    setStorageState(current => current === "error" ? current : "pending");
    scheduleStoredWorkspaceTabsWrite();
  }, [activeTabId, currentSource, embedded, scheduleStoredWorkspaceTabsWrite, tabs, tabsStorageReady]);

  useLayoutEffect(() => {
    // Wait for the new tab's layout. The previous preview can be shorter and
    // would clamp the saved position to the wrong document's scroll range.
    if (currentMode === "editor" || pendingPreviewScrollRestoreRef.current === null ||
      previewMarkdown !== latestMarkdownRef.current) {
      return;
    }

    const preview = previewRef.current;

    if (!preview) {
      return;
    }

    const nextScrollTop = pendingPreviewScrollRestoreRef.current;

    setProgrammaticScrollTop(preview, nextScrollTop);
    activePreviewScrollTopRef.current = nextScrollTop;
    lastMobilePreviewScrollTopRef.current = nextScrollTop;
    pendingPreviewScrollRestoreRef.current = null;
  }, [activeTabId, currentMode, previewMarkdown, setProgrammaticScrollTop]);

  useEffect(() => {
    if (embedded) {
      return;
    }

    const saveDraft = () => {
      window.clearTimeout(tabsSaveTimerRef.current);
      tabsSaveTimerRef.current = undefined;
      cancelIdleWorkspaceTabsWrite();
      window.clearTimeout(draftSaveTimerRef.current);
      draftSaveTimerRef.current = undefined;
      persistWorkspaceDraft(latestMarkdownRef.current);
      flushStoredWorkspaceTabs();
    };

    window.addEventListener("pagehide", saveDraft);

    return () => {
      saveDraft();
      window.removeEventListener("pagehide", saveDraft);
    };
  }, [cancelIdleWorkspaceTabsWrite, embedded, flushStoredWorkspaceTabs]);

  useEffect(() => {
    if (embedded || lastStoredDraftRef.current === currentMarkdown) {
      return;
    }

    const now = typeof performance !== "undefined" ? performance.now() : Date.now();

    if (draftSaveTimerRef.current !== undefined && now - lastDraftSaveScheduledAtRef.current < 60) {
      return;
    }

    lastDraftSaveScheduledAtRef.current = now;
    window.clearTimeout(draftSaveTimerRef.current);
    draftSaveTimerRef.current = window.setTimeout(() => {
      draftSaveTimerRef.current = undefined;
      persistWorkspaceDraft(latestMarkdownRef.current);
    }, 320);
  }, [currentMarkdown]);

  useEffect(() => {
    if (lastExternalMarkdownRef.current === markdown) {
      return;
    }

    lastExternalMarkdownRef.current = markdown;

    if (restoredStoredTabsRef.current) {
      return;
    }

    setCurrentMarkdown(markdown);
  }, [markdown]);

  useEffect(() => {
    if (lastExternalSourceContextRef.current === sourceContext) {
      return;
    }

    lastExternalSourceContextRef.current = sourceContext;

    if (restoredStoredTabsRef.current) {
      return;
    }

    updateActiveTabMetadata({ sourceContext });
  }, [sourceContext]);

  useEffect(() => {
    if (embedded) {
      const syncSiteTheme = () => {
        setTheme(getReaderColorScheme() === "dark" ? "night" : "paper");
      };
      syncSiteTheme();
      const observer = typeof MutationObserver !== "undefined"
        ? new MutationObserver(syncSiteTheme)
        : null;
      observer?.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-theme", "data-site-theme-mode"]
      });
      const darkMedia = typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-color-scheme: dark)")
        : null;
      darkMedia?.addEventListener?.("change", syncSiteTheme);
      const settings = readPreviewSettings(readPreference);
      if (isWorkspacePreviewFont(settings.font)) setPreviewFont(settings.font);
      setPreviewFontSize(settings.size);
      setPreviewLineHeight(settings.height);
      setPreviewMargin(settings.margin);
      return () => {
        observer?.disconnect();
        darkMedia?.removeEventListener?.("change", syncSiteTheme);
      };
    }

    const storedLightTheme = readPreference(workspaceThemeStorageKeys.light);
    const storedDarkTheme = readPreference(workspaceThemeStorageKeys.dark);
    const legacyTheme =
      readPreference(workspaceThemeStorageKeys.template) ??
      readPreference(workspaceThemeStorageKeys.theme);
    const storedMode = readPreference(workspaceModeStorageKey);
    const storedSplitPercent = Number.parseFloat(readPreference(workspaceSplitStorageKey) ?? "");
    const storedTabsWidth = Number.parseFloat(readPreference(workspaceTabsWidthStorageKey) ?? "");
    const storedTabsCollapsed = readPreference(workspaceTabsCollapsedStorageKey);
    const validLegacyTheme = isWorkspaceTheme(legacyTheme) ? legacyTheme : null;
    const legacyColorScheme = validLegacyTheme ? getWorkspaceThemeColorScheme(validLegacyTheme) : null;

    if (validLegacyTheme && legacyColorScheme === "light" && !storedLightTheme) {
      storePreference(workspaceThemeStorageKeys.light, validLegacyTheme);
    } else if (validLegacyTheme && legacyColorScheme === "dark" && !storedDarkTheme) {
      storePreference(workspaceThemeStorageKeys.dark, validLegacyTheme);
    }

    setTheme(
      resolvePreferredWorkspaceTheme({
        legacyTheme: validLegacyTheme,
        storedDarkTheme,
        storedLightTheme,
        systemColorScheme: getReaderColorScheme()
      })
    );
    setThemeStorageReady(true);

    if (Number.isFinite(storedSplitPercent)) {
      setSplitEditorPercent(clampSplitPercent(storedSplitPercent));
    }

    if (Number.isFinite(storedTabsWidth)) {
      skipNextTabsWidthPersistRef.current = true;
      setTabsWidth(clampTabsWidth(storedTabsWidth));
    }

    const compactViewport =
      typeof window.matchMedia === "function" && window.matchMedia("(max-width: 720px)").matches;
    const restoredMode = isWorkspaceMode(storedMode)
      ? (compactViewport || window.matchMedia?.("(max-width: 900px)").matches) && storedMode === "split"
        ? "preview"
        : storedMode
      : null;

    if (restoredMode) {
      skipNextModePersistRef.current = true;
      setCurrentMode(restoredMode);
    }

    if (compactViewport) {
      setTabsCollapsed(true);
      if (!restoredMode) {
        setCurrentMode((current) => (current === "split" ? "preview" : current));
      }
    } else if (window.matchMedia?.("(max-width: 1100px)").matches) {
      setTabsCollapsed(true);
    } else if (storedTabsCollapsed === "true" || storedTabsCollapsed === "false") {
      setTabsCollapsed(storedTabsCollapsed === "true");
    }

    const settings = readPreviewSettings(readPreference);
    if (isWorkspacePreviewFont(settings.font)) setPreviewFont(settings.font);
    setPreviewFontSize(settings.size);
    setPreviewLineHeight(settings.height);
    setPreviewMargin(settings.margin);
  }, []);

  useEffect(() => {
    if (embedded) {
      return;
    }

    if (!compactWorkspace) {
      setMobileHeaderVisible(true);
      return;
    }

    setTabsCollapsed(true);
    setMobileHeaderVisible(true);
    setCurrentMode((current) => (current === "split" ? "preview" : current));
  }, [compactWorkspace, embedded]);

  useEffect(() => {
    if (embedded) return;
    storePreference(workspaceSplitStorageKey, String(Math.round(splitEditorPercent)));
  }, [embedded, splitEditorPercent]);

  useEffect(() => {
    if (embedded) return;
    if (skipNextTabsWidthPersistRef.current) {
      skipNextTabsWidthPersistRef.current = false;
      return;
    }

    storePreference(workspaceTabsWidthStorageKey, String(Math.round(tabsWidth)));
  }, [embedded, tabsWidth]);

  useEffect(() => {
    if (embedded) return;
    if (skipNextModePersistRef.current) {
      skipNextModePersistRef.current = false;
      return;
    }

    storePreference(workspaceModeStorageKey, currentMode);
  }, [currentMode, embedded]);

  useEffect(() => {
    if (embedded) return;
    storePreference(workspaceTabsCollapsedStorageKey, String(tabsCollapsed));
  }, [embedded, tabsCollapsed]);

  useEffect(() => {
    if (embedded || !themeStorageReady) return;
    storePreference(workspacePreviewFontStorageKey, previewFont);
    storePreference(readerDefaultsKey, "1");
  }, [embedded, themeStorageReady, previewFont]);

  useEffect(() => {
    if (!embedded && themeStorageReady) storePreference(workspacePreviewFontSizeStorageKey, String(previewFontSize));
  }, [embedded, themeStorageReady, previewFontSize]);

  useEffect(() => {
    if (!embedded && themeStorageReady) storePreference(workspacePreviewLineHeightStorageKey, String(previewLineHeight));
  }, [embedded, themeStorageReady, previewLineHeight]);

  useEffect(() => {
    if (!embedded && themeStorageReady) storePreference(workspacePreviewMarginStorageKey, String(previewMargin));
  }, [embedded, themeStorageReady, previewMargin]);

  useEffect(() => {
    window.clearTimeout(statusAutoDismissTimeoutRef.current);

    if (!statusMessage || documentConversionPending || newTabDialogOpen) {
      return;
    }

    statusAutoDismissTimeoutRef.current = window.setTimeout(() => {
      setStatusMessage((current) => (current === statusMessage ? undefined : current));
    }, statusAutoDismissDelayMs);

    return () => {
      window.clearTimeout(statusAutoDismissTimeoutRef.current);
    };
  }, [documentConversionPending, newTabDialogOpen, statusMessage]);

  useEffect(() => {
    if (embedded || !themeStorageReady) {
      return;
    }

    document.documentElement.dataset.theme = theme;
    storePreference(
      getWorkspaceThemeColorScheme(theme) === "dark" ? workspaceThemeStorageKeys.dark : workspaceThemeStorageKeys.light,
      theme
    );
    storePreference(workspaceThemeStorageKeys.template, theme);
    storePreference(workspaceThemeStorageKeys.theme, theme);
  }, [embedded, theme, themeStorageReady]);

  useEffect(() => {
    if (restoredStoredTabsRef.current) {
      return;
    }

    setCurrentSource(sourceInput);
  }, [sourceInput]);

  useEffect(() => {
    setStatusMessage(initialStatusMessage);
  }, [initialStatusMessage]);

  useEffect(() => {
    if (embedded) {
      return;
    }

    const params = new URLSearchParams(window.location.search);

    if (params.has("source") && !params.get("source")?.trim()) {
      const cleanEmptySourceUrl = new URL(window.location.href);
      cleanEmptySourceUrl.searchParams.delete("source");
      window.history.replaceState(window.history.state, "", cleanEmptySourceUrl.href);
    }

    if (params.get("import") !== "file") {
      return;
    }

    const pendingImport = parsePendingWorkspaceImport(
      window.localStorage.getItem(pendingWorkspaceImportKey)
    );

    window.localStorage.removeItem(pendingWorkspaceImportKey);
    const cleanUrl = new URL(window.location.href);
    cleanUrl.searchParams.delete("import");
    cleanUrl.searchParams.delete("entry");
    window.history.replaceState(window.history.state, "", cleanUrl.href);

    if (!pendingImport) {
      setStatusMessage(zh ? "未找到要打开的文档，请重新选择。" : "Could not open the selected document. Please choose it again.");
      return;
    }

    openImportedFileTab(
      pendingImport.markdown,
      pendingImport.sourceInput,
      pendingImport.statusMessage ?? messages.status.loadedFile("Markdown file")
    );
  }, []);

  useEffect(() => {
    if (embedded) {
      return;
    }

    void restoreFolderSession();
  }, [embedded]);

  useEffect(() => {
    if (embedded) {
      return;
    }

    const launchQueue = (window as PwaLaunchWindow).launchQueue;

    if (!launchQueue || typeof launchQueue.setConsumer !== "function") {
      return;
    }

    launchQueue.setConsumer((launchParams) => {
      const fileHandles = launchParams.files?.filter((fileHandle) => typeof fileHandle.getFile === "function") ?? [];

      if (fileHandles.length === 0) {
        return;
      }

      void (async () => {
        try {
          for (const fileHandle of fileHandles) {
            const file = await fileHandle.getFile();
            await openFileInNewTab(file);
          }
        } catch (error) {
          setStatusMessage(error instanceof Error ? error.message : messages.status.readFileFailed);
        }
      })();
    });
  }, []);

  useEffect(() => {
    return () => {
      window.clearTimeout(shareCopyResetTimeoutRef.current);
      window.clearTimeout(previewTimerRef.current);
      window.clearTimeout(tabsSaveTimerRef.current);
      cancelIdleWorkspaceTabsWrite();
      window.clearTimeout(draftSaveTimerRef.current);

      if (paneScrollFrameRef.current !== null) {
        window.cancelAnimationFrame(paneScrollFrameRef.current);
      }
    };
  }, [cancelIdleWorkspaceTabsWrite]);

  useEffect(() => {
    if (!splitResizing) {
      return;
    }

    document.body.classList.add("workspace-is-resizing");

    return () => {
      document.body.classList.remove("workspace-is-resizing");
    };
  }, [splitResizing]);

  useLayoutEffect(() => {
    const editor = editorRef.current;
    const preview = previewRef.current;
    const guide = guideRef.current;
    if (currentMode !== "split" || !editor || !preview || !guide) return;
    const tracker = createPreviewCaret(
      editor, preview, guide,
      () => previewMarkdownRef.current === latestMarkdownRef.current ? previewMarkdownRef.current : null,
      setProgrammaticScrollTop,
      () => { pendingPaneScrollRef.current = null; }
    );
    caretTracker.current = tracker;
    return () => {
      tracker.destroy();
      caretTracker.current = null;
    };
  }, [activeTabId, currentMode, editorPresentationMode, setProgrammaticScrollTop]);

  useLayoutEffect(() => {
    caretTracker.current?.refresh();
  }, [previewMarkdown, previewFont, previewFontSize, previewLineHeight, previewMargin, theme]);

  useEffect(() => {
    if (!isActiveFolderDocument) {
      setSaveState("idle");
      return;
    }

    if (!activeFolderDirty) {
      setSaveState((current) => (current === "saving" ? current : "saved"));
      return;
    }

    if (saveState === "failed" || saveState === "conflict") return;
    setSaveState((current) => (current === "saving" ? current : "dirty"));

    if (!activeTab?.hasExplicitSave || saveState === "saving") {
      return;
    }

    const saveTimer = window.setTimeout(() => {
      void saveCurrentFolderFile();
    }, 1200);

    return () => {
      window.clearTimeout(saveTimer);
    };
  }, [activeFolderDirty, activeTab?.hasExplicitSave, isActiveFolderDocument, saveState]);

  useEffect(() => {
    function handleWorkspaceShortcut(event: KeyboardEvent) {
      if (event.isComposing || event.defaultPrevented) {
        return;
      }

      if (embedded) {
        const hasOverlay = shortcutHelpOpen || newTabDialogOpen || Boolean(shareUrl) || immersiveReaderOpen;
        const targetInside = event.target instanceof Node && Boolean(pageRef.current?.contains(event.target));
        if (!hasOverlay && !targetInside) {
          return;
        }
      }

      const shortcut = workspaceShortcutDefinitions.find((definition) =>
        matchesShortcut(event, definition.combo, shortcutPlatform)
      );

      if (!shortcut) {
        return;
      }

      const editableTarget = isEditableShortcutTarget(event.target);
      const allowedInEditable = new Set<ShortcutId>([
        "close-overlay",
        "export-html",
        "export-pdf",
        "new-tab",
        "new-tab-file",
        "open-folder",
        "save",
        "share"
      ]);

      if (editableTarget && !allowedInEditable.has(shortcut.id)) {
        return;
      }

      if (shortcut.id === "close-overlay") {
        if (shortcutHelpOpen) {
          event.preventDefault();
          setShortcutHelpOpen(false);
          return;
        }

        if (shareUrl) {
          event.preventDefault();
          setShareUrl("");
          return;
        }

        if (newTabDialogOpen) {
          event.preventDefault();
          setNewTabDialogOpen(false);
          return;
        }

        if (tocOpen) {
          event.preventDefault();
          setTocOpen(false);
          return;
        }

        if (immersiveReaderOpen) {
          event.preventDefault();
          setImmersiveReaderOpen(false);
        }

        return;
      }

      if (shortcut.id === "shortcut-help") {
        event.preventDefault();
        setShortcutHelpOpen(true);
        return;
      }

      if (shortcut.id === "new-tab") {
        event.preventDefault();
        handleNewTab();
        return;
      }

      if (shortcut.id === "new-tab-file") {
        event.preventDefault();
        handleNewTabFile();
        return;
      }

      if (shortcut.id === "open-folder") {
        event.preventDefault();
        void handleNewTabFolder();
        return;
      }

      if (shortcut.id === "paste-markdown") {
        event.preventDefault();
        void handleNewTabPaste();
        return;
      }

      if (shortcut.id === "save") {
        event.preventDefault();
        void actionHandlersRef.current.saveCurrentFolderFile();
        return;
      }

      if (shortcut.id === "share") {
        event.preventDefault();
        void actionHandlersRef.current.handleShare();
        return;
      }

      if (shortcut.id === "export-html") {
        event.preventDefault();
        actionHandlersRef.current.handleExportHtml();
        return;
      }

      if (shortcut.id === "export-pdf") {
        event.preventDefault();
        actionHandlersRef.current.handleExportPdf();
        return;
      }

      if (shortcut.id === "folder-search") {
        if (embedded) {
          return;
        }
        event.preventDefault();
        if (folderRootHandle) {
          setShowFolder(true);
          setTabsCollapsed(false);
          setFolderSearchOpen(true);
        } else {
          setStatusMessage(messages.folder.openFolder);
        }
        return;
      }

      if (shortcut.id === "toggle-sidebar") {
        if (embedded) {
          return;
        }
        event.preventDefault();
        setMobileHeaderVisible(true);
        setTabsCollapsed((current) => !current);
        return;
      }

      if (shortcut.id === "preview-mode" || shortcut.id === "split-mode" || shortcut.id === "editor-mode") {
        event.preventDefault();
        handleWorkspaceModeChange(
          shortcut.id === "preview-mode" ? "preview" : shortcut.id === "split-mode" ? "split" : "editor"
        );
        return;
      }

      if (shortcut.id === "toggle-contents") {
        if (currentMode === "editor" || !hasHeadings) {
          return;
        }

        event.preventDefault();
        setTocOpen((current) => !current);
        return;
      }

      if (shortcut.id === "immersive-reader") {
        if (currentMode === "editor") {
          return;
        }

        event.preventDefault();
        setImmersiveReaderOpen(true);
        return;
      }

      if (shortcut.id === "increase-font" || shortcut.id === "decrease-font") {
        event.preventDefault();
        setPreviewFontSize((current) =>
          clampPreviewFontSize(current + (shortcut.id === "increase-font" ? 1 : -1))
        );
        return;
      }

      if (shortcut.id === "increase-line-height" || shortcut.id === "decrease-line-height") {
        event.preventDefault();
        setPreviewLineHeight((current) =>
          clampPreviewLineHeight(current + (shortcut.id === "increase-line-height" ? 5 : -5))
        );
        return;
      }

      if (shortcut.id === "increase-margin" || shortcut.id === "decrease-margin") {
        event.preventDefault();
        setPreviewMargin((current) =>
          clampPreviewMargin(current + (shortcut.id === "increase-margin" ? 1 : -1))
        );
        return;
      }

      if (shortcut.id === "focus-next-pane" || shortcut.id === "focus-previous-pane") {
        event.preventDefault();
        focusWorkspacePane(shortcut.id === "focus-previous-pane");
      }
    }

    window.addEventListener("keydown", handleWorkspaceShortcut);

    return () => {
      window.removeEventListener("keydown", handleWorkspaceShortcut);
    };
  }, [
    currentMode,
    embedded,
    folderRootHandle,
    hasHeadings,
    immersiveReaderOpen,
    messages.folder.openFolder,
    newTabDialogOpen,
    shareUrl,
    shortcutHelpOpen,
    shortcutPlatform,
    tabsCollapsed,
    tocOpen
  ]);

  useEffect(() => {
    const pendingHash = pendingFolderHashRef.current;

    if (!pendingHash) {
      return;
    }

    pendingFolderHashRef.current = undefined;
    window.requestAnimationFrame(() => {
      const target = document.getElementById(pendingHash);

      if (target && typeof target.scrollIntoView === "function") {
        target.scrollIntoView({ block: "start" });
        if (!embedded) {
          window.history.replaceState(null, "", `#${pendingHash}`);
        }
      }
    });
  }, [previewMarkdown]);

  function readFileContents(file: File) {
    if (typeof file.text === "function") {
      return file.text();
    }

    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = () => resolve(String(reader.result ?? ""));
      reader.onerror = () => reject(new Error(messages.status.readFileFailed));
      reader.readAsText(file);
    });
  }

  function isMarkdownImportFile(file: File) {
    return /\.(?:md|markdown|mdown|mkd|mdx|txt)$/i.test(file.name);
  }

  function isWorkspaceImportFile(file: File) {
    return isMarkdownImportFile(file) || isConvertibleDocumentFile(file);
  }

  function getWorkspaceImportFiles(dataTransfer: DataTransfer) {
    return Array.from(dataTransfer.files).filter(isWorkspaceImportFile);
  }

  function updateActiveTabMetadata(patch: Partial<WorkspaceTab>, targetId = activeTabIdRef.current) {
    setTabs((currentTabs) => {
      const nextTabs = currentTabs.map((tab) =>
        tab.id === targetId
          ? {
              ...tab,
              ...patch,
              updatedAt: Date.now()
            }
          : tab
      );

      tabsRef.current = nextTabs;
      return nextTabs;
    });
  }

  async function loadFolderSession(handle: FileSystemDirectoryHandle, status?: string) {
    const scan = await scanMarkdownFolder(handle);

    if (status && folderRootHandle !== handle) {
      const detached = getActiveWorkspaceTabsSnapshot(tabsRef.current, activeTabIdRef.current, latestMarkdownRef.current,
        latestSourceRef.current, getCurrentPreviewScrollTop()).map(tab => tab.sourceKind === "folder-file" ? archiveTab(tab, [])[0] : tab);
      tabsRef.current = detached;
      setTabs(detached);
      if (activeTab?.sourceKind === "folder-file") {
        latestSourceRef.current = "";
        setCurrentSource("");
      }
    }
    setFolderRootHandle(handle);
    setShowFolder(Boolean(status) || tabsRef.current.find(tab => tab.id === activeTabIdRef.current)?.sourceKind === "folder-file");
    setFolderRootName(handle.name || "Local folder");
    setFolderFiles(scan.files);
    setFolderPermission("granted");
    setFolderPartial(scan.partial);
    setFolderSkippedCount(scan.skippedCount);
    if (status) setTabsCollapsed(isCompactViewport());

    if (status) {
      setStatusMessage(status);
    }
  }

  async function handleOpenFolder() {
    if (getFolderCapability() === "unsupported" || typeof window.showDirectoryPicker !== "function") {
      setFolderPermission("unsupported");
      setStatusMessage(messages.folder.browserUnsupported);
      return;
    }

    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" });
      const permission = await requestFolderPermission(handle);

      setFolderPermission(permission);

      if (permission !== "granted") {
        setStatusMessage(messages.folder.reconnectNeeded);
        return;
      }

      await loadFolderSession(handle, messages.folder.opened(handle.name || "Local folder"));
      await saveRootFolderHandle(handle).catch(() => undefined);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }

      setStatusMessage(error instanceof Error ? error.message : messages.status.loadFailed);
    }
  }

  async function handleReconnectFolder() {
    if (!folderRootHandle) {
      await handleOpenFolder();
      return;
    }

    const permission = await requestFolderPermission(folderRootHandle);
    setFolderPermission(permission);

    if (permission === "granted") {
      await loadFolderSession(folderRootHandle, messages.folder.opened(folderRootName || folderRootHandle.name));
    } else {
      setStatusMessage(messages.folder.reconnectNeeded);
    }
  }

  async function restoreFolderSession() {
    const storedHandle = await readRootFolderHandle().catch(() => null);

    if (!storedHandle) {
      return;
    }

    const permission = await queryFolderPermission(storedHandle);
    setFolderRootHandle(storedHandle);
    setFolderRootName(storedHandle.name || "Local folder");
    setFolderPermission(permission);

    if (permission === "granted") {
      await loadFolderSession(storedHandle);
    } else {
      setStatusMessage(messages.folder.reconnectNeeded);
    }
  }

  function getFolderEntry(path: string) {
    return folderFiles.find((file) => file.path === path);
  }

  async function saveCurrentFolderFile(forceOverwrite = false) {
    const path = activeFolderPath;
    const entry = path ? getFolderEntry(path) : undefined;

    if (!path || !entry || activeTab?.sourceKind !== "folder-file") {
      const name = activeTab?.displayName || (currentSource.startsWith("file:") ? currentSource.slice(5) : documentTitle);
      try {
        downloadDocument(new Blob([latestMarkdownRef.current], { type: "text/markdown;charset=utf-8" }), markdownFilename(name));
        setStatusMessage(zh ? "已发起 Markdown 下载，请查看浏览器下载记录。" : "Markdown download requested. Check your downloads.");
        return true;
      } catch {
        setStatusMessage(zh ? "无法下载，请重试或复制源码。" : "Could not download. Retry or copy the Markdown.");
        return false;
      }
    }

    const textToSave = latestMarkdownRef.current;
    try {
      setSaveState("saving");

      if (!forceOverwrite && activeTab.folderLastModified) {
        const latestFile = await entry.handle.getFile();

        if (latestFile.lastModified > activeTab.folderLastModified) {
          const shouldOverwrite = window.confirm(messages.folder.conflict);

          if (!shouldOverwrite) {
            setSaveState("conflict");
            return false;
          }
        }
      }

      const saved = await writeFolderDocument(entry.handle, textToSave);
      const savedHash = hashMarkdown(saved.markdown);

      setFolderFiles((currentFiles) =>
        currentFiles.map((file) =>
          file.path === path
            ? {
                ...file,
                lastModified: saved.lastModified
              }
            : file
        )
      );
      updateActiveTabMetadata({
        folderLastModified: saved.lastModified,
        hasExplicitSave: true,
        savedMarkdownHash: savedHash,
        sourceKind: "folder-file"
      }, activeTab.id);
      if (activeTab.id !== activeTabIdRef.current) return true;
      setSaveState("saved");
      setStatusMessage(messages.folder.saved);
      trackSuccessfulJob("save", {
        content_size_bucket: getContentSizeBucket(currentMarkdown.length),
        locale,
        source_kind: "folder-file"
      });
      return true;
    } catch {
      persistWorkspaceDraft(latestMarkdownRef.current);
      setSaveState("failed");
      setStatusMessage(messages.folder.saveFailed);
      return false;
    }
  }

  function isActiveFolderDirtyNow() {
    return (
      isActiveFolderDocument &&
      activeTab?.savedMarkdownHash !== hashMarkdown(latestMarkdownRef.current)
    );
  }

  async function ensureFolderSwitchAllowed() {
    if (!isActiveFolderDirtyNow()) {
      return true;
    }

    if (window.confirm(messages.folder.saveBeforeSwitch)) {
      return saveCurrentFolderFile();
    }

    if (!window.confirm(messages.folder.discardBeforeSwitch)) return false;
    if (!activeFolderEntry || !activeTab) return false;
    try {
      const previous = await readFolderDocument(activeFolderEntry.handle);
      if (activeTabIdRef.current !== activeTab.id) return false;
      latestMarkdownRef.current = previous.markdown;
      setCurrentMarkdown(previous.markdown);
      updateActiveTabMetadata({
        markdown: previous.markdown, folderLastModified: previous.lastModified,
        savedMarkdownHash: hashMarkdown(previous.markdown)
      });
      return true;
    } catch {
      setStatusMessage(messages.status.readFileFailed);
      return false;
    }
  }

  async function openFolderFile(path: string, hash?: string) {
    const entry = getFolderEntry(path);

    if (!entry) {
      setStatusMessage(messages.folder.fileMissing(path));
      return false;
    }

    if (!(await ensureFolderSwitchAllowed())) {
      return false;
    }

    const existing = tabsRef.current.find(tab => tab.sourceKind === "folder-file" && tab.folderFilePath === path);
    if (existing && existing.id !== activeTabIdRef.current) {
      if (hash) pendingFolderHashRef.current = hash;
      switchToTab(existing);
      setCurrentMode("preview");
      return true;
    }
    if (existing) {
      if (hash) {
        const target = findPreviewTargetById(previewRef.current, hash.replace(/^#/, ""));
        if (target && previewRef.current) jumpToHeading(previewRef.current, target, editorRef.current, setProgrammaticScrollTop);
      }
      return true;
    }

    try {
      const document = await readFolderDocument(entry.handle);
      const savedHash = hashMarkdown(document.markdown);

      const imported = createExplicitImportTab(document.markdown, "folder:" + entry.path, {
        folderFilePath: entry.path,
        folderLastModified: document.lastModified,
        hasExplicitImportChoice: true,
        hasExplicitSave: true,
        markdown: document.markdown,
        savedMarkdownHash: savedHash,
        sourceContext: undefined,
        sourceInput: `folder:${entry.path}`,
        sourceKind: "folder-file"
      });
      activateWorkspaceTab(imported, "file", messages.status.loadedFile(entry.name));
      setSaveState("saved");
      setCurrentMode("preview");
      setTocOpen(false);

      if (hash) {
        pendingFolderHashRef.current = hash;
      }

      return true;
    } catch {
      setStatusMessage(messages.status.readFileFailed);
      return false;
    }
  }

  openFolderFileRef.current = openFolderFile;

  async function handleNewFolderFile() {
    if (!folderRootHandle || folderPermission !== "granted") {
      setStatusMessage(messages.folder.reconnectNeeded);
      return;
    }

    if (!(await ensureFolderSwitchAllowed())) {
      return;
    }

    try {
      const created = await createUntitledMarkdownDocument(
        folderRootHandle,
        folderFiles,
        selectedFolderDirectory
      );
      const { markdown: nextMarkdown, ...fileEntry } = created;

      setFolderFiles((currentFiles) => [...currentFiles, fileEntry]);
      const imported = createExplicitImportTab(nextMarkdown, "folder:" + created.path, {
        folderFilePath: created.path,
        folderLastModified: created.lastModified,
        hasExplicitImportChoice: true,
        hasExplicitSave: true,
        markdown: nextMarkdown,
        savedMarkdownHash: hashMarkdown(nextMarkdown),
        sourceContext: undefined,
        sourceInput: `folder:${created.path}`,
        sourceKind: "folder-file"
      });
      activateWorkspaceTab(imported, "file", messages.status.loadedFile(created.name));
      setSaveState("saved");
      setCurrentMode("preview");
      setTocOpen(false);
    } catch {
      setSaveState("failed");
      setStatusMessage(messages.folder.saveFailed);
    }
  }

  function openImportedFileTab(nextMarkdown: string, nextSourceInput: string, nextStatusMessage: string) {
    const importedTab = createExplicitImportTab(nextMarkdown, nextSourceInput, {
      sourceContext: undefined,
      sourceKind: nextSourceInput ? "file-import" : "draft"
    });

    activateWorkspaceTab(importedTab, nextSourceInput ? "file" : "paste", nextStatusMessage);
  }

  function activateWorkspaceTab(nextTab: WorkspaceTab, importMode: SourcePanelMode, nextStatusMessage?: string) {
    const nextTabs = [
      ...getActiveWorkspaceTabsSnapshot(
        tabsRef.current,
        activeTabIdRef.current,
        latestMarkdownRef.current,
        latestSourceRef.current,
        getCurrentPreviewScrollTop()
      ),
      nextTab
    ];

    tabsRef.current = nextTabs;
    activeTabIdRef.current = nextTab.id;
    latestMarkdownRef.current = nextTab.markdown;
    latestSourceRef.current = nextTab.sourceInput;
    setTabs(nextTabs);
    setActiveTabId(nextTab.id);
    setShowFolder(nextTab.sourceKind === "folder-file");
    setFocusTabId(!nextTab.markdown && importMode === "paste" ? nextTab.id : "");
    setCurrentMarkdown(nextTab.markdown);
    setCurrentSource(nextTab.sourceInput);
    setStatusMessage(nextStatusMessage === messages.status.newTab ? undefined : nextStatusMessage);
    setMobileHeaderVisible(true);
    queuePreviewScrollRestore(nextTab.previewScrollTop ?? 0);
    if (importMode === "file") {
      setCurrentMode("preview");
    }
    setTocOpen(false);
    collapseTabsForReading();
  }

  async function openFileInNewTab(file: File) {
    trackProductEvent("source_selected", {
      file_size_bucket: getFileSizeBucket(file.size),
      file_type: getFileType(file.name),
      locale,
      source_kind: isConvertibleDocumentFile(file) ? "converted-file" : "file-import",
      surface: "workspace"
    });

    if (isConvertibleDocumentFile(file)) {
      await openConvertedFileInNewTab(file);
      return;
    }

    const fileName = decodeFileName(file.name);
    const nextMarkdown = await readFileContents(file);
    const nextTab = createExplicitImportTab(nextMarkdown, `file:${fileName}`, {
      sourceContext: undefined,
      sourceKind: "file-import"
    });

    trackProductEvent("import_success", {
      content_size_bucket: getContentSizeBucket(nextMarkdown.length),
      file_size_bucket: getFileSizeBucket(file.size),
      file_type: getFileType(file.name),
      locale,
      source_kind: "file-import",
      surface: "workspace"
    });
    activateWorkspaceTab(nextTab, "file", messages.status.loadedFile(fileName));
  }

  async function openConvertedFileInNewTab(file: File) {
    const fileName = decodeFileName(file.name);

    if (!window.confirm(zh
      ? "转换需要把所选文件上传至服务器处理。继续转换吗？"
      : "Conversion sends the selected file to the server for processing. Continue?")) return;
    setDocumentConversionPending(true);
    setStatusMessage(messages.status.convertingFile(fileName));

    try {
      const result = await convertDocumentToMarkdown(file);
      const sourceName = decodeFileName(result.sourceName);
      const nextSourceInput = `converted:${sourceName}`;
      const nextTitle = deriveRecentActivityTitle(result.markdown, nextSourceInput, messages);
      const nextTab = createExplicitImportTab(result.markdown, nextSourceInput, {
        sourceContext: undefined,
        sourceKind: "converted-file"
      });

      upsertRecentActivity(
        createConvertedRecentActivityItem({
          sourceInput: nextSourceInput,
          title: nextTitle
        })
      );
      const analyticsProperties = {
        content_size_bucket: getContentSizeBucket(result.markdown.length),
        file_size_bucket: getFileSizeBucket(file.size),
        file_type: getFileType(file.name),
        locale,
        source_kind: "converted-file"
      };

      trackProductEvent("import_success", {
        ...analyticsProperties,
        surface: "workspace"
      });
      trackSuccessfulJob("convert", analyticsProperties);
      activateWorkspaceTab(nextTab, "file", messages.status.convertedFile(sourceName));
    } finally {
      setDocumentConversionPending(false);
    }
  }

  function handleNewTab() {
    setNewTabDialogOpen(true);
    collapseTabsForReading();
  }

  async function handleNewTabBlank() {
    if (!(await ensureFolderSwitchAllowed())) {
      return;
    }

    const nextTab = createExplicitImportTab("", "", {
      sourceContext: undefined,
      sourceKind: "draft"
    });

    setNewTabDialogOpen(false);
    activateWorkspaceTab(nextTab, "paste", messages.status.newTab);
    handleWorkspaceModeChange("editor");
  }

  async function handleNewTabPaste() {
    if (!(await ensureFolderSwitchAllowed())) {
      return;
    }

    setNewTabDialogOpen(false);
    trackProductEvent("source_selected", {
      locale,
      source_kind: "paste",
      surface: "workspace"
    });

    try {
      const pasted = await navigator.clipboard.readText();
      const pastedSource = pasted.trim();

      if (pastedSource && shouldImportPastedTextAsUrl(pastedSource) && window.confirm(zh
        ? "检测到链接。确定由服务器读取此地址？取消将作为普通文本粘贴。"
        : "Load this URL through the server? Cancel to paste as text instead.")) {
        try {
          const result = await loadSource(pastedSource);
          const resolvedUrl = result.resolvedUrl ?? pastedSource;
          const nextTab = createExplicitImportTab(result.markdown, resolvedUrl, {
            sourceContext: result.sourceContext,
            sourceKind: "remote-url"
          });

          trackProductEvent("import_success", {
            content_size_bucket: getContentSizeBucket(result.markdown.length),
            locale,
            source_kind: "remote-url",
            surface: "workspace"
          });
          activateWorkspaceTab(nextTab, "url", messages.status.loadedSource(result.label));
          return;
        } catch (error) {
          setStatusMessage(error instanceof Error ? error.message : messages.status.loadFailed);
          return;
        }
      }

      const nextTab = createExplicitImportTab(pasted, "", {
        sourceContext: undefined,
        sourceKind: "draft"
      });

      if (pasted) {
        trackProductEvent("import_success", {
          content_size_bucket: getContentSizeBucket(pasted.length),
          locale,
          source_kind: "paste",
          surface: "workspace"
        });
      }
      activateWorkspaceTab(
        nextTab,
        "paste",
        pasted ? messages.status.pasted : messages.status.emptyClipboard
      );

      if (!pasted) {
        handleWorkspaceModeChange("editor");
      }
    } catch {
      const nextTab = createExplicitImportTab("", "", {
        sourceContext: undefined,
        sourceKind: "draft"
      });

      activateWorkspaceTab(nextTab, "paste", messages.status.pastePermission);
      handleWorkspaceModeChange("editor");
    }
  }

  function handleNewTabFile() {
    if (isActiveFolderDirtyNow()) {
      void (async () => {
        if (!(await ensureFolderSwitchAllowed())) {
          return;
        }

        newTabFileInputRef.current?.click();
        setNewTabDialogOpen(false);
      })();
      return;
    }

    newTabFileInputRef.current?.click();
    setNewTabDialogOpen(false);
  }

  async function handleNewTabFileSelected(file: File) {
    try {
      await openFileInNewTab(file);
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : messages.status.loadFailed);
    }
  }

  async function handleNewTabFolder() {
    if (!(await ensureFolderSwitchAllowed())) {
      return;
    }

    setNewTabDialogOpen(false);
    await handleOpenFolder();
  }

  function handleWorkspaceDragEnter(event: ReactDragEvent<HTMLDivElement>) {
    if (!Array.from(event.dataTransfer.types).includes("Files")) {
      return;
    }

    event.preventDefault();
    setFileDragActive(true);
  }

  function handleWorkspaceDragOver(event: ReactDragEvent<HTMLDivElement>) {
    if (!Array.from(event.dataTransfer.types).includes("Files")) {
      return;
    }

    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    setFileDragActive(true);
  }

  function handleWorkspaceDragLeave(event: ReactDragEvent<HTMLDivElement>) {
    const nextTarget = event.relatedTarget;

    if (nextTarget instanceof Node && event.currentTarget.contains(nextTarget)) {
      return;
    }

    setFileDragActive(false);
  }

  async function handleWorkspaceDrop(event: ReactDragEvent<HTMLDivElement>) {
    const droppedFiles = getWorkspaceImportFiles(event.dataTransfer);

    if (droppedFiles.length === 0) {
      setFileDragActive(false);
      return;
    }

    event.preventDefault();
    setFileDragActive(false);

    if (!(await ensureFolderSwitchAllowed())) {
      return;
    }

    try {
      for (const file of droppedFiles) {
        await openFileInNewTab(file);
      }
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : messages.status.readFileFailed);
    }
  }

  function switchToTab(selectedTab: WorkspaceTab) {
    const nextTabs = getActiveWorkspaceTabsSnapshot(
      tabsRef.current,
      activeTabIdRef.current,
      latestMarkdownRef.current,
      latestSourceRef.current,
      getCurrentPreviewScrollTop()
    );

    tabsRef.current = nextTabs;
    activeTabIdRef.current = selectedTab.id;
    latestMarkdownRef.current = selectedTab.markdown;
    latestSourceRef.current = selectedTab.sourceInput;
    setTabs(nextTabs);
    setFocusTabId("");
    setActiveTabId(selectedTab.id);
    setCurrentMarkdown(selectedTab.markdown);
    setCurrentSource(selectedTab.sourceInput);
    setStatusMessage(undefined);
    queuePreviewScrollRestore(selectedTab.previewScrollTop ?? 0);
    setTocOpen(false);
    collapseTabsForReading();
  }

  function handleSelectTab(tabId: string) {
    const selectedTab = tabsRef.current.find((tab) => tab.id === tabId);

    if (!selectedTab) {
      return;
    }

    if (selectedTab.id === activeTabIdRef.current) {
      collapseTabsForReading();
      return;
    }

    if (!isActiveFolderDirtyNow()) {
      switchToTab(selectedTab);
      return;
    }

    void (async () => {
      if (await ensureFolderSwitchAllowed()) {
        switchToTab(selectedTab);
      }
    })();
  }

  function restoreClosedTab(tab: WorkspaceTab) {
    const nextClosed = recentlyClosed.filter(item => item.id !== tab.id);
    activateWorkspaceTab({ ...tab, id: createWorkspaceTab().id }, deriveImportMode(tab.sourceInput),
      zh ? "已恢复标签" : "Tab restored.");
    if (flushStoredWorkspaceTabs() && storeClosedTabs(nextClosed)) setRecentlyClosed(nextClosed);
  }

  function handleCloseTab(tabId: string) {
    if (tabId === activeTabIdRef.current && isActiveFolderDirtyNow()) {
      void ensureFolderSwitchAllowed().then(allowed => {
        if (allowed && tabId === activeTabIdRef.current) closeTabSnapshot(tabId);
      });
      return;
    }
    closeTabSnapshot(tabId);
  }

  function closeTabSnapshot(tabId: string) {
    const currentActiveTabId = activeTabIdRef.current;
    const currentTabsSnapshot = getActiveWorkspaceTabsSnapshot(
      tabsRef.current,
      currentActiveTabId,
      latestMarkdownRef.current,
      latestSourceRef.current,
      getCurrentPreviewScrollTop()
    );
    const tabIndex = currentTabsSnapshot.findIndex((tab) => tab.id === tabId);

    if (tabIndex === -1) {
      return;
    }

    const closing = currentTabsSnapshot[tabIndex];
    if (!embedded && (closing.markdown || closing.sourceInput)) {
      const nextClosed = archiveTab(closing, recentlyClosed);
      if (!storeClosedTabs(nextClosed)) {
        setStorageState("error");
        setStatusMessage(zh ? "浏览器空间不足。请下载文档后再关闭。" : "Recovery storage full. Download your document before closing.");
        return;
      }
      setRecentlyClosed(nextClosed);
    }

    collapseTabsForReading();
    if (currentTabsSnapshot.length === 1) {
      const nextTab = createWorkspaceTab();

      tabsRef.current = [nextTab];
      activeTabIdRef.current = nextTab.id;
      latestMarkdownRef.current = nextTab.markdown;
      latestSourceRef.current = nextTab.sourceInput;
      setTabs([nextTab]);
      setActiveTabId(nextTab.id);
      setCurrentMarkdown(nextTab.markdown);
      setCurrentSource(nextTab.sourceInput);
      setStatusMessage(closing.markdown || closing.sourceInput ? messages.status.closedTab : undefined);
      queuePreviewScrollRestore(0);
      setTocOpen(false);
      return;
    }

    const nextTabs = currentTabsSnapshot.filter((tab) => tab.id !== tabId);

    tabsRef.current = nextTabs;
    setTabs(nextTabs);

    if (tabId === currentActiveTabId) {
      const nextActiveTab = nextTabs[Math.min(tabIndex, nextTabs.length - 1)];

      activeTabIdRef.current = nextActiveTab.id;
      latestMarkdownRef.current = nextActiveTab.markdown;
      latestSourceRef.current = nextActiveTab.sourceInput;
      setActiveTabId(nextActiveTab.id);
      setCurrentMarkdown(nextActiveTab.markdown);
      setCurrentSource(nextActiveTab.sourceInput);
      queuePreviewScrollRestore(nextActiveTab.previewScrollTop ?? 0);
      setTocOpen(false);
    }

    setStatusMessage(closing.markdown || closing.sourceInput ? messages.status.closedTab : undefined);
  }

  async function handleParseSource(sourceOverride?: string) {
    const request = ++importRequest.current;
    const requestedSource = (sourceOverride ?? currentSource).trim();

    if (!requestedSource || !shouldImportPastedTextAsUrl(requestedSource) ||
        !URL.canParse(requestedSource) || !/^https?:\/\//i.test(requestedSource)) {
      setStatusMessage(zh ? "请粘贴公开的 HTTP(S) 链接，本地文档请选择文件。" : "Paste a public HTTP(S) URL or choose File for a local document.");
      return false;
    }

    trackProductEvent("source_selected", {
      locale,
      source_kind: "remote-url",
      surface: "workspace"
    });

    try {
      const result = await loadSource(requestedSource);
      if (request !== importRequest.current) return false;
      const resolvedUrl = result.resolvedUrl ?? requestedSource;

      const tab = createExplicitImportTab(result.markdown, resolvedUrl, {
        sourceContext: result.sourceContext,
        sourceKind: "remote-url"
      });
      activateWorkspaceTab(tab, "url", messages.status.loadedSource(result.label));
      trackProductEvent("import_success", {
        content_size_bucket: getContentSizeBucket(result.markdown.length),
        locale,
        source_kind: "remote-url",
        surface: "workspace"
      });
      return true;
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : messages.status.loadFailed);
      return false;
    }
  }

  async function exportCurrentPreviewHtml(preview: HTMLElement) {
    try {
      const copy = preview.cloneNode(true) as HTMLElement;
      copy.querySelectorAll(".task-source-button").forEach(button => button.remove());
      const firstHeading = activeTab?.displayName?.replace(/\.md$/i, "") || headings[0]?.text || documentTitle || messages.document.defaultExportTitle;
      const { exportMarkdownHtml } = await import("@/lib/workspace/export-html");
      exportMarkdownHtml(copy.innerHTML, firstHeading, theme);
      trackSuccessfulJob("export_html", {
        content_size_bucket: getContentSizeBucket(currentMarkdown.length),
        locale,
        source_kind: getAnalyticsSourceKind(currentSource, activeTab?.sourceKind)
      });
      setStatusMessage(messages.status.exportedHtml);
    } catch {
      setStatusMessage(zh ? "HTML 导出失败，请从导出菜单重试。" : "HTML export failed. Retry from Export.");
    }
  }

  function handleExportHtml() {
    if (previewRef.current && previewMarkdown === latestMarkdownRef.current) {
      void exportCurrentPreviewHtml(previewRef.current);
      return;
    }
    setCurrentMarkdown(latestMarkdownRef.current);
    setExportTarget("html");
  }

  function handleExportPdf() {
    if (previewRef.current && previewMarkdown === latestMarkdownRef.current) {
      printPreview();
      return;
    }
    setCurrentMarkdown(latestMarkdownRef.current);
    setExportTarget("pdf");
  }

  function printPreview() {
    window.print();
    trackSuccessfulJob("export_pdf", {
      content_size_bucket: getContentSizeBucket(currentMarkdown.length),
      locale,
      source_kind: getAnalyticsSourceKind(currentSource, activeTab?.sourceKind)
    });
    setStatusMessage(messages.status.openedPrint);
  }

  function handleShare() {
    setConfirmShare(true);
  }

  async function publishShare() {
    setConfirmShare(false);
    setStatusMessage(messages.status.creatingShare);
    showShareCopyState("idle");

    try {
      const share = await createShare(latestMarkdownRef.current, extractHeadings(latestMarkdownRef.current)[0]?.text, activeTab?.sourceContext);
      const nextShareUrl = `${window.location.origin}${localizePath(`/share/${share.id}`, locale)}`;
      const shareHref = localizePath(`/share/${share.id}`, locale);
      setShareUrl(nextShareUrl);

      trackProductEvent("share_created", {
        content_size_bucket: getContentSizeBucket(currentMarkdown.length),
        locale,
        source_kind: getAnalyticsSourceKind(currentSource, activeTab?.sourceKind)
      });
      trackSuccessfulJob("share", {
        content_size_bucket: getContentSizeBucket(currentMarkdown.length),
        locale,
        source_kind: getAnalyticsSourceKind(currentSource, activeTab?.sourceKind)
      });
      upsertRecentActivity(
        createShareRecentActivityItem({
          shareId: share.id,
          title: share.title || deriveRecentActivityTitle(currentMarkdown, currentSource, messages),
          href: shareHref,
          sourceInput: currentSource
        })
      );

      const copied = await copyShareUrlToClipboard(nextShareUrl);
      showShareCopyState(copied ? "copied" : "failed");
      setStatusMessage(copied ? `${messages.status.linkCopied} ${nextShareUrl}` : nextShareUrl);
    } catch (error) {
      showShareCopyState("failed");
      setStatusMessage(error instanceof Error ? error.message : messages.status.shareFailed);
    }
  }

  async function handleCopyShareUrl() {
    if (!shareUrl) {
      return;
    }

    const copied = await copyShareUrlToClipboard(shareUrl);
    showShareCopyState(copied ? "copied" : "failed");
    setStatusMessage(copied ? `${messages.status.linkCopied} ${shareUrl}` : shareUrl);
  }

  function handleShareProIntent(intent: ShareProIntent) {
    trackProductEvent("pro_feature_clicked", {
      feature: intent,
      product_area: "share",
      ui_source: "share_success"
    });
  }

  const applyPaneScroll = useCallback(
    (source: HTMLElement, target: HTMLElement) => {
      if (currentModeRef.current !== "split" || !target) {
        return;
      }

      if (!source.isConnected || !target.isConnected) {
        return;
      }

      const sourceMax = Math.max(source.scrollHeight - source.clientHeight, 0);
      const targetMax = Math.max(target.scrollHeight - target.clientHeight, 0);
      const nextScrollTop = sourceMax === 0 ? 0 : Math.round((source.scrollTop / sourceMax) * targetMax);

      if (Math.abs(target.scrollTop - nextScrollTop) >= 1) {
        setProgrammaticScrollTop(target, nextScrollTop);
      }
    },
    [setProgrammaticScrollTop]
  );

  const syncPaneScroll = useCallback(
    (source: HTMLElement, target: HTMLElement | null) => {
      if (currentModeRef.current !== "split" || !target) {
        return;
      }

      pendingPaneScrollRef.current = { source, target };

      if (paneScrollFrameRef.current !== null) {
        return;
      }

      paneScrollFrameRef.current = window.requestAnimationFrame(() => {
        paneScrollFrameRef.current = null;

        const pendingPaneScroll = pendingPaneScrollRef.current;
        pendingPaneScrollRef.current = null;

        if (pendingPaneScroll) {
          applyPaneScroll(pendingPaneScroll.source, pendingPaneScroll.target);
        }
      });
    },
    [applyPaneScroll]
  );

  function updateSplitFromClientX(clientX: number) {
    const grid = gridRef.current;

    if (!grid) {
      return;
    }

    const rect = grid.getBoundingClientRect();

    if (rect.width <= 0) {
      return;
    }

    setSplitEditorPercent(clampSplitPercent(((clientX - rect.left) / rect.width) * 100));
  }

  function updateTabsWidthFromClientX(clientX: number) {
    const page = pageRef.current;
    const resizeStart = tabsResizeStartRef.current;

    if (resizeStart) {
      const nextWidth = resizeStart.width + clientX - resizeStart.clientX;

      if (nextWidth < tabsCollapseDragThreshold) {
        tabsResizeStartRef.current = null;
        setTabsResizing(false);
        setMobileHeaderVisible(true);
        setTabsCollapsed(true);
        return;
      }

      setTabsWidth(clampTabsWidth(nextWidth));
      return;
    }

    if (page) {
      const rect = page.getBoundingClientRect();

      if (rect.width > 0) {
        setTabsWidth(clampTabsWidth(clientX - rect.left));
      }
    }
  }

  function handleSplitResizePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    updateSplitFromClientX(event.clientX);
    setSplitResizing(true);
  }

  function handleTabsResizePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    tabsResizeStartRef.current = {
      clientX: event.clientX,
      width: tabsWidth
    };
    setTabsResizing(true);
  }

  function handleSplitResizeKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const step = event.shiftKey ? 8 : 4;

    if (event.key === "ArrowLeft") {
      event.preventDefault();
      setSplitEditorPercent((current) => clampSplitPercent(current - step));
      return;
    }

    if (event.key === "ArrowRight") {
      event.preventDefault();
      setSplitEditorPercent((current) => clampSplitPercent(current + step));
      return;
    }

    if (event.key === "Home") {
      event.preventDefault();
      setSplitEditorPercent(splitMinPercent);
      return;
    }

    if (event.key === "End") {
      event.preventDefault();
      setSplitEditorPercent(splitMaxPercent);
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      setSplitEditorPercent(50);
    }
  }

  function handleTabsResizeKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const step = event.shiftKey ? 24 : 12;

    if (event.key === "ArrowLeft") {
      event.preventDefault();

      if (tabsWidth - step < minTabsWidth) {
        setMobileHeaderVisible(true);
        setTabsCollapsed(true);
        return;
      }

      setTabsWidth((current) => clampTabsWidth(current - step));
      return;
    }

    if (event.key === "ArrowRight") {
      event.preventDefault();
      setTabsWidth((current) => clampTabsWidth(current + step));
      return;
    }

    if (event.key === "Home") {
      event.preventDefault();
      setTabsWidth(minTabsWidth);
      return;
    }

    if (event.key === "End") {
      event.preventDefault();
      setTabsWidth(maxTabsWidth);
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      setTabsWidth(defaultTabsWidth);
    }
  }

  useEffect(() => {
    if (!splitResizing) {
      return;
    }

    function handlePointerMove(event: PointerEvent) {
      updateSplitFromClientX(event.clientX);
    }

    function stopResizing() {
      setSplitResizing(false);
    }

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", stopResizing);
    window.addEventListener("pointercancel", stopResizing);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", stopResizing);
      window.removeEventListener("pointercancel", stopResizing);
    };
  }, [splitResizing]);

  useEffect(() => {
    if (!tabsResizing) {
      return;
    }

    function handlePointerMove(event: PointerEvent) {
      updateTabsWidthFromClientX(event.clientX);
    }

    function stopResizing() {
      tabsResizeStartRef.current = null;
      setTabsResizing(false);
    }

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", stopResizing);
    window.addEventListener("pointercancel", stopResizing);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", stopResizing);
      window.removeEventListener("pointercancel", stopResizing);
    };
  }, [tabsResizing]);

  const handleEditorMarkdownChange = useCallback(
    (nextMarkdown: string) => {
      latestMarkdownRef.current = nextMarkdown;
      setStorageState(current => current === "error" ? current : "pending");
      scheduleStoredWorkspaceTabsWrite();
      // Give the caret priority when the preview is large or requires a
      // full-document parse. Bound the wait even if typing never pauses.
      if (
        nextMarkdown.length > 65_536 ||
        (nextMarkdown.length > 2048 && (nextMarkdown.includes("[^") || nextMarkdown.includes("]:")))
      ) {
        setEditorText(nextMarkdown);
        const now = performance.now();
        if (previewTimerRef.current === undefined) {
          previewDeadlineRef.current = now + 220;
        } else if (now >= previewDeadlineRef.current) {
          // A queued callback already has the latest text via the ref.
          return;
        } else {
          window.clearTimeout(previewTimerRef.current);
        }
        const delay = Math.min(68, previewDeadlineRef.current - now);
        previewTimerRef.current = window.setTimeout(() => {
          previewTimerRef.current = undefined;
          setPreviewInput(latestMarkdownRef.current);
        }, delay);
      } else {
        setCurrentMarkdown(nextMarkdown);
      }
    },
    [scheduleStoredWorkspaceTabsWrite, setCurrentMarkdown]
  );

  const handleEditorSelectionChange = useCallback((focusOffset: number) => {
    caretTracker.current?.follow(focusOffset);
  }, []);

  const handleEditorScroll = useCallback(
    (element: HTMLElement) => {
      if (consumeProgrammaticScrollEcho(element)) {
        return;
      }

      if (previewRef.current && isReadingJumpActive(previewRef.current)) return;
      caretTracker.current?.refresh();
      syncPaneScroll(element, previewRef.current);
    },
    [consumeProgrammaticScrollEcho, syncPaneScroll]
  );

  const handlePreviewRegionScroll = useCallback(
    (element: HTMLDivElement) => {
      const scrollTop = element.scrollTop;

      handlePreviewScroll(scrollTop);
      if (isReadingJumpActive(element)) return;
      updateMobileChromeFromPreviewScroll(scrollTop);

      if (consumeProgrammaticScrollEcho(element) || caretTracker.current?.keepFollowing()) {
        return;
      }

      caretTracker.current?.clear();
      syncPaneScroll(element, editorRef.current);
    },
    [consumeProgrammaticScrollEcho, handlePreviewScroll, syncPaneScroll, updateMobileChromeFromPreviewScroll]
  );

  function handleTocNavigate(id: string) {
    const preview = previewRef.current;
    const target = findPreviewTargetById(preview, id);
    if (!preview || !target) return;
    pendingPaneScrollRef.current = null;
    caretTracker.current?.clear();
    jumpToHeading(preview, target, editorRef.current, setProgrammaticScrollTop);
    if (!embedded) {
      window.history.replaceState(window.history.state, "", "#" + encodeURIComponent(id));
    }
  }

  function restoreReadingPosition(reader: HTMLElement) {
    const preview = previewRef.current;
    if (!preview) return;
    pendingPaneScrollRef.current = null;
    const block = followReadingPosition(reader, preview, setProgrammaticScrollTop);
    if (block) alignEditorWithBlock(editorRef.current, block, setProgrammaticScrollTop);
  }

  const handlePreviewLinkClick = useCallback((href: string) => {
    const {
      activeFolderPath: latestActiveFolderPath,
      folderFiles: latestFolderFiles,
      folderMessages
    } = previewLinkContextRef.current;

    if (!latestActiveFolderPath) {
      return false;
    }

    const resolved = resolveMarkdownLink(latestActiveFolderPath, normalizePreviewMarkdownHref(href));

    if (!resolved) {
      return false;
    }

    if (!latestFolderFiles.some((file) => file.path === resolved.path)) {
      setStatusMessage(folderMessages.fileMissing(resolved.path));
      return true;
    }

    void openFolderFileRef.current?.(resolved.path, resolved.hash);
    return true;
  }, []);

  function focusWorkspacePane(reverse = false) {
    const page = pageRef.current;
    const focusTargets = [
      !tabsCollapsed
        ? page?.querySelector<HTMLElement>(
            ".workspace-folder-file[data-active='true'], .workspace-tab-button[aria-current='page']"
          ) ?? page?.querySelector<HTMLElement>(".workspace-folder-file, .workspace-tab-button")
        : page?.querySelector<HTMLElement>(".workspace-tabs-toggle-button"),
      currentMode !== "preview" ? editorRef.current : null,
      currentMode !== "editor" ? previewRef.current : null
    ].filter((target): target is HTMLElement => Boolean(target));

    if (focusTargets.length === 0) {
      return;
    }

    const activeElement = document.activeElement;
    const currentIndex = focusTargets.findIndex(
      (target) => target === activeElement || (activeElement instanceof Node && target.contains(activeElement))
    );
    const offset = reverse ? -1 : 1;
    const nextIndex =
      currentIndex === -1
        ? reverse
          ? focusTargets.length - 1
          : 0
        : (currentIndex + offset + focusTargets.length) % focusTargets.length;

    focusTargets[nextIndex]?.focus();
  }

  const actionHandlersRef = useRef({
    handleCloseTab,
    handleExportHtml,
    handleExportPdf,
    handleNewFolderFile,
    handleOpenFolder,
    handleParseSource,
    handleReconnectFolder,
    handleSelectTab,
    handleShare,
    handleTocNavigate,
    openFolderFile,
    saveCurrentFolderFile
  });
  actionHandlersRef.current = {
    handleCloseTab,
    handleExportHtml,
    handleExportPdf,
    handleNewFolderFile,
    handleOpenFolder,
    handleParseSource,
    handleReconnectFolder,
    handleSelectTab,
    handleShare,
    handleTocNavigate,
    openFolderFile,
    saveCurrentFolderFile
  };

  const handleCloseTabStable = useCallback((tabId: string) => {
    actionHandlersRef.current.handleCloseTab(tabId);
  }, []);

  const handleExportHtmlStable = useCallback(() => {
    actionHandlersRef.current.handleExportHtml();
  }, []);

  const handleExportPdfStable = useCallback(() => {
    actionHandlersRef.current.handleExportPdf();
  }, []);

  const handleNewFolderFileStable = useCallback(() => {
    void actionHandlersRef.current.handleNewFolderFile();
  }, []);

  const handleParseSourceStable = useCallback((sourceOverride?: string) => {
    return actionHandlersRef.current.handleParseSource(sourceOverride);
  }, []);

  const handleReconnectFolderStable = useCallback(() => {
    void actionHandlersRef.current.handleReconnectFolder();
  }, []);

  const handleSelectTabStable = useCallback((tabId: string) => {
    actionHandlersRef.current.handleSelectTab(tabId);
  }, []);

  const handleShareStable = useCallback(() => {
    void actionHandlersRef.current.handleShare();
  }, []);

  const handleTocNavigateStable = useCallback((id: string) => {
    actionHandlersRef.current.handleTocNavigate(id);
  }, []);

  const handleOpenFolderFileStable = useCallback((path: string) => {
    void actionHandlersRef.current.openFolderFile(path);
  }, []);

  const handleSaveToDiskStable = useCallback(() => {
    void actionHandlersRef.current.saveCurrentFolderFile();
  }, []);

  const handleNewTabStable = useCallback(() => {
    setStatusMessage(undefined);
    setNewTabDialogOpen(true);
    collapseTabsForReading();
  }, [compactWorkspace]);

  const handleToggleTabsCollapsed = useCallback(() => {
    setMobileHeaderVisible(true);
    setTabsCollapsed((current) => !current);
  }, []);

  const handleOpenShortcutHelp = useCallback(() => {
    setShortcutHelpOpen(true);
  }, []);

  const handleOpenImmersiveReader = useCallback(() => {
    setImmersiveReaderOpen(true);
  }, []);

  const handlePreviewFontSizeChange = useCallback((nextFontSize: number) => {
    setPreviewFontSize(clampPreviewFontSize(nextFontSize));
  }, []);

  const handlePreviewLineHeightChange = useCallback((nextLineHeight: number) => {
    setPreviewLineHeight(clampPreviewLineHeight(nextLineHeight));
  }, []);

  const handlePreviewMarginChange = useCallback((nextMargin: number) => {
    setPreviewMargin(clampPreviewMargin(nextMargin));
  }, []);

  const handleToggleToc = useCallback(() => {
    setTocOpen((current) => !current);
  }, []);

  const getOutlineScrollContainer = useCallback(() => previewRef.current, []);

  const tabsToggleButton = useMemo(
    () => (
      <button
        aria-expanded={!tabsCollapsed}
        aria-label={tabsCollapsed ? messages.tabs.expand : messages.tabs.collapse}
        className="workspace-tabs-toggle-button"
        data-collapsed={tabsCollapsed}
        data-icon={tabsCollapsed ? "open" : compactWorkspace ? "close" : "collapse"}
        onClick={handleToggleTabsCollapsed}
        title={getWorkspaceShortcutTitle(tabsCollapsed ? messages.tabs.expand : messages.tabs.collapse, "toggle-sidebar")}
        type="button"
      >
        {tabsCollapsed ? (
          <PanelLeftOpen aria-hidden="true" className="workspace-tabs-toggle-icon" size={18} strokeWidth={2} />
        ) : compactWorkspace ? (
          <X aria-hidden="true" className="workspace-tabs-toggle-icon" size={18} strokeWidth={2} />
        ) : (
          <PanelLeftClose aria-hidden="true" className="workspace-tabs-toggle-icon" size={18} strokeWidth={2} />
        )}
      </button>
    ),
    [compactWorkspace, getWorkspaceShortcutTitle, handleToggleTabsCollapsed, messages.tabs.collapse, messages.tabs.expand, tabsCollapsed]
  );

  const workspaceHomeLink = useMemo(
    () => (
      <BrandLink
        ariaLabel={messages.header.home}
        className="workspace-home"
        label="Markdownviewer"
        href={localizePath("/", locale)}
        title="Markdownviewer"
      />
    ),
    [locale, messages.header.home]
  );

  const railNavigation = useMemo(
    () => (
      <div className="workspace-tabs-nav">
        <div className="workspace-tabs-nav-brand">
          <div className="workspace-tabs-nav-brand-main">
            {tabsToggleButton}
            {workspaceHomeLink}
          </div>
          {folderRootHandle && <button type="button" className="document-tree-switch" onClick={() => setShowFolder(value => !value)}>
            {showFolder ? (zh ? "文档" : "Tabs") : (zh ? "文件夹" : "Folder")}
          </button>}
        </div>
      </div>
    ),
    [compactWorkspace, folderRootHandle, showFolder, tabsToggleButton, workspaceHomeLink, zh]
  );

  const railFooterControls = useMemo(
    () => (
      <div className="workspace-tabs-footer-actions">
        <div className="workspace-tabs-nav-actions">
          <div className="workspace-tabs-nav-language">
            <LanguageSwitcher currentLocale={locale} path="/workspace" />
          </div>
          <button
            aria-label={messages.shortcuts.button}
            className="toolbar-button workspace-shortcuts-button"
            onClick={handleOpenShortcutHelp}
            title={getWorkspaceShortcutTitle(messages.shortcuts.button, "shortcut-help")}
            type="button"
          >
            <Keyboard aria-hidden="true" size={18} strokeWidth={2.2} />
          </button>
          {recentlyClosed.length > 0 && <details className="document-history" onKeyDown={event => {
            if (event.key === "Escape") event.currentTarget.open = false;
          }}>
            <summary>{zh ? "最近关闭" : "Closed"} ({recentlyClosed.length})</summary>
            <div className="document-popover">
              <strong>{zh ? "最近关闭 · 最多 10 份" : "Recently closed · last 10"}</strong>
              {recentlyClosed.map(item => (
                <button key={item.id} type="button" onClick={event => {
                  event.currentTarget.closest("details")?.removeAttribute("open");
                  restoreClosedTab(item);
                }}>{shortTitle(getWorkspaceTabTitle(item, messages))}</button>
              ))}
              <button type="button" onClick={() => {
                if (window.confirm(zh ? "清空最近关闭的文档？" : "Clear recently closed documents?") && storeClosedTabs([])) setRecentlyClosed([]);
              }}>{zh ? "清空记录" : "Clear history"}</button>
            </div>
          </details>}
        </div>
        <a className="workspace-tabs-privacy-link" href={localizePath("/privacy", locale)}>
          {locale === "zh-CN" ? "隐私" : "Privacy"}
        </a>
      </div>
    ),
    [compactWorkspace, getWorkspaceShortcutTitle, handleOpenShortcutHelp, locale, messages, recentlyClosed, zh]
  );

  const newTabButtonTitle = useMemo(
    () => getWorkspaceShortcutTitle(messages.tabs.newTab, "new-tab"),
    [getWorkspaceShortcutTitle, messages.tabs.newTab]
  );

  const railImportControls = useMemo(() => (
    <div className="document-imports">
      <button type="button" aria-label={zh ? "在新标签打开" : "Open in new tab"} title={newTabButtonTitle} onClick={handleNewTabStable}>
        <FolderOpen aria-hidden size={16} />{messages.toolbar.open}
      </button>
    </div>
  ), [handleNewTabStable, zh, messages.toolbar.open, newTabButtonTitle]);

  const folderRailHeaderSlot = useMemo(
    () => (
      <>
        {railNavigation}
        {railImportControls}
      </>
    ),
    [railImportControls, railNavigation]
  );

  const immersiveReaderButtonTitle = useMemo(
    () => getWorkspaceShortcutTitle(messages.preview.immersiveReader, "immersive-reader"),
    [getWorkspaceShortcutTitle, messages.preview.immersiveReader]
  );

  const outlineTriggerTitle = useMemo(
    () => getWorkspaceShortcutTitle(tocOpen ? messages.preview.closeContents : messages.preview.contents, "toggle-contents"),
    [getWorkspaceShortcutTitle, messages.preview.closeContents, messages.preview.contents, tocOpen]
  );

  const previewHeader = useMemo(() => {
    return (
      <div className="workspace-pane-header workspace-pane-header--preview">
        <div className="workspace-current-document-left">
          <div className="workspace-preview-header-controls">
            <button
              aria-label={messages.preview.immersiveReader}
              className="toolbar-button workspace-preview-immersive-button"
              onClick={handleOpenImmersiveReader}
              title={immersiveReaderButtonTitle}
              type="button"
            >
              <BookOpen aria-hidden="true" className="workspace-preview-control-icon" size={18} strokeWidth={2.2} />
            </button>
            <MemoWorkspaceThemeSelector compact messages={messages.preview} onThemeChange={setTheme} theme={theme} />
            <TypographyPanel zh={zh} reset={() => {
              setPreviewFont(defaultPreviewFont);
              setPreviewFontSize(defaultPreviewFontSize);
              setPreviewLineHeight(defaultPreviewLineHeight);
              setPreviewMargin(defaultPreviewMargin);
            }}>
            <MemoWorkspacePreviewTypographyControls
              font={previewFont}
              fontSize={previewFontSize}
              lineHeight={previewLineHeight}
              margin={previewMargin}
              maxLineHeight={maxPreviewLineHeight}
              maxMargin={maxPreviewMargin}
              maxFontSize={maxPreviewFontSize}
              messages={messages.preview}
              minLineHeight={minPreviewLineHeight}
              minMargin={minPreviewMargin}
              minFontSize={minPreviewFontSize}
              onFontChange={setPreviewFont}
              onFontSizeChange={handlePreviewFontSizeChange}
              onLineHeightChange={handlePreviewLineHeightChange}
              onMarginChange={handlePreviewMarginChange}
              shortcutTitles={previewTypographyShortcutTitles}
            />
            </TypographyPanel>
          </div>
          {embedded ? (
            <button
              aria-label={messages.shortcuts.button}
              className="toolbar-button workspace-embedded-shortcuts-btn"
              onClick={handleOpenShortcutHelp}
              title={getWorkspaceShortcutTitle(messages.shortcuts.button, "shortcut-help")}
              type="button"
            >
              <Keyboard aria-hidden="true" size={16} strokeWidth={2} />
            </button>
          ) : null}
        </div>
      </div>
    );
  }, [
    compactWorkspace,
    currentMode,
    embedded,
    getWorkspaceShortcutTitle,
    handleOpenShortcutHelp,
    zh,
    handleOpenImmersiveReader,
    handlePreviewFontSizeChange,
    handlePreviewLineHeightChange,
    handlePreviewMarginChange,
    immersiveReaderButtonTitle,
    messages.preview,
    previewFont,
    previewFontSize,
    previewLineHeight,
    previewMargin,
    previewTypographyShortcutTitles,
    tabsCollapsed,
    tabsToggleButton,
    theme
  ]);

  const handleCloseShareLink = useCallback(() => {
    setShareUrl("");
  }, []);

  const handleCloseNewTabDialog = useCallback(() => {
    importRequest.current++;
    setNewTabDialogOpen(false);
  }, []);

  const handleCloseShortcutHelp = useCallback(() => {
    setShortcutHelpOpen(false);
  }, []);

  const handleCloseImmersiveReader = useCallback(() => {
    setImmersiveReaderOpen(false);
  }, []);

  const handleCloseToc = useCallback(() => {
    setTocOpen(false);
  }, []);

  useEffect(() => {
    if (!embedded || !externalDocument || externalDocument.key === lastExternalDocKeyRef.current) {
      return;
    }

    lastExternalDocKeyRef.current = externalDocument.key;
    const nextTab: WorkspaceTab = {
      ...createWorkspaceTab(externalDocument.markdown, externalDocument.sourceInput),
      displayName: externalDocument.displayName
    };
    tabsRef.current = [nextTab];
    activeTabIdRef.current = nextTab.id;
    latestMarkdownRef.current = nextTab.markdown;
    latestSourceRef.current = nextTab.sourceInput;
    setTabs([nextTab]);
    setActiveTabId(nextTab.id);
    setCurrentMarkdown(nextTab.markdown);
    setCurrentSource(nextTab.sourceInput);
    setStatusMessage(externalDocument.statusMessage);
    queuePreviewScrollRestore(0);
    setTocOpen(false);
  }, [embedded, externalDocument, queuePreviewScrollRestore, setCurrentMarkdown]);

  const currentTitle = activeTab?.displayName || documentTitle;
  const folderFile = isActiveFolderDocument && activeTab?.sourceKind === "folder-file";
  const saveDescription = folderFile ? messages.toolbar.saveToDisk : zh ? "下载 Markdown 副本" : "Download a Markdown copy";
  const storageError = !embedded && (storageState === "error" || (folderFile && (saveState === "failed" || saveState === "conflict")));
  const storageDescription = embedded
    ? (zh ? "本地实时预览 · 与工作区独立" : "Live local preview · separate from Workspace")
    : storageState === "error"
      ? (zh ? "暂存失败，请下载" : "Draft not saved · download now")
      : folderFile
        ? saveState === "saving" ? (zh ? "正在写入…" : "Saving…")
          : storageError ? (zh ? "写入失败" : "Save failed")
          : activeFolderDirty ? (zh ? "尚未写回原文件" : "Unsaved changes")
          : (zh ? "已保存到文件夹" : "Saved to folder")
        : storageState === "pending" ? (zh ? "暂存中…" : "Saving draft…")
        : (zh ? "已暂存到此浏览器" : "Saved in this browser");

  useEffect(() => {
    if (!embedded) {
      return;
    }
    onEmbeddedContentChangeRef.current?.({
      markdown: currentMarkdown,
      title: currentTitle,
      sourceInput: currentSource
    });
  }, [currentMarkdown, currentSource, currentTitle, embedded]);

  function renameDocument() {
    const name = window.prompt(zh ? "重命名标签（不修改原文件名）" : "Rename tab (original file unchanged)", currentTitle);
    if (name !== null) updateActiveTabMetadata({ displayName: name.trim().slice(0, 140) || undefined });
  }

  return (
    <div
      className={`workspace-page page-shell${embedded ? " workspace-page--embedded" : ""}`}
      data-compact-workspace={compactWorkspace}
      data-embedded={embedded ? "true" : undefined}
      data-file-drag-active={fileDragActive}
      data-mobile-header-visible={mobileHeaderVisible}
      data-tabs-resizing={tabsResizing}
      data-tabs-collapsed={tabsCollapsed}
      data-theme={embedded ? theme : undefined}
      onDragEnter={handleWorkspaceDragEnter}
      onDragLeave={handleWorkspaceDragLeave}
      onDragOver={handleWorkspaceDragOver}
      onDrop={(event) => {
        void handleWorkspaceDrop(event);
      }}
      ref={pageRef}
      style={workspacePageStyle}
    >
      {!embedded && compactWorkspace && !tabsCollapsed ? (
        <button
          aria-label={messages.tabs.collapse}
          className="workspace-tabs-backdrop"
          onClick={() => setTabsCollapsed(true)}
          type="button"
        />
      ) : null}
        {embedded ? null : folderRootHandle && showFolder ? (
        !tabsCollapsed ? (
          <FolderRail
            activePath={activeFolderPath}
            files={folderFiles}
            headerSlot={folderRailHeaderSlot}
            footerSlot={railFooterControls}
            messages={messages.folder}
            onNewFile={handleNewFolderFileStable}
            onOpenFile={handleOpenFolderFileStable}
            onReconnect={handleReconnectFolderStable}
            onSearchOpenChange={setFolderSearchOpen}
            onSearchQueryChange={setFolderSearchQuery}
            partial={folderPartial}
            rootName={folderRootName || "Local folder"}
            searchOpen={folderSearchOpen}
            searchQuery={folderSearchQuery}
            selectedDirectory={selectedFolderDirectory}
            skippedCount={folderSkippedCount}
          />
        ) : null
      ) : compactWorkspace || !tabsCollapsed ? (
        <WorkspaceTabsRail
          activeTabId={activeTabId}
          compactWorkspace={compactWorkspace}
          messages={messages.tabs}
          newTabButtonTitle={messages.toolbar.blank}
          blankLabel={messages.toolbar.blank}
          onCloseTab={handleCloseTabStable}
          onNewTab={handleNewTabBlank}
          onSelectTab={handleSelectTabStable}
          railFooterControls={railFooterControls}
          railImportControls={railImportControls}
          railNavigation={railNavigation}
          tabs={tabItems}
          tabsCollapsed={tabsCollapsed}
        />
      ) : null}
      {!embedded && !tabsCollapsed ? (
        <div
          aria-label={messages.tabs.resizeLabel}
          aria-orientation="vertical"
          aria-valuemax={maxTabsWidth}
          aria-valuemin={minTabsWidth}
          aria-valuenow={tabsWidth}
          className="workspace-sidebar-resizer"
          data-testid="workspace-sidebar-resizer"
          onDoubleClick={() => setTabsWidth(defaultTabsWidth)}
          onKeyDown={handleTabsResizeKeyDown}
          onPointerDown={handleTabsResizePointerDown}
          role="separator"
          tabIndex={0}
          title={messages.tabs.resizeTitle}
        >
          <span aria-hidden="true" />
        </div>
      ) : null}
      <section
        aria-label={documentTitle}
        className="workspace-shell-card"
        id="workspace-active-tab-panel"
      >
        <header className="document-bar">
          {!embedded && tabsCollapsed && tabsToggleButton}
          {embedded && embeddedHeaderSlot}
          {(tabsCollapsed || compactWorkspace) && <button type="button" className="document-open" onClick={handleNewTabStable}
            title={newTabButtonTitle}>{messages.toolbar.open}</button>}
          <div className="document-info">
            {!embedded && tabsCollapsed && workspaceHomeLink}
            <button type="button" aria-label={zh ? "重命名标签" : "Rename tab"} onClick={renameDocument} title={(zh ? "重命名 · " : "Rename · ") + currentTitle}>
              <strong>{shortTitle(currentTitle)}</strong><Pencil size={12} aria-hidden />
            </button>
            <div><span data-error={storageError} className="document-storage">{storageDescription}</span>
              <TextCount markdown={previewMarkdown} zh={zh} /></div>
          </div>
          <MemoWorkspaceToolbar zh={zh} compact={compactWorkspace} mode={currentMode} folderFile={folderFile}
            messages={messages.toolbar} titleFor={getWorkspaceShortcutTitle} onModeChange={handleWorkspaceModeChange}
            onSaveToDisk={handleSaveToDiskStable} onExportHtml={handleExportHtmlStable} onExportPdf={handleExportPdfStable}
            onShare={handleShareStable} />
          {embedded && embeddedExpandSlot}
        </header>
        {currentMode === "editor" && exportTarget && (
          <div ref={exportRef} className="document-export-copy workspace-reader-body" style={previewReaderStyle} aria-hidden>
            <MemoMarkdownRenderer markdown={previewMarkdown} sourceContext={activeTab?.sourceContext} locale={locale} />
          </div>
        )}
        {statusMessage && !newTabDialogOpen ? (
          <div
            aria-live="polite"
            className="workspace-status-message"
            data-state={documentConversionPending ? "loading" : "idle"}
            role="status"
          >
            <span className="workspace-status-message__text">{statusMessage}</span>
            {statusMessage === messages.status.closedTab && recentlyClosed[0] &&
              <button className="document-reopen" type="button" onClick={() => restoreClosedTab(recentlyClosed[0])}>{zh ? "重新打开" : "Reopen"}</button>}
            <button
              aria-label={locale === "zh-CN" ? "关闭通知" : "Dismiss notification"}
              className="workspace-status-message__dismiss"
              onClick={() => setStatusMessage(undefined)}
              type="button"
            >
              <X aria-hidden="true" size={14} strokeWidth={2} />
            </button>
          </div>
        ) : null}
        {confirmShare && <ShareConfirmation zh={zh} title={currentTitle}
          onCancel={() => setConfirmShare(false)} onConfirm={publishShare} />}
        {shareUrl ? (
          <ShareLinkDialog
            closeShortcutTitle={getWorkspaceShortcutTitle(locale === "zh-CN" ? "关闭分享链接" : "Close share link", "close-overlay")}
            locale={locale}
            onClose={handleCloseShareLink}
            onCopy={handleCopyShareUrl}
            onProIntent={handleShareProIntent}
            shareCopyState={shareCopyState}
            shareUrl={shareUrl}
          />
        ) : null}
        {newTabDialogOpen ? (
          <NewTabDialog
            closeShortcutTitle={getWorkspaceShortcutTitle(locale === "zh-CN" ? "关闭新建标签" : "Close new tab dialog", "close-overlay")}
            fileShortcutTitle={getWorkspaceShortcutTitle(messages.toolbar.file, "new-tab-file")}
            folderShortcutTitle={getWorkspaceShortcutTitle(messages.toolbar.openFolder, "open-folder")}
            locale={locale}
            messages={messages}
            newTabShortcutTitle={getWorkspaceShortcutTitle(messages.tabs.newTab, "new-tab")}
            onUrl={handleParseSourceStable}
            error={statusMessage || messages.status.loadFailed}
            showFolder={typeof window !== "undefined" && typeof window.showDirectoryPicker === "function"}
            onBlank={handleNewTabBlank}
            onClose={handleCloseNewTabDialog}
            onFile={handleNewTabFile}
            onFolder={handleNewTabFolder}
            onPaste={handleNewTabPaste}
            pasteShortcutTitle={getWorkspaceShortcutTitle(messages.toolbar.paste, "paste-markdown")}
          />
        ) : null}
        {shortcutHelpOpen ? (
          <ShortcutHelpDialog
            saveDescription={saveDescription}
            messages={messages.shortcuts}
            onClose={handleCloseShortcutHelp}
            platform={shortcutPlatform}
            shortcuts={shortcutHelpDefinitions}
          />
        ) : null}
        <input
          aria-label={messages.toolbar.uploadLabel}
          className="sr-only"
          data-testid="new-tab-file-input"
          onChange={(event: ChangeEvent<HTMLInputElement>) => {
            const file = event.currentTarget.files?.[0];

            if (file) {
              void handleNewTabFileSelected(file);
            }

            event.currentTarget.value = "";
          }}
          ref={newTabFileInputRef}
          type="file"
          accept={workspaceFileInputAccept}
        />
        {!embedded && (
          <MemoRecentActivityPanel
            className="workspace-recent-panel"
            messages={messages.recent}
            testId="workspace-recent-panel"
          />
        )}
        <div
          className="workspace-grid"
          data-mode={currentMode}
          data-resizing={splitResizing}
          data-testid="workspace-grid"
          ref={gridRef}
          style={workspaceGridStyle}
        >
          {currentMode !== "preview" ? (
            <MemoSourcePanel
              key={activeTabId}
              autoFocus={focusTabId === activeTabId}
              editorPresentationMode={editorPresentationMode}
              editorRef={editorRef}
              markdown={currentMarkdown}
              messages={messages.editor}
              onEditorPresentationModeChange={setEditorPresentationMode}
              onEditorSelectionChange={handleEditorSelectionChange}
              onEditorScroll={handleEditorScroll}
              onMarkdownChange={handleEditorMarkdownChange}
              visible
            />
          ) : null}
          {currentMode === "split" ? (
            <div
              aria-label={messages.preview.resizeLabel}
              aria-orientation="vertical"
              aria-valuemax={splitMaxPercent}
              aria-valuemin={splitMinPercent}
              aria-valuenow={Math.round(splitEditorPercent)}
              className="workspace-split-resizer"
              data-testid="workspace-split-resizer"
              onDoubleClick={() => setSplitEditorPercent(50)}
              onKeyDown={handleSplitResizeKeyDown}
              onPointerDown={handleSplitResizePointerDown}
              role="separator"
              tabIndex={0}
              title={messages.preview.resizeTitle}
            >
              <span aria-hidden="true" />
            </div>
          ) : null}
          {currentMode !== "editor" ? (
            <WorkspacePreviewPane
              locale={locale}
              onLinkClick={handlePreviewLinkClick}
              onTaskSource={handleTaskSource}
              onPreviewScroll={handlePreviewRegionScroll}
              previewHeader={previewHeader}
              previewMarkdown={previewMarkdown}
              previewReaderStyle={previewReaderStyle}
              guideRef={guideRef}
              previewRef={previewRef}
              shiftHeadings={embedded}
              sourceContext={activeTab?.sourceContext}
            />
          ) : null}
        </div>
        {currentMode !== "editor" && hasHeadings ? (
          <MemoOutlinePanel
            documentTitle={documentTitle}
            getScrollContainer={getOutlineScrollContainer}
            headings={headings}
            messages={messages.preview}
            onNavigate={handleTocNavigateStable}
            onClose={handleCloseToc}
            onToggle={handleToggleToc}
            open={tocOpen}
            locale={locale}
            triggerTitle={outlineTriggerTitle}
          />
        ) : null}
        {currentMode !== "editor" && immersiveReaderOpen ? (
          <ImmersiveReaderOverlay
            documentTitle={documentTitle}
            headings={headings}
            initialScrollTop={getCurrentPreviewScrollTop()}
            getPreview={getOutlineScrollContainer}
            onRestoreReadingPosition={restoreReadingPosition}
            locale={locale}
            markdown={previewMarkdown}
            messages={messages.preview}
            onClose={handleCloseImmersiveReader}
            onLinkClick={handlePreviewLinkClick}
            readerStyle={previewReaderStyle}
            sourceContext={activeTab?.sourceContext}
          />
        ) : null}
      </section>
    </div>
  );
}
