"use client";

import { WorkspaceShellView, type WorkspaceShellViewProps } from "@/components/workspace/workspace-shell-view";
import { zhCnMessages } from "@/lib/i18n/messages-zh-cn";

export type WorkspaceShellZhCnProps = Omit<WorkspaceShellViewProps, "messages" | "locale">;

export function WorkspaceShellZhCn(props: WorkspaceShellZhCnProps) {
  return <WorkspaceShellView {...props} locale="zh-CN" messages={zhCnMessages.workspace} />;
}
