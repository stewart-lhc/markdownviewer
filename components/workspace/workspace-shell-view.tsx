"use client";

import dynamic from "next/dynamic";
import {
  type CSSProperties,
  type ChangeEvent,
  type DragEvent as ReactDragEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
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
  Columns2,
  Eye,
  Keyboard,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Plus,
  Share2,
  SlidersHorizontal,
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
  workspaceThemeStorageKeys,
  type WorkspaceTheme
} from "@/lib/workspace/themes";
import {
  areHeadingsEqual,
  buildMarkdownLineStarts,
  buildPreviewSourcePositionTargets,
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
  findPreviewSourcePositionTarget,
  findPreviewTargetById,
  getActiveWorkspaceTabsSnapshot,
  getAnalyticsSourceKind,
  getMarkdownLineForOffset,
  getShareWorkspaceHref,
  getSystemWorkspaceColorScheme,
  getWorkspaceTabSourceLabel,
  getWorkspaceTabTitle,
  initialWorkspaceTabId,
  isWorkspaceMode,
  maxStoredWorkspaceTabs,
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
  workspaceModeCycleOrder,
  workspaceModeStorageKey,
  workspaceSplitStorageKey,
  workspaceTabsCollapsedStorageKey,
  workspaceTabsWidthStorageKey,
  writeStoredWorkspaceTabs,
  type FolderSaveState,
  type PaneScrollPair,
  type PreviewSourcePositionTarget,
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

export type WorkspaceShellViewProps = {
  sourceInput: string;
  markdown: string;
  messages: WorkspaceMessages;
  mode?: WorkspaceMode;
  initialStatusMessage?: string;
  initialEditorPresentationMode?: EditorPresentationMode;
  locale?: Locale;
  createShare?: (markdown: string, title?: string) => Promise<CreateShareResult>;
  loadSource?: (input: string) => Promise<LoadedMarkdownSource>;
  tabRestoreStrategy?: WorkspaceTabRestoreStrategy;
};

export function WorkspaceShellView({
  sourceInput,
  markdown,
  messages,
  mode = "split",
  initialStatusMessage,
  initialEditorPresentationMode = "rich",
  locale = defaultLocale,
  createShare = createShareViaApi,
  loadSource = loadMarkdownSourceViaApi,
  tabRestoreStrategy = "restore"
}: WorkspaceShellViewProps) {
  const [tabs, setTabs] = useState<WorkspaceTab[]>(() => [createInitialWorkspaceTab(markdown, sourceInput)]);
  const [activeTabId, setActiveTabId] = useState(initialWorkspaceTabId);
  const [currentMarkdown, setCurrentMarkdown] = useState(markdown);
  const [currentSource, setCurrentSource] = useState(sourceInput);
  const [currentMode, setCurrentMode] = useState<WorkspaceMode>(mode);
  const [theme, setTheme] = useState<WorkspaceTheme>(() => resolvePreferredWorkspaceTheme({ systemColorScheme: "light" }));
  const [themeStorageReady, setThemeStorageReady] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | undefined>(initialStatusMessage);
  const [documentConversionPending, setDocumentConversionPending] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const [shareCopyState, setShareCopyState] = useState<ShareCopyState>("idle");
  const [activeImportMode, setActiveImportMode] = useState<SourcePanelMode>(deriveImportMode(sourceInput));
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
  const [tabsCollapsed, setTabsCollapsed] = useState(false);
  const [mobileHeaderVisible, setMobileHeaderVisible] = useState(true);
  const [mobilePreviewControlsOpen, setMobilePreviewControlsOpen] = useState(false);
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
  const [fileDragActive, setFileDragActive] = useState(false);
  const [saveState, setSaveState] = useState<FolderSaveState>("idle");
  const pageRef = useRef<HTMLDivElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const editorRef = useRef<HTMLElement | null>(null);
  const previewRef = useRef<HTMLDivElement | null>(null);
  const newTabFileInputRef = useRef<HTMLInputElement | null>(null);
  const pendingHtmlExportRef = useRef(false);
  const statusAutoDismissTimeoutRef = useRef<number | undefined>(undefined);
  const shareCopyResetTimeoutRef = useRef<number | undefined>(undefined);
  const skipNextModePersistRef = useRef(false);
  const skipNextTabsWidthPersistRef = useRef(false);
  const tabsResizeStartRef = useRef<{ clientX: number; width: number } | null>(null);
  const lastEditorSelectionStartRef = useRef(0);
  const suppressPreviewScrollSyncRef = useRef(false);
  const lastMobilePreviewScrollTopRef = useRef(0);
  const processedShareSourceRef = useRef("");
  const renderedDocumentKeysRef = useRef(new Set<string>());

  function handleWorkspaceModeChange(nextMode: WorkspaceMode) {
    setCurrentMode(nextMode);

    if (nextMode === "editor" || nextMode === "split") {
      setEditorPresentationMode("rich");
    }
  }

  function showShareCopyState(state: ShareCopyState) {
    window.clearTimeout(shareCopyResetTimeoutRef.current);
    setShareCopyState(state);

    if (state !== "idle") {
      shareCopyResetTimeoutRef.current = window.setTimeout(() => {
        setShareCopyState("idle");
      }, 1500);
    }
  }

  const suppressPreviewScrollSyncTimerRef = useRef<number | null>(null);
  const previewScrollSaveTimerRef = useRef<number | undefined>(undefined);
  const pendingPreviewScrollRestoreRef = useRef<number | null>(0);
  const activePreviewScrollTopRef = useRef(0);
  const syncPreviewAfterEditorChangeRef = useRef(false);
  const previewSourcePositionTargetsRef = useRef<PreviewSourcePositionTarget[]>([]);
  const paneScrollFrameRef = useRef<number | null>(null);
  const pendingPaneScrollRef = useRef<PaneScrollPair | null>(null);
  const tabsRef = useRef(tabs);
  const activeTabIdRef = useRef(activeTabId);
  const restoredStoredTabsRef = useRef(false);
  const lineStartsCacheRef = useRef({
    markdown: "",
    starts: [0]
  });
  const latestMarkdownRef = useRef(currentMarkdown);
  const latestSourceRef = useRef(currentSource);
  const lastExternalMarkdownRef = useRef(markdown);
  const pendingFolderHashRef = useRef<string | undefined>(undefined);
  const lastStoredDraftRef = useRef<string | null>(null);
  const openFolderFileRef = useRef<((path: string, hash?: string) => Promise<boolean>) | null>(null);
  const previewLinkContextRef = useRef({
    activeFolderPath: undefined as string | undefined,
    folderFiles: [] as FolderFileEntry[],
    folderMessages: messages.folder
  });
  const previewMarkdown = useDeferredValue(currentMarkdown);
  const markdownHeadings = useMemo(() => extractHeadings(previewMarkdown), [previewMarkdown]);
  const [renderedHeadings, setRenderedHeadings] = useState<ExtractedHeading[]>([]);
  const headings = markdownHeadings.length > 0 ? markdownHeadings : renderedHeadings;
  const hasHeadings = headings.length > 0;
  const documentTitle = useMemo(
    () => deriveDocumentTitle(previewMarkdown, currentSource, headings, messages),
    [currentSource, headings, messages, previewMarkdown]
  );
  const sourceLabel = useMemo(() => describeSource(currentSource), [currentSource]);
  const hasCurrentDocument = currentMarkdown.trim().length > 0;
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
  const activeFolderDirty =
    isActiveFolderDocument && activeTab?.savedMarkdownHash !== hashMarkdown(currentMarkdown);
  const activeTabImportLocked = activeTab?.hasExplicitImportChoice === true;
  const showToolbarImportActions = !activeTabImportLocked && !hasCurrentDocument;
  const tabItems = useMemo(
    () =>
      tabs.map((tab) => ({
        ...tab,
        sourceLabel: getWorkspaceTabSourceLabel(tab, messages),
        title: getWorkspaceTabTitle(tab, messages)
      })),
    [messages, tabs]
  );
  const workspaceGridStyle =
    currentMode === "split"
      ? ({
          "--workspace-editor-fr": `${splitEditorPercent}fr`,
          "--workspace-preview-fr": `${100 - splitEditorPercent}fr`
        } as CSSProperties)
      : undefined;
  const workspacePageStyle = {
    "--workspace-tabs-width": `${tabsWidth}px`
  } as CSSProperties;
  const showMobileShareButton = compactWorkspace && currentMode !== "editor";
  const previewReaderStyle = {
    "--workspace-preview-font-family": getWorkspacePreviewFontStack(previewFont),
    "--workspace-preview-font-size": `${previewFontSize}px`,
    "--workspace-preview-line-height": `${previewLineHeight / 100}`,
    "--workspace-preview-inline-margin": getPreviewMarginCss(previewMargin)
  } as CSSProperties;
  const shortcutHelpDefinitions = useMemo(
    () => [...workspaceShortcutDefinitions, ...editorShortcutDefinitions],
    []
  );

  useEffect(() => {
    setShortcutPlatform(getShortcutPlatform());
  }, []);

  useEffect(() => {
    if (!pendingHtmlExportRef.current || currentMode === "editor" || !previewRef.current) {
      return;
    }

    pendingHtmlExportRef.current = false;
    void exportCurrentPreviewHtml();
  }, [currentMode, headings, messages.document.defaultExportTitle, messages.status.exportedHtml, previewMarkdown, theme]);

  function getWorkspaceShortcutTitle(label: string, id: ShortcutId) {
    const shortcut = getShortcutById(workspaceShortcutDefinitions, id);

    return shortcut ? shortcutTitle(label, shortcut.combo, shortcutPlatform) : label;
  }

  function getNextWorkspaceMode(nextMode: WorkspaceMode) {
    const index = workspaceModeCycleOrder.indexOf(nextMode);

    return workspaceModeCycleOrder[(index + 1) % workspaceModeCycleOrder.length] ?? "preview";
  }

  function getWorkspaceModeIcon(targetMode: WorkspaceMode) {
    if (targetMode === "preview") {
      return <Eye aria-hidden="true" size={18} strokeWidth={2.2} />;
    }

    if (targetMode === "split") {
      return <Columns2 aria-hidden="true" size={18} strokeWidth={2.2} />;
    }

    return <Pencil aria-hidden="true" size={18} strokeWidth={2.2} />;
  }

  function cycleWorkspaceMode() {
    handleWorkspaceModeChange(getNextWorkspaceMode(currentMode));
  }

  const previewTypographyShortcutTitles = {
    decreaseFont: getWorkspaceShortcutTitle(messages.preview.decreaseFont, "decrease-font"),
    increaseFont: getWorkspaceShortcutTitle(messages.preview.increaseFont, "increase-font"),
    decreaseLineHeight: getWorkspaceShortcutTitle(messages.preview.decreaseLineHeight, "decrease-line-height"),
    increaseLineHeight: getWorkspaceShortcutTitle(messages.preview.increaseLineHeight, "increase-line-height"),
    decreaseMargin: getWorkspaceShortcutTitle(messages.preview.decreaseMargin, "decrease-margin"),
    increaseMargin: getWorkspaceShortcutTitle(messages.preview.increaseMargin, "increase-margin")
  };

  function collapseTabsForReading() {
    if (compactWorkspace) {
      setTabsCollapsed(true);
    }
  }

  function getCurrentPreviewScrollTop() {
    return Math.max(0, Math.round(previewRef.current?.scrollTop ?? activePreviewScrollTopRef.current ?? 0));
  }

  function queuePreviewScrollRestore(scrollTop = 0) {
    const normalizedScrollTop = Math.max(0, Math.round(scrollTop));

    activePreviewScrollTopRef.current = normalizedScrollTop;
    pendingPreviewScrollRestoreRef.current = normalizedScrollTop;
    lastMobilePreviewScrollTopRef.current = normalizedScrollTop;
  }

  function handlePreviewScroll(scrollTop: number) {
    const normalizedScrollTop = Math.max(0, Math.round(scrollTop));

    activePreviewScrollTopRef.current = normalizedScrollTop;

    window.clearTimeout(previewScrollSaveTimerRef.current);
    previewScrollSaveTimerRef.current = window.setTimeout(() => {
      setTabs((currentTabs) =>
        currentTabs.map((tab) =>
          tab.id === activeTabIdRef.current && tab.previewScrollTop !== activePreviewScrollTopRef.current
            ? {
                ...tab,
                previewScrollTop: activePreviewScrollTopRef.current,
                updatedAt: Date.now()
              }
            : tab
        )
      );
    }, 140);
  }

  function updateMobileChromeFromPreviewScroll(scrollTop: number) {
    if (!compactWorkspace) {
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
      setMobilePreviewControlsOpen(false);
      return;
    }

    if (delta < -8) {
      setMobileHeaderVisible(true);
    }
  }

  function isCompactViewport() {
    return readCompactViewport();
  }

  function persistWorkspaceDraft(nextMarkdown: string) {
    if (lastStoredDraftRef.current === nextMarkdown) {
      return;
    }

    window.localStorage.setItem(workspaceDraftStorageKey, nextMarkdown);
    lastStoredDraftRef.current = nextMarkdown;
  }

  useLayoutEffect(() => {
    if (typeof window.matchMedia !== "function") {
      return;
    }

    const query = window.matchMedia("(max-width: 720px)");

    function syncCompactWorkspace() {
      const nextCompact = query.matches;

      setCompactWorkspace(nextCompact);

      if (nextCompact) {
        setTabsCollapsed(true);
        setCurrentMode((current) => (current === "split" ? "preview" : current));
      }
    }

    syncCompactWorkspace();
    query.addEventListener("change", syncCompactWorkspace);

    return () => {
      query.removeEventListener("change", syncCompactWorkspace);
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
    latestMarkdownRef.current = currentMarkdown;
  }, [currentMarkdown]);

  useEffect(() => {
    latestSourceRef.current = currentSource;
  }, [currentSource]);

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
          title: deriveRecentActivityTitle(currentMarkdown, currentSource, messages),
          href: getShareWorkspaceHref(shareSource.shareId, "copy", locale)
        })
      );
    }

    if (shareSource.action === "template") {
      upsertRecentActivity(
        createShareTemplateRecentActivityItem({
          shareId: shareSource.shareId,
          title: deriveRecentActivityTitle(currentMarkdown, currentSource, messages),
          href: getShareWorkspaceHref(shareSource.shareId, "template", locale)
        })
      );
    }
  }, [currentMarkdown, currentSource, locale, messages]);

  useEffect(() => {
    if (!currentMarkdown.trim()) {
      return;
    }

    const sourceKind = getAnalyticsSourceKind(currentSource, activeTab?.sourceKind);
    const documentKey = `${activeTabId}:${sourceKind}:${currentSource}`;

    if (renderedDocumentKeysRef.current.has(documentKey)) {
      return;
    }

    renderedDocumentKeysRef.current.add(documentKey);
    trackProductEvent("first_render", {
      content_size_bucket: getContentSizeBucket(currentMarkdown.length),
      locale,
      source_kind: sourceKind,
      surface: "workspace"
    });
  }, [activeTab?.sourceKind, activeTabId, currentMarkdown, currentSource, locale]);

  useEffect(() => {
    setShareUrl("");
    showShareCopyState("idle");
  }, [currentMarkdown]);

  useEffect(() => {
    tabsRef.current = tabs;
  }, [tabs]);

  useEffect(() => {
    activeTabIdRef.current = activeTabId;
  }, [activeTabId]);

  useEffect(() => {
    const storedTabs = readStoredWorkspaceTabs();

    if (!storedTabs) {
      setTabsStorageReady(true);
      return;
    }

    restoredStoredTabsRef.current = true;

    if (tabRestoreStrategy === "merge") {
      const initialTab = createWorkspaceTab(markdown, sourceInput);

      setTabs([initialTab, ...storedTabs.tabs].slice(0, maxStoredWorkspaceTabs));
      setActiveTabId(initialTab.id);
      setCurrentMarkdown(initialTab.markdown);
      setCurrentSource(initialTab.sourceInput);
      setActiveImportMode(deriveImportMode(initialTab.sourceInput));
      queuePreviewScrollRestore(initialTab.previewScrollTop ?? 0);
      setTabsStorageReady(true);
      return;
    }

    const activeStoredTab =
      storedTabs.tabs.find((tab) => tab.id === storedTabs.activeTabId) ?? storedTabs.tabs[0];

    setTabs(storedTabs.tabs);
    setActiveTabId(activeStoredTab.id);
    setCurrentMarkdown(activeStoredTab.markdown);
    setCurrentSource(activeStoredTab.sourceInput);
    setActiveImportMode(deriveImportMode(activeStoredTab.sourceInput));
    queuePreviewScrollRestore(activeStoredTab.previewScrollTop ?? 0);
    setTabsStorageReady(true);
  }, []);

  useEffect(() => {
    setTabs((currentTabs) => {
      let changed = false;
      const nextTabs = currentTabs.map((tab) => {
        if (tab.id !== activeTabId) {
          return tab;
        }

        const nextPreviewScrollTop = tab.id === activeTabId ? activePreviewScrollTopRef.current : tab.previewScrollTop;

        if (
          tab.markdown === currentMarkdown &&
          tab.sourceInput === currentSource &&
          tab.previewScrollTop === nextPreviewScrollTop
        ) {
          return tab;
        }

        changed = true;
        return {
          ...tab,
          markdown: currentMarkdown,
          previewScrollTop: nextPreviewScrollTop,
          sourceInput: currentSource,
          updatedAt: Date.now()
        };
      });

      return changed ? nextTabs : currentTabs;
    });
  }, [activeTabId, currentMarkdown, currentSource]);

  useEffect(() => {
    if (!tabsStorageReady) {
      return;
    }

    const saveTimer = window.setTimeout(() => {
      writeStoredWorkspaceTabs(
        getActiveWorkspaceTabsSnapshot(tabs, activeTabId, currentMarkdown, currentSource, getCurrentPreviewScrollTop()),
        activeTabId
      );
    }, 260);

    return () => {
      window.clearTimeout(saveTimer);
    };
  }, [activeTabId, currentMarkdown, currentSource, tabs, tabsStorageReady]);

  useLayoutEffect(() => {
    if (currentMode === "editor" || pendingPreviewScrollRestoreRef.current === null) {
      return;
    }

    const preview = previewRef.current;

    if (!preview) {
      return;
    }

    const nextScrollTop = pendingPreviewScrollRestoreRef.current;

    preview.scrollTop = nextScrollTop;
    activePreviewScrollTopRef.current = nextScrollTop;
    lastMobilePreviewScrollTopRef.current = nextScrollTop;
    pendingPreviewScrollRestoreRef.current = null;
  }, [activeTabId, currentMode, previewMarkdown]);

  useEffect(() => {
    const saveDraft = () => {
      persistWorkspaceDraft(latestMarkdownRef.current);
      writeStoredWorkspaceTabs(
        getActiveWorkspaceTabsSnapshot(
          tabsRef.current,
          activeTabIdRef.current,
          latestMarkdownRef.current,
          latestSourceRef.current,
          getCurrentPreviewScrollTop()
        ),
        activeTabIdRef.current
      );
    };

    window.addEventListener("pagehide", saveDraft);

    return () => {
      saveDraft();
      window.removeEventListener("pagehide", saveDraft);
    };
  }, []);

  useEffect(() => {
    const saveTimer = window.setTimeout(() => {
      persistWorkspaceDraft(currentMarkdown);
    }, 320);

    return () => {
      window.clearTimeout(saveTimer);
    };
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
    const storedLightTheme = window.localStorage.getItem(workspaceThemeStorageKeys.light);
    const storedDarkTheme = window.localStorage.getItem(workspaceThemeStorageKeys.dark);
    const legacyTheme =
      window.localStorage.getItem(workspaceThemeStorageKeys.template) ??
      window.localStorage.getItem(workspaceThemeStorageKeys.theme);
    const storedMode = window.localStorage.getItem(workspaceModeStorageKey);
    const storedSplitPercent = Number.parseFloat(window.localStorage.getItem(workspaceSplitStorageKey) ?? "");
    const storedTabsWidth = Number.parseFloat(window.localStorage.getItem(workspaceTabsWidthStorageKey) ?? "");
    const storedTabsCollapsed = window.localStorage.getItem(workspaceTabsCollapsedStorageKey);
    const storedPreviewFont = window.localStorage.getItem(workspacePreviewFontStorageKey);
    const storedPreviewFontSize = Number.parseFloat(window.localStorage.getItem(workspacePreviewFontSizeStorageKey) ?? "");
    const storedPreviewLineHeight = Number.parseFloat(
      window.localStorage.getItem(workspacePreviewLineHeightStorageKey) ?? ""
    );
    const storedPreviewMargin = Number.parseFloat(window.localStorage.getItem(workspacePreviewMarginStorageKey) ?? "");

    const validLegacyTheme = isWorkspaceTheme(legacyTheme) ? legacyTheme : null;
    const legacyColorScheme = validLegacyTheme ? getWorkspaceThemeColorScheme(validLegacyTheme) : null;

    if (validLegacyTheme && legacyColorScheme === "light" && !storedLightTheme) {
      window.localStorage.setItem(workspaceThemeStorageKeys.light, validLegacyTheme);
    } else if (validLegacyTheme && legacyColorScheme === "dark" && !storedDarkTheme) {
      window.localStorage.setItem(workspaceThemeStorageKeys.dark, validLegacyTheme);
    }

    setTheme(
      resolvePreferredWorkspaceTheme({
        legacyTheme: validLegacyTheme,
        storedDarkTheme,
        storedLightTheme,
        systemColorScheme: getSystemWorkspaceColorScheme()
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
      ? compactViewport && storedMode === "split"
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
    } else if (storedTabsCollapsed === "true" || storedTabsCollapsed === "false") {
      setTabsCollapsed(storedTabsCollapsed === "true");
    }

    if (isWorkspacePreviewFont(storedPreviewFont)) {
      setPreviewFont(storedPreviewFont);
    }

    if (Number.isFinite(storedPreviewFontSize)) {
      setPreviewFontSize(clampPreviewFontSize(storedPreviewFontSize));
    }

    if (Number.isFinite(storedPreviewLineHeight)) {
      setPreviewLineHeight(clampPreviewLineHeight(storedPreviewLineHeight));
    }

    if (Number.isFinite(storedPreviewMargin)) {
      setPreviewMargin(clampPreviewMargin(storedPreviewMargin));
    }
  }, []);

  useEffect(() => {
    if (!compactWorkspace) {
      setMobileHeaderVisible(true);
      setMobilePreviewControlsOpen(false);
      return;
    }

    setTabsCollapsed(true);
    setMobileHeaderVisible(true);
    setMobilePreviewControlsOpen(false);
    setCurrentMode((current) => (current === "split" ? "preview" : current));
  }, [compactWorkspace]);

  useEffect(() => {
    window.localStorage.setItem(workspaceSplitStorageKey, String(Math.round(splitEditorPercent)));
  }, [splitEditorPercent]);

  useEffect(() => {
    if (skipNextTabsWidthPersistRef.current) {
      skipNextTabsWidthPersistRef.current = false;
      return;
    }

    window.localStorage.setItem(workspaceTabsWidthStorageKey, String(Math.round(tabsWidth)));
  }, [tabsWidth]);

  useEffect(() => {
    if (skipNextModePersistRef.current) {
      skipNextModePersistRef.current = false;
      return;
    }

    window.localStorage.setItem(workspaceModeStorageKey, currentMode);
  }, [currentMode]);

  useEffect(() => {
    window.localStorage.setItem(workspaceTabsCollapsedStorageKey, String(tabsCollapsed));
  }, [tabsCollapsed]);

  useEffect(() => {
    window.localStorage.setItem(workspacePreviewFontStorageKey, previewFont);
  }, [previewFont]);

  useEffect(() => {
    window.localStorage.setItem(workspacePreviewFontSizeStorageKey, String(previewFontSize));
  }, [previewFontSize]);

  useEffect(() => {
    window.localStorage.setItem(workspacePreviewLineHeightStorageKey, String(previewLineHeight));
  }, [previewLineHeight]);

  useEffect(() => {
    window.localStorage.setItem(workspacePreviewMarginStorageKey, String(previewMargin));
  }, [previewMargin]);

  useEffect(() => {
    window.clearTimeout(statusAutoDismissTimeoutRef.current);

    if (!statusMessage || documentConversionPending) {
      return;
    }

    statusAutoDismissTimeoutRef.current = window.setTimeout(() => {
      setStatusMessage((current) => (current === statusMessage ? undefined : current));
    }, statusAutoDismissDelayMs);

    return () => {
      window.clearTimeout(statusAutoDismissTimeoutRef.current);
    };
  }, [documentConversionPending, statusMessage]);

  useEffect(() => {
    if (!themeStorageReady) {
      return;
    }

    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem(
      getWorkspaceThemeColorScheme(theme) === "dark" ? workspaceThemeStorageKeys.dark : workspaceThemeStorageKeys.light,
      theme
    );
    window.localStorage.setItem(workspaceThemeStorageKeys.template, theme);
    window.localStorage.setItem(workspaceThemeStorageKeys.theme, theme);
  }, [theme, themeStorageReady]);

  useEffect(() => {
    if (restoredStoredTabsRef.current) {
      return;
    }

    setCurrentSource(sourceInput);
    setActiveImportMode(deriveImportMode(sourceInput));
  }, [sourceInput]);

  useEffect(() => {
    setStatusMessage(initialStatusMessage);
  }, [initialStatusMessage]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    if (params.get("import") !== "file") {
      return;
    }

    const pendingImport = parsePendingWorkspaceImport(
      window.localStorage.getItem(pendingWorkspaceImportKey)
    );

    window.localStorage.removeItem(pendingWorkspaceImportKey);

    if (!pendingImport) {
      setStatusMessage("Could not open the selected file.");
      return;
    }

    openImportedFileTab(
      pendingImport.markdown,
      pendingImport.sourceInput,
      pendingImport.statusMessage ?? messages.status.loadedFile("Markdown file")
    );
  }, []);

  useEffect(() => {
    void restoreFolderSession();
  }, []);

  useEffect(() => {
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
      window.clearTimeout(previewScrollSaveTimerRef.current);

      if (suppressPreviewScrollSyncTimerRef.current !== null) {
        window.clearTimeout(suppressPreviewScrollSyncTimerRef.current);
      }

      if (paneScrollFrameRef.current !== null) {
        window.cancelAnimationFrame(paneScrollFrameRef.current);
      }
    };
  }, []);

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
    previewSourcePositionTargetsRef.current = buildPreviewSourcePositionTargets(previewRef.current);
  }, [currentMode, previewMarkdown]);

  useLayoutEffect(() => {
    if (!syncPreviewAfterEditorChangeRef.current) {
      return;
    }

    syncPreviewAfterEditorChangeRef.current = false;

    const editor = editorRef.current;
    const preview = previewRef.current;

    if (!editor || !preview) {
      return;
    }

    const frame = window.requestAnimationFrame(() => {
      syncPreviewToSourceLine(getCurrentMarkdownLineForOffset(lastEditorSelectionStartRef.current), editor);
    });

    return () => {
      window.cancelAnimationFrame(frame);
    };
  }, [previewMarkdown, currentMode]);

  useEffect(() => {
    if (!isActiveFolderDocument) {
      setSaveState("idle");
      return;
    }

    if (!activeFolderDirty) {
      setSaveState((current) => (current === "saving" ? current : "saved"));
      return;
    }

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
        if (showToolbarImportActions) {
          void handlePasteIntoEditor();
        } else {
          void handleNewTabPaste();
        }
        return;
      }

      if (shortcut.id === "save") {
        event.preventDefault();
        void saveCurrentFolderFile();
        return;
      }

      if (shortcut.id === "share") {
        event.preventDefault();
        void handleShare();
        return;
      }

      if (shortcut.id === "export-html") {
        event.preventDefault();
        handleExportHtml();
        return;
      }

      if (shortcut.id === "export-pdf") {
        event.preventDefault();
        handleExportPdf();
        return;
      }

      if (shortcut.id === "folder-search") {
        event.preventDefault();
        if (folderRootHandle) {
          setFolderSearchOpen(true);
        } else {
          setStatusMessage(messages.folder.openFolder);
        }
        return;
      }

      if (shortcut.id === "toggle-sidebar") {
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
    folderRootHandle,
    hasHeadings,
    immersiveReaderOpen,
    messages.folder.openFolder,
    newTabDialogOpen,
    shareUrl,
    shortcutHelpOpen,
    shortcutPlatform,
    showToolbarImportActions,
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
        window.history.replaceState(null, "", `#${pendingHash}`);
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

  function updateActiveTabMetadata(patch: Partial<WorkspaceTab>) {
    setTabs((currentTabs) =>
      currentTabs.map((tab) =>
        tab.id === activeTabId
          ? {
              ...tab,
              ...patch,
              updatedAt: Date.now()
            }
          : tab
      )
    );
  }

  async function loadFolderSession(handle: FileSystemDirectoryHandle, status?: string) {
    const scan = await scanMarkdownFolder(handle);

    setFolderRootHandle(handle);
    setFolderRootName(handle.name || "Local folder");
    setFolderFiles(scan.files);
    setFolderPermission("granted");
    setFolderPartial(scan.partial);
    setFolderSkippedCount(scan.skippedCount);
    setTabsCollapsed(isCompactViewport());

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
        setFolderRootHandle(handle);
        setFolderRootName(handle.name || "Local folder");
        setStatusMessage(messages.folder.reconnectNeeded);
        return;
      }

      await saveRootFolderHandle(handle).catch(() => undefined);
      await loadFolderSession(handle, messages.folder.opened(handle.name || "Local folder"));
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
      setStatusMessage(messages.folder.notFolderFile);
      return false;
    }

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

      const saved = await writeFolderDocument(entry.handle, currentMarkdown);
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
      });
      setSaveState("saved");
      setStatusMessage(messages.folder.saved);
      trackSuccessfulJob("save", {
        content_size_bucket: getContentSizeBucket(currentMarkdown.length),
        locale,
        source_kind: "folder-file"
      });
      return true;
    } catch {
      window.localStorage.setItem(workspaceDraftStorageKey, currentMarkdown);
      setSaveState("failed");
      setStatusMessage(messages.folder.saveFailed);
      return false;
    }
  }

  async function ensureFolderSwitchAllowed() {
    if (!activeFolderDirty) {
      return true;
    }

    if (window.confirm(messages.folder.saveBeforeSwitch)) {
      return saveCurrentFolderFile();
    }

    return window.confirm(messages.folder.discardBeforeSwitch);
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

    try {
      const document = await readFolderDocument(entry.handle);
      const savedHash = hashMarkdown(document.markdown);

      setCurrentMarkdown(document.markdown);
      setCurrentSource(`folder:${entry.path}`);
      setActiveImportMode("file");
      updateActiveTabMetadata({
        folderFilePath: entry.path,
        folderLastModified: document.lastModified,
        hasExplicitImportChoice: true,
        hasExplicitSave: true,
        markdown: document.markdown,
        savedMarkdownHash: savedHash,
        sourceInput: `folder:${entry.path}`,
        sourceKind: "folder-file"
      });
      setSaveState("saved");
      setStatusMessage(messages.status.loadedFile(entry.name));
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
      setCurrentMarkdown(nextMarkdown);
      setCurrentSource(`folder:${created.path}`);
      setActiveImportMode("file");
      updateActiveTabMetadata({
        folderFilePath: created.path,
        folderLastModified: created.lastModified,
        hasExplicitImportChoice: true,
        hasExplicitSave: true,
        markdown: nextMarkdown,
        savedMarkdownHash: hashMarkdown(nextMarkdown),
        sourceInput: `folder:${created.path}`,
        sourceKind: "folder-file"
      });
      setSaveState("saved");
      setStatusMessage(messages.status.loadedFile(created.name));
      setCurrentMode("preview");
      setTocOpen(false);
    } catch {
      setSaveState("failed");
      setStatusMessage(messages.folder.saveFailed);
    }
  }

  function openImportedFileTab(nextMarkdown: string, nextSourceInput: string, nextStatusMessage: string) {
    const importedTab = createExplicitImportTab(nextMarkdown, nextSourceInput, {
      sourceKind: "file-import"
    });

    activateWorkspaceTab(importedTab, "file", nextStatusMessage);
  }

  function activateWorkspaceTab(nextTab: WorkspaceTab, importMode: SourcePanelMode, nextStatusMessage?: string) {
    setTabs((currentTabs) =>
      [
        ...getActiveWorkspaceTabsSnapshot(
          currentTabs,
          activeTabIdRef.current,
          latestMarkdownRef.current,
          latestSourceRef.current,
          getCurrentPreviewScrollTop()
        ),
        nextTab
      ].slice(-maxStoredWorkspaceTabs)
    );
    setActiveTabId(nextTab.id);
    setCurrentMarkdown(nextTab.markdown);
    setCurrentSource(nextTab.sourceInput);
    setActiveImportMode(importMode);
    setStatusMessage(nextStatusMessage ?? messages.status.newTab);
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

    setDocumentConversionPending(true);
    setStatusMessage(messages.status.convertingFile(fileName));

    try {
      const result = await convertDocumentToMarkdown(file);
      const sourceName = decodeFileName(result.sourceName);
      const nextSourceInput = `converted:${sourceName}`;
      const nextTitle = deriveRecentActivityTitle(result.markdown, nextSourceInput, messages);
      const nextTab = createExplicitImportTab(result.markdown, nextSourceInput, {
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
  }

  async function handleNewTabBlank() {
    if (!(await ensureFolderSwitchAllowed())) {
      return;
    }

    const nextTab = createExplicitImportTab("", "", {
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

      if (pastedSource && shouldImportPastedTextAsUrl(pastedSource)) {
        try {
          const result = await loadSource(pastedSource);
          const resolvedUrl = result.resolvedUrl ?? pastedSource;
          const nextTab = createExplicitImportTab(result.markdown, resolvedUrl, {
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
        sourceKind: "draft"
      });

      activateWorkspaceTab(nextTab, "paste", messages.status.pastePermission);
      handleWorkspaceModeChange("editor");
    }
  }

  function handleNewTabFile() {
    if (activeFolderDirty) {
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
    setTabs((currentTabs) =>
      getActiveWorkspaceTabsSnapshot(
        currentTabs,
        activeTabIdRef.current,
        latestMarkdownRef.current,
        latestSourceRef.current,
        getCurrentPreviewScrollTop()
      )
    );
    setActiveTabId(selectedTab.id);
    setCurrentMarkdown(selectedTab.markdown);
    setCurrentSource(selectedTab.sourceInput);
    setActiveImportMode(deriveImportMode(selectedTab.sourceInput));
    setStatusMessage(messages.status.switchedTo(getWorkspaceTabTitle(selectedTab, messages)));
    queuePreviewScrollRestore(selectedTab.previewScrollTop ?? 0);
    setTocOpen(false);
    collapseTabsForReading();
  }

  function handleSelectTab(tabId: string) {
    const selectedTab = tabs.find((tab) => tab.id === tabId);

    if (!selectedTab) {
      return;
    }

    if (selectedTab.id === activeTabId) {
      collapseTabsForReading();
      return;
    }

    if (!activeFolderDirty) {
      switchToTab(selectedTab);
      return;
    }

    void (async () => {
      if (await ensureFolderSwitchAllowed()) {
        switchToTab(selectedTab);
      }
    })();
  }

  function handleCloseTab(tabId: string) {
    const currentTabsSnapshot = getActiveWorkspaceTabsSnapshot(
      tabs,
      activeTabId,
      latestMarkdownRef.current,
      latestSourceRef.current,
      getCurrentPreviewScrollTop()
    );
    const tabIndex = currentTabsSnapshot.findIndex((tab) => tab.id === tabId);

    if (tabIndex === -1) {
      return;
    }

    if (currentTabsSnapshot.length === 1) {
      const nextTab = createWorkspaceTab();

      setTabs([nextTab]);
      setActiveTabId(nextTab.id);
      setCurrentMarkdown(nextTab.markdown);
      setCurrentSource(nextTab.sourceInput);
      setActiveImportMode("paste");
      setStatusMessage(messages.status.closedTab);
      queuePreviewScrollRestore(0);
      setTocOpen(false);
      return;
    }

    const nextTabs = currentTabsSnapshot.filter((tab) => tab.id !== tabId);

    setTabs(nextTabs);

    if (tabId === activeTabId) {
      const nextActiveTab = nextTabs[Math.min(tabIndex, nextTabs.length - 1)];

      setActiveTabId(nextActiveTab.id);
      setCurrentMarkdown(nextActiveTab.markdown);
      setCurrentSource(nextActiveTab.sourceInput);
      setActiveImportMode(deriveImportMode(nextActiveTab.sourceInput));
      queuePreviewScrollRestore(nextActiveTab.previewScrollTop ?? 0);
      setTocOpen(false);
    }

    setStatusMessage(messages.status.closedTab);
  }

  async function handleParseSource(sourceOverride?: string) {
    const requestedSource = (sourceOverride ?? currentSource).trim();

    if (!requestedSource) {
      setStatusMessage(messages.status.urlRequired);
      return;
    }

    trackProductEvent("source_selected", {
      locale,
      source_kind: "remote-url",
      surface: "workspace"
    });

    try {
      const result = await loadSource(requestedSource);
      const resolvedUrl = result.resolvedUrl ?? requestedSource;

      setActiveImportMode("url");
      setCurrentMarkdown(result.markdown);
      setCurrentSource(resolvedUrl);
      updateActiveTabMetadata({
        hasExplicitImportChoice: true,
        markdown: result.markdown,
        sourceInput: resolvedUrl,
        sourceKind: "remote-url"
      });
      trackProductEvent("import_success", {
        content_size_bucket: getContentSizeBucket(result.markdown.length),
        locale,
        source_kind: "remote-url",
        surface: "workspace"
      });
      setStatusMessage(messages.status.loadedSource(result.label));
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : messages.status.loadFailed);
    }
  }

  async function handleFileImport(file: File) {
    trackProductEvent("source_selected", {
      file_size_bucket: getFileSizeBucket(file.size),
      file_type: getFileType(file.name),
      locale,
      source_kind: isConvertibleDocumentFile(file) ? "converted-file" : "file-import",
      surface: "workspace"
    });

    try {
      if (isConvertibleDocumentFile(file)) {
        await openConvertedFileInNewTab(file);
        return;
      }

      const fileName = decodeFileName(file.name);
      const nextMarkdown = await readFileContents(file);

      setActiveImportMode("file");
      setCurrentSource(`file:${fileName}`);
      setCurrentMarkdown(nextMarkdown);
      updateActiveTabMetadata({
        hasExplicitImportChoice: true,
        markdown: nextMarkdown,
        sourceInput: `file:${fileName}`,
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
      setStatusMessage(messages.status.loadedFile(fileName));
      setCurrentMode("preview");
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : messages.status.loadFailed);
    }
  }

  async function handleConvertFile(file: File) {
    try {
      await openConvertedFileInNewTab(file);
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : messages.status.loadFailed);
    }
  }

  async function handlePasteIntoEditor() {
    trackProductEvent("source_selected", {
      locale,
      source_kind: "paste",
      surface: "workspace"
    });

    try {
      const pasted = await navigator.clipboard.readText();

      setActiveImportMode("paste");

      if (pasted) {
        setCurrentMarkdown(pasted);
        updateActiveTabMetadata({
          hasExplicitImportChoice: true,
          markdown: pasted,
          sourceKind: "draft"
        });
        trackProductEvent("import_success", {
          content_size_bucket: getContentSizeBucket(pasted.length),
          locale,
          source_kind: "paste",
          surface: "workspace"
        });
        setStatusMessage(messages.status.pasted);
      } else {
        updateActiveTabMetadata({
          hasExplicitImportChoice: true,
          sourceKind: "draft"
        });
        handleWorkspaceModeChange("editor");
        setStatusMessage(messages.status.emptyClipboard);
      }
    } catch {
      updateActiveTabMetadata({
        hasExplicitImportChoice: true,
        sourceKind: "draft"
      });
      handleWorkspaceModeChange("editor");
      setStatusMessage(messages.status.pastePermission);
    }
  }

  async function exportCurrentPreviewHtml() {
    const previewMarkup = previewRef.current?.innerHTML ?? "";
    const firstHeading = headings[0]?.text ?? messages.document.defaultExportTitle;
    const { exportMarkdownHtml } = await import("@/lib/workspace/export-html");

    exportMarkdownHtml(previewMarkup, firstHeading, theme);
    trackSuccessfulJob("export_html", {
      content_size_bucket: getContentSizeBucket(currentMarkdown.length),
      locale,
      source_kind: getAnalyticsSourceKind(currentSource, activeTab?.sourceKind)
    });
    setStatusMessage(messages.status.exportedHtml);
  }

  function handleExportHtml() {
    if (!previewRef.current) {
      pendingHtmlExportRef.current = true;
      handleWorkspaceModeChange("split");
      return;
    }

    void exportCurrentPreviewHtml();
  }

  function handleExportPdf() {
    window.print();
    trackSuccessfulJob("export_pdf", {
      content_size_bucket: getContentSizeBucket(currentMarkdown.length),
      locale,
      source_kind: getAnalyticsSourceKind(currentSource, activeTab?.sourceKind)
    });
    setStatusMessage(messages.status.openedPrint);
  }

  async function handleShare() {
    setStatusMessage(messages.status.creatingShare);
    showShareCopyState("idle");

    try {
      const share = await createShare(currentMarkdown, headings[0]?.text);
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
      source: "share_success"
    });
  }

  function getCurrentMarkdownLineForOffset(offset: number) {
    if (lineStartsCacheRef.current.markdown !== currentMarkdown) {
      lineStartsCacheRef.current = {
        markdown: currentMarkdown,
        starts: buildMarkdownLineStarts(currentMarkdown)
      };
    }

    return getMarkdownLineForOffset(lineStartsCacheRef.current.starts, offset);
  }

  function applyPaneScroll(source: HTMLElement, target: HTMLElement) {
    if (currentMode !== "split" || !target) {
      return;
    }

    if (!source.isConnected || !target.isConnected) {
      return;
    }

    const sourceMax = Math.max(source.scrollHeight - source.clientHeight, 0);
    const targetMax = Math.max(target.scrollHeight - target.clientHeight, 0);
    const nextScrollTop = sourceMax === 0 ? 0 : Math.round((source.scrollTop / sourceMax) * targetMax);

    if (target.scrollTop !== nextScrollTop) {
      target.scrollTop = nextScrollTop;
    }
  }

  function syncPaneScroll(source: HTMLElement, target: HTMLElement | null) {
    if (currentMode !== "split" || !target) {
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
  }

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

  function suppressPreviewScrollSyncOnce() {
    if (suppressPreviewScrollSyncTimerRef.current !== null) {
      window.clearTimeout(suppressPreviewScrollSyncTimerRef.current);
    }

    suppressPreviewScrollSyncRef.current = true;
    suppressPreviewScrollSyncTimerRef.current = window.setTimeout(() => {
      suppressPreviewScrollSyncRef.current = false;
      suppressPreviewScrollSyncTimerRef.current = null;
    }, 90);
  }

  function syncPreviewToSourceLine(sourceLine: number, fallbackSource?: HTMLElement | null) {
    if (currentMode !== "split") {
      return;
    }

    const preview = previewRef.current;

    if (!preview) {
      return;
    }

    if (previewSourcePositionTargetsRef.current.length === 0) {
      previewSourcePositionTargetsRef.current = buildPreviewSourcePositionTargets(preview);
    }

    const anchor = findPreviewSourcePositionTarget(previewSourcePositionTargetsRef.current, sourceLine)?.element ?? null;

    if (!anchor) {
      if (fallbackSource) {
        syncPaneScroll(fallbackSource, preview);
      }

      return;
    }

    const previewRect = preview.getBoundingClientRect();
    const anchorRect = anchor.getBoundingClientRect();
    const anchorTop = anchorRect.top - previewRect.top + preview.scrollTop;
    const nextScrollTop = Math.max(Math.round(anchorTop - preview.clientHeight * 0.24), 0);

    if (Math.abs(preview.scrollTop - nextScrollTop) < 16) {
      return;
    }

    suppressPreviewScrollSyncOnce();
    preview.scrollTop = nextScrollTop;
  }

  function handleEditorMarkdownChange(nextMarkdown: string) {
    syncPreviewAfterEditorChangeRef.current = true;
    setCurrentMarkdown(nextMarkdown);
  }

  function handleEditorSelectionChange(selectionStart: number) {
    lastEditorSelectionStartRef.current = selectionStart;
  }

  function handleEditorKeyboardNavigation(selectionStart: number, sourceElement: HTMLElement) {
    lastEditorSelectionStartRef.current = selectionStart;
    syncPreviewToSourceLine(getCurrentMarkdownLineForOffset(selectionStart), sourceElement);
  }

  function handleTocNavigate(id: string) {
    const preview = previewRef.current;
    const target = findPreviewTargetById(preview, id) ?? document.getElementById(id);

    if (!target) {
      return;
    }

    if (preview && preview.contains(target)) {
      const previewRect = preview.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      const nextScrollTop = Math.max(targetRect.top - previewRect.top + preview.scrollTop - 12, 0);

      if (typeof preview.scrollTo === "function") {
        preview.scrollTo({
          top: nextScrollTop,
          behavior: "smooth"
        });
      } else {
        preview.scrollTop = nextScrollTop;
      }
    } else if (typeof target.scrollIntoView === "function") {
      target.scrollIntoView({
        block: "start",
        behavior: "smooth"
      });
    }

    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `#${id}`);
    }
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

  function renderTabsToggleButton() {
    return (
      <button
        aria-expanded={!tabsCollapsed}
        aria-label={tabsCollapsed ? messages.tabs.expand : messages.tabs.collapse}
        className="workspace-tabs-toggle-button"
        data-collapsed={tabsCollapsed}
        data-icon={tabsCollapsed ? "open" : compactWorkspace ? "close" : "collapse"}
        onClick={() => {
          setMobileHeaderVisible(true);
          setTabsCollapsed((current) => !current);
        }}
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
    );
  }

  function renderWorkspaceHomeLink() {
    return (
      <BrandLink
        ariaLabel={messages.header.home}
        className="workspace-home"
        compact
        href={localizePath("/", locale)}
        title="Markdownviewer"
      />
    );
  }

  function renderRailModeCycleButton() {
    const nextMode = getNextWorkspaceMode(currentMode);

    return (
      <button
        aria-label={messages.toolbar.modes[currentMode]}
        className="toolbar-button workspace-view-cycle-button"
        data-mode={currentMode}
        onClick={cycleWorkspaceMode}
        title={messages.toolbar.modes[nextMode]}
        type="button"
      >
        <span aria-hidden="true" className="workspace-view-cycle-icon">
          {getWorkspaceModeIcon(currentMode)}
        </span>
      </button>
    );
  }

  function renderRailNavigation() {
    return (
      <div className="workspace-tabs-nav">
        <div className="workspace-tabs-nav-brand">
          <div className="workspace-tabs-nav-brand-main">
            {!compactWorkspace ? renderTabsToggleButton() : null}
            {renderWorkspaceHomeLink()}
          </div>
          {sourceLabel ? <span className="workspace-tabs-nav-source">{sourceLabel}</span> : null}
        </div>
      </div>
    );
  }

  function renderRailFooterControls() {
    return (
      <div className="workspace-tabs-footer-actions">
        <div className="workspace-tabs-nav-actions">
          <div className="workspace-tabs-nav-language">
            <LanguageSwitcher currentLocale={locale} path="/workspace" />
          </div>
          <button
            aria-label={messages.shortcuts.button}
            className="toolbar-button workspace-shortcuts-button"
            onClick={() => setShortcutHelpOpen(true)}
            title={getWorkspaceShortcutTitle(messages.shortcuts.button, "shortcut-help")}
            type="button"
          >
            <Keyboard aria-hidden="true" size={18} strokeWidth={2.2} />
          </button>
          {!compactWorkspace ? renderRailModeCycleButton() : null}
        </div>
        <a className="workspace-tabs-privacy-link" href={localizePath("/privacy", locale)}>
          {locale === "zh-CN" ? "隐私" : "Privacy"}
        </a>
      </div>
    );
  }

  function renderRailImportControls() {
    return (
      <WorkspaceToolbar
        activeImportMode={activeImportMode}
        className="workspace-tabs-import-toolbar"
        compact={false}
        messages={messages.toolbar}
        mode={currentMode}
        shortcutPlatform={shortcutPlatform}
        showImportActions
        showModeControls={false}
        showOverflowActions={false}
        onConvertFile={handleConvertFile}
        onExportHtml={handleExportHtml}
        onExportPdf={handleExportPdf}
        onActiveImportModeChange={setActiveImportMode}
        onFileImport={handleFileImport}
        onModeChange={handleWorkspaceModeChange}
        onOpenFolder={handleOpenFolder}
        onParseSource={handleParseSource}
        onPasteIntoEditor={handlePasteIntoEditor}
        onSaveToDisk={() => {
          void saveCurrentFolderFile();
        }}
        onSourceChange={setCurrentSource}
        sourceValue={currentSource}
      />
    );
  }

  function renderDocumentOverflowMenu() {
    return (
      <WorkspaceToolbar
        activeImportMode={activeImportMode}
        className="workspace-document-overflow-toolbar"
        compact={false}
        messages={messages.toolbar}
        mode={currentMode}
        shortcutPlatform={shortcutPlatform}
        showImportActions={false}
        showModeControls={false}
        showOverflowActions
        onConvertFile={handleConvertFile}
        onExportHtml={handleExportHtml}
        onExportPdf={handleExportPdf}
        onActiveImportModeChange={setActiveImportMode}
        onFileImport={handleFileImport}
        onModeChange={handleWorkspaceModeChange}
        onOpenFolder={handleOpenFolder}
        onParseSource={handleParseSource}
        onPasteIntoEditor={handlePasteIntoEditor}
        onSaveToDisk={() => {
          void saveCurrentFolderFile();
        }}
        onSourceChange={setCurrentSource}
        sourceValue={currentSource}
      />
    );
  }

  function renderDocumentHeaderLeading() {
    if (!tabsCollapsed) {
      return null;
    }

    return (
      <div className="workspace-current-document-left">
        {renderTabsToggleButton()}
      </div>
    );
  }

  function renderDocumentHeaderTrailing() {
    return (
      <div className="workspace-current-document-actions">
        {renderDocumentOverflowMenu()}
        <button
          aria-label={messages.toolbar.shareLink}
          className="toolbar-button workspace-preview-share-button"
          onClick={handleShare}
          title={getWorkspaceShortcutTitle(messages.toolbar.shareLink, "share")}
          type="button"
        >
          <Share2 aria-hidden="true" size={16} strokeWidth={2} />
        </button>
      </div>
    );
  }

  function renderNewTabButton(className = "") {
    return (
      <button
        aria-label={messages.tabs.newTab}
        className={["workspace-new-tab-button", className].filter(Boolean).join(" ")}
        onClick={handleNewTab}
        title={getWorkspaceShortcutTitle(messages.tabs.newTab, "new-tab")}
        type="button"
      >
        <Plus aria-hidden="true" size={17} strokeWidth={2.2} />
      </button>
    );
  }

  const handleCloseShareLink = useCallback(() => {
    setShareUrl("");
  }, []);

  const handleCloseNewTabDialog = useCallback(() => {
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

  return (
    <div
      className="workspace-page page-shell"
      data-compact-workspace={compactWorkspace}
      data-file-drag-active={fileDragActive}
      data-mobile-header-visible={mobileHeaderVisible}
      data-mobile-share-visible={showMobileShareButton}
      data-preview-controls-open={mobilePreviewControlsOpen}
      data-tabs-resizing={tabsResizing}
      data-tabs-collapsed={tabsCollapsed}
      onDragEnter={handleWorkspaceDragEnter}
      onDragLeave={handleWorkspaceDragLeave}
      onDragOver={handleWorkspaceDragOver}
      onDrop={(event) => {
        void handleWorkspaceDrop(event);
      }}
      ref={pageRef}
      style={workspacePageStyle}
    >
      {compactWorkspace && !tabsCollapsed ? (
        <button
          aria-label={messages.tabs.collapse}
          className="workspace-tabs-backdrop"
          onClick={() => setTabsCollapsed(true)}
          type="button"
        />
      ) : null}
      {compactWorkspace ? (
      <div className="workspace-header">
        <div className="workspace-header-tabs-control">
          {renderTabsToggleButton()}
          {renderWorkspaceHomeLink()}
        </div>
        <div className="workspace-header-meta">
          {sourceLabel ? <div className="workspace-source-chip">{sourceLabel}</div> : null}
        </div>
        <div className="workspace-header-language">
          <LanguageSwitcher currentLocale={locale} path="/workspace" />
        </div>
        <button
          aria-label={messages.shortcuts.button}
          className="toolbar-button workspace-shortcuts-button"
          onClick={() => setShortcutHelpOpen(true)}
          title={getWorkspaceShortcutTitle(messages.shortcuts.button, "shortcut-help")}
          type="button"
        >
          <Keyboard aria-hidden="true" size={18} strokeWidth={2.2} />
        </button>
        <WorkspaceToolbar
          activeImportMode={activeImportMode}
          compact={compactWorkspace}
          messages={messages.toolbar}
          mode={currentMode}
          shortcutPlatform={shortcutPlatform}
          showImportActions={showToolbarImportActions}
          onConvertFile={handleConvertFile}
          onExportHtml={handleExportHtml}
          onExportPdf={handleExportPdf}
          onActiveImportModeChange={setActiveImportMode}
          onFileImport={handleFileImport}
          onModeChange={handleWorkspaceModeChange}
          onOpenFolder={handleOpenFolder}
          onParseSource={handleParseSource}
          onPasteIntoEditor={handlePasteIntoEditor}
          onSaveToDisk={() => {
            void saveCurrentFolderFile();
          }}
          onSourceChange={setCurrentSource}
          sourceValue={currentSource}
        />
        {showMobileShareButton ? (
          <button
            aria-label={messages.preview.immersiveReader}
            className="toolbar-button workspace-preview-mobile-immersive-button"
            onClick={() => setImmersiveReaderOpen(true)}
            title={getWorkspaceShortcutTitle(messages.preview.immersiveReader, "immersive-reader")}
            type="button"
          >
            <BookOpen aria-hidden="true" size={18} strokeWidth={2.2} />
          </button>
        ) : null}
        {showMobileShareButton ? (
          <button
            aria-label={messages.toolbar.shareLink}
            className="toolbar-button workspace-preview-mobile-share-button"
            onClick={handleShare}
            title={getWorkspaceShortcutTitle(messages.toolbar.shareLink, "share")}
            type="button"
          >
            <Share2 aria-hidden="true" size={18} strokeWidth={2.2} />
          </button>
        ) : null}
      </div>
      ) : null}
      {folderRootHandle ? (
        !tabsCollapsed ? (
          <FolderRail
            activePath={activeFolderPath}
            files={folderFiles}
            headerSlot={(
              <>
                {renderRailNavigation()}
                {renderRailImportControls()}
              </>
            )}
            footerSlot={renderRailFooterControls()}
            messages={messages.folder}
            onNewFile={handleNewFolderFile}
            onOpenFile={(path) => {
              void openFolderFile(path);
            }}
            onReconnect={handleReconnectFolder}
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
        <aside
          aria-hidden={compactWorkspace && tabsCollapsed ? true : undefined}
          aria-label={messages.tabs.railLabel}
          className="workspace-tabs-rail"
          data-open={!tabsCollapsed}
        >
          {renderRailNavigation()}
          {renderRailImportControls()}
          <div className="workspace-tabs-list-actions">
            {renderNewTabButton("workspace-new-tab-button--list")}
          </div>
          <div aria-label={messages.tabs.railLabel} className="workspace-tabs-list">
            {tabItems.map((tab) => (
              <div className="workspace-tab-row" data-active={tab.id === activeTabId} key={tab.id}>
                <button
                  aria-current={tab.id === activeTabId ? "page" : undefined}
                  className="workspace-tab-button"
                  onClick={() => handleSelectTab(tab.id)}
                  title={tab.title}
                  type="button"
                >
                  <span className="workspace-tab-title">{tab.title}</span>
                  <span className="workspace-tab-meta">{tab.sourceLabel}</span>
                </button>
                <button
                  aria-label={messages.tabs.close(tab.title)}
                  className="workspace-tab-close"
                  onClick={() => handleCloseTab(tab.id)}
                  title={messages.tabs.close(tab.title)}
                  type="button"
                >
                  <X aria-hidden="true" size={14} strokeWidth={2.2} />
                </button>
              </div>
            ))}
          </div>
          {renderRailFooterControls()}
        </aside>
      ) : null}
      {!tabsCollapsed ? (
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
        {statusMessage ? (
          <div
            aria-live="polite"
            className="workspace-status-message"
            data-state={documentConversionPending ? "loading" : "idle"}
            role="status"
          >
            <span className="workspace-status-message__text">{statusMessage}</span>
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
            closeShortcutTitle={getWorkspaceShortcutTitle(locale === "zh-CN" ? "关闭新建 tab" : "Close new tab dialog", "close-overlay")}
            fileShortcutTitle={getWorkspaceShortcutTitle(messages.toolbar.file, "new-tab-file")}
            folderShortcutTitle={getWorkspaceShortcutTitle(messages.toolbar.openFolder, "open-folder")}
            locale={locale}
            messages={messages}
            newTabShortcutTitle={getWorkspaceShortcutTitle(messages.tabs.newTab, "new-tab")}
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
            messages={messages.shortcuts}
            onClose={handleCloseShortcutHelp}
            platform={shortcutPlatform}
            shortcuts={shortcutHelpDefinitions}
          />
        ) : null}
        <input
          aria-label={`${messages.tabs.newTab} ${messages.toolbar.file}`}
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
        <RecentActivityPanel
          className="workspace-recent-panel"
          messages={messages.recent}
          testId="workspace-recent-panel"
        />
        <div
          className="workspace-grid"
          data-mode={currentMode}
          data-resizing={splitResizing}
          data-testid="workspace-grid"
          ref={gridRef}
          style={workspaceGridStyle}
        >
          {currentMode !== "preview" ? (
            <SourcePanel
              editorPresentationMode={editorPresentationMode}
              editorRef={editorRef}
              headerEnd={!compactWorkspace && currentMode === "editor" ? renderDocumentHeaderTrailing() : undefined}
              headerStart={!compactWorkspace && tabsCollapsed ? renderDocumentHeaderLeading() : undefined}
              markdown={currentMarkdown}
              messages={messages.editor}
              onEditorPresentationModeChange={setEditorPresentationMode}
              onEditorKeyboardNavigation={handleEditorKeyboardNavigation}
              onEditorSelectionChange={handleEditorSelectionChange}
              onEditorScroll={(element) => {
                syncPaneScroll(element, previewRef.current);
              }}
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
            <section
              className="workspace-card workspace-pane workspace-pane--preview workspace-preview-shell"
              data-testid="preview-panel"
              data-visible
            >
              {!compactWorkspace ? (
                <div className="workspace-pane-header workspace-pane-header--preview">
                  <div className="workspace-current-document-left">
                    {tabsCollapsed && currentMode === "preview" ? renderTabsToggleButton() : null}
                    <div className="workspace-preview-header-controls">
                      <button
                        aria-label={messages.preview.immersiveReader}
                        className="toolbar-button workspace-preview-immersive-button"
                        onClick={() => setImmersiveReaderOpen(true)}
                        title={getWorkspaceShortcutTitle(messages.preview.immersiveReader, "immersive-reader")}
                        type="button"
                      >
                        <BookOpen aria-hidden="true" className="workspace-preview-control-icon" size={18} strokeWidth={2.2} />
                      </button>
                      <WorkspaceThemeSelector compact messages={messages.preview} onThemeChange={setTheme} theme={theme} />
                      <WorkspacePreviewTypographyControls
                        compact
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
                        onFontSizeChange={(nextFontSize) => setPreviewFontSize(clampPreviewFontSize(nextFontSize))}
                        onLineHeightChange={(nextLineHeight) =>
                          setPreviewLineHeight(clampPreviewLineHeight(nextLineHeight))
                        }
                        onMarginChange={(nextMargin) => setPreviewMargin(clampPreviewMargin(nextMargin))}
                        shortcutTitles={previewTypographyShortcutTitles}
                      />
                    </div>
                  </div>
                  {renderDocumentHeaderTrailing()}
                </div>
              ) : null}
              <div
                className="workspace-reader-body"
                data-locale={locale}
                data-testid="preview-scroll-region"
                onScroll={(event) => {
                  handlePreviewScroll(event.currentTarget.scrollTop);

                  if (suppressPreviewScrollSyncRef.current) {
                    updateMobileChromeFromPreviewScroll(event.currentTarget.scrollTop);
                    return;
                  }

                  syncPaneScroll(event.currentTarget, editorRef.current);
                  updateMobileChromeFromPreviewScroll(event.currentTarget.scrollTop);
                }}
                ref={previewRef}
                style={previewReaderStyle}
                tabIndex={0}
              >
                <MarkdownRenderer markdown={previewMarkdown} onLinkClick={handlePreviewLinkClick} />
              </div>
              {compactWorkspace ? (
                <>
                  <div className="workspace-preview-bottom-bar" hidden={!mobilePreviewControlsOpen}>
                    <div className="workspace-preview-bottom-controls">
                      <WorkspaceThemeSelector compact messages={messages.preview} onThemeChange={setTheme} theme={theme} />
                      <WorkspacePreviewTypographyControls
                        compact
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
                        onFontSizeChange={(nextFontSize) => setPreviewFontSize(clampPreviewFontSize(nextFontSize))}
                        onLineHeightChange={(nextLineHeight) =>
                          setPreviewLineHeight(clampPreviewLineHeight(nextLineHeight))
                        }
                        onMarginChange={(nextMargin) => setPreviewMargin(clampPreviewMargin(nextMargin))}
                        shortcutTitles={previewTypographyShortcutTitles}
                        showMarginControl={false}
                      />
                    </div>
                  </div>
                  <button
                    aria-expanded={mobilePreviewControlsOpen}
                    aria-label={
                      mobilePreviewControlsOpen
                        ? locale === "zh-CN"
                          ? "隐藏底栏"
                          : "Hide bottom bar"
                        : locale === "zh-CN"
                          ? "显示底栏"
                          : "Show bottom bar"
                    }
                    className="workspace-preview-bottom-toggle"
                    onClick={() => setMobilePreviewControlsOpen((current) => !current)}
                    title={
                      mobilePreviewControlsOpen
                        ? locale === "zh-CN"
                          ? "隐藏底栏"
                          : "Hide bottom bar"
                        : locale === "zh-CN"
                          ? "显示底栏"
                          : "Show bottom bar"
                    }
                    type="button"
                  >
                    {mobilePreviewControlsOpen ? (
                      <X aria-hidden="true" size={20} strokeWidth={2.2} />
                    ) : (
                      <SlidersHorizontal aria-hidden="true" size={20} strokeWidth={2.2} />
                    )}
                  </button>
                </>
              ) : null}
            </section>
          ) : null}
        </div>
        {currentMode !== "editor" && hasHeadings ? (
          <OutlinePanel
            documentTitle={documentTitle}
            getScrollContainer={() => previewRef.current}
            headings={headings}
            messages={messages.preview}
            onNavigate={handleTocNavigate}
            onClose={handleCloseToc}
            onToggle={() => setTocOpen((current) => !current)}
            open={tocOpen}
            triggerTitle={getWorkspaceShortcutTitle(tocOpen ? messages.preview.closeContents : messages.preview.contents, "toggle-contents")}
          />
        ) : null}
        {currentMode !== "editor" && immersiveReaderOpen ? (
          <ImmersiveReaderOverlay
            documentTitle={documentTitle}
            headings={headings}
            initialScrollTop={getCurrentPreviewScrollTop()}
            locale={locale}
            markdown={previewMarkdown}
            messages={messages.preview}
            onClose={handleCloseImmersiveReader}
            onLinkClick={handlePreviewLinkClick}
            readerStyle={previewReaderStyle}
          />
        ) : null}
      </section>
    </div>
  );
}
