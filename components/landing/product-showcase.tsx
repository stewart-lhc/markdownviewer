"use client";

import { ArrowRight, Maximize2, MoveHorizontal, Pause, Play, X } from "lucide-react";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent
} from "react";
import "./product-showcase.css";

export type ShowcaseItem = {
  id: string;
  label: string;
  badge?: string;
  title: string;
  description: string;
  caption?: string;
  image: string;
  alt: string;
  swatch?: string;
  windowTitle: string;
  href?: string;
  ctaLabel?: string;
  workspaceHref?: string;
};

type InteractiveProductShowcaseProps = {
  ariaLabel: string;
  items: readonly ShowcaseItem[];
  layout?: "split" | "stacked";
  autoAdvanceMs?: number;
  variant?: "tabs" | "swatches";
  heading?: {
    eyebrow?: string;
    title: string;
    description?: string;
  };
};

export function InteractiveProductShowcase({
  ariaLabel,
  items,
  layout = "split",
  autoAdvanceMs = 5500,
  variant = "tabs",
  heading
}: InteractiveProductShowcaseProps) {
  const baseId = useId();
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(autoAdvanceMs > 0);
  const [pausedByInteraction, setPausedByInteraction] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const lightboxRef = useRef<HTMLDialogElement>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeItem = items[activeIndex] ?? items[0];
  const shouldAdvance = autoPlay && !pausedByInteraction && !reducedMotion && items.length > 1 && autoAdvanceMs > 0;

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener?.("change", sync);
    return () => mq.removeEventListener?.("change", sync);
  }, []);

  useEffect(() => {
    if (!shouldAdvance) return;
    const timer = window.setTimeout(() => {
      setActiveIndex((current) => (current + 1) % items.length);
    }, autoAdvanceMs);
    return () => window.clearTimeout(timer);
  }, [activeIndex, autoAdvanceMs, items.length, shouldAdvance]);

  function selectTab(index: number, focus = false) {
    setActiveIndex(index);
    setAutoPlay(false);
    if (focus) {
      tabRefs.current[index]?.focus();
    }
  }

  function handleTabKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>, index: number) {
    const count = items.length;
    let nextIndex = -1;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = (index + 1) % count;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex = (index - 1 + count) % count;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = count - 1;
    }
    if (nextIndex !== -1) {
      event.preventDefault();
      selectTab(nextIndex, true);
    }
  }

  function openLightbox() {
    lightboxRef.current?.showModal();
  }

  if (!activeItem) return null;

  return (
    <div
      className="showcase-root"
      onMouseEnter={() => setPausedByInteraction(true)}
      onMouseLeave={() => setPausedByInteraction(false)}
      onFocusCapture={() => setPausedByInteraction(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setPausedByInteraction(false);
        }
      }}
    >
      {heading ? (
        <div className="showcase-intro">
          <div>
            {heading.eyebrow ? <p className="eyebrow">{heading.eyebrow}</p> : null}
            <h2>{heading.title}</h2>
            {heading.description ? <p>{heading.description}</p> : null}
          </div>
          {items.length > 1 && autoAdvanceMs > 0 ? (
            <div className="showcase-controls-meta">
              <button
                aria-label={autoPlay ? "Pause tour" : "Play tour"}
                aria-pressed={!autoPlay}
                className="showcase-autoplay-btn"
                onClick={() => setAutoPlay((v) => !v)}
                type="button"
              >
                {autoPlay ? <Pause aria-hidden="true" size={13} /> : <Play aria-hidden="true" size={13} />}
                <span>{autoPlay ? "Auto" : "Paused"}</span>
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className={`product-showcase product-showcase--${layout}`}>
        {items.length > 1 ? (
          <div
            aria-label={ariaLabel}
            aria-orientation={layout === "split" ? "vertical" : "horizontal"}
            className={layout === "split" ? "showcase-tablist--split" : "showcase-tablist--stacked"}
            role="tablist"
          >
            {items.map((item, index) => {
              const selected = index === activeIndex;
              const tabId = `${baseId}-tab-${item.id}`;
              const panelId = `${baseId}-panel-${item.id}`;
              if (layout === "stacked") {
                return (
                  <button
                    aria-controls={panelId}
                    aria-selected={selected}
                    className="showcase-tab showcase-tab--pill"
                    data-progress={shouldAdvance && selected ? "true" : undefined}
                    id={tabId}
                    key={item.id}
                    onClick={() => selectTab(index)}
                    onKeyDown={(e) => handleTabKeyDown(e, index)}
                    ref={(el) => {
                      tabRefs.current[index] = el;
                    }}
                    role="tab"
                    tabIndex={selected ? 0 : -1}
                    type="button"
                  >
                    {variant === "swatches" && item.swatch ? (
                      <span
                        aria-hidden="true"
                        className="showcase-swatch"
                        style={{ background: item.swatch }}
                      />
                    ) : null}
                    <span>{item.label}</span>
                  </button>
                );
              }

              return (
                <button
                  aria-controls={panelId}
                  aria-selected={selected}
                  className="showcase-tab showcase-tab--split"
                  data-progress={shouldAdvance && selected ? "true" : undefined}
                  id={tabId}
                  key={item.id}
                  onClick={() => selectTab(index)}
                  onKeyDown={(e) => handleTabKeyDown(e, index)}
                  ref={(el) => {
                    tabRefs.current[index] = el;
                  }}
                  role="tab"
                  tabIndex={selected ? 0 : -1}
                  type="button"
                >
                  <span className="showcase-tab__kicker">
                    <span>{String(index + 1).padStart(2, "0")}</span>
                    {item.badge ? <span>· {item.badge}</span> : null}
                  </span>
                  <span className="showcase-tab__title">{item.title}</span>
                  <p className="showcase-tab__desc">{item.description}</p>
                  <span aria-hidden="true" className="showcase-tab__progress">
                    <i key={`${item.id}-${activeIndex}-${shouldAdvance}`} />
                  </span>
                </button>
              );
            })}
          </div>
        ) : null}

        <div
          aria-labelledby={`${baseId}-tab-${activeItem.id}`}
          className="showcase-stage"
          id={`${baseId}-panel-${activeItem.id}`}
          role="tabpanel"
        >
          <div className="showcase-window">
            <div className="showcase-chrome">
              <div aria-hidden="true" className="showcase-dots">
                <i />
                <i />
                <i />
              </div>
              <div className="showcase-urlbar">{activeItem.windowTitle}</div>
              <button
                aria-label={`Inspect ${activeItem.title} full size`}
                className="showcase-zoom-btn"
                onClick={openLightbox}
                title="Expand screenshot"
                type="button"
              >
                <Maximize2 aria-hidden="true" size={14} />
              </button>
            </div>
            <div
              className="showcase-viewport"
              onClick={openLightbox}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  openLightbox();
                }
              }}
              role="button"
              tabIndex={0}
              aria-label={`Zoom screenshot: ${activeItem.alt}`}
            >
              {items.map((item, index) => (
                <img
                  alt={item.alt}
                  className="showcase-slide"
                  data-active={index === activeIndex}
                  decoding="async"
                  height={855}
                  key={item.id}
                  loading={index === 0 ? "eager" : "lazy"}
                  src={item.image}
                  width={1440}
                />
              ))}
            </div>
            <div className="showcase-caption-bar">
              <p>
                <strong>{activeItem.title}</strong>
                {activeItem.caption ? ` — ${activeItem.caption}` : ` — ${activeItem.description}`}
              </p>
              {activeItem.href || activeItem.workspaceHref ? (
                <div className="showcase-caption-actions">
                  {activeItem.workspaceHref ? (
                    <a className="showcase-link-primary" href={activeItem.workspaceHref} rel="nofollow">
                      Try live
                    </a>
                  ) : null}
                  {activeItem.href ? (
                    <a className="showcase-link-secondary" href={activeItem.href}>
                      {activeItem.ctaLabel ?? "Learn more"}
                      <ArrowRight aria-hidden="true" size={13} />
                    </a>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <dialog
        aria-label={activeItem.title}
        className="showcase-lightbox"
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            lightboxRef.current?.close();
          }
        }}
        ref={lightboxRef}
      >
        <div className="showcase-lightbox__head">
          <div>
            <strong>{activeItem.title}</strong>
            <span>{activeItem.windowTitle}</span>
          </div>
          <button
            aria-label="Close full-size preview"
            className="showcase-lightbox__close"
            onClick={() => lightboxRef.current?.close()}
            type="button"
          >
            <X aria-hidden="true" size={16} />
          </button>
        </div>
        <div className="showcase-lightbox__body">
          <img alt={activeItem.alt} height={855} src={activeItem.image} width={1440} />
        </div>
      </dialog>
    </div>
  );
}

type ThemeComparisonSliderProps = {
  title: string;
  lightImage: string;
  lightAlt: string;
  lightLabel?: string;
  darkImage: string;
  darkAlt: string;
  darkLabel?: string;
};

export function ThemeComparisonSlider({
  title,
  lightImage,
  lightAlt,
  lightLabel = "Paper · Daylight",
  darkImage,
  darkAlt,
  darkLabel = "Night · Dark"
}: ThemeComparisonSliderProps) {
  const [position, setPosition] = useState(50);
  const draggingRef = useRef(false);
  const stageRef = useRef<HTMLDivElement>(null);

  function updateFromClientX(clientX: number) {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.max(4, Math.min(96, Math.round(pct))));
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    draggingRef.current = true;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    updateFromClientX(event.clientX);
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!draggingRef.current) return;
    updateFromClientX(event.clientX);
  }

  function handlePointerUp() {
    draggingRef.current = false;
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const step = event.shiftKey ? 15 : 5;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      setPosition((p) => Math.max(0, p - step));
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      setPosition((p) => Math.min(100, p + step));
    } else if (event.key === "Home") {
      event.preventDefault();
      setPosition(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setPosition(100);
    }
  }

  return (
    <div className="comparison-card">
      <div className="comparison-card__head">
        <h3>{title}</h3>
        <div className="comparison-presets" role="group" aria-label="Theme comparison position">
          <button aria-pressed={position >= 90} onClick={() => setPosition(96)} type="button">
            Light
          </button>
          <button aria-pressed={position > 40 && position < 60} onClick={() => setPosition(50)} type="button">
            50 / 50
          </button>
          <button aria-pressed={position <= 10} onClick={() => setPosition(4)} type="button">
            Dark
          </button>
        </div>
      </div>

      <div
        aria-label="Drag to compare light Paper and dark Night workspace themes"
        aria-valuemax={100}
        aria-valuemin={0}
        aria-valuenow={position}
        className="comparison-stage"
        onKeyDown={handleKeyDown}
        onPointerCancel={handlePointerUp}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        ref={stageRef}
        role="slider"
        style={{ ["--compare-pos" as string]: `${position}%` }}
        tabIndex={0}
      >
        <img alt={darkAlt} className="comparison-img" decoding="async" height={855} loading="lazy" src={darkImage} width={1440} />
        <img
          alt={lightAlt}
          className="comparison-img comparison-img--top"
          decoding="async"
          height={855}
          loading="lazy"
          src={lightImage}
          width={1440}
        />
        <span aria-hidden="true" className="comparison-badge comparison-badge--left">
          {lightLabel}
        </span>
        <span aria-hidden="true" className="comparison-badge comparison-badge--right">
          {darkLabel}
        </span>
        <div aria-hidden="true" className="comparison-divider">
          <span className="comparison-handle">
            <MoveHorizontal size={16} strokeWidth={2.2} />
          </span>
        </div>
      </div>
    </div>
  );
}
