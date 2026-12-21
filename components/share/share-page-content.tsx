import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { BrandLink } from "@/components/brand/brand-link";
import { ShareReaderEn } from "@/components/share/share-reader-en";
import { ShareReaderZhCn } from "@/components/share/share-reader-zh-cn";
import { localizePath, type Locale } from "@/lib/i18n/locales";
import { getMessages } from "@/lib/i18n/messages";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { getSharedDocument } from "@/lib/share/share-store";

// Metadata and the page share one read during this server render. A fresh
// request still checks storage again, including expiry and deletion.
const readShareForRequest = cache(getSharedDocument);

// Legacy LZ-string links use "+" in their alphabet. The page can receive
// the escaped segment while metadata receives the unescaped parameter.
function shareRouteId(id: string) {
  return id.startsWith("md-") ? id.replace(/%2b/gi, "+") : id;
}

export type SharePageContentProps = {
  locale: Locale;
  params: Promise<{ id: string }>;
};

export async function buildShareMetadata({ locale, params }: SharePageContentProps): Promise<Metadata> {
  const id = shareRouteId((await params).id);
  const document = await readShareForRequest(id);
  const t = getMessages(locale);

  return buildPageMetadata({
    title: document ? t.share.metadataTitleWithDocument(document.title) : t.share.metadataTitle,
    description: t.share.metadataDescription,
    path: `/share/${id}`,
    locale,
    hasLocalizedCounterpart: false,
    robots: {
      index: false,
      follow: false,
      googleBot: {
        index: false,
        follow: false,
        noarchive: true,
        noimageindex: true,
        nosnippet: true
      }
    }
  });
}

export async function SharePageContent({ locale, params }: SharePageContentProps) {
  const id = shareRouteId((await params).id);
  const document = await readShareForRequest(id);
  const t = getMessages(locale);
  const encodedShareId = encodeURIComponent(id);
  const workspacePath = localizePath("/workspace", locale);
  const openWorkspaceHref = `${workspacePath}?share=${encodedShareId}&shareAction=open`;
  const editCopyHref = `${workspacePath}?share=${encodedShareId}&shareAction=copy`;
  const useTemplateHref = `${workspacePath}?share=${encodedShareId}&shareAction=template`;

  if (!document) {
    notFound();
  }

  return (
    <main className="share-shell" id="main-content" lang={locale}>
      <div className="page-shell">
        <div className="share-header">
          <BrandLink
            ariaLabel={locale === "zh-CN" ? "Markdownviewer 首页" : "Markdownviewer home"}
            className="workspace-home share-home"
            compact
            href={localizePath("/", locale)}
            title="Markdownviewer"
          />
          <a className="ghost-link" href={openWorkspaceHref}>
            {t.share.openInWorkspace}
          </a>
        </div>
        {locale === "zh-CN" ? (
          <ShareReaderZhCn
            documentTitle={document.title}
            editCopyHref={editCopyHref}
            markdown={document.markdown}
            openWorkspaceHref={openWorkspaceHref}
            shareId={id}
            sourceContext={document.sourceContext}
            useTemplateHref={useTemplateHref}
          />
        ) : (
          <ShareReaderEn
            documentTitle={document.title}
            editCopyHref={editCopyHref}
            markdown={document.markdown}
            openWorkspaceHref={openWorkspaceHref}
            shareId={id}
            sourceContext={document.sourceContext}
            useTemplateHref={useTemplateHref}
          />
        )}
      </div>
    </main>
  );
}
