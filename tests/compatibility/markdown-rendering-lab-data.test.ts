import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import {
  markdownRenderingFixtureManifest
} from "@/lib/compatibility/markdown-rendering-fixture";
import {
  markdownRenderingLab,
  type MarkdownRenderingLabObservationStatus
} from "@/lib/compatibility/markdown-rendering-lab";

const publicResultsPath = join(
  process.cwd(),
  "public",
  "compatibility",
  "markdown-rendering",
  "v1",
  "results.json"
);

const fixturePath = join(
  process.cwd(),
  "public",
  "fixtures",
  "markdown-rendering",
  "v1",
  "fixture.md"
);

const screenshotPath = join(
  process.cwd(),
  "public",
  "compatibility",
  "markdown-rendering",
  "v1",
  "markdownviewer-overview.webp"
);

const githubObservationPath = join(
  process.cwd(),
  "public",
  "compatibility",
  "markdown-rendering",
  "v1",
  "observations",
  "github-web-2026-07-17.json"
);

const allowedStatuses = new Set<MarkdownRenderingLabObservationStatus>([
  "extension-unavailable",
  "not-tested",
  "observed-as-expected",
  "observed-difference",
  "outside-renderer-scope"
]);

describe("Markdown rendering lab data", () => {
  it("pins the fixture version, SHA-256, license, and immutable evidence", () => {
    const fixtureSha256 = createHash("sha256")
      .update(readFileSync(fixturePath))
      .digest("hex");

    expect(markdownRenderingLab.fixture.version).toBe(
      markdownRenderingFixtureManifest.fixtureVersion
    );
    expect(markdownRenderingLab.fixture.license).toBe(
      markdownRenderingFixtureManifest.license
    );
    expect(markdownRenderingLab.fixture.sha256).toBe(fixtureSha256);
    expect(markdownRenderingLab.fixture.commit).toMatch(/^[a-f0-9]{40}$/);
    expect(markdownRenderingLab.fixture.permalink).toContain(
      markdownRenderingLab.fixture.commit
    );
  });

  it("publishes exactly one ordered result for every case in every environment", () => {
    const expectedCaseIds = [...markdownRenderingFixtureManifest.cases];

    expect(markdownRenderingLab.environments.map(({ id }) => id)).toEqual([
      "markdownviewer",
      "github-web",
      "commonmark-js"
    ]);

    for (const environment of markdownRenderingLab.environments) {
      const caseIds = environment.results.map(({ caseId }) => caseId);

      expect(caseIds, environment.id).toEqual(expectedCaseIds);
      expect(new Set(caseIds).size, environment.id).toBe(caseIds.length);
      expect(environment.testedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(environment.method.length).toBeGreaterThan(40);
      expect(environment.evidenceUrl).toMatch(/^(https:\/\/|\/)/);

      for (const result of environment.results) {
        expect(allowedStatuses.has(result.status), `${environment.id}/${result.caseId}`).toBe(true);
        expect(result.summary.length, `${environment.id}/${result.caseId}`).toBeGreaterThan(24);
      }
    }
  });

  it("keeps observed differences visible and never turns untested cases into passes", () => {
    const markdownviewerEnvironment = markdownRenderingLab.environments.find(
      ({ id }) => id === "markdownviewer"
    );
    const markdownviewerDifferences = markdownviewerEnvironment
      ?.results.filter(({ status }) => status === "observed-difference")
      .map(({ caseId }) => caseId);

    expect(markdownviewerEnvironment).toMatchObject({
      rendererCommit: markdownRenderingLab.fixture.commit,
      evidenceCommit: "c04bd4c4c5e3e024566cd4d67ba383deb9e69887"
    });
    expect(markdownviewerEnvironment?.evidenceUrl).toContain(
      markdownviewerEnvironment?.evidenceCommit
    );
    expect(markdownviewerDifferences).toEqual([
      "raw-html-not-interpreted",
      "soft-breaks-become-br"
    ]);

    for (const environment of markdownRenderingLab.environments) {
      for (const result of environment.results) {
        if (result.status === "not-tested") {
          expect(result.summary.toLowerCase()).not.toMatch(/pass|supported|works/);
        }
      }
    }
  });

  it("keeps the public JSON deeply aligned with the TypeScript contract", () => {
    expect(JSON.parse(readFileSync(publicResultsPath, "utf8"))).toEqual(
      markdownRenderingLab
    );
  });

  it("publishes a real WebP evidence screenshot outside the fixture bundle", () => {
    const screenshot = readFileSync(screenshotPath);
    const screenshotAsset = markdownRenderingLab.assets.find(
      ({ kind }) => kind === "screenshot"
    );

    expect(screenshot.length).toBeGreaterThan(20_000);
    expect(screenshot.subarray(0, 4).toString("ascii")).toBe("RIFF");
    expect(screenshot.subarray(8, 12).toString("ascii")).toBe("WEBP");
    expect(screenshotPath).not.toContain(`${join("fixtures", "markdown-rendering", "v1")}`);
    expect(screenshotAsset).toMatchObject({
      capturedAt: "2026-07-17",
      height: 1000,
      sourceCommit: markdownRenderingLab.fixture.commit,
      width: 1600
    });
    expect(screenshotAsset?.sha256).toBe(
      createHash("sha256").update(screenshot).digest("hex")
    );
  });

  it("pins the dated GitHub Web observation separately from the live renderer", () => {
    const observation = readFileSync(githubObservationPath);
    const observationPayload = JSON.parse(observation.toString("utf8"));
    const githubAsset = markdownRenderingLab.assets.find(
      ({ kind }) => kind === "github_snapshot"
    );
    const githubEnvironment = markdownRenderingLab.environments.find(
      ({ id }) => id === "github-web"
    );

    expect(githubAsset).toMatchObject({
      capturedAt: "2026-07-17",
      href: "/compatibility/markdown-rendering/v1/observations/github-web-2026-07-17.json",
      sourceCommit: markdownRenderingLab.fixture.commit
    });
    expect(githubAsset?.sha256).toBe(
      createHash("sha256").update(observation).digest("hex")
    );
    expect(observationPayload).toMatchObject({
      observationId: "github-web-2026-07-17-fixture-v1",
      environment: {
        liveUnversionedRenderer: true,
        rendererVersion: null,
        rendererVersionAvailability: "not publicly exposed"
      },
      source: {
        commit: markdownRenderingLab.fixture.commit,
        sha256: markdownRenderingLab.fixture.sha256
      }
    });
    expect(observationPayload.cases).toHaveLength(
      markdownRenderingFixtureManifest.cases.length
    );
    expect(githubAsset?.permalink).toContain(githubAsset?.artifactCommit);
    expect(githubEnvironment?.evidenceUrl).toBe(githubAsset?.href);
    expect(githubEnvironment?.liveUrl).toContain(markdownRenderingLab.fixture.commit);
    expect(githubEnvironment?.method).toContain("live, unversioned hosted renderer");
  });

  it("does not publish ranking or conformance claims from the finite fixture", () => {
    const serialized = JSON.stringify(markdownRenderingLab).toLowerCase();

    expect(serialized).not.toMatch(/\bbest\b/);
    expect(serialized).not.toContain("fully compliant");
    expect(serialized).not.toContain("passes commonmark");
    expect(serialized).not.toContain("passes gfm");
    expect(markdownRenderingLab.disclaimer).toContain("not a conformance suite");
    expect(markdownRenderingLab.disclaimer).toContain("not a renderer benchmark");
  });
});
