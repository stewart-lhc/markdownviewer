"use client";

import { Children, isValidElement, memo, useEffect, useMemo, useState } from "react";
import type { ComponentProps, ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypeHighlight from "rehype-highlight";
import rehypeSlug from "rehype-slug";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";
import { CodeBlock } from "@/components/markdown/code-block";
import { MermaidBlock } from "@/components/markdown/mermaid-block";

type MarkdownRendererProps = {
  markdown: string;
  onLinkClick?: (href: string) => boolean | void;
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
};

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
  "ul"
]);

const baseRemarkPlugins: NonNullable<ComponentProps<typeof ReactMarkdown>["remarkPlugins"]> = [
  remarkGfm,
  remarkBreaks
];

const baseRehypePlugins: NonNullable<ComponentProps<typeof ReactMarkdown>["rehypePlugins"]> = [
  rehypeSlug,
  rehypeSourcePositions,
  [rehypeAutolinkHeadings, { behavior: "wrap", properties: { className: ["heading-anchor"] } }],
  [rehypeHighlight, { detect: false, ignoreMissing: true }]
];

type MathPluginPair = {
  rehypeKatex: NonNullable<ComponentProps<typeof ReactMarkdown>["rehypePlugins"]>[number];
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
          rehypeKatex: [rehypeKatexMod.default, { strict: "ignore" }]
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
  ["/sample-markdown-preview.svg", { height: 360, width: 960 }],
  ["/sample-linked-thumbnail.svg", { height: 180, width: 480 }]
]);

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

function serializeSourcePosition(position?: NodePosition) {
  const startLine = position?.start?.line;
  const startColumn = position?.start?.column;
  const endLine = position?.end?.line;
  const endColumn = position?.end?.column;

  if (!startLine || !startColumn || !endLine || !endColumn) {
    return undefined;
  }

  return `${startLine}:${startColumn}-${endLine}:${endColumn}`;
}

function readSourcePosition(node?: HastNodeWithProperties) {
  const serializedFromProperties = node?.properties?.["data-sourcepos"] ?? node?.properties?.dataSourcepos;

  if (typeof serializedFromProperties === "string" && serializedFromProperties.length > 0) {
    return serializedFromProperties;
  }

  return serializeSourcePosition(node?.position);
}

function rehypeSourcePositions() {
  return function annotateSourcePositions(tree: HastNodeWithProperties) {
    function visit(node: HastNodeWithProperties) {
      if (node.type === "element" && node.tagName && sourcePositionTags.has(node.tagName)) {
        const sourcePosition = serializeSourcePosition(node.position);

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

export const MarkdownRenderer = memo(function MarkdownRenderer({
  markdown,
  onLinkClick,
  variant = "default"
}: MarkdownRendererProps) {
  const hasMath = mathPattern.test(markdown);
  const [mathPlugins, setMathPlugins] = useState<MathPluginPair | null>(() => (hasMath ? cachedMathPlugins : null));
  const className = [
    "markdown-body",
    "notranslate",
    variant === "compact" && "markdown-body--compact",
    cjkPattern.test(markdown) && "markdown-body--cjk"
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
          setMathPlugins(loaded);
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [hasMath]);

  const activeRemarkPlugins = useMemo<ComponentProps<typeof ReactMarkdown>["remarkPlugins"]>(
    () => (hasMath && mathPlugins ? [remarkGfm, mathPlugins.remarkMath, remarkBreaks] : baseRemarkPlugins),
    [hasMath, mathPlugins]
  );

  const activeRehypePlugins = useMemo<ComponentProps<typeof ReactMarkdown>["rehypePlugins"]>(
    () => (hasMath && mathPlugins ? [...baseRehypePlugins, mathPlugins.rehypeKatex] : baseRehypePlugins),
    [hasMath, mathPlugins]
  );

  const components = useMemo<ComponentProps<typeof ReactMarkdown>["components"]>(
    () => ({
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
            <CodeBlock className={className} code={code} language={language} sourcePosition={sourcePosition}>
              {firstChild.props.children}
            </CodeBlock>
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
              if (href && onLinkClick?.(href)) {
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
          <div className="markdown-table-scroll" data-sourcepos={sourcePosition} tabIndex={0}>
            <table {...props} aria-label={tableSummary ? `Markdown table: ${tableSummary}` : "Markdown table"}>{children}</table>
          </div>
        );
      },
      input({ checked, node: _node, type, ...props }) {
        if (type !== "checkbox") {
          return <input {...props} checked={checked} type={type} />;
        }

        return (
          <input
            {...props}
            aria-label={checked ? "Completed task" : "Incomplete task"}
            checked={checked}
            type="checkbox"
          />
        );
      }
    }),
    [onLinkClick, variant]
  );

  return (
    <div className={className} translate="no">
      <ReactMarkdown
        components={components}
        rehypePlugins={activeRehypePlugins}
        remarkPlugins={activeRemarkPlugins}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  );
});
