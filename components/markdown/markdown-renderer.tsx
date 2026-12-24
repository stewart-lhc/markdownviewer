"use client";

import GithubSlugger from "github-slugger";
import { Children, Fragment, isValidElement, memo, startTransition, useEffect, useMemo, useRef, useState } from "react";
import type { ComponentProps, ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypeSlug from "rehype-slug";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";
import { CodeBlock } from "@/components/markdown/code-block";
import { MermaidBlock } from "@/components/markdown/mermaid-block";
import {
  annotateChunkHeadingIds,
  chunkMarkdown,
  shouldUseFullDocumentPipeline,
  type MarkdownChunk as MarkdownChunkData
} from "@/lib/markdown/chunk-markdown";
import { useChunkKeys } from "@/lib/markdown/use-chunk-keys";
import type { RemoteDocumentContext } from "@/lib/markdown/remote-document-context";
import { resolveRemoteMarkdownUrl } from "@/lib/markdown/remote-url-transform";
import { sourceLineOf } from "@/lib/workspace/reading-position";
import type { Locale } from "@/lib/i18n/locales";
import "./reading-blocks.css";

type MarkdownRendererProps = {
  locale?: Locale;
  markdown: string;
  onLinkClick?: (href: string) => boolean | void;
  onTaskSource?: (line: number) => void;
  shiftHeadings?: boolean;
  sourceContext?: RemoteDocumentContext;
  variant?: "default" | "compact";
};

type CodeElementProps = {
  children?: ReactNode;
  className?: string;
};

type ImageDimensions = {
  height: number;
  width: number;
};

type NodePosition = {
  end?: {
    column?: number;
    line?: number;
  };
  start?: {
    column?: number;
    line?: number;
  };
};

type MarkdownNodeWithPosition = {
  position?: NodePosition;
};

type HastNodeWithProperties = MarkdownNodeWithPosition & {
  children?: HastNodeWithProperties[];
  properties?: Record<string, unknown>;
  tagName?: string;
  type?: string;
  value?: string;
};

type UnifiedPlugin = NonNullable<ComponentProps<typeof ReactMarkdown>["rehypePlugins"]>[number];
type UnifiedTransform = (tree: HastNodeWithProperties, file?: unknown) => void;
type RehypePluginFactory = (options?: Record<string, unknown>) => UnifiedTransform;

const sourcePositionTags = new Set([
  "blockquote",
  "details",
  "div",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "hr",
  "li",
  "ol",
  "p",
  "pre",
  "table",
  "tr",
  "ul"
]);

const maxChunkFlagChars = 32_768;
const maxKatexCacheEntries = 256;
const maxKatexCachedChars = 8_192;

function createLruCache<V>(maxEntries: number) {
  const store = new Map<string, V>();

  return {
    get(key: string): V | undefined {
      if (!store.has(key)) {
        return undefined;
      }
      const value = store.get(key) as V;
      store.delete(key);
      store.set(key, value);
      return value;
    },
    set(key: string, value: V): void {
      if (store.has(key)) {
        store.delete(key);
      } else if (store.size >= maxEntries) {
        const oldestKey = store.keys().next().value;
        if (oldestKey !== undefined) {
          store.delete(oldestKey);
        }
      }
      store.set(key, value);
    }
  };
}

const katexCache = createLruCache<HastNodeWithProperties[]>(maxKatexCacheEntries);
const chunkFlagsCache = createLruCache<{ hasCjk: boolean; hasMath: boolean }>(256);

function getChunkFlags(text: string): { hasCjk: boolean; hasMath: boolean } {
  const cached = chunkFlagsCache.get(text);
  if (cached) {
    return cached;
  }

  const hasMath =
    (text.includes("$") || text.includes("\\(") || text.includes("\\[")) && mathPattern.test(text);
  const hasCjk = cjkPattern.test(text);
  const flags = { hasCjk, hasMath };
  if (text.length <= maxChunkFlagChars) {
    chunkFlagsCache.set(text, flags);
  }
  return flags;
}

function getHastText(node: HastNodeWithProperties): string {
  if (node.type === "text") {
    return typeof node.value === "string" ? node.value : "";
  }
  if (!node.children || node.children.length === 0) {
    return "";
  }
  let out = "";
  for (let i = 0; i < node.children.length; i += 1) {
    out += getHastText(node.children[i]);
  }
  return out;
}

function cloneHastNode(node: HastNodeWithProperties): HastNodeWithProperties {
  const cloned: HastNodeWithProperties = {
    ...node
  };
  if (node.properties) {
    const nextProps: Record<string, unknown> = { ...node.properties };
    if (Array.isArray(node.properties.className)) {
      nextProps.className = [...node.properties.className];
    }
    cloned.properties = nextProps;
  }
  if (node.children) {
    cloned.children = cloneHastChildren(node.children);
  }
  return cloned;
}

function cloneHastChildren(children: HastNodeWithProperties[]): HastNodeWithProperties[] {
  return children.map(cloneHastNode);
}

function createCachedRehypeKatex(rehypeKatexPlugin: RehypePluginFactory): UnifiedPlugin {
  const innerKatexTransform = rehypeKatexPlugin({ strict: "ignore" });

  function cachedKatexTransform(tree: HastNodeWithProperties, file?: unknown) {
    function visitParents(node: HastNodeWithProperties, parents: HastNodeWithProperties[]): boolean {
      if (node.type === "element") {
        const classes = Array.isArray(node.properties?.className) ? node.properties.className : [];
        const hasLanguageMath = classes.includes("language-math");
        const hasMathDisplay = classes.includes("math-display");
        const hasMathInline = classes.includes("math-inline");

        if (hasLanguageMath || hasMathDisplay || hasMathInline) {
          let displayMode = hasMathDisplay;
          let parent = parents[parents.length - 1];
          let scope = node;

          if (
            node.tagName === "code" &&
            hasLanguageMath &&
            parent?.type === "element" &&
            parent.tagName === "pre"
          ) {
            scope = parent;
            parent = parents[parents.length - 2];
            displayMode = true;
          }

          if (parent?.children) {
            const value = getHastText(scope);
            const cacheKey = `${displayMode ? "D" : "I"}\0${value}`;
            const cached = katexCache.get(cacheKey);
            let replacement: HastNodeWithProperties[];

            if (cached) {
              replacement = cloneHastChildren(cached);
            } else {
              const syntheticParent: HastNodeWithProperties = {
                type: "root",
                children: [cloneHastNode(scope)]
              };
              innerKatexTransform(syntheticParent, file);
              const rendered = syntheticParent.children ?? [];
              if (value.length <= maxKatexCachedChars) {
                katexCache.set(cacheKey, cloneHastChildren(rendered));
              }
              replacement = rendered;
            }

            // KaTeX replaces the original <pre>. Reattach this occurrence's
            // position after cloning so identical formulas never share a line.
            const position = displayMode && readSourcePosition(scope);
            if (position) {
              for (const element of replacement) {
                if (element.type !== "element") continue;
                element.properties ??= {};
                element.properties["data-sourcepos"] = position;
              }
            }
            const idx = parent.children.indexOf(scope);
            if (idx !== -1) {
              parent.children.splice(idx, 1, ...replacement);
              return true;
            }
          }
        }
      }

      if (node.children) {
        parents.push(node);
        // Walk backwards so replacing one formula cannot skip its siblings.
        for (let i = node.children.length - 1; i >= 0; i--) {
          visitParents(node.children[i], parents);
        }
        parents.pop();
      }

      return false;
    }

    visitParents(tree, []);
  }

  return function rehypeCachedKatexPlugin() {
    return cachedKatexTransform;
  } as unknown as UnifiedPlugin;
}

const autolinkHeadingsTransform = (rehypeAutolinkHeadings as unknown as RehypePluginFactory)({
  behavior: "wrap",
  properties: { className: ["heading-anchor"] }
});

function rehypeCachedAutolinkHeadings() {
  return autolinkHeadingsTransform;
}

const baseRemarkPlugins: NonNullable<ComponentProps<typeof ReactMarkdown>["remarkPlugins"]> = [
  remarkGfm,
  remarkBreaks
];

type MathPluginPair = {
  rehypeKatex: UnifiedPlugin;
  remarkMath: NonNullable<ComponentProps<typeof ReactMarkdown>["remarkPlugins"]>[number];
};

let cachedMathPlugins: MathPluginPair | null = null;
let mathPluginsPromise: Promise<MathPluginPair> | null = null;

function loadMathPlugins(): Promise<MathPluginPair> {
  if (cachedMathPlugins) {
    return Promise.resolve(cachedMathPlugins);
  }

  if (!mathPluginsPromise) {
    mathPluginsPromise = Promise.all([import("remark-math"), import("rehype-katex")])
      .then(([remarkMathMod, rehypeKatexMod]) => {
        const pair: MathPluginPair = {
          remarkMath: remarkMathMod.default,
          rehypeKatex: createCachedRehypeKatex(rehypeKatexMod.default as unknown as RehypePluginFactory)
        };
        cachedMathPlugins = pair;
        return pair;
      })
      .catch((error) => {
        mathPluginsPromise = null;
        throw error;
      });
  }

  return mathPluginsPromise;
}

const cjkPattern = /[\u3400-\u9fff\uf900-\ufaff]/;
const mathPattern = /(^|[^\\])(?:\$\$?[\s\S]+?\$\$?|\\\(|\\\[)/;
const sampleImageDimensions = new Map<string, ImageDimensions>([
  ["/alps.webp", { height: 675, width: 1200 }],
  ["/sample-markdown-preview.svg", { height: 360, width: 960 }],
  ["/sample-linked-thumbnail.svg", { height: 180, width: 480 }]
]);

const defaultUrlTransform = (url: string, key: string) => resolveRemoteMarkdownUrl(url, key, undefined);

function getImageDimensions(src?: string): ImageDimensions | undefined {
  if (!src) {
    return undefined;
  }

  const sampleDimensions = sampleImageDimensions.get(src);

  if (sampleDimensions) {
    return sampleDimensions;
  }

  const placeholdMatch = src.match(/placehold\.co\/(\d+)x(\d+)(?:[/?#]|$)/i);

  if (!placeholdMatch) {
    return undefined;
  }

  return {
    width: Number.parseInt(placeholdMatch[1] ?? "", 10),
    height: Number.parseInt(placeholdMatch[2] ?? "", 10)
  };
}

function ensureKatexStylesheet() {
  if (typeof document === "undefined") {
    return;
  }

  if (document.querySelector('link[data-markdownviewer-katex="true"]')) {
    return;
  }

  const link = document.createElement("link");
  link.dataset.markdownviewerKatex = "true";
  link.rel = "stylesheet";
  link.href = "/katex/katex.min.css";
  document.head.append(link);
}

function serializeSourcePosition(position?: NodePosition, lineOffset = 0) {
  const startLine = position?.start?.line;
  const startColumn = position?.start?.column;
  const endLine = position?.end?.line;
  const endColumn = position?.end?.column;

  if (!startLine || !startColumn || !endLine || !endColumn) {
    return undefined;
  }

  return `${startLine + lineOffset}:${startColumn}-${endLine + lineOffset}:${endColumn}`;
}

function readSourcePosition(node?: HastNodeWithProperties) {
  const serializedFromProperties = node?.properties?.["data-sourcepos"] ?? node?.properties?.dataSourcepos;

  if (typeof serializedFromProperties === "string" && serializedFromProperties.length > 0) {
    return serializedFromProperties;
  }

  return serializeSourcePosition(node?.position);
}

function rehypeSourcePositions(lineOffset = 0) {
  return function annotateSourcePositions(tree: HastNodeWithProperties) {
    function visit(node: HastNodeWithProperties) {
      if (node.type === "element" && node.tagName && sourcePositionTags.has(node.tagName)) {
        const sourcePosition = serializeSourcePosition(node.position, lineOffset);

        if (sourcePosition) {
          node.properties ??= {};
          node.properties.dataSourcepos = sourcePosition;
          node.properties["data-sourcepos"] = sourcePosition;
        }
      }

      node.children?.forEach(visit);
    }

    visit(tree);
  };
}

function rehypeChunkSlug(headingIdsKey?: string) {
  const precomputedIds = headingIdsKey !== undefined ? headingIdsKey.split("\0") : undefined;

  return function assignChunkHeadingSlugs(tree: HastNodeWithProperties) {
    let headingIndex = 0;
    let fallbackSlugger: GithubSlugger | undefined;

    function visit(node: HastNodeWithProperties) {
      if (node.type === "element" && node.tagName && /^h[1-6]$/.test(node.tagName)) {
        node.properties ??= {};

        if (!node.properties.id) {
          if (precomputedIds && headingIndex < precomputedIds.length) {
            node.properties.id = precomputedIds[headingIndex];
            headingIndex += 1;
          } else {
            fallbackSlugger ??= new GithubSlugger();
            node.properties.id = fallbackSlugger.slug(getHastText(node));
          }
        }
      }

      node.children?.forEach(visit);
    }

    visit(tree);
  };
}

function getNodeText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }

  if (Array.isArray(node)) {
    return node.map(getNodeText).join("");
  }

  if (isValidElement<{ children?: ReactNode }>(node)) {
    return getNodeText(node.props.children);
  }

  return "";
}

function getNodeTextWithSpaces(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }

  if (Array.isArray(node)) {
    return node.map(getNodeTextWithSpaces).filter(Boolean).join(" ");
  }

  if (isValidElement<{ children?: ReactNode }>(node)) {
    return getNodeTextWithSpaces(node.props.children);
  }

  return "";
}

type MarkdownChunkProps = {
  components: ComponentProps<typeof ReactMarkdown>["components"];
  headingIdsKey?: string;
  lineOffset: number;
  markdown: string;
  mathPlugins: MathPluginPair | null;
  urlTransform: (url: string, key: string) => string;
  useDefaultSlug: boolean;
};

const defaultChunkRehypePlugins: NonNullable<ComponentProps<typeof ReactMarkdown>["rehypePlugins"]> = [
  [rehypeChunkSlug, undefined],
  [rehypeSourcePositions, 0],
  rehypeCachedAutolinkHeadings as unknown as UnifiedPlugin
];

// A group of literal, single-line paragraphs needs neither a syntax tree nor
// plugins. Keep the allowlist narrow: GFM autolinks and every markup delimiter
// must continue through the full parser. React escapes each literal string.
function renderPlainParagraphs(markdown: string, lineOffset: number) {
  if (/www\.|:\/\//i.test(markdown)) return null;
  const lines = markdown.split("\n\n");
  if (!lines.every((line) =>
    /^\p{L}[\p{L}\p{N}\p{M} ,.:;!?()，。！？、：；（）‘’“”'%-]*$/u.test(line) && !line.endsWith(" ")
  )) return null;

  return lines.map((line, index) => {
    const number = lineOffset + index * 2 + 1;
    return (
      <Fragment key={index}>
        {index > 0 && "\n"}
        <p data-sourcepos={`${number}:1-${number}:${line.length + 1}`}>{line}</p>
      </Fragment>
    );
  });
}

const MarkdownChunk = memo(function MarkdownChunk({
  components,
  headingIdsKey,
  lineOffset,
  markdown,
  mathPlugins,
  urlTransform,
  useDefaultSlug
}: MarkdownChunkProps) {
  const remarkPlugins = useMemo<ComponentProps<typeof ReactMarkdown>["remarkPlugins"]>(
    () => (mathPlugins ? [remarkGfm, mathPlugins.remarkMath, remarkBreaks] : baseRemarkPlugins),
    [mathPlugins]
  );

  const rehypePlugins = useMemo<ComponentProps<typeof ReactMarkdown>["rehypePlugins"]>(() => {
    if (!useDefaultSlug && headingIdsKey === undefined && lineOffset === 0 && !mathPlugins) {
      return defaultChunkRehypePlugins;
    }

    const slugPlugin: UnifiedPlugin = useDefaultSlug ? rehypeSlug : [rehypeChunkSlug, headingIdsKey];
    const plugins: NonNullable<ComponentProps<typeof ReactMarkdown>["rehypePlugins"]> = [
      slugPlugin,
      [rehypeSourcePositions, lineOffset],
      rehypeCachedAutolinkHeadings as unknown as UnifiedPlugin
    ];

    if (mathPlugins) {
      plugins.push(mathPlugins.rehypeKatex);
    }

    return plugins;
  }, [headingIdsKey, lineOffset, mathPlugins, useDefaultSlug]);

  if (!headingIdsKey && !useDefaultSlug && !mathPlugins) {
    const plain = renderPlainParagraphs(markdown, lineOffset);
    if (plain) return <>{plain}</>;
  }

  return (
    <ReactMarkdown
      components={components}
      rehypePlugins={rehypePlugins}
      remarkPlugins={remarkPlugins}
      urlTransform={urlTransform}
    >
      {markdown}
    </ReactMarkdown>
  );
});

function ScrollableTable({ children, sourcePosition, locale }: {
  children: ReactNode;
  sourcePosition?: string;
  locale: Locale;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const scroller = ref.current;
    if (!scroller) return;
    function updateEdges() {
      if (!scroller) return;
      const remaining = scroller.scrollWidth - scroller.clientWidth - scroller.scrollLeft;
      scroller.toggleAttribute("data-overflowing", scroller.scrollWidth > scroller.clientWidth + 1);
      scroller.toggleAttribute("data-more-columns", remaining > 1);
    }
    updateEdges();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateEdges) : null;
    observer?.observe(scroller);
    if (scroller.firstElementChild) observer?.observe(scroller.firstElementChild);
    scroller.addEventListener("scroll", updateEdges, { passive: true });
    return () => {
      observer?.disconnect();
      scroller.removeEventListener("scroll", updateEdges);
    };
  }, []);
  return (
    <div
      className="markdown-table-scroll"
      data-more-label={locale === "zh-CN" ? "横滑查看更多 →" : "Scroll for more →"}
      data-sourcepos={sourcePosition}
      ref={ref}
      tabIndex={0}
      onKeyDown={event => {
        const region = event.currentTarget;
        if (event.target !== region || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
            region.scrollWidth <= region.clientWidth) return;
        if (event.key === "Home") region.scrollLeft = 0;
        else if (event.key === "End") region.scrollLeft = region.scrollWidth - region.clientWidth;
        else if (event.key === "ArrowRight") region.scrollLeft += 80;
        else if (event.key === "ArrowLeft") region.scrollLeft -= 80;
        else return;
        event.preventDefault();
      }}
    >
      {children}
    </div>
  );
}

export const MarkdownRenderer = memo(function MarkdownRenderer({
  locale = "en",
  markdown,
  onLinkClick,
  onTaskSource,
  shiftHeadings = false,
  sourceContext,
  variant = "default"
}: MarkdownRendererProps) {
  const { chunkMathFlags, chunks, hasCjk, hasMath, useFullDocument } = useMemo(() => {
    if (!markdown) {
      return {
        chunkMathFlags: [] as boolean[],
        chunks: [] as MarkdownChunkData[],
        hasCjk: false,
        hasMath: false,
        useFullDocument: false
      };
    }

    const fullDoc = shouldUseFullDocumentPipeline(markdown);
    const nextChunks: MarkdownChunkData[] = fullDoc
      ? [{ markdown, startLine: 1, endLine: 1 }]
      : annotateChunkHeadingIds(chunkMarkdown(markdown));

    let docHasMath = false;
    let docHasCjk = false;
    const flags: boolean[] = new Array(nextChunks.length);

    for (let i = 0; i < nextChunks.length; i += 1) {
      const chunkFlags = getChunkFlags(nextChunks[i].markdown);
      flags[i] = chunkFlags.hasMath;
      if (chunkFlags.hasMath) {
        docHasMath = true;
      }
      if (chunkFlags.hasCjk) {
        docHasCjk = true;
      }
    }

    return {
      chunkMathFlags: flags,
      chunks: nextChunks,
      hasCjk: docHasCjk,
      hasMath: docHasMath,
      useFullDocument: fullDoc
    };
  }, [markdown]);

  const keys = useChunkKeys(chunks);
  const grouped = chunks.length >= 12;
  const [mathPlugins, setMathPlugins] = useState<MathPluginPair | null>(() => (hasMath ? cachedMathPlugins : null));
  const onLinkClickRef = useRef(onLinkClick);
  onLinkClickRef.current = onLinkClick;

  const className = [
    "markdown-body",
    "notranslate",
    variant === "compact" && "markdown-body--compact",
    hasCjk && "markdown-body--cjk"
  ]
    .filter(Boolean)
    .join(" ");

  useEffect(() => {
    if (!hasMath) {
      return;
    }

    ensureKatexStylesheet();

    if (cachedMathPlugins) {
      setMathPlugins((current) => current ?? cachedMathPlugins);
      return;
    }

    let cancelled = false;

    void loadMathPlugins()
      .then((loaded) => {
        if (!cancelled) {
          startTransition(() => setMathPlugins(loaded));
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [hasMath]);

  const sourceKind = sourceContext?.kind;
  const sourceOwner = sourceContext?.kind === "github" ? sourceContext.owner : undefined;
  const sourceRepo = sourceContext?.kind === "github" ? sourceContext.repo : undefined;
  const sourceRef = sourceContext?.kind === "github" ? sourceContext.ref : undefined;
  const sourcePath = sourceContext?.kind === "github" ? sourceContext.path : undefined;
  const sourceDocumentUrl = sourceContext?.kind === "remote" ? sourceContext.documentUrl : undefined;

  const urlTransform = useMemo(() => {
    if (sourceKind === "github" && sourceOwner && sourceRepo && sourceRef && sourcePath) {
      const ctx: RemoteDocumentContext = {
        kind: "github",
        owner: sourceOwner,
        repo: sourceRepo,
        ref: sourceRef,
        path: sourcePath
      };
      return (url: string, key: string) => resolveRemoteMarkdownUrl(url, key, ctx);
    }

    if (sourceKind === "remote" && sourceDocumentUrl) {
      const ctx: RemoteDocumentContext = {
        kind: "remote",
        documentUrl: sourceDocumentUrl
      };
      return (url: string, key: string) => resolveRemoteMarkdownUrl(url, key, ctx);
    }

    return defaultUrlTransform;
  }, [sourceKind, sourceOwner, sourceRepo, sourceRef, sourcePath, sourceDocumentUrl]);

  const components = useMemo<ComponentProps<typeof ReactMarkdown>["components"]>(
    () => ({
      ...(shiftHeadings
        ? {
            h1({ children, node: _node, ...props }) {
              return <h2 {...props} data-heading-depth="1">{children}</h2>;
            },
            h2({ children, node: _node, ...props }) {
              return <h3 {...props} data-heading-depth="2">{children}</h3>;
            },
            h3({ children, node: _node, ...props }) {
              return <h4 {...props} data-heading-depth="3">{children}</h4>;
            },
            h4({ children, node: _node, ...props }) {
              return <h5 {...props} data-heading-depth="4">{children}</h5>;
            },
            h5({ children, node: _node, ...props }) {
              return <h6 {...props} data-heading-depth="5">{children}</h6>;
            },
            h6({ children, node: _node, ...props }) {
              return <h6 {...props} data-heading-depth="6">{children}</h6>;
            }
          }
        : {}),
      pre({ children, node }) {
        const [firstChild] = Children.toArray(children);
        const sourcePosition = readSourcePosition(node as HastNodeWithProperties | undefined);

        if (!isValidElement<CodeElementProps>(firstChild)) {
          return <pre data-sourcepos={sourcePosition}>{children}</pre>;
        }

        const className = typeof firstChild.props.className === "string" ? firstChild.props.className : "";
        const language = className
          .split(" ")
          .find((name: string) => name.startsWith("language-"))
          ?.replace("language-", "") ?? "";
        const code = getNodeText(firstChild.props.children).replace(/\n$/, "");

        if (language === "mermaid") {
          return <MermaidBlock chart={code} sourcePosition={sourcePosition} variant={variant} />;
        }

        if (language) {
          return (
            <CodeBlock className={className} code={code} language={language} sourcePosition={sourcePosition} />
          );
        }

        return <pre data-sourcepos={sourcePosition}>{children}</pre>;
      },
      code({ children, className }) {
        return <code className={className}>{children}</code>;
      },
      a({ children, href, node: _node, ...props }) {
        const isFootnoteBackref = "dataFootnoteBackref" in props || "data-footnote-backref" in props;
        const linkProps = { ...props } as Record<string, unknown>;

        if (isFootnoteBackref) {
          delete linkProps["aria-label"];
          delete linkProps.ariaLabel;
        }

        return (
          <a
            {...linkProps}
            href={href}
            onClick={(event) => {
              if (href && onLinkClickRef.current?.(href)) {
                event.preventDefault();
              }
            }}
          >
            {isFootnoteBackref ? (
              <>
                <span aria-hidden="true">{children}</span>
                <span className="sr-only">Back to footnote reference</span>
              </>
            ) : children}
          </a>
        );
      },
      img({ alt, node: _node, src, ...props }) {
        const normalizedSrc = typeof src === "string" ? src : undefined;
        const dimensions = getImageDimensions(normalizedSrc);
        const prioritize = normalizedSrc ? sampleImageDimensions.has(normalizedSrc) : false;

        return (
          <img
            {...props}
            alt={alt ?? ""}
            decoding="async"
            fetchPriority={prioritize ? "high" : undefined}
            height={dimensions?.height}
            loading={prioritize ? "eager" : "lazy"}
            src={src}
            width={dimensions?.width}
          />
        );
      },
      table({ children, node, ...props }) {
        const sourcePosition = readSourcePosition(node as HastNodeWithProperties | undefined);
        const tableSummary = getNodeTextWithSpaces(children).replace(/\s+/g, " ").trim().slice(0, 90);

        return (
          <ScrollableTable sourcePosition={sourcePosition} locale={locale}>
            <table {...props} aria-label={tableSummary ? `Markdown table: ${tableSummary}` : "Markdown table"}>{children}</table>
          </ScrollableTable>
        );
      },
      input({ checked, node: _node, type, ...props }) {
        if (type !== "checkbox") {
          return <input {...props} checked={checked} type={type} />;
        }

        const zh = locale === "zh-CN";
        const status = checked ? (zh ? "已完成" : "Completed task") : (zh ? "未完成" : "Incomplete task");
        const editLabel = zh ? "定位到源码" : "Edit in source";
        return (
          <span className="markdown-task">
            <span aria-label={status} role="checkbox" aria-checked={!!checked} aria-readonly="true">
              {checked ? "☑" : "☐"}
            </span>
            {onTaskSource && (
              <button type="button" className="task-source-button" title={editLabel}
                onClick={event => {
                  const item = event.currentTarget.closest<HTMLElement>("li[data-sourcepos]");
                  const line = item && sourceLineOf(item);
                  if (line) onTaskSource(line);
                }}>
                {editLabel}
              </button>
            )}
          </span>
        );
      }
    }),
    [shiftHeadings, variant, onTaskSource, locale]
  );

  return (
    <div className={className} translate="no">
      {chunks.map((chunk, index) => {
        // Large previews keep positions relative to a stable group. Inserting
        // a newline changes only the group start, not the AST of every sibling.
        const content = (
          <MarkdownChunk
            components={components}
            headingIdsKey={chunk.headingIdsKey}
            key={keys[index]}
            lineOffset={grouped ? 0 : chunk.startLine - 1}
            markdown={chunk.markdown}
            mathPlugins={chunkMathFlags[index] ? mathPlugins : null}
            urlTransform={urlTransform}
            useDefaultSlug={useFullDocument}
          />
        );
        return grouped ? (
          <div className="markdown-chunk" data-source-start={chunk.startLine} key={keys[index]}>
            {content}
          </div>
        ) : content;
      })}
    </div>
  );
});
