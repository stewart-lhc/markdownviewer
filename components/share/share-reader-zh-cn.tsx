"use client";

import { ShareReaderView, type ShareReaderViewProps } from "@/components/share/share-reader-view";
import { zhCnMessages } from "@/lib/i18n/messages-zh-cn";

export type ShareReaderZhCnProps = Omit<ShareReaderViewProps, "workspaceMessages" | "shareMessages" | "locale">;

export function ShareReaderZhCn(props: ShareReaderZhCnProps) {
  return (
    <ShareReaderView
      {...props}
      locale="zh-CN"
      shareMessages={zhCnMessages.share}
      workspaceMessages={zhCnMessages.workspace}
    />
  );
}
