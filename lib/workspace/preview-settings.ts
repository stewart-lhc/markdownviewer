import type { WorkspacePreviewFont } from "@/components/workspace/workspace-preview-typography-controls";

export const workspacePreviewFontStorageKey = "markdownviewer.workspace.preview.font";
export const workspacePreviewFontSizeStorageKey = "markdownviewer.workspace.preview.fontSize";
export const workspacePreviewLineHeightStorageKey = "markdownviewer.workspace.preview.lineHeight.v1";
export const workspacePreviewMarginStorageKey = "markdownviewer.workspace.preview.margin.v3";

export const defaultPreviewFont: WorkspacePreviewFont = "reader";
export const defaultPreviewFontSize = 18;
export const minPreviewFontSize = 13;
export const maxPreviewFontSize = 21;
export const defaultPreviewLineHeight = 175;
export const minPreviewLineHeight = 135;
export const maxPreviewLineHeight = 225;

export const previewMarginLevels = [
  "4%",
  "7%",
  "10%",
  "13%",
  "16%",
  "19%",
  "22%",
  "25%"
] as const;

export const defaultPreviewMargin = previewMarginLevels.length - 1;
export const minPreviewMargin = 0;
export const maxPreviewMargin = previewMarginLevels.length - 1;

export function clampPreviewFontSize(value: number) {
  return Math.min(Math.max(Math.round(value), minPreviewFontSize), maxPreviewFontSize);
}

export function clampPreviewMargin(value: number) {
  return Math.min(Math.max(Math.round(value), minPreviewMargin), maxPreviewMargin);
}

export function clampPreviewLineHeight(value: number) {
  return Math.min(Math.max(Math.round(value), minPreviewLineHeight), maxPreviewLineHeight);
}

export function getPreviewMarginCss(level: number) {
  return previewMarginLevels[clampPreviewMargin(level)] ?? previewMarginLevels[defaultPreviewMargin];
}

// The old viewer persisted all four defaults even when the reader never
// touched the controls. Only upgrade that exact combination, once.
export const readerDefaultsKey = "markdownviewer.workspace.preview.defaults.v2";

export function readPreviewSettings(read: (key: string) => string | null) {
  const font = read(workspacePreviewFontStorageKey);
  const size = Number.parseFloat(read(workspacePreviewFontSizeStorageKey) ?? "");
  const height = Number.parseFloat(read(workspacePreviewLineHeightStorageKey) ?? "");
  const margin = Number.parseFloat(read(workspacePreviewMarginStorageKey) ?? "");
  const legacy = !read(readerDefaultsKey) && font === "system" && size === 15 && height === 188 && margin === 7;

  return {
    font: legacy ? defaultPreviewFont : font,
    size: legacy || !Number.isFinite(size) ? defaultPreviewFontSize : clampPreviewFontSize(size),
    height: legacy || !Number.isFinite(height) ? defaultPreviewLineHeight : clampPreviewLineHeight(height),
    margin: Number.isFinite(margin) ? clampPreviewMargin(margin) : defaultPreviewMargin
  };
}
