/**
 * /quizzes hub: the list of book quizzes that actually exist. A quiz is listed only when its book is registered in
 * src/lib/trivia.ts and has at least one question, so the hub can never advertise a quiz that isn't there.
 * Books are listed in canonical Bible order.
 */
import { listBookSlugs } from "@/lib/books";
import { bookNumberForSlug } from "@/lib/bookSections";
import { getTriviaSet, triviaHref, triviaSlugs, type TriviaBookRecord } from "@/lib/trivia";

export interface QuizHubEntry {
  slug: string;
  book: string;
  questions: number;
  href: string;
  /** Book hub, which links to the quiz too. */
  bookHref: string;
}

export function listQuizHubEntries(): QuizHubEntry[] {
  const rank = (slug: string) => bookNumberForSlug(slug) ?? Number.MAX_SAFE_INTEGER;
  const available = new Set(listBookSlugs());
  return triviaSlugs()
    .filter((slug) => available.has(slug))
    .map((slug) => getTriviaSet(slug))
    .filter((set): set is NonNullable<typeof set> => Boolean(set && set.questions.length > 0))
    .sort((a, b) => rank(a.slug) - rank(b.slug))
    .map((set) => ({
      slug: set.slug,
      book: set.book,
      questions: set.questions.length,
      href: triviaHref(set.slug),
      bookHref: `/book/${set.slug}`,
    }));
}

/** One short line of the reader's own results for a quiz, from this device's trivia record. */
export function quizHubScoreLine(record: TriviaBookRecord | undefined): string {
  if (!record || (!record.before && !record.after)) return "Not taken yet";
  const parts: string[] = [];
  if (record.before) parts.push(`Before reading: ${record.before.score} of ${record.before.total}`);
  if (record.after) parts.push(`Best after reading: ${record.after.best.score} of ${record.after.best.total}`);
  return parts.join(" · ");
}
