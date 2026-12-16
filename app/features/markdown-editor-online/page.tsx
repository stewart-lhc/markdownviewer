import {
  buildSeoLandingMetadata,
  SeoLandingPageContent
} from "@/components/seo/seo-landing-page";

const slug = "markdown-editor-online";

export const metadata = buildSeoLandingMetadata(slug);

export default function MarkdownEditorOnlinePage() {
  return <SeoLandingPageContent slug={slug} />;
}
