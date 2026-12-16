"use client";

import { WorkspaceShellView, type WorkspaceShellViewProps } from "@/components/workspace/workspace-shell-view";
import { defaultLocale } from "@/lib/i18n/locales";
import { getMessages, type WorkspaceMessages } from "@/lib/i18n/messages";

export type WorkspaceShellProps = Omit<WorkspaceShellViewProps, "messages"> & {
  messages?: WorkspaceMessages;
};

export function WorkspaceShell({ locale = defaultLocale, messages, ...props }: WorkspaceShellProps) {
  return (
    <WorkspaceShellView
      {...props}
      locale={locale}
      messages={messages ?? getMessages(locale).workspace}
    />
  );
}
