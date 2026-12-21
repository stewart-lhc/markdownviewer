import { diagramElement, diagramSource } from "@/lib/workspace/mermaid-position";
import { listenForPreviewClicks, previewHit } from "@/lib/workspace/preview-hit";
import { buildMarkdownLineStarts } from "@/lib/workspace/workspace-tabs";
import { fireEvent } from "@testing-library/react";

function diagram(markup: string) {
  const holder = document.createElement("div");
  holder.innerHTML = '<div data-source-start="5"><div class="mermaid-frame" data-sourcepos="1:1-6:4">' +
    '<div class="mermaid-svg-inner"><svg>' + markup + '</svg></div></div></div>';
  return holder.querySelector("svg")!;
}

describe("Mermaid source positions", () => {
  it("distinguishes two nodes on a line, another branch, a repeated reference and the edge label", () => {
    const source = "graph TD\n  A[Start] --> B[Edit]\n  B -->|send| C[Share]\n  B --> D[Export]\n~~~";
    const svg = diagram('<g class="edgePaths"><g class="edgePath LS-B LE-C"><path/></g></g>' +
      '<g class="edgeLabels"><g class="edgeLabel"><text>send</text></g></g>' +
      ["A", "B", "C", "D"].map(id => '<g class="node" id="flowchart-' + id + '-2"><rect/>' +
        (id === "D" ? "<text>Export</text>" : "") + "</g>").join(""));
    const [a, b, c, d] = svg.querySelectorAll(".node");
    expect(diagramElement(svg, source, 1, 5)).toBe(a);
    expect(diagramElement(svg, source, 1, 18)).toBe(b);
    expect(diagramElement(svg, source, 2, 3)).toBe(b);
    expect(diagramElement(svg, source, 2, 6)).toBe(svg.querySelector(".edgePath"));
    expect(diagramElement(svg, source, 2, 10)).toBe(svg.querySelector(".edgeLabel"));
    expect(diagramElement(svg, source, 2, 17)).toBe(c);
    expect(diagramElement(svg, source, 3, 14)).toBe(d);
    expect(diagramSource(svg, source, b.firstElementChild!)?.row).toBe(1);
    expect(diagramSource(svg, source, svg.querySelector("path")!)?.row).toBe(2);
    expect(diagramSource(svg, source, svg)).toBeUndefined();
    const markdown = "before\n\n# Title\n\n~~~mermaid\n" + source;
    const hit = previewHit(d.firstElementChild!, 0, 0, markdown, buildMarkdownLineStarts(markdown));
    expect(hit?.offset).toBe(markdown.indexOf("Export"));
  });

  it("pairs repeated sequence messages with distinct arrows and rows", () => {
    const source = "sequenceDiagram\nparticipant A as Alice\nA->>B: Hi\nB-->>A: Hi\n~~~";
    const svg = diagram('<rect class="actor"/><text class="actor">Alice</text>' +
      '<text class="messageText">Hi</text><line class="messageLine0"/>' +
      '<text class="messageText">Hi</text><line class="messageLine1"/>');
    expect(diagramSource(svg, source, svg.querySelector("rect")!)?.row).toBe(1);
    expect(diagramSource(svg, source, svg.querySelector(".messageLine0")!)?.row).toBe(2);
    expect(diagramSource(svg, source, svg.querySelector(".messageLine1")!)?.row).toBe(3);
    expect(diagramElement(svg, source, 3, 10)).toBe(svg.querySelectorAll("text.messageText")[1]);
  });
});

describe("preview clicks", () => {
  it("resolves the correct source column across line breaks, emphasis and link targets", () => {
    const markdown = "first\n**second** [docs](other.md) final\nthird";
    const holder = document.createElement("div");
    holder.innerHTML = '<p data-sourcepos="1:1-3:6">first<br>\n<strong>second</strong> <a>docs</a> final<br>\nthird</p>';
    const node = holder.querySelector("a")!.nextSibling!;
    const mock = vi.fn(() => ({ offsetNode: node, offset: 3 }));
    const previous = Object.getOwnPropertyDescriptor(document, "caretPositionFromPoint");
    Object.defineProperty(document, "caretPositionFromPoint", { configurable: true, value: mock });
    try {
      const hit = previewHit(holder.querySelector("p")!, 30, 60, markdown, buildMarkdownLineStarts(markdown));
      expect(mock).toHaveBeenCalledWith(30, 60);
      expect(hit?.offset).toBe(markdown.indexOf("final") + 2);
    } finally {
      if (previous) Object.defineProperty(document, "caretPositionFromPoint", previous);
      else Reflect.deleteProperty(document, "caretPositionFromPoint");
    }
  });

  it("keeps the original SVG target under pointer capture and ignores controls, panning and modifiers", () => {
    const preview = document.createElement("div");
    preview.innerHTML = '<button>Copy</button><a href="#docs">Link</a><svg><rect/></svg>';
    const node = preview.querySelector("rect")!;
    const navigate = vi.fn(() => true);
    const stop = listenForPreviewClicks(preview, navigate);
    fireEvent.click(preview.querySelector("button")!);
    fireEvent.click(preview.querySelector("a")!);
    fireEvent.click(node, { ctrlKey: true });
    fireEvent.pointerDown(node, { clientX: 10, clientY: 20 });
    fireEvent.pointerMove(node, { buttons: 1, clientX: 60, clientY: 20 });
    fireEvent.click(preview, { clientX: 60, clientY: 20 });
    expect(navigate).not.toHaveBeenCalled();
    fireEvent.pointerDown(node, { clientX: 10, clientY: 20 });
    fireEvent.click(preview, { clientX: 10, clientY: 20 });
    expect(navigate).toHaveBeenCalledWith(node, 10, 20);
    stop();
    fireEvent.click(node);
    expect(navigate).toHaveBeenCalledTimes(1);
  });
});
