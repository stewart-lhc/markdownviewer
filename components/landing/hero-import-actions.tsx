"use client";

import {
  HeroImportActionsView,
  type HeroImportActionsViewProps
} from "@/components/landing/hero-import-actions-view";
import type { Locale } from "@/lib/i18n/locales";
import { getMessages } from "@/lib/i18n/messages";

export type HeroImportActionsProps = {
  entryPoint?: string;
  heroMessages?: HeroImportActionsViewProps["heroMessages"];
  importUrlPlaceholder?: string;
  locale: Locale;
  page?: string;
  statusMessages?: HeroImportActionsViewProps["statusMessages"];
  surface?: string;
  toolbarMessages?: HeroImportActionsViewProps["toolbarMessages"];
};

export function HeroImportActions({
  entryPoint,
  heroMessages,
  importUrlPlaceholder,
  locale,
  page,
  statusMessages,
  surface,
  toolbarMessages
}: HeroImportActionsProps) {
  const t = getMessages(locale);

  return (
    <HeroImportActionsView
      entryPoint={entryPoint}
      heroMessages={heroMessages ?? t.landing.hero}
      importUrlPlaceholder={importUrlPlaceholder ?? t.workspace.tabs.importUrlPlaceholder}
      locale={locale}
      page={page}
      statusMessages={statusMessages ?? t.workspace.status}
      surface={surface}
      toolbarMessages={toolbarMessages ?? t.workspace.toolbar}
    />
  );
}
