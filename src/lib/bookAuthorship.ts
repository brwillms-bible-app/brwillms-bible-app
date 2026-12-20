import type { BookIntro } from "@/lib/content";
import { getRawBookIndex, listBookSlugs } from "@/lib/books";

/** Two short background-commentary lines on Book at a Glance (not Scripture). */
export interface BookAuthorship {
  /** Author plus context, e.g. who wrote it and for whom. */
  writtenBy: string;
  /** Dating and how the book was preserved or transmitted. */
  transmitted: string;
}

/**
 * Concise, mainstream-hedged wording for every book hub.
 * Built from books.json / book-index `author` and `written`, plus short context
 * and transmission notes where those fields were missing or too brief.
 */
export const BOOK_AUTHORSHIP: Record<string, BookAuthorship> = {
  genesis: {
    writtenBy: "Traditionally Moses, writing for the people leaving Egypt.",
    transmitted:
      "Likely written around 1400s BC (some scholars date it later); copied by scribes and preserved in the Hebrew Scriptures.",
  },
  exodus: {
    writtenBy: "Traditionally Moses, writing for Israel after the LORD brought them out of Egypt.",
    transmitted:
      "Traditionally around 1440–1400 BC (many scholars favor a later date); copied by scribes and preserved in the Hebrew Scriptures.",
  },
  leviticus: {
    writtenBy: "Traditionally Moses; the book presents the LORD speaking to Moses from the Tent of Meeting.",
    transmitted:
      "Set at Mount Sinai after the exodus (exact dates are debated); copied by scribes and preserved in the Hebrew Scriptures.",
  },
  numbers: {
    writtenBy: "Traditionally Moses, writing about Israel’s years in the wilderness.",
    transmitted:
      "Traditionally around the 1400s BC (some scholars date it later); copied by scribes and preserved in the Hebrew Scriptures.",
  },
  deuteronomy: {
    writtenBy: "Traditionally Moses, giving Israel’s last words before they enter the land.",
    transmitted:
      "Traditionally around the 1400s BC (some scholars date it later); copied by scribes and preserved in the Hebrew Scriptures.",
  },
  joshua: {
    writtenBy: "The author is not named; the book is traditionally associated with Joshua and later scribes.",
    transmitted:
      "Likely written after Israel entered the land (the date is debated); copied by scribes and preserved in the Hebrew Scriptures.",
  },
  judges: {
    writtenBy: "The author is not named; the book is traditionally linked to later Israelite scribes.",
    transmitted:
      "It tells of the days after Joshua and before the kings (the date of writing is uncertain); copied by scribes and preserved in the Hebrew Scriptures.",
  },
  ruth: {
    writtenBy: "The author is unknown; the story is set in the days of the judges.",
    transmitted:
      "The exact date of writing is not known; copied by scribes and preserved in the Hebrew Scriptures.",
  },
  "1-samuel": {
    writtenBy: "The author is not named; traditionally linked to prophets such as Samuel, Nathan, and Gad.",
    transmitted:
      "It covers the days of Samuel, Saul, and David (the date of writing is uncertain); copied by scribes and preserved in the Hebrew Scriptures.",
  },
  "2-samuel": {
    writtenBy: "The author is not named; traditionally linked to prophets such as Nathan and Gad, continuing David’s story.",
    transmitted:
      "It covers David’s reign (the date of writing is uncertain); copied by scribes and preserved in the Hebrew Scriptures.",
  },
  "1-kings": {
    writtenBy: "The author is not named; traditionally associated with later prophetic scribes.",
    transmitted:
      "It tells of Solomon and the divided kingdoms (the date of writing is debated); copied by scribes and preserved in the Hebrew Scriptures.",
  },
  luke: {
    writtenBy: "Luke, a doctor and travel companion of Paul, writing for Theophilus and the wider church.",
    transmitted:
      "Likely written around AD 60 (some date it later); copied in the early churches and preserved in the New Testament.",
  },
  "1-peter": {
    writtenBy: "The apostle Peter, who calls himself 'an apostle of Jesus Christ' (1:1) and 'a fellow elder, a witness of Christ's sufferings' (5:1), writing through Silvanus (5:12) to believers scattered across Asia Minor.",
    transmitted:
      "Written around AD 62–64, likely from Rome ('Babylon', 5:13); Papyrus 72 (Bodmer VII/VIII, 3rd–4th century) preserves 1 Peter nearly complete, and the letter was known to early writers such as Polycarp and received among the New Testament letters.",
  },
  john: {
    writtenBy: "Traditionally John, one of Jesus’ twelve disciples, writing so that readers may believe.",
    transmitted:
      "Likely written around AD 85–95; copied in the early churches and preserved in the New Testament.",
  },
};

const OT_FALLBACK_TRANSMISSION =
  "The date of writing is uncertain; copied by scribes and preserved in the Hebrew Scriptures.";
const NT_FALLBACK_TRANSMISSION =
  "The date of writing is uncertain; copied in the early churches and preserved in the New Testament.";

function fallbackFromIntro(slug: string, intro?: BookIntro): BookAuthorship | undefined {
  const author = intro?.author?.trim();
  const written = intro?.written?.trim();
  if (!author && !written) return undefined;
  const testament = intro?.testament ?? getRawBookIndex(slug)?.intro.testament ?? "";
  const isNt = /new testament/i.test(testament);
  return {
    writtenBy: author ? (author.endsWith(".") ? author : `${author}.`) : "The author is not named in the book.",
    transmitted: written
      ? /copied|preserved|scribes|churches/i.test(written)
        ? written
        : `${written.replace(/\.$/, "")}; ${isNt ? "copied in the early churches and preserved in the New Testament." : "copied by scribes and preserved in the Hebrew Scriptures."}`
      : isNt
        ? NT_FALLBACK_TRANSMISSION
        : OT_FALLBACK_TRANSMISSION,
  };
}

/** Authorship lines for a book hub, or undefined if none can be formed. */
export function authorshipFor(slug: string, intro?: BookIntro): BookAuthorship | undefined {
  return BOOK_AUTHORSHIP[slug] ?? fallbackFromIntro(slug, intro ?? getRawBookIndex(slug)?.intro);
}

/** Every known book slug with its two commentary lines (for review and tests). */
export function allAuthorshipLines(): { slug: string; name: string; writtenBy: string; transmitted: string }[] {
  return listBookSlugs()
    .map((slug) => {
      const book = getRawBookIndex(slug);
      const lines = authorshipFor(slug, book?.intro);
      return lines
        ? { slug, name: book?.name ?? slug, writtenBy: lines.writtenBy, transmitted: lines.transmitted }
        : undefined;
    })
    .filter((row): row is { slug: string; name: string; writtenBy: string; transmitted: string } => Boolean(row));
}
