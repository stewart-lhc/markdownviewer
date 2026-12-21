import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, vi } from "vitest";
import { MarkdownRenderer } from "@/components/markdown/markdown-renderer";

const mermaidMock = vi.hoisted(() => ({
  initialize: vi.fn(),
  render: vi.fn()
}));

vi.mock("mermaid", () => ({
  default: mermaidMock
}));

const source = `
# Demo

\`\`\`ts
console.log("hello")
\`\`\`

| Name | Value |
| --- | --- |
| Theme | Editorial |

\`\`\`mermaid
graph TD
  A[Start] --> B[Finish]
\`\`\`

Inline math $a^2 + b^2 = c^2$
`;

afterEach(() => {
  cleanup();
  document.head.querySelector('link[data-markdownviewer-katex="true"]')?.remove();
  delete document.documentElement.dataset.theme;
  mermaidMock.initialize.mockReset();
  mermaidMock.render.mockReset();
});

describe("MarkdownRenderer", () => {
  it("renders technical markdown content", () => {
    const { container } = render(<MarkdownRenderer markdown={source} />);

    expect(screen.getByRole("heading", { level: 1, name: "Demo" })).toBeInTheDocument();
    expect(container.querySelector(".code-frame code")?.textContent).toContain('console.log("hello")');
    expect(screen.getByRole("button", { name: /copy ts code/i })).toBeInTheDocument();
    expect(screen.getByText("Theme")).toBeInTheDocument();
    expect(screen.getByText(/mermaid diagram/i)).toBeInTheDocument();
  });

  it("supports a compact presentation variant for embedded previews", () => {
    const { container } = render(<MarkdownRenderer markdown="# Compact demo" variant="compact" />);

    expect(container.querySelector(".markdown-body--compact")).toBeInTheDocument();
  });

  it("marks CJK documents for roomier reading typography", () => {
    const { container } = render(<MarkdownRenderer markdown="# 中文报告\n\n这是一段中文正文。" />);

    expect(container.querySelector(".markdown-body--cjk")).toBeInTheDocument();
  });

  it("exposes source positions on rendered blocks for split-view syncing", () => {
    const { container } = render(<MarkdownRenderer markdown={"# Demo\n\nA paragraph"} />);
    const heading = container.querySelector("h1[data-sourcepos]");
    const paragraph = container.querySelector("p[data-sourcepos]");

    expect(heading).toBeInTheDocument();
    expect(heading).toHaveAttribute("data-sourcepos", expect.stringContaining("1:"));
    expect(paragraph).toBeInTheDocument();
    expect(paragraph).toHaveAttribute("data-sourcepos", expect.stringContaining("3:"));
  });

  it("wraps rendered tables in a keyboard-scrollable horizontal container", () => {
    render(<MarkdownRenderer markdown={"| Product | Signal | Long English note |\n| --- | --- | --- |\n| A | B | orchestrator planner reliability |"} />);

    const table = screen.getByRole("table");
    const scroller = table.closest(".markdown-table-scroll");

    expect(table).toHaveAccessibleName(/markdown table: product signal/i);
    expect(scroller).toBeInTheDocument();
    expect(scroller).toHaveAttribute("tabindex", "0");
    expect(scroller).toHaveAttribute("data-sourcepos", expect.stringContaining("1:"));
  });

  it("indicates columns off screen and lets a keyboard user reach the last one", async () => {
    const user = userEvent.setup();
    render(<MarkdownRenderer locale="zh-CN" markdown={"| A | B |\n| --- | --- |\n| 1 | 2 |"} />);
    const region = screen.getByRole("table").closest<HTMLElement>(".markdown-table-scroll")!;
    Object.defineProperties(region, { clientWidth: { value: 320 }, scrollWidth: { value: 720 } });
    region.dispatchEvent(new Event("scroll"));
    expect(region).toHaveAttribute("data-more-columns");
    expect(region).toHaveAttribute("data-more-label", "横滑查看更多 →");
    region.focus();
    await user.keyboard("{ArrowRight}");
    expect(region.scrollLeft).toBe(80);
    await user.keyboard("{End}");
    expect(region.scrollLeft).toBe(400);
    region.dispatchEvent(new Event("scroll"));
    expect(region).not.toHaveAttribute("data-more-columns");
    await user.keyboard("{Home}");
    expect(region.scrollLeft).toBe(0);
  });

  it("shows a simplified mermaid summary in compact previews", () => {
    render(<MarkdownRenderer markdown={"```mermaid\ngraph TD\n  A[Paste] --> B[Preview]\n  B --> C[Share]\n```"} variant="compact" />);

    expect(screen.getByText("Diagram flow")).toBeInTheDocument();
    expect(screen.getByText("Paste")).toBeInTheDocument();
    expect(screen.getByText("Preview")).toBeInTheDocument();
    expect(screen.getByText("Share")).toBeInTheDocument();
    expect(screen.queryByText(/rendered/i)).not.toBeInTheDocument();
  });

  it("renders mermaid diagrams through the legacy callback API", async () => {
    const user = userEvent.setup();
    const bindFunctions = vi.fn();
    mermaidMock.render.mockImplementation((_id, _chart, callback) => {
      callback('<svg data-testid="rendered-mermaid" viewBox="0 0 100 40"><text>Flow</text></svg>', bindFunctions);
      return undefined;
    });

    const { container } = render(
      <MarkdownRenderer markdown={"```mermaid\ngraph TD\n  A[Start] --> B[Finish]\n```"} />
    );

    await user.click(screen.getByRole("button", { name: /^render$/i }));

    await waitFor(() => {
      expect(screen.getByText(/rendered/i)).toBeInTheDocument();
      expect(screen.getByTestId("rendered-mermaid")).toBeInTheDocument();
    });
    expect(screen.getByTestId("rendered-mermaid")).toHaveAttribute("height", "40");
    expect(screen.getByTestId("rendered-mermaid")).toHaveAttribute("preserveAspectRatio", "xMidYMid meet");
    expect(screen.getByTestId("rendered-mermaid")).toHaveAttribute("width", "100");
    expect(screen.getByRole("button", { name: /zoom in mermaid diagram/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /zoom out mermaid diagram/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /fit mermaid diagram/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /open large mermaid viewer/i })).toBeInTheDocument();
    expect(mermaidMock.initialize).toHaveBeenCalledWith(
      expect.objectContaining({
        darkMode: false,
        flowchart: expect.objectContaining({
          htmlLabels: false,
          useMaxWidth: false
        }),
        securityLevel: "strict",
        startOnLoad: false,
        theme: "neutral"
      })
    );
    expect(mermaidMock.render).toHaveBeenCalledWith(
      expect.stringMatching(/^mermaid-/),
      expect.stringContaining("A[Start] --> B[Finish]"),
      expect.any(Function),
      expect.any(HTMLElement)
    );
    expect(bindFunctions).toHaveBeenCalledWith(container.querySelector(".mermaid-svg-inner"));

    await user.click(screen.getByRole("button", { name: /open large mermaid viewer/i }));

    expect(screen.getByRole("dialog", { name: /large mermaid viewer/i })).toBeInTheDocument();
  });

  it("renders mermaid diagrams with the dark Mermaid theme in dark workspace templates", async () => {
    const user = userEvent.setup();

    document.documentElement.dataset.theme = "terminal";
    mermaidMock.render.mockImplementation((_id, _chart, callback) => {
      callback('<svg data-testid="dark-mermaid" viewBox="0 0 120 50"><text>Dark flow</text></svg>');
      return undefined;
    });

    render(
      <MarkdownRenderer markdown={"```mermaid\ngraph TD\n  DarkStart[Dark start] --> DarkEnd[Dark end]\n```"} />
    );

    await user.click(screen.getByRole("button", { name: /^render$/i }));

    await waitFor(() => {
      expect(screen.getByTestId("dark-mermaid")).toBeInTheDocument();
    });
    expect(mermaidMock.initialize).toHaveBeenCalledWith(
      expect.objectContaining({
        darkMode: true,
        theme: "dark"
      })
    );
  });

  it("keeps a rendered mermaid diagram available across preview remounts", async () => {
    const user = userEvent.setup();
    const markdown = "```mermaid\ngraph TD\n  CacheStart[Cache start] --> CacheEnd[Cache end]\n```";
    mermaidMock.render.mockImplementation((_id, _chart, callback) => {
      callback('<svg data-testid="cached-mermaid" viewBox="0 0 100 40"><text>Cached</text></svg>');
      return undefined;
    });

    const firstRender = render(<MarkdownRenderer markdown={markdown} />);

    await user.click(screen.getByRole("button", { name: /^render$/i }));

    await waitFor(() => {
      expect(screen.getByTestId("cached-mermaid")).toBeInTheDocument();
    });
    expect(mermaidMock.render).toHaveBeenCalledTimes(1);

    firstRender.unmount();
    mermaidMock.render.mockClear();
    render(<MarkdownRenderer markdown={markdown} />);

    expect(screen.getByText(/rendered/i)).toBeInTheDocument();
    expect(screen.getByTestId("cached-mermaid")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^render$/i })).not.toBeInTheDocument();
    expect(mermaidMock.render).not.toHaveBeenCalled();
  });

  it("keeps syntax-highlighted markup inside fenced code blocks", () => {
    const { container } = render(
      <MarkdownRenderer
        markdown={"```ts\nconst answer = 42;\nconsole.log(answer)\n```"}
      />
    );

    expect(container.querySelector(".code-frame .hljs")).toBeInTheDocument();
    expect(container.querySelector(".code-frame .hljs-keyword")).toBeInTheDocument();
    expect(container.querySelector(".code-frame .hljs-number")).toBeInTheDocument();
  });

  it("loads additional grammars without treating user code as markup", async () => {
    const source = "```rust\nfn main() { println!(\"<img src=x>\"); }\n```";
    const { container } = render(<MarkdownRenderer markdown={source} />);
    const code = container.querySelector(".code-frame code");
    expect(code).toHaveTextContent("<img src=x>");
    await waitFor(() => expect(code?.querySelector(".hljs-keyword")).toHaveTextContent("fn"));
    expect(code?.querySelector("img")).toBeNull();
  });

  it("keeps GFM links, hard breaks and markup out of the plain paragraph path", () => {
    const { container, rerender } = render(<MarkdownRenderer markdown={"一段文字。\n\nPlain prose."} />);
    expect(container.querySelectorAll("p")[1]).toHaveAttribute("data-sourcepos", "3:1-3:13");
    rerender(<MarkdownRenderer markdown={"Visit www.example.org\nNext **line**"} />);
    expect(container.querySelector("a")).toHaveAttribute("href", "http://www.example.org");
    expect(container.querySelector("br")).toBeInTheDocument();
    expect(container.querySelector("strong")).toHaveTextContent("line");
  });

  it("renders adjacent formulas on initial load and on cache hits", async () => {
    const { container, rerender } = render(<MarkdownRenderer markdown="First $x$ and $y$." />);
    await waitFor(() => expect(container.querySelectorAll(".katex")).toHaveLength(2));
    rerender(<MarkdownRenderer markdown="Second $x$ and $y$." />);
    expect(container.querySelectorAll(".katex")).toHaveLength(2);
  });

  it("keeps each display formula's own source range when reusing cached KaTeX markup", async () => {
    const formula = "$$\n\\int_0^1 x^2 dx = \\frac{1}{3}\n$$";
    const { container, rerender } = render(<MarkdownRenderer markdown={formula + "\n\n" + formula} />);
    await waitFor(() => expect(container.querySelectorAll(".katex-display")).toHaveLength(2));
    const positions = () => Array.from(container.querySelectorAll(".katex-display"), el => el.getAttribute("data-sourcepos"));
    expect(positions()).toEqual(["1:1-3:3", "5:1-7:3"]);
    rerender(<MarkdownRenderer markdown={"行内公式 $E = mc^2$。\n\n" + formula} />);
    expect(positions()).toEqual(["3:1-5:3"]);
    expect(container.querySelector("p .katex")).not.toHaveAttribute("data-sourcepos");
  });

  it("adds stable dimensions to known sample images", () => {
    render(<MarkdownRenderer markdown="![Workspace preview placeholder](/sample-markdown-preview.svg)" />);

    const image = screen.getByRole("img", { name: "Workspace preview placeholder" });

    expect(image).toHaveAttribute("width", "960");
    expect(image).toHaveAttribute("height", "360");
    expect(image).toHaveAttribute("loading", "eager");
    expect(image).toHaveAttribute("fetchpriority", "high");
    expect(image).toHaveAttribute("decoding", "async");
  });

  it("uses accessible text links for heading anchors", () => {
    render(<MarkdownRenderer markdown="# Accessible heading" />);

    expect(screen.getByRole("link", { name: "Accessible heading" })).toHaveAttribute("href", "#accessible-heading");
  });

  it("resolves remote relative links and images without reviving unsafe URLs", () => {
    render(
      <MarkdownRenderer
        markdown={"[API](../api.md#auth)\n\n![Shot](./images/shot.png)\n\n[Unsafe](javascript:alert(1))"}
        sourceContext={{
          kind: "github",
          owner: "acme",
          repo: "docs",
          ref: "main",
          path: "guides/README.md"
        }}
      />
    );

    expect(screen.getByRole("link", { name: "API" })).toHaveAttribute(
      "href",
      "https://github.com/acme/docs/blob/main/api.md#auth"
    );
    expect(screen.getByRole("img", { name: "Shot" })).toHaveAttribute(
      "src",
      "https://raw.githubusercontent.com/acme/docs/main/guides/images/shot.png"
    );
    expect(screen.getByText("Unsafe").closest("a")).toHaveAttribute("href", "");
  });

  it("labels rendered task list checkboxes", () => {
    render(<MarkdownRenderer markdown={"- [x] Done\n- [ ] Later"} />);

    expect(screen.getByRole("checkbox", { name: "Completed task" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Incomplete task" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Incomplete task" })).toHaveAttribute("aria-readonly", "true");
    expect(screen.queryByRole("button", { name: "Edit in source" })).not.toBeInTheDocument();
  });

  it("jumps to the exact task source line even in a grouped preview", async () => {
    const user = userEvent.setup();
    const navigate = vi.fn();
    const chapters = Array.from({ length: 20 }, (_, index) => "## Chapter " + index + "\n\nBody line.\n\n").join("");
    const { container } = render(
      <MarkdownRenderer markdown={chapters + "- [x] first\n  - [ ] second"} onTaskSource={navigate} locale="zh-CN" />
    );
    expect(container.querySelector("[data-source-start]")).toBeInTheDocument();
    const buttons = screen.getAllByRole("button", { name: "定位到源码" });
    await user.click(buttons[1]);
    expect(navigate).toHaveBeenCalledWith(82);
    expect(screen.getByRole("checkbox", { name: "未完成" })).toHaveAttribute("aria-checked", "false");
  });

  it("loads KaTeX styles only when math is present", () => {
    render(<MarkdownRenderer markdown="Inline math $a^2 + b^2 = c^2$" />);

    expect(document.head.querySelector('link[data-markdownviewer-katex="true"]')).toHaveAttribute(
      "href",
      "/katex/katex.min.css"
    );
  });
});
