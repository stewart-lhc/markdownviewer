import {
  normalizeAnalyticsEntryPoint,
  type AnalyticsEntryPoint
} from "@/lib/analytics/product-events";

export const pendingWorkspaceImportKey = "markdownviewer.workspace.pendingImport";

export type PendingWorkspaceSourceKind = "file-import" | "paste";

export type PendingWorkspaceImport = {
  entryPoint?: AnalyticsEntryPoint;
  markdown: string;
  sourceInput: string;
  sourceKind: PendingWorkspaceSourceKind;
  statusMessage?: string;
};

export function parsePendingWorkspaceImport(value: string | null): PendingWorkspaceImport | null {
  if (!value) {
    return null;
  }

  try {
    const payload = JSON.parse(value) as Partial<PendingWorkspaceImport>;

    if (typeof payload.markdown !== "string" || typeof payload.sourceInput !== "string") {
      return null;
    }

    return {
      entryPoint: normalizeAnalyticsEntryPoint(
        typeof payload.entryPoint === "string" ? payload.entryPoint : undefined
      ),
      markdown: payload.markdown,
      sourceInput: payload.sourceInput,
      sourceKind:
        payload.sourceKind === "file-import" || payload.sourceKind === "paste"
          ? payload.sourceKind
          : payload.sourceInput.startsWith("file:")
            ? "file-import"
            : "paste",
      statusMessage: typeof payload.statusMessage === "string" ? payload.statusMessage : undefined
    };
  } catch {
    return null;
  }
}
