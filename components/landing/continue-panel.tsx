"use client";

import { useEffect, useState } from "react";
import { Eye, EyeOff, History } from "lucide-react";
import { RecentActivityPanel } from "@/components/workspace/recent-activity-panel";
import { defaultLocale, localizePath, type Locale } from "@/lib/i18n/locales";
import type { WorkspaceMessages } from "@/lib/i18n/messages";
import { hasStoredWorkspaceSession, workspaceTabsStorageKey } from "@/lib/workspace/workspace-session";

type ContinuePanelProps = {
  locale?: Locale;
  messages: WorkspaceMessages["recent"];
  activityOnly?: boolean;
};

function getActiveTitle() {
  try {
    const session = JSON.parse(window.localStorage.getItem(workspaceTabsStorageKey) ?? "null");
    const tab = session?.tabs?.find((item: { id: string }) => item?.id === session.activeTabId);
    const filename = tab?.sourceInput?.match(/^(?:file|folder):(.+)/)?.[1]?.split("/").pop();
    const heading = tab?.markdown?.match(/^#{1,6}[ \t]+(.+)$/m)?.[1];
    return (tab?.displayName || filename || heading || tab?.markdown?.trim().split(/\r?\n/, 1)[0] || "").slice(0, 120);
  } catch {
    return "";
  }
}

export function ResumeWorkspace({ locale }: { locale: Locale }) {
  const [hasSession, setHasSession] = useState(false);
  const [title, setTitle] = useState<string | null>(null);
  const zh = locale === "zh-CN";

  useEffect(() => {
    function refresh() {
      setTitle(null);
      try {
        setHasSession(hasStoredWorkspaceSession());
      } catch {
        setHasSession(false);
      }
    }
    refresh();
    function syncFromOtherTab(event: StorageEvent) {
      if (event.key === workspaceTabsStorageKey || event.key === null) refresh();
    }
    window.addEventListener("storage", syncFromOtherTab);
    window.addEventListener("pageshow", refresh);
    return () => {
      window.removeEventListener("storage", syncFromOtherTab);
      window.removeEventListener("pageshow", refresh);
    };
  }, []);

  if (!hasSession) return null;
  const Icon = title == null ? Eye : EyeOff;
  const actionLabel = title == null ? (zh ? "显示上次文档名" : "Show last document title") : (zh ? "隐藏文档名" : "Hide document title");
  return (
    <div className="workbench-resume" data-testid="landing-workspace-session">
      <a href={localizePath("/workspace", locale)}>
        <History aria-hidden="true" size={16} />
        {zh ? "恢复上次工作区" : "Continue your last workspace"}
      </a>
      {title != null && <span>{title || (zh ? "未命名文档" : "Untitled document")}</span>}
      <button
        aria-label={actionLabel}
        title={actionLabel}
        onClick={() => setTitle(title == null ? getActiveTitle() : null)}
        type="button"
      >
        <Icon aria-hidden="true" size={16} />
      </button>
    </div>
  );
}

export function ContinuePanel({ locale = defaultLocale, messages, activityOnly = false }: ContinuePanelProps) {
  return (
    <>
      {!activityOnly && <ResumeWorkspace locale={locale} />}
      <RecentActivityPanel
        className="landing-continue-panel"
        messages={messages}
        testId="landing-continue-panel"
      />
    </>
  );
}
