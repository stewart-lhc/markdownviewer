import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import DocumentToMarkdownConverterPage from "@/app/use-cases/document-to-markdown-converter/page";
import AiMarkdownViewerPage from "@/app/use-cases/ai-markdown-viewer/page";
import MarkdownEditorOnlinePage from "@/app/features/markdown-editor-online/page";
import MarkdownMathPreviewPage from "@/app/features/markdown-math-preview/page";
import MermaidMarkdownViewerPage from "@/app/features/mermaid-markdown-viewer/page";
import ReadmeViewerPage from "@/app/use-cases/readme-viewer/page";

describe("seo landing routes", () => {
  it("renders the README viewer route as a focused crawlable page", async () => {
    const dataLayer: unknown[] = [];

    Object.defineProperty(window, "dataLayer", {
      configurable: true,
      value: dataLayer,
      writable: true
    });

    const { container } = render(<ReadmeViewerPage />);

    expect(screen.getByRole("heading", { level: 1, name: "README Viewer Online" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Paste" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "File" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /open sample/i })).toHaveAttribute(
      "href",
      "/workspace?sample=starter&entry=readme-viewer"
    );
    expect(screen.getByRole("textbox", { name: /markdown source url/i })).toBeInTheDocument();
    expect(container.querySelector('input[name="entry"]')).toHaveValue("readme-viewer");
    expect(screen.getByRole("heading", { level: 2, name: "README viewer FAQ" })).toBeInTheDocument();
    expect(screen.getByText(/without uploading it/i)).toBeInTheDocument();
    expect(screen.getByText(/raw GitHub or Gist URL/i)).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);

    await waitFor(() => {
      expect(dataLayer).toContainEqual({
        event: "landing_view",
        locale: "en",
        page: "readme-viewer",
        surface: "seo-landing"
      });
    });

    fireEvent.click(screen.getByRole("button", { name: "File" }));
    expect(dataLayer).toContainEqual({
      event: "source_selected",
      locale: "en",
      source_kind: "file-import",
      surface: "seo-landing"
    });
  });

  it("renders the Mermaid viewer route with diagram-specific FAQ content", () => {
    render(<MermaidMarkdownViewerPage />);

    expect(screen.getByRole("heading", { level: 1, name: "Mermaid Markdown Viewer" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /preview mermaid markdown/i })).toHaveAttribute("href", "/workspace?sample=mermaid&entry=mermaid-markdown-viewer");
    expect(screen.getByText(/Fenced ```mermaid code blocks render directly inside the Markdown preview/i)).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("renders the Markdown Editor Online route with direct import and split-pane FAQ", () => {
    render(<MarkdownEditorOnlinePage />);

    expect(screen.getByRole("heading", { level: 1, name: "Markdown Editor Online" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Paste" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Markdown editor online FAQ" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("renders the document converter route with storage and OCR boundaries", () => {
    render(<DocumentToMarkdownConverterPage />);

    expect(screen.getByRole("heading", { level: 1, name: "Document to Markdown Converter" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /open the converter/i })).toHaveAttribute("href", "/workspace?intent=convert&entry=document-to-markdown-converter");
    expect(screen.getByText(/temporary server file during the request/i)).toBeInTheDocument();
    expect(screen.getByText(/Scanned PDFs and image-only documents need OCR/i)).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("routes the strongest GSC landing pages into focused tasks", () => {
    const { unmount } = render(<MarkdownMathPreviewPage />);

    expect(screen.getByRole("link", { name: /preview markdown with math/i })).toHaveAttribute(
      "href",
      "/workspace?sample=math&entry=markdown-math-preview"
    );

    unmount();
    render(<AiMarkdownViewerPage />);

    expect(screen.getByRole("link", { name: /read ai markdown/i })).toHaveAttribute(
      "href",
      "/workspace?intent=ai&entry=ai-markdown-viewer"
    );
  });
});
