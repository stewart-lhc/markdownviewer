import { Fragment, type ReactNode } from "react";
import { LiveSampleCopyButton } from "@/components/landing/live-sample-copy-button";
import {
  parseLightMarkdown,
  type LightBlockNode,
  type LightInlineNode
} from "@/lib/markdown/light-preview";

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
            loading="lazy"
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

function renderHeading(block: Extract<LightBlockNode, { type: "heading" }>, key: string) {
  const shiftedLevel = Math.min(6, block.depth + 1);
  const children = renderInlines(block.inlines, key);
  const isTopTitle = block.depth === 1;
  const className = isTopTitle ? "live-sample-title" : "live-sample-section-title";

  switch (shiftedLevel) {
    case 2:
      return (
        <h2 className={className} id={block.id} key={key}>
          {children}
        </h2>
      );
    case 3:
      return (
        <h3 className={className} id={block.id} key={key}>
          {children}
        </h3>
      );
    case 4:
      return (
        <h4 className={className} id={block.id} key={key}>
          {children}
        </h4>
      );
    case 5:
      return (
        <h5 className={className} id={block.id} key={key}>
          {children}
        </h5>
      );
    default:
      return (
        <h6 className={className} id={block.id} key={key}>
          {children}
        </h6>
      );
  }
}

type LightMarkdownPreviewProps = {
  markdown: string;
  mermaidHint?: string;
};

export function LightMarkdownPreview({
  markdown,
  mermaidHint = "Full SVG in Workspace"
}: LightMarkdownPreviewProps) {
  const blocks = parseLightMarkdown(markdown);

  return (
    <article className="markdown-body markdown-body--compact">
      {blocks.map((block, index) => {
        const key = `block-${index}`;

        switch (block.type) {
          case "heading":
            return renderHeading(block, key);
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
    </article>
  );
}
