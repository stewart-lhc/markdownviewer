"use client";

import NextLink from "next/link";
import { Clipboard, FileUp, Link as LinkIcon, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  getContentSizeBucket,
  getFileSizeBucket,
  getFileType,
  trackProductEvent
} from "@/lib/analytics/product-events";
import { localizePath, type Locale } from "@/lib/i18n/locales";
import type { LandingMessages, WorkspaceMessages } from "@/lib/i18n/messages";
import { pendingWorkspaceImportKey } from "@/lib/workspace/pending-import";

export type HeroImportActionsHeroMessages = Pick<
  LandingMessages["hero"],
  "openSample" | "readFileError" | "sourceUrlLabel" | "uploadLabel"
> & {
  loadedFile: ((fileName: string) => string) | string;
};

export type HeroImportActionsViewProps = {
  entryPoint?: string;
  heroMessages: HeroImportActionsHeroMessages;
  importUrlPlaceholder: string;
  locale: Locale;
  page?: string;
  statusMessages: Pick<WorkspaceMessages["status"], "pasted" | "emptyClipboard" | "pastePermission">;
  surface?: string;
  toolbarMessages: Pick<WorkspaceMessages["toolbar"], "paste" | "file" | "open">;
};

export function HeroImportActionsView({
  entryPoint = "home",
  heroMessages,
  importUrlPlaceholder,
  locale,
  page = "home",
  statusMessages,
  surface = "home",
  toolbarMessages
}: HeroImportActionsViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [status, setStatus] = useState<string>();
  const workspacePath = localizePath("/workspace", locale);
  const dismissLabel = locale === "zh-CN" ? "关闭提示" : "Dismiss status message";

  useEffect(() => {
    trackProductEvent("landing_view", {
      locale,
      page,
      surface
    });
  }, [locale, page, surface]);

  function trackSourceSelected(sourceKind: string) {
    trackProductEvent("source_selected", {
      locale,
      source_kind: sourceKind,
      surface
    });
  }

  async function openFile(file: File) {
    setStatus(undefined);

    try {
      const markdown = await file.text();

      const statusMessage =
        typeof heroMessages.loadedFile === "function"
          ? heroMessages.loadedFile(file.name)
          : heroMessages.loadedFile.replace("{fileName}", file.name);

      window.localStorage.setItem(
        pendingWorkspaceImportKey,
        JSON.stringify({
          markdown,
          sourceInput: `file:${file.name}`,
          statusMessage
        })
      );
      trackProductEvent("import_success", {
        content_size_bucket: getContentSizeBucket(markdown.length),
        file_size_bucket: getFileSizeBucket(file.size),
        file_type: getFileType(file.name),
        locale,
        source_kind: "file-import",
        surface
      });
      window.location.assign(`${workspacePath}?import=file&entry=${entryPoint}`);
    } catch {
      setStatus(heroMessages.readFileError);
    }
  }

  async function pasteIntoWorkspace() {
    trackSourceSelected("paste");
    setStatus(undefined);

    try {
      if (!navigator.clipboard?.readText) {
        setStatus(statusMessages.pastePermission);
        return;
      }

      const markdown = await navigator.clipboard.readText();

      if (markdown.trim().length > 0) {
        window.localStorage.setItem(
          pendingWorkspaceImportKey,
          JSON.stringify({
            markdown,
            sourceInput: "",
            statusMessage: statusMessages.pasted
          })
        );
        trackProductEvent("import_success", {
          content_size_bucket: getContentSizeBucket(markdown.length),
          locale,
          source_kind: "paste",
          surface
        });
        window.location.assign(`${workspacePath}?import=file&entry=${entryPoint}`);
        return;
      }

      setStatus(statusMessages.emptyClipboard);
    } catch {
      setStatus(statusMessages.pastePermission);
    }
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
          <span>{toolbarMessages.paste}</span>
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
          <span>{toolbarMessages.file}</span>
        </button>
        <NextLink
          className="button-secondary hero-action-button hero-sample-link"
          href={`${workspacePath}?sample=starter&entry=${entryPoint}`}
          rel="nofollow"
          onClick={() => {
            trackSourceSelected("sample");
            trackProductEvent("import_success", {
              locale,
              source_kind: "sample",
              surface
            });
          }}
        >
          {heroMessages.openSample}
        </NextLink>
        <form
          action={workspacePath}
          className="hero-url-form"
          onSubmit={(event) => {
            const input = event.currentTarget.elements.namedItem("source") as HTMLInputElement | null;
            if (!input?.value.trim()) {
              event.preventDefault();
              return;
            }
            trackSourceSelected("remote-url");
          }}
        >
          <input name="entry" type="hidden" value={entryPoint} />
          <div className="hero-url-field">
            <LinkIcon aria-hidden="true" size={17} strokeWidth={2} />
            <input
              aria-label={heroMessages.sourceUrlLabel}
              className="input hero-url-input"
              name="source"
              pattern="https?://.+"
              placeholder={importUrlPlaceholder}
              required
              type="url"
            />
          </div>
          <button className="button-primary hero-action-button hero-action-submit" type="submit">
            <span>{toolbarMessages.open}</span>
          </button>
        </form>
      </div>
      <input
        accept=".md,.markdown,.mdx,.txt,text/markdown,text/plain"
        aria-label={heroMessages.uploadLabel}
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
        <div aria-live="polite" className="hero-status-alert" role="status">
          <span className="hero-status-alert__text">{status}</span>
          <button
            aria-label={dismissLabel}
            className="hero-status-alert__dismiss"
            onClick={() => setStatus(undefined)}
            type="button"
          >
            <X aria-hidden="true" size={16} strokeWidth={2} />
          </button>
        </div>
      ) : null}
    </>
  );
}
