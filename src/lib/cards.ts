import { isGodOrLordPerson } from "@/lib/divinePeople";
import genesisCards from "@/data/cards/genesis.json";
import johnCards from "@/data/cards/john.json";
import lukeCards from "@/data/cards/luke.json";
import { getRawBookIndex, type BookSceneEntry } from "@/lib/books";
import { COLLECTION_BOOK_ORDER, isCardInV1Scope, scopeLabelForBook } from "@/lib/v1Scope";
import { findBook } from "@/lib/bible/books";
import { parseReference } from "@/lib/bible/reference";
import { OT_CARDS_REGISTRY as OT_REGISTRY } from "@/lib/otCardsRegistry";

export type CardType = "character" | "place" | "moment" | "promise" | "journey";

export type CardAge = "youth" | "adult" | "elder";

export interface CollectionCard {
  id: string;
  title: string;
  type: CardType;
  bookId: string;
  /** Optional explicit book name or slug; bookId and passageRef are also used to tag a card to a book. */
  book?: string;
  sceneId: string | null;
  passageRef: string;
  blurb: string;
  keyMoment?: string;
  /** Card-back note when a character or miracle portrait is reused across books. */
  reuseNote?: string;
  characterId?: string;
  attire?: string;
  age?: CardAge;
  art?: string;
  era: string;
  comingSoon?: boolean;
  /** Optional realistic portrait path. When set, used on the card front. */
  portrait?: string;
  portraitPosition?: string;
  /** Intro portrait that is always shown revealed (no scene to earn it from), e.g. Luke's cast. */
  revealed?: boolean;
}

/** 5:7 painted scene vignettes for card fronts. Cards without a file stay on the Art coming placeholder. */
const FRONT_STILLS: Record<string, { src: string; objectPosition: string }> = {
  "char-abram": { src: "/art/vignettes/hebrews/char-abraham-hebrews.webp", objectPosition: "50% 18%" },
  "char-adam": { src: "/art/vignettes/char-adam.webp", objectPosition: "50% 26%" },
  "char-esau": { src: "/art/vignettes/char-esau.webp", objectPosition: "50% 20%" },
  "char-eve": { src: "/art/vignettes/char-eve.webp", objectPosition: "50% 43%" },
  "char-isaac": { src: "/art/vignettes/char-isaac.webp", objectPosition: "50% 36%" },
  "char-jacob": { src: "/art/vignettes/char-jacob.webp", objectPosition: "50% 16%" },
  "char-joseph": { src: "/art/vignettes/char-joseph.webp", objectPosition: "50% 27%" },
  "char-lot": { src: "/art/vignettes/char-lot.webp", objectPosition: "50% 29%" },
  "char-noah": { src: "/art/vignettes/2-peter/char-noah-preacher-of-righteousness.webp", objectPosition: "50% 50%" },
  "char-pharaoh": { src: "/art/vignettes/char-pharaoh.webp", objectPosition: "50% 15%" },
  "char-rebekah": { src: "/art/vignettes/char-rebekah.webp", objectPosition: "50% 39%" },
  "char-sarai": { src: "/art/vignettes/char-sarai.webp", objectPosition: "50% 37%" },
  "char-satan": { src: "/art/vignettes/char-satan.webp", objectPosition: "50% 50%" },
  "char-terah": { src: "/art/vignettes/char-terah.webp", objectPosition: "50% 50%" },
  "char-the_lord": { src: "/art/vignettes/char-the_lord.webp", objectPosition: "50% 50%" },
  "moment-adam-names-the-animals": { src: "/art/vignettes/moment-adam-names-the-animals.webp", objectPosition: "50% 50%" },
  "moment-east-of-eden": { src: "/art/vignettes/moment-east-of-eden.webp", objectPosition: "50% 50%" },
  "moment-garments-of-skin": { src: "/art/vignettes/moment-garments-of-skin.webp", objectPosition: "50% 50%" },
  "moment-seventh-day-rest": { src: "/art/vignettes/moment-seventh-day-rest.webp", objectPosition: "50% 50%" },
  "moment-the-fruit-is-taken": { src: "/art/vignettes/moment-the-fruit-is-taken.webp", objectPosition: "50% 50%" },
  "moment-two-trees": { src: "/art/vignettes/moment-two-trees.webp", objectPosition: "50% 50%" },
  "place-garden-of-eden": { src: "/art/vignettes/place-garden-of-eden.webp", objectPosition: "50% 50%" },
  "promise-the-first-promise": { src: "/art/vignettes/promise-the-first-promise.webp", objectPosition: "50% 50%" },
  "moment-god-provides": { src: "/art/vignettes/moment-god-provides.webp", objectPosition: "50% 50%" },
  "moment-in-the-beginning": { src: "/art/vignettes/moment-in-the-beginning.webp", objectPosition: "50% 50%" },
  "moment-jacob-wrestles": { src: "/art/vignettes/moment-jacob-wrestles.webp", objectPosition: "50% 50%" },
  "moment-joseph-to-egypt": { src: "/art/vignettes/moment-joseph-to-egypt.webp", objectPosition: "50% 50%" },
  "moment-let-there-be-light": { src: "/art/vignettes/moment-let-there-be-light.webp", objectPosition: "50% 50%" },
  "moment-living-creatures": { src: "/art/vignettes/moment-living-creatures.webp", objectPosition: "50% 50%" },
  "moment-plants-and-trees": { src: "/art/vignettes/moment-plants-and-trees.webp", objectPosition: "50% 50%" },
  "moment-sun-moon-stars": { src: "/art/vignettes/moment-sun-moon-stars.webp", objectPosition: "50% 50%" },
  "moment-the-flood": { src: "/art/vignettes/moment-the-flood.webp", objectPosition: "50% 50%" },
  "moment-the-serpent-speaks": { src: "/art/vignettes/moment-the-serpent-speaks.webp", objectPosition: "50% 50%" },
  "place-babel": { src: "/art/vignettes/place-babel.webp", objectPosition: "50% 50%" },
  "place-haran-to-canaan": { src: "/art/vignettes/place-haran-to-canaan.webp", objectPosition: "50% 50%" },
  "journey-haran-to-canaan": { src: "/art/vignettes/place-haran-to-canaan.webp", objectPosition: "50% 50%" },
  "place-sky-sea-land": { src: "/art/vignettes/place-sky-sea-land.webp", objectPosition: "50% 50%" },
  "promise-bless-all-families": { src: "/art/vignettes/promise-bless-all-families.webp", objectPosition: "50% 50%" },
  "promise-covenant-with-abram": { src: "/art/vignettes/promise-covenant-with-abram.webp", objectPosition: "50% 50%" },
  "promise-in-gods-image": { src: "/art/vignettes/promise-in-gods-image.webp", objectPosition: "50% 50%" },
  "promise-rainbow": { src: "/art/vignettes/promise-rainbow.webp", objectPosition: "50% 50%" },
  // Genesis 4–10
  "char-cain": { src: "/art/vignettes/jude/char-cain.webp", objectPosition: "50% 30%" },
  "char-abel": { src: "/art/vignettes/char-abel.webp", objectPosition: "50% 29%" },
  "moment-the-two-offerings": { src: "/art/vignettes/moment-the-two-offerings.webp", objectPosition: "50% 50%" },
  "moment-the-mark-of-cain": { src: "/art/vignettes/moment-the-mark-of-cain.webp", objectPosition: "50% 50%" },
  "moment-enoch-walked-with-god": { src: "/art/vignettes/moment-enoch-walked-with-god.webp", objectPosition: "50% 50%" },
  "place-the-ark": { src: "/art/vignettes/place-the-ark.webp", objectPosition: "50% 50%" },
  "moment-two-by-two": { src: "/art/vignettes/moment-two-by-two.webp", objectPosition: "50% 50%" },
  "moment-the-dove-and-olive-leaf": { src: "/art/vignettes/moment-the-dove-and-olive-leaf.webp", objectPosition: "50% 50%" },
  "place-the-nations": { src: "/art/vignettes/place-the-nations.webp", objectPosition: "50% 50%" },
  // Genesis 11–25
  "moment-lot-chooses": { src: "/art/vignettes/moment-lot-chooses.webp", objectPosition: "50% 40%" },
  "moment-bread-and-wine": { src: "/art/vignettes/moment-bread-and-wine.webp", objectPosition: "50% 40%" },
  "char-hagar": { src: "/art/vignettes/char-hagar.webp", objectPosition: "50% 30%" },
  "moment-the-god-who-sees": { src: "/art/vignettes/moment-the-god-who-sees.webp", objectPosition: "50% 45%" },
  "promise-a-new-name": { src: "/art/vignettes/promise-a-new-name.webp", objectPosition: "50% 35%" },
  "moment-sarah-laughs": { src: "/art/vignettes/moment-sarah-laughs.webp", objectPosition: "60% 35%" },
  "moment-lot-flees": { src: "/art/vignettes/moment-lot-flees.webp", objectPosition: "40% 40%" },
  "moment-the-birthright": { src: "/art/vignettes/moment-the-birthright.webp", objectPosition: "50% 40%" },
  // Genesis 26–36
  "char-laban": { src: "/art/vignettes/char-laban.webp", objectPosition: "50% 6%" },
  "char-rachel": { src: "/art/vignettes/char-rachel.webp", objectPosition: "50% 5%" },
  "char-leah": { src: "/art/vignettes/char-leah.webp", objectPosition: "50% 12%" },
  "moment-the-wells": { src: "/art/vignettes/moment-the-wells.webp", objectPosition: "50% 45%" },
  "moment-the-blessing": { src: "/art/vignettes/moment-the-blessing.webp", objectPosition: "40% 40%" },
  "moment-jacobs-ladder": { src: "/art/vignettes/moment-jacobs-ladder.webp", objectPosition: "60% 30%" },
  "place-bethel": { src: "/art/vignettes/place-bethel.webp", objectPosition: "70% 25%" },
  "moment-wrestling-at-peniel": { src: "/art/vignettes/moment-wrestling-at-peniel.webp", objectPosition: "52% 40%" },
  "promise-israel": { src: "/art/vignettes/promise-israel.webp", objectPosition: "70% 40%" },
  "moment-brothers-reconcile": { src: "/art/vignettes/moment-brothers-reconcile.webp", objectPosition: "50% 38%" },
  // Honest-preview cards (Genesis 9, 19–20, 26, 29, 34–35, 37–39)
  "moment-the-cloak": { src: "/art/vignettes/moment-the-cloak.webp", objectPosition: "50% 40%" },
  "char-abimelech": { src: "/art/vignettes/char-abimelech.webp", objectPosition: "50% 6%" },
  "moment-the-blinding": { src: "/art/vignettes/moment-the-blinding.webp", objectPosition: "50% 40%" },
  "moment-lot-in-the-cave": { src: "/art/vignettes/moment-lot-in-the-cave.webp", objectPosition: "50% 42%" },
  "moment-it-was-leah": { src: "/art/vignettes/moment-it-was-leah.webp", objectPosition: "50% 38%" },
  "char-dinah": { src: "/art/vignettes/char-dinah.webp", objectPosition: "50% 20%" },
  "moment-dinah": { src: "/art/vignettes/moment-dinah.webp", objectPosition: "50% 40%" },
  "char-reuben": { src: "/art/vignettes/char-reuben.webp", objectPosition: "50% 0%" },
  "char-judah": { src: "/art/vignettes/char-judah.webp", objectPosition: "50% 0%" },
  "char-tamar": { src: "/art/vignettes/char-tamar.webp", objectPosition: "50% 6%" },
  "moment-judahs-seal": { src: "/art/vignettes/moment-judahs-seal.webp", objectPosition: "50% 42%" },
  "moment-josephs-cloak": { src: "/art/vignettes/moment-josephs-cloak.webp", objectPosition: "50% 40%" },
  "char-benjamin": { src: "/art/vignettes/char-benjamin.webp", objectPosition: "50% 0%" },
  "char-pharaoh-joseph": { src: "/art/vignettes/char-pharaoh-joseph.webp", objectPosition: "50% 35%" },
  "char-asenath": { src: "/art/vignettes/char-asenath.webp", objectPosition: "50% 12%" },
  "moment-cupbearer-and-baker": { src: "/art/vignettes/moment-cupbearer-and-baker.webp", objectPosition: "50% 45%" },
  "moment-pharaohs-dreams": { src: "/art/vignettes/moment-pharaohs-dreams.webp", objectPosition: "50% 45%" },
  "moment-joseph-vizier": { src: "/art/vignettes/moment-joseph-vizier.webp", objectPosition: "50% 40%" },
  "moment-judahs-plea": { src: "/art/vignettes/moment-judahs-plea.webp", objectPosition: "50% 40%" },
  "moment-joseph-reveals": { src: "/art/vignettes/moment-joseph-reveals.webp", objectPosition: "50% 38%" },
  "journey-jacob-to-egypt": { src: "/art/vignettes/journey-jacob-to-egypt.webp", objectPosition: "50% 45%" },
  "place-goshen": { src: "/art/vignettes/place-goshen.webp", objectPosition: "50% 40%" },
  "moment-ephraim-and-manasseh": { src: "/art/vignettes/moment-ephraim-and-manasseh.webp", objectPosition: "50% 40%" },
  "moment-jacobs-blessing": { src: "/art/vignettes/moment-jacobs-blessing.webp", objectPosition: "50% 40%" },
  "promise-meant-for-good": { src: "/art/vignettes/promise-meant-for-good.webp", objectPosition: "50% 35%" },

  // John (char-jesus uses the portrait field)
  "char-john-baptist": { src: "/art/vignettes/char-john-baptist.webp", objectPosition: "50% 40%" },
  "char-andrew": { src: "/art/vignettes/char-andrew.webp", objectPosition: "50% 24%" },
  "char-peter": { src: "/art/vignettes/char-peter.webp", objectPosition: "50% 16%" },
  "char-nathanael": { src: "/art/vignettes/char-nathanael.webp", objectPosition: "50% 28%" },
  "char-mary": { src: "/art/vignettes/char-mary.webp", objectPosition: "50% 40%" },
  "char-nicodemus": { src: "/art/vignettes/char-nicodemus.webp", objectPosition: "50% 39%" },
  "char-samaritan-woman": { src: "/art/vignettes/char-samaritan-woman.webp", objectPosition: "50% 40%" },
  "char-royal-official": { src: "/art/vignettes/char-royal-official.webp", objectPosition: "50% 34%" },
  "moment-the-word-became-flesh": { src: "/art/vignettes/moment-the-word-became-flesh.webp", objectPosition: "50% 40%" },
  "moment-the-dove-descends": { src: "/art/vignettes/moment-the-dove-descends.webp", objectPosition: "50% 40%" },
  "moment-water-to-wine": { src: "/art/vignettes/moment-water-to-wine.webp", objectPosition: "50% 40%" },
  "moment-my-fathers-house": { src: "/art/vignettes/moment-my-fathers-house.webp", objectPosition: "50% 40%" },
  "moment-he-must-increase": { src: "/art/vignettes/moment-he-must-increase.webp", objectPosition: "50% 40%" },
  "moment-fields-ripe": { src: "/art/vignettes/moment-fields-ripe.webp", objectPosition: "50% 40%" },
  "moment-your-son-will-live": { src: "/art/vignettes/moment-your-son-will-live.webp", objectPosition: "50% 40%" },
  "moment-get-up-and-walk": { src: "/art/vignettes/moment-get-up-and-walk.webp", objectPosition: "50% 40%" },
  "moment-five-loaves": { src: "/art/vignettes/moment-five-loaves.webp", objectPosition: "50% 40%" },
  "moment-it-is-i": { src: "/art/vignettes/moment-it-is-i.webp", objectPosition: "50% 40%" },
  "place-cana": { src: "/art/vignettes/place-cana.webp", objectPosition: "50% 40%" },
  "place-jacobs-well": { src: "/art/vignettes/place-jacobs-well.webp", objectPosition: "50% 40%" },
  "place-pool-of-bethesda": { src: "/art/vignettes/place-pool-of-bethesda.webp", objectPosition: "50% 40%" },
  "place-sea-of-galilee": { src: "/art/vignettes/place-sea-of-galilee.webp", objectPosition: "50% 40%" },
  "journey-judea-to-galilee": { src: "/art/vignettes/journey-judea-to-galilee.webp", objectPosition: "50% 40%" },
  "promise-the-light-shines": { src: "/art/vignettes/promise-the-light-shines.webp", objectPosition: "50% 40%" },
  "promise-god-so-loved": { src: "/art/vignettes/promise-god-so-loved.webp", objectPosition: "50% 40%" },
  "promise-living-water": { src: "/art/vignettes/promise-living-water.webp", objectPosition: "50% 40%" },
  "promise-life-from-the-son": { src: "/art/vignettes/promise-life-from-the-son.webp", objectPosition: "50% 40%" },
  "promise-bread-of-life": { src: "/art/vignettes/promise-bread-of-life.webp", objectPosition: "50% 40%" },
  "promise-words-of-eternal-life": { src: "/art/vignettes/promise-words-of-eternal-life.webp", objectPosition: "50% 40%" },
  // John 7–21
  "char-man-born-blind": { src: "/art/vignettes/char-man-born-blind.webp", objectPosition: "50% 29%" },
  "char-martha-and-mary": { src: "/art/vignettes/char-martha-and-mary.webp", objectPosition: "50% 40%" },
  "char-lazarus": { src: "/art/vignettes/char-lazarus.webp", objectPosition: "50% 17%" },
  "char-thomas": { src: "/art/vignettes/char-thomas.webp", objectPosition: "50% 40%" },
  "char-pilate": { src: "/art/vignettes/char-pilate.webp", objectPosition: "50% 32%" },
  "char-mary-magdalene": { src: "/art/vignettes/char-mary-magdalene.webp", objectPosition: "50% 40%" },
  "char-beloved-disciple": { src: "/art/vignettes/char-beloved-disciple.webp", objectPosition: "50% 40%" },
  "moment-come-and-drink": { src: "/art/vignettes/moment-come-and-drink.webp", objectPosition: "50% 40%" },
  "moment-writing-in-the-dust": { src: "/art/vignettes/moment-writing-in-the-dust.webp", objectPosition: "50% 40%" },
  "moment-now-i-see": { src: "/art/vignettes/moment-now-i-see.webp", objectPosition: "50% 40%" },
  "moment-lazarus-come-out": { src: "/art/vignettes/moment-lazarus-come-out.webp", objectPosition: "50% 40%" },
  "moment-the-anointing": { src: "/art/vignettes/moment-the-anointing.webp", objectPosition: "50% 40%" },
  "moment-palm-branches": { src: "/art/vignettes/moment-palm-branches.webp", objectPosition: "50% 40%" },
  "moment-foot-washing": { src: "/art/vignettes/moment-foot-washing.webp", objectPosition: "50% 40%" },
  "moment-the-rooster-crows": { src: "/art/vignettes/moment-the-rooster-crows.webp", objectPosition: "50% 40%" },
  "moment-it-is-finished": { src: "/art/vignettes/moment-it-is-finished.webp", objectPosition: "50% 40%" },
  "moment-the-empty-tomb": { src: "/art/vignettes/moment-the-empty-tomb.webp", objectPosition: "50% 40%" },
  "moment-my-lord-and-my-god": { src: "/art/vignettes/moment-my-lord-and-my-god.webp", objectPosition: "50% 40%" },
  "moment-breakfast-by-the-sea": { src: "/art/vignettes/moment-breakfast-by-the-sea.webp", objectPosition: "50% 40%" },
  "place-pool-of-siloam": { src: "/art/vignettes/place-pool-of-siloam.webp", objectPosition: "50% 40%" },
  "place-bethany": { src: "/art/vignettes/place-bethany.webp", objectPosition: "50% 40%" },
  "place-golgotha": { src: "/art/vignettes/place-golgotha.webp", objectPosition: "50% 40%" },
  "place-the-garden-tomb": { src: "/art/vignettes/place-the-garden-tomb.webp", objectPosition: "50% 40%" },
  "journey-bethany-to-jerusalem": { src: "/art/vignettes/journey-bethany-to-jerusalem.webp", objectPosition: "50% 40%" },
  "promise-light-of-the-world": { src: "/art/vignettes/promise-light-of-the-world.webp", objectPosition: "50% 40%" },
  "promise-truth-sets-free": { src: "/art/vignettes/promise-truth-sets-free.webp", objectPosition: "50% 40%" },
  "promise-good-shepherd": { src: "/art/vignettes/promise-good-shepherd.webp", objectPosition: "50% 40%" },
  "promise-resurrection-and-life": { src: "/art/vignettes/promise-resurrection-and-life.webp", objectPosition: "50% 40%" },
  "promise-the-way": { src: "/art/vignettes/promise-the-way.webp", objectPosition: "50% 40%" },
  "promise-peace-i-leave": { src: "/art/vignettes/promise-peace-i-leave.webp", objectPosition: "50% 40%" },
  "promise-the-vine": { src: "/art/vignettes/promise-the-vine.webp", objectPosition: "50% 40%" },
  "promise-that-they-may-be-one": { src: "/art/vignettes/promise-that-they-may-be-one.webp", objectPosition: "50% 40%" },
  "promise-take-courage": { src: "/art/vignettes/promise-take-courage.webp", objectPosition: "50% 40%" },
  "promise-that-you-may-believe": { src: "/art/vignettes/promise-that-you-may-believe.webp", objectPosition: "50% 40%" },
};

export type CardFrontVisual =
  | { kind: "photo"; src: string; objectPosition: string }
  | { kind: "coming" };

export function cardFrontVisual(card: CollectionCard): CardFrontVisual {
  if (card.portrait) {
    return {
      kind: "photo",
      src: card.portrait,
      objectPosition: card.portraitPosition ?? "50% 12%",
    };
  }
  const mapped = FRONT_STILLS[card.id] ?? FRONT_STILLS[resolveCardId(card.id)];
  if (mapped) return { kind: "photo", src: mapped.src, objectPosition: mapped.objectPosition };
  const artSrc = (card as CollectionCard & { art?: string }).art;
  if (artSrc) return { kind: "photo", src: artSrc, objectPosition: card.portraitPosition ?? "50% 40%" };
  return { kind: "coming" };
}

interface CardFile {
  bookId: string;
  bookName: string;
  cards: CollectionCard[];
}

const files: Record<string, CardFile> = {
  genesis: genesisCards as CardFile,
  john: johnCards as CardFile,
  luke: lukeCards as CardFile,
  ...Object.fromEntries(OT_REGISTRY.map((b) => [b.slug, b.cards as CardFile])),
};

/** Built scenes used by ?demo=unlock-some to show a mixed collection. */
export const DEMO_UNLOCK_SOME_SCENE_IDS = [
  "creation-light",
  "creation-sky-sea-land",
  "creation-sun-stars-animals",
  "to-moab",
  "ruths-vow",
  "come-and-see",
] as const;

export { COLLECTION_STORAGE_KEY } from "@/lib/collectionProgressStore";

export function getCardFile(bookId: string): CardFile | undefined {
  return files[bookId];
}

export function allCollectionCards(): CollectionCard[] {
  return Object.values(files).flatMap((file) => file.cards);
}

/** Pass "all" for every book (My Collection keeps the full archive). */
export function cardsForBook(bookId: string): CollectionCard[] {
  if (bookId === "all") return allCollectionCards();
  return files[bookId]?.cards ?? [];
}

/** Cards shown in the v1 collection UI. Later Genesis cards remain in data but are paused. */
export function visibleCardsForBook(bookId: string): CollectionCard[] {
  return cardsForBook(bookId).filter((card) => isCardInV1Scope(card));
}

/** Old card ids that were renamed. Progress is stored by scene id, not card id;
 *  these aliases keep lookups and front-art maps working for the previous ids. */
export const CARD_ID_ALIASES: Record<string, string> = {
  "place-haran-to-canaan": "journey-haran-to-canaan",
  "moment-jacob-wrestles": "moment-wrestling-at-peniel",
};

export function resolveCardId(id: string): string {
  return CARD_ID_ALIASES[id] ?? id;
}

export function getCollectionCard(id: string): CollectionCard | undefined {
  const resolved = resolveCardId(id);
  return allCollectionCards().find((card) => card.id === resolved);
}

export function scenesForBook(bookId: string): BookSceneEntry[] {
  if (bookId === "all") return Object.keys(files).flatMap((id) => getRawBookIndex(id)?.scenes ?? []);
  return getRawBookIndex(bookId)?.scenes ?? [];
}

export function sceneForCard(
  card: CollectionCard,
  scenes: BookSceneEntry[] = scenesForBook(card.bookId),
): BookSceneEntry | undefined {
  if (!card.sceneId) return undefined;
  return scenes.find((scene) => scene.id === card.sceneId);
}

/** Use the card's own book scenes when the current page's list doesn't include its scene (shared narrator/God cards). */
export function scenesForEvaluatingCard(
  card: CollectionCard,
  scenes?: BookSceneEntry[],
): BookSceneEntry[] {
  const pageScenes = scenes ?? scenesForBook(card.bookId);
  if (card.sceneId && pageScenes.some((scene) => scene.id === card.sceneId)) return pageScenes;
  const home = scenesForBook(card.bookId);
  return home.length > 0 ? home : pageScenes;
}

function sceneById(scenes: BookSceneEntry[], id: string | null | undefined): BookSceneEntry | undefined {
  if (!id) return undefined;
  return scenes.find((scene) => scene.id === id);
}

/** Exodus promise cards unlock here, where God speaks, not on the book's first scene. */
export const EXODUS_PROMISE_UNLOCK_SCENE_ID = "exodus-the-burning-bush";

/**
 * Books whose promise cards unlock somewhere other than the book's first scene.
 * Every other book (including books added later) uses its first scene.
 */
export const PROMISE_UNLOCK_SCENE_OVERRIDES: Readonly<Record<string, string>> = {
  exodus: EXODUS_PROMISE_UNLOCK_SCENE_ID,
};

/**
 * Scene the reader must finish to earn this card.
 * Promise cards unlock from the book's first scene; Exodus uses the burning bush.
 * The card's `sceneId` still names the scene where the promise is spoken.
 */
export function unlockSceneIdFor(
  card: CollectionCard,
  scenes: BookSceneEntry[] = scenesForBook(card.bookId),
): string | null {
  if (card.type === "promise") {
    const book = bookSlugForCard(card) ?? card.bookId;
    const override = PROMISE_UNLOCK_SCENE_OVERRIDES[book];
    if (override) return override;
    // Always use this book's own scenes. Callers sometimes pass a mixed all-books list.
    const bookScenes = scenesForBook(book);
    return bookScenes[0]?.id ?? card.sceneId;
  }
  return card.sceneId;
}

/** A card can be earned only when its scene exists and is built (playable). */
export function isCardUnlockable(
  card: CollectionCard,
  scenes: BookSceneEntry[] = scenesForBook(card.bookId),
): boolean {
  if (card.comingSoon) return false;
  const evalScenes = scenesForEvaluatingCard(card, scenes);
  const scene = sceneForCard(card, evalScenes);
  if (!(scene && scene.status === "built")) return false;
  const unlockId = unlockSceneIdFor(card, evalScenes);
  if (!unlockId) return false;
  if (unlockId === card.sceneId) return true;
  const unlockScene = sceneById(evalScenes, unlockId) ?? sceneById(scenesForBook(card.bookId), unlockId);
  return Boolean(unlockScene && unlockScene.status === "built");
}

export function isCardComingSoon(
  card: CollectionCard,
  scenes: BookSceneEntry[] = scenesForBook(card.bookId),
): boolean {
  if (card.comingSoon) return true;
  if (!card.sceneId) return true;
  const scene = sceneForCard(card, scenesForEvaluatingCard(card, scenes));
  return !scene || scene.status === "coming-soon";
}

export function isCardUnlocked(
  card: CollectionCard,
  completedSceneIds: readonly string[],
  scenes: BookSceneEntry[] = scenesForBook(card.bookId),
): boolean {
  if (!isCardUnlockable(card, scenes) || !card.sceneId) return false;
  const unlockId = unlockSceneIdFor(card, scenes);
  return Boolean(unlockId && completedSceneIds.includes(unlockId));
}

export type CardState = "unlocked" | "locked" | "coming-soon";

export function cardState(
  card: CollectionCard,
  completedSceneIds: readonly string[],
  scenes: BookSceneEntry[] = scenesForBook(card.bookId),
): CardState {
  if (card.revealed) return "unlocked";
  const resolved = scenesForEvaluatingCard(card, scenes);
  if (isCardComingSoon(card, resolved) || !isCardUnlockable(card, resolved)) return "coming-soon";
  return isCardUnlocked(card, completedSceneIds, resolved) ? "unlocked" : "locked";
}

export function cardsForScene(sceneId: string, bookId: string): CollectionCard[] {
  return cardsForBook(bookId).filter((card) => card.sceneId === sceneId);
}

/** Cards earned by finishing this scene, including promise cards that unlock here. */
export function cardsUnlockingOnScene(sceneId: string, bookId: string): CollectionCard[] {
  const scenes = scenesForBook(bookId);
  return cardsForBook(bookId).filter(
    (card) => isCardUnlockable(card, scenes) && unlockSceneIdFor(card, scenes) === sceneId,
  );
}

/** Cards that become earned when a scene is first marked complete. */
export function cardsUnlockedByCompletingScene(
  sceneId: string,
  completedSceneIds: readonly string[],
  bookId: string,
): CollectionCard[] {
  if (completedSceneIds.includes(sceneId)) return [];
  return cardsUnlockingOnScene(sceneId, bookId);
}

export function completeScene(
  completedSceneIds: readonly string[],
  sceneId: string,
  bookId: string,
): { completedSceneIds: string[]; newlyUnlocked: CollectionCard[] } {
  const newlyUnlocked = cardsUnlockedByCompletingScene(sceneId, completedSceneIds, bookId);
  if (completedSceneIds.includes(sceneId) && newlyUnlocked.length === 0) {
    return { completedSceneIds: [...completedSceneIds], newlyUnlocked: [] };
  }
  const next = completedSceneIds.includes(sceneId)
    ? [...completedSceneIds]
    : [...completedSceneIds, sceneId];
  return { completedSceneIds: next, newlyUnlocked };
}

export function collectionCounts(
  cards: CollectionCard[],
  completedSceneIds: readonly string[],
  scenes?: BookSceneEntry[],
): { earned: number; collectible: number; comingSoon: number; total: number } {
  let earned = 0;
  let collectible = 0;
  let comingSoon = 0;
  for (const card of cards) {
    const bookScenes = scenes ?? scenesForBook(card.bookId);
    if (isCardComingSoon(card, bookScenes) || !isCardUnlockable(card, bookScenes)) {
      comingSoon += 1;
    } else {
      collectible += 1;
      if (isCardUnlocked(card, completedSceneIds, bookScenes)) earned += 1;
    }
  }
return { earned, collectible, comingSoon, total: cards.length };
}

/** Cards actually displayed in My Album (excludes divine-only entries like The LORD). */
export function albumVisibleCards(bookId: string): CollectionCard[] {
  return visibleCardsForBook(bookId).filter((card) => !isGodOrLordPerson(card.characterId ?? card.id, card.title));
}

/** Album header and Home progress share this count over every visible album card. */
export function albumCardCounts(completedSceneIds: readonly string[]): {
  earned: number;
  collectible: number;
  comingSoon: number;
  total: number;
} {
  return collectionCounts(albumVisibleCards("all"), completedSceneIds, scenesForBook("all"));
}

export function preferCollectionBook<T extends { slug: string }>(groups: T[], slug?: string | null): T[] {
  if (!slug) return groups;
  const index = groups.findIndex((group) => group.slug === slug);
  if (index <= 0) return groups;
  return [groups[index], ...groups.slice(0, index), ...groups.slice(index + 1)];
}

/** Cards shown for a collection filter. Matches the shelves in CollectionClient. */
export function cardsForCollectionFilter(cards: CollectionCard[], filter: string): CollectionCard[] {
  if (filter === "all") return cards;
  if (filter === "characters") return cards.filter((card) => card.type === "character");
  if (COLLECTION_BOOK_ORDER.includes(filter)) {
    return cards.filter((card) => bookSlugForCard(card) === filter);
  }
  return cards.filter((card) => card.type !== "character" && card.era === filter);
}

export function characterCards(bookId: string): CollectionCard[] {
  return cardsForBook(bookId).filter((card) => card.type === "character");
}

/** Canonical book slug, e.g. "genesis" or "1-samuel". */
export function bookSlugFromName(name: string): string {
  const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return slug === "psalm" ? "psalms" : slug;
}

/**
 * Book a card belongs to, for Journey scoping.
 * Prefers an explicit `book` or `bookId` field, then the book in `passageRef`.
 */
export function bookSlugForCard(card: Pick<CollectionCard, "bookId" | "passageRef"> & { book?: string }): string | undefined {
  for (const raw of [card.book, card.bookId]) {
    const value = raw?.trim();
    if (!value) continue;
    const found = findBook(value);
    return bookSlugFromName(found?.name ?? value);
  }
  const ref = card.passageRef?.trim();
  if (!ref) return undefined;
  const parsed = parseReference(ref);
  if (parsed.ok) return bookSlugFromName(parsed.passage.book.name);
  const leading = ref.match(/^(\d?\s*[A-Za-z][A-Za-z\s]*?)(?:\s+\d)/);
  if (leading) {
    const found = findBook(leading[1].trim());
    if (found) return bookSlugFromName(found.name);
  }
  return undefined;
}

/** One narrator card and one God card, reused on every book's Who's in this book list. */
export const SHARED_CAST_CARD_IDS = {
  narrator: "char-narrator",
  the_lord: "char-the_lord",
} as const;

export function sharedCastCardId(personId: string, cardId?: string): string | undefined {
  if (cardId) return cardId;
  if (personId === "narrator" || personId === "the_lord") return SHARED_CAST_CARD_IDS[personId];
  return undefined;
}

/** Resolve a roster person to a card. Narrator and God always use the single shared cards. */
export function cardForCastPerson(
  person: { id: string; cardId?: string },
  bookCards: CollectionCard[],
): CollectionCard | undefined {
  // The Narrator is only the audio narration voice, never a People/Cast entry or collectible card (Barry, Dec 20 2026).
  if (person.id === "narrator") return undefined;
  const sharedId = sharedCastCardId(person.id, person.cardId);
  if (sharedId) return getCollectionCard(sharedId) ?? bookCards.find((card) => card.id === sharedId);
  return bookCards.find((card) => card.characterId === person.id);
}

/** Character cards tagged to a Journey book, plus the shared narrator and God cards when the roster references them. My Collection should not use this filter. */
export function characterCardsForJourney(
  bookId: string,
  cards: CollectionCard[] = allCollectionCards(),
): CollectionCard[] {
  const slug = bookSlugFromName(bookId);
  const bookCards = cards.filter((card) => card.type === "character" && bookSlugForCard(card) === slug);
  const people = getRawBookIndex(slug)?.cast ?? [];
  const seen = new Set(bookCards.map((card) => card.id));
  const shared: CollectionCard[] = [];
  for (const person of people) {
    if (person.id === "narrator") continue;
    const sharedId = sharedCastCardId(person.id, person.cardId);
    if (!sharedId || seen.has(sharedId)) continue;
    const card = getCollectionCard(sharedId) ?? cards.find((c) => c.id === sharedId);
    if (!card || card.type !== "character") continue;
    shared.push(card);
    seen.add(card.id);
  }
  return [...shared, ...bookCards.filter((card) => !shared.some((s) => s.id === card.id))];
}


export function storyCards(bookId: string): CollectionCard[] {
  return cardsForBook(bookId).filter((card) => card.type !== "character");
}

export const ERA_ORDER = ["Guide", "Primeval", "Patriarchs", "Egypt", "Life of Jesus"] as const;

export function groupCardsByEra(cards: CollectionCard[]): { era: string; cards: CollectionCard[] }[] {
  const groups = new Map<string, CollectionCard[]>();
  for (const card of cards) {
    const list = groups.get(card.era) ?? [];
    list.push(card);
    groups.set(card.era, list);
  }
  const known = ERA_ORDER.filter((era) => groups.has(era)).map((era) => ({
    era,
    cards: groups.get(era)!,
  }));
  const extra = [...groups.keys()]
    .filter((era) => !ERA_ORDER.includes(era as (typeof ERA_ORDER)[number]))
    .map((era) => ({ era, cards: groups.get(era)! }));
  return [...known, ...extra];
}

export interface CollectionBookGroup {
  slug: string;
  label: string;
  cards: CollectionCard[];
}

/**
 * Group cards into book sections in canonical order (Genesis, then Exodus…1 Kings, then John).
 * A card's section is its book (book / bookId / passageRef), never a fallback Genesis bucket.
 */
export function collectionSectionForCard(
  card: Pick<CollectionCard, "bookId" | "passageRef"> & { book?: string },
): string | undefined {
  return bookSlugForCard(card);
}

export function groupCardsByBook(cards: CollectionCard[]): CollectionBookGroup[] {
  const groups = new Map<string, CollectionCard[]>();
  for (const card of cards) {
    const slug = collectionSectionForCard(card);
    if (!slug) continue;
    const list = groups.get(slug) ?? [];
    list.push(card);
    groups.set(slug, list);
  }
  const known = COLLECTION_BOOK_ORDER.filter((slug) => groups.has(slug)).map((slug) => ({
    slug,
    label: scopeLabelForBook(slug),
    cards: groups.get(slug)!,
  }));
  const extra = [...groups.keys()]
    .filter((slug) => !COLLECTION_BOOK_ORDER.includes(slug))
    .map((slug) => ({
      slug,
      label: scopeLabelForBook(slug),
      cards: groups.get(slug)!,
    }));
  return [...known, ...extra];
}

export function typeLabel(type: CardType): string {
  switch (type) {
    case "character":
      return "Character";
    case "place":
      return "Place";
    case "moment":
      return "Moment";
    case "promise":
      return "Promise";
    case "journey":
      return "Journey";
  }
}

export type UnlockTarget =
  | { kind: "route"; href: string; label: string; via: "scene" | "chapter" }
  | { kind: "coming-soon" };

/** Where a locked card is earned. Built scenes win; otherwise a chapter if mapped; else coming soon. */
export function unlockTarget(
  card: CollectionCard,
  scenes: BookSceneEntry[] = scenesForBook(card.bookId),
): UnlockTarget {
  if (card.comingSoon) return { kind: "coming-soon" };
  const unlockScene = sceneById(scenes, unlockSceneIdFor(card, scenes));
  if (unlockScene && unlockScene.status === "built") {
    return { kind: "route", href: `/scene/${unlockScene.id}`, label: unlockScene.title, via: "scene" };
  }
  const scene = sceneForCard(card, scenes);
  if (scene && scene.status === "built") {
    return { kind: "route", href: `/scene/${scene.id}`, label: scene.title, via: "scene" };
  }
  const chapter = (card as CollectionCard & { chapterHref?: string }).chapterHref;
  if (typeof chapter === "string" && chapter.startsWith("/book/")) {
    return { kind: "route", href: chapter, label: card.passageRef, via: "chapter" };
  }
  // Quizzes are not reachable from the UI, so quiz-only cards stay coming soon.
  return { kind: "coming-soon" };
}

export function lockedCardAriaLabel(card: CollectionCard, target: UnlockTarget = unlockTarget(card)): string {
  if (target.kind === "coming-soon") return `${card.title}. Coming soon.`;
  return `Unlock: open ${target.label}. ${card.title}`;
}

/** Scene name on a locked album card. Promise cards name the scene that unlocks them. */
export function lockedSceneLabel(
  card: CollectionCard,
  scenes: BookSceneEntry[] = scenesForBook(card.bookId),
): string {
  if (card.type === "promise") {
    const target = unlockTarget(card, scenes);
    if (target.kind === "route") return target.label;
  }
  const scene = sceneForCard(card, scenes);
  return scene?.title ?? card.passageRef;
}
