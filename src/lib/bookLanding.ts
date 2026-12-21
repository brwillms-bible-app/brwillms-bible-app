/**
 * Book landing page ("Listen, Learn, Look"), the approved Ruth template (Dec 5, 2026).
 * On Dec 11, 2026 Barry asked for every book to have the same dashboard ("everything needs the
 * dashboard like Ruth"), so every live book uses it. A section with no data for a book is hidden,
 * never filled with invented content (see landingSections below).
 */
import { resumeHref, type LastScene } from "@/lib/continueProgress";
import { continueLabel } from "@/lib/resumeLabel";
import { isBeforeLocked, type TriviaBookRecord } from "@/lib/trivia";

export const LANDING_BOOK_SLUGS: readonly string[] = [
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
  "zephaniah",
  "haggai",
  "zechariah",
  "malachi",
  "matthew",
  "mark",
  "luke",
  "john",
  "acts",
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
];

export function hasLandingPage(slug: string | null | undefined): boolean {
  return Boolean(slug && LANDING_BOOK_SLUGS.includes(slug));
}

/** Compact orientation rows under the art. Our own words, not Scripture. */
export interface LandingOrientation {
  author: string;
  setIn: string;
}

const ORIENTATION: Record<string, LandingOrientation> = {
  genesis: { author: "Traditionally Moses", setIn: "Creation to Joseph in Egypt" },
  exodus: { author: "Traditionally Moses", setIn: "Egypt and Mount Sinai" },
  leviticus: { author: "Traditionally Moses", setIn: "Mount Sinai" },
  deuteronomy: { author: "Traditionally Moses", setIn: "The plains of Moab" },
  joshua: { author: "Not named", setIn: "The land of Canaan" },
  ruth: { author: "Unknown", setIn: "The days of the judges" },
  luke: { author: "Luke, Paul’s companion", setIn: "Israel under Roman rule" },
  john: { author: "Traditionally John", setIn: "Galilee, Samaria, and Judea" },
  numbers: { author: "Traditionally Moses", setIn: "Sinai to the plains of Moab" },
  judges: { author: "Not named", setIn: "Israel before the monarchy" },
  "1-samuel": { author: "Not named", setIn: "Shiloh, Judah, and Israel" },
  "2-samuel": { author: "Not named", setIn: "Hebron and Jerusalem" },
  "1-kings": { author: "Not named", setIn: "Jerusalem and the divided kingdoms" },
  "2-kings": { author: "Not named", setIn: "Israel, Judah, and Babylon" },
  "1-chronicles": { author: "Post-exilic chronicler", setIn: "Jerusalem under King David" },
  "2-chronicles": { author: "Post-exilic chronicler", setIn: "Solomon’s temple to Cyrus’s decree" },
  ezra: { author: "Ezra and the returnees", setIn: "Babylon and rebuilt Jerusalem" },
  nehemiah: { author: "Nehemiah", setIn: "Susa and the walls of Jerusalem" },
  esther: { author: "Not named", setIn: "Susa in the Persian Empire" },
  job: { author: "Not named", setIn: "The land of Uz" },
  psalms: { author: "David and Israel’s poets", setIn: "Israel’s worship across generations" },
  proverbs: { author: "Solomon and the wise", setIn: "Royal court and daily life in Israel" },
  ecclesiastes: { author: "The Teacher (Qoheleth)", setIn: "Jerusalem" },
  "song-of-solomon": { author: "Solomon", setIn: "Jerusalem and the hills of Israel" },
  isaiah: { author: "Isaiah son of Amoz", setIn: "Jerusalem and Judah" },
  jeremiah: { author: "Jeremiah and Baruch", setIn: "Judah, Jerusalem, and Egypt" },
  lamentations: { author: "Traditionally Jeremiah", setIn: "Ruined Jerusalem after 586 BC" },
  ezekiel: { author: "Ezekiel the priest", setIn: "By the Kebar River in Babylon" },
  daniel: { author: "Daniel", setIn: "Babylon and Persia" },
  hosea: { author: "Hosea son of Beeri", setIn: "Northern kingdom of Israel" },
  joel: { author: "Joel son of Pethuel", setIn: "Judah and Jerusalem" },
  amos: { author: "Amos of Tekoa", setIn: "Bethel and northern Israel" },
  obadiah: { author: "Obadiah", setIn: "Judah and Edom" },
  jonah: { author: "Not named", setIn: "Joppa, the sea, and Nineveh" },
  micah: { author: "Micah of Moresheth", setIn: "Judah, Jerusalem, and Samaria" },
  nahum: { author: "Nahum of Elkosh", setIn: "Judah, overlooking Nineveh" },
  habakkuk: { author: "Habakkuk the prophet", setIn: "Judah as Babylon rises" },
  matthew: { author: "Traditionally Matthew", setIn: "Galilee and Judea" },
  mark: { author: "John Mark", setIn: "Galilee and Jerusalem" },
  acts: { author: "Luke", setIn: "Jerusalem to Rome" },
  zephaniah: { author: "The prophet Zephaniah", setIn: "Jerusalem under King Josiah" },
  haggai: { author: "The prophet Haggai", setIn: "Jerusalem after the exile (520 BC)" },
  zechariah: { author: "The prophet Zechariah", setIn: "Jerusalem rebuilding the temple" },
  malachi: { author: "The prophet Malachi", setIn: "Post-exilic Jerusalem" },
  romans: { author: "The apostle Paul", setIn: "Written from Corinth to Rome" },
  "1-corinthians": { author: "The apostle Paul", setIn: "Written from Ephesus to Corinth" },
  "2-corinthians": { author: "The apostle Paul", setIn: "Written from Macedonia to Corinth" },
  galatians: { author: "The apostle Paul", setIn: "Churches of Galatia" },
  ephesians: { author: "The apostle Paul", setIn: "Written from prison to Ephesus" },
  philippians: { author: "The apostle Paul", setIn: "Written from prison to Philippi" },
  colossians: { author: "The apostle Paul", setIn: "Written from prison to Colossae" },
  "1-thessalonians": { author: "The apostle Paul", setIn: "Written from Corinth to Thessalonica" },
  "2-thessalonians": { author: "The apostle Paul", setIn: "Written from Corinth to Thessalonica" },
  "1-timothy": { author: "The apostle Paul", setIn: "Written to Timothy in Ephesus" },
  "2-timothy": { author: "The apostle Paul", setIn: "Paul’s final letter from Rome" },
  titus: { author: "The apostle Paul", setIn: "Written to Titus on Crete" },
  philemon: { author: "The apostle Paul", setIn: "Written from prison to Colossae" },
  hebrews: { author: "Not named", setIn: "Early Jewish-Christian believers" },
  james: { author: "James, brother of Jesus", setIn: "Believers scattered abroad" },
  "1-peter": { author: "The apostle Peter", setIn: "Churches across Asia Minor" },
  "2-peter": { author: "The apostle Peter", setIn: "Believers facing false teaching" },
  "1-john": { author: "Traditionally John", setIn: "Churches around Ephesus" },
  "2-john": { author: "The elder (John)", setIn: "A sister church in Asia Minor" },
  "3-john": { author: "The elder (John)", setIn: "Written to Gaius in Asia Minor" },
  jude: { author: "Jude, brother of James", setIn: "Early churches contending for the faith" },
  revelation: { author: "John on Patmos", setIn: "Patmos, seven churches, and heaven" },
};

export function landingOrientation(slug: string): LandingOrientation | undefined {
  return ORIENTATION[slug];
}

/* ------------------------------------------------------------------ Which sections a book has */

/** What a book actually has to show. Counts come from the book's own data; nothing is invented. */
export interface LandingCounts {
  scenes: number;
  people: number;
  maps: number;
  timeline: boolean;
  quiz: boolean;
}

export interface LandingSections {
  scenes: boolean;
  people: boolean;
  maps: boolean;
  timeline: boolean;
  /** The Quiz row in the checklist. The Learn door always stays and says "quiz coming" when there is none. */
  quiz: boolean;
}

/** A checklist group appears only when the book has something real behind it. */
export function landingSections(c: LandingCounts): LandingSections {
  return { scenes: c.scenes > 0, people: c.people > 0, maps: c.maps > 0, timeline: c.timeline, quiz: c.quiz };
}

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** Detail line on the Look door, listing only what the book really has, e.g. "8 scenes · portraits · 3 maps · timeline". */
export function lookDetailText(c: Omit<LandingCounts, "quiz">): string {
  const parts: string[] = [];
  if (c.scenes > 0) parts.push(plural(c.scenes, "scene", "scenes"), "portraits");
  else if (c.people > 0) parts.push(plural(c.people, "person", "people"));
  if (c.maps > 0) parts.push(plural(c.maps, "map", "maps"));
  if (c.timeline) parts.push("timeline");
  return parts.join(" · ");
}

/** The checklist group the Look door opens: the first one this book has. */
export function lookTargetGroup(s: LandingSections): "scenes" | "people" | "maps" | "timeline" | undefined {
  if (s.scenes) return "scenes";
  if (s.people) return "people";
  if (s.maps) return "maps";
  if (s.timeline) return "timeline";
  return undefined;
}

/* ------------------------------------------------------------------ Read / Continue */

export interface BookContinueTarget {
  chapter: number;
  href: string;
}

/**
 * The reader's saved place inside this book (from the shared pba.lastScene.v1 position), or null.
 * A saved scene in the book maps to its chapter, the same way Home's Continue resumes.
 */
export function bookContinueTarget(slug: string, last: LastScene | null | undefined): BookContinueTarget | null {
  if (!last) return null;
  const href = resumeHref(last);
  if (!href) return null;
  const match = href.split("#")[0].split("?")[0].match(/^\/(?:book|read)\/([A-Za-z0-9_-]+)\/(\d+)$/);
  if (!match || match[1] !== slug) return null;
  const chapter = Number(match[2]);
  if (!Number.isInteger(chapter) || chapter < 1) return null;
  return { chapter, href };
}

export function readButton(
  slug: string,
  bookName: string,
  target: BookContinueTarget | null,
): { label: string; href: string; kind: "read" | "continue" } {
  if (target) return { kind: "continue", label: continueLabel(bookName, target.chapter), href: target.href };
  return { kind: "read", label: `Read ${bookName}`, href: `/book/${slug}/1` };
}

/* ------------------------------------------------------------------ Doors */

export const LISTEN_COMING_LABEL = "Listen — narration coming";
export const LISTEN_COMING_SR =
  "Listen, narration not recorded yet. Opens a short explanation.";

export function listenComingNote(bookName: string): string {
  return `Narration for ${bookName} isn’t recorded yet. Every chapter is open to read now, and this door will play the recording once it exists.`;
}

export interface LearnDoor {
  kind: "none" | "fresh" | "taken";
  title: string;
  detail: string;
  /** Plain-word action shown on the door; never a padlock. */
  action?: string;
  href?: string;
}

/**
 * Learn door text. With no quiz built it says so honestly and links nowhere.
 * Once the before-reading quiz is taken it says "already taken" and offers Retake in words.
 */
export function learnDoor(
  slug: string,
  bookName: string,
  quiz: { total: number } | null,
  record: TriviaBookRecord | undefined,
): LearnDoor {
  if (!quiz) {
    return { kind: "none", title: `${bookName} quiz coming`, detail: "Not written yet. Reading is open now." };
  }
  const href = `/trivia/${slug}`;
  if (!isBeforeLocked(record)) {
    return {
      kind: "fresh",
      title: `The ${bookName} quiz`,
      detail: `${quiz.total} questions · before and after reading`,
      action: "Take the quiz",
      href,
    };
  }
  const before = record?.before
    ? `Before-reading quiz already taken (${record.before.score} of ${record.before.total}).`
    : "Before-reading quiz already taken.";
  const best = record?.after ? ` Best after reading: ${record.after.best.score} of ${record.after.best.total}.` : "";
  return {
    kind: "taken",
    title: `The ${bookName} quiz`,
    detail: `${before}${best}`,
    action: "Retake",
    href,
  };
}

/* ------------------------------------------------------------------ Checklist marks */

/** "open" is the quiet available mark; "done" (a check) only when something was actually visited or finished. */
export type ChecklistMark = "open" | "done";

export function countMark(done: number, total: number): ChecklistMark {
  return total > 0 && done >= total ? "done" : "open";
}

/** Visible header mark for an "In this book" group: a count, or a check once finished. */
export interface GroupProgressView {
  done: number;
  total: number;
  complete: boolean;
  /** Short visible count such as "3/4" or "0/1". Hidden when complete. */
  countText: string;
  /** Accessible label, e.g. "2 of 4 chapters finished" or "Quiz taken". */
  label: string;
}

export function groupProgress(done: number, total: number, incompleteLabel: string, finishedLabel: string): GroupProgressView {
  const complete = total > 0 && done >= total;
  return {
    done,
    total,
    complete,
    // A group with nothing to count shows a quiet dash, not "0/0".
    countText: total > 0 ? `${Math.max(0, done)}/${total}` : "–",
    label: complete ? finishedLabel : incompleteLabel,
  };
}

export function finishedChapterCount(keys: readonly string[], slug: string, chapters: readonly number[]): number {
  const set = new Set(keys);
  return chapters.filter((n) => set.has(`${slug}:${n}`)).length;
}

export function openedMapCount(opened: readonly string[], mapIds: readonly string[]): number {
  const set = new Set(opened);
  return mapIds.filter((id) => set.has(id)).length;
}

/** Hash targets that open a checklist group (old book-page anchors keep working). */
export const LANDING_HASH_GROUPS: Readonly<Record<string, string>> = {
  look: "scenes",
  "story-grid": "scenes",
  scenes: "scenes",
  chapters: "chapters",
  people: "people",
  "hub-cast": "people",
  maps: "maps",
  "hub-map": "maps",
  media: "maps",
  timeline: "timeline",
  quiz: "quiz",
  commandments: "commandments",
  "ten-commandments": "commandments",
};

export function groupForHash(hash: string): string | undefined {
  const key = hash.replace(/^#/, "");
  return LANDING_HASH_GROUPS[key];
}

/**
 * Scenes group meta on a book landing, derived from the data: only scenes that
 * have a painting count as illustrated (Luke's scenes are still "Art coming").
 */
export function sceneCountLabel(scenes: readonly { thumbnail?: string | null }[]): string {
  const total = scenes.length;
  const illustrated = scenes.filter((s) => Boolean(s.thumbnail)).length;
  const noun = total === 1 ? "scene" : "scenes";
  if (illustrated === total) return total + " illustrated " + noun;
  if (illustrated === 0) return total + " " + noun;
  return total + " " + noun + " (" + illustrated + " illustrated)";
}
