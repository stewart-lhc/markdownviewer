import { render } from "@testing-library/react";
import { GoogleAnalytics } from "@/components/analytics/google-analytics";

describe("GoogleAnalytics", () => {
  it("does not render analytics scripts without a measurement id", () => {
    const { container } = render(<GoogleAnalytics />);

    expect(container.querySelector("script")).toBeNull();
  });

  it("renders the production-guarded, privacy-sanitizing gtag snippet for the measurement id", () => {
    const { container } = render(<GoogleAnalytics measurementId="G-3KLH3ELPBV" />);
    const externalScript = document.querySelector(
      'script[src="https://www.googletagmanager.com/gtag/js?id=G-3KLH3ELPBV"]'
    );
    const inlineScript = container.querySelector("script:not([src])");

    expect(externalScript).toHaveAttribute("async");
    expect(inlineScript?.textContent).toContain("function gtag(){dataLayer.push(arguments);}");
    expect(inlineScript?.textContent).toContain('"markdownviewer.run"');
    expect(inlineScript?.textContent).toContain('gtag("config", "G-3KLH3ELPBV", config);');
    expect(inlineScript?.textContent).toContain("/share/:id");
    expect(inlineScript?.textContent).toContain("/zh-CN/share/:id");
    expect(inlineScript?.textContent).toContain("flow_extra");
  });

  it("skips gtag config on localhost and masks share URLs and noisy query params on production", () => {
    const { container } = render(<GoogleAnalytics measurementId="G-3KLH3ELPBV" />);
    const scriptText = container.querySelector("script:not([src])")?.textContent ?? "";

    function executeForLocation(href: string) {
      const url = new URL(href);
      const dataLayer: unknown[] = [];
      const fakeWindow = {
        dataLayer,
        location: { href: url.toString(), hostname: url.hostname }
      };
      const runner = new Function("window", "dataLayer", "URL", `${scriptText}; return window.dataLayer;`);
      return runner(fakeWindow, dataLayer, URL) as Array<IArguments>;
    }

    // Localhost must not emit js or config hits.
    const localHits = executeForLocation("http://127.0.0.1:3000/");
    expect(localHits).toHaveLength(0);

    // Production share page must mask path and title.
    const shareHits = executeForLocation("https://markdownviewer.run/share/secret-system-design-abc123?utm_source=x");
    const shareConfigCall = Array.from(shareHits).find((args) => args[0] === "config");
    expect(shareConfigCall?.[1]).toBe("G-3KLH3ELPBV");
    expect(shareConfigCall?.[2]).toEqual({
      page_location: "https://markdownviewer.run/share/:id",
      page_title: "Shared Markdown | markdownviewer.run"
    });

    // Production zh-CN share page must mask path and title.
    const zhShareHits = executeForLocation("https://markdownviewer.run/zh-CN/share/private-doc-xyz");
    const zhShareConfigCall = Array.from(zhShareHits).find((args) => args[0] === "config");
    expect(zhShareConfigCall?.[2]).toEqual({
      page_location: "https://markdownviewer.run/zh-CN/share/:id",
      page_title: "分享的 Markdown | markdownviewer.run"
    });

    // Production non-share page strips Feishu wrapper params & empty source= while keeping utm_*.
    const cleanHits = executeForLocation(
      "https://markdownviewer.run/zh-CN?f_link_type=f_linkinlinenote&flow_extra=abc&source=&utm_source=newsletter"
    );
    const cleanConfigCall = Array.from(cleanHits).find((args) => args[0] === "config");
    expect(cleanConfigCall?.[2]).toEqual({
      page_location: "https://markdownviewer.run/zh-CN?utm_source=newsletter"
    });
  });
});
