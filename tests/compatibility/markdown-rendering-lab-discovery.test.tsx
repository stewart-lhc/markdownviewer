import { render, screen } from "@testing-library/react";

import sitemap from "@/app/sitemap";
import { HomePageContent } from "@/components/landing/home-page-content";

const labPath = "/compatibility/markdown-rendering";
const labUrl = `https://markdownviewer.run${labPath}`;

describe("Markdown compatibility lab discovery", () => {
  it("publishes one sitemap entry with fixture-derived freshness", () => {
    const labEntries = sitemap().filter(({ url }) => url.includes("/compatibility/"));

    expect(labEntries).toEqual([
      {
        url: labUrl,
        lastModified: new Date("2026-07-17T00:00:00.000Z"),
        changeFrequency: "monthly",
        priority: 0.8
      }
    ]);
  });

  it("links the research asset from the English homepage without creating keyword variants", () => {
    render(<HomePageContent />);

    expect(
      screen.getByRole("heading", { level: 2, name: "Test Markdown rendering with reproducible evidence." })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Explore the rendering compatibility lab" })
    ).toHaveAttribute("href", labPath);
    expect(document.querySelectorAll(`a[href="${labPath}"]`)).toHaveLength(1);
  });
});
