import { markdownRenderingFixtureManifest } from "@/lib/compatibility/markdown-rendering-fixture";

export type MarkdownRenderingLabObservationStatus =
  | "extension-unavailable"
  | "not-tested"
  | "observed-as-expected"
  | "observed-difference"
  | "outside-renderer-scope";

export type MarkdownRenderingLabEnvironmentId =
  | "commonmark-js"
  | "github-web"
  | "markdownviewer";

export type MarkdownRenderingLabAssetKind =
  | "commonmark_spec"
  | "expected_results"
  | "github_snapshot"
  | "license"
  | "raw_fixture"
  | "results_json"
  | "screenshot"
  | "workspace_sample";

type MarkdownRenderingLabResult = {
  caseId: (typeof markdownRenderingFixtureManifest.cases)[number];
  status: MarkdownRenderingLabObservationStatus;
  summary: string;
};

type MarkdownRenderingLabEnvironment = {
  id: MarkdownRenderingLabEnvironmentId;
  label: string;
  kind: "hosted-renderer" | "project-renderer" | "reference-implementation";
  version: string;
  testedAt: string;
  method: string;
  evidenceUrl: string;
  results: MarkdownRenderingLabResult[];
};

type MarkdownRenderingLab = {
  schemaVersion: 1;
  labVersion: string;
  title: string;
  updatedAt: string;
  maintainer: string;
  disclosure: string;
  disclaimer: string;
  fixture: {
    version: string;
    sha256: string;
    license: string;
    updatedAt: string;
    commit: string;
    permalink: string;
  };
  assets: Array<{
    kind: MarkdownRenderingLabAssetKind;
    label: string;
    href: string;
  }>;
  environments: MarkdownRenderingLabEnvironment[];
};

const fixtureCommit = "6fdc1d1f6d6d6019e33bacf553597c09d75ae6f8";

export const markdownRenderingLab = {
  schemaVersion: 1,
  labVersion: "1.0.0",
  title: "Markdown Rendering Compatibility Lab",
  updatedAt: "2026-07-17",
  maintainer: "Markdownviewer project",
  disclosure:
    "This lab is maintained by the Markdownviewer project and includes its own renderer as one of the observed environments.",
  disclaimer:
    "This finite curated fixture is not a conformance suite and is not a renderer benchmark. Results describe the named environments on the recorded date without ranking them.",
  fixture: {
    version: markdownRenderingFixtureManifest.fixtureVersion,
    sha256: "292f9798ac03a5b6023a21ff63e15f3d912bebe4b768d7e53e59905a97068dc3",
    license: markdownRenderingFixtureManifest.license,
    updatedAt: markdownRenderingFixtureManifest.updatedAt,
    commit: fixtureCommit,
    permalink: `https://github.com/stewart-lhc/markdownviewer/blob/${fixtureCommit}/public/fixtures/markdown-rendering/v1/fixture.md`
  },
  assets: [
    {
      kind: "workspace_sample",
      label: "Open fixture in Markdownviewer",
      href: "/workspace?sample=compatibility-v1&entry=compatibility-lab"
    },
    {
      kind: "raw_fixture",
      label: "Raw fixture.md",
      href: markdownRenderingFixtureManifest.rawPath
    },
    {
      kind: "expected_results",
      label: "Markdownviewer expected results",
      href: markdownRenderingFixtureManifest.expectedResultsPath
    },
    {
      kind: "results_json",
      label: "Lab results JSON",
      href: "/compatibility/markdown-rendering/v1/results.json"
    },
    {
      kind: "license",
      label: "Fixture MIT license",
      href: "/fixtures/markdown-rendering/v1/LICENSE.md"
    },
    {
      kind: "screenshot",
      label: "Markdownviewer fixture screenshot",
      href: "/compatibility/markdown-rendering/v1/markdownviewer-overview.webp"
    },
    {
      kind: "github_snapshot",
      label: "GitHub Web fixture snapshot",
      href: `https://github.com/stewart-lhc/markdownviewer/blob/${fixtureCommit}/public/fixtures/markdown-rendering/v1/fixture.md`
    },
    {
      kind: "commonmark_spec",
      label: "CommonMark 0.31.2 specification",
      href: "https://spec.commonmark.org/0.31.2/"
    }
  ],
  environments: [
    {
      id: "markdownviewer",
      label: "Markdownviewer",
      kind: "project-renderer",
      version: `app commit ${fixtureCommit}`,
      testedAt: "2026-07-17",
      method:
        "Rendered the exact fixture through the production MarkdownRenderer and asserted semantic DOM output in the repository Vitest characterization test.",
      evidenceUrl: `https://github.com/stewart-lhc/markdownviewer/blob/${fixtureCommit}/tests/compatibility/markdown-rendering-fixture.test.tsx`,
      results: [
        { caseId: "commonmark-structure", status: "observed-as-expected", summary: "Headings, emphasis, blockquote, nested lists, escape, and thematic break rendered with the asserted structure." },
        { caseId: "gfm-table-task-strike", status: "observed-as-expected", summary: "Table, disabled task controls, and strikethrough rendered with the expected GFM semantics." },
        { caseId: "autolinks-and-references", status: "observed-as-expected", summary: "Explicit, automatic, fragment, and reference links retained their expected destinations." },
        { caseId: "footnotes", status: "observed-as-expected", summary: "Footnote reference, definition, and accessible back-reference were present in the rendered document." },
        { caseId: "syntax-highlight", status: "observed-as-expected", summary: "The TypeScript fence received language and syntax-highlight token classes in the production renderer." },
        { caseId: "mermaid-flowchart", status: "observed-as-expected", summary: "The Mermaid fence was recognized and produced a rendered SVG after the explicit render action." },
        { caseId: "katex-math", status: "observed-as-expected", summary: "Inline and display expressions produced KaTeX output in their corresponding document positions." },
        { caseId: "relative-resources", status: "observed-as-expected", summary: "Relative image and note URLs resolved against the fixture's canonical public directory." },
        { caseId: "unsafe-url-sanitization", status: "observed-as-expected", summary: "The javascript destination did not become a navigable href in the rendered output." },
        { caseId: "long-document-checkpoints", status: "observed-as-expected", summary: "All 12 ordered checkpoint headings and the final checkpoint content remained present and addressable." },
        { caseId: "raw-html-not-interpreted", status: "observed-difference", summary: "Raw details markup was displayed as text and did not become an active details element." },
        { caseId: "soft-breaks-become-br", status: "observed-difference", summary: "The configured remark-breaks profile converted the soft line break into a br element." }
      ]
    },
    {
      id: "github-web",
      label: "GitHub Web Markdown file",
      kind: "hosted-renderer",
      version: "Hosted environment; no public renderer version",
      testedAt: "2026-07-17",
      method:
        "Opened the immutable fixture commit in GitHub's Markdown file preview and inspected the visible semantic output for every ordered case.",
      evidenceUrl: `https://github.com/stewart-lhc/markdownviewer/blob/${fixtureCommit}/public/fixtures/markdown-rendering/v1/fixture.md`,
      results: [
        { caseId: "commonmark-structure", status: "observed-as-expected", summary: "The structural Markdown, emphasis, quote, nested lists, escape, and thematic break rendered in the file preview." },
        { caseId: "gfm-table-task-strike", status: "observed-as-expected", summary: "The file preview rendered the table, disabled task items, and strikethrough syntax." },
        { caseId: "autolinks-and-references", status: "observed-as-expected", summary: "Explicit, automatic, fragment, and reference links were exposed with the intended destinations." },
        { caseId: "footnotes", status: "observed-as-expected", summary: "GitHub displayed a numbered footnote reference, definition, and back-reference in the file preview." },
        { caseId: "syntax-highlight", status: "observed-as-expected", summary: "The TypeScript fenced block was presented as a language-aware highlighted code block." },
        { caseId: "mermaid-flowchart", status: "observed-as-expected", summary: "GitHub displayed the Mermaid flowchart inside its diagram output container." },
        { caseId: "katex-math", status: "observed-as-expected", summary: "Inline and display math were rendered as mathematical output in the Markdown file preview." },
        { caseId: "relative-resources", status: "observed-as-expected", summary: "The relative image and note resolved to files beside the immutable fixture path in the repository." },
        { caseId: "unsafe-url-sanitization", status: "observed-as-expected", summary: "The javascript destination was rendered as text without a navigable link target." },
        { caseId: "long-document-checkpoints", status: "observed-as-expected", summary: "All checkpoint headings through checkpoint 12 remained visible with generated permalink anchors." },
        { caseId: "raw-html-not-interpreted", status: "observed-difference", summary: "GitHub interpreted the details and summary markup as an interactive disclosure element." },
        { caseId: "soft-breaks-become-br", status: "observed-difference", summary: "The soft line break remained normal paragraph whitespace instead of becoming an explicit br element." }
      ]
    },
    {
      id: "commonmark-js",
      label: "commonmark.js reference implementation",
      kind: "reference-implementation",
      version: "commonmark.js 0.31.2",
      testedAt: "2026-07-17",
      method:
        "Ran `npx --yes commonmark@0.31.2 fixture.md` against the exact fixture bytes and inspected the emitted HTML without optional extensions or a host URL base.",
      evidenceUrl: "https://github.com/commonmark/commonmark.js/tree/0.31.2",
      results: [
        { caseId: "commonmark-structure", status: "observed-as-expected", summary: "Core headings, emphasis, quote, nested lists, escape, and thematic break produced the expected structural HTML." },
        { caseId: "gfm-table-task-strike", status: "extension-unavailable", summary: "Tables, task list markers, and strikethrough remained literal because they are not CommonMark core extensions." },
        { caseId: "autolinks-and-references", status: "observed-as-expected", summary: "Explicit, automatic, fragment, and reference links emitted anchors with their expected destinations." },
        { caseId: "footnotes", status: "extension-unavailable", summary: "Footnote reference and definition syntax remained literal because footnotes are not part of CommonMark 0.31.2 core." },
        { caseId: "syntax-highlight", status: "extension-unavailable", summary: "The language class was retained on the code block, but syntax highlighting is outside the reference renderer." },
        { caseId: "mermaid-flowchart", status: "extension-unavailable", summary: "The Mermaid fence emitted a language-marked code block; diagram rendering requires a separate host extension." },
        { caseId: "katex-math", status: "extension-unavailable", summary: "Dollar-delimited expressions remained literal text because mathematical rendering is not a CommonMark core feature." },
        { caseId: "relative-resources", status: "outside-renderer-scope", summary: "Relative destinations were preserved, while final resolution requires a host document URL outside the renderer." },
        { caseId: "unsafe-url-sanitization", status: "observed-difference", summary: "The default HTML renderer emitted the javascript href; URL sanitization is a host security policy outside the specification." },
        { caseId: "long-document-checkpoints", status: "observed-as-expected", summary: "All 12 ordered checkpoint headings and their following paragraphs were emitted in source order." },
        { caseId: "raw-html-not-interpreted", status: "observed-difference", summary: "Raw details markup passed through to HTML instead of being displayed as inert text." },
        { caseId: "soft-breaks-become-br", status: "observed-difference", summary: "The soft break remained a newline in paragraph HTML rather than becoming a br element." }
      ]
    }
  ]
} as const satisfies MarkdownRenderingLab;

