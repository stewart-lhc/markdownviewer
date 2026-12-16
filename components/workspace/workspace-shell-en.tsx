"use client";

import { WorkspaceShellView, type WorkspaceShellViewProps } from "@/components/workspace/workspace-shell-view";
import { enMessages } from "@/lib/i18n/messages-en";

export type WorkspaceShellEnProps = Omit<WorkspaceShellViewProps, "messages" | "locale">;

export function WorkspaceShellEn(props: WorkspaceShellEnProps) {
  return <WorkspaceShellView {...props} locale="en" messages={enMessages.workspace} />;
}
