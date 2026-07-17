# Markdown Rendering Fixture v1

This portable bundle defines a small, versioned set of rendering cases for Markdownviewer. It can also be copied into another renderer for manual inspection. It is not a complete CommonMark or GitHub conformance suite and is not a cross-renderer benchmark.

## Links

- [Open fixture in Markdownviewer](https://markdownviewer.run/workspace?sample=compatibility-v1)
- [Download the raw Markdown fixture](https://markdownviewer.run/fixtures/markdown-rendering/v1/fixture.md)
- [Read the machine-readable expected results](https://markdownviewer.run/fixtures/markdown-rendering/v1/expected-results.json)
- [Read the MIT license](https://markdownviewer.run/fixtures/markdown-rendering/v1/LICENSE.md)
- [Open the relative note](https://markdownviewer.run/fixtures/markdown-rendering/v1/relative-note.md)
- [Open the relative image asset](https://markdownviewer.run/fixtures/markdown-rendering/v1/assets/relative-image.svg)

Relative links inside `fixture.md` intentionally use paths such as `./relative-note.md` and `./assets/relative-image.svg`. Keep the directory together when testing the bundle elsewhere.

Asset base URL: `https://markdownviewer.run/fixtures/markdown-rendering/v1/assets/`

## Result profile

`expected-results.json` records ten supported cases and two documented differences in the `markdownviewer.run-v1` renderer profile. A supported result describes behavior covered by this fixture. A known difference documents an intentional profile boundary; it does not label another renderer as failing.

## Version policy

The fixture follows SemVer independently of the application:

- Major: remove a case or change an existing `fixture.md` case input or expected semantic result.
- Minor: add cases or assets without changing an existing case.
- Patch: correct README wording or metadata without changing any `fixture.md` case input or expected semantic result.

Published v1 paths remain stable. A future major version will use a separate directory rather than replacing v1 in place.

Version 1.0.0 was updated on 2026-07-17 and is distributed under the MIT license.
