import { starterDocument } from "@/lib/workspace/default-document";
import { getSharedDocument } from "@/lib/share/share-store";
import { defaultLocale, type Locale } from "@/lib/i18n/locales";
import { getMessages } from "@/lib/i18n/messages";
import { loadMarkdownSource } from "@/lib/server/load-markdown-source";
import {
  getImportFailureReason,
  normalizeAnalyticsEntryPoint,
  type AnalyticsSourceKind,
  type InitialWorkspaceAnalyticsContext
} from "@/lib/analytics/product-events";
import { detectSourceType } from "@/lib/workspace/source-parser";
import {
  normalizeRemoteDocumentContext,
  type RemoteDocumentContext
} from "@/lib/markdown/remote-document-context";
import {
  markdownRenderingFixtureManifest,
  markdownRenderingFixtureMarkdown
} from "@/lib/compatibility/markdown-rendering-fixture";

type SearchParams = Record<string, string | string[] | undefined>;

type ResolvedWorkspaceDocument = {
  analyticsContext: InitialWorkspaceAnalyticsContext;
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

function getInitialSourceKind(source: string): AnalyticsSourceKind {
  const sourceType = detectSourceType(source);

  if (sourceType === "github" || sourceType === "gist") {
    return sourceType;
  }

  return "remote-url";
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
  const entryPoint = normalizeAnalyticsEntryPoint(takeFirst(searchParams.entry));

  function analyticsContext(
    sourceKind: AnalyticsSourceKind,
    context: Omit<InitialWorkspaceAnalyticsContext, "entryPoint" | "sourceKind"> = {}
  ): InitialWorkspaceAnalyticsContext {
    return {
      ...(entryPoint ? { entryPoint } : {}),
      ...context,
      sourceKind
    };
  }

  if (shareValue) {
    const sharedDocument = await getSharedDocument(shareValue);

    if (!sharedDocument) {
      return {
        analyticsContext: analyticsContext("share"),
        markdown: "",
        sourceInput: "",
        statusMessage: messages.status.sharedMissing
      };
    }

    const sourceContext = normalizeRemoteDocumentContext(sharedDocument.sourceContext);

    return {
      analyticsContext: analyticsContext("share"),
      markdown: sharedDocument.markdown,
      ...(sourceContext ? { sourceContext } : {}),
      sourceInput: `share:${shareValue}:${shareAction}`,
      statusMessage: getShareStatusMessage(shareAction, messages)
    };
  }

  if (sourceValue) {
    const sourceKind = getInitialSourceKind(sourceValue);

    try {
      if (detectSourceType(sourceValue) !== "markdown") {
        await beforeRemoteImport?.();
      }
      const loaded = await loadMarkdownSource(sourceValue, fetcher);
      const sourceContext = normalizeRemoteDocumentContext(loaded.sourceContext);

      return {
        analyticsContext: analyticsContext(sourceKind, { importOutcome: "success" }),
        markdown: loaded.markdown,
        ...(sourceContext ? { sourceContext } : {}),
        sourceInput: sourceValue
      };
    } catch (error) {
      return {
        analyticsContext: analyticsContext(sourceKind, {
          importFailureReason: getImportFailureReason(error),
          importOutcome: "failure"
        }),
        markdown: "",
        sourceInput: sourceValue,
        statusMessage: error instanceof Error ? error.message : messages.status.loadFailed
      };
    }
  }

  if (sampleValue === "compatibility-v1") {
    return {
      analyticsContext: analyticsContext("sample"),
      markdown: markdownRenderingFixtureMarkdown,
      sourceContext: {
        kind: "remote",
        documentUrl: `https://markdownviewer.run${markdownRenderingFixtureManifest.rawPath}`
      },
      sourceInput: ""
    };
  }

  if (sampleValue === "starter" || (sampleValue && focusedSamples[sampleValue])) {
    return {
      analyticsContext: analyticsContext("sample"),
      markdown: focusedSamples[sampleValue] ?? starterDocument,
      sourceInput: ""
    };
  }

  if (intentValue && focusedIntents.has(intentValue)) {
    return {
      analyticsContext: analyticsContext("intent"),
      markdown: "",
      sourceInput: ""
    };
  }

  return {
    analyticsContext: analyticsContext("starter"),
    markdown: starterDocument,
    sourceInput: ""
  };
}
