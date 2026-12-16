"use client";

import { ShareReaderView } from "@/components/share/share-reader-view";
import type { Locale } from "@/lib/i18n/locales";
import { getMessages, type Messages, type WorkspaceMessages } from "@/lib/i18n/messages";

export type ShareReaderProps = {
  documentTitle: string;
  editCopyHref: string;
  locale: Locale;
  markdown: string;
  openWorkspaceHref: string;
  shareId: string;
  shareMessages?: Messages["share"];
  useTemplateHref: string;
  workspaceMessages?: WorkspaceMessages;
};

export function ShareReader({
  shareMessages,
  workspaceMessages,
  ...props
}: ShareReaderProps) {
  const t = getMessages(props.locale);

  return (
    <ShareReaderView
      {...props}
      shareMessages={shareMessages ?? t.share}
      workspaceMessages={workspaceMessages ?? t.workspace}
    />
  );
}
