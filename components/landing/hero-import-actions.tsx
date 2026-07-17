"use client";

import NextLink from "next/link";
import { Clipboard, FileUp, Link as LinkIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  getContentSizeBucket,
  getFileSizeBucket,
  getFileType,
  trackProductEvent,
  type AnalyticsEntryPoint,
  type AnalyticsSourceKind
} from "@/lib/analytics/product-events";
import { localizePath, type Locale } from "@/lib/i18n/locales";
import { getMessages } from "@/lib/i18n/messages";
import { pendingWorkspaceImportKey } from "@/lib/workspace/pending-import";

type HeroImportActionsProps = {
  entryPoint?: AnalyticsEntryPoint;
  locale: Locale;
  page?: string;
  surface?: string;
  trackLandingView?: boolean;
};

export function HeroImportActions({
  entryPoint = "home",
  locale,
  page = "home",
  surface = "home",
  trackLandingView = true
}: HeroImportActionsProps) {
  const messages = getMessages(locale).landing.hero;
  const workspaceMessages = getMessages(locale).workspace;
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const trackedLandingViewKeyRef = useRef<string | null>(null);
  const [status, setStatus] = useState<string>();
  const workspacePath = localizePath("/workspace", locale);

  useEffect(() => {
    if (!trackLandingView) {
      return;
    }

    const landingViewKey = JSON.stringify([entryPoint, locale, page, surface]);

    if (trackedLandingViewKeyRef.current === landingViewKey) {
      return;
    }

    trackedLandingViewKeyRef.current = landingViewKey;
    trackProductEvent("landing_view", {
      entry_point: entryPoint,
      locale,
      page,
      surface
    });
  }, [entryPoint, locale, page, surface, trackLandingView]);

  function trackSourceSelected(sourceKind: AnalyticsSourceKind) {
    trackProductEvent("source_selected", {
      entry_point: entryPoint,
      locale,
      source_kind: sourceKind,
      surface
    });
  }

  async function openFile(file: File) {
    try {
      const markdown = await file.text();

      window.localStorage.setItem(
        pendingWorkspaceImportKey,
        JSON.stringify({
          entryPoint,
          markdown,
          sourceInput: `file:${file.name}`,
          sourceKind: "file-import",
          statusMessage: messages.loadedFile(file.name)
        })
      );
      trackProductEvent("import_success", {
        content_size_bucket: getContentSizeBucket(markdown.length),
        entry_point: entryPoint,
        file_size_bucket: getFileSizeBucket(file.size),
        file_type: getFileType(file.name),
        locale,
        source_kind: "file-import",
        surface
      });
      window.location.assign(`${workspacePath}?import=file&entry=${entryPoint}`);
    } catch {
      setStatus(messages.readFileError);
    }
  }

  async function pasteIntoWorkspace() {
    trackSourceSelected("paste");

    try {
      const markdown = await navigator.clipboard.readText();

      if (markdown.trim().length > 0) {
        window.localStorage.setItem(
          pendingWorkspaceImportKey,
          JSON.stringify({
            entryPoint,
            markdown,
            sourceInput: "",
            sourceKind: "paste",
            statusMessage: workspaceMessages.status.pasted
          })
        );
        trackProductEvent("import_success", {
          content_size_bucket: getContentSizeBucket(markdown.length),
          entry_point: entryPoint,
          locale,
          source_kind: "paste",
          surface
        });
        window.location.assign(`${workspacePath}?import=file&entry=${entryPoint}`);
        return;
      }

      setStatus(workspaceMessages.status.emptyClipboard);
    } catch {
      setStatus(workspaceMessages.status.pastePermission);
    }

    window.location.assign(workspacePath);
  }

  return (
    <>
      <div
        className={
          surface === "seo-landing"
            ? "hero-actions hero-actions--seo"
            : "hero-actions"
        }
      >
        <button className="button-secondary hero-action-button" onClick={() => void pasteIntoWorkspace()} type="button">
          <Clipboard aria-hidden="true" size={17} strokeWidth={2} />
          <span>{workspaceMessages.toolbar.paste}</span>
        </button>
        <button
          className="button-secondary hero-action-button"
          onClick={() => {
            trackSourceSelected("file-import");
            fileInputRef.current?.click();
          }}
          type="button"
        >
          <FileUp aria-hidden="true" size={17} strokeWidth={2} />
          <span>{workspaceMessages.toolbar.file}</span>
        </button>
        <NextLink
          className="button-secondary hero-action-button hero-sample-link"
          href={`${workspacePath}?sample=starter&entry=${entryPoint}`}
          rel="nofollow"
          onClick={() => {
            trackSourceSelected("sample");
            trackProductEvent("import_success", {
              entry_point: entryPoint,
              locale,
              source_kind: "sample",
              surface
            });
          }}
        >
          {messages.openSample}
        </NextLink>
        <form
          action={workspacePath}
          className="hero-url-form"
          onSubmit={() => trackSourceSelected("remote-url")}
        >
          <input name="entry" type="hidden" value={entryPoint} />
          <div className="hero-url-field">
            <LinkIcon aria-hidden="true" size={17} strokeWidth={2} />
            <input
              aria-label={messages.sourceUrlLabel}
              className="input hero-url-input"
              name="source"
              placeholder={workspaceMessages.tabs.importUrlPlaceholder}
              type="url"
            />
          </div>
          <button className="button-primary hero-action-button hero-action-submit" type="submit">
            <span>{workspaceMessages.toolbar.open}</span>
          </button>
        </form>
      </div>
      <input
        accept=".md,.markdown,.mdx,.txt,text/markdown,text/plain"
        aria-label={messages.uploadLabel}
        className="sr-only"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];

          if (file) {
            void openFile(file);
          }

          event.currentTarget.value = "";
        }}
        ref={fileInputRef}
        type="file"
      />
      {status ? (
        <p aria-live="polite" className="sr-only" role="status">
          {status}
        </p>
      ) : null}
    </>
  );
}
