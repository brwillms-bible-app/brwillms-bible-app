import { BOOKS, findBook } from "@/lib/bible/books";
import { getRawBookIndex } from "@/lib/books";
import { BIBLE_IN_A_YEAR_BLEND_ID, buildBibleInAYearBlendDays } from "./bibleInAYearBlend";
import type { PlanBookStep, PlanCategory, ReadingDay, ReadingPassage, ReadingPlan } from "./types";

export { BIBLE_IN_A_YEAR_BLEND_ID, buildBibleInAYearBlendDays };

export const START_WITH_JOHN_ID = "start-with-john";
export const START_WITH_JOHN_DESCRIPTION = "Getting to know who Jesus is. A whole-Bible, chapter-a-day walk.";

export function bookSlug(name: string): string {
  return name.toLowerCase().replace(/\s+/g, "-");
}

export function displayBookName(name: string): string {
  return name === "Psalm" ? "Psalms" : name;
}

export function passageLabel(book: string, chapter: number, startVerse?: number, endVerse?: number): string {
  const bookName = book === "Psalm" ? "Psalm" : book;
  if (startVerse != null && endVerse != null && startVerse !== endVerse) {
    return `${bookName} ${chapter}:${startVerse}–${endVerse}`;
  }
  if (startVerse != null) return `${bookName} ${chapter}:${startVerse}`;
  return `${bookName} ${chapter}`;
}

export function chapterCount(bookName: string): number {
  const book = findBook(bookName);
  if (!book) throw new Error(`Unknown book: ${bookName}`);
  return book.chapterVerses.length;
}

/** Book-level progress for a plan day, e.g. "John · chapter 1 of 21". */
export function bookProgressLabel(day: ReadingDay): string {
  const passages = day.passages;
  if (passages.length === 0) return day.title;
  const book = passages[0].book;
  const name = displayBookName(book);
  const total = chapterCount(book);
  const sameBook = passages.every((passage) => passage.book === book);
  if (sameBook && passages.length === 1) {
    return `${name} · chapter ${passages[0].chapter} of ${total}`;
  }
  if (sameBook) {
    const first = passages[0].chapter;
    const last = passages[passages.length - 1].chapter;
    if (first === last) return `${name} · chapter ${first} of ${total}`;
    return `${name} · chapters ${first}–${last} of ${total}`;
  }
  return passages.map((passage) => passage.label).join(" · ");
}

/** Home and plan CTA, e.g. "Read John 1". Uses the chapter name, not the scene title. */
// The full reading for a plan day, e.g. "Genesis 1–4". Used by the wide Home card.
export function planDayReadingLabel(day: ReadingDay): string {
  const passages = day.passages;
  if (passages.length === 0) return day.title;
  if (passages.length === 1) return passages[0].label;
  if (!passages.some((p) => p.sceneId)) return day.title;
  const groups: { book: string; first: number; last: number; label: string }[] = [];
  for (const p of passages) {
    const prev = groups[groups.length - 1];
    if (prev && prev.book === p.book && p.chapter >= prev.last && p.chapter <= prev.last + 1) {
      prev.last = p.chapter;
    } else {
      groups.push({ book: p.book, first: p.chapter, last: p.chapter, label: passageLabel(p.book, p.chapter) });
    }
  }
  return groups.map((g) => (g.first === g.last ? g.label : g.label + "–" + g.last)).join(" · ");
}

export function readButtonLabel(day: ReadingDay): string {
  const passage = day.passages[0];
  if (!passage) return "Read";
  if (day.passages.some((item) => item.sceneId) && day.passages.length > 1) return `Read ${day.title}`;
  if (day.passages.length === 1) return `Read ${passageLabel(passage.book, passage.chapter)}`;
  const last = day.passages[day.passages.length - 1];
  if (last.book === passage.book) {
    return `Read ${passageLabel(passage.book, passage.chapter)}–${last.chapter}`;
  }
  return `Read ${passageLabel(passage.book, passage.chapter)}`;
}

/** End-of-reading confirmation, e.g. "Done with John 1". */
export function doneWithLabel(day: ReadingDay): string {
  const passage = day.passages[0];
  if (!passage) return "Done";
  if (day.passages.some((item) => item.sceneId) && day.passages.length > 1) return `Done with ${day.title}`;
  if (day.passages.length === 1) return `Done with ${passageLabel(passage.book, passage.chapter)}`;
  const last = day.passages[day.passages.length - 1];
  if (last.book === passage.book) {
    return `Done with ${passageLabel(passage.book, passage.chapter)}–${last.chapter}`;
  }
  return `Done with ${passageLabel(passage.book, passage.chapter)}`;
}

function chapterPassage(book: string, chapter: number, sceneId?: string): ReadingPassage {
  return {
    book,
    chapter,
    label: passageLabel(book, chapter),
    sceneId,
  };
}

function chaptersOf(...bookNames: string[]): { book: string; chapter: number }[] {
  const out: { book: string; chapter: number }[] = [];
  for (const name of bookNames) {
    const n = chapterCount(name);
    for (let chapter = 1; chapter <= n; chapter += 1) out.push({ book: name, chapter });
  }
  return out;
}

/** Spread `total` items across `days` days, some days getting one extra. */
function chunkSizes(total: number, days: number): number[] {
  const base = Math.floor(total / days);
  const extra = total % days;
  const extras = new Set<number>();
  for (let i = 0; i < extra; i += 1) {
    extras.add(Math.floor((i * days) / extra));
  }
  return Array.from({ length: days }, (_, i) => base + (extras.has(i) ? 1 : 0));
}

function daysFromChapterGroups(
  groups: { book: string; chapter: number }[][],
  titleFor: (passages: ReadingPassage[]) => string,
): ReadingDay[] {
  return groups.map((group, index) => {
    const passages = group.map((item) => chapterPassage(item.book, item.chapter));
    return {
      day: index + 1,
      title: titleFor(passages),
      passages,
    };
  });
}

function groupBySizes(
  items: { book: string; chapter: number }[],
  days: number,
): { book: string; chapter: number }[][] {
  const sizes = chunkSizes(items.length, days);
  const groups: { book: string; chapter: number }[][] = [];
  let cursor = 0;
  for (const size of sizes) {
    groups.push(items.slice(cursor, cursor + size));
    cursor += size;
  }
  return groups;
}

function multiChapterTitle(passages: ReadingPassage[]): string {
  if (passages.length === 0) return "";
  if (passages.length === 1) return passages[0].label;
  const first = passages[0];
  const last = passages[passages.length - 1];
  if (first.book === last.book) return `${first.book === "Psalm" ? "Psalm" : first.book} ${first.chapter}–${last.chapter}`;
  return `${first.label} – ${last.label}`;
}

/* -------------------------------------------------------------------------- */
/* Start with John: a book-order path, one chapter a day.                      */
/* -------------------------------------------------------------------------- */

/**
 * Main-path books, in the approved order. Psalms and Proverbs are not a block;
 * they are woven in as optional side readings (see weavePsalmsAndProverbs).
 * Revelation is included after the NT letters so the path finishes the New Testament.
 */
export const START_WITH_JOHN_MAIN_BOOKS = [
  "John",
  "Mark",
  "Luke",
  "Acts",
  "Genesis",
  "Romans",
  "Matthew",
  "Exodus",
  "Leviticus",
  "Numbers",
  "Deuteronomy",
  "Joshua",
  "Judges",
  "Ruth",
  "1 Samuel",
  "2 Samuel",
  "1 Kings",
  "2 Kings",
  "1 Chronicles",
  "2 Chronicles",
  "Ezra",
  "Nehemiah",
  "Esther",
  "Job",
  "Ecclesiastes",
  "Song of Solomon",
  "Isaiah",
  "Jeremiah",
  "Lamentations",
  "Ezekiel",
  "Daniel",
  "Hosea",
  "Joel",
  "Amos",
  "Obadiah",
  "Jonah",
  "Micah",
  "Nahum",
  "Habakkuk",
  "Zephaniah",
  "Haggai",
  "Zechariah",
  "Malachi",
  "1 Corinthians",
  "2 Corinthians",
  "Galatians",
  "Ephesians",
  "Philippians",
  "Colossians",
  "1 Thessalonians",
  "2 Thessalonians",
  "1 Timothy",
  "2 Timothy",
  "Titus",
  "Philemon",
  "Hebrews",
  "James",
  "1 Peter",
  "2 Peter",
  "1 John",
  "2 John",
  "3 John",
  "Jude",
  "Revelation",
] as const;

export const START_WITH_JOHN_PATH: PlanBookStep[] = [
  { name: "John" },
  { name: "Mark" },
  { name: "Luke" },
  { name: "Acts" },
  { name: "Genesis" },
  { name: "Romans" },
  {
    name: "Psalms and Proverbs",
    woven: true,
    note: "Offered as an optional side reading along the way — not a book you finish before moving on.",
  },
  { name: "Matthew" },
  { name: "Exodus" },
  { name: "Leviticus" },
  { name: "Numbers" },
  { name: "Deuteronomy" },
  { name: "Joshua" },
  { name: "Judges" },
  { name: "Ruth" },
  { name: "1 Samuel" },
  { name: "2 Samuel" },
  { name: "1 Kings" },
  { name: "2 Kings" },
  { name: "1 Chronicles", note: "1 and 2 Chronicles retell Samuel and Kings from a priestly view." },
  { name: "2 Chronicles" },
  { name: "Ezra" },
  { name: "Nehemiah" },
  { name: "Esther" },
  { name: "Job" },
  { name: "Ecclesiastes" },
  { name: "Song of Solomon" },
  { name: "Isaiah" },
  { name: "Jeremiah" },
  { name: "Lamentations" },
  { name: "Ezekiel" },
  { name: "Daniel" },
  { name: "Hosea" },
  { name: "Joel" },
  { name: "Amos" },
  { name: "Obadiah" },
  { name: "Jonah" },
  { name: "Micah" },
  { name: "Nahum" },
  { name: "Habakkuk" },
  { name: "Zephaniah" },
  { name: "Haggai" },
  { name: "Zechariah" },
  { name: "Malachi" },
  { name: "1 Corinthians" },
  { name: "2 Corinthians" },
  { name: "Galatians" },
  { name: "Ephesians" },
  { name: "Philippians" },
  { name: "Colossians" },
  { name: "1 Thessalonians" },
  { name: "2 Thessalonians" },
  { name: "1 Timothy" },
  { name: "2 Timothy" },
  { name: "Titus" },
  { name: "Philemon" },
  { name: "Hebrews" },
  { name: "James" },
  { name: "1 Peter" },
  { name: "2 Peter" },
  { name: "1 John" },
  { name: "2 John" },
  { name: "3 John" },
  { name: "Jude" },
  { name: "Revelation", note: "Included so the path finishes the New Testament." },
];

function buildStartWithJohnDays(): ReadingDay[] {
  const days: ReadingDay[] = [];
  for (let i = 0; i < START_WITH_JOHN_MAIN_BOOKS.length; i += 1) {
    const book = START_WITH_JOHN_MAIN_BOOKS[i];
    const nextBook = START_WITH_JOHN_MAIN_BOOKS[i + 1];
    const lastChapter = chapterCount(book);
    for (let chapter = 1; chapter <= lastChapter; chapter += 1) {
      const isLast = chapter === lastChapter;
      const passage = chapterPassage(book, chapter);
      days.push({
        day: days.length + 1,
        title: passage.label,
        passages: [passage],
        completesBook: isLast ? book : undefined,
        nextBook: isLast ? nextBook : undefined,
      });
    }
  }
  return weavePsalmsAndProverbs(days);
}

/**
 * Assign every Psalm and every chapter of Proverbs once, as an optional side
 * reading on early days of the path (starting on day 1). A proverb is offered
 * about every sixth side-reading day; the rest are psalms.
 */
const PSALM_119_STANZA = 8;
const PSALM_119_VERSES = 176;

function psalm119Stanzas(): ReadingPassage[] {
  const stanzas: ReadingPassage[] = [];
  for (let start = 1; start <= PSALM_119_VERSES; start += PSALM_119_STANZA) {
    const end = Math.min(start + PSALM_119_STANZA - 1, PSALM_119_VERSES);
    stanzas.push({
      book: "Psalm",
      chapter: 119,
      startVerse: start,
      endVerse: end,
      label: passageLabel("Psalm", 119, start, end),
    });
  }
  return stanzas;
}

function isDenseMainChapter(day: ReadingDay): boolean {
  const main = day.passages[0];
  if (!main) return false;
  // Keep Psalm 119 off the same day as a long or argument-heavy chapter.
  return main.book === "Romans" || (main.book === "Job" && main.chapter >= 1);
}

function weavePsalmsAndProverbs(days: ReadingDay[]): ReadingDay[] {
  const psalms: number[] = Array.from({ length: chapterCount("Psalm") }, (_, i) => i + 1).filter((n) => n !== 119);
  const proverbs: number[] = Array.from({ length: chapterCount("Proverbs") }, (_, i) => i + 1);
  let sideIndex = 0;
  const woven = days.map((day) => {
    if (psalms.length === 0 && proverbs.length === 0) return day;
    sideIndex += 1;
    const preferProverb = sideIndex % 6 === 0;
    let side: ReadingPassage | undefined;
    if (preferProverb && proverbs.length > 0) {
      const chapter = proverbs.shift()!;
      side = chapterPassage("Proverbs", chapter);
    } else if (psalms.length > 0) {
      const chapter = psalms.shift()!;
      side = chapterPassage("Psalm", chapter);
    } else if (proverbs.length > 0) {
      const chapter = proverbs.shift()!;
      side = chapterPassage("Proverbs", chapter);
    }
    return side ? { ...day, side } : day;
  });
  const stanzas = psalm119Stanzas();
  return woven.map((day) => {
    if (day.side || isDenseMainChapter(day) || stanzas.length === 0) return day;
    return { ...day, side: stanzas.shift()! };
  });
}

function buildBibleInAYearDays(): ReadingDay[] {
  const items = chaptersOf(...BOOKS.map((book) => book.name));
  return daysFromChapterGroups(groupBySizes(items, 365), multiChapterTitle);
}

function buildGospelsIn30Days(): ReadingDay[] {
  const items = chaptersOf("Matthew", "Mark", "Luke", "John");
  return daysFromChapterGroups(groupBySizes(items, 30), multiChapterTitle);
}

/** The story of Genesis in 14 days, walking the existing scenes in story order. */
const GENESIS_STORY_DAYS: { title: string; summary: string; sceneIds: string[]; start: [string, number] }[] = [
  {
    title: "Creation",
    summary: "God speaks the world into being and plants a garden.",
    sceneIds: [
      "creation-light",
      "creation-sky-sea-land",
      "creation-sun-stars-animals",
      "creation-people",
      "garden-of-eden",
    ],
    start: ["Genesis", 1],
  },
  {
    title: "The Fall",
    summary: "The garden is lost, and life east of Eden begins.",
    sceneIds: ["the-fall", "east-of-eden"],
    start: ["Genesis", 3],
  },
  {
    title: "Cain to the flood",
    summary: "Violence fills the earth, and God sends a flood.",
    sceneIds: ["cain-and-abel", "adam-to-noah", "building-the-ark", "the-flood", "dove-and-altar"],
    start: ["Genesis", 4],
  },
  {
    title: "A new start, and Babel",
    summary: "A promise in the clouds, then a tower and a scattering.",
    sceneIds: [
      "rainbow-covenant",
      "noahs-drunkenness",
      "table-of-nations",
      "tower-of-babel",
      "shem-line",
      "ur-to-haran",
    ],
    start: ["Genesis", 9],
  },
  {
    title: "Abram is called",
    summary: "Abram leaves home, parts from Lot, and meets Melchizedek.",
    sceneIds: ["abram-called", "abram-in-egypt", "abram-lot-separate", "melchizedek-blesses"],
    start: ["Genesis", 12],
  },
  {
    title: "The covenant",
    summary: "God promises a son and gives Abram a new name.",
    sceneIds: ["covenant-promise", "hagar-god-who-sees", "a-new-name", "promise-of-isaac"],
    start: ["Genesis", 15],
  },
  {
    title: "Visitors and Sodom",
    summary: "Three visitors, a plea for the city, and Lot's escape.",
    sceneIds: ["visitors-at-the-tent", "the-mob-at-lots-door", "lot-flees-sodom", "lot-in-the-cave"],
    start: ["Genesis", 18],
  },
  {
    title: "The promised son",
    summary: "Isaac is born, and Abraham is asked to trust God with him.",
    sceneIds: ["abimelech-and-abraham", "the-promised-son", "binding-of-isaac"],
    start: ["Genesis", 20],
  },
  {
    title: "Isaac and Rebekah",
    summary: "A well, a marriage, and two brothers already at odds.",
    sceneIds: [
      "burial-at-machpelah",
      "rebekah-at-the-well",
      "rebekah-goes-to-isaac",
      "abrahams-rest",
      "two-brothers",
    ],
    start: ["Genesis", 23],
  },
  {
    title: "The stolen blessing",
    summary: "Isaac's wells, a disguise, and Jacob flees.",
    sceneIds: [
      "the-promise-renewed",
      "isaac-and-rebekah-at-gerar",
      "isaac-and-the-wells",
      "the-stolen-blessing",
      "jacob-flees",
    ],
    start: ["Genesis", 26],
  },
  {
    title: "Jacob in a far country",
    summary: "A dream at Bethel, a long stay with Laban, and a quiet leaving.",
    sceneIds: [
      "the-dream-at-bethel",
      "rachel-at-the-well",
      "it-was-leah",
      "sons-in-paddan-aram",
      "jacobs-flocks",
      "jacob-leaves-laban",
      "covenant-at-mizpah",
    ],
    start: ["Genesis", 28],
  },
  {
    title: "Jacob becomes Israel",
    summary: "A wrestle in the night, a reunion, and a return home.",
    sceneIds: [
      "jacob-wrestles",
      "brothers-reconcile",
      "dinah-and-shechem",
      "return-to-bethel",
      "rachel-and-benjamin",
      "reuben-and-bilhah",
      "jacobs-twelve-sons",
      "esaus-line",
    ],
    start: ["Genesis", 32],
  },
  {
    title: "Joseph in Egypt",
    summary: "Sold, imprisoned, and then raised over the land.",
    sceneIds: [
      "joseph-to-egypt",
      "judah-and-tamar",
      "joseph-and-potiphars-wife",
      "joseph-in-prison",
      "pharaohs-dreams",
      "joseph-over-egypt",
    ],
    start: ["Genesis", 37],
  },
  {
    title: "Meant for good",
    summary: "Joseph reveals himself, the family comes down, and the book closes.",
    sceneIds: [
      "brothers-in-egypt",
      "benjamin-goes-down",
      "the-silver-cup",
      "joseph-reveals-himself",
      "jacob-goes-to-egypt",
      "jacob-before-pharaoh",
      "ephraim-and-manasseh",
      "jacobs-blessing",
      "joseph-buries-jacob",
      "meant-for-good",
    ],
    start: ["Genesis", 42],
  },
];

function sceneChapter(reference: string | undefined, fallback: number): number {
  if (!reference) return fallback;
  const named = /\s+(\d+)/.exec(reference);
  if (named) return Number(named[1]);
  const canonical = /^[A-Z0-9]+\.(\d+)\./.exec(reference);
  if (canonical) return Number(canonical[1]);
  return fallback;
}

function buildGenesisStoryDays(): ReadingDay[] {
  const book = getRawBookIndex("genesis");
  return GENESIS_STORY_DAYS.map((entry, index) => ({
    day: index + 1,
    title: entry.title,
    summary: entry.summary,
    passages: entry.sceneIds.map((id) => {
      const scene = book?.scenes.find((item) => item.id === id);
      return {
        book: "Genesis",
        chapter: sceneChapter(scene?.canonicalRef ?? scene?.reference, entry.start[1]),
        label: scene?.title ?? id,
        sceneId: id,
      };
    }),
  }));
}

const PSALMS_OF_COMFORT = [23, 27, 34, 40, 42, 46, 51, 63, 91, 103, 121, 130, 139, 16];

function buildPsalmsOfComfortDays(): ReadingDay[] {
  return PSALMS_OF_COMFORT.map((chapter, index) => {
    const passage = chapterPassage("Psalm", chapter);
    return { day: index + 1, title: passage.label, passages: [passage] };
  });
}

const LIFE_OF_JESUS: { title: string; sceneId: string; book: string; chapter: number }[] = [
  { title: "The Word Became Flesh", sceneId: "the-word-became-flesh", book: "John", chapter: 1 },
  { title: "The Lamb of God", sceneId: "the-lamb-of-god", book: "John", chapter: 1 },
  { title: "Water into Wine", sceneId: "water-into-wine", book: "John", chapter: 2 },
  { title: "The Good Shepherd", sceneId: "the-good-shepherd", book: "John", chapter: 10 },
  { title: "Jesus Washes Their Feet", sceneId: "jesus-washes-feet", book: "John", chapter: 13 },
  { title: "It Is Finished", sceneId: "the-crucifixion", book: "John", chapter: 19 },
  { title: "The Empty Tomb", sceneId: "the-empty-tomb", book: "John", chapter: 20 },
];

function buildLifeOfJesusDays(): ReadingDay[] {
  return LIFE_OF_JESUS.map((entry, index) => ({
    day: index + 1,
    title: entry.title,
    passages: [chapterPassage(entry.book, entry.chapter, entry.sceneId)],
  }));
}

function buildPlans(): ReadingPlan[] {
  const startWithJohnDays = buildStartWithJohnDays();
  const startWithJohnLength = startWithJohnDays.length;
  return [
    {
      id: START_WITH_JOHN_ID,
      title: "Start with John",
      description: START_WITH_JOHN_DESCRIPTION,
      lengthLabel: `About ${startWithJohnLength.toLocaleString("en-US")} days, roughly 3 years, one chapter a day`,
      category: "self-paced",
      tier: "free",
      path: START_WITH_JOHN_PATH,
      days: startWithJohnDays,
    },
    {
      id: "life-of-jesus",
      title: "A week with Jesus in John",
      description: "Seven scenes from the Gospel of John.",
      lengthLabel: "7 days",
      category: "targeted",
      tier: "free",
      days: buildLifeOfJesusDays(),
    },
    {
      id: "story-of-genesis",
      title: "The story of Genesis",
      description: "The beginning of the story, in two weeks.",
      lengthLabel: "14 days",
      category: "targeted",
      tier: "free",
      days: buildGenesisStoryDays(),
    },
    {
      id: "gospels-in-30-days",
      title: "The Gospels in 30 days",
      description: "Matthew, Mark, Luke, and John in a month.",
      lengthLabel: "30 days",
      category: "targeted",
      tier: "free",
      days: buildGospelsIn30Days(),
    },
    {
      id: "psalms-of-comfort",
      title: "Psalms of comfort",
      description: "Fourteen psalms for weary days.",
      lengthLabel: "14 days",
      category: "targeted",
      tier: "free",
      days: buildPsalmsOfComfortDays(),
    },
    {
      id: "bible-in-a-year",
      title: "Bible in a Year",
      description: "The whole Bible, one day at a time.",
      lengthLabel: "365 days",
      category: "bible-in-a-year",
      tier: "free",
      days: buildBibleInAYearDays(),
    },
    {
      id: BIBLE_IN_A_YEAR_BLEND_ID,
      title: "Bible in a Year (Everyday Blend)",
      description: "Old Testament, New Testament, a Psalm, and a Proverb each day.",
      lengthLabel: "365 days · ~10–12 min/day",
      category: "bible-in-a-year",
      blended: true,
      tier: "free",
      days: buildBibleInAYearBlendDays(),
    },
  ];
}

export const READING_PLANS: ReadingPlan[] = buildPlans();

export function getReadingPlan(id: string | null | undefined): ReadingPlan | undefined {
  if (!id) return undefined;
  return READING_PLANS.find((plan) => plan.id === id);
}

export function getReadingDay(plan: ReadingPlan, day: number): ReadingDay | undefined {
  return plan.days.find((entry) => entry.day === day);
}

export interface PlanCategoryMeta {
  id: PlanCategory;
  label: string;
  shortLabel: string;
  description: string;
}

export const PLAN_CATEGORIES: readonly PlanCategoryMeta[] = [
  {
    id: "bible-in-a-year",
    label: "Bible in a Year",
    shortLabel: "Bible in a Year",
    description: "Read the whole Bible in 365 days — either as a daily blend or straight through.",
  },
  {
    id: "targeted",
    label: "Targeted & short plans",
    shortLabel: "Targeted",
    description: "Focused 7- to 30-day walks through Jesus's life, Genesis, the Gospels, or Psalms.",
  },
  {
    id: "self-paced",
    label: "Whole Bible at your own pace",
    shortLabel: "Self-paced",
    description: "One unhurried chapter a day, beginning with the Gospel of John.",
  },
];

/**
 * Display order for /plans: the approachable short plans (7-day John, 14-day Genesis) first,
 * then the other plans, with the long whole-Bible-from-John (about 3 years) plan last.
 * READING_PLANS itself keeps its catalog order for everything else.
 */
const LISTING_ORDER = [
  "life-of-jesus",
  "story-of-genesis",
  "gospels-in-30-days",
  "psalms-of-comfort",
  BIBLE_IN_A_YEAR_BLEND_ID,
  "bible-in-a-year",
  START_WITH_JOHN_ID,
];

export function plansForListing(): ReadingPlan[] {
  const rank = (id: string) => {
    const i = LISTING_ORDER.indexOf(id);
    return i < 0 ? LISTING_ORDER.length : i;
  };
  return [...READING_PLANS].sort((a, b) => rank(a.id) - rank(b.id));
}

export function plansByCategory(category: PlanCategory): ReadingPlan[] {
  return plansForListing().filter((plan) => plan.category === category);
}
