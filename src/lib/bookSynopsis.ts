import { OT_BOOKS } from "@/lib/otBooks";
import { NT_BOOKS } from "@/lib/ntBooks";

const ALL_SYNOPSES = new Map<string, string>([
  ...OT_BOOKS.map((b) => [b.slug, b.synopsis] as const),
  ...NT_BOOKS.map((b) => [b.slug, b.synopsis] as const),
]);

export function bookSynopsisBySlug(slug: string): string | undefined {
  return ALL_SYNOPSES.get(slug);
}
