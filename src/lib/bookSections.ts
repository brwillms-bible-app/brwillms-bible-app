import { BOOKS } from "@/lib/bible/books";

export interface BookSection {
  testament: "Old Testament" | "New Testament";
  section: string;
}

/** Traditional English Bible groupings by canonical book number (1 Genesis ... 66 Revelation). */
export function sectionForBookNumber(n: number): BookSection {
  if (n <= 5) return { testament: "Old Testament", section: "Law" };
  if (n <= 17) return { testament: "Old Testament", section: "History" };
  if (n <= 22) return { testament: "Old Testament", section: "Poetry and Wisdom" };
  if (n <= 27) return { testament: "Old Testament", section: "Major Prophets" };
  if (n <= 39) return { testament: "Old Testament", section: "Minor Prophets" };
  if (n <= 43) return { testament: "New Testament", section: "Gospels" };
  if (n === 44) return { testament: "New Testament", section: "History" };
  if (n <= 57) return { testament: "New Testament", section: "Paul's Letters" };
  if (n <= 65) return { testament: "New Testament", section: "General Letters" };
  return { testament: "New Testament", section: "Prophecy" };
}

function slugify(name: string): string {
  return name.toLowerCase().replace(/\s+/g, "-");
}

export function bookNumberForSlug(slug: string): number | undefined {
  return BOOKS.find((b) => slugify(b.name) === slug || (slug === "psalms" && b.number === 19) || (slug === "song-of-songs" && b.number === 22))?.number;
}

export interface BookPickerGroup<T> {
  label: string;
  items: T[];
}

/** Group items (each with a book slug) as "Old Testament · Law", "New Testament · Gospels", in canonical order. */
export function groupForBookPicker<T extends { slug: string }>(items: T[]): BookPickerGroup<T>[] {
  const withNum = items
    .map((item) => ({ item, n: bookNumberForSlug(item.slug) ?? 999 }))
    .sort((a, b) => a.n - b.n);
  const groups: BookPickerGroup<T>[] = [];
  for (const { item, n } of withNum) {
    const s = n === 999 ? { testament: "Other", section: "Books" } : sectionForBookNumber(n);
    const label = `${s.testament} · ${s.section}`;
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.items.push(item);
    else groups.push({ label, items: [item] });
  }
  return groups;
}
