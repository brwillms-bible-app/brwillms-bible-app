/**
 * Responsive srcSet for /art/*.webp images that have a sibling *-phone.webp (640w).
 * Leaves SVGs, legacy JPEGs, and tiny 22px avatar icons untouched.
 */
const NO_PHONE_VARIANT = new Set([
  "/art/portraits/jesus-avatar.webp",
  "/art/portraits/the-lord-light.webp",
]);

export function artSrcSet(src: string | undefined): string | undefined {
  if (!src || !src.startsWith("/art/") || !src.endsWith(".webp") || src.endsWith("-phone.webp")) return undefined;
  if (NO_PHONE_VARIANT.has(src)) return undefined;
  return `${src.replace(/\.webp$/, "-phone.webp")} 640w, ${src} 1280w`;
}
