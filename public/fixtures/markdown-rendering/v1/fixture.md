# Markdown Rendering Fixture v1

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
