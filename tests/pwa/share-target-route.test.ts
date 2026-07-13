import { describe, expect, it } from "vitest";
import { POST } from "@/app/api/share-target/route";

function decodeWorkspaceSource(response: Response) {
  const location = response.headers.get("location");

  expect(location).toBeTruthy();

  const url = new URL(location ?? "https://markdownviewer.run/workspace");

  return url.searchParams.get("source");
}

function createShareTargetRequest(formData: FormData) {
  return {
    url: "https://markdownviewer.run/api/share-target",
    formData: async () => formData
  } as Request;
}

describe("PWA share target route", () => {
  it("opens a shared URL as the workspace source", async () => {
    const formData = new FormData();

    formData.set("url", "https://example.com/README.md");

    const response = await POST(createShareTargetRequest(formData));

    expect(response.status).toBe(303);
    expect(decodeWorkspaceSource(response)).toBe("https://example.com/README.md");
  });

  it("turns shared title and text into Markdown", async () => {
    const formData = new FormData();

    formData.set("title", "Release notes");
    formData.set("text", "- Fixed PWA install");

    const response = await POST(createShareTargetRequest(formData));

    expect(decodeWorkspaceSource(response)).toBe("# Release notes\n\n- Fixed PWA install");
  });

  it("opens shared Markdown files", async () => {
    const formData = {
      get: (name: string) =>
        name === "files"
          ? {
              size: 13,
              text: async () => "# Shared file"
            }
          : null
    } as unknown as FormData;

    const response = await POST(createShareTargetRequest(formData));

    expect(decodeWorkspaceSource(response)).toBe("# Shared file");
  });
});
