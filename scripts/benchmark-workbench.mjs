import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, "..");

const HARNESS_SOURCE = `
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import fs from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { MarkdownRenderer } from "@/components/markdown/markdown-renderer";
import { ImmersiveReaderOverlay } from "@/components/workspace/immersive-reader-overlay";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import { getMessages } from "@/lib/i18n/messages";
import { extractHeadings } from "@/lib/markdown/extract-headings";
import { getBoundStackeditEditor } from "@/lib/workspace/stackedit-cledit";

function buildNormalFixture() {
  const FENCE = String.fromCharCode(96).repeat(3);
  return [
    "# Normal Benchmark Document",
    "",
    "This benchmark fixture tests realistic interactive editing, preview rendering, and scroll sync.",
    "",
    "## Task Checklist",
    "",
    "- [x] Parse GFM tables and task lists",
    "- [x] Highlight fenced code blocks",
    "- [ ] Render inline and display KaTeX math",
    "- [ ] Render Mermaid flowcharts",
    "",
    "## Data Matrix",
    "",
    "| Metric | Target | Baseline | Notes |",
    "| --- | --- | --- | --- |",
    "| Edit latency | < 2ms | Full re-parse | Mid-document edits |",
    "| Preview update | < 4ms | Full AST | Memoized blocks |",
    "| Scroll frame | < 2ms | Echo ping-pong | Suppressed bounce |",
    "",
    "## TypeScript Sample",
    "",
    FENCE + "ts",
    "export function computeMedian(values: number[]): number {",
    "  const sorted = [...values].sort((a, b) => a - b);",
    "  const mid = Math.floor(sorted.length / 2);",
    "  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];",
    "}",
    FENCE,
    "",
    "## Shell Sample",
    "",
    FENCE + "bash",
    "npm run test",
    "npm run build",
    FENCE,
    "",
    "## Math & Diagram",
    "",
    "Inline energy relation $E = mc^2$ and quadratic integral:",
    "",
    "$$",
    "\\\\int_0^1 x^2\\\\,dx = \\\\frac{1}{3}",
    "$$",
    "",
    FENCE + "mermaid",
    "flowchart LR",
    "  Editor[Rich Editor] --> Preview[Incremental Preview]",
    "  Preview --> Scroll[Echo-Free Sync]",
    FENCE,
    "",
    "BENCHMARK_EDIT_MARKER paragraph with steady prose for mid-document incremental updates.",
    "",
    ...Array.from({ length: 18 }, (_, i) => \`Paragraph line \${i + 1}: steady technical Markdown prose for realistic document density.\`)
  ].join("\\n");
}

function buildHeavyFixture() {
  const TICK = String.fromCharCode(96);
  const FENCE = TICK.repeat(3);
  const lines = [
    "# Heavy Workbench Benchmark (~240 KB)",
    "",
    "Deterministic long technical specification for benchmarking editor chunking, incremental preview rendering, and scroll performance.",
    ""
  ];

  // 400-line prose & tight-list section without headings
  lines.push("## Long Unheaded Prose & List Section", "");
  for (let i = 0; i < 400; i += 1) {
    if (i === 200) {
      lines.push(\`- **Checklist item \${i + 1}** BENCHMARK_EDIT_MARKER with [ref](https://example.com/\${i + 1}) and \${TICK}token_\${i + 1}\${TICK} for Prism highlighting.\`);
    } else if (i % 3 === 0) {
      lines.push(\`- **Checklist item \${i + 1}** with [ref](https://example.com/\${i + 1}) and \${TICK}token_\${i + 1}\${TICK} for Prism highlighting.\`);
    } else {
      lines.push(\`- Prose list entry \${i + 1}: **bounded sections** with [docs](https://example.com/docs/\${i + 1}) and \${TICK}inline_\${i + 1}\${TICK} prevent full-document re-tokenization.\`);
    }
  }
  lines.push("");

  const languages = ["ts", "json", "python", "bash"];
  for (let section = 1; section <= 59; section += 1) {
    lines.push(\`## Section \${section}: Architecture & Benchmarks\`, "");
    lines.push(
      \`Section \${section} covers operational resilience, deterministic caching, and bounded memory usage for large technical documents.\`,
      ""
    );

    if (section <= 40) {
      const lang = languages[(section - 1) % languages.length];
      lines.push(FENCE + lang);
      if (lang === "ts") {
        lines.push(
          \`export interface Entry\${section} { id: string; count: number; updatedAt: number; }\`,
          \`export function process\${section}(items: Entry\${section}[]): number {\`,
          "  let total = 0;",
          "  for (const item of items) {",
          "    total += item.count;",
          "  }",
          "  return total;",
          "}"
        );
      } else if (lang === "json") {
        lines.push(
          "{",
          \`  "section": \${section},\`,
          \`  "label": "benchmark-\${section}",\`,
          '  "enabled": true,',
          '  "thresholds": [10, 25, 50, 100]',
          "}"
        );
      } else if (lang === "python") {
        lines.push(
          \`def aggregate_\${section}(values: list[float]) -> float:\`,
          "    total = 0.0",
          "    for v in values:",
          "        total += v * 1.5",
          "    return total"
        );
      } else {
        lines.push(
          \`echo "Running check \${section}"\`,
          "set -euo pipefail",
          \`node scripts/check.mjs --section=\${section}\`
        );
      }
      lines.push(FENCE, "");
    }

    if (section <= 30) {
      lines.push(
        \`| Column A (\${section}) | Column B | Column C | Column D |\`,
        "| --- | --- | --- | --- |",
        ...Array.from({ length: 6 }, (_, r) => \`| row-\${section}-\${r + 1} | \${(section * 7 + r) % 100}ms | ok | verified |\`),
        ""
      );
    }

    if (section <= 30) {
      lines.push(
        \`Inline expression $f_{\${section}}(x) = x^2 + \${section}x + 1$ and display equation:\`,
        "",
        "$$",
        \`\\\\sum_{k=1}^{\${section + 5}} \\\\frac{k}{k^2 + 1} = S_{\${section}}\`,
        "$$",
        ""
      );
    }

    if (section <= 10) {
      lines.push(
        FENCE + "mermaid",
        "flowchart LR",
        \`  StepA\${section}[Input \${section}] --> StepB\${section}[Parse \${section}]\`,
        \`  StepB\${section} --> StepC\${section}[Render \${section}]\`,
        FENCE,
        ""
      );
    }

    for (let p = 0; p < 14; p += 1) {
      lines.push(
        \`Detailed technical note \${section}.\${p + 1}: preserving responsive keystrokes and smooth scrolling requires isolating dirty blocks and avoiding unnecessary state cascades across unrelated workspace panes.\`,
        ""
      );
    }
  }

  return lines.join("\\n");
}

function summarize(samples) {
  const sorted = [...samples].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
  const p95Index = Math.min(sorted.length - 1, Math.max(0, Math.ceil(sorted.length * 0.95) - 1));
  return {
    median: Number(median.toFixed(3)),
    p95: Number(sorted[p95Index].toFixed(3)),
    min: Number(sorted[0].toFixed(3)),
    max: Number(sorted[sorted.length - 1].toFixed(3)),
    samples: sorted.map((n) => Number(n.toFixed(3)))
  };
}

async function flushMicrotasks() {
  await Promise.resolve();
  await Promise.resolve();
}

async function measurePreview(doc) {
  const t0 = performance.now();
  const view = render(<MarkdownRenderer markdown={doc} />);
  const initialPreviewMs = performance.now() - t0;

  // Ensure KaTeX math plugins are loaded so incremental runs exercise GFM + Highlight + KaTeX
  await waitFor(() => {
    expect(view.container.querySelector(".katex")).not.toBeNull();
  }, { timeout: 15000 });

  const marker = "BENCHMARK_EDIT_MARKER";
  const idx = doc.indexOf(marker);
  expect(idx).toBeGreaterThan(-1);

  const makeEdited = (tag) => doc.slice(0, idx) + \`\${marker}_\${tag}\` + doc.slice(idx + marker.length);

  // Warmup
  for (let w = 0; w < 2; w += 1) {
    view.rerender(<MarkdownRenderer markdown={makeEdited(\`warmup_\${w}\`)} />);
  }

  const samples = [];
  for (let run = 0; run < 15; run += 1) {
    const edited = makeEdited(\`run_\${run}\`);
    const start = performance.now();
    view.rerender(<MarkdownRenderer markdown={edited} />);
    samples.push(performance.now() - start);
  }

  view.unmount();
  return {
    initialPreviewMs: Number(initialPreviewMs.toFixed(3)),
    incrementalPreviewMs: summarize(samples)
  };
}

async function measureEditInput(doc) {
  window.localStorage.clear();
  const view = render(<WorkspaceShell markdown={doc} sourceInput="" />);
  const richEditor = screen.getByTestId("editor-rich-surface");
  const previewPanel = screen.getByTestId("preview-panel");
  await waitFor(() => {
    const editor = getBoundStackeditEditor(richEditor);
    expect(editor).not.toBeNull();
    expect(richEditor.textContent).not.toBe("");
    expect(previewPanel.querySelector(".katex")).not.toBeNull();
  }, { timeout: 15000 });

  const editor = getBoundStackeditEditor(richEditor);
  const markerIndex = doc.indexOf("BENCHMARK_EDIT_MARKER");
  const baseOffset = markerIndex > -1 ? markerIndex : Math.floor(doc.length * 0.5);

  const origConsoleError = console.error;
  console.error = (...args) => {
    const first = typeof args[0] === "string" ? args[0] : "";
    if (first.includes("not wrapped in act(")) {
      return;
    }
    origConsoleError(...args);
  };

  try {
    // Warmup burst
    for (let w = 0; w < 3; w += 1) {
      act(() => {
        editor.replace(baseOffset + w, baseOffset + w, "x");
      });
      await flushMicrotasks();
    }
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    const alphabet = "abcdefghijklmnopqrstuvwxyz";
    const syncSamples = [];
    const burstSamples = [];
    let cursorOffset = baseOffset + 3;

    for (let run = 0; run < 15; run += 1) {
      let syncTotal = 0;
      const burstStart = performance.now();
      for (let step = 0; step < 20; step += 1) {
        const ch = alphabet[step % alphabet.length];
        const stepStart = performance.now();
        act(() => {
          editor.replace(cursorOffset, cursorOffset, ch);
          cursorOffset += 1;
        });
        await flushMicrotasks();
        syncTotal += performance.now() - stepStart;
      }
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0));
      });
      const burstTotal = performance.now() - burstStart;
      syncSamples.push(syncTotal / 20);
      burstSamples.push(burstTotal / 20);
    }

    view.unmount();
    return {
      syncEditInputMs: summarize(syncSamples),
      burstEditInputMs: summarize(burstSamples)
    };
  } finally {
    console.error = origConsoleError;
  }
}

async function measureScrollBurst(doc) {
  const rafQueue = new Map();
  let nextRafId = 1;
  const origRaf = window.requestAnimationFrame;
  const origCancelRaf = window.cancelAnimationFrame;

  window.requestAnimationFrame = (cb) => {
    const id = nextRafId++;
    rafQueue.set(id, cb);
    return id;
  };
  window.cancelAnimationFrame = (id) => {
    rafQueue.delete(id);
  };

  function flushRafFrames() {
    let guard = 0;
    while (rafQueue.size > 0 && guard < 10) {
      guard += 1;
      const entries = [...rafQueue.entries()];
      rafQueue.clear();
      for (const [, cb] of entries) {
        cb(performance.now());
      }
    }
  }

  // Capture scroll-save timers across both e7e7f66 (140ms) and HEAD (260ms)
  const origSetTimeout = window.setTimeout;
  const origClearTimeout = window.clearTimeout;
  const pendingTimers = new Map();
  let nextTimerId = 10_000;
  window.setTimeout = (fn, delay, ...args) => {
    if (typeof delay === "number" && delay >= 100 && delay <= 500) {
      const id = nextTimerId++;
      pendingTimers.set(id, () => fn(...args));
      return id;
    }
    return origSetTimeout(fn, delay, ...args);
  };
  window.clearTimeout = (id) => {
    if (pendingTimers.has(id)) {
      pendingTimers.delete(id);
      return;
    }
    origClearTimeout(id);
  };

  function flushScrollTimers() {
    const callbacks = [...pendingTimers.values()];
    pendingTimers.clear();
    for (const cb of callbacks) {
      cb();
    }
  }

  try {
    window.localStorage.clear();
    const view = render(<WorkspaceShell markdown={doc} sourceInput="" />);
    const richEditor = screen.getByTestId("editor-rich-surface");
    const preview = screen.getByTestId("preview-scroll-region");

    await waitFor(() => {
      expect(getBoundStackeditEditor(richEditor)).not.toBeNull();
      expect(richEditor.textContent).not.toBe("");
      expect(preview.querySelector(".katex")).not.toBeNull();
    }, { timeout: 15000 });

    await act(async () => {
      await new Promise((resolve) => origSetTimeout(resolve, 0));
    });
    flushRafFrames();

    let editorTop = 0;
    let previewTop = 0;
    let harnessDriven = false;
    let activeInitiator = null;
    let scrollEchoCount = 0;
    let hopDepth = 0;

    function instrumentScrollable(el, name, scrollHeight, getTop, setTop) {
      Object.defineProperties(el, {
        clientHeight: { configurable: true, value: 600 },
        scrollHeight: { configurable: true, value: scrollHeight },
        scrollTop: {
          configurable: true,
          get: getTop,
          set(nextValue) {
            const normalized = Math.max(0, Number(nextValue) || 0);
            const changed = Math.abs(getTop() - normalized) > 0.5;
            setTop(normalized);
            if (!harnessDriven && changed) {
              if (activeInitiator && name === activeInitiator) {
                scrollEchoCount += 1;
              }
              if (hopDepth < 2) {
                hopDepth += 1;
                el.dispatchEvent(new Event("scroll"));
              }
            }
          }
        }
      });
    }

    instrumentScrollable(richEditor, "editor", 24000, () => editorTop, (v) => { editorTop = v; });
    instrumentScrollable(preview, "preview", 36000, () => previewTop, (v) => { previewTop = v; });

    // Warmup 5 ticks
    for (let w = 0; w < 5; w += 1) {
      activeInitiator = "preview";
      hopDepth = 0;
      harnessDriven = true;
      preview.scrollTop = (w + 1) * 100;
      harnessDriven = false;
      fireEvent.scroll(preview);
      flushRafFrames();
    }
    flushScrollTimers();
    scrollEchoCount = 0;

    const tickSamples = [];
    let jankFramesOver16ms = 0;

    for (let tick = 1; tick <= 60; tick += 1) {
      const targetIsPreview = tick % 2 === 1;
      const start = performance.now();

      act(() => {
        hopDepth = 0;
        if (targetIsPreview) {
          activeInitiator = "preview";
          harnessDriven = true;
          preview.scrollTop = tick * 500;
          harnessDriven = false;
          fireEvent.scroll(preview);
        } else {
          activeInitiator = "editor";
          harnessDriven = true;
          richEditor.scrollTop = tick * 320;
          harnessDriven = false;
          fireEvent.scroll(richEditor);
        }
        flushRafFrames();
        if (tick % 10 === 0) {
          flushScrollTimers();
        }
      });

      const elapsed = performance.now() - start;
      tickSamples.push(elapsed);
      if (elapsed > 16.6) {
        jankFramesOver16ms += 1;
      }
    }

    view.unmount();

    // Also benchmark ImmersiveReaderOverlay 60-step continuous scroll
    const headings = extractHeadings(doc);
    const messages = getMessages("en").workspace.preview;
    const immersiveView = render(
      <ImmersiveReaderOverlay
        documentTitle="Benchmark"
        headings={headings}
        locale="en"
        markdown={doc}
        messages={messages}
        onClose={() => undefined}
        readerStyle={{}}
      />
    );
    const immersiveRegion = screen.getByTestId("immersive-reader-scroll-region");
    Object.defineProperties(immersiveRegion, {
      clientHeight: { configurable: true, value: 600 },
      scrollHeight: { configurable: true, value: 36000 },
      scrollTop: { configurable: true, value: 0, writable: true }
    });
    flushRafFrames();

    // Warmup 5 ticks
    for (let w = 0; w < 5; w += 1) {
      immersiveRegion.scrollTop = (w + 1) * 100;
      fireEvent.scroll(immersiveRegion);
      flushRafFrames();
    }

    const immersiveSamples = [];
    for (let tick = 1; tick <= 60; tick += 1) {
      const start = performance.now();
      act(() => {
        immersiveRegion.scrollTop = tick * 500;
        fireEvent.scroll(immersiveRegion);
        flushRafFrames();
      });
      const elapsed = performance.now() - start;
      immersiveSamples.push(elapsed);
      if (elapsed > 16.6) {
        jankFramesOver16ms += 1;
      }
    }

    immersiveView.unmount();

    return {
      scrollFrameMs: summarize(tickSamples),
      immersiveScrollMs: summarize(immersiveSamples),
      jankFramesOver16ms,
      scrollEchoCount
    };
  } finally {
    window.requestAnimationFrame = origRaf;
    window.cancelAnimationFrame = origCancelRaf;
    window.setTimeout = origSetTimeout;
    window.clearTimeout = origClearTimeout;
  }
}

afterEach(() => {
  cleanup();
});

describe("workbench benchmark harness", () => {
  it("measures normal and heavy fixtures", async () => {
    const normalDoc = buildNormalFixture();
    const heavyDoc = buildHeavyFixture();

    const normalPreview = await measurePreview(normalDoc);
    const normalEdit = await measureEditInput(normalDoc);
    const normalScroll = await measureScrollBurst(normalDoc);

    const heavyPreview = await measurePreview(heavyDoc);
    const heavyEdit = await measureEditInput(heavyDoc);
    const heavyScroll = await measureScrollBurst(heavyDoc);

    const result = {
      fixtures: {
        normal: { bytes: Buffer.byteLength(normalDoc, "utf8"), lines: normalDoc.split("\\n").length },
        heavy: { bytes: Buffer.byteLength(heavyDoc, "utf8"), lines: heavyDoc.split("\\n").length }
      },
      normal: {
        ...normalEdit,
        ...normalPreview,
        ...normalScroll
      },
      heavy: {
        ...heavyEdit,
        ...heavyPreview,
        ...heavyScroll
      }
    };

    const outputPath = process.env.MV_BENCH_OUTPUT;
    if (outputPath) {
      fs.writeFileSync(outputPath, JSON.stringify(result, null, 2), "utf8");
    }
    expect(result.heavy.syncEditInputMs.samples).toHaveLength(15);
  }, 240_000);
});
`;

function runGit(args, cwd = repoRoot) {
  const result = spawnSync("git", args, {
    cwd,
    encoding: "utf8",
    windowsHide: true
  });
  if (result.status !== 0) {
    throw new Error(`git ${args.join(" ")} failed (${result.status}): ${result.stderr || result.stdout}`);
  }
  return result.stdout.trim();
}

function linkNodeModules(targetRoot) {
  const sourceNodeModules = path.join(repoRoot, "node_modules");
  const targetNodeModules = path.join(targetRoot, "node_modules");
  if (fs.existsSync(targetNodeModules)) {
    return () => undefined;
  }

  const linkType = process.platform === "win32" ? "junction" : "dir";
  fs.symlinkSync(sourceNodeModules, targetNodeModules, linkType);

  return () => {
    try {
      if (fs.lstatSync(targetNodeModules).isSymbolicLink() || process.platform === "win32") {
        fs.rmSync(targetNodeModules, { recursive: false });
      }
    } catch {
      // Ignore cleanup errors
    }
  };
}

async function runSingleTarget(targetRoot, harnessDir, outputPath) {
  const { startVitest } = await import("vitest/node");
  process.env.MV_BENCH_OUTPUT = outputPath;

  const vitest = await startVitest(
    "test",
    [],
    {
      root: targetRoot,
      dir: harnessDir,
      watch: false,
      reporters: ["dot"],
      include: ["workbench-bench.test.tsx"],
      setupFiles: [path.join(targetRoot, "tests", "setup.ts")],
      testTimeout: 240_000,
      hookTimeout: 240_000
    },
    {
      server: {
        fs: {
          allow: [targetRoot, repoRoot, harnessDir]
        }
      }
    }
  );

  await vitest?.close();
  if (process.exitCode && process.exitCode !== 0) {
    throw new Error(`Benchmark run failed for ${targetRoot} with exit code ${process.exitCode}`);
  }
}

function runSingleTargetSubprocess(targetRoot, harnessDir, outputPath) {
  const res = spawnSync(
    process.execPath,
    [__filename, "--single-target", targetRoot, "--harness", harnessDir, "--output", outputPath],
    {
      cwd: repoRoot,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true
    }
  );

  if (res.status !== 0 || !fs.existsSync(outputPath)) {
    throw new Error(
      `Benchmark subprocess failed for ${targetRoot} (exit ${res.status}):\n${res.stdout}\n${res.stderr}`
    );
  }

  return JSON.parse(fs.readFileSync(outputPath, "utf8"));
}

function computeSpeedup(baselineValue, optimizedValue) {
  if (!Number.isFinite(baselineValue) || !Number.isFinite(optimizedValue) || optimizedValue <= 0) {
    return optimizedValue === 0 ? Infinity : 0;
  }
  return Number((baselineValue / optimizedValue).toFixed(2));
}

function parseCliArgs(argv) {
  const args = new Map();
  let reportOnly = false;

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--report-only") {
      reportOnly = true;
      continue;
    }
    if (token.startsWith("--") && i + 1 < argv.length) {
      args.set(token, argv[i + 1]);
      i += 1;
    }
  }

  return {
    singleTarget: args.get("--single-target"),
    harness: args.get("--harness"),
    output: args.get("--output"),
    reportOnly
  };
}

async function main() {
  const cli = parseCliArgs(process.argv.slice(2));

  if (cli.singleTarget) {
    if (!cli.harness || !cli.output) {
      throw new Error("--single-target requires --harness and --output");
    }
    await runSingleTarget(cli.singleTarget, cli.harness, cli.output);
    return;
  }

  const baselineCommit = "e7e7f66";
  const benchTmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "mv-workbench-bench-"));
  const worktreeDir = path.join(benchTmpDir, "baseline-worktree");
  const harnessDir = path.join(benchTmpDir, "harness");
  const baselineJson = path.join(benchTmpDir, "baseline.json");
  const optimizedJson = path.join(benchTmpDir, "optimized.json");
  let unlinkModules = () => undefined;
  let unlinkHarnessModules = () => undefined;
  let worktreeCreated = false;

  try {
    fs.mkdirSync(harnessDir, { recursive: true });
    unlinkHarnessModules = linkNodeModules(harnessDir);
    fs.writeFileSync(path.join(harnessDir, "workbench-bench.test.tsx"), HARNESS_SOURCE, "utf8");

    runGit(["worktree", "add", "--detach", worktreeDir, baselineCommit]);
    worktreeCreated = true;
    unlinkModules = linkNodeModules(worktreeDir);

    const baseline = runSingleTargetSubprocess(worktreeDir, harnessDir, baselineJson);
    const optimized = runSingleTargetSubprocess(repoRoot, harnessDir, optimizedJson);

    const heavyComparison = {
      syncEditInputMs: {
        baselineMedian: baseline.heavy.syncEditInputMs.median,
        optimizedMedian: optimized.heavy.syncEditInputMs.median,
        speedup: computeSpeedup(baseline.heavy.syncEditInputMs.median, optimized.heavy.syncEditInputMs.median)
      },
      burstEditInputMs: {
        baselineMedian: baseline.heavy.burstEditInputMs.median,
        optimizedMedian: optimized.heavy.burstEditInputMs.median,
        speedup: computeSpeedup(baseline.heavy.burstEditInputMs.median, optimized.heavy.burstEditInputMs.median)
      },
      incrementalPreviewMs: {
        baselineMedian: baseline.heavy.incrementalPreviewMs.median,
        optimizedMedian: optimized.heavy.incrementalPreviewMs.median,
        speedup: computeSpeedup(
          baseline.heavy.incrementalPreviewMs.median,
          optimized.heavy.incrementalPreviewMs.median
        )
      },
      scrollP95Ms: {
        baselineP95: baseline.heavy.scrollFrameMs.p95,
        optimizedP95: optimized.heavy.scrollFrameMs.p95,
        speedup: computeSpeedup(baseline.heavy.scrollFrameMs.p95, optimized.heavy.scrollFrameMs.p95)
      },
      scrollMedianMs: {
        baselineMedian: baseline.heavy.scrollFrameMs.median,
        optimizedMedian: optimized.heavy.scrollFrameMs.median,
        speedup: computeSpeedup(baseline.heavy.scrollFrameMs.median, optimized.heavy.scrollFrameMs.median)
      },
      immersiveScrollMs: {
        baselineMedian: baseline.heavy.immersiveScrollMs.median,
        optimizedMedian: optimized.heavy.immersiveScrollMs.median,
        speedup: computeSpeedup(
          baseline.heavy.immersiveScrollMs.median,
          optimized.heavy.immersiveScrollMs.median
        )
      },
      initialPreviewMs: {
        baseline: baseline.heavy.initialPreviewMs,
        optimized: optimized.heavy.initialPreviewMs,
        speedup: computeSpeedup(baseline.heavy.initialPreviewMs, optimized.heavy.initialPreviewMs)
      },
      jankFramesOver16ms: {
        baseline: baseline.heavy.jankFramesOver16ms,
        optimized: optimized.heavy.jankFramesOver16ms
      },
      scrollEchoCount: {
        baseline: baseline.heavy.scrollEchoCount,
        optimized: optimized.heavy.scrollEchoCount
      }
    };

    const normalComparison = {
      syncEditInputMs: {
        baselineMedian: baseline.normal.syncEditInputMs.median,
        optimizedMedian: optimized.normal.syncEditInputMs.median,
        speedup: computeSpeedup(baseline.normal.syncEditInputMs.median, optimized.normal.syncEditInputMs.median)
      },
      burstEditInputMs: {
        baselineMedian: baseline.normal.burstEditInputMs.median,
        optimizedMedian: optimized.normal.burstEditInputMs.median,
        speedup: computeSpeedup(baseline.normal.burstEditInputMs.median, optimized.normal.burstEditInputMs.median)
      },
      incrementalPreviewMs: {
        baselineMedian: baseline.normal.incrementalPreviewMs.median,
        optimizedMedian: optimized.normal.incrementalPreviewMs.median,
        speedup: computeSpeedup(
          baseline.normal.incrementalPreviewMs.median,
          optimized.normal.incrementalPreviewMs.median
        )
      },
      scrollP95Ms: {
        baselineP95: baseline.normal.scrollFrameMs.p95,
        optimizedP95: optimized.normal.scrollFrameMs.p95,
        speedup: computeSpeedup(baseline.normal.scrollFrameMs.p95, optimized.normal.scrollFrameMs.p95)
      },
      immersiveScrollMs: {
        baselineMedian: baseline.normal.immersiveScrollMs.median,
        optimizedMedian: optimized.normal.immersiveScrollMs.median,
        speedup: computeSpeedup(
          baseline.normal.immersiveScrollMs.median,
          optimized.normal.immersiveScrollMs.median
        )
      },
      scrollEchoCount: {
        baseline: baseline.normal.scrollEchoCount,
        optimized: optimized.normal.scrollEchoCount
      }
    };

    const checks = {
      heavySyncEditSpeedup10x: heavyComparison.syncEditInputMs.speedup >= 10,
      heavyBurstEditSpeedup10x: heavyComparison.burstEditInputMs.speedup >= 10,
      heavyPreviewSpeedup10x: heavyComparison.incrementalPreviewMs.speedup >= 10,
      heavyScrollP95Speedup10x: heavyComparison.scrollP95Ms.speedup >= 10,
      heavyImmersiveScrollSpeedup10x: heavyComparison.immersiveScrollMs.speedup >= 10,
      heavyZeroJankFrames: optimized.heavy.jankFramesOver16ms === 0,
      heavyZeroScrollEcho: optimized.heavy.scrollEchoCount === 0,
      normalZeroScrollEcho: optimized.normal.scrollEchoCount === 0,
      normalNoRegression:
        optimized.normal.syncEditInputMs.median <= Math.max(baseline.normal.syncEditInputMs.median * 1.15, baseline.normal.syncEditInputMs.median + 2) &&
        optimized.normal.burstEditInputMs.median <= Math.max(baseline.normal.burstEditInputMs.median * 1.15, baseline.normal.burstEditInputMs.median + 2) &&
        optimized.normal.incrementalPreviewMs.median <= Math.max(baseline.normal.incrementalPreviewMs.median * 1.15, baseline.normal.incrementalPreviewMs.median + 2) &&
        optimized.normal.scrollFrameMs.p95 <= Math.max(baseline.normal.scrollFrameMs.p95 * 1.15, baseline.normal.scrollFrameMs.p95 + 2) &&
        optimized.normal.immersiveScrollMs.median <= Math.max(baseline.normal.immersiveScrollMs.median * 1.15, baseline.normal.immersiveScrollMs.median + 2)
    };

    const passed = Object.values(checks).every(Boolean);

    const report = {
      baselineCommit,
      generatedAt: new Date().toISOString(),
      fixtures: optimized.fixtures,
      checks,
      passed,
      comparison: {
        heavy: heavyComparison,
        normal: normalComparison
      },
      baseline,
      optimized
    };

    console.log("\n=== Workbench Benchmark: e7e7f66 Baseline vs Current ===");
    console.table({
      "heavy: syncEditInputMs (median)": {
        baseline: heavyComparison.syncEditInputMs.baselineMedian,
        optimized: heavyComparison.syncEditInputMs.optimizedMedian,
        speedup: `${heavyComparison.syncEditInputMs.speedup}x`
      },
      "heavy: burstEditInputMs (median)": {
        baseline: heavyComparison.burstEditInputMs.baselineMedian,
        optimized: heavyComparison.burstEditInputMs.optimizedMedian,
        speedup: `${heavyComparison.burstEditInputMs.speedup}x`
      },
      "heavy: incrementalPreviewMs (median)": {
        baseline: heavyComparison.incrementalPreviewMs.baselineMedian,
        optimized: heavyComparison.incrementalPreviewMs.optimizedMedian,
        speedup: `${heavyComparison.incrementalPreviewMs.speedup}x`
      },
      "heavy: scrollP95Ms (p95)": {
        baseline: heavyComparison.scrollP95Ms.baselineP95,
        optimized: heavyComparison.scrollP95Ms.optimizedP95,
        speedup: `${heavyComparison.scrollP95Ms.speedup}x`
      },
      "heavy: immersiveScrollMs (median)": {
        baseline: heavyComparison.immersiveScrollMs.baselineMedian,
        optimized: heavyComparison.immersiveScrollMs.optimizedMedian,
        speedup: `${heavyComparison.immersiveScrollMs.speedup}x`
      },
      "heavy: jankFramesOver16ms": {
        baseline: heavyComparison.jankFramesOver16ms.baseline,
        optimized: heavyComparison.jankFramesOver16ms.optimized,
        speedup: optimized.heavy.jankFramesOver16ms === 0 ? "0 jank" : "FAIL"
      },
      "heavy: scrollEchoCount": {
        baseline: heavyComparison.scrollEchoCount.baseline,
        optimized: heavyComparison.scrollEchoCount.optimized,
        speedup: optimized.heavy.scrollEchoCount === 0 ? "0 echoes" : "FAIL"
      },
      "normal: syncEditInputMs (median)": {
        baseline: normalComparison.syncEditInputMs.baselineMedian,
        optimized: normalComparison.syncEditInputMs.optimizedMedian,
        speedup: `${normalComparison.syncEditInputMs.speedup}x`
      },
      "normal: burstEditInputMs (median)": {
        baseline: normalComparison.burstEditInputMs.baselineMedian,
        optimized: normalComparison.burstEditInputMs.optimizedMedian,
        speedup: `${normalComparison.burstEditInputMs.speedup}x`
      },
      "normal: incrementalPreviewMs (median)": {
        baseline: normalComparison.incrementalPreviewMs.baselineMedian,
        optimized: normalComparison.incrementalPreviewMs.optimizedMedian,
        speedup: `${normalComparison.incrementalPreviewMs.speedup}x`
      },
      "normal: scrollP95Ms (p95)": {
        baseline: normalComparison.scrollP95Ms.baselineP95,
        optimized: normalComparison.scrollP95Ms.optimizedP95,
        speedup: `${normalComparison.scrollP95Ms.speedup}x`
      },
      "normal: immersiveScrollMs (median)": {
        baseline: normalComparison.immersiveScrollMs.baselineMedian,
        optimized: normalComparison.immersiveScrollMs.optimizedMedian,
        speedup: `${normalComparison.immersiveScrollMs.speedup}x`
      }
    });
    console.log(JSON.stringify(report, null, 2));

    if (!passed && !cli.reportOnly) {
      process.exitCode = 1;
    }
  } finally {
    try {
      unlinkHarnessModules();
    } catch {
      // Ignore cleanup errors
    }
    try {
      unlinkModules();
    } catch {
      // Ignore cleanup errors
    }
    if (worktreeCreated) {
      try {
        runGit(["worktree", "remove", "--force", worktreeDir]);
      } catch {
        // Fallback cleanup below
      }
    }
    fs.rmSync(benchTmpDir, { recursive: true, force: true });
  }
}

await main();
