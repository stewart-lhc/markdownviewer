import { starterDocument, starterDocumentZh } from "@/lib/workspace/default-document";
import { getSharedDocument } from "@/lib/share/share-store";
import { defaultLocale, type Locale } from "@/lib/i18n/locales";
import { getMessages } from "@/lib/i18n/messages";
import { loadMarkdownSource } from "@/lib/server/load-markdown-source";
import { detectSourceType } from "@/lib/workspace/source-parser";
import {
  normalizeRemoteDocumentContext,
  type RemoteDocumentContext
} from "@/lib/markdown/remote-document-context";

type SearchParams = Record<string, string | string[] | undefined>;

export type ResolvedWorkspaceDocument = {
  markdown: string;
  sourceContext?: RemoteDocumentContext;
  sourceInput: string;
  statusMessage?: string;
};

type ShareWorkspaceAction = "open" | "copy" | "template";

const focusedSamples: Record<string, string> = {
  math: `# Markdown Math Preview

Use this document to check formulas alongside technical explanations.

Inline math stays readable: $E = mc^2$.

## Display equation

$$
\\int_0^1 x^2\\,dx = \\frac{1}{3}
$$

Edit the source, confirm the rendered notation, then export or share the finished document.
`,
  mermaid: `# Mermaid Markdown Preview

Review a diagram in the context of the document that explains it.

\`\`\`mermaid
flowchart LR
  Source[Markdown source] --> Review[Rendered review]
  Review --> Deliver[Share or export]
\`\`\`

Edit the diagram source and confirm the surrounding explanation still reads clearly.
`
};

const focusedIntents = new Set(["ai", "convert", "preview", "share"]);

function takeFirst(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function resolveProtocolSource(value: string | undefined) {
  if (!value) {
    return undefined;
  }

  const protocol = "web+markdownviewer:";

  if (!value.toLowerCase().startsWith(protocol)) {
    return value;
  }

  const payload = value.slice(protocol.length);

  try {
    return decodeURIComponent(payload);
  } catch {
    return payload;
  }
}

function resolveShareWorkspaceAction(value: string | undefined): ShareWorkspaceAction {
  return value === "copy" || value === "template" || value === "open" ? value : "open";
}

function getShareStatusMessage(action: ShareWorkspaceAction, messages: ReturnType<typeof getMessages>["workspace"]) {
  if (action === "copy") {
    return messages.status.sharedCopyReady;
  }

  if (action === "template") {
    return messages.status.sharedTemplateReady;
  }

  return messages.status.sharedOpenReady;
}

export async function resolveInitialWorkspaceDocument(
  searchParams: SearchParams,
  fetcher?: typeof fetch,
  locale: Locale = defaultLocale,
  beforeRemoteImport?: () => Promise<void>
): Promise<ResolvedWorkspaceDocument> {
  const messages = getMessages(locale).workspace;
  const shareValue = takeFirst(searchParams.share);
  const shareAction = resolveShareWorkspaceAction(takeFirst(searchParams.shareAction));
  const sourceValue = resolveProtocolSource(takeFirst(searchParams.source));
  const sampleValue = takeFirst(searchParams.sample);
  const intentValue = takeFirst(searchParams.intent);

  if (shareValue) {
    const sharedDocument = await getSharedDocument(shareValue);

    if (!sharedDocument) {
      return {
        markdown: "",
        sourceInput: "",
        statusMessage: messages.status.sharedMissing
      };
    }

    const sourceContext = normalizeRemoteDocumentContext(sharedDocument.sourceContext);

    return {
      markdown: sharedDocument.markdown,
      ...(sourceContext ? { sourceContext } : {}),
      sourceInput: `share:${shareValue}:${shareAction}`,
      statusMessage: getShareStatusMessage(shareAction, messages)
    };
  }

  if (sourceValue) {
    try {
      if (beforeRemoteImport && detectSourceType(sourceValue) !== "markdown") {
        await beforeRemoteImport();
      }
      const loaded = await loadMarkdownSource(sourceValue, fetcher);
      const sourceContext = normalizeRemoteDocumentContext(loaded.sourceContext);

      return {
        markdown: loaded.markdown,
        ...(sourceContext ? { sourceContext } : {}),
        sourceInput: sourceValue
      };
    } catch (error) {
      return {
        markdown: "",
        sourceInput: sourceValue,
        statusMessage: error instanceof Error ? error.message : messages.status.loadFailed
      };
    }
  }

  if (sampleValue && focusedSamples[sampleValue]) {
    return {
      markdown: focusedSamples[sampleValue],
      sourceInput: ""
    };
  }

  if (intentValue && focusedIntents.has(intentValue)) {
    return {
      markdown: "",
      sourceInput: ""
    };
  }

  return {
    markdown: locale === "zh-CN" ? starterDocumentZh : starterDocument,
    sourceInput: ""
  };
}
