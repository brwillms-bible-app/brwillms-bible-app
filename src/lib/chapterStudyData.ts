import { isGodOrLordPerson } from "@/lib/divinePeople";
import { getBookIndex, getRawBookIndex } from "@/lib/books";
import { isHiddenSceneId } from "@/lib/hiddenScenes";
import { parseReference } from "@/lib/bible/reference";
import { bookSynopsisBySlug } from "@/lib/bookSynopsis";
import { cardForCastPerson, cardFrontVisual, cardsForBook, characterCardsForJourney, getCollectionCard } from "@/lib/cards";
import { getScene, maps, type MapInfo } from "@/lib/content";
import { inHistoryForBook, type InHistoryEntry } from "@/lib/inHistory";
import { chapterStudyScenes, type InlineSceneHeading } from "@/lib/inlineSceneHeadings";
import { getTriviaSet, type TriviaQuestion } from "@/lib/trivia";
import { bsbBookChapter, bsbBookRange } from "@/lib/scripture/bsbGenesis";

/** Character ids that must never be shown with a human portrait. God appears only as light, cloud, or voice. */
const LIGHT_ONLY_IDS = new Set(["the_lord", "god", "yhwh", "the-lord"]);

/** Narrator rule (Barry, Dec 20, 2026): never include Narrator in any People/Cast list or cards. */
function isNarratorId(id: string, name?: string): boolean {
  const normId = id.trim().toLowerCase();
  const normName = (name ?? "").trim().toLowerCase();
  return (
    normId === "narrator" ||
    normId === "char-narrator" ||
    normId.endsWith("-narrator") ||
    normName === "narrator" ||
    normName === "narrator guide"
  );
}

export interface StudyPerson {
  id: string;
  name: string;
  role: string;
  blurb?: string;
  keyMoment?: string;
  passageRef?: string;
  portrait?: { src: string; objectPosition: string };
  asLight?: boolean;
  inChapter?: boolean;
}

export interface StudyQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  verseRef: string;
  /** Chapter of the proof verse(s) behind the question. */
  proofChapter?: number;
  proofVerseStart?: number;
  proofVerseEnd?: number;
  /** The proof verse(s) in the same Berean Standard Bible text the reader shows. */
  proofVerses?: { verse: number; text: string }[];
}

export interface ChapterStudyData {
  slug: string;
  bookName: string;
  chapter: number;
  lastChapter: number;
  baseHref: string;
  fromSuffix: string;
  hasAudio: boolean;
  textOnly: boolean;
  hasBookHub: boolean;
  synopsis?: string;
  scenes: InlineSceneHeading[];
  map?: MapInfo;
  mapId?: string;
  mapPreferredPlaces: string[];
  people: StudyPerson[];
  history: InHistoryEntry[];
  quizTitle?: string;
  quizQuestions: StudyQuizQuestion[];
  totalQuizQuestions: number;
  /** Scenes that start after this chapter, in story order (for "Later in <Book>" and "Coming up"). */
  laterScenes: LaterScene[];
  /** Short "About <Book> <Chapter>" lines built from this chapter's scene data. */
  about?: ChapterAbout;
}

export interface LaterScene {
  id: string;
  title: string;
  rangeLabel: string;
  thumbnail: string;
  chapter: number;
  verse: number;
}

export interface ChapterAbout {
  text: string;
  sceneCount: number;
  people: string[];
}

export interface SceneKeyVerse {
  ref: string;
  text: string;
}

function findPortrait(id: string): { src: string; objectPosition: string } | undefined {
  if (LIGHT_ONLY_IDS.has(id)) return undefined;
  const candidates = [
    id,
    `char-${id}`,
    `char-${id.replace(/_/g, "-")}`,
    `char-${id.replace(/-/g, "_")}`,
  ];
  for (const key of candidates) {
    const card = getCollectionCard(key);
    if (!card) continue;
    const visual = cardFrontVisual(card);
    if (visual.kind === "photo") {
      return { src: visual.src, objectPosition: visual.objectPosition };
    }
  }
  return undefined;
}

function resolveBookMap(slug: string, scenes: InlineSceneHeading[]): { map?: MapInfo; mapId?: string; preferredPlaces: string[] } {
  const index = getBookIndex(slug);
  const preferredPlaces: string[] = [];
  const seenPlaces = new Set<string>();

  let chosenMapId: string | undefined;
  for (const s of scenes) {
    const full = getScene(s.id);
    if (!chosenMapId && full?.mapId && maps[full.mapId]) {
      chosenMapId = full.mapId;
    }
    const places = [...(s.where ?? [])];
    for (const p of places) {
      const key = p.trim().toLowerCase();
      if (key && !seenPlaces.has(key)) {
        seenPlaces.add(key);
        preferredPlaces.push(p.trim());
      }
    }
  }

  if (!chosenMapId && index?.mapId && maps[index.mapId]) {
    chosenMapId = index.mapId;
  }

  if (!chosenMapId) {
    // Fallback: match any map in maps whose key starts with slug or matches book slug
    const slugDash = slug.toLowerCase();
    const mapKeys = Object.keys(maps);
    chosenMapId =
      mapKeys.find((k) => k.toLowerCase() === slugDash || k.toLowerCase() === `${slugDash}-overview` || k.toLowerCase() === `${slugDash}-journey`) ??
      mapKeys.find((k) => k.toLowerCase().startsWith(`${slugDash}-`));
  }

  const map = chosenMapId ? maps[chosenMapId] : undefined;
  return { map, mapId: chosenMapId, preferredPlaces };
}

function resolveBookPeople(slug: string, scenes: InlineSceneHeading[]): StudyPerson[] {
  const index = getBookIndex(slug);
  const chapterWhoNames = new Set<string>();
  for (const s of scenes) {
    for (const w of s.who ?? []) {
      chapterWhoNames.add(w.trim().toLowerCase());
    }
  }

  const people: StudyPerson[] = [];
  const seen = new Set<string>();

  const journeyCards = characterCardsForJourney(slug);

  // 1. Cast entries from the book index
  for (const person of index?.cast ?? []) {
    if (isNarratorId(person.id, person.name) || person.minorRole || isGodOrLordPerson(person.id, person.name)) continue;
    const normKey = person.name.trim().toLowerCase();
    if (seen.has(normKey)) continue;
    seen.add(normKey);

    const card =
      cardForCastPerson(person, journeyCards) ??
      getCollectionCard(`char-${person.id}`) ??
      getCollectionCard(`char-${person.id.replace(/_/g, "-")}`) ??
      getCollectionCard(person.id);
    const asLight = LIGHT_ONLY_IDS.has(person.id.toLowerCase());
    const cardVisual = !asLight && card ? cardFrontVisual(card) : undefined;
    const portrait = asLight
      ? undefined
      : cardVisual && cardVisual.kind === "photo"
        ? { src: cardVisual.src, objectPosition: cardVisual.objectPosition }
        : findPortrait(person.id);

    people.push({
      id: person.id,
      name: person.name,
      role: person.role,
      blurb: card?.blurb,
      keyMoment: card?.keyMoment,
      passageRef: card?.passageRef,
      portrait,
      asLight: asLight || undefined,
      inChapter: chapterWhoNames.has(normKey),
    });
  }

  // 2. Character cards from the book's card file (covers text-only books like Romans!)
  for (const card of cardsForBook(slug)) {
    if (card.type !== "character") continue;
    if (isNarratorId(card.id, card.title) || (card.characterId && isNarratorId(card.characterId, card.title))) continue;
    if (isGodOrLordPerson(card.characterId ?? card.id, card.title)) continue;
    const normKey = card.title.trim().toLowerCase();
    if (seen.has(normKey)) continue;
    seen.add(normKey);

    const baseId = (card.characterId ?? card.id.replace(/^char-/, "")).toLowerCase();
    const asLight = LIGHT_ONLY_IDS.has(baseId);
    const visual = asLight ? undefined : cardFrontVisual(card);

    people.push({
      id: card.id,
      name: card.title,
      role: card.era || "In this book",
      blurb: card.blurb,
      keyMoment: card.keyMoment,
      passageRef: card.passageRef,
      portrait: visual && visual.kind === "photo" ? { src: visual.src, objectPosition: visual.objectPosition } : undefined,
      asLight: asLight || undefined,
      inChapter: chapterWhoNames.has(normKey),
    });
  }

  // Sort people mentioned in this chapter first
  people.sort((a, b) => Number(Boolean(b.inChapter)) - Number(Boolean(a.inChapter)));
  return people;
}

function resolveBookHistory(slug: string, scenes: InlineSceneHeading[]): InHistoryEntry[] {
  const all = inHistoryForBook(slug);
  if (scenes.length === 0) return all;
  const sceneIds = new Set(scenes.map((s) => s.id));
  const matched = all.filter((e) => e.sceneIds?.some((id) => sceneIds.has(id)));
  const rest = all.filter((e) => !matched.includes(e));
  return [...matched, ...rest];
}

function resolveQuiz(slug: string, chapter: number, bookName: string): { title?: string; questions: StudyQuizQuestion[]; total: number } {
  const set = getTriviaSet(slug);
  if (!set || !set.questions?.length) return { questions: [], total: 0 };
  const ordered = [
    ...set.questions.filter((q) => q.chapter === chapter),
    ...set.questions.filter((q) => q.chapter !== chapter),
  ];
  const mapped: StudyQuizQuestion[] = ordered.slice(0, 5).map((q: TriviaQuestion) => ({
    id: q.id,
    question: q.question,
    options: [...q.options],
    correctIndex: q.answer,
    explanation: q.why,
    verseRef: q.reference,
    proofChapter: q.proof?.chapter,
    proofVerseStart: q.proof?.verseStart,
    proofVerseEnd: q.proof?.verseEnd,
    proofVerses: q.proof
      ? bsbBookRange(bookName, q.proof.chapter, q.proof.verseStart, q.proof.verseEnd)?.map((v) => ({
          verse: v.verse,
          text: v.text,
        }))
      : undefined,
  }));
  return { title: set.book, questions: mapped, total: set.questions.length };
}


function prettySceneRange(reference: string): string {
  return reference.replace(/(\d)-(\d)/g, "$1\u2013$2");
}

/** Built scenes of this book that start after `chapter`, in story order. */
function laterScenesAfter(slug: string, chapter: number): LaterScene[] {
  const book = getRawBookIndex(slug);
  if (!book) return [];
  const out: LaterScene[] = [];
  for (const entry of [...book.scenes].sort((a, b) => a.order - b.order)) {
    if (entry.status !== "built" || isHiddenSceneId(entry.id)) continue;
    const parsed = parseReference(entry.reference ?? "");
    if (!parsed.ok) continue;
    const p = parsed.passage;
    if (p.startChapter <= chapter) continue;
    out.push({
      id: entry.id,
      title: entry.title,
      rangeLabel: prettySceneRange(entry.reference ?? ""),
      thumbnail: entry.thumbnail ?? getScene(entry.id)?.image ?? `/art/${slug}-${entry.id}.webp`,
      chapter: p.startChapter,
      verse: p.startVerse,
    });
  }
  return out;
}

function chapterAbout(bookName: string, chapter: number, scenes: InlineSceneHeading[]): ChapterAbout | undefined {
  if (scenes.length === 0) return undefined;
  const titles = scenes.map((s) => s.title);
  const list =
    titles.length === 1
      ? titles[0]
      : titles.slice(0, -1).join(", ") + " and " + titles[titles.length - 1];
  const text =
    scenes.length === 1
      ? `${bookName} ${chapter} is told in one painted scene: ${list}.`
      : `${bookName} ${chapter} is told in ${scenes.length} painted scenes: ${list}.`;
  const people: string[] = [];
  for (const s of scenes) {
    for (const name of s.who ?? []) {
      const n = name.trim();
      if (!n || n.toLowerCase().startsWith("narrator")) continue;
      if (!people.includes(n)) people.push(n);
    }
  }
  return { text, sceneCount: scenes.length, people: people.slice(0, 6) };
}

/** Key verse for a scene: the first verse of the scene, exact BSB text. */
export function sceneKeyVerse(bookName: string, scene: InlineSceneHeading, chapter: number): SceneKeyVerse | undefined {
  const startChapter = scene.continuedFrom !== undefined ? chapter : chapter;
  const verses = bsbBookChapter(bookName, startChapter);
  const v = verses?.find((x) => x.verse === scene.from);
  if (!v) return undefined;
  return { ref: `${bookName} ${startChapter}:${scene.from}`, text: v.text };
}

export function buildChapterStudyData(input: {
  slug: string;
  bookName: string;
  chapter: number;
  lastChapter: number;
  baseHref: string;
  fromSuffix: string;
  hasAudio: boolean;
  textOnly: boolean;
  hasBookHub: boolean;
  scenes: InlineSceneHeading[];
}): ChapterStudyData {
  const { map, mapId, preferredPlaces } = resolveBookMap(input.slug, input.scenes);
  const people = resolveBookPeople(input.slug, input.scenes);
  const history = resolveBookHistory(input.slug, input.scenes);
  const quiz = resolveQuiz(input.slug, input.chapter, input.bookName);

  return {
    ...input,
    synopsis: bookSynopsisBySlug(input.slug),
    map,
    mapId,
    mapPreferredPlaces: preferredPlaces,
    people,
    history,
    quizTitle: quiz.title,
    quizQuestions: quiz.questions,
    totalQuizQuestions: quiz.total,
    laterScenes: laterScenesAfter(input.slug, input.chapter),
    about: chapterAbout(input.bookName, input.chapter, input.scenes),
  };
}
