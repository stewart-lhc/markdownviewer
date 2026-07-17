import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

type ChannelPlan = {
  artifactKind: "human-original-brief" | "submission-draft" | null;
  authorDisclosure: string;
  decision: "prepare" | "skip";
  destinationPath: "/" | "/compatibility/markdown-rendering" | null;
  externalActionTaken: boolean;
  humanConfirmationRequired: boolean;
  id: string;
  artifactFile: string | null;
  ruleCheckedAt: string;
  ruleSource: string;
  attribution: {
    utm_campaign: string;
    utm_medium: string;
    utm_source: string;
  } | null;
};

type LaunchKit = {
  schemaVersion: 1;
  updatedAt: string;
  externalPublishing: {
    blockedByIssueNumbers: number[];
    requiresUserConfirmation: true;
    status: "blocked";
  };
  attribution: {
    allowedCampaigns: string[];
    allowedMedia: string[];
    allowedSources: string[];
    keys: ["utm_source", "utm_medium", "utm_campaign"];
  };
  channels: ChannelPlan[];
  measurement: {
    decisionWindowDays: 14;
    decisions: ["Continue", "Stop", "Iterate"];
    metrics: string[];
  };
};

const launchRoot = join(process.cwd(), "docs", "launch");
const launchKitPath = join(launchRoot, "developer-launch-kit.json");

function readLaunchKit() {
  return JSON.parse(readFileSync(launchKitPath, "utf8")) as LaunchKit;
}

describe("developer launch kit", () => {
  it("keeps every external action behind unresolved dependency and user-confirmation gates", () => {
    const launchKit = readLaunchKit();

    expect(launchKit.schemaVersion).toBe(1);
    expect(launchKit.updatedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(launchKit.externalPublishing).toEqual({
      blockedByIssueNumbers: [4, 5, 8, 9, 12],
      requiresUserConfirmation: true,
      status: "blocked"
    });
    expect(launchKit.channels.every(({ externalActionTaken }) => !externalActionTaken)).toBe(true);
    expect(
      launchKit.channels
        .filter(({ decision }) => decision === "prepare")
        .every(({ humanConfirmationRequired }) => humanConfirmationRequired)
    ).toBe(true);
  });

  it("covers the scheduled channels and explicitly skips prohibited directory work", () => {
    const launchKit = readLaunchKit();
    const decisions = Object.fromEntries(
      launchKit.channels.map(({ decision, id }) => [id, decision])
    );

    expect(decisions).toEqual({
      "awesome-markdown-editors": "prepare",
      "show-hn": "prepare",
      "reddit-r-opensource": "prepare",
      "reddit-r-claudecode": "skip",
      "reddit-r-markdown": "skip",
      "reddit-r-sideproject": "skip",
      uneed: "prepare",
      "product-hunt": "prepare",
      alternativeto: "skip",
      devhunt: "skip"
    });
  });

  it("uses only low-cardinality campaign parameters and approved destinations", () => {
    const launchKit = readLaunchKit();

    expect(launchKit.attribution.keys).toEqual([
      "utm_source",
      "utm_medium",
      "utm_campaign"
    ]);

    for (const channel of launchKit.channels.filter(
      ({ decision }) => decision === "prepare"
    )) {
      expect(channel.destinationPath).toMatch(/^\/$|^\/compatibility\/markdown-rendering$/);
      expect(channel.attribution).not.toBeNull();
      expect(launchKit.attribution.allowedSources).toContain(
        channel.attribution?.utm_source
      );
      expect(launchKit.attribution.allowedMedia).toContain(
        channel.attribution?.utm_medium
      );
      expect(launchKit.attribution.allowedCampaigns).toContain(
        channel.attribution?.utm_campaign
      );
      expect(JSON.stringify(channel.attribution)).not.toMatch(
        /content|document|filename|share_id|source_url|title/i
      );
    }
  });

  it("provides distinct, disclosed drafts without ranking or vote requests", () => {
    const launchKit = readLaunchKit();
    const draftHashes = new Set<string>();

    for (const channel of launchKit.channels.filter(
      ({ decision }) => decision === "prepare"
    )) {
      expect(channel.artifactFile).toMatch(/^copy\/[a-z0-9-]+\.md$/);
      const draftPath = join(launchRoot, channel.artifactFile ?? "");

      expect(existsSync(draftPath), channel.id).toBe(true);
      const draft = readFileSync(draftPath, "utf8");
      draftHashes.add(createHash("sha256").update(draft).digest("hex"));

      expect(draft).toContain(channel.authorDisclosure);
      expect(draft).not.toMatch(/\bbest\b|fully compatible|upvote|vote for|support our launch/i);
      expect(channel.ruleCheckedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(channel.ruleSource).toMatch(/^https:\/\//);

      if (channel.artifactKind === "human-original-brief") {
        expect(draft).toContain("不得直接发布或粘贴此文件");
      }
    }

    expect(draftHashes.size).toBe(
      launchKit.channels.filter(({ decision }) => decision === "prepare").length
    );
  });

  it("defines the two-week decision loop around activation and real feedback", () => {
    const launchKit = readLaunchKit();

    expect(launchKit.measurement).toEqual({
      decisionWindowDays: 14,
      decisions: ["Continue", "Stop", "Iterate"],
      metrics: [
        "sessions",
        "activated_sessions",
        "activation_rate",
        "qualified_feedback",
        "editorial_citations"
      ]
    });
  });
});
