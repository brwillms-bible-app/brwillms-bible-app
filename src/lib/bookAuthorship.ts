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
  john: {
    writtenBy: "Traditionally John, one of Jesus’ twelve disciples, writing so that readers may believe.",
    transmitted:
      "Likely written around AD 85–95; copied in the early churches and preserved in the New Testament.",
  },
  matthew: {
    writtenBy: "Traditionally Matthew (Levi), the tax collector called to be one of the Twelve, writing especially for readers steeped in Israel’s Scriptures.",
    transmitted:
      "Likely written around AD 60–85; preserved in early Greek manuscripts and placed first in the New Testament.",
  },
  mark: {
    writtenBy: "Traditionally John Mark, drawing on the eyewitness preaching of Peter.",
    transmitted:
      "Likely written around AD 55–68; preserved in early Greek manuscripts and counted among the four Gospels.",
  },
  acts: {
    writtenBy: "Luke, the physician and travel companion of Paul, writing volume two of his account for Theophilus and the wider church.",
    transmitted:
      "Likely written around AD 62–85; preserved in early Greek manuscripts and placed directly after the four Gospels.",
  },
  "2-kings": {
    writtenBy: "The author is not named; traditionally associated with later prophetic scribes.",
    transmitted:
      "It traces Israel and Judah through the fall of Samaria and Jerusalem (the date of writing is debated); copied by scribes and preserved in the Hebrew Scriptures.",
  },
  "1-chronicles": {
    writtenBy: "The author is not named; Jewish tradition links Chronicles with Ezra or a post-exilic priestly scribe drawing on royal and prophetic records.",
    transmitted:
      "Likely compiled after the return from Babylonian exile (c. 5th century BC); copied by scribes and preserved in the Hebrew Scriptures.",
  },
  ezra: {
    writtenBy: "Historically attributed to Ezra the priest and scribe, drawing on royal Persian decrees, temple records, and his own memoirs.",
    transmitted:
      "Compiled in the mid-5th century BC after the return from Babylonian exile; copied by scribes and preserved in the Hebrew Scriptures.",
  },
  nehemiah: {
    writtenBy: "Largely drawn from Nehemiah's own first-person memoirs (Nehemiah 1:1), preserved alongside Ezra as a unified Ezra–Nehemiah scroll in Hebrew tradition.",
    transmitted:
      "Compiled in the late 5th century BC after Jerusalem's walls were rebuilt under Artaxerxes I; copied by scribes and preserved in the Hebrew Scriptures.",
  },
  esther: {
    writtenBy: "The author is not named; the vivid Susa court details point to a Jewish writer familiar with 5th-century BC Persian administration.",
    transmitted:
      "Set during the reign of King Xerxes (486–465 BC) and preserved in the Hebrew Scriptures alongside the annual remembrance of Purim.",
  },
  job: {
    writtenBy: "Anonymous inspired Hebrew wisdom poet; traditionally associated with Moses or a sage of the Solomonic era.",
    transmitted:
      "Set in the patriarchal era, though its date of writing is debated; copied by scribes and preserved in the Hebrew Scriptures, with fragments among the Dead Sea Scrolls.",
  },
  psalms: {
    writtenBy:
      "A five-book anthology led by King David (73 psalms), alongside Asaph, the Sons of Korah, Solomon, Moses, Heman, and Ethan.",
    transmitted:
      "Composed across roughly a millennium from Moses to the post-exilic Temple, gathered into five books and preserved in the Hebrew Scriptures.",
  },
  proverbs: {
    writtenBy: "Primarily King Solomon (Proverbs 1:1; 10:1; 25:1), with sayings of the wise, Agur, and King Lemuel, some compiled by Hezekiah’s scribes.",
    transmitted:
      "Rooted in Solomon's reign (10th century BC), expanded by Hezekiah's royal scribes (late 8th century BC), and preserved in Israel's Wisdom Literature.",
  },
  ecclesiastes: {
    writtenBy: "The Teacher (Qoheleth, 'the son of David, king in Jerusalem'), traditionally identified with King Solomon in his reflective later years, framed by an inspired wisdom scribe.",
    transmitted:
      "Date of writing is debated (tenth to third century BC); copied by scribes and preserved in the Hebrew Scriptures, with Dead Sea Scrolls fragments.",
  },
  "song-of-solomon": {
    writtenBy: "Associated with King Solomon in its opening title ('Solomon's Song of Songs,' 1:1), reflecting Israel's royal wisdom and lyric tradition.",
    transmitted:
      "Rooted in Israel's united-kingdom era (c. 10th century BC) and preserved in the Hebrew Scriptures, including four Dead Sea Scrolls manuscripts from Qumran.",
  },
  isaiah: {
    writtenBy: "Isaiah son of Amoz, court prophet of Judah across the reigns of Uzziah, Jotham, Ahaz, and Hezekiah (Isaiah 1:1).",
    transmitted: "Composed in the late 8th–early 7th century BC, copied by scribes (including the complete Great Isaiah Scroll 1QIsa^a from Qumran, c. 125 BC), and preserved in the Hebrew Scriptures.",
  },
  jeremiah: {
    writtenBy: "The prophet Jeremiah (with his scribe Baruch, Jeremiah 36:4), ministering in Judah from Josiah’s reign to the fall of Jerusalem (627–586 BC).",
    transmitted:
      "Prophesied across c. 627–586 BC and compiled after King Jehoiachin's release in 561 BC; copied by scribes and preserved in the Hebrew Scriptures.",
  },
  lamentations: {
    writtenBy: "Not named in the book; traditionally attributed to the prophet Jeremiah mourning the destruction of Jerusalem in 586 BC.",
    transmitted:
      "Composed shortly after the Babylonian destruction of Jerusalem (586 BC), preserved in the Writings (Megilloth), and attested among the Dead Sea Scrolls (3QLam, 4QLam, 5QLam).",
  },
  ezekiel: {
    writtenBy: "Ezekiel son of Buzi, a Zadokite priest and prophet deported to Babylonia with King Jehoiachin in 597 BC (Ezekiel 1:1–3).",
    transmitted:
      "Dated visions spanning 593–571 BC by the Chebar Canal, compiled into 48 chapters and preserved in the Hebrew Scriptures (including Masada and Qumran scrolls).",
  },
  "daniel": {
    writtenBy: "Centered on Daniel, a Judean exile in Babylon and Persia (sixth century BC); scholars debate its final date of composition.",
    transmitted:
      "Written in Hebrew and Aramaic; preserved in the Hebrew Scriptures and attested by multiple Dead Sea Scrolls manuscripts from Qumran.",
  },
  hosea: {
    writtenBy: "Hosea son of Beeri (Hosea 1:1), a prophet to the northern kingdom of Israel; later disciples or scribes may have preserved and arranged his oracles.",
    transmitted:
      "Preserved among the Twelve Minor Prophets; copied by scribes in the Hebrew Scriptures and attested by Dead Sea Scrolls fragments.",
  },
  joel: {
    writtenBy: "Joel son of Pethuel (Joel 1:1); the date of his ministry in Judah is debated.",
    transmitted:
      "Preserved among the Twelve Minor Prophets, copied by scribes, and attested in Dead Sea Scrolls copies of the Minor Prophets (4QXIIc, 4QXIIg) and the Wadi Murabba'at scroll (Mur 88).",
  },
  amos: {
    writtenBy: "Amos, a shepherd and tender of sycamore-fig trees from Tekoa in Judah, whom the LORD took from following the flock to prophesy to Israel (Amos 1:1; 7:14–15).",
    transmitted:
      "Preserved among the Twelve Minor Prophets; copied by scribes in the Hebrew Scriptures and attested by Dead Sea Scrolls fragments.",
  },
  obadiah: {
    writtenBy: "Obadiah ('servant of the LORD'), a prophet otherwise unknown in Scripture; the book opens, 'This is the vision of Obadiah' (Obadiah 1:1).",
    transmitted:
      "The shortest Old Testament book, preserved among the Twelve Minor Prophets and attested by Dead Sea Scrolls manuscripts.",
  },
  jonah: {
    writtenBy: "Anonymous narrative about Jonah son of Amittai (Jonah 1:1), the prophet from Gath-hepher in the days of Jeroboam II of Israel (2 Kings 14:25); the date and author are debated.",
    transmitted:
      "Set in the 8th century BC; preserved among the Book of the Twelve (Minor Prophets) and attested in Dead Sea Scrolls and Judean Desert copies of the Twelve (4QXIIa, 4QXIIg, Mur 88).",
  },
  micah: {
    writtenBy: "Micah the Moreshite (Micah 1:1), a prophet from Moresheth in the Judean Shephelah; later disciples or scribes may have preserved and arranged his oracles.",
    transmitted:
      "Preserved among the Twelve Minor Prophets; copied by scribes in the Hebrew Scriptures and attested by Dead Sea Scrolls fragments.",
  },
  nahum: {
    writtenBy: "Nahum the Elkoshite (Nahum 1:1); nothing else is recorded about him, and the location of Elkosh is uncertain.",
    transmitted:
      "Preserved among the Twelve Minor Prophets; copied by scribes and attested by the Dead Sea Scrolls Pesher Nahum (4Q169).",
  },
  habakkuk: {
    writtenBy: "Habakkuk the prophet (Habakkuk 1:1; 3:1), usually dated to the late seventh century BC as Babylon rose to power.",
    transmitted:
      "Preserved among the Twelve Minor Prophets; copied by scribes and attested by the Qumran Pesher Habakkuk (1QpHab) from the Dead Sea Scrolls.",
  },
  "2-chronicles": {
    writtenBy: "Anonymous post-exilic chronicler (traditionally associated with Ezra), retelling Judah’s history from Solomon’s temple to Cyrus’s decree.",
    transmitted:
      "Compiled after the return from Babylon (fifth–fourth century BC); copied by scribes and preserved in the Hebrew Scriptures.",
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
