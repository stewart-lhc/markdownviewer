import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { OutlinePanel } from "@/components/workspace/outline-panel";
import { enMessages } from "@/lib/i18n/messages-en";
import { extractHeadings } from "@/lib/markdown/extract-headings";
import {
  alignEditorWithBlock, focusTaskSource, followReadingPosition, isReadingJumpActive, jumpToHeading, sourceLineOf
} from "@/lib/workspace/reading-position";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function bounds(element: Element, top: number, height: number) {
  vi.spyOn(element, "getBoundingClientRect").mockReturnValue(new DOMRect(0, top, 360, height));
}

const headings = extractHeadings([
  "# Manual", "## Intro", "### Summary", "## Alpha", "### Summary", "## Beta", "### Summary", "## Final"
].join("\n\n"));
function Reader({ onNavigate }: { onNavigate: (id: string) => void }) {
  const [open, setOpen] = useState(true);
  return (
    <OutlinePanel
      headings={headings}
      documentTitle="Manual"
      messages={enMessages.workspace.preview}
      onClose={() => setOpen(false)}
      onNavigate={onNavigate}
      onToggle={() => setOpen(current => !current)}
      open={open}
    />
  );
}

describe("Reader outline", () => {
  it("shows the root once, filters subheadings, and dismisses on unpinned navigation", async () => {
    const onNavigate = vi.fn();
    const user = userEvent.setup();
    render(<Reader onNavigate={onNavigate} />);
    expect(screen.getAllByText("Manual")).toHaveLength(1);
    expect(screen.getAllByText("Summary")).toHaveLength(3);
    await user.click(screen.getByRole("button", { name: "Top levels" }));
    expect(screen.queryByText("Summary")).not.toBeInTheDocument();
    await user.type(screen.getByRole("searchbox"), "BeTa{Enter}");
    expect(onNavigate).toHaveBeenCalledWith("beta");
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Contents" }));
    expect(screen.getByRole("searchbox")).toHaveValue("");
    expect(screen.getByRole("button", { name: "Beta" })).toHaveAttribute("aria-current", "location");
  });

  it("keeps a pinned panel across section changes until explicitly dismissed", async () => {
    const user = userEvent.setup();
    render(<Reader onNavigate={vi.fn()} />);
    const panel = screen.getByRole("complementary");
    await user.click(within(panel).getByRole("button", { name: "Pin outline" }));
    await user.click(within(panel).getByText("Alpha"));
    await user.click(within(panel).getByText("Beta"));
    expect(within(panel).getByText("Beta")).toHaveAttribute("aria-current", "location");
    await user.keyboard("{Escape}");
    expect(screen.getByRole("button", { name: "Contents" })).toHaveFocus();
  });
});

describe("Source-aware reading position", () => {
  it("selects exactly one task marker in nested Markdown without altering its text", () => {
    const markdown = "# Header\n\n- [x] first\n  - [ ] second [link](path)\n";
    render(<textarea aria-label="Raw" defaultValue={markdown} />);
    const editor = screen.getByRole<HTMLTextAreaElement>("textbox");
    focusTaskSource(editor, 4);
    expect(editor).toHaveFocus();
    expect(editor.selectionStart).toBe(markdown.indexOf("[ ]") + 1);
    expect(editor.selectionEnd).toBe(editor.selectionStart + 1);
    expect(editor).toHaveValue(markdown);
    focusTaskSource(editor, 3);
    expect(editor.value.slice(editor.selectionStart, editor.selectionEnd)).toBe("x");
  });

  it("resolves chunk-relative line numbers when positioning the editor", () => {
    render(<><textarea aria-label="Raw" defaultValue={"1\n2\n3\n4\n## Fifth"} />
      <div data-source-start="4"><h2 data-sourcepos="2:1-2:9">Fifth</h2></div></>);
    const editor = screen.getByRole<HTMLTextAreaElement>("textbox");
    const target = screen.getByRole("heading");
    expect(sourceLineOf(target)).toBe(5);
    Object.defineProperty(editor, "clientHeight", { configurable: true, value: 120 });
    vi.spyOn(Range.prototype, "getBoundingClientRect").mockImplementation(function(this: Range) {
      expect(this.collapsed).toBe(true);
      expect(this.startContainer.textContent?.slice(0, this.startOffset)).toBe("1\n2\n3\n4\n");
      expect(this.startContainer.textContent?.slice(this.startOffset)).toContain("## Fifth");
      return new DOMRect(8, 90, 0, 18);
    });
    const setTop = vi.fn();
    alignEditorWithBlock(editor, target, setTop);
    expect(setTop).toHaveBeenCalledWith(editor, 78);
    expect(editor).not.toHaveFocus();
  });

  it("corrects a late layout change once and stops as soon as the reader scrolls", () => {
    vi.useFakeTimers();
    render(<section data-testid="doc"><h2>Target</h2></section>);
    const doc = screen.getByTestId("doc");
    const target = screen.getByRole("heading");
    const setTop = vi.fn();
    bounds(doc, 100, 550);
    bounds(target, 510, 40);
    jumpToHeading(doc, target, null, setTop);
    expect(isReadingJumpActive(doc)).toBe(true);
    bounds(target, 560, 40);
    vi.advanceTimersByTime(180);
    expect(setTop).toHaveBeenLastCalledWith(doc, 448);
    expect(isReadingJumpActive(doc)).toBe(false);
    jumpToHeading(doc, target, null, setTop);
    fireEvent.wheel(doc);
    setTop.mockClear();
    vi.advanceTimersByTime(180);
    expect(isReadingJumpActive(doc)).toBe(false);
    expect(setTop).not.toHaveBeenCalled();
  });

  it("preserves progress inside the top paragraph when immersive wrapping changes", () => {
    vi.useFakeTimers();
    render(<>{["split", "full"].map(id => (
      <section key={id} data-testid={id}>
        <div className="markdown-body">
          <p data-sourcepos="1:1-1:14">First</p>
          <p data-sourcepos="3:1-3:20">Anchored paragraph</p>
        </div>
      </section>
    ))}</>);
    const from = screen.getByTestId("split");
    const to = screen.getByTestId("full");
    from.scrollTop = 240;
    bounds(from, 100, 600);
    bounds(to, 0, 750);
    bounds(within(from).getByText("First"), -120, 100);
    bounds(within(from).getByText("Anchored paragraph"), 0, 400);
    const target = within(to).getByText("Anchored paragraph");
    bounds(target, 140, 200);
    const setTop = vi.fn((node: HTMLElement, top: number) => { node.scrollTop = top; });
    expect(followReadingPosition(from, to, setTop)).toBe(target);
    expect(setTop).toHaveBeenCalledWith(to, 190);
    bounds(target, -30, 200);
    vi.advanceTimersByTime(50);
    expect(setTop).toHaveBeenLastCalledWith(to, 210);
    expect(isReadingJumpActive(to)).toBe(false);
    to.scrollTop = 0;
    expect(followReadingPosition(to, from, setTop)).toBe(within(from).getByText("First"));
    expect(from.scrollTop).toBe(0);
  });
});
