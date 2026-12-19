import exodusBsb from "@/data/bsb-exodus.json";
import { PREFACE_EXODUS, type Commandment } from "@/lib/tenCommandmentsUnlock";

export * from "@/lib/tenCommandmentsUnlock";

interface BsbChapter {
  chapter: number;
  verses: { verse: number; text: string }[];
}

function exodus20(): BsbChapter {
  const chapter = (exodusBsb as unknown as { chapters: BsbChapter[] }).chapters.find((c) => c.chapter === 20);
  if (!chapter) throw new Error("bsb-exodus.json has no chapter 20");
  return chapter;
}

/** Verbatim BSB text for an Exodus 20 verse range, verses joined by one space. */
export function exodus20Text(range: readonly [number, number]): string {
  const [from, to] = range;
  return exodus20()
    .verses.filter((v) => v.verse >= from && v.verse <= to)
    .map((v) => v.text)
    .join(" ");
}

export function commandmentText(c: Commandment): string {
  return exodus20Text(c.exodus);
}

export function prefaceText(): string {
  return exodus20Text(PREFACE_EXODUS);
}
