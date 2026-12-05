export const CAROUSEL_LABEL_STYLES = ["a", "b", "c"] as const;
export type CarouselLabelStyle = (typeof CAROUSEL_LABEL_STYLES)[number];

export const DEFAULT_CAROUSEL_LABEL_STYLE: CarouselLabelStyle = "a";

/** Preview-only query param ?label=a|b|c. Anything else (including missing) is A. */
export function parseCarouselLabelStyle(raw: string | null | undefined): CarouselLabelStyle {
  const value = (raw ?? "").trim().toLowerCase();
  if (value === "b" || value === "c") return value;
  return DEFAULT_CAROUSEL_LABEL_STYLE;
}

const GOSPELS = new Set(["Matthew", "Mark", "Luke", "John"]);

export function formalBookTitle(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "The Book";
  if (/^the\s+/i.test(trimmed)) return trimmed;
  if (GOSPELS.has(trimmed)) return `The Gospel of ${trimmed}`;
  return `The Book of ${trimmed}`;
}
