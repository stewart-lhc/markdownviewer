import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe("PWA manifest", () => {
  it("declares install metadata and markdown file handlers", () => {
    const manifest = JSON.parse(
      readFileSync(join(process.cwd(), "public", "manifest.webmanifest"), "utf8")
    );

    expect(manifest.display).toBe("standalone");
    expect(manifest.display_override).toEqual(["window-controls-overlay", "standalone"]);
    expect(manifest.start_url).toBe("/workspace");
    expect(manifest.orientation).toBe("any");
    expect(manifest.lang).toBe("en");
    expect(manifest.dir).toBe("ltr");
    expect(manifest.prefer_related_applications).toBe(false);
    expect(manifest.related_applications).toEqual([]);
    expect(manifest.launch_handler).toEqual({
      client_mode: ["focus-existing", "navigate-existing"]
    });
    expect(manifest.icons).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          src: "/markdownviewer-icon-192.png",
          sizes: "192x192",
          type: "image/png"
        }),
        expect.objectContaining({
          src: "/markdownviewer-icon-512.png",
          sizes: "512x512",
          type: "image/png",
          purpose: "any maskable"
        }),
        expect.objectContaining({
          src: "/markdownviewer-icon.svg",
          type: "image/svg+xml"
        })
      ])
    );
    expect(manifest.screenshots).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          src: "/feature-screenshots/live-preview.webp",
          sizes: "1440x855",
          type: "image/webp",
          form_factor: "wide"
        }),
        expect.objectContaining({
          src: "/pwa-screenshots/workspace-mobile.png",
          sizes: "540x960",
          type: "image/png",
          form_factor: "narrow"
        })
      ])
    );
    expect(manifest.shortcuts).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: "Open Markdown workspace",
          url: "/workspace"
        }),
        expect.objectContaining({
          name: "Review README files",
          url: "/use-cases/readme-viewer"
        }),
        expect.objectContaining({
          name: "See Markdown features",
          url: "/features"
        })
      ])
    );
    expect(manifest.icons[2]).toEqual(
      expect.objectContaining({
        src: "/markdownviewer-icon.svg",
        type: "image/svg+xml"
      })
    );
    expect(manifest.file_handlers).toEqual([
      {
        action: "/workspace?launch=file",
        accept: {
          "text/markdown": [".md", ".markdown", ".mdown", ".mkd"],
          "text/x-markdown": [".md", ".markdown", ".mdx"],
          "text/plain": [".md", ".markdown", ".txt"]
        }
      }
    ]);
    expect(manifest.protocol_handlers).toEqual([
      {
        protocol: "web+markdownviewer",
        url: "/workspace?source=%s"
      }
    ]);
    expect(manifest.share_target).toEqual({
      action: "/api/share-target",
      method: "POST",
      enctype: "multipart/form-data",
      params: {
        title: "title",
        text: "text",
        url: "url",
        files: [
          {
            name: "files",
            accept: ["text/markdown", "text/x-markdown", "text/plain", ".md", ".markdown", ".mdx", ".txt"]
          }
        ]
      }
    });
    expect(manifest.edge_side_panel).toEqual({
      preferred_width: 460
    });
    expect(manifest.note_taking).toEqual({
      new_note_url: "/workspace"
    });
  });
});
