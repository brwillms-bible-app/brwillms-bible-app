/** Shared shapes for keyword search results (safe to import from client components). */
export interface SceneHit {
  id: string;
  title: string;
  book: string;
  reference: string;
  href: string;
}
export interface VerseHit {
  label: string;
  text: string;
  href: string;
}
/** A person from an open book's cast list; opens /person/<book>/<id>. */
export interface PersonHit {
  id: string;
  name: string;
  book: string;
  role: string;
  href: string;
}
/** A book's map, matched by its title or by a place or route stop on it; opens the book's Maps section. */
export interface MapHit {
  id: string;
  title: string;
  book: string;
  /** "Jericho is on this map", or the map's book when the title matched. */
  detail: string;
  href: string;
}
/** A well-known passage from the curated list; opens the chapter at its first verse, or its painted scene. */
export interface PassageHit {
  id: string;
  title: string;
  reference: string;
  href: string;
  sceneHref?: string;
}
/** A Nave's Topical Bible subject/topic match; opens /topics/<slug>. */
export interface TopicHit {
  slug: string;
  title: string;
  refCount: number;
  openBookRefCount: number;
  href: string;
}
export interface KeywordResults {
  query: string;
  scenes: SceneHit[];
  people: PersonHit[];
  maps: MapHit[];
  passages: PassageHit[];
  topics?: TopicHit[];
  /** Crisis / self-harm query: show the 988/911 crisis help card first, before any topic results. */
  crisis?: boolean;
  crisisPassages?: import("@/lib/feelingFinder/states").FeelingPassage[];
  crisisBridge?: import("@/lib/feelingFinder/types").SceneBridge;
  verses: VerseHit[];
  verseTotal: number;
}
