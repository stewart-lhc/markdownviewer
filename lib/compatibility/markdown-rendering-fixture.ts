export const markdownRenderingFixtureCaseIds = [
  "commonmark-structure",
  "gfm-table-task-strike",
  "autolinks-and-references",
  "footnotes",
  "syntax-highlight",
  "mermaid-flowchart",
  "katex-math",
  "relative-resources",
  "unsafe-url-sanitization",
  "long-document-checkpoints",
  "raw-html-not-interpreted",
  "soft-breaks-become-br"
] as const;

export const markdownRenderingFixtureManifest = {
  schemaVersion: 1,
  fixtureVersion: "1.0.0",
  license: "MIT",
  updatedAt: "2026-07-17",
  rawPath: "/fixtures/markdown-rendering/v1/fixture.md",
  openPath: "/workspace?sample=compatibility-v1",
  expectedResultsPath:
    "/fixtures/markdown-rendering/v1/expected-results.json",
  assetBasePath: "/fixtures/markdown-rendering/v1/",
  cases: markdownRenderingFixtureCaseIds
} as const;

export const markdownRenderingFixtureExpectedResults = {
  schemaVersion: 1,
  fixtureVersion: "1.0.0",
  rendererProfile: "markdownviewer.run-v1",
  disclaimer:
    "This finite fixture is not a complete CommonMark or GitHub conformance suite and is not a renderer benchmark.",
  cases: [
    {
      id: "commonmark-structure",
      status: "supported",
      expectation:
        "Headings, paragraphs, emphasis, blockquotes, thematic breaks, escapes, and nested lists render structurally."
    },
    {
      id: "gfm-table-task-strike",
      status: "supported",
      expectation:
        "The table, task list, and strikethrough render with their GFM semantics."
    },
    {
      id: "autolinks-and-references",
      status: "supported",
      expectation:
        "Explicit, automatic, fragment, and reference-style links retain their destinations."
    },
    {
      id: "footnotes",
      status: "supported",
      expectation:
        "The footnote reference, definition, and back-reference are available."
    },
    {
      id: "syntax-highlight",
      status: "supported",
      expectation:
        "The TypeScript fenced block is identified and syntax highlighted."
    },
    {
      id: "mermaid-flowchart",
      status: "supported",
      expectation:
        "The valid Mermaid flowchart fence is recognized as a renderable diagram."
    },
    {
      id: "katex-math",
      status: "supported",
      expectation:
        "Inline and display math are rendered with KaTeX."
    },
    {
      id: "relative-resources",
      status: "supported",
      expectation:
        "The relative image and note resolve against the canonical fixture directory."
    },
    {
      id: "unsafe-url-sanitization",
      status: "supported",
      expectation:
        "The javascript URL does not become a navigable href."
    },
    {
      id: "long-document-checkpoints",
      status: "supported",
      expectation:
        "All 12 ordered checkpoints, including the final checkpoint, remain addressable and visible."
    },
    {
      id: "raw-html-not-interpreted",
      status: "known-difference",
      expectation:
        "The raw details probe is not interpreted as an active details element."
    },
    {
      id: "soft-breaks-become-br",
      status: "known-difference",
      expectation:
        "A soft line break becomes a br element in the Markdownviewer profile."
    }
  ]
} as const;

export const markdownRenderingFixtureMarkdown = String.raw`# Markdown Rendering Fixture v1

Version 1.0.0 · Updated 2026-07-17 · MIT licensed

This finite fixture exercises selected Markdownviewer rendering behavior. It is not a complete CommonMark or GitHub conformance suite, and it is not a renderer benchmark.

## CommonMark structure

This paragraph contains **strong emphasis**, *emphasis*, and an escaped \*literal asterisk\*.

> A blockquote keeps its semantic structure.
>
> - A list can be nested inside the quote.

1. First ordered item
   - Nested unordered item
   - Another nested item
2. Second ordered item

---

## GFM table, tasks, and strikethrough

| Capability | Expected |
| --- | --- |
| Table | Rendered |
| Task list | Interactive-looking, not editable |

- [x] Completed fixture task
- [ ] Open fixture task

The obsolete phrase is ~~crossed out~~.

## Autolinks and references

[Explicit link](https://example.com/explicit), <https://example.com/autolink>, [fragment link](#checkpoint-12), and [reference link][fixture-reference].

[fixture-reference]: https://example.com/reference "Fixture reference"

## Footnotes

The fixture includes a footnote reference.[^fixture-footnote]

[^fixture-footnote]: Footnote definitions and back-references should remain available.

## TypeScript syntax highlight

~~~typescript
type FixtureStatus = "supported" | "known-difference";

export function describeFixture(status: FixtureStatus): string {
  return status === "supported" ? "expected" : "documented";
}
~~~

## Mermaid flowchart

~~~mermaid
flowchart LR
  Input[Portable fixture] --> Render[Markdown renderer]
  Render --> Result[Documented result]
~~~

## KaTeX math

Inline math: $E = mc^2$.

Display math:

$$
\int_0^1 x^2\,dx = \frac{1}{3}
$$

## Relative resources

![Relative fixture image](./assets/relative-image.svg)

[Open the relative fixture note](./relative-note.md).

## Unsafe URL sanitization

[This javascript URL must not be navigable](javascript:alert('fixture-probe')).

## Long document checkpoints

### Checkpoint 01

Stable checkpoint 01 confirms the beginning of the long-document section.

### Checkpoint 02

Stable checkpoint 02 keeps the outline moving.

### Checkpoint 03

Stable checkpoint 03 remains independently addressable.

### Checkpoint 04

Stable checkpoint 04 verifies content between the endpoints.

### Checkpoint 05

Stable checkpoint 05 preserves a predictable heading sequence.

### Checkpoint 06

Stable checkpoint 06 marks the midpoint.

### Checkpoint 07

Stable checkpoint 07 follows the midpoint.

### Checkpoint 08

Stable checkpoint 08 remains visible after earlier rich content.

### Checkpoint 09

Stable checkpoint 09 checks the later outline.

### Checkpoint 10

Stable checkpoint 10 uses a two-digit anchor label.

### Checkpoint 11

Stable checkpoint 11 precedes the final checkpoint.

### Checkpoint 12

Final checkpoint reached.

## Raw HTML boundary

<details><summary>Raw HTML probe</summary>This must not become an active details widget.</details>

## Soft break profile

Soft line one
Soft line two.
`;
