import type { SourcePanelMode } from "@/components/workspace/source-panel";
import { localizePath, type Locale } from "@/lib/i18n/locales";
import type { WorkspaceMessages } from "@/lib/i18n/messages";
import { extractHeadings, type ExtractedHeading } from "@/lib/markdown/extract-headings";
import {
  normalizeRemoteDocumentContext,
  type RemoteDocumentContext
} from "@/lib/markdown/remote-document-context";
import { decodeFileName } from "@/lib/workspace/convert-document";
import { getFolderPathName, normalizeFolderPath } from "@/lib/workspace/folder-paths";
import { detectSourceType } from "@/lib/workspace/source-parser";
import type { WorkspaceColorScheme } from "@/lib/workspace/themes";
import { workspaceTabsStorageKey } from "@/lib/workspace/workspace-session";

export type WorkspaceMode = "preview" | "split" | "editor";

export const workspaceModeCycleOrder: WorkspaceMode[] = ["preview", "split", "editor"];

export type WorkspaceTabRestoreStrategy = "restore" | "merge";
export type WorkspaceSourceKind = "draft" | "file-import" | "remote-url" | "folder-file" | "converted-file";
export type FolderSaveState = "idle" | "dirty" | "saving" | "saved" | "failed" | "conflict";
export type ShareCopyState = "idle" | "copied" | "failed";
export type ShareProIntent = "password" | "expiration" | "noindex" | "custom_slug";
export type ShareSourceAction = "open" | "copy" | "template";

export type ParsedShareSourceInput = {
  action: ShareSourceAction;
  shareId: string;
};

export type WorkspaceTab = {
  displayName?: string;
  createdAt: number;
  folderFilePath?: string;
  folderLastModified?: number;
  hasExplicitImportChoice?: boolean;
  hasExplicitSave?: boolean;
  id: string;
  markdown: string;
  previewScrollTop?: number;
  savedMarkdownHash?: string;
  sourceContext?: RemoteDocumentContext;
  sourceKind?: WorkspaceSourceKind;
  sourceInput: string;
  updatedAt: number;
};

export type StoredWorkspaceTabs = {
  activeTabId: string;
  tabs: WorkspaceTab[];
};

export type PreviewSourcePositionTarget = {
  element: HTMLElement;
  endLine: number;
  startLine: number;
};

export type PaneScrollPair = {
  source: HTMLElement;
  target: HTMLElement;
};

export type PwaLaunchFileHandle = {
  getFile: () => Promise<File>;
};

export type PwaLaunchParams = {
  files?: PwaLaunchFileHandle[];
};

export type PwaLaunchWindow = Window & typeof globalThis & {
  launchQueue?: {
    setConsumer: (consumer: (launchParams: PwaLaunchParams) => void) => void;
  };
};

export const workspaceDraftStorageKey = "markdownviewer.workspace.current";
export const workspaceModeStorageKey = "markdownviewer.workspace.mode";
export const workspaceTabsWidthStorageKey = "markdownviewer.workspace.tabs.width";
export const workspaceSplitStorageKey = "markdownviewer.workspace.split";
export const workspaceTabsCollapsedStorageKey = "markdownviewer.workspace.tabs.collapsed";
export const workspaceTabsStorageVersion = 1;
export const statusAutoDismissDelayMs = 3000;
export const initialWorkspaceTabId = "workspace-tab-initial";

export const splitMinPercent = 28;
export const splitMaxPercent = 72;
export const defaultTabsWidth = 190;
export const minTabsWidth = 150;
export const maxTabsWidth = 360;
export const tabsCollapseDragThreshold = minTabsWidth - 28;
export const clipboardWriteTimeoutMs = 700;

export function clampSplitPercent(value: number) {
  return Math.min(Math.max(value, splitMinPercent), splitMaxPercent);
}

export function clampTabsWidth(value: number) {
  return Math.min(Math.max(Math.round(value), minTabsWidth), maxTabsWidth);
}

export function isWorkspaceMode(value: string | null): value is WorkspaceMode {
  return value === "preview" || value === "split" || value === "editor";
}

export function readCompactViewport() {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(max-width: 720px)").matches;
}

export async function writeClipboardWithTimeout(text: string) {
  if (!navigator.clipboard?.writeText) {
    return false;
  }

  try {
    await Promise.race([
      navigator.clipboard.writeText(text),
      new Promise((_, reject) => window.setTimeout(reject, clipboardWriteTimeoutMs))
    ]);
    return true;
  } catch {
    return false;
  }
}

export function writeClipboardWithTextareaFallback(text: string) {
  const textarea = document.createElement("textarea");

  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.top = "-9999px";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();

  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    document.body.removeChild(textarea);
  }
}

export async function copyShareUrlToClipboard(text: string) {
  if (await writeClipboardWithTimeout(text)) {
    return true;
  }

  return writeClipboardWithTextareaFallback(text);
}

export function deriveDocumentTitle(
  markdown: string,
  sourceInput: string,
  headings: ReturnType<typeof extractHeadings>,
  messages: WorkspaceMessages
) {
  if (/^(file|converted|folder):/.test(sourceInput)) {
    return describeSource(sourceInput) ?? messages.document.untitled;
  }

  if (headings[0]?.text) {
    return headings[0].text;
  }

  if (sourceInput) {
    try {
      const fileName = new URL(sourceInput).pathname.split("/").filter(Boolean).at(-1);

      return fileName ? decodeFileName(fileName) : messages.document.untitled;
    } catch {
      return messages.document.untitled;
    }
  }

  const firstLine = markdown.match(/^[^\n]*\S[^\n]*$/m)?.[0];

  return firstLine?.replace(/^#+\s*/, "").replace(/!?\[([^\]]+)\]\([^)]*\)/g, "$1").trim().slice(0, 140) || messages.document.untitled;
}

export function deriveRecentActivityTitle(markdown: string, sourceInput: string, messages: WorkspaceMessages) {
  const normalizedMarkdown = markdown.replace(/\\n/g, "\n");
  const headingMatch = normalizedMarkdown.match(/^[ \t]{0,3}#{1,6}[ \t]+(.+?)(?:[ \t]+#+[ \t]*)?$/m);

  if (headingMatch?.[1]?.trim()) {
    return headingMatch[1].trim();
  }

  const firstLine = normalizedMarkdown.match(/^[^\r\n]*\S[^\r\n]*$/m)?.[0];

  if (firstLine) {
    return firstLine.replace(/^#+\s*/, "").trim();
  }

  return deriveDocumentTitle(normalizedMarkdown, sourceInput, extractHeadings(normalizedMarkdown), messages);
}

export function createWorkspaceTabId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `workspace-tab-${crypto.randomUUID()}`;
  }

  return `workspace-tab-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createWorkspaceTab(
  markdown = "",
  sourceInput = "",
  id = createWorkspaceTabId(),
  sourceContext?: RemoteDocumentContext
): WorkspaceTab {
  const now = Date.now();

  return {
    createdAt: now,
    id,
    markdown,
    sourceContext,
    sourceInput,
    updatedAt: now
  };
}

export function createExplicitImportTab(
  markdown = "",
  sourceInput = "",
  patch: Partial<WorkspaceTab> = {}
): WorkspaceTab {
  return {
    ...createWorkspaceTab(markdown, sourceInput),
    hasExplicitImportChoice: true,
    ...patch
  };
}

export function createInitialWorkspaceTab(
  markdown: string,
  sourceInput: string,
  sourceContext?: RemoteDocumentContext
) {
  return createWorkspaceTab(markdown, sourceInput, initialWorkspaceTabId, sourceContext);
}

export function readFolderPathFromSourceInput(sourceInput: string) {
  if (!sourceInput.startsWith("folder:")) {
    return undefined;
  }

  return normalizeFolderPath(sourceInput) ?? undefined;
}

export function normalizePreviewMarkdownHref(href: string) {
  const trimmed = href.trim();

  if (!/^[a-z][a-z0-9+.-]*:/i.test(trimmed) || typeof window === "undefined") {
    return trimmed;
  }

  try {
    const url = new URL(trimmed);

    if (url.origin !== window.location.origin) {
      return trimmed;
    }

    return `${url.pathname}${url.hash}`;
  } catch {
    return trimmed;
  }
}

export function normalizeStoredWorkspaceTab(value: unknown, index: number): WorkspaceTab | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const record = value as Record<string, unknown>;
  const markdown = typeof record.markdown === "string" ? record.markdown : null;

  if (markdown === null) {
    return null;
  }

  const id = typeof record.id === "string" && record.id ? record.id : `stored-workspace-tab-${index + 1}`;
  const folderFilePath = typeof record.folderFilePath === "string" ? record.folderFilePath : undefined;
  const folderLastModified =
    typeof record.folderLastModified === "number" && Number.isFinite(record.folderLastModified)
      ? record.folderLastModified
      : undefined;
  const hasExplicitImportChoice =
    typeof record.hasExplicitImportChoice === "boolean" ? record.hasExplicitImportChoice : undefined;
  const hasExplicitSave = typeof record.hasExplicitSave === "boolean" ? record.hasExplicitSave : undefined;
  const savedMarkdownHash = typeof record.savedMarkdownHash === "string" ? record.savedMarkdownHash : undefined;
  const sourceKind =
    record.sourceKind === "draft" ||
    record.sourceKind === "file-import" ||
    record.sourceKind === "remote-url" ||
    record.sourceKind === "folder-file" ||
    record.sourceKind === "converted-file"
      ? record.sourceKind
      : undefined;
  const sourceContext = normalizeRemoteDocumentContext(record.sourceContext);
  const sourceInput = typeof record.sourceInput === "string" ? record.sourceInput : "";
  const createdAt = typeof record.createdAt === "number" && Number.isFinite(record.createdAt)
    ? record.createdAt
    : Date.now();
  const previewScrollTop =
    typeof record.previewScrollTop === "number" && Number.isFinite(record.previewScrollTop)
      ? Math.max(0, Math.round(record.previewScrollTop))
      : undefined;
  const updatedAt = typeof record.updatedAt === "number" && Number.isFinite(record.updatedAt)
    ? record.updatedAt
    : createdAt;

  return {
    createdAt,
    folderFilePath,
    folderLastModified,
    hasExplicitImportChoice,
    hasExplicitSave,
    id,
    markdown,
    previewScrollTop,
    displayName: typeof record.displayName === "string" ? record.displayName.slice(0, 140) : undefined,
    savedMarkdownHash,
    sourceContext,
    sourceKind,
    sourceInput,
    updatedAt
  };
}

export function parseStoredWorkspaceTabs(value: string | null): StoredWorkspaceTabs | null {
  if (!value) {
    return null;
  }

  try {
    const parsed = JSON.parse(value) as Record<string, unknown>;
    const rawTabs = Array.isArray(parsed.tabs) ? parsed.tabs : [];
    const seenIds = new Set<string>();
    const tabs = rawTabs
      .map((tab, index) => normalizeStoredWorkspaceTab(tab, index))
      .filter((tab): tab is WorkspaceTab => Boolean(tab))
      .map((tab, index) => {
        if (!seenIds.has(tab.id)) {
          seenIds.add(tab.id);
          return tab;
        }

        const dedupedId = `${tab.id}-${index + 1}`;
        seenIds.add(dedupedId);
        return {
          ...tab,
          id: dedupedId
        };
      });

    if (tabs.length === 0) {
      return null;
    }

    const activeTabId =
      typeof parsed.activeTabId === "string" && tabs.some((tab) => tab.id === parsed.activeTabId)
        ? parsed.activeTabId
        : tabs[0].id;

    return {
      activeTabId,
      tabs
    };
  } catch {
    return null;
  }
}

export function readStoredWorkspaceTabs() {
  try {
    return parseStoredWorkspaceTabs(window.localStorage.getItem(workspaceTabsStorageKey));
  } catch {
    return null;
  }
}

export function getActiveWorkspaceTabsSnapshot(
  tabs: WorkspaceTab[],
  activeTabId: string,
  markdown: string,
  sourceInput: string,
  previewScrollTop = 0
) {
  return tabs.map((tab) => {
    if (tab.id !== activeTabId) {
      return tab;
    }

    return {
      ...tab,
      markdown,
      previewScrollTop,
      sourceInput,
      updatedAt: Date.now()
    };
  });
}

export function writeStoredWorkspaceTabs(tabs: WorkspaceTab[], activeTabId: string) {
  const normalizedTabs = tabs;
  const normalizedActiveTabId = normalizedTabs.some((tab) => tab.id === activeTabId)
    ? activeTabId
    : normalizedTabs[0]?.id;

  if (!normalizedActiveTabId) {
    return;
  }

  window.localStorage.setItem(
    workspaceTabsStorageKey,
    JSON.stringify({
      version: workspaceTabsStorageVersion,
      activeTabId: normalizedActiveTabId,
      tabs: normalizedTabs
    })
  );
}

export function getWorkspaceTabTitle(tab: Pick<WorkspaceTab, "markdown" | "sourceInput" | "displayName">, messages: WorkspaceMessages) {
  return tab.displayName || deriveDocumentTitle(tab.markdown, tab.sourceInput, extractHeadings(tab.markdown), messages);
}

export function getWorkspaceTabSourceLabel(tab: Pick<WorkspaceTab, "sourceInput">, messages: WorkspaceMessages) {
  return describeSource(tab.sourceInput) ?? messages.document.localDraft;
}

export function describeSource(sourceInput: string) {
  if (!sourceInput) {
    return undefined;
  }

  if (sourceInput.startsWith("folder:")) {
    const folderName = getFolderPathName(sourceInput.replace(/^folder:/, ""));

    return folderName ? decodeFileName(folderName) : "Local folder";
  }

  if (sourceInput.startsWith("file:")) {
    return decodeFileName(sourceInput.replace(/^file:/, ""));
  }

  if (sourceInput.startsWith("converted:")) {
    return decodeFileName(sourceInput.replace(/^converted:/, ""));
  }

  try {
    const url = new URL(sourceInput);

    if (url.hostname.includes("github.com")) {
      return "GitHub";
    }

    if (url.hostname.includes("gist.github.com")) {
      return "Gist";
    }

    return url.hostname.replace(/^www\./, "");
  } catch {
    return undefined;
  }
}

export function parseShareSourceInput(sourceInput: string): ParsedShareSourceInput | null {
  const match = sourceInput.match(/^share:(.+):(open|copy|template)$/);

  if (!match) {
    return null;
  }

  return {
    shareId: match[1],
    action: match[2] as ShareSourceAction
  };
}

export function getShareWorkspaceHref(shareId: string, action: ShareSourceAction, locale: Locale) {
  return `${localizePath("/workspace", locale)}?share=${encodeURIComponent(shareId)}&shareAction=${action}`;
}

export function getAnalyticsSourceKind(sourceInput: string, sourceKind?: WorkspaceSourceKind) {
  if (sourceKind) {
    return sourceKind;
  }

  if (!sourceInput) {
    return "draft";
  }

  if (sourceInput.startsWith("share:")) {
    return "share";
  }

  return detectSourceType(sourceInput);
}

export function deriveImportMode(sourceInput: string): SourcePanelMode {
  if (sourceInput.startsWith("file:") || sourceInput.startsWith("folder:")) {
    return "file";
  }

  if (sourceInput) {
    return "url";
  }

  return "paste";
}

export function shouldImportPastedTextAsUrl(input: string) {
  return detectSourceType(input) !== "markdown";
}

export function buildMarkdownLineStarts(markdown: string) {
  const starts = [0];

  for (let index = markdown.indexOf("\n"); index >= 0; index = markdown.indexOf("\n", index + 1)) {
    starts.push(index + 1);
  }

  return starts;
}

export function getMarkdownLineForOffset(lineStarts: number[], offset: number) {
  if (offset <= 0 || lineStarts.length === 0) {
    return 1;
  }

  let lower = 0;
  let upper = lineStarts.length - 1;
  let matchedLineIndex = 0;

  while (lower <= upper) {
    const middle = Math.floor((lower + upper) / 2);

    if (lineStarts[middle] <= offset) {
      matchedLineIndex = middle;
      lower = middle + 1;
    } else {
      upper = middle - 1;
    }
  }

  return matchedLineIndex + 1;
}

export function parseSourceLineRange(sourcePosition: string | null) {
  if (!sourcePosition) {
    return null;
  }

  const match = /^(\d+):\d+-(\d+):\d+$/.exec(sourcePosition);

  if (!match) {
    return null;
  }

  return {
    startLine: Number.parseInt(match[1], 10),
    endLine: Number.parseInt(match[2], 10)
  };
}

export function findPreviewTargetById(preview: HTMLDivElement | null, id: string) {
  if (!preview) {
    return null;
  }

  const target = preview.ownerDocument.getElementById(id);
  if (target && preview.contains(target)) {
    return target;
  }
  return Array.from(preview.querySelectorAll<HTMLElement>("[id]")).find((element) => element.id === id) ?? null;
}

export function getPreviewSourceScope(preview: HTMLElement, line: number): HTMLElement {
  const groups = preview.firstElementChild?.children;
  if (!groups?.length || !groups[0].hasAttribute("data-source-start")) {
    return preview;
  }

  let low = 0;
  let high = groups.length - 1;
  while (low < high) {
    const mid = (low + high + 1) >>> 1;
    if (Number(groups[mid].getAttribute("data-source-start")) <= line) {
      low = mid;
    } else {
      high = mid - 1;
    }
  }
  return groups[low] as HTMLElement;
}

export function buildPreviewSourcePositionTargets(preview: HTMLElement | null) {
  if (!preview) {
    return [];
  }

  const targets: PreviewSourcePositionTarget[] = [];
  for (const element of preview.querySelectorAll<HTMLElement>("[data-sourcepos]")) {
    const target = previewSourceTarget(element);
    if (target) targets.push(target);
  }
  return targets;
}

export function previewSourceTarget(element: HTMLElement): PreviewSourcePositionTarget | null {
  const range = parseSourceLineRange(element.dataset.sourcepos ?? null);
  if (!range) return null;
  const offset = Number(element.closest<HTMLElement>("[data-source-start]")?.dataset.sourceStart ?? 1) - 1;
  return { element, startLine: range.startLine + offset, endLine: range.endLine + offset };
}

export function findPreviewSourcePositionTarget(targets: PreviewSourcePositionTarget[], sourceLine: number) {
  let anchor: PreviewSourcePositionTarget | null = null;
  let anchorLineSpan = Number.POSITIVE_INFINITY;
  let nearestBefore: PreviewSourcePositionTarget | null = null;
  let firstAfter: PreviewSourcePositionTarget | null = null;

  for (const target of targets) {
    if (sourceLine >= target.startLine && sourceLine <= target.endLine) {
      const lineSpan = target.endLine - target.startLine;

      if (lineSpan <= anchorLineSpan) {
        anchor = target;
        anchorLineSpan = lineSpan;
      }

      continue;
    }

    if (target.startLine <= sourceLine) {
      nearestBefore = target;
      continue;
    }

    if (!firstAfter) {
      firstAfter = target;
    }

    break;
  }

  return anchor ?? nearestBefore ?? firstAfter;
}

export function readRenderedPreviewHeadings(preview: HTMLElement | null): ExtractedHeading[] {
  if (!preview) {
    return [];
  }

  return Array.from(preview.querySelectorAll<HTMLHeadingElement>("h1[id], h2[id], h3[id], h4[id], h5[id], h6[id]"))
    .map((heading) => {
      const depth = Number.parseInt(heading.tagName.slice(1), 10);
      const text = heading.textContent?.trim() ?? "";

      if (!heading.id || !text || !Number.isFinite(depth)) {
        return null;
      }

      return {
        depth,
        id: heading.id,
        text
      };
    })
    .filter((heading): heading is ExtractedHeading => Boolean(heading));
}

export function areHeadingsEqual(first: ExtractedHeading[], second: ExtractedHeading[]) {
  if (first.length !== second.length) {
    return false;
  }

  return first.every((heading, index) => {
    const other = second[index];

    return other && heading.depth === other.depth && heading.id === other.id && heading.text === other.text;
  });
}

export function getSystemWorkspaceColorScheme(): WorkspaceColorScheme {
  if (typeof window.matchMedia !== "function") {
    return "light";
  }

  const darkPreference = window.matchMedia("(prefers-color-scheme: dark)");

  return darkPreference.media === "(prefers-color-scheme: dark)" && darkPreference.matches ? "dark" : "light";
}
