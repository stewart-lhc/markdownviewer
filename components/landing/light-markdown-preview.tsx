import { Fragment, memo, useMemo, type ReactNode } from "react";
import { LiveSampleCopyButton } from "@/components/landing/live-sample-copy-button";
import { useChunkKeys } from "@/lib/markdown/use-chunk-keys";
import { chunkMarkdown, type MarkdownChunk } from "@/lib/markdown/split-markdown";
import {
  parseLightMarkdown,
  type LightBlockNode,
  type LightInlineNode
} from "@/lib/markdown/light-preview";

// Unchanged chunks survive edits even when the document exceeds the LRU.
const parsedByChunk = new WeakMap<MarkdownChunk, LightBlockNode[]>();
const maxLightChunkCacheEntries = 256;
const maxLightChunkCachedChars = 32_768;
const lightChunkAstCache = new Map<string, LightBlockNode[]>();

function parseLightMarkdownChunkCached(chunkText: string): LightBlockNode[] {
  const cached = lightChunkAstCache.get(chunkText);
  if (cached) {
    lightChunkAstCache.delete(chunkText);
    lightChunkAstCache.set(chunkText, cached);
    return cached;
  }

  const parsed = parseLightMarkdown(chunkText);

  if (chunkText.length <= maxLightChunkCachedChars) {
    if (lightChunkAstCache.size >= maxLightChunkCacheEntries) {
      const oldestKey = lightChunkAstCache.keys().next().value;
      if (oldestKey !== undefined) {
        lightChunkAstCache.delete(oldestKey);
      }
    }
    lightChunkAstCache.set(chunkText, parsed);
  }

  return parsed;
}

function getInlinePlainText(nodes: LightInlineNode[]): string {
  let out = "";
  for (let i = 0; i < nodes.length; i += 1) {
    const node = nodes[i];
    switch (node.type) {
      case "text":
      case "code":
      case "math":
        out += node.value;
        break;
      case "image":
        out += node.alt;
        break;
      case "strong":
      case "em":
      case "strongEm":
      case "del":
      case "link":
        out += getInlinePlainText(node.children);
        break;
    }
  }
  return out;
}

function getLightHeadingBaseSlug(block: Extract<LightBlockNode, { type: "heading" }>): string {
  const slug = getInlinePlainText(block.inlines)
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  return slug || "section";
}

function renderInlines(nodes: LightInlineNode[], keyPrefix: string): ReactNode[] {
  return nodes.map((node, index) => {
    const key = `${keyPrefix}-${index}`;

    switch (node.type) {
      case "text":
        return <Fragment key={key}>{node.value}</Fragment>;
      case "code":
        return <code key={key}>{node.value}</code>;
      case "math":
        return (
          <code className="math-inline" key={key}>
            ${node.value}$
          </code>
        );
      case "strong":
        return <strong key={key}>{renderInlines(node.children, key)}</strong>;
      case "em":
        return <em key={key}>{renderInlines(node.children, key)}</em>;
      case "strongEm":
        return (
          <strong key={key}>
            <em>{renderInlines(node.children, key)}</em>
          </strong>
        );
      case "del":
        return <del key={key}>{renderInlines(node.children, key)}</del>;
      case "image":
        return (
          <img
            alt={node.alt}
            className="light-preview-inline-image"
            decoding="async"
            key={key}
            loading={node.src === "/alps.webp" ? "eager" : "lazy"}
            src={node.src}
          />
        );
      case "link": {
        const isExternal = node.href.startsWith("http://") || node.href.startsWith("https://");
        return (
          <a
            href={node.href}
            key={key}
            rel={isExternal ? "noopener noreferrer nofollow" : undefined}
            target={isExternal ? "_blank" : undefined}
          >
            {renderInlines(node.children, key)}
          </a>
        );
      }
    }
  });
}

function renderHeading(
  block: Extract<LightBlockNode, { type: "heading" }>,
  headingId: string,
  key: string
) {
  const shiftedLevel = Math.min(6, block.depth + 1);
  const children = renderInlines(block.inlines, key);
  const isTopTitle = block.depth === 1;
  const className = isTopTitle ? "live-sample-title" : "live-sample-section-title";

  switch (shiftedLevel) {
    case 2:
      return (
        <h2 className={className} id={headingId} key={key}>
          {children}
        </h2>
      );
    case 3:
      return (
        <h3 className={className} id={headingId} key={key}>
          {children}
        </h3>
      );
    case 4:
      return (
        <h4 className={className} id={headingId} key={key}>
          {children}
        </h4>
      );
    case 5:
      return (
        <h5 className={className} id={headingId} key={key}>
          {children}
        </h5>
      );
    default:
      return (
        <h6 className={className} id={headingId} key={key}>
          {children}
        </h6>
      );
  }
}

type LightMarkdownChunkProps = {
  blocks: LightBlockNode[];
  chunkKey: string;
  headingIdsKey?: string;
  mermaidHint: string;
  grouped: boolean;
};

const LightMarkdownChunk = memo(function LightMarkdownChunk({
  blocks,
  chunkKey,
  grouped,
  headingIdsKey,
  mermaidHint
}: LightMarkdownChunkProps) {
  const headingOverrides = headingIdsKey !== undefined ? headingIdsKey.split("\0") : undefined;
  let headingIndex = 0;

  const content = (
    <>
      {blocks.map((block, index) => {
        const key = `${chunkKey}-block-${index}`;

        switch (block.type) {
          case "heading": {
            const headingId =
              headingOverrides && headingIndex < headingOverrides.length
                ? headingOverrides[headingIndex++]
                : block.id;
            return renderHeading(block, headingId, key);
          }
          case "paragraph":
            return <p key={key}>{renderInlines(block.inlines, key)}</p>;
          case "hr":
            return <hr key={key} />;
          case "blockquote":
            return (
              <blockquote key={key}>
                {block.paragraphs.map((para, pIndex) => (
                  <p key={`${key}-p-${pIndex}`}>{renderInlines(para, `${key}-p-${pIndex}`)}</p>
                ))}
              </blockquote>
            );
          case "list": {
            const ListTag = block.ordered ? "ol" : "ul";
            return (
              <ListTag key={key}>
                {block.items.map((item, itemIndex) => (
                  <li
                    className={item.checked !== undefined ? "task-list-item" : undefined}
                    key={`${key}-li-${itemIndex}`}
                  >
                    {item.checked !== undefined ? (
                      <input
                        aria-label={item.checked ? "Completed task" : "Incomplete task"}
                        checked={item.checked}
                        disabled
                        readOnly
                        type="checkbox"
                      />
                    ) : null}
                    <span>{renderInlines(item.inlines, `${key}-li-${itemIndex}`)}</span>
                  </li>
                ))}
              </ListTag>
            );
          }
          case "table":
            return (
              <div className="light-preview-table-wrap" key={key}>
                <table>
                  <thead>
                    <tr>
                      {block.headers.map((header, hIndex) => (
                        <th key={`${key}-th-${hIndex}`} scope="col">
                          {renderInlines(header, `${key}-th-${hIndex}`)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, rIndex) => (
                      <tr key={`${key}-tr-${rIndex}`}>
                        {row.map((cell, cIndex) => (
                          <td key={`${key}-td-${rIndex}-${cIndex}`}>
                            {renderInlines(cell, `${key}-td-${rIndex}-${cIndex}`)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case "code":
            return (
              <div className="code-frame" key={key}>
                <div className="code-toolbar">
                  <span>{block.language}</span>
                  <LiveSampleCopyButton code={block.value} language={block.language} />
                </div>
                <pre>
                  <code className={`language-${block.language}`}>{block.value}</code>
                </pre>
              </div>
            );
          case "mermaid":
            return (
              <div aria-label="Diagram flow" className="mermaid-compact" key={key}>
                <div className="mermaid-compact-head">
                  <span className="mermaid-compact-label">Mermaid preview</span>
                  <span className="mermaid-compact-badge">{mermaidHint}</span>
                </div>
                {block.steps.length > 0 ? (
                  <div className="mermaid-compact-steps">
                    {block.steps.map((step, sIndex) => (
                      <div className="mermaid-compact-step" key={`${key}-step-${sIndex}`}>
                        <span>{step}</span>
                        {sIndex < block.steps.length - 1 ? (
                          <span aria-hidden="true" className="mermaid-compact-arrow">
                            {"->"}
                          </span>
                        ) : null}
                      </div>
                    ))}
                  </div>
                ) : (
                  <pre className="mermaid-compact-source">
                    <code>{block.value}</code>
                  </pre>
                )}
              </div>
            );
          case "math":
            return (
              <div className="math-display-block" key={key}>
                <code>{`$$\n${block.value}\n$$`}</code>
              </div>
            );
        }
      })}
    </>
  );
  return grouped ? <div className="light-preview-chunk">{content}</div> : content;
});

type LightMarkdownPreviewProps = {
  markdown: string;
  mermaidHint?: string;
};

export const LightMarkdownPreview = memo(function LightMarkdownPreview({
  markdown,
  mermaidHint = "Full SVG in Workspace"
}: LightMarkdownPreviewProps) {
  const chunks = useMemo(() => chunkMarkdown(markdown), [markdown]);
  const keys = useChunkKeys(chunks);
  const renderedChunks = useMemo(() => {
    const usedHeadingIds = new Map<string, number>();

    return chunks.map((chunk) => {
      let blocks = parsedByChunk.get(chunk);
      if (!blocks) {
        blocks = parseLightMarkdownChunkCached(chunk.markdown);
        parsedByChunk.set(chunk, blocks);
      }
      const headingIds: string[] = [];

      for (let i = 0; i < blocks.length; i += 1) {
        const block = blocks[i];
        if (block.type === "heading") {
          const baseSlug = getLightHeadingBaseSlug(block);
          const count = usedHeadingIds.get(baseSlug) ?? 0;
          usedHeadingIds.set(baseSlug, count + 1);
          headingIds.push(count === 0 ? baseSlug : `${baseSlug}-${count}`);
        }
      }

      return {
        blocks,
        headingIdsKey: headingIds.length > 0 ? headingIds.join("\0") : undefined
      };
    });
  }, [chunks]);

  return (
    <article className="markdown-body markdown-body--compact">
      {renderedChunks.map((chunk, index) => (
        <LightMarkdownChunk
          blocks={chunk.blocks}
          chunkKey={`c-${keys[index]}`}
          grouped={chunks.length > 24}
          headingIdsKey={chunk.headingIdsKey}
          key={keys[index]}
          mermaidHint={mermaidHint}
        />
      ))}
    </article>
  );
});
