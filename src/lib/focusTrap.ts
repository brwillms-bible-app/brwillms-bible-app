/** Keyboard focus helpers for modals (Settings, lightbox, overlays). Data-free. */
export function focusableElements(root: HTMLElement): HTMLElement[] {
  const selector = [
    "a[href]",
    "button:not([disabled])",
    "textarea:not([disabled])",
    "input:not([disabled])",
    "select:not([disabled])",
    '[tabindex]:not([tabindex="-1"])',
  ].join(",");
  return Array.from(root.querySelectorAll<HTMLElement>(selector)).filter((el) => {
    if (el.closest("[inert]")) return false;
    if (el.getAttribute("aria-hidden") === "true") return false;
    const style = typeof window !== "undefined" ? window.getComputedStyle(el) : null;
    if (style && (style.visibility === "hidden" || style.display === "none")) return false;
    return true;
  });
}

export type TabWrapAction = "first" | "last" | "root" | null;

/** Where Tab should move when a modal is trapping focus. */
export function tabWrapAction(
  shiftKey: boolean,
  listLength: number,
  activeIsFirst: boolean,
  activeIsLast: boolean,
  activeInside: boolean,
): TabWrapAction {
  if (listLength === 0) return "root";
  if (shiftKey && (activeIsFirst || !activeInside)) return "last";
  if (!shiftKey && (activeIsLast || !activeInside)) return "first";
  return null;
}

/** Keep Tab and Shift+Tab inside `root`. Shared by Settings, the lightbox, and the unlock overlay. */
export function trapTabKey(event: KeyboardEvent, root: HTMLElement | null | undefined): void {
  if (event.key !== "Tab" || !root) return;
  const list = focusableElements(root);
  const action = tabWrapAction(
    event.shiftKey,
    list.length,
    document.activeElement === list[0],
    document.activeElement === list[list.length - 1],
    root.contains(document.activeElement),
  );
  if (action === "root") {
    event.preventDefault();
    root.focus();
    return;
  }
  if (action === "last") {
    event.preventDefault();
    list[list.length - 1]?.focus();
    return;
  }
  if (action === "first") {
    event.preventDefault();
    list[0]?.focus();
  }
}
