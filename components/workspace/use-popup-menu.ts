import { useEffect, type RefObject } from "react";

export function usePopupMenu(ref: RefObject<HTMLElement | null>, open: boolean, setOpen: (value: boolean) => void) {
  useEffect(() => {
    const root = ref.current;
    if (!open || !root) return;
    const trigger = root.querySelector<HTMLElement>("[aria-expanded]");
    const items = Array.from(root.querySelectorAll<HTMLElement>('[role="menu"] button:not(:disabled)'));
    const initial = items.find(item => item.getAttribute("aria-checked") === "true") ?? items[0];
    initial?.focus({ preventScroll: true });
    initial?.scrollIntoView?.({ block: "nearest" });

    function closeOutside(event: Event) {
      if (!root?.contains(event.target as Node)) setOpen(false);
    }
    function navigate(event: KeyboardEvent) {
      const at = items.indexOf(document.activeElement as HTMLElement);
      const next = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: items.length - 1 }[event.key];
      if (next === undefined && event.key !== "Escape") return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.key === "Escape") {
        setOpen(false);
        trigger?.focus();
      } else if (next !== undefined) {
        items[(next + items.length) % items.length]?.focus();
      }
    }
    document.addEventListener("keydown", navigate, true);
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    return () => {
      document.removeEventListener("keydown", navigate, true);
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
    };
  }, [open, ref, setOpen]);
}
