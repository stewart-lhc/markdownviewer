import type { Metadata } from "next";
import { headers } from "next/headers";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import { localizePath, type Locale } from "@/lib/i18n/locales";
import { getMessages } from "@/lib/i18n/messages";
import { extractHeadings } from "@/lib/markdown/extract-headings";
import { resolveInitialWorkspaceDocument } from "@/lib/workspace/resolve-initial-document";
import { enforceImportRateLimit } from "@/lib/server/import-rate-limit";
import { detectSourceType } from "@/lib/workspace/source-parser";

const siteUrl = "https://markdownviewer.run";

type WorkspaceSearchParams = Record<string, string | string[] | undefined>;

const workspaceIntentMetadata = {
  ai: {
    en: ["AI Markdown Workspace", "Review, edit, and format AI-generated Markdown in a private online workspace."],
    "zh-CN": ["AI Markdown 工作区", "在私密的在线工作区中检查、编辑和整理 AI 生成的 Markdown。"]
  },
  convert: {
    en: ["Document Conversion Workspace", "Convert supported documents to Markdown, review the result, and export it online."],
    "zh-CN": ["文档转换工作区", "将支持的文档转换为 Markdown，在线检查结果并继续导出。"]
  },
  preview: {
    en: ["Markdown Preview Workspace", "Paste Markdown and inspect the rendered result in a focused online preview workspace."],
    "zh-CN": ["Markdown 预览工作区", "粘贴 Markdown，并在专注的在线预览工作区中检查渲染结果。"]
  },
  share: {
    en: ["Markdown Sharing Workspace", "Prepare a Markdown document for a private link, review it, and share when ready."],
    "zh-CN": ["Markdown 分享工作区", "在创建私密链接前检查 Markdown 文档，确认完成后再分享。"]
  }
} as const;

function resolveWorkspaceMetadataCopy(locale: Locale, searchParams: WorkspaceSearchParams) {
  const t = getMessages(locale);
  const intent = takeFirst(searchParams.intent);

  if (intent && intent in workspaceIntentMetadata) {
    const [title, description] = workspaceIntentMetadata[intent as keyof typeof workspaceIntentMetadata][locale];
    return { title, description };
  }

  const sample = takeFirst(searchParams.sample);

  if (sample === "compatibility-v1") {
    return locale === "zh-CN"
      ? {
          title: "Markdown 渲染兼容性测试样例工作区",
          description: "检查版本化的 Markdown 渲染测试样例，覆盖 CommonMark、GFM、Mermaid、KaTeX、相对资源与安全用例。"
        }
      : {
          title: "Markdown Rendering Compatibility Fixture Workspace",
          description: "Inspect the versioned Markdown rendering fixture for CommonMark, GFM, Mermaid, KaTeX, relative resources, and safety cases."
        };
  }

  if (sample === "math") {
    return locale === "zh-CN"
      ? { title: "Markdown 数学公式预览工作区", description: "检查包含行内公式和块级公式的 Markdown 示例，并继续编辑或导出。" }
      : { title: "Markdown Math Preview Workspace", description: "Inspect a Markdown sample with inline and display math, then edit or export the result." };
  }

  if (sample === "mermaid") {
    return locale === "zh-CN"
      ? { title: "Mermaid Markdown 预览工作区", description: "检查 Mermaid 图表与说明文字的 Markdown 示例，并继续编辑或导出。" }
      : { title: "Mermaid Markdown Preview Workspace", description: "Inspect a Markdown sample with a Mermaid diagram, then edit or export the result." };
  }

  if (takeFirst(searchParams.share)) {
    return locale === "zh-CN"
      ? { title: "私密 Markdown 分享工作区", description: "打开私密分享文档，在浏览器工作区中检查、复制或另存为模板。" }
      : { title: "Private Markdown Share Workspace", description: "Open a private shared document to review, copy, or reuse it as a workspace template." };
  }

  if (takeFirst(searchParams.source)) {
    return locale === "zh-CN"
      ? { title: "远程 Markdown 来源工作区", description: "从指定来源加载 Markdown，在在线工作区中检查渲染并继续编辑。" }
      : { title: "Remote Markdown Source Workspace", description: "Load Markdown from a specified source, inspect the rendering, and continue editing online." };
  }

  return { title: t.meta.workspaceTitle, description: t.meta.workspaceDescription };
}

export function buildWorkspaceMetadata(locale: Locale, searchParams: WorkspaceSearchParams = {}): Metadata {
  const path = localizePath("/workspace", locale);
  const { title, description } = resolveWorkspaceMetadataCopy(locale, searchParams);
  const hasUtilityParams = Object.values(searchParams).some((value) =>
    Array.isArray(value) ? value.some(Boolean) : Boolean(value)
  );

  return {
    title: { absolute: title },
    description,
    alternates: {
      canonical: path,
      languages: {
        en: `${siteUrl}/workspace`,
        "zh-CN": `${siteUrl}/zh-CN/workspace`,
        "x-default": `${siteUrl}/workspace`
      }
    },
    openGraph: {
      title,
      description,
      images: [`${siteUrl}/opengraph-image`],
      url: `${siteUrl}${path}`,
      locale: locale === "zh-CN" ? "zh_CN" : "en_US"
    },
    twitter: {
      title,
      description,
      card: "summary_large_image",
      images: [`${siteUrl}/opengraph-image`]
    },
    ...(hasUtilityParams ? { robots: { index: false, follow: true } } : {})
  };
}

export type WorkspacePageContentProps = {
  locale: Locale;
  searchParams: Promise<WorkspaceSearchParams>;
};

function takeFirst(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export function isRemoteWorkspaceSource(value: string | undefined) {
  return Boolean(
    value && (
      value.toLowerCase().startsWith("web+markdownviewer:") ||
      detectSourceType(value) !== "markdown"
    )
  );
}

export async function WorkspacePageContent({ locale, searchParams }: WorkspacePageContentProps) {
  const resolvedParams = await searchParams;
  const remoteSource = takeFirst(resolvedParams.source);
  const requestHeaders = isRemoteWorkspaceSource(remoteSource)
    ? await headers()
    : null;
  const initialDocument = await resolveInitialWorkspaceDocument(
    resolvedParams,
    undefined,
    locale,
    requestHeaders
      ? async () => {
          await enforceImportRateLimit(requestHeaders);
        }
      : undefined
  );
  const needsAccessibleHeading = !extractHeadings(initialDocument.markdown).some((heading) => heading.depth === 1);
  const hasExplicitDocument = Boolean(
    takeFirst(resolvedParams.share) ||
      takeFirst(resolvedParams.source) ||
      takeFirst(resolvedParams.sample) ||
      takeFirst(resolvedParams.intent)
  );

  return (
    <main id="main-content" lang={locale}>
      {initialDocument.markdown.includes("/sample-markdown-preview.svg") ? (
        <>
          <link as="image" fetchPriority="high" href="/sample-markdown-preview.svg" rel="preload" />
          <link as="image" fetchPriority="high" href="/sample-linked-thumbnail.svg" rel="preload" />
        </>
      ) : null}
      {needsAccessibleHeading ? <h1 className="sr-only">{getMessages(locale).meta.workspaceTitle}</h1> : null}
      <WorkspaceShell
        initialAnalyticsContext={initialDocument.analyticsContext}
        initialStatusMessage={initialDocument.statusMessage}
        initialEditorPresentationMode="rich"
        locale={locale}
        markdown={initialDocument.markdown}
        sourceContext={initialDocument.sourceContext}
        sourceInput={initialDocument.sourceInput}
        tabRestoreStrategy={hasExplicitDocument ? "merge" : "restore"}
      />
    </main>
  );
}
