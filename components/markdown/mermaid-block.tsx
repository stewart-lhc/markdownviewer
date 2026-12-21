"use client";

import { Maximize2, Minus, Move, Plus, RotateCcw, ScanSearch, X } from "lucide-react";
import {
  memo,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore
} from "react";
import {
  getWorkspaceThemeColorScheme,
  isWorkspaceTheme,
  type WorkspaceColorScheme
} from "@/lib/workspace/themes";

type MermaidBlockProps = {
  chart: string;
  sourcePosition?: string;
  variant?: "default" | "compact";
};

type MermaidRenderResult = {
  bindFunctions?: (element: Element) => void;
  svg: string;
};

type MermaidApi = {
  initialize: (config: Record<string, unknown>) => void;
  render: (
    id: string,
    text: string,
    callback?: (svg: string, bindFunctions?: (element: Element) => void) => void,
    container?: HTMLElement
  ) => Promise<MermaidRenderResult> | MermaidRenderResult | string | void;
};

type SvgViewportSize = {
  height: number;
  width: number;
};

type MermaidViewport = {
  fitted: boolean;
  scale: number;
  x: number;
  y: number;
};

type MermaidDragState = {
  originX: number;
  originY: number;
  pointerId: number;
  startX: number;
  startY: number;
};

// Mermaid locates its work-in-progress SVG by document ID. During an edit
// the previous diagram is still mounted, so each render needs its own ID.
let mermaidRenderSequence = 0;
const mermaidRenderTimeoutMs = 8000;
const maxMermaidRenderCacheEntries = 40;
const mermaidSvgViewBoxPadding = 12;
const mermaidRenderCache = new Map<string, MermaidRenderResult>();
const darkMermaidThemes = new Set(["night", "graphite", "evergreen", "terminal", "signal"]);

function extractFlowLabels(chart: string) {
  const matches = [...chart.matchAll(/\[(.+?)\]/g)];
  const labels = matches.map((match) => match[1].trim()).filter(Boolean);

  return labels.length ? Array.from(new Set(labels)).slice(0, 4) : [];
}

function createMermaidRenderContainer() {
  const container = document.createElement("div");

  container.setAttribute("aria-hidden", "true");
  container.style.position = "fixed";
  container.style.left = "-100000px";
  container.style.top = "0";
  container.style.width = "1200px";
  container.style.minHeight = "800px";
  container.style.overflow = "visible";
  container.style.opacity = "0";
  container.style.pointerEvents = "none";
  document.body.append(container);

  return container;
}

function normalizeMermaidSvgMarkup(svg: string) {
  if (typeof document === "undefined") {
    return svg;
  }

  const template = document.createElement("template");
  template.innerHTML = svg.trim();

  const svgElement = template.content.querySelector<SVGSVGElement>("svg");

  if (!svgElement) {
    return svg;
  }

  const viewBoxSize = readSvgViewBoxSize(svgElement);
  const width = readPositiveNumber(svgElement.getAttribute("width")) ?? viewBoxSize?.width;
  const height = readPositiveNumber(svgElement.getAttribute("height")) ?? viewBoxSize?.height;

  if (!svgElement.getAttribute("viewBox") && width && height) {
    svgElement.setAttribute("viewBox", `0 0 ${width} ${height}`);
  }

  padMermaidSvgViewBox(svgElement);

  if (width && height) {
    svgElement.setAttribute("height", `${Math.round(height)}`);
    svgElement.setAttribute("preserveAspectRatio", "xMidYMid meet");
    svgElement.setAttribute("width", `${Math.round(width)}`);
  }

  return template.innerHTML;
}

function normalizeMermaidRenderResult(result: MermaidRenderResult | string | void) {
  if (typeof result === "string") {
    return { svg: normalizeMermaidSvgMarkup(result) };
  }

  if (result && typeof result.svg === "string") {
    return {
      ...result,
      svg: normalizeMermaidSvgMarkup(result.svg)
    };
  }

  return undefined;
}

function readMermaidColorScheme(): WorkspaceColorScheme {
  if (typeof document !== "undefined") {
    const theme = document.documentElement.dataset.theme;

    if (theme && isWorkspaceTheme(theme)) {
      return getWorkspaceThemeColorScheme(theme);
    }

    if (theme && darkMermaidThemes.has(theme)) {
      return "dark";
    }
  }

  if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  return "light";
}

function getMermaidRenderCacheKey(chart: string, sourcePosition: string | undefined, colorScheme: WorkspaceColorScheme) {
  return `${colorScheme}\n${sourcePosition ?? "unknown"}\n${chart}`;
}

function cacheMermaidRenderResult(key: string, result: MermaidRenderResult) {
  if (!mermaidRenderCache.has(key) && mermaidRenderCache.size >= maxMermaidRenderCacheEntries) {
    const oldestKey = mermaidRenderCache.keys().next().value;

    if (oldestKey) {
      mermaidRenderCache.delete(oldestKey);
    }
  }

  mermaidRenderCache.set(key, result);
}

const colorSchemeListeners = new Set<() => void>();
let sharedThemeObserver: MutationObserver | undefined;
let sharedColorSchemeMediaQuery: MediaQueryList | undefined;

function notifyColorSchemeListeners() {
  for (const listener of colorSchemeListeners) {
    listener();
  }
}

function subscribeMermaidColorScheme(listener: () => void) {
  colorSchemeListeners.add(listener);

  if (colorSchemeListeners.size === 1) {
    if (typeof document !== "undefined" && typeof MutationObserver !== "undefined") {
      sharedThemeObserver = new MutationObserver(notifyColorSchemeListeners);
      sharedThemeObserver.observe(document.documentElement, {
        attributeFilter: ["data-theme"],
        attributes: true
      });
    }

    if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
      sharedColorSchemeMediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
      sharedColorSchemeMediaQuery.addEventListener?.("change", notifyColorSchemeListeners);
    }
  }

  return () => {
    colorSchemeListeners.delete(listener);

    if (colorSchemeListeners.size === 0) {
      sharedThemeObserver?.disconnect();
      sharedThemeObserver = undefined;
      sharedColorSchemeMediaQuery?.removeEventListener?.("change", notifyColorSchemeListeners);
      sharedColorSchemeMediaQuery = undefined;
    }
  };
}

function getServerMermaidColorScheme(): WorkspaceColorScheme {
  return "light";
}

function useMermaidColorScheme() {
  return useSyncExternalStore(
    subscribeMermaidColorScheme,
    readMermaidColorScheme,
    getServerMermaidColorScheme
  );
}

function renderMermaidChart(mermaid: MermaidApi, id: string, chart: string) {
  return new Promise<MermaidRenderResult>((resolve, reject) => {
    const container = createMermaidRenderContainer();
    let settled = false;

    function cleanup(timeoutId: number) {
      window.clearTimeout(timeoutId);
      window.setTimeout(() => {
        container.remove();
      }, 0);
    }

    const timeoutId = window.setTimeout(() => {
      if (settled) {
        return;
      }

      settled = true;
      container.remove();
      reject(new Error("Mermaid render timed out."));
    }, mermaidRenderTimeoutMs);

    function finish(result: MermaidRenderResult | string | void) {
      if (settled) {
        return;
      }

      const normalizedResult = normalizeMermaidRenderResult(result);

      if (!normalizedResult) {
        settled = true;
        cleanup(timeoutId);
        reject(new Error("Mermaid render did not return SVG output."));
        return;
      }

      settled = true;
      cleanup(timeoutId);
      resolve(normalizedResult);
    }

    function fail(error: unknown) {
      if (settled) {
        return;
      }

      settled = true;
      cleanup(timeoutId);
      reject(error);
    }

    try {
      const renderResult = mermaid.render(
        id,
        chart,
        (svg, bindFunctions) => finish({ svg, bindFunctions }),
        container
      );

      if (renderResult && typeof (renderResult as Promise<MermaidRenderResult>).then === "function") {
        void (renderResult as Promise<MermaidRenderResult>).then(finish).catch(fail);
        return;
      }

      if (renderResult !== undefined) {
        finish(renderResult as MermaidRenderResult | string);
      }
    } catch (error) {
      fail(error);
    }
  });
}

function readPositiveNumber(value: string | null | undefined) {
  if (!value) {
    return undefined;
  }

  const parsedValue = Number.parseFloat(value);

  return Number.isFinite(parsedValue) && parsedValue > 0 ? parsedValue : undefined;
}

function readSvgViewBoxSize(svgElement: SVGSVGElement): SvgViewportSize | undefined {
  const viewBox = svgElement.viewBox?.baseVal;

  if (viewBox && viewBox.width > 0 && viewBox.height > 0) {
    return {
      height: viewBox.height,
      width: viewBox.width
    };
  }

  const viewBoxAttribute = svgElement.getAttribute("viewBox")?.trim();

  if (!viewBoxAttribute) {
    return undefined;
  }

  const [, , width, height] = viewBoxAttribute.split(/[\s,]+/).map((part) => Number.parseFloat(part));

  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return undefined;
  }

  return { height, width };
}

function padMermaidSvgViewBox(svgElement: SVGSVGElement) {
  if (svgElement.dataset.markdownviewerViewboxPadded === "true") {
    return;
  }

  const viewBoxAttribute = svgElement.getAttribute("viewBox")?.trim();

  if (!viewBoxAttribute) {
    return;
  }

  const [x, y, width, height] = viewBoxAttribute.split(/[\s,]+/).map((part) => Number.parseFloat(part));

  if (
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    return;
  }

  svgElement.setAttribute(
    "viewBox",
    `${x - mermaidSvgViewBoxPadding} ${y - mermaidSvgViewBoxPadding} ${width + mermaidSvgViewBoxPadding * 2} ${
      height + mermaidSvgViewBoxPadding * 2
    }`
  );
  svgElement.dataset.markdownviewerViewboxPadded = "true";
}

function readMermaidSvgViewport(svgHost: HTMLElement | null, svgElement: SVGSVGElement): SvgViewportSize | undefined {
  const rect = svgHost?.getBoundingClientRect();
  const viewBoxSize = readSvgViewBoxSize(svgElement);
  const width = rect && rect.width > 0 ? rect.width : readPositiveNumber(svgElement.getAttribute("width")) ?? viewBoxSize?.width;
  const height = rect && rect.height > 0 ? rect.height : readPositiveNumber(svgElement.getAttribute("height")) ?? viewBoxSize?.height;

  if (!width || !height || !Number.isFinite(width) || !Number.isFinite(height)) {
    return undefined;
  }

  return { height, width };
}

function prepareMermaidSvgForZoom(svgHost: HTMLElement | null, svgElement: SVGSVGElement) {
  const viewport = readMermaidSvgViewport(svgHost, svgElement);

  if (!viewport) {
    return undefined;
  }

  if (!svgElement.getAttribute("viewBox")) {
    svgElement.setAttribute("viewBox", `0 0 ${viewport.width} ${viewport.height}`);
  }

  padMermaidSvgViewBox(svgElement);

  svgElement.setAttribute("height", `${Math.round(viewport.height)}`);
  svgElement.setAttribute("preserveAspectRatio", "xMidYMid meet");
  svgElement.setAttribute("width", `${Math.round(viewport.width)}`);
  svgElement.style.height = "100%";
  svgElement.style.maxWidth = "none";
  svgElement.style.width = "100%";

  return viewport;
}

function MermaidSvgViewer({
  bindFunctions,
  expanded = false,
  onExpand,
  svg
}: {
  bindFunctions?: MermaidRenderResult["bindFunctions"];
  expanded?: boolean;
  onExpand?: () => void;
  svg: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<MermaidDragState | undefined>(undefined);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<HTMLDivElement>(null);
  const resizeObserverRef = useRef<ResizeObserver | undefined>(undefined);
  const [viewport, setViewport] = useState<MermaidViewport>({
    fitted: true,
    scale: 1,
    x: 0,
    y: 0
  });
  const zoomLabel = viewport.fitted ? "Fit" : `${Math.round(viewport.scale * 100)}%`;

  const prepareSvg = useCallback(() => {
    const svgElement = svgRef.current?.querySelector<SVGSVGElement>("svg");

    if (svgElement) {
      prepareMermaidSvgForZoom(svgRef.current, svgElement);
    }
  }, []);

  const fitDiagram = useCallback(() => {
    setViewport({
      fitted: true,
      scale: 1,
      x: 0,
      y: 0
    });
  }, []);

  const showActualSize = useCallback(() => {
    setViewport({
      fitted: false,
      scale: 1,
      x: 0,
      y: 0
    });
  }, []);

  const zoomBy = useCallback((factor: number) => {
    setViewport((currentViewport) => ({
      ...currentViewport,
      fitted: false,
      scale: Math.min(8, Math.max(0.25, currentViewport.scale * factor))
    }));
  }, []);

  const handlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.button !== 0 && event.pointerType === "mouse") {
        return;
      }

      dragStateRef.current = {
        originX: viewport.x,
        originY: viewport.y,
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY
      };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    [viewport.x, viewport.y]
  );

  const handlePointerMove = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    const dragState = dragStateRef.current;

    if (!dragState || dragState.pointerId !== event.pointerId) {
      return;
    }

    if (Math.hypot(event.clientX - dragState.startX, event.clientY - dragState.startY) <= 4) return;
    setViewport((currentViewport) => ({
      ...currentViewport,
      fitted: false,
      x: dragState.originX + event.clientX - dragState.startX,
      y: dragState.originY + event.clientY - dragState.startY
    }));
  }, []);

  const stopDragging = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    if (dragStateRef.current?.pointerId === event.pointerId) {
      dragStateRef.current = undefined;
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    }
  }, []);

  useLayoutEffect(() => {
    if (!svgRef.current || !bindFunctions) {
      return;
    }

    bindFunctions(svgRef.current);
  }, [bindFunctions, svg]);

  useEffect(() => {
    const surface = surfaceRef.current;

    if (!surface) {
      return;
    }

    function handleNativeWheel(event: WheelEvent) {
      event.preventDefault();
      event.stopPropagation();
      zoomBy(event.deltaY > 0 ? 0.88 : 1.14);
    }

    surface.addEventListener("wheel", handleNativeWheel, { passive: false });

    return () => {
      surface.removeEventListener("wheel", handleNativeWheel);
    };
  }, [zoomBy]);

  useLayoutEffect(() => {
    prepareSvg();
    fitDiagram();

    if (typeof ResizeObserver !== "undefined" && containerRef.current) {
      resizeObserverRef.current = new ResizeObserver(prepareSvg);
      resizeObserverRef.current.observe(containerRef.current);
    }

    return () => {
      resizeObserverRef.current?.disconnect();
      resizeObserverRef.current = undefined;
      dragStateRef.current = undefined;
    };
  }, [fitDiagram, prepareSvg, svg]);

  return (
    <div className={`mermaid-viewer${expanded ? " mermaid-viewer--expanded" : ""}`} ref={containerRef}>
      <div
        aria-label="Mermaid diagram controls"
        className="mermaid-viewer-controls"
        onPointerDown={(event) => event.stopPropagation()}
        onWheel={(event) => event.stopPropagation()}
      >
        <button
          aria-label="Zoom out Mermaid diagram"
          className="mermaid-viewer-button"
          onClick={() => zoomBy(0.8)}
          title="Zoom out"
          type="button"
        >
          <Minus aria-hidden="true" size={16} strokeWidth={2.2} />
        </button>
        <output aria-label="Mermaid zoom level" className="mermaid-viewer-zoom">
          {zoomLabel}
        </output>
        <button
          aria-label="Zoom in Mermaid diagram"
          className="mermaid-viewer-button"
          onClick={() => zoomBy(1.25)}
          title="Zoom in"
          type="button"
        >
          <Plus aria-hidden="true" size={16} strokeWidth={2.2} />
        </button>
        <button
          aria-label="Fit Mermaid diagram"
          className="mermaid-viewer-button"
          onClick={fitDiagram}
          title="Fit"
          type="button"
        >
          <ScanSearch aria-hidden="true" size={16} strokeWidth={2.2} />
        </button>
        <button
          aria-label="Show Mermaid diagram at actual size"
          className="mermaid-viewer-button"
          onClick={showActualSize}
          title="Actual size"
          type="button"
        >
          <RotateCcw aria-hidden="true" size={16} strokeWidth={2.2} />
        </button>
        {onExpand ? (
          <button
            aria-label="Open large Mermaid viewer"
            className="mermaid-viewer-button"
            onClick={(event) => {
              event.stopPropagation();
              onExpand();
            }}
            title="Open large viewer"
            type="button"
          >
            <Maximize2 aria-hidden="true" size={16} strokeWidth={2.2} />
          </button>
        ) : null}
      </div>
      <span aria-hidden="true" className="mermaid-viewer-pan-hint">
        <Move size={16} strokeWidth={2.2} />
      </span>
      <div
        className="mermaid-svg"
        onPointerCancel={stopDragging}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={stopDragging}
        ref={surfaceRef}
      >
        <div
          className="mermaid-svg-inner"
          dangerouslySetInnerHTML={{ __html: svg }}
          ref={svgRef}
          style={{
            transform: `translate3d(${viewport.x}px, ${viewport.y}px, 0) scale(${viewport.scale})`
          }}
        />
      </div>
    </div>
  );
}

export const MermaidBlock = memo(function MermaidBlock({ chart, sourcePosition, variant = "default" }: MermaidBlockProps) {
  const mermaidColorScheme = useMermaidColorScheme();
  const cacheKey = getMermaidRenderCacheKey(chart, sourcePosition, mermaidColorScheme);
  const cachedResult = variant === "default" ? mermaidRenderCache.get(cacheKey) : undefined;
  const [svg, setSvg] = useState<string | undefined>(cachedResult?.svg);
  const [error, setError] = useState<string>();
  const [expanded, setExpanded] = useState(false);
  const [shouldRender, setShouldRender] = useState(Boolean(cachedResult));
  const chartId = useId().replace(/:/g, "-");
  const labels = useMemo(() => extractFlowLabels(chart), [chart]);
  const frameRef = useRef<HTMLDivElement>(null);
  const bindFunctionsRef = useRef<MermaidRenderResult["bindFunctions"]>(cachedResult?.bindFunctions);

  useEffect(() => {
    if (variant === "compact" || shouldRender) {
      return;
    }

    const frame = frameRef.current;

    if (!frame || typeof IntersectionObserver === "undefined") {
      return;
    }

    // Loading Mermaid and laying out an SVG can occupy a whole frame.
    // Ignore diagrams that merely pass through the viewport while scrolling.
    const scroller = frame.closest(".workspace-reader-body") ?? window;
    let timer: number | undefined;
    const schedule = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setShouldRender(true), 140);
    };
    const stop = () => {
      window.clearTimeout(timer);
      scroller.removeEventListener("scroll", schedule);
    };
    const observer = new IntersectionObserver(
      (entries) => {
        stop();
        if (entries.at(-1)?.isIntersecting) {
          scroller.addEventListener("scroll", schedule, { passive: true });
          schedule();
        }
      },
      { rootMargin: "160px 0px" }
    );

    observer.observe(frame);

    return () => {
      stop();
      observer.disconnect();
    };
  }, [shouldRender, variant]);

  useEffect(() => {
    if (variant === "compact" || !shouldRender) {
      return;
    }

    let cancelled = false;

    async function renderChart() {
      try {
        const cachedResult = mermaidRenderCache.get(cacheKey);

        if (cachedResult) {
          bindFunctionsRef.current = cachedResult.bindFunctions;
          setSvg(cachedResult.svg);
          setError(undefined);
          return;
        }

        const mermaid = (await import("mermaid")).default as MermaidApi;
        if (cancelled) return;
        mermaid.initialize({
          darkMode: mermaidColorScheme === "dark",
          flowchart: {
            htmlLabels: false,
            useMaxWidth: false
          },
          startOnLoad: false,
          theme: mermaidColorScheme === "dark" ? "dark" : "neutral",
          securityLevel: "strict"
        });

        const result = await renderMermaidChart(mermaid, `mermaid-${chartId}-${++mermaidRenderSequence}`, chart);

        if (!cancelled) {
          cacheMermaidRenderResult(cacheKey, result);
          bindFunctionsRef.current = result.bindFunctions;
          setSvg(result.svg);
          setError(undefined);
        }
      } catch (renderError) {
        if (!cancelled) {
          setSvg(undefined);
          setError(renderError instanceof Error ? renderError.message : "Mermaid render failed.");
        }
      }
    }

    renderChart();

    return () => {
      cancelled = true;
    };
  }, [cacheKey, chart, chartId, mermaidColorScheme, shouldRender, variant]);

  useEffect(() => {
    if (!expanded) {
      return;
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setExpanded(false);
      }
    }

    window.addEventListener("keydown", closeOnEscape);

    return () => {
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [expanded]);

  if (variant === "compact") {
    return (
      <div aria-label="Diagram flow" className="mermaid-compact" data-sourcepos={sourcePosition}>
        <div className="mermaid-compact-label">Diagram flow</div>
        <div className="mermaid-compact-steps">
          {(labels.length ? labels : ["Diagram preview"]).map((label, index) => (
            <div className="mermaid-compact-step" key={`${label}-${index}`}>
              <span>{label}</span>
              {index < (labels.length ? labels : ["Diagram preview"]).length - 1 ? (
                <span aria-hidden="true" className="mermaid-compact-arrow">
                  →
                </span>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div aria-label="Mermaid diagram" className="mermaid-frame" data-sourcepos={sourcePosition} ref={frameRef}>
      <div className="mermaid-toolbar">
        <span>Mermaid diagram</span>
        {svg ? (
          <span>rendered</span>
        ) : error ? (
          <span>fallback</span>
        ) : (
          <button className="code-copy" onClick={() => setShouldRender(true)} type="button">
            {shouldRender ? "rendering" : "render"}
          </button>
        )}
      </div>
      {svg ? (
        <>
          <MermaidSvgViewer bindFunctions={bindFunctionsRef.current} onExpand={() => setExpanded(true)} svg={svg} />
          {expanded ? (
            <div aria-label="Large Mermaid viewer" aria-modal="true" className="mermaid-lightbox" role="dialog">
              <button
                aria-label="Close large Mermaid viewer"
                className="mermaid-lightbox-close"
                onClick={() => setExpanded(false)}
                title="Close"
                type="button"
              >
                <X aria-hidden="true" size={18} strokeWidth={2.2} />
              </button>
              <MermaidSvgViewer bindFunctions={bindFunctionsRef.current} expanded svg={svg} />
            </div>
          ) : null}
        </>
      ) : (
        <pre>{error ? error + "\n\n" : null}<span data-diagram-source="">{chart}</span></pre>
      )}
    </div>
  );
});
