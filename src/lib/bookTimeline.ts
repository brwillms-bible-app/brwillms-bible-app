import {
  getBookIndex,
  getRawBookIndex,
  timelinePeriods,
  scenesInStoryOrder,
  type BookIndex,
  type BookSceneEntry,
  type TimelinePeriod,
} from "@/lib/books";
import { builtBookSlugs, switcherBookList } from "@/lib/bookSwitcher";

/**
 * Book timeline card: every book gets one compact card (see docs/book-template-timeline.md).
 * Generic on purpose: it is built from the book's index data alone, with no per-book code and no dates.
 *
 *  - events mode   (12 events or fewer): one dot per event. Events are the book's `timelineEvents` if it lists
 *                  them, otherwise its built scenes in `order`.
 *  - sections mode (more than 12 events): the dots are 5 to 10 main sections (`timelineSections`, or an automatic
 *                  split by chapter); tapping one swaps in that section's events inside the same card.
 *  - era mode      (no scenes and no events): one dot per era the book sits in.
 */

/** Up to this many events get one dot each; longer books use sections. */
export const TIMELINE_DOT_LIMIT = 12;
export const TIMELINE_SECTION_MIN = 5;
export const TIMELINE_SECTION_MAX = 10;

export interface TimelineEvent {
  id: string;
  title: string;
  /** Short dot label. */
  label: string;
  /** BSB reference (era mode: the era caption). */
  reference: string;
  /** Built scene this event opens, when there is one. */
  sceneId?: string;
  thumbnail?: string;
}

export interface TimelineSection {
  id: string;
  label: string;
  /** First verse to last verse of the section, e.g. "Genesis 1:1-2:25". */
  reference: string;
  events: TimelineEvent[];
}

export type TimelineCardMode = "events" | "sections" | "era";

export interface BookTimelineNeighbor {
  slug: string;
  name: string;
  /** Only enabled books open; the rest say "Not open yet". */
  open: boolean;
}

export interface BookTimeline {
  slug: string;
  name: string;
  /** Generated heading: "Ruth's timeline" or "Genesis timeline". Never hand-written per book. */
  heading: string;
  /** Media timeline blurb, or glance.when / the era caption when the book has none. */
  blurb: string;
  /** Era phrase on the card ("in the days of the judges"). */
  phrase: string;
  mode: TimelineCardMode;
  /** Every event in story order (empty in era mode: dots are in `events` too, but the count is 0). */
  events: TimelineEvent[];
  /** Number shown in "N events"; 0 in era mode. */
  eventCount: number;
  sections?: TimelineSection[];
  before?: BookTimelineNeighbor;
  after?: BookTimelineNeighbor;
}

export type TimelineSource = Pick<BookIndex, "slug" | "name" | "scenes" | "timelineIds"> &
  Partial<Pick<BookIndex, "timelineEvents" | "timelineSections" | "timelinePhrase" | "media" | "glance">>;

/**
 * All 66 books in print order, with the slug and display name the app uses
 * (Song of Songs, not Song of Solomon; Psalms, not Psalm).
 */
export const TIMELINE_BOOKS: readonly { slug: string; name: string }[] = [
  { slug: "genesis", name: "Genesis" },
  { slug: "exodus", name: "Exodus" },
  { slug: "leviticus", name: "Leviticus" },
  { slug: "numbers", name: "Numbers" },
  { slug: "deuteronomy", name: "Deuteronomy" },
  { slug: "joshua", name: "Joshua" },
  { slug: "judges", name: "Judges" },
  { slug: "ruth", name: "Ruth" },
  { slug: "1-samuel", name: "1 Samuel" },
  { slug: "2-samuel", name: "2 Samuel" },
  { slug: "1-kings", name: "1 Kings" },
  { slug: "2-kings", name: "2 Kings" },
  { slug: "1-chronicles", name: "1 Chronicles" },
  { slug: "2-chronicles", name: "2 Chronicles" },
  { slug: "ezra", name: "Ezra" },
  { slug: "nehemiah", name: "Nehemiah" },
  { slug: "esther", name: "Esther" },
  { slug: "job", name: "Job" },
  { slug: "psalms", name: "Psalms" },
  { slug: "proverbs", name: "Proverbs" },
  { slug: "ecclesiastes", name: "Ecclesiastes" },
  { slug: "song-of-songs", name: "Song of Songs" },
  { slug: "isaiah", name: "Isaiah" },
  { slug: "jeremiah", name: "Jeremiah" },
  { slug: "lamentations", name: "Lamentations" },
  { slug: "ezekiel", name: "Ezekiel" },
  { slug: "daniel", name: "Daniel" },
  { slug: "hosea", name: "Hosea" },
  { slug: "joel", name: "Joel" },
  { slug: "amos", name: "Amos" },
  { slug: "obadiah", name: "Obadiah" },
  { slug: "jonah", name: "Jonah" },
  { slug: "micah", name: "Micah" },
  { slug: "nahum", name: "Nahum" },
  { slug: "habakkuk", name: "Habakkuk" },
  { slug: "zephaniah", name: "Zephaniah" },
  { slug: "haggai", name: "Haggai" },
  { slug: "zechariah", name: "Zechariah" },
  { slug: "malachi", name: "Malachi" },
  { slug: "matthew", name: "Matthew" },
  { slug: "mark", name: "Mark" },
  { slug: "luke", name: "Luke" },
  { slug: "john", name: "John" },
  { slug: "acts", name: "Acts" },
  { slug: "romans", name: "Romans" },
  { slug: "1-corinthians", name: "1 Corinthians" },
  { slug: "2-corinthians", name: "2 Corinthians" },
  { slug: "galatians", name: "Galatians" },
  { slug: "ephesians", name: "Ephesians" },
  { slug: "philippians", name: "Philippians" },
  { slug: "colossians", name: "Colossians" },
  { slug: "1-thessalonians", name: "1 Thessalonians" },
  { slug: "2-thessalonians", name: "2 Thessalonians" },
  { slug: "1-timothy", name: "1 Timothy" },
  { slug: "2-timothy", name: "2 Timothy" },
  { slug: "titus", name: "Titus" },
  { slug: "philemon", name: "Philemon" },
  { slug: "hebrews", name: "Hebrews" },
  { slug: "james", name: "James" },
  { slug: "1-peter", name: "1 Peter" },
  { slug: "2-peter", name: "2 Peter" },
  { slug: "1-john", name: "1 John" },
  { slug: "2-john", name: "2 John" },
  { slug: "3-john", name: "3 John" },
  { slug: "jude", name: "Jude" },
  { slug: "revelation", name: "Revelation" },
];

/**
 * Books named for a person. These take an apostrophe s: "Ruth's timeline",
 * "1 Samuel's timeline", "Titus's timeline". Every other book has no apostrophe:
 * "Genesis timeline", "Judges timeline", "Romans timeline".
 * The set is keyed by slug; timelineHeading() also accepts the display name.
 */
export const PERSON_NAMED_BOOK_SLUGS: ReadonlySet<string> = new Set([
  "joshua",
  "ruth",
  "1-samuel",
  "2-samuel",
  "ezra",
  "nehemiah",
  "esther",
  "job",
  "isaiah",
  "jeremiah",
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
  "zephaniah",
  "haggai",
  "zechariah",
  "malachi",
  "matthew",
  "mark",
  "luke",
  "john",
  "1-timothy",
  "2-timothy",
  "titus",
  "philemon",
  "james",
  "1-peter",
  "2-peter",
  "1-john",
  "2-john",
  "3-john",
  "jude",
]);

/** Alternate keys that still resolve to a book in TIMELINE_BOOKS. */
const TIMELINE_BOOK_ALIASES: Record<string, string> = {
  psalm: "psalms",
  "song-of-solomon": "song-of-songs",
  "song of solomon": "song-of-songs",
  songs: "song-of-songs",
};

/** Resolve a slug or display name (or a known alias) to the canonical book. */
export function resolveTimelineBook(slugOrName: string): { slug: string; name: string } | undefined {
  const raw = slugOrName.trim();
  if (!raw) return undefined;
  const key = raw.toLowerCase();
  const dashed = key.replace(/\s+/g, "-");
  const found = TIMELINE_BOOKS.find((b) => b.slug === key || b.slug === dashed || b.name.toLowerCase() === key);
  if (found) return found;
  const alias = TIMELINE_BOOK_ALIASES[key] ?? TIMELINE_BOOK_ALIASES[dashed];
  return alias ? TIMELINE_BOOKS.find((b) => b.slug === alias) : undefined;
}

export function isPersonNamedBook(slugOrName: string): boolean {
  const book = resolveTimelineBook(slugOrName);
  return book ? PERSON_NAMED_BOOK_SLUGS.has(book.slug) : false;
}

/** The one heading rule. Accepts a slug or a display name. */
export function timelineHeading(slugOrName: string): string {
  const book = resolveTimelineBook(slugOrName);
  const name = book?.name ?? slugOrName.trim();
  const person = book ? PERSON_NAMED_BOOK_SLUGS.has(book.slug) : false;
  return person ? `${name}'s timeline` : `${name} timeline`;
}

/** The "See the timeline" link is shown only when a book has at least one built scene. */
export function hasBookTimeline(scenes: readonly Pick<BookSceneEntry, "status">[]): boolean {
  return scenes.some((s) => s.status === "built");
}

export function bookTimelineHref(slug: string): string {
  return `/timeline?book=${encodeURIComponent(slug)}`;
}

export function bookTimelineWholeHref(slug: string): string {
  return `/timeline?book=${encodeURIComponent(slug)}&view=whole#you-are-here`;
}

export function bookMapHref(slug: string): string {
  return `/book/${slug}#hub-map`;
}

export function bookHeading(book: Pick<BookIndex, "name" | "media"> & { slug?: string }): { heading: string; blurb?: string } {
  const item = book.media?.find((m) => m.kind === "timeline");
  return { heading: timelineHeading(book.slug ?? book.name), blurb: item?.blurb?.trim() || undefined };
}

interface ParsedRef {
  book: string;
  c1: number;
  v1: number;
  c2: number;
  v2: number;
}

/** "Genesis 1:1-5", "Genesis 27:41-28:9", "Ruth 1:1". Null when the reference is not in that shape. */
export function parseReference(ref: string): ParsedRef | null {
  const m = /^(.+?) (\d+):(\d+)(?:-(?:(\d+):)?(\d+))?$/.exec(ref.trim());
  if (!m) return null;
  const c1 = Number(m[2]);
  const v1 = Number(m[3]);
  const c2 = m[4] ? Number(m[4]) : c1;
  const v2 = m[5] ? Number(m[5]) : v1;
  return { book: m[1]!, c1, v1, c2, v2 };
}

export function referenceRange(first: string, last: string): string {
  const a = parseReference(first);
  const b = parseReference(last);
  if (!a || !b) return first === last ? first : `${first} to ${last}`;
  const end = b.c2 === a.c1 ? `${b.v2}` : `${b.c2}:${b.v2}`;
  if (a.c1 === b.c2 && a.v1 === b.v2) return `${a.book} ${a.c1}:${a.v1}`;
  return `${a.book} ${a.c1}:${a.v1}-${end}`;
}

function sceneEvent(s: BookSceneEntry): TimelineEvent {
  return { id: s.id, title: s.title, label: s.title, reference: s.reference, sceneId: s.id, thumbnail: s.thumbnail || undefined };
}

/** Automatic sections for a long book with no `timelineSections`: equal parts, nudged to a chapter change. */
function autoSections(events: TimelineEvent[]): TimelineSection[] {
  const n = events.length;
  const k = Math.min(TIMELINE_SECTION_MAX - 2, Math.max(TIMELINE_SECTION_MIN, Math.round(n / 7)));
  const chapterOf = (e: TimelineEvent) => parseReference(e.reference)?.c1;
  const cuts: number[] = [0];
  for (let i = 1; i < k; i++) {
    let at = Math.round((i * n) / k);
    const limit = Math.round(((i + 1) * n) / k) - 1;
    const start = at;
    while (at < limit && at - start < 3 && chapterOf(events[at]!) === chapterOf(events[at - 1]!)) at++;
    if (chapterOf(events[at]!) === chapterOf(events[at - 1]!)) at = start;
    if (at > cuts[cuts.length - 1]!) cuts.push(at);
  }
  cuts.push(n);
  return cuts.slice(0, -1).map((from, i) => {
    const part = events.slice(from, cuts[i + 1]);
    const c1 = chapterOf(part[0]!);
    const c2 = parseReference(part[part.length - 1]!.reference)?.c2 ?? c1;
    const label = c1 === undefined ? `Part ${i + 1}` : c1 === c2 ? `Chapter ${c1}` : `Chapters ${c1}\u2013${c2}`;
    return { id: `part-${i + 1}`, label, reference: referenceRange(part[0]!.reference, part[part.length - 1]!.reference), events: part };
  });
}

function authoredSections(book: TimelineSource, events: TimelineEvent[]): TimelineSection[] | null {
  const defs = book.timelineSections;
  if (!defs?.length) return null;
  const starts = defs.map((d) => events.findIndex((e) => e.sceneId === d.fromSceneId));
  const ok = starts[0] === 0 && starts.every((s, i) => s >= 0 && (i === 0 || s > starts[i - 1]!));
  if (!ok) return null;
  return defs.map((d, i) => {
    const part = events.slice(starts[i]!, i + 1 < defs.length ? starts[i + 1] : events.length);
    return { id: d.id, label: d.label, reference: referenceRange(part[0]!.reference, part[part.length - 1]!.reference), events: part };
  });
}

function eraEvents(periods: TimelinePeriod[]): TimelineEvent[] {
  return periods.slice(0, 3).map((p) => ({ id: p.id, title: p.label, label: p.label, reference: p.caption ?? "" }));
}

/** Build the card data for one book. Never returns an empty timeline: a book with no data gets one era dot. */
export function buildBookTimeline(book: TimelineSource): BookTimeline {
  const built = scenesInStoryOrder(book as BookIndex).filter((s) => s.status === "built");
  const byId = new Map(built.map((s) => [s.id, s]));
  const periods = book.timelineIds
    .map((id) => timelinePeriods.find((p) => p.id === id))
    .filter((p): p is TimelinePeriod => Boolean(p))
    .sort((a, b) => a.order - b.order);

  const defs = book.timelineEvents ?? [];
  const events: TimelineEvent[] = defs.length
    ? defs.map((d) => {
        const scene = d.sceneId ? byId.get(d.sceneId) : undefined;
        return {
          id: d.id,
          title: d.title,
          label: d.label ?? d.title,
          reference: d.reference,
          sceneId: scene?.id,
          thumbnail: scene?.thumbnail || undefined,
        };
      })
    : built.map(sceneEvent);

  const { heading, blurb } = bookHeading(book);
  const phrase = book.timelinePhrase ?? periods[0]?.phrase ?? "in the Bible story";
  const base = {
    slug: book.slug,
    name: book.name,
    heading,
    blurb: blurb ?? book.glance?.when ?? periods[0]?.caption ?? "",
    phrase,
  };

  if (events.length === 0) {
    return { ...base, mode: "era", events: eraEvents(periods), eventCount: 0 };
  }
  if (events.length <= TIMELINE_DOT_LIMIT) {
    return { ...base, mode: "events", events, eventCount: events.length };
  }
  const sections = authoredSections(book, events) ?? autoSections(events);
  return { ...base, mode: "sections", events, eventCount: events.length, sections };
}

function neighborFor(slug: string, offset: -1 | 1, open: Set<string>): BookTimelineNeighbor | undefined {
  const list = switcherBookList();
  const at = list.findIndex((b) => b.slug === slug);
  const other = at < 0 ? undefined : list[at + offset];
  return other ? { slug: other.slug, name: other.name, open: open.has(other.slug) } : undefined;
}

/** Null only when the slug is not an enabled book. A book with no scenes still gets a one-dot era card. */
export function bookTimeline(slug: string | undefined | null): BookTimeline | null {
  if (!slug) return null;
  const book = getBookIndex(slug);
  if (!book) return null;
  const open = new Set(builtBookSlugs());
  return {
    // Scenes come from the scoped view; era ids from the full index (the scoped view drops eras with no scenes).
    ...buildBookTimeline({ ...book, timelineIds: getRawBookIndex(slug)?.timelineIds ?? book.timelineIds }),
    before: neighborFor(book.slug, -1, open),
    after: neighborFor(book.slug, 1, open),
  };
}
