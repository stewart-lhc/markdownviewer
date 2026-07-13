"use client";

import { useEffect, useState } from "react";
import { RecentActivityPanel } from "@/components/workspace/recent-activity-panel";
import { defaultLocale, localizePath, type Locale } from "@/lib/i18n/locales";
import type { WorkspaceMessages } from "@/lib/i18n/messages";
import { hasStoredWorkspaceSession } from "@/lib/workspace/workspace-session";

type ContinuePanelProps = {
  locale?: Locale;
  messages: WorkspaceMessages["recent"];
};

export function ContinuePanel({ locale = defaultLocale, messages }: ContinuePanelProps) {
  const [hasSession, setHasSession] = useState(false);

  useEffect(() => {
    setHasSession(hasStoredWorkspaceSession());
  }, []);

  return (
    <>
      {hasSession ? (
        <section
          aria-label={messages.title}
          className="recent-activity-panel landing-continue-panel"
          data-testid="landing-workspace-session"
        >
          <div className="recent-activity-panel__header">
            <h2>{messages.title}</h2>
          </div>
          <a className="recent-activity-panel__link" href={localizePath("/workspace", locale)}>
            <span className="recent-activity-panel__title">
              {locale === "zh-CN" ? "继续上次工作区" : "Continue your last workspace"}
            </span>
            <span className="recent-activity-panel__meta">
              {locale === "zh-CN" ? "恢复已保存的 tabs、文档与阅读位置" : "Restore saved tabs, documents, and reading positions"}
            </span>
          </a>
        </section>
      ) : null}
      <RecentActivityPanel
        className="landing-continue-panel"
        messages={messages}
        testId="landing-continue-panel"
      />
    </>
  );
}
