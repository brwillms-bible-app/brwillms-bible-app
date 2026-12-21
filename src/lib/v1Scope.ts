import lukeIndex from "@/data/books/luke.json";
import lukeCards from "@/data/cards/luke.json";
import type { BookIndex, BookSceneEntry, CastPerson, DiscussionPrompt, TimelinePeriod } from "@/lib/books";
import type { CollectionCard } from "@/lib/cards";
import type { Scene } from "@/lib/content";
import { scenes as allPlayableScenes } from "@/lib/content";
import { HIDDEN_SCENE_IDS } from "@/lib/hiddenScenes";
import { BOOKS } from "@/lib/bible/books";
import { OT_META_REGISTRY, OT_META_REGISTRY_ALL } from "@/lib/otMetaRegistry";
import { OT_CARDS_REGISTRY } from "@/lib/otCardsRegistry";

/** Emmaus covers Genesis chapters 1 through 50 (v1 = 1–3, then 4–10, then 11–25, then 26–36, then 37–39, then 40–50). */
export const GENESIS_RANGE = { book: "genesis" as const, chapters: [1, 50] as const };

/** The whole Gospel of John (1–21) is the first New Testament book. */
export const JOHN_RANGE = { book: "john" as const, chapters: [1, 21] as const };
export const JOHN_SCOPE_LABEL = `John ${JOHN_RANGE.chapters[0]}–${JOHN_RANGE.chapters[1]}`;

/** The Gospel of Luke is bundled for reading; listen is recorded through chapter 12. */
export const LUKE_RANGE = { book: "luke" as const, chapters: [1, 24] as const };
export const LUKE_SCOPE_LABEL = `Luke ${LUKE_RANGE.chapters[0]}–${LUKE_RANGE.chapters[1]}`;

/** Human label for the chapters in scope, e.g. "Genesis 1–25". Use this instead of hardcoding a range. */
export const SCOPE_LABEL = `Genesis ${GENESIS_RANGE.chapters[0]}–${GENESIS_RANGE.chapters[1]}`;

/** Canonical collection and hub order: Genesis, then the OT registry (Exodus through 1 Kings), then John. */
const POST_JOHN_SLUGS = new Set(["acts","romans","1-corinthians","2-corinthians","galatians","ephesians","philippians","colossians","1-thessalonians","2-thessalonians","1-timothy","2-timothy","titus","philemon","hebrews","james","1-peter","2-peter","1-john","2-john","3-john","jude","revelation"]);

export const COLLECTION_BOOK_ORDER: readonly string[] = [
  "genesis",
  ...OT_META_REGISTRY_ALL.map((book) => book.slug).filter((s) => !POST_JOHN_SLUGS.has(s)),
  // Luke's promise cards (Dec 19, 2026) give Luke its own album shelf, ahead of John.
  "luke",
  "john",
  ...OT_META_REGISTRY_ALL.map((book) => book.slug).filter((s) => POST_JOHN_SLUGS.has(s)),
];

/** Section / hub label for a book, e.g. "Genesis 1–50", "Ruth 1–4", "John 1–21". */
export function scopeLabelForBook(slug: string): string {
  if (slug === "genesis") return SCOPE_LABEL;
  if (slug === "john") return JOHN_SCOPE_LABEL;
  if (slug === "luke") return LUKE_SCOPE_LABEL;
  const entry = OT_META_REGISTRY_ALL.find((book) => book.slug === slug);
  const index = entry?.index as { name?: string } | undefined;
  const name = index?.name ?? slug;
  const info = BOOKS.find((b) => b.name === name || (name === "Psalms" && b.name === "Psalm") || (name === "Song of Solomon" && b.name === "Song of Songs"));
  if (info && info.chapterVerses.length > 0) {
    const last = info.chapterVerses.length;
    return last === 1 ? name + " 1" : name + " 1\u2013" + last;
  }
  return name;
}

export const V1_CARD_IDS = [
  "char-the_lord",
  "char-adam",
  "char-eve",
  "char-satan",
  "char-cain",
  "char-abel",
  "char-noah",
  "char-terah",
  "char-abram",
  "char-sarai",
  "char-lot",
  "char-pharaoh",
  "char-isaac",
  "char-rebekah",
  "char-esau",
  "char-jacob",
  "moment-in-the-beginning",
  "moment-let-there-be-light",
  "place-sky-sea-land",
  "moment-plants-and-trees",
  "moment-sun-moon-stars",
  "moment-living-creatures",
  "promise-in-gods-image",
  "moment-seventh-day-rest",
  "place-garden-of-eden",
  "moment-two-trees",
  "moment-adam-names-the-animals",
  "moment-the-serpent-speaks",
  "moment-the-fruit-is-taken",
  "promise-the-first-promise",
  "moment-garments-of-skin",
  "moment-east-of-eden",
  // Genesis 4–10 (Cain, Abel, and Noah are listed with the characters above)
  "moment-the-two-offerings",
  "moment-the-mark-of-cain",
  "moment-enoch-walked-with-god",
  "place-the-ark",
  "moment-two-by-two",
  "moment-the-flood",
  "moment-the-dove-and-olive-leaf",
  "promise-rainbow",
  "place-the-nations",
  "place-babel",
  "journey-haran-to-canaan",
  "promise-bless-all-families",
  "promise-covenant-with-abram",
  "moment-god-provides",
  "moment-lot-chooses",
  "moment-bread-and-wine",
  "char-hagar",
  "moment-the-god-who-sees",
  "promise-a-new-name",
  "moment-sarah-laughs",
  "moment-lot-flees",
  "moment-the-birthright",
  // Genesis 26–36
  "char-laban",
  "char-rachel",
  "char-leah",
  "moment-the-wells",
  "moment-the-blessing",
  "moment-jacobs-ladder",
  "place-bethel",
  "moment-wrestling-at-peniel",
  "promise-israel",
  "moment-brothers-reconcile",
  "moment-the-cloak",
  "char-abimelech",
  "moment-the-blinding",
  "moment-lot-in-the-cave",
  "moment-it-was-leah",
  "char-dinah",
  "moment-dinah",
  "char-reuben",
  "char-judah",
  "char-tamar",
  "moment-judahs-seal",
  "char-joseph",
  "moment-joseph-to-egypt",
  "moment-josephs-cloak",
  "char-benjamin",
  "char-pharaoh-joseph",
  "char-asenath",
  "char-manasseh-genesis",
  "char-ephraim",
  "moment-cupbearer-and-baker",
  "moment-pharaohs-dreams",
  "moment-joseph-vizier",
  "moment-judahs-plea",
  "moment-joseph-reveals",
  "journey-jacob-to-egypt",
  "place-goshen",
  "moment-ephraim-and-manasseh",
  "moment-jacobs-blessing",
  "promise-meant-for-good",
] as const;

export type V1CardId = (typeof V1_CARD_IDS)[number];

export const V1_SCENE_IDS = [
  "creation-light",
  "creation-sky-sea-land",
  "creation-sun-stars-animals",
  "creation-people",
  "garden-of-eden",
  "the-fall",
  "east-of-eden",
  // Genesis 4–10
  "cain-and-abel",
  "adam-to-noah",
  "building-the-ark",
  "the-flood",
  "dove-and-altar",
  "rainbow-covenant",
  "noahs-drunkenness",
  "table-of-nations",
  // Genesis 11–25
  "tower-of-babel",
  "shem-line",
  "ur-to-haran",
  "abram-called",
  "abram-in-egypt",
  "abram-lot-separate",
  "melchizedek-blesses",
  "covenant-promise",
  "hagar-god-who-sees",
  "a-new-name",
  "promise-of-isaac",
  "visitors-at-the-tent",
  "the-mob-at-lots-door",
  "lot-flees-sodom",
  "lot-in-the-cave",
  "abimelech-and-abraham",
  "the-promised-son",
  "binding-of-isaac",
  "burial-at-machpelah",
  "rebekah-at-the-well",
  "rebekah-goes-to-isaac",
  "abrahams-rest",
  "two-brothers",
  // Genesis 26–36
  "the-promise-renewed",
  "isaac-and-rebekah-at-gerar",
  "isaac-and-the-wells",
  "the-stolen-blessing",
  "jacob-flees",
  "the-dream-at-bethel",
  "rachel-at-the-well",
  "it-was-leah",
  "sons-in-paddan-aram",
  "jacobs-flocks",
  "jacob-leaves-laban",
  "covenant-at-mizpah",
  "jacob-wrestles",
  "brothers-reconcile",
  "dinah-and-shechem",
  "return-to-bethel",
  "rachel-and-benjamin",
  "reuben-and-bilhah",
  "jacobs-twelve-sons",
  "esaus-line",
  "joseph-to-egypt",
  "judah-and-tamar",
  "joseph-and-potiphars-wife",
  "joseph-in-prison",
  "pharaohs-dreams",
  "joseph-over-egypt",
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
] as const;

export type V1SceneId = (typeof V1_SCENE_IDS)[number];

/** Built playable scenes and other-book scenes that must not appear in v1 navigation. */
export const V1_HIDDEN_NAV_SCENE_IDS = HIDDEN_SCENE_IDS;

export const V1_GENESIS_FOCUS =
  "Beginnings: God creates the world, keeps Noah's family safe through the flood, scatters the nations at Babel, calls Abraham, and keeps the promise through Isaac, Jacob, and Joseph, who is sold into Egypt and later tells his brothers that God meant it for good.";

export const V1_PRIMEVAL_CAPTION =
  "Creation, the garden, the fall, Cain and Abel, Noah and the flood, the nations, and Babel (Genesis 1–11).";

/** John cards and scenes (first New Testament arc). V1_* lists stay Genesis-only. */
export const JOHN_CARD_IDS = [
  "char-jesus",
  "char-john-baptist",
  "char-andrew",
  "char-philip",
  "char-peter",
  "char-nathanael",
  "char-mary",
  "char-nicodemus",
  "char-samaritan-woman",
  "char-royal-official",
  "moment-the-word-became-flesh",
  "moment-the-dove-descends",
  "moment-water-to-wine",
  "moment-my-fathers-house",
  "moment-he-must-increase",
  "moment-fields-ripe",
  "moment-your-son-will-live",
  "moment-get-up-and-walk",
  "moment-five-loaves",
  "moment-it-is-i",
  "place-cana",
  "place-jacobs-well",
  "place-pool-of-bethesda",
  "place-sea-of-galilee",
  "journey-judea-to-galilee",
  "promise-the-light-shines",
  "promise-god-so-loved",
  "promise-living-water",
  "promise-life-from-the-son",
  "promise-bread-of-life",
  "promise-words-of-eternal-life",
  "char-man-born-blind",
  "char-martha",
  "char-mary-of-bethany",
  "char-martha-and-mary",
  "char-lazarus",
  "char-thomas",
  "char-pilate",
  "char-mary-magdalene",
  "char-beloved-disciple",
  "moment-come-and-drink",
  "moment-writing-in-the-dust",
  "moment-now-i-see",
  "moment-lazarus-come-out",
  "moment-the-anointing",
  "moment-palm-branches",
  "moment-foot-washing",
  "moment-the-rooster-crows",
  "moment-it-is-finished",
  "moment-the-empty-tomb",
  "moment-my-lord-and-my-god",
  "moment-breakfast-by-the-sea",
  "place-pool-of-siloam",
  "place-bethany",
  "place-golgotha",
  "place-the-garden-tomb",
  "journey-bethany-to-jerusalem",
  "promise-light-of-the-world",
  "promise-truth-sets-free",
  "promise-good-shepherd",
  "promise-resurrection-and-life",
  "promise-the-way",
  "promise-peace-i-leave",
  "promise-the-vine",
  "promise-that-they-may-be-one",
  "promise-take-courage",
  "promise-that-you-may-believe",
] as const;

export const JOHN_SCENE_IDS = [
  "the-word-became-flesh",
  "the-lamb-of-god",
  "come-and-see",
  "water-into-wine",
  "the-temple-courts",
  "nicodemus-at-night",
  "he-must-increase",
  "the-woman-at-the-well",
  "fields-ripe-for-harvest",
  "the-officials-son",
  "the-pool-of-bethesda",
  "the-son-gives-life",
  "feeding-the-five-thousand",
  "walking-on-the-water",
  "the-bread-of-life",
  "words-of-eternal-life",
  "the-feast-of-tabernacles",
  "rivers-of-living-water",
  "writing-in-the-dust",
  "the-light-of-the-world",
  "the-truth-will-set-you-free",
  "the-man-born-blind",
  "now-i-see",
  "the-good-shepherd",
  "the-feast-of-dedication",
  "i-am-the-resurrection",
  "lazarus-come-out",
  "the-plot-to-kill-jesus",
  "mary-anoints-jesus",
  "the-triumphal-entry",
  "the-grain-of-wheat",
  "light-has-come",
  "jesus-washes-feet",
  "and-it-was-night",
  "the-way-the-truth-and-the-life",
  "another-advocate",
  "the-true-vine",
  "grief-turned-to-joy",
  "the-high-priestly-prayer",
  "the-arrest-in-the-garden",
  "peter-denies-jesus",
  "before-pilate",
  "behold-the-man",
  "the-crucifixion",
  "the-burial",
  "the-empty-tomb",
  "my-lord-and-my-god",
  "breakfast-by-the-sea",
  "feed-my-sheep",
] as const;

/** Enabled OT registry books: every built scene and every card in the book's own files is in scope. */
const OT_SCENE_IDS: string[] = OT_META_REGISTRY.flatMap((b) =>
  (b.index as { scenes: { id: string; status: string }[] }).scenes.filter((sc) => sc.status === "built").map((sc) => sc.id),
);
const OT_CARD_IDS: string[] = OT_CARDS_REGISTRY.flatMap((b) => (b.cards as { cards: { id: string }[] }).cards.map((c) => c.id));

/** Luke's intro portrait cards stay out of My Album; only Luke's promise cards (added Dec 19, 2026) are collectible. */
const LUKE_PROMISE_CARD_IDS: string[] = (lukeCards as { cards: { id: string; type: string }[] }).cards
  .filter((c) => c.type === "promise")
  .map((c) => c.id);
const V1_CARD_ID_SET = new Set<string>([...V1_CARD_IDS, ...JOHN_CARD_IDS, ...OT_CARD_IDS, ...LUKE_PROMISE_CARD_IDS]);
/** Luke scene pages (John's coexist model): every built scene in books/luke.json, beside the chapter reader. */
const LUKE_SCENE_IDS: string[] = (lukeIndex as { scenes: { id: string; status: string }[] }).scenes
  .filter((sc) => sc.status === "built")
  .map((sc) => sc.id);
const V1_SCENE_ID_SET = new Set<string>([...V1_SCENE_IDS, ...JOHN_SCENE_IDS, ...OT_SCENE_IDS, ...LUKE_SCENE_IDS]);
const V1_HIDDEN_NAV_SET = new Set<string>(V1_HIDDEN_NAV_SCENE_IDS);

/** Chapter numbers mentioned in a Genesis passage label such as "Genesis 2:9, 2:16-17" or "Genesis 6–9". */
export function genesisChaptersInRef(passage: string): number[] {
  const trimmed = passage.trim();
  const match = trimmed.match(/^Genesis\b(.*)$/i);
  if (!match) return [];
  const rest = match[1].trim();
  if (!rest) return [];
  const chapters = new Set<number>();
  const parts = rest.split(/\s*(?:,|;|\band\b)\s*/i);
  for (const part of parts) {
    const p = part.trim();
    if (!p) continue;
    const withVerse = p.match(/^(\d+)\s*:/);
    if (withVerse) {
      chapters.add(Number(withVerse[1]));
      continue;
    }
    const range = p.match(/^(\d+)\s*[–-]\s*(\d+)$/);
    if (range) {
      const a = Number(range[1]);
      const b = Number(range[2]);
      const start = Math.min(a, b);
      const end = Math.max(a, b);
      for (let i = start; i <= end; i += 1) chapters.add(i);
      continue;
    }
    const single = p.match(/^(\d+)$/);
    if (single) chapters.add(Number(single[1]));
  }
  return [...chapters];
}

export function isGenesisPassageInV1Scope(passage: string): boolean {
  const chapters = genesisChaptersInRef(passage);
  if (chapters.length === 0) return false;
  const [start, end] = GENESIS_RANGE.chapters;
  return chapters.every((ch) => ch >= start && ch <= end);
}

export function isCardInV1Scope(card: Pick<CollectionCard, "id"> & { bookId?: string }): boolean {
  if (card.bookId === "luke") return LUKE_PROMISE_CARD_IDS.includes(card.id);
  return V1_CARD_ID_SET.has(card.id);
}

export function isBookSceneInV1Scope(scene: Pick<BookSceneEntry, "id">): boolean {
  return V1_SCENE_ID_SET.has(scene.id);
}

export function isPlayableSceneInV1Nav(scene: Pick<Scene, "id">): boolean {
  if (V1_HIDDEN_NAV_SET.has(scene.id)) return false;
  return V1_SCENE_ID_SET.has(scene.id);
}

export function visibleCards<T extends Pick<CollectionCard, "id">>(cards: T[]): T[] {
  return cards.filter((card) => isCardInV1Scope(card));
}

export function visibleBookScenes<T extends Pick<BookSceneEntry, "id">>(scenes: T[]): T[] {
  return scenes.filter((scene) => isBookSceneInV1Scope(scene));
}

export function v1HomeScenes(playable: Scene[] = allPlayableScenes): Scene[] {
  return playable.filter((scene) => isPlayableSceneInV1Nav(scene));
}

export function v1HomeScenesByBook(playable: Scene[] = allPlayableScenes): { book: string; scenes: Scene[] }[] {
  const order: string[] = [];
  const groups = new Map<string, Scene[]>();
  for (const scene of v1HomeScenes(playable)) {
    if (!groups.has(scene.book)) {
      groups.set(scene.book, []);
      order.push(scene.book);
    }
    groups.get(scene.book)!.push(scene);
  }
  return order.map((book) => ({ book, scenes: groups.get(book)! }));
}

export const V1_JOHN_FOCUS =
  "So that you may believe: John shows who Jesus is through His signs and conversations, from the Word made flesh to the cross, the empty tomb, and breakfast by the sea (John 1–21).";

/** In-scope overview routes per book. Later routes stay hidden. */
const IN_SCOPE_ROUTES: Record<string, readonly string[]> = {
  genesis: ["ur-to-haran", "haran-to-shechem", "beersheba-to-haran", "haran-to-peniel", "beersheba-to-moriah", "sodom-to-zoar", "beersheba-to-goshen"],
  john: ["judea-to-galilee", "cana-to-capernaum", "bethany-to-jerusalem"],
};

const BOOK_FOCUS: Record<string, string> = {
  genesis: V1_GENESIS_FOCUS,
  john: V1_JOHN_FOCUS,
};

const BOOK_FEATURED: Record<string, string> = {
  genesis: "creation-light",
  john: "the-word-became-flesh",
};

/** Books whose cast list is intro portraits only (no scenes to filter by). */
const INTRO_ONLY_CAST_BOOKS = new Set(["luke"]);

export function applyV1ScopeToBook(book: BookIndex): BookIndex {
  const scenes = visibleBookScenes(book.scenes);
  const sceneIds = new Set(scenes.map((scene) => scene.id));
  const periods: TimelinePeriod[] = book.periods
    .filter((period) => scenes.some((scene) => scene.timelineId === period.id))
    .map((period) =>
      period.id === "primeval" ? { ...period, caption: V1_PRIMEVAL_CAPTION } : period,
    );
  const discussions: DiscussionPrompt[] = (book.discussions ?? []).filter(
    (prompt) => !prompt.sceneId || sceneIds.has(prompt.sceneId),
  );
  // Luke has no earnable scenes yet, so its roster (intro portraits, sceneIds: []) is kept as is.
  const keepSceneLessCast = INTRO_ONLY_CAST_BOOKS.has(book.slug);
  const cast: CastPerson[] = book.cast
    .filter((person) =>
      keepSceneLessCast && person.sceneIds.length === 0
        ? true
        : person.sceneIds.some((id) => sceneIds.has(id)),
    )
    .map((person) => ({
      ...person,
      sceneIds: person.sceneIds.filter((id) => sceneIds.has(id)),
    }));
  const featured =
    scenes.find((scene) => scene.id === BOOK_FEATURED[book.slug] && scene.status === "built") ??
    scenes.find((scene) => scene.status === "built");
  return {
    ...book,
    scenes,
    periods,
    discussions,
    cast,
    timelineIds: periods.map((period) => period.id),
    featuredSceneId: featured?.id,
    // In-scope patriarchal journey routes. Later routes stay hidden.
    overviewRouteIds: IN_SCOPE_ROUTES[book.slug]
      ? book.overviewRouteIds.filter((id) => IN_SCOPE_ROUTES[book.slug].includes(id))
      : book.overviewRouteIds,
    intro: { ...book.intro, focus: BOOK_FOCUS[book.slug] ?? book.intro.focus },
  };
}
