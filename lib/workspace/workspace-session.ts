export const workspaceTabsStorageKey = "markdownviewer.workspace.tabs.v1";

function getDefaultStorage() {
  return typeof window === "undefined" ? undefined : window.localStorage;
}

export function hasStoredWorkspaceSession(storage: Storage | undefined = getDefaultStorage()) {
  if (!storage) {
    return false;
  }

  try {
    const value = storage.getItem(workspaceTabsStorageKey);

    if (!value) {
      return false;
    }

    const payload = JSON.parse(value) as { tabs?: unknown; version?: unknown };

    if (payload.version !== 1 || !Array.isArray(payload.tabs)) {
      return false;
    }

    return payload.tabs.some((tab) => {
      if (!tab || typeof tab !== "object") {
        return false;
      }

      const record = tab as Record<string, unknown>;
      const markdown = typeof record.markdown === "string" ? record.markdown : "";
      const sourceInput = typeof record.sourceInput === "string" ? record.sourceInput : "";

      return Boolean(markdown.trim() || sourceInput.trim());
    });
  } catch {
    return false;
  }
}
