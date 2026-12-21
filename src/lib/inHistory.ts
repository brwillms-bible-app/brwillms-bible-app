import rawEntries from "@/data/in-history.json";

export type InHistoryBook =
  | "genesis"
  | "exodus"
  | "leviticus"
  | "numbers"
  | "deuteronomy"
  | "joshua"
  | "judges"
  | "ruth"
  | "1-samuel"
  | "2-samuel"
  | "1-kings"
  | "2-kings"
  | "1-chronicles"
  | "2-chronicles"
  | "ezra"
  | "nehemiah"
  | "esther"
  | "job"
  | "psalms"
  | "proverbs"
  | "ecclesiastes"
  | "song-of-solomon"
  | "isaiah"
  | "jeremiah"
  | "lamentations"
  | "ezekiel"
  | "daniel"
  | "hosea"
  | "joel"
  | "amos"
  | "obadiah"
  | "jonah"
  | "micah"
  | "nahum"
  | "habakkuk"
  | "matthew"
  | "mark"
  | "luke"
  | "john"
  | "acts"
  | "zephaniah"
  | "haggai"
  | "zechariah"
  | "malachi"
  | "romans"
  | "1-corinthians"
  | "2-corinthians"
  | "galatians"
  | "ephesians"
  | "philippians"
  | "colossians"
  | "1-thessalonians"
  | "2-thessalonians"
  | "1-timothy"
  | "2-timothy"
  | "titus"
  | "philemon"
  | "hebrews"
  | "james"
  | "1-peter"
  | "2-peter"
  | "1-john"
  | "2-john"
  | "3-john"
  | "jude"
  | "revelation";

export interface InHistoryEntry {
  id: string;
  book: InHistoryBook;
  /** Short, scannable title of the witness or archaeological find. */
  title: string;
  /** Author/work or excavation/museum/artifact source. */
  source: string;
  /** Approximate historical date or date range. */
  date: string;
  /** 1–2 plain, warm sentences explaining what it shows. */
  summary: string;
  /** 1 honest sentence stating what it does not establish or where scholars debate it. */
  limits: string;
  /** Scene IDs in this book where this historical note applies. */
  sceneIds?: string[];
  /** Cast / person profile IDs in this book where this historical note applies. */
  personIds?: string[];
  /** Exact map pin place names in this book's maps where this archaeological note applies. */
  mapPins?: string[];
}

export const IN_HISTORY_BOOKS: readonly InHistoryBook[] = [
  "genesis",
  "exodus",
  "leviticus",
  "numbers",
  "deuteronomy",
  "joshua",
  "judges",
  "ruth",
  "1-samuel",
  "2-samuel",
  "1-kings",
  "2-kings",
  "1-chronicles",
  "2-chronicles",
  "ezra",
  "nehemiah",
  "esther",
  "job",
  "psalms",
  "proverbs",
  "ecclesiastes",
  "song-of-solomon",
  "isaiah",
  "jeremiah",
  "lamentations",
  "ezekiel",
  "daniel",
  "hosea",
  "joel",
  "amos",
  "obadiah",
  "jonah",
  "micah",
  "nahum",
  "habakkuk",
  "matthew",
  "mark",
  "luke",
  "john",
  "acts",
  "zephaniah",
  "haggai",
  "zechariah",
  "malachi",
  "romans",
  "1-corinthians",
  "2-corinthians",
  "galatians",
  "ephesians",
  "philippians",
  "colossians",
  "1-thessalonians",
  "2-thessalonians",
  "1-timothy",
  "2-timothy",
  "titus",
  "philemon",
  "hebrews",
  "james",
  "1-peter",
  "2-peter",
  "1-john",
  "2-john",
  "3-john",
  "jude",
  "revelation",
] as const;

export const IN_HISTORY_ENTRIES: readonly InHistoryEntry[] = rawEntries as InHistoryEntry[];

function norm(value: string): string {
  return value.trim().toLowerCase();
}

export function inHistoryForBook(bookSlug: string): InHistoryEntry[] {
  const slug = norm(bookSlug);
  return IN_HISTORY_ENTRIES.filter((entry) => entry.book === slug);
}

export function inHistoryForScene(sceneId: string): InHistoryEntry[] {
  return IN_HISTORY_ENTRIES.filter((entry) => entry.sceneIds?.includes(sceneId));
}

export function inHistoryForPerson(bookSlug: string, personId: string): InHistoryEntry[] {
  const slug = norm(bookSlug);
  return IN_HISTORY_ENTRIES.filter(
    (entry) => entry.book === slug && Boolean(entry.personIds?.includes(personId)),
  );
}

export function inHistoryForMapPin(bookSlug: string, placeName: string): InHistoryEntry[] {
  const slug = norm(bookSlug);
  const target = norm(placeName);
  return IN_HISTORY_ENTRIES.filter(
    (entry) =>
      entry.book === slug &&
      Boolean(entry.mapPins?.some((pin) => norm(pin) === target)),
  );
}

export function inHistoryForMapPlaces(
  bookSlug: string,
  placeNames: readonly string[],
): { placeName: string; entry: InHistoryEntry }[] {
  const seen = new Set<string>();
  const results: { placeName: string; entry: InHistoryEntry }[] = [];
  for (const placeName of placeNames) {
    for (const entry of inHistoryForMapPin(bookSlug, placeName)) {
      if (seen.has(entry.id)) continue;
      seen.add(entry.id);
      results.push({ placeName, entry });
    }
  }
  return results;
}
