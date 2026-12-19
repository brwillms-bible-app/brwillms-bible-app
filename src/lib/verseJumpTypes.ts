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
export interface KeywordResults {
  query: string;
  scenes: SceneHit[];
  verses: VerseHit[];
  verseTotal: number;
}
