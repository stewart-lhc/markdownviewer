import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  InteractiveProductShowcase,
  ThemeComparisonSlider
} from "@/components/landing/product-showcase";

const sampleItems = [
  {
    id: "first",
    label: "Split View",
    badge: "Editor",
    title: "Live split editing",
    description: "Edit beside the live preview.",
    image: "/feature-screenshots/live-preview.webp",
    alt: "Split editing view",
    windowTitle: "workspace · Split"
  },
  {
    id: "second",
    label: "Mermaid",
    badge: "Diagrams",
    title: "Real Mermaid SVGs",
    description: "Inspect architecture diagrams.",
    image: "/showcase/feature-mermaid.webp",
    alt: "Mermaid SVG view",
    windowTitle: "workspace · Mermaid"
  }
];

describe("InteractiveProductShowcase", () => {
  it("switches tabs via click and arrow keys and opens lightbox", () => {
    const showModal = vi.fn(function (this: HTMLDialogElement) {
      this.open = true;
    });
    const prev = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, "showModal");
    Object.defineProperty(HTMLDialogElement.prototype, "showModal", { value: showModal, configurable: true });

    try {
      render(
        <InteractiveProductShowcase
          ariaLabel="Feature tour"
          autoAdvanceMs={0}
          items={sampleItems}
          layout="split"
        />
      );

      const tabs = screen.getAllByRole("tab");
      expect(tabs[0]).toHaveAttribute("aria-selected", "true");
      expect(tabs[1]).toHaveAttribute("aria-selected", "false");

      fireEvent.keyDown(tabs[0], { key: "ArrowDown" });
      expect(tabs[1]).toHaveAttribute("aria-selected", "true");
      expect(tabs[1]).toHaveFocus();

      fireEvent.click(screen.getByRole("button", { name: /inspect real mermaid svgs/i }));
      expect(showModal).toHaveBeenCalledTimes(1);
    } finally {
      if (prev) Object.defineProperty(HTMLDialogElement.prototype, "showModal", prev);
      else Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
    }
  });
});

describe("ThemeComparisonSlider", () => {
  it("updates comparison position via presets and keyboard arrows", () => {
    render(
      <ThemeComparisonSlider
        darkAlt="Dark workspace"
        darkImage="/showcase/split-dark.webp"
        lightAlt="Light workspace"
        lightImage="/showcase/split-light.webp"
        title="Paper vs. Night"
      />
    );

    const slider = screen.getByRole("slider");
    expect(slider).toHaveAttribute("aria-valuenow", "50");

    fireEvent.click(screen.getByRole("button", { name: "Light" }));
    expect(slider).toHaveAttribute("aria-valuenow", "96");

    fireEvent.keyDown(slider, { key: "ArrowLeft" });
    expect(slider).toHaveAttribute("aria-valuenow", "91");

    fireEvent.click(screen.getByRole("button", { name: "Dark" }));
    expect(slider).toHaveAttribute("aria-valuenow", "4");

    fireEvent.keyDown(slider, { key: "End" });
    expect(slider).toHaveAttribute("aria-valuenow", "100");
  });
});
