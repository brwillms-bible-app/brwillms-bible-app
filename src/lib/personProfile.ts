import { isGodOrLordPerson } from "@/lib/divinePeople";
/**
 * People in a book: one shared model for the "People" list on the book page and the /person/<book>/<person> profile.
 * Everything comes from data we already have: the book's cast file (our own words), the person's card back
 * (blurb, key moment, passage), and the bundled official BSB text. Nothing here invents facts.
 */
import { getRawBookIndex, type BookSceneEntry, type CastPerson } from "@/lib/books";
import {
  cardForCastPerson,
  cardFrontVisual,
  characterCardsForJourney,
  sceneForCard,
  scenesForEvaluatingCard,
  visibleCardsForBook,
  type CollectionCard,
} from "@/lib/cards";
import { bundledBookBySlug, versesForPassageLabel, type BsbVerse } from "@/lib/scripture/bsbGenesis";
import { parseReference } from "@/lib/bible/reference";
import { hasLandingPage } from "@/lib/bookLanding";
import { derivedSceneIdsForPerson } from "@/lib/personScenes";
import { withoutHiddenSceneIds } from "@/lib/hiddenScenes";

import { profileHref, albumCardHref, peopleBackHref } from "@/lib/personHrefs";
export { profileHref, albumCardHref, peopleBackHref } from "@/lib/personHrefs";

/** One capital letter for a portrait that doesn't exist yet ("The LORD" gives L). */
export function monogram(name: string): string {
  const words = name.trim().split(/\s+/).filter((w) => !/^(the|a|an)$/i.test(w));
  const first = (words[0] ?? name.trim())[0];
  return (first ?? "?").toUpperCase();
}

export interface PersonPortrait {
  src: string;
  objectPosition: string;
}

/** A real portrait when the person's card has one, otherwise undefined (the UI draws a monogram). */
export function portraitFor(card: CollectionCard | undefined): PersonPortrait | undefined {
  if (!card) return undefined;
  const visual = cardFrontVisual(card);
  return visual.kind === "photo" ? { src: visual.src, objectPosition: visual.objectPosition } : undefined;
}

export type RowPerson = Pick<CastPerson, "id" | "name" | "role" | "cardId" | "minorRole">;

export interface PersonRow {
  person: RowPerson;
  card?: CollectionCard;
  portrait?: PersonPortrait;
  initial: string;
  href: string;
}

/** The cast list rows for a book: every person once, with their card (if any) folded in. */
export function personRowsForBook(slug: string, people?: RowPerson[]): PersonRow[] {
  const cast = people ?? getRawBookIndex(slug)?.cast ?? [];
  const cards = characterCardsForJourney(slug);
  return cast.filter((person) => person.id !== "narrator" && !person.minorRole && !isGodOrLordPerson(person.id, person.name)).map((person) => {
    const card = cardForCastPerson(person, cards);
    return { person, card, portrait: portraitFor(card), initial: monogram(person.name), href: profileHref(slug, person.id) };
  });
}

/** Cards that are not a cast person's card (places, moments, promises, journeys): they keep a compact list. */
export function otherCardsForBook(slug: string, rows: PersonRow[]): CollectionCard[] {
  const used = new Set(rows.map((r) => r.card?.id).filter((id): id is string => Boolean(id)));
  return visibleCardsForBook(slug).filter((card) => !used.has(card.id) && !isGodOrLordPerson(card.characterId ?? card.id, card.title));
}

export interface ProfileVerse {
  ref: string;
  /** Official BSB verses, untouched. Omitted when the passage is longer than a short key verse or not bundled. */
  verses?: BsbVerse[];
  /** Reader link for the passage's first verse, when the book's text is bundled. */
  href?: string;
}

const KEY_VERSE_MAX_VERSES = 3;

function parsedOk(ref: string): boolean {
  return parseReference(ref).ok;
}

/** The last "(Book 1:2)" in a card's key moment, e.g. "... (Ruth 1:16)." */
function refFromKeyMoment(keyMoment?: string): string | undefined {
  if (!keyMoment) return undefined;
  const all = [...keyMoment.matchAll(/\(([^()]*\d+:\d+[^()]*)\)/g)];
  const ref = all.length ? all[all.length - 1][1].trim() : undefined;
  return ref && parsedOk(ref) ? ref : undefined;
}

export function keyVerseFor(slug: string, person: CastPerson, card: CollectionCard | undefined, ownCard: boolean): ProfileVerse | undefined {
  const ref = (ownCard ? refFromKeyMoment(card?.keyMoment) : undefined) ?? (parsedOk(person.firstAppearance) ? person.firstAppearance : undefined);
  if (!ref) return undefined;
  const parsed = parseReference(ref);
  const verses = versesForPassageLabel(ref);
  const bundled = bundledBookBySlug(slug);
  const href = parsed.ok && bundled ? `/book/${slug}/${parsed.passage.startChapter}#v${parsed.passage.startVerse}` : undefined;
  return {
    ref,
    verses: verses && verses.length > 0 && verses.length <= KEY_VERSE_MAX_VERSES ? verses : undefined,
    href,
  };
}

function wordSet(text: string): Set<string> {
  return new Set(text.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(Boolean));
}

/** True when two sentences say nearly the same thing, so the profile shows only one of them. */
function nearDuplicate(a: string, b: string): boolean {
  const x = wordSet(a);
  const y = wordSet(b);
  const shared = [...x].filter((w) => y.has(w)).length;
  const union = new Set([...x, ...y]).size;
  return union > 0 && shared / union >= 0.5;
}

export interface PersonProfile {
  slug: string;
  bookName: string;
  person: CastPerson;
  card?: CollectionCard;
  /** True when the person's card belongs to another book (the shared Narrator and LORD cards). */
  sharedCard: boolean;
  portrait?: PersonPortrait;
  initial: string;
  /** Two or three short lines: the cast role, then the card back's key moment (or its blurb when there is none). */
  bio: string[];
  keyVerse?: ProfileVerse;
  scenes: { id: string; title: string; reference: string; built: boolean }[];
  /** The scene that earns the card, with its title, when the person has an earnable card. */
  cardScene?: { id: string; title: string; built: boolean };
  hasBio: boolean;
}

export function personProfile(slug: string, personId: string): PersonProfile | undefined {
  const book = getRawBookIndex(slug);
  if (!book) return undefined;
  // The Narrator is only the audio narration voice and has no person page (Barry, Dec 20 2026).
  if (personId === "narrator") return undefined;
  const person = book.cast.find((p) => p.id === personId);
  if (!person) return undefined;
  const card = cardForCastPerson(person, characterCardsForJourney(slug));
  const sharedCard = Boolean(card && card.bookId !== slug);
  const ownCard = Boolean(card) && !sharedCard;
  const sceneById = new Map<string, BookSceneEntry>(book.scenes.map((s) => [s.id, s]));

  const bio: string[] = [];
  if (person.role.trim()) bio.push(person.role.trim());
  // The card back's key moment adds the story context; the blurb only stands in when there is no key moment.
  if (ownCard && card!.keyMoment?.trim()) bio.push(card!.keyMoment.trim());
  else if (ownCard && card!.blurb.trim() && !nearDuplicate(card!.blurb, person.role)) bio.push(card!.blurb.trim());

  const cardSceneEntry = card ? sceneForCard(card, scenesForEvaluatingCard(card, book.scenes)) : undefined;
  // Finding 19: a person whose sceneIds resolve to nothing (all of Luke, Genesis Pharaoh) still gets a scene list.
  const listedSceneIds = withoutHiddenSceneIds(person.sceneIds.filter((id) => sceneById.has(id)));
  const sceneIds = withoutHiddenSceneIds(
    listedSceneIds.length > 0 ? listedSceneIds : derivedSceneIdsForPerson(slug, person, book.scenes),
  );
  return {
    slug,
    bookName: book.name,
    person,
    card,
    sharedCard,
    portrait: portraitFor(card),
    initial: monogram(person.name),
    bio: bio.slice(0, 3),
    keyVerse: keyVerseFor(slug, person, card, ownCard),
    scenes: sceneIds
      .map((id) => sceneById.get(id))
      .filter((s): s is BookSceneEntry => Boolean(s))
      .map((s) => ({ id: s.id, title: s.title, reference: s.reference, built: s.status === "built" })),
    cardScene: cardSceneEntry ? { id: cardSceneEntry.id, title: cardSceneEntry.title, built: cardSceneEntry.status === "built" } : undefined,
    hasBio: bio.length > 0,
  };
}
