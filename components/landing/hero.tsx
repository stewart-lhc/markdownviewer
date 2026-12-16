import { HeroImportActionsView } from "@/components/landing/hero-import-actions-view";
import type { Locale } from "@/lib/i18n/locales";
import { getMessages, type LandingMessages, type WorkspaceMessages } from "@/lib/i18n/messages";

type HeroProps = {
  locale: Locale;
  messages: LandingMessages;
  workspaceMessages?: Pick<WorkspaceMessages, "toolbar" | "tabs" | "status">;
};

export function Hero({ locale, messages, workspaceMessages }: HeroProps) {
  const resolvedWorkspace = workspaceMessages ?? getMessages(locale).workspace;

  return (
    <div className="hero-copy">
      <span className="eyebrow">{messages.hero.eyebrow}</span>
      <h1>{messages.hero.title}</h1>
      <p>{messages.hero.body}</p>
      <HeroImportActionsView
        heroMessages={{
          loadedFile: messages.hero.loadedFile("{fileName}"),
          openSample: messages.hero.openSample,
          readFileError: messages.hero.readFileError,
          sourceUrlLabel: messages.hero.sourceUrlLabel,
          uploadLabel: messages.hero.uploadLabel
        }}
        importUrlPlaceholder={resolvedWorkspace.tabs.importUrlPlaceholder}
        locale={locale}
        statusMessages={{
          emptyClipboard: resolvedWorkspace.status.emptyClipboard,
          pastePermission: resolvedWorkspace.status.pastePermission,
          pasted: resolvedWorkspace.status.pasted
        }}
        toolbarMessages={{
          file: resolvedWorkspace.toolbar.file,
          open: resolvedWorkspace.toolbar.open,
          paste: resolvedWorkspace.toolbar.paste
        }}
      />
    </div>
  );
}
