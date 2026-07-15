import { describe, expect, it } from "vitest";
import { parsePendingWorkspaceImport } from "@/lib/workspace/pending-import";

describe("pending workspace import analytics context", () => {
  it("keeps the low-cardinality source kind and entry point for a landing paste", () => {
    const result = parsePendingWorkspaceImport(
      JSON.stringify({
        entryPoint: "readme-viewer",
        markdown: "# Pasted document",
        sourceInput: "",
        sourceKind: "paste",
        statusMessage: "Pasted clipboard content."
      })
    );

    expect(result).toEqual({
      entryPoint: "readme-viewer",
      markdown: "# Pasted document",
      sourceInput: "",
      sourceKind: "paste",
      statusMessage: "Pasted clipboard content."
    });
  });

  it("derives a compatible source kind for legacy landing payloads", () => {
    expect(
      parsePendingWorkspaceImport(
        JSON.stringify({
          markdown: "# Legacy file",
          sourceInput: "file:legacy.md"
        })
      )
    ).toEqual({
      entryPoint: undefined,
      markdown: "# Legacy file",
      sourceInput: "file:legacy.md",
      sourceKind: "file-import",
      statusMessage: undefined
    });

    expect(
      parsePendingWorkspaceImport(
        JSON.stringify({
          markdown: "# Legacy paste",
          sourceInput: ""
        })
      )
    ).toEqual({
      entryPoint: undefined,
      markdown: "# Legacy paste",
      sourceInput: "",
      sourceKind: "paste",
      statusMessage: undefined
    });
  });

  it("drops unrecognized attribution values instead of persisting high-cardinality input", () => {
    const result = parsePendingWorkspaceImport(
      JSON.stringify({
        entryPoint: "https://example.com/private",
        markdown: "# Safe locally",
        sourceInput: "",
        sourceKind: "private-roadmap.md"
      })
    );

    expect(result).toEqual({
      entryPoint: undefined,
      markdown: "# Safe locally",
      sourceInput: "",
      sourceKind: "paste",
      statusMessage: undefined
    });
  });
});
