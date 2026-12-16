import { render, screen, within } from "@testing-library/react";
import { LightMarkdownPreview } from "@/components/landing/light-markdown-preview";
import { extractMermaidSteps, parseLightMarkdown, sanitizeMarkdownHref } from "@/lib/markdown/light-preview";

describe("lightweight homepage markdown preview", () => {
  it("shifts markdown headings down by one level to keep a single page h1", () => {
    render(
      <LightMarkdownPreview
        markdown={[
          "# Top Sample Title",
          "",
          "## Second Heading",
          "",
          "###### Deepest Heading"
        ].join("\n")}
      />
    );

    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
    expect(screen.getByRole("heading", { level: 2, name: "Top Sample Title" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: "Second Heading" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 6, name: "Deepest Heading" })).toBeInTheDocument();
  });

  it("renders GFM tables, task lists, code fences, Mermaid flows, and math blocks", () => {
    const sample = [
      "- [x] Done task",
      "- [ ] Pending task",
      "",
      "| Format | Support |",
      "| --- | --- |",
      "| GFM | Ready |",
      "",
      "```ts",
      "const ok = true;",
      "```",
      "",
      "```mermaid",
      "flowchart LR",
      "  A[Edit] --> B[Preview]",
      "```",
      "",
      "Inline math $E = mc^2$",
      "",
      "$$",
      "a^2 + b^2 = c^2",
      "$$"
    ].join("\n");

    const { container } = render(<LightMarkdownPreview markdown={sample} />);

    const checkboxes = screen.getAllByRole("checkbox");
    expect(checkboxes).toHaveLength(2);
    expect(checkboxes[0]).toBeChecked();
    expect(checkboxes[1]).not.toBeChecked();

    const table = screen.getByRole("table");
    expect(within(table).getByText("Format")).toBeInTheDocument();
    expect(within(table).getByText("GFM")).toBeInTheDocument();

    expect(container.querySelector("code.language-ts")).toHaveTextContent("const ok = true;");
    expect(container.querySelector(".mermaid-compact")).toHaveTextContent("Edit");
    expect(container.querySelector(".mermaid-compact")).toHaveTextContent("Preview");
    expect(container.querySelector(".math-inline")).toHaveTextContent("$E = mc^2$");
    expect(container.querySelector(".math-display-block")).toHaveTextContent("a^2 + b^2 = c^2");
  });

  it("sanitizes unsafe link schemes and preserves safe URLs", () => {
    expect(sanitizeMarkdownHref("javascript:alert(1)")).toBeNull();
    expect(sanitizeMarkdownHref("data:text/html,<script>alert(1)</script>")).toBeNull();
    expect(sanitizeMarkdownHref("//evil.example")).toBeNull();
    expect(sanitizeMarkdownHref("https://markdownviewer.run/features")).toBe("https://markdownviewer.run/features");
    expect(sanitizeMarkdownHref("#tables-and-data")).toBe("#tables-and-data");

    const { container } = render(
      <LightMarkdownPreview markdown="[Unsafe](javascript:alert(1)) and [Safe](https://example.com)" />
    );

    expect(container.querySelector('a[href^="javascript:"]')).toBeNull();
    expect(screen.getByRole("link", { name: "Safe" })).toHaveAttribute("href", "https://example.com");
  });

  it("extracts mermaid node labels and parses blocks cleanly", () => {
    expect(extractMermaidSteps("flowchart LR\n  A[Start] --> B[End]")).toEqual(["Start", "End"]);
    const blocks = parseLightMarkdown("> Quoted line\n\n---\n\nNormal paragraph.");
    expect(blocks.map((block) => block.type)).toEqual(["blockquote", "hr", "paragraph"]);
  });
});
