import { getIpAddressFamily, isPublicIpAddress } from "@/lib/workspace/public-address";
import {
  detectSourceType,
  isAllowedRemoteUrl,
  normalizeSourceInput
} from "@/lib/workspace/source-parser";

describe("source parser", () => {
  it("detects supported Markdown sources", () => {
    expect(detectSourceType("https://github.com/acme/repo/blob/main/README.md")).toBe(
      "github"
    );
    expect(detectSourceType("https://github.com/acme/repo/raw/main/docs/guide.mdx")).toBe(
      "github"
    );
    expect(detectSourceType("https://github.com/acme/repo")).toBe("github");
    expect(detectSourceType("https://github.com/acme/repo/?tab=readme#readme")).toBe(
      "github"
    );
    expect(detectSourceType("https://gist.github.com/alex/123456")).toBe("gist");
    expect(detectSourceType("https://example.com/docs/guide.md")).toBe("remote");
    expect(detectSourceType("https://example.com/docs/download?id=readme")).toBe("remote");
    expect(detectSourceType("# Title\n\nHello")).toBe("markdown");
  });

  it("only classifies strict GitHub repository roots as repository imports", () => {
    expect(normalizeSourceInput("https://github.com/acme/repo/?tab=readme#readme")).toMatchObject({
      type: "github",
      githubRepository: { owner: "acme", repo: "repo" }
    });

    for (const url of [
      "https://github.com/acme/repo/issues",
      "https://github.com/acme/repo/tree/main",
      "https://github.com/acme/repo/settings",
      "https://github.com/features/copilot",
      "https://github.com/settings/profile",
      "https://github.com/stars/octocat",
      "https://github.com/security/advisories",
      "https://github.com/site/policy",
      "https://github.com/customer-stories/example",
      "https://github.com/acme//repo",
      "http://github.com/acme/repo",
      "https://github.example.com/acme/repo"
    ]) {
      expect(normalizeSourceInput(url).githubRepository, url).toBeUndefined();
    }

    expect(normalizeSourceInput("https://github.com/acme/repo.git")).toMatchObject({
      type: "github",
      githubRepository: { owner: "acme", repo: "repo" }
    });
  });

  it("normalizes GitHub blob and raw URLs", () => {
    expect(
      normalizeSourceInput("https://github.com/acme/repo/blob/main/docs/README.md?plain=1")
    ).toMatchObject({
      type: "github",
      resolvedUrl: "https://raw.githubusercontent.com/acme/repo/main/docs/README.md"
    });

    expect(
      normalizeSourceInput("https://github.com/acme/repo/raw/main/docs/guide.mdx")
    ).toMatchObject({
      type: "github",
      resolvedUrl: "https://github.com/acme/repo/raw/main/docs/guide.mdx"
    });
  });

  it("blocks local network imports from the server-side fetch path", () => {
    expect(isAllowedRemoteUrl("https://example.com/readme.md")).toBe(true);
    expect(isAllowedRemoteUrl("http://localhost/readme.md")).toBe(false);
    expect(isAllowedRemoteUrl("http://127.0.0.1/readme.md")).toBe(false);
    expect(isAllowedRemoteUrl("http://2130706433/readme.md")).toBe(false);
    expect(isAllowedRemoteUrl("http://0x7f000001/readme.md")).toBe(false);
    expect(isAllowedRemoteUrl("http://[::1]/readme.md")).toBe(false);
    expect(isAllowedRemoteUrl("http://[::ffff:127.0.0.1]/readme.md")).toBe(false);
    expect(isAllowedRemoteUrl("http://192.168.1.20/readme.md")).toBe(false);
    expect(isAllowedRemoteUrl("http://198.51.100.20/readme.md")).toBe(false);
    expect(isAllowedRemoteUrl("http://[4000::1]/readme.md")).toBe(false);
    expect(isAllowedRemoteUrl("http://[fec0::1]/readme.md")).toBe(false);
    expect(isAllowedRemoteUrl("http://[100:0:0:1::1]/readme.md")).toBe(false);
    expect(isAllowedRemoteUrl("http://[3fff::1]/readme.md")).toBe(false);
    expect(isAllowedRemoteUrl("http://[5f00::1]/readme.md")).toBe(false);
    expect(isAllowedRemoteUrl("https://[2606:4700::1111]/readme.md")).toBe(true);
    expect(isAllowedRemoteUrl("https://reader:secret@example.com/readme.md")).toBe(false);
  });

  it("rejects leading-zero octal-ambiguous IPv4 octets while keeping canonical 0.0.0.0 as IPv4", () => {
    expect(isPublicIpAddress("012.0.0.1")).toBe(false);
    expect(isPublicIpAddress("::ffff:012.0.0.1")).toBe(false);
    expect(getIpAddressFamily("0177.0.0.1")).toBe(0);
    expect(getIpAddressFamily("0.0.0.0")).toBe(4);
    expect(isPublicIpAddress("0.0.0.0")).toBe(false);
  });
});
