import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import { HeroImportActions } from "@/components/landing/hero-import-actions";

describe("HeroImportActions status feedback", () => {
  it("shows a visible, dismissible inline alert when clipboard access fails without navigating away", async () => {
    const user = userEvent.setup();
    const assignSpy = vi.fn();

    Object.defineProperty(window, "location", {
      configurable: true,
      value: { assign: assignSpy }
    });
    Object.defineProperty(window.navigator, "clipboard", {
      configurable: true,
      value: {
        readText: vi.fn().mockRejectedValue(new Error("Permission denied"))
      }
    });

    const { container } = render(<HeroImportActions locale="en" />);

    await user.click(screen.getByRole("button", { name: /paste/i }));

    const alert = await screen.findByRole("status");
    expect(alert).toHaveClass("hero-status-alert");
    expect(alert).toHaveAttribute("aria-live", "polite");
    expect(alert).toHaveTextContent(/clipboard/i);
    expect(assignSpy).not.toHaveBeenCalled();

    const dismissButton = screen.getByRole("button", { name: /dismiss status message/i });
    await user.click(dismissButton);

    await waitFor(() => {
      expect(container.querySelector(".hero-status-alert")).toBeNull();
    });
  });

  it("shows a visible inline alert when clipboard is empty without navigating away", async () => {
    const user = userEvent.setup();
    const assignSpy = vi.fn();

    Object.defineProperty(window, "location", {
      configurable: true,
      value: { assign: assignSpy }
    });
    Object.defineProperty(window.navigator, "clipboard", {
      configurable: true,
      value: {
        readText: vi.fn().mockResolvedValue("   ")
      }
    });

    render(<HeroImportActions locale="en" />);

    await user.click(screen.getByRole("button", { name: /paste/i }));

    const alert = await screen.findByRole("status");
    expect(alert).toHaveClass("hero-status-alert");
    expect(alert).toHaveTextContent(/clipboard is empty/i);
    expect(assignSpy).not.toHaveBeenCalled();
  });

  it("shows a visible inline alert when reading a selected file fails without navigating away", async () => {
    const assignSpy = vi.fn();

    Object.defineProperty(window, "location", {
      configurable: true,
      value: { assign: assignSpy }
    });

    render(<HeroImportActions locale="zh-CN" />);

    const fileInput = screen.getByLabelText(/从首页上传 markdown 文件/i) as HTMLInputElement;
    const brokenFile = new File(["broken"], "broken.md", { type: "text/markdown" });
    Object.defineProperty(brokenFile, "text", {
      value: vi.fn().mockRejectedValue(new Error("Read error"))
    });

    fireEvent.change(fileInput, { target: { files: [brokenFile] } });

    const alert = await screen.findByRole("status");
    expect(alert).toHaveClass("hero-status-alert");
    expect(alert).toHaveTextContent(/无法读取/i);
    expect(assignSpy).not.toHaveBeenCalled();
  });
});
