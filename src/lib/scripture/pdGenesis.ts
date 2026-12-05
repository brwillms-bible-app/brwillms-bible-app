import kjv from "@/data/translations/kjv-genesis-1-3.json";
import web from "@/data/translations/web-genesis-1-3.json";
import asv from "@/data/translations/asv-genesis-1-3.json";
import kjv410 from "@/data/translations/kjv-genesis-4-10.json";
import web410 from "@/data/translations/web-genesis-4-10.json";
import asv410 from "@/data/translations/asv-genesis-4-10.json";
import kjv1125 from "@/data/translations/kjv-genesis-11-25.json";
import web1125 from "@/data/translations/web-genesis-11-25.json";
import asv1125 from "@/data/translations/asv-genesis-11-25.json";
import kjv2636 from "@/data/translations/kjv-genesis-26-36.json";
import web2636 from "@/data/translations/web-genesis-26-36.json";
import asv2636 from "@/data/translations/asv-genesis-26-36.json";
import kjv3739 from "@/data/translations/kjv-genesis-37-39.json";
import web3739 from "@/data/translations/web-genesis-37-39.json";
import asv3739 from "@/data/translations/asv-genesis-37-39.json";
import kjv4050 from "@/data/translations/kjv-genesis-40-50.json";
import web4050 from "@/data/translations/web-genesis-40-50.json";
import asv4050 from "@/data/translations/asv-genesis-40-50.json";
import kjvJohn from "@/data/translations/kjv-john.json";
import webJohn from "@/data/translations/web-john.json";
import asvJohn from "@/data/translations/asv-john.json";
import { parseReference, type ParsedPassage } from "@/lib/bible/reference";
import type { BsbVerse } from "./bsbGenesis";
import { bsbBookChapter, BUNDLED_BSB_BOOKS } from "./bsbGenesis";

export const PD_TRANSLATION_IDS = ["kjv", "web", "asv"] as const;
export type PdTranslationId = (typeof PD_TRANSLATION_IDS)[number];

interface PdChapterFile {
  chapter: number;
  verses: BsbVerse[];
}

interface PdBundle {
  translation: string;
  chapters: PdChapterFile[];
}

function merge(a: PdBundle, b: PdBundle): PdBundle {
  return { translation: a.translation, chapters: [...a.chapters, ...b.chapters] };
}

/** Genesis 1–3 and 4–10 ship as separate files; lookups see one bundle per translation. */
const bundles: Record<PdTranslationId, PdBundle> = {
  kjv: merge(merge(merge(merge(merge(kjv as PdBundle, kjv410 as PdBundle), kjv1125 as PdBundle), kjv2636 as PdBundle), kjv3739 as PdBundle), kjv4050 as PdBundle),
  web: merge(merge(merge(merge(merge(web as PdBundle, web410 as PdBundle), web1125 as PdBundle), web2636 as PdBundle), web3739 as PdBundle), web4050 as PdBundle),
  asv: merge(merge(merge(merge(merge(asv as PdBundle, asv410 as PdBundle), asv1125 as PdBundle), asv2636 as PdBundle), asv3739 as PdBundle), asv4050 as PdBundle),
};

/** John 1–21 in each public-domain translation. */
const johnBundles: Record<PdTranslationId, PdBundle> = {
  kjv: kjvJohn as PdBundle,
  web: webJohn as PdBundle,
  asv: asvJohn as PdBundle,
};

function bundleFor(translation: PdTranslationId, book: string): PdBundle | undefined {
  if (book === "Genesis") return bundles[translation];
  if (book === "John") return johnBundles[translation];
  return undefined;
}

export const PD_NAMES: Record<PdTranslationId, string> = {
  kjv: "King James Version",
  web: "World English Bible",
  asv: "American Standard Version",
};

export const PD_ATTRIBUTIONS: Record<PdTranslationId, string> = {
  kjv: "King James Version (KJV) — public domain",
  web: "World English Bible (WEB) — public domain",
  asv: "American Standard Version (ASV) — public domain",
};

export function isPdTranslationId(value: unknown): value is PdTranslationId {
  return typeof value === "string" && (PD_TRANSLATION_IDS as readonly string[]).includes(value);
}

export function pdChapter(translation: PdTranslationId, chapter: number, book = "Genesis"): BsbVerse[] | undefined {
  const found = bundleFor(translation, book)?.chapters.find((entry) => entry.chapter === chapter);
  return found?.verses;
}

export function pdRange(
  translation: PdTranslationId,
  chapter: number,
  startVerse: number,
  endVerse: number,
  book = "Genesis",
): BsbVerse[] | undefined {
  const verses = pdChapter(translation, chapter, book);
  if (!verses) return undefined;
  if (startVerse < 1 || endVerse > verses.length || startVerse > endVerse) return undefined;
  return verses.filter((verse) => verse.verse >= startVerse && verse.verse <= endVerse);
}

export function pdVersesForParsedPassage(translation: PdTranslationId, range: ParsedPassage): BsbVerse[] | undefined {
  const book = range.book.name;
  if (!BUNDLED_BSB_BOOKS[book]) return undefined;
  const collected: BsbVerse[] = [];
  for (let chapter = range.startChapter; chapter <= range.endChapter; chapter += 1) {
    const first = chapter === range.startChapter ? range.startVerse : 1;
    const last =
      chapter === range.endChapter
        ? range.endVerse
        : (pdChapter(translation, chapter, book)?.length ?? BUNDLED_BSB_BOOKS[book].counts[chapter] ?? 0);
    const slice = pdRange(translation, chapter, first, last, book);
    if (!slice) return undefined;
    collected.push(...slice);
  }
  return collected;
}

export function pdVersesForPassageLabel(translation: PdTranslationId, passage: string): BsbVerse[] | undefined {
  const parsed = parseReference(passage);
  if (!parsed.ok) return undefined;
  return pdVersesForParsedPassage(translation, parsed.passage);
}

/** Official BSB or a bundled public-domain translation for Genesis 1–50 and John 1–21. */
export function versesForTranslation(translation: "bsb" | PdTranslationId, passage: string): BsbVerse[] | undefined {
  if (translation === "bsb") {
    const parsed = parseReference(passage);
    if (!parsed.ok || !BUNDLED_BSB_BOOKS[parsed.passage.book.name]) return undefined;
    const book = parsed.passage.book.name;
    const collected: BsbVerse[] = [];
    for (let chapter = parsed.passage.startChapter; chapter <= parsed.passage.endChapter; chapter += 1) {
      const first = chapter === parsed.passage.startChapter ? parsed.passage.startVerse : 1;
      const last =
        chapter === parsed.passage.endChapter
          ? parsed.passage.endVerse
          : (bsbBookChapter(book, chapter)?.length ?? 0);
      const verses = bsbBookChapter(book, chapter);
      if (!verses || first < 1 || last > verses.length || first > last) return undefined;
      collected.push(...verses.filter((verse) => verse.verse >= first && verse.verse <= last));
    }
    return collected;
  }
  return pdVersesForPassageLabel(translation, passage);
}
