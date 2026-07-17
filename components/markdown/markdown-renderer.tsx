"use client";

import { Children, isValidElement, memo, useEffect, useMemo } from "react";
import type { ComponentProps, ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypeHighlight from "rehype-highlight";
import rehypeKatex from "rehype-katex";
import rehypeSlug from "rehype-slug";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { CodeBlock } from "@/components/markdown/code-block";
import { MermaidBlock } from "@/components/markdown/mermaid-block";
import type { RemoteDocumentContext } from "@/lib/markdown/remote-document-context";
import { resolveRemoteMarkdownUrl } from "@/lib/markdown/remote-url-transform";

type MarkdownRendererProps = {
  markdown: string;
  onLinkClick?: (href: string) => boolean | void;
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

const remarkPlugins: ComponentProps<typeof ReactMarkdown>["remarkPlugins"] = [
  remarkGfm,
  remarkMath,
  remarkBreaks
];

const rehypePlugins: ComponentProps<typeof ReactMarkdown>["rehypePlugins"] = [
  rehypeSlug,
  rehypeSourcePositions,
  [rehypeAutolinkHeadings, { behavior: "wrap", properties: { className: ["heading-anchor"] } }],
  [rehypeHighlight, { detect: false, ignoreMissing: true }],
  [rehypeKatex, { strict: "ignore" }]
];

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
  sourceContext,
  variant = "default"
}: MarkdownRendererProps) {
  const hasMath = mathPattern.test(markdown);
  const className = [
    "markdown-body",
    "notranslate",
    variant === "compact" && "markdown-body--compact",
    cjkPattern.test(markdown) && "markdown-body--cjk"
  ]
    .filter(Boolean)
    .join(" ");

  useEffect(() => {
    if (hasMath) {
      ensureKatexStylesheet();
    }
  }, [hasMath]);

  const urlTransform = useMemo(
    () => (url: string, key: string) => resolveRemoteMarkdownUrl(url, key, sourceContext),
    [sourceContext]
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
        const normalizedHref = href || undefined;

        if (isFootnoteBackref) {
          delete linkProps["aria-label"];
          delete linkProps.ariaLabel;
        }

        return (
          <a
            {...linkProps}
            href={normalizedHref}
            onClick={(event) => {
              if (normalizedHref && onLinkClick?.(normalizedHref)) {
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
        rehypePlugins={rehypePlugins}
        remarkPlugins={remarkPlugins}
        urlTransform={urlTransform}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  );
});
