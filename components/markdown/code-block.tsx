"use client";

import { memo, useEffect, useMemo, useState } from "react";
import { createLowlight } from "lowlight";
import bash from "highlight.js/lib/languages/bash";
import javascript from "highlight.js/lib/languages/javascript";
import json from "highlight.js/lib/languages/json";
import python from "highlight.js/lib/languages/python";
import typescript from "highlight.js/lib/languages/typescript";
import xml from "highlight.js/lib/languages/xml";
import yaml from "highlight.js/lib/languages/yaml";
import type { ReactNode } from "react";

type CodeBlockProps = {
  className?: string;
  code: string;
  language: string;
  sourcePosition?: string;
};

const bundled = createLowlight({ bash, javascript, json, python, typescript, xml, yaml });
type Highlighter = typeof bundled;
type HighlightNode = ReturnType<Highlighter["highlight"]>["children"][number];

function renderToken(node: HighlightNode, index: number): ReactNode {
  if (node.type === "text") return node.value;
  if (node.type !== "element") return null;
  const classes = node.properties.className;
  return (
    <span className={Array.isArray(classes) ? classes.join(" ") : undefined} key={index}>
      {node.children.map(renderToken)}
    </span>
  );
}

export const CodeBlock = memo(function CodeBlock({ className, code, language, sourcePosition }: CodeBlockProps) {
  const [extra, setExtra] = useState<Highlighter>();
  const engine = bundled.registered(language) ? bundled : extra;
  useEffect(() => {
    if (engine) return;
    let active = true;
    void import("./extra-code-languages").then(({ highlighter }) => {
      if (active) setExtra(highlighter);
    }).catch(() => undefined);
    return () => { active = false; };
  }, [engine]);

  // Keep highlight work local to the fence, even in single-pass documents
  // with footnotes. Lowlight produces text and span nodes, never raw HTML.
  const children = useMemo(() => {
    const text = code + "\n";
    if (!engine?.registered(language)) return text;
    return engine.highlight(language, text).children.map(renderToken);
  }, [engine, code, language]);
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="code-frame" data-sourcepos={sourcePosition}>
      <div className="code-toolbar">
        <span>{language}</span>
        <button
          aria-label={`Copy ${language} code`}
          className="code-copy"
          onClick={handleCopy}
          type="button"
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre>
        <code className={`hljs ${className ?? ""}`}>{children}</code>
      </pre>
    </div>
  );
});
