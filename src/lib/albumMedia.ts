import { isGodOrLordPerson } from "@/lib/divinePeople";
import { findBookScene, getBookIndex, listBookSlugs } from "@/lib/books";
import { bookNumberForSlug } from "@/lib/bookSections";
import { maps, routes, getScene } from "@/lib/content";
import {
  cardFrontVisual,
  visibleCardsForBook,
  type CollectionCard,
} from "@/lib/cards";

export type AlbumExploreView = "maps" | "timeline" | "portraits" | "genealogy";

export const ALBUM_EXPLORE_VIEWS: { id: AlbumExploreView; label: string; blurb: string }[] = [
  { id: "maps", label: "Maps", blurb: "Every book map and journey route, in one place." },
  { id: "timeline", label: "Timeline", blurb: "The whole Bible, in story order." },
  { id: "portraits", label: "Portraits", blurb: "People of the story, as their cards are earned." },
  { id: "genealogy", label: "Genealogy", blurb: "Family-line paintings, plus the interactive family tree." },
];

export type AlbumMapEntry = {
  id: string;
  bookSlug: string;
  bookName: string;
  title: string;
  blurb: string;
  mapId: string;
  routeIds: string[];
};

export type AlbumMapBook = {
  slug: string;
  name: string;
  maps: AlbumMapEntry[];
};

/** All book maps and journey routes visible in the current scope, grouped by book. */
export function albumMapsByBook(): AlbumMapBook[] {
  const books = listBookSlugs()
    .map((slug) => getBookIndex(slug))
    .filter((book): book is NonNullable<typeof book> => Boolean(book))
    .sort((a, b) => (bookNumberForSlug(a.slug) ?? 999) - (bookNumberForSlug(b.slug) ?? 999));

  const groups: AlbumMapBook[] = [];
  for (const book of books) {
    const seen = new Set<string>();
    const entries: AlbumMapEntry[] = [];

    const add = (item: { id: string; title: string; blurb: string; mapId?: string; routeIds?: string[] }) => {
      const mapId = item.mapId;
      if (!mapId || seen.has(mapId)) return;
      if (mapId !== "table-of-nations" && !maps[mapId]) return;
      seen.add(mapId);
      entries.push({
        id: item.id,
        bookSlug: book.slug,
        bookName: book.name,
        title: item.title,
        blurb: item.blurb,
        mapId,
        routeIds: (item.routeIds ?? []).filter((id) => routes[id]),
      });
    };

    for (const item of book.media ?? []) {
      if (item.kind === "map") add(item);
    }

    const overviewIds = book.overviewMapIds ?? (book.mapId ? [book.mapId] : []);
    for (const mapId of overviewIds) {
      const map = maps[mapId];
      if (!map) continue;
      add({
        id: `${book.slug}-${mapId}`,
        title: map.title,
        blurb: map.context,
        mapId,
        routeIds: book.overviewRouteIds,
      });
    }

    if (entries.length > 0) groups.push({ slug: book.slug, name: book.name, maps: entries });
  }
  return groups;
}

export function albumMapCount(): number {
  return albumMapsByBook().reduce((sum, book) => sum + book.maps.length, 0);
}

/** Character cards with portrait art. One narrator, LORD, and Jesus; other people keep book-specific paintings when the art differs. */
export function albumPortraitCards(): CollectionCard[] {
  const cards = visibleCardsForBook("all").filter((card) => {
    if (card.type !== "character") return false;
    if (isGodOrLordPerson(card.characterId ?? card.id, card.title)) return false;
    return cardFrontVisual(card).kind === "photo";
  });

  const seenOnce = new Set<string>();
  const seenPair = new Set<string>();
  const unique: CollectionCard[] = [];
  for (const card of cards) {
    const visual = cardFrontVisual(card);
    if (visual.kind !== "photo") continue;
    const person = card.characterId ?? card.id;
    if (person === "narrator" || person === "the_lord" || person === "jesus") {
      if (seenOnce.has(person)) continue;
      seenOnce.add(person);
      unique.push(card);
      continue;
    }
    const key = `${person}:${visual.src}`;
    if (seenPair.has(key)) continue;
    seenPair.add(key);
    unique.push(card);
  }
  return unique;
}

export type AlbumPortraitGroup = {
  slug: string;
  name: string;
  cards: CollectionCard[];
};

export function albumPortraitsByBook(): AlbumPortraitGroup[] {
  const groups = new Map<string, AlbumPortraitGroup>();
  const order: string[] = [];
  for (const card of albumPortraitCards()) {
    const slug = card.bookId;
    if (!groups.has(slug)) {
      const book = getBookIndex(slug);
      groups.set(slug, { slug, name: book?.name ?? slug, cards: [] });
      order.push(slug);
    }
    groups.get(slug)!.cards.push(card);
  }
  return order
    .map((slug) => groups.get(slug)!)
    .sort((a, b) => (bookNumberForSlug(a.slug) ?? 999) - (bookNumberForSlug(b.slug) ?? 999));
}

export const ALBUM_GENEALOGY_SCENE_IDS = [
  "adam-to-noah",
  "shem-line",
  "jacobs-twelve-sons",
  "esaus-line",
] as const;

export type AlbumGenealogyScene = {
  id: string;
  title: string;
  reference: string;
  image: string;
  href: string;
  bookName: string;
};

export function albumGenealogyScenes(): AlbumGenealogyScene[] {
  const scenes: AlbumGenealogyScene[] = [];
  for (const id of ALBUM_GENEALOGY_SCENE_IDS) {
    const found = findBookScene(id);
    if (!found) continue;
    const image = getScene(id)?.image || found.entry.thumbnail;
    if (!image) continue;
    scenes.push({
      id: found.entry.id,
      title: found.entry.title,
      reference: found.entry.reference,
      image,
      href: `/scene/${found.entry.id}`,
      bookName: found.book.name,
    });
  }
  return scenes;
}
