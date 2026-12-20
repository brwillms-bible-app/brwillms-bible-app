/**
 * Links into person profiles that remember where they were opened (UX audit finding 19 follow-up,
 * Dec 12, 2026). My Album links carry ?from=album; scene "Who" links carry ?from=scene:<id>.
 */
import { getRawBookIndex, listBookSlugs, type CastPerson } from "@/lib/books";
import { bookSlugForCard, type CollectionCard } from "@/lib/cards";
import { personHrefFrom, sceneFromValue, withWhoReturn, type SceneReturnContext } from "@/lib/personBack";

export interface PersonRef {
  slug: string;
  personId: string;
}

function castOf(slug: string): CastPerson[] {
  return getRawBookIndex(slug)?.cast ?? [];
}

/** The person profile a character card belongs to, if its book has one for that character. */
export function personForCard(card: Pick<CollectionCard, "id" | "type" | "bookId" | "characterId" | "passageRef">): PersonRef | undefined {
  if (card.type !== "character") return undefined;
  // The shared Narrator and God cards live in Genesis; find whichever cast lists this card id.
  for (const slug of listBookSlugs()) {
    const byCard = castOf(slug).find((p) => p.cardId === card.id);
    if (byCard) return { slug, personId: byCard.id };
  }
  const slug = bookSlugForCard(card as CollectionCard);
  if (!slug || !card.characterId) return undefined;
  const person = castOf(slug).find((p) => p.id === card.characterId);
  return person ? { slug, personId: person.id } : undefined;
}

export function albumProfileHref(card: Parameters<typeof personForCard>[0]): string | undefined {
  const ref = personForCard(card);
  return ref ? personHrefFrom(ref.slug, ref.personId, "album") : undefined;
}

function norm(value: string): string {
  return value
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\s*\([^)]*\)\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Scene "Who" names that stand for a cast person under another name. */
const WHO_TO_PERSON: Record<string, Record<string, string>> = {
  luke: {
    "the devil": "satan",
    "john (unborn)": "john_baptist",
    "the twelve": "the_disciples",
    "the twelve apostles": "the_disciples",
    "the apostles": "the_disciples",
    "the eleven": "the_disciples",
    peter: "the_disciples",
    simon: "the_disciples",
    "simon peter": "the_disciples",
    james: "the_disciples",
  },
  genesis: {
    abraham: "abram",
    sarah: "sarai",
  },
};

/** Names that look like a cast person but are someone else (Martha's sister Mary in Luke 10). */
const WHO_NOT_PERSON: Record<string, Record<string, string[]>> = {
  luke: { "luke-mary-and-martha": ["mary"] },
};

/**
 * The person profile a scene's "Who" name refers to, if that person has a profile in this book.
 * Matches the cast name, alsoCalled names, and the aliases above.
 */
export function personForWhoName(bookSlug: string, sceneId: string, name: string): PersonRef | undefined {
  const cast = castOf(bookSlug);
  if (cast.length === 0) return undefined;
  const raw = name.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, " ").trim();
  if (WHO_NOT_PERSON[bookSlug]?.[sceneId]?.includes(norm(name))) return undefined;
  // "John" alone in Luke is the Baptist only as the newborn in luke-birth-of-john.
  if (bookSlug === "luke" && raw === "john") {
    return sceneId === "luke-birth-of-john" ? { slug: bookSlug, personId: "john_baptist" } : undefined;
  }
  const alias = WHO_TO_PERSON[bookSlug]?.[raw] ?? WHO_TO_PERSON[bookSlug]?.[norm(name)];
  if (alias && cast.some((p) => p.id === alias)) return { slug: bookSlug, personId: alias };
  const needles = new Set([raw, norm(name), norm(name).replace(/^the /, "")]);
  for (const person of cast) {
    const names = [person.name, ...(person.alsoCalled ?? [])].map(norm);
    if (names.some((n) => needles.has(n) || needles.has(n.replace(/^the /, "")) && n.replace(/^the /, "") !== "")) {
      return { slug: bookSlug, personId: person.id };
    }
  }
  return undefined;
}

export function sceneProfileHref(
  bookSlug: string,
  sceneId: string,
  name: string,
  ctx: SceneReturnContext = {},
): string | undefined {
  const ref = personForWhoName(bookSlug, sceneId, name);
  // ?panel=who tells the profile to send the reader back to this scene's Who list (Barry, Dec 20, 2026).
  return ref ? withWhoReturn(personHrefFrom(ref.slug, ref.personId, sceneFromValue(sceneId)), ctx) : undefined;
}
