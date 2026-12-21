"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { localizePath, type Locale } from "@/lib/i18n/locales";

// Only share whether the workbench has an active draft. The textarea remains
// local to the workbench, and both actions submit the same form.
const DraftActive = createContext(false);
export const SetDraftActive = createContext<(active: boolean) => void>(() => {});
export const homeDraftFormId = "home-workspace-handoff";

export function continueDraftLabel(locale: Locale) {
  return locale === "zh-CN" ? "在工作区继续编辑" : "Edit in Workspace";
}

export function HomeDraftProvider({ children }: { children: ReactNode }) {
  const [active, setActive] = useState(false);
  return (
    <SetDraftActive.Provider value={setActive}>
      <DraftActive.Provider value={active}>{children}</DraftActive.Provider>
    </SetDraftActive.Provider>
  );
}

export function HomeWorkspaceAction({ locale, label }: { locale: Locale; label: string }) {
  const active = useContext(DraftActive);
  const className = "ghost-link ghost-link--primary";

  return active ? (
    <button className={className} form={homeDraftFormId} type="submit">
      {continueDraftLabel(locale)}
    </button>
  ) : (
    <a className={className} href={localizePath("/workspace", locale)}>{label}</a>
  );
}
