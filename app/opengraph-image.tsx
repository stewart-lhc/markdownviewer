import { ImageResponse } from "next/og";

export const alt = "markdownviewer.run online Markdown viewer and live preview workspace";
export const size = { height: 630, width: 1200 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          alignItems: "center",
          background: "#111827",
          color: "#f8fafc",
          display: "flex",
          fontFamily: "Arial, sans-serif",
          height: "100%",
          justifyContent: "center",
          padding: "72px",
          width: "100%"
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "28px", maxWidth: "1040px" }}>
          <div style={{ color: "#a7f3d0", display: "flex", fontSize: "30px", letterSpacing: "0.08em" }}>
            MARKDOWNVIEWER.RUN
          </div>
          <div style={{ display: "flex", fontSize: "76px", fontWeight: 700, letterSpacing: "-0.04em", lineHeight: 1.05 }}>
            Markdown Viewer Online
          </div>
          <div style={{ color: "#cbd5e1", display: "flex", fontSize: "34px", lineHeight: 1.35 }}>
            Open, preview, edit, convert, and share Markdown in the browser.
          </div>
        </div>
      </div>
    ),
    size
  );
}
