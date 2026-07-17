import { render, screen, within } from "@testing-library/react";

import {
  buildMarkdownCompatibilityLabMetadata,
  MarkdownCompatibilityLab
} from "@/components/compatibility/markdown-compatibility-lab";
import { markdownRenderingFixtureManifest } from "@/lib/compatibility/markdown-rendering-fixture";
import { markdownRenderingLab } from "@/lib/compatibility/markdown-rendering-lab";

describe("Markdown compatibility lab page", () => {
  it("publishes a static, independently useful research body", () => {
    const { container } = render(<MarkdownCompatibilityLab />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Markdown rendering, observed and documented."
      })
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Reproduce the lab" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Named test environments" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Case-by-case observations" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Evidence you can inspect" })).toBeInTheDocument();

    expect(screen.getByText(markdownRenderingLab.disclosure)).toBeInTheDocument();
    expect(screen.getByText(markdownRenderingLab.disclaimer)).toBeInTheDocument();
    expect(container.querySelectorAll("h1")).toHaveLength(1);
    expect(container.textContent).not.toMatch(/\bbest\b/i);
    expect(container.textContent).not.toMatch(/fully compliant/i);
  });

  it("shows all 12 cases for all three environments with textual states", () => {
    render(<MarkdownCompatibilityLab />);

    expect(
      screen.getByRole("region", { name: "Scrollable compatibility results" })
    ).toHaveAttribute("tabindex", "0");

    const table = screen.getByRole("table", { name: "Markdown rendering fixture observations" });
    const rows = within(table).getAllByRole("row");

    expect(rows).toHaveLength(markdownRenderingFixtureManifest.cases.length + 1);
    expect(within(table).getByRole("columnheader", { name: "Markdownviewer" })).toBeInTheDocument();
    expect(within(table).getByRole("columnheader", { name: "GitHub Web Markdown file" })).toBeInTheDocument();
    expect(within(table).getByRole("columnheader", { name: "commonmark.js reference implementation" })).toBeInTheDocument();

    for (const caseId of markdownRenderingFixtureManifest.cases) {
      expect(within(table).getByRole("rowheader", { name: caseId })).toBeInTheDocument();
    }

    expect(within(table).getAllByText("Observed difference").length).toBeGreaterThan(0);
    expect(within(table).getAllByText("Extension unavailable").length).toBeGreaterThan(0);
    expect(within(table).getByText("Outside renderer scope")).toBeInTheDocument();
  });

  it("links every public evidence asset and exposes a descriptive screenshot", () => {
    render(<MarkdownCompatibilityLab />);

    for (const asset of markdownRenderingLab.assets) {
      expect(screen.getByRole("link", { name: asset.label })).toHaveAttribute("href", asset.href);
    }

    expect(screen.getByRole("img", { name: "Markdownviewer rendering the v1 compatibility fixture" })).toHaveAttribute(
      "src",
      "/compatibility/markdown-rendering/v1/markdownviewer-overview.webp"
    );

    for (const environment of markdownRenderingLab.environments) {
      expect(
        screen.getByRole("link", { name: `Inspect ${environment.label} evidence` })
      ).toHaveAttribute("href", environment.evidenceUrl);
    }

    const githubEnvironment = markdownRenderingLab.environments.find(
      ({ id }) => id === "github-web"
    );
    expect(
      screen.getByRole("link", { name: "Rerun in GitHub Web Markdown file" })
    ).toHaveAttribute("href", githubEnvironment?.liveUrl);
  });

  it("emits indexable canonical metadata without comparison superlatives", () => {
    const metadata = buildMarkdownCompatibilityLabMetadata();

    expect(metadata.title).toEqual({
      absolute: "Markdown Rendering Compatibility Lab | Markdownviewer"
    });
    expect(metadata.alternates).toEqual({
      canonical: "https://markdownviewer.run/compatibility/markdown-rendering"
    });
    expect(metadata.robots).toEqual({ follow: true, index: true });
    expect(metadata.openGraph).toMatchObject({
      type: "article",
      url: "https://markdownviewer.run/compatibility/markdown-rendering"
    });
    expect(JSON.stringify(metadata)).not.toMatch(/\bbest\b/i);
  });

  it("publishes Dataset and BreadcrumbList structured data, not ratings", () => {
    const { container } = render(<MarkdownCompatibilityLab />);
    const payloads = [...container.querySelectorAll('script[type="application/ld+json"]')].map(
      (script) => JSON.parse(script.textContent ?? "{}")
    );

    expect(payloads.map((payload) => payload["@type"])).toEqual([
      "Dataset",
      "BreadcrumbList"
    ]);
    expect(payloads[0]).toMatchObject({
      license: "https://opensource.org/license/mit",
      version: markdownRenderingLab.labVersion
    });
    expect(JSON.stringify(payloads)).not.toMatch(/AggregateRating|Review/);
  });
});
