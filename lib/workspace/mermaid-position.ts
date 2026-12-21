// Mermaid 9 exposes node IDs and edge endpoints on its SVG but no Markdown
// positions. Keep a local index per rendered SVG, outside the exportable DOM.
type Part = {
  element: Element;
  row: number;
  column: number;
  end: number;
  definition: boolean;
  labelColumn?: number;
};

const cache = new WeakMap<SVGSVGElement, { source: string; parts: Part[] }>();

function indexDiagram(svg: SVGSVGElement, source: string) {
  const previous = cache.get(svg);
  if (previous?.source === source) return previous.parts;
  const lines = source.split("\n");
  const parts: Part[] = [];
  const nodes = new Map<string, Element>();
  for (const node of svg.querySelectorAll("g.node[id]")) {
    const id = /^(?:flowchart|state|classId)-(.+)-\d+$/.exec(node.id)?.[1];
    if (id) nodes.set(id, node);
  }
  const edges = Array.from(svg.querySelectorAll("g.edgePath, .edgePaths > path"));
  const labels = svg.querySelectorAll(".edgeLabels > .edgeLabel");
  const usedEdges = new Set<Element>();
  const skip = /^\s*(?:%%|graph\b|flowchart\b|classDef\b|linkStyle\b|style\b|click\b|direction\b)/i;

  for (const [row, line] of lines.entries()) {
    if (skip.test(line)) continue;
    let from: { id: string; end: number } | undefined;
    // Skip the contents of node labels so a label matching another ID is safe.
    for (const match of line.matchAll(/([\p{L}\p{N}_]+(?:[.-][\p{L}\p{N}_]+)*)(\[[^\]]*\]|\([^)]*\)|\{[^}]*\})?/gu)) {
      const id = match[1];
      const element = nodes.get(id);
      if (!element) continue;
      const column = match.index!;
      const end = column + match[0].length;
      // Put the caret inside an explicit label, so typing edits the visible
      // name rather than changing the ID used by other edges.
      const label = element.textContent?.trim();
      const labelStart = match[2] && label ? match[0].indexOf(label, id.length) : -1;
      parts.push({
        element, row, column, end, definition: !!match[2] || line.trim() === id,
        labelColumn: labelStart >= 0 ? column + labelStart : undefined
      });
      if (from) {
        const between = line.slice(from.end, column);
        const arrow = between.search(/[-=.~]{2}/);
        if (arrow >= 0) {
          const left = from.id;
          const edge = edges.find(e => !usedEdges.has(e) && e.classList.contains("LS-" + left) && e.classList.contains("LE-" + id))
            ?? edges.find(e => !usedEdges.has(e) && !e.getAttribute("class")?.includes("LS-"));
          if (edge) {
            usedEdges.add(edge);
            const start = from.end + arrow;
            parts.push({ element: edge, row, column: start, end: column - 1, definition: false });
            const label = labels[edges.indexOf(edge)];
            if (label?.textContent?.trim()) {
              const pos = between.indexOf(label.textContent.trim());
              const offset = pos < 0 ? start : from.end + pos;
              parts.push({ element: label, row, column: offset, end: offset + label.textContent.trim().length, definition: true });
            }
          }
        }
      }
      from = { id, end };
    }
  }

  // Sequence messages may have identical text. Pair them with their arrows
  // in document order, and map both copies of an actor to its declaration.
  const messages = Array.from(svg.querySelectorAll("text.messageText"));
  const arrows = svg.querySelectorAll(".messageLine0, .messageLine1");
  let messageRow = 0;
  for (const text of svg.querySelectorAll("text")) {
    const label = text.textContent?.trim();
    if (!label || text.closest(".edgeLabel")) continue;
    if (text.closest(".node") && parts.some(part => part.element.contains(text))) continue;
    const message = text.matches(".messageText");
    const actor = text.matches(".actor");
    let row = lines.findIndex((line, index) => !skip.test(line) && line.includes(label) &&
      (message ? index >= messageRow && line.includes(":") : !actor || /^\s*(?:actor|participant)\s/.test(line)));
    if (row < 0 && actor) row = lines.findIndex(line => line.includes(label) && !skip.test(line));
    if (row < 0) continue;
    if (message) messageRow = row + 1;
    const column = lines[row].lastIndexOf(label);
    const part = { element: text.closest("g.node") ?? text, row, column, end: column + label.length, definition: true };
    parts.push(part);
    const shape = message ? arrows[messages.indexOf(text)] : text.previousElementSibling;
    if (shape && (message || shape.matches("rect.actor, rect.note"))) {
      parts.push({ ...part, element: shape, definition: false });
    }
  }
  cache.set(svg, { source, parts });
  return parts;
}

export function diagramSource(svg: SVGSVGElement, source: string, hit: Element) {
  const matches = indexDiagram(svg, source).filter(part => part.element.contains(hit));
  const part = matches.find(part => part.definition) ?? matches[0];
  return part && { element: part.element, row: part.row, column: part.labelColumn ?? part.column };
}

export function diagramElement(svg: SVGSVGElement, source: string, row: number, column: number) {
  const parts = indexDiagram(svg, source).filter(part => part.row === row);
  const underCaret = parts.filter(part => column >= part.column && column <= part.end);
  if (underCaret.length > 1) {
    const exact = underCaret.find(part => part.column === column && part.element.matches(".edgePath, .flowchart-link"));
    if (exact) return exact.element;
  }
  const candidates = underCaret.length ? underCaret : parts;
  return (candidates.find(part => part.definition) ?? candidates.at(-1))?.element;
}
