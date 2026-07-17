import { StrictMode } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import GithubFlavoredMarkdownViewerPage from "@/app/features/github-flavored-markdown-viewer/page";
import MarkdownMathPreviewPage from "@/app/features/markdown-math-preview/page";
import MermaidMarkdownViewerPage from "@/app/features/mermaid-markdown-viewer/page";
import AiMarkdownViewerPage from "@/app/use-cases/ai-markdown-viewer/page";
import DocumentToMarkdownConverterPage from "@/app/use-cases/document-to-markdown-converter/page";
import MarkdownFileViewerOnlinePage from "@/app/use-cases/markdown-file-viewer-online/page";
import ReadmeViewerPage from "@/app/use-cases/readme-viewer/page";
import { SeoLandingAnalytics } from "@/components/seo/seo-landing-analytics";

const seoRoutes = [
  ["readme-viewer", ReadmeViewerPage],
  ["github-flavored-markdown-viewer", GithubFlavoredMarkdownViewerPage],
  ["mermaid-markdown-viewer", MermaidMarkdownViewerPage],
  ["markdown-math-preview", MarkdownMathPreviewPage],
  ["ai-markdown-viewer", AiMarkdownViewerPage],
  ["markdown-file-viewer-online", MarkdownFileViewerOnlinePage],
  ["document-to-markdown-converter", DocumentToMarkdownConverterPage]
] as const;

function landingViewsFor(dataLayer: unknown[], entryPoint: string) {
  return dataLayer.filter(
    (entry) =>
      typeof entry === "object" &&
      entry !== null &&
      "event" in entry &&
      entry.event === "landing_view" &&
      "entry_point" in entry &&
      entry.entry_point === entryPoint
  );
}

describe("seo landing routes", () => {
  it("records a new landing view when the same analytics instance changes entry point", async () => {
    const dataLayer: unknown[] = [];

    Object.defineProperty(window, "dataLayer", {
      configurable: true,
      value: dataLayer,
      writable: true
    });

    const { rerender } = render(
      <StrictMode>
        <SeoLandingAnalytics entryPoint="readme-viewer" />
      </StrictMode>
    );

    await waitFor(() => {
      expect(landingViewsFor(dataLayer, "readme-viewer")).toHaveLength(1);
    });

    rerender(
      <StrictMode>
        <SeoLandingAnalytics entryPoint="readme-viewer" />
      </StrictMode>
    );
    expect(landingViewsFor(dataLayer, "readme-viewer")).toHaveLength(1);

    rerender(
      <StrictMode>
        <SeoLandingAnalytics entryPoint="mermaid-markdown-viewer" />
      </StrictMode>
    );

    await waitFor(() => {
      expect(landingViewsFor(dataLayer, "mermaid-markdown-viewer")).toHaveLength(1);
    });
    expect(landingViewsFor(dataLayer, "readme-viewer")).toHaveLength(1);
  });

  it.each(seoRoutes)(
    "records exactly one landing view for %s in React StrictMode",
    async (entryPoint, Page) => {
      const dataLayer: unknown[] = [];

      Object.defineProperty(window, "dataLayer", {
        configurable: true,
        value: dataLayer,
        writable: true
      });

      render(
        <StrictMode>
          <Page />
        </StrictMode>
      );

      await waitFor(() => {
        expect(landingViewsFor(dataLayer, entryPoint)).toHaveLength(1);
      });
      expect(landingViewsFor(dataLayer, entryPoint)).toEqual([
        {
          event: "landing_view",
          entry_point: entryPoint,
          locale: "en",
          page: entryPoint,
          surface: "seo-landing"
        }
      ]);
    }
  );

  it("renders the README viewer route as a focused crawlable page", async () => {
    const dataLayer: unknown[] = [];

    Object.defineProperty(window, "dataLayer", {
      configurable: true,
      value: dataLayer,
      writable: true
    });

    const { container } = render(
      <StrictMode>
        <ReadmeViewerPage />
      </StrictMode>
    );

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
    expect(screen.getByText(/raw GitHub README URL/i)).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);

    await waitFor(() => {
      expect(landingViewsFor(dataLayer, "readme-viewer")).toEqual([
        {
          event: "landing_view",
          entry_point: "readme-viewer",
          locale: "en",
          page: "readme-viewer",
          surface: "seo-landing"
        }
      ]);
    });

    fireEvent.click(screen.getByRole("button", { name: "File" }));
    expect(dataLayer).toContainEqual({
      event: "source_selected",
      entry_point: "readme-viewer",
      locale: "en",
      source_kind: "file-import",
      surface: "seo-landing"
    });
  });

  it("renders the Mermaid viewer route with diagram-specific FAQ content", () => {
    render(<MermaidMarkdownViewerPage />);

    expect(screen.getByRole("heading", { level: 1, name: "Mermaid Markdown Viewer" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /preview mermaid markdown/i })).toHaveAttribute("href", "/workspace?sample=mermaid&entry=mermaid-markdown-viewer");
    expect(screen.getByText(/Mermaid code fences render inside the Markdown preview/i)).toBeInTheDocument();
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
