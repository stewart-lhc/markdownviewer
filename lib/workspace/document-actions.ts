import { normalizeStoredWorkspaceTab, type WorkspaceTab } from "./workspace-tabs";

const recoveryKey = "markdownviewer.workspace.recentlyClosed";
const recoveryLimit = 10;

export function readClosedTabs(): WorkspaceTab[] {
  try {
    const tabs: unknown = JSON.parse(localStorage.getItem(recoveryKey) ?? "[]");
    if (!Array.isArray(tabs)) return [];
    return tabs.slice(0, recoveryLimit).map(normalizeStoredWorkspaceTab).filter((tab): tab is WorkspaceTab => !!tab);
  } catch {
    return [];
  }
}

// Store a snapshot, never a writable connection to a folder that may since have changed.
export function archiveTab(tab: WorkspaceTab, previous: WorkspaceTab[]) {
  const snapshot: WorkspaceTab = tab.sourceKind === "folder-file"
    ? { id: tab.id, displayName: tab.displayName || tab.folderFilePath?.split("/").pop(),
        sourceKind: "draft", sourceInput: "", markdown: tab.markdown, createdAt: tab.createdAt, updatedAt: Date.now() }
    : tab;
  return [snapshot, ...previous.filter(item => item.id !== tab.id)].slice(0, recoveryLimit);
}

export function storeClosedTabs(tabs: WorkspaceTab[]) {
  try {
    if (tabs.length) localStorage.setItem(recoveryKey, JSON.stringify(tabs));
    else localStorage.removeItem(recoveryKey);
    return true;
  } catch {
    return false;
  }
}

export function markdownFilename(title: string) {
  const name = title.replace(/[<>:"/\\|?*\u0000-\u001f]/g, "-").trim().replace(/\.(md|markdown|mdown|mkd|mdx|txt)$/i, "").slice(0, 120);
  return (name || "Untitled") + ".md";
}

export function downloadDocument(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  try {
    anchor.click();
  } finally {
    anchor.remove();
    // Chromium can consume the URL asynchronously after the click returns.
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
}
