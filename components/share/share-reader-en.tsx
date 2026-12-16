"use client";

import { ShareReaderView, type ShareReaderViewProps } from "@/components/share/share-reader-view";
import { enMessages } from "@/lib/i18n/messages-en";

export type ShareReaderEnProps = Omit<ShareReaderViewProps, "workspaceMessages" | "shareMessages" | "locale">;

export function ShareReaderEn(props: ShareReaderEnProps) {
  return (
    <ShareReaderView
      {...props}
      locale="en"
      shareMessages={enMessages.share}
      workspaceMessages={enMessages.workspace}
    />
  );
}
