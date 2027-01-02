import type { Metadata } from "next";
import Link from "next/link";
import { BackButton, backButtonText } from "@/components/BackButton";
import { pageBackTarget, bookFallback } from "@/lib/returnOrigin";
import { notFound } from "next/navigation";
import { SetPalette } from "@/components/SetPalette";
import { TriviaCheckpointQuiz } from "@/components/trivia/TriviaCheckpointQuiz";
import { TriviaQuiz } from "@/components/trivia/TriviaQuiz";
import { TriviaSectionPractice } from "@/components/trivia/TriviaSectionPractice";
import { paletteForBookSlug } from "@/lib/palette";
import { CHALLENGE_PARAM, CHECKPOINT_PARAM, checkpointsOf, getCheckpoint, getTriviaSet, parseChallenge } from "@/lib/trivia";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const { slug } = await params;
  const set = getTriviaSet(slug);
  const section = getCheckpoint(set, (await searchParams)[CHECKPOINT_PARAM]);
  if (set && section) {
    return { title: `${set.book}: ${section.title} practice`, description: `Optional ${section.questions.length}-question practice on ${set.book} ${section.chapterStart}–${section.chapterEnd} (BSB). Not scored.` };
  }
  return set
    ? { title: `${set.book} quiz`, description: `An optional ${set.questions.length}-question quiz on ${set.book} (BSB).` }
    : {};
}

export default async function TriviaPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const set = getTriviaSet(slug);
  if (!set) notFound();
  const query = await searchParams;
  const challenge = parseChallenge(query[CHALLENGE_PARAM], set.questions.length);
  const bookHref = `/book/${set.slug}`;
  const triviaBack = pageBackTarget(query, bookFallback(set.slug, set.book), `/trivia/${set.slug}`);
  // Genesis: ?section=primeval|patriarchs|joseph opens optional, unscored practice for that section.
  const section = checkpointsOf(set).length > 0 ? getCheckpoint(set, query[CHECKPOINT_PARAM]) : undefined;

  return (
    <div className="trivia-page" data-book={set.slug}>
      <SetPalette palette={paletteForBookSlug(set.slug)} />
      <BackButton href={triviaBack.href} label={triviaBack.label} />
      <nav className="hub-crumb" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span aria-hidden="true"> / </span>
        <Link href={bookHref}>{set.book}</Link>
        <span aria-hidden="true"> / </span>
        <span aria-current="page">Quiz</span>
      </nav>
      {section ? (
        <TriviaCheckpointQuiz set={set} checkpoint={section} bookHref={bookHref} backHref={triviaBack.href} backLabel={backButtonText(triviaBack.label)} />
      ) : (
        <TriviaQuiz
          set={set}
          challenge={challenge}
          bookHref={bookHref}
          backHref={triviaBack.href}
          backLabel={backButtonText(triviaBack.label)}
          introExtra={checkpointsOf(set).length > 0 && !challenge ? <TriviaSectionPractice set={set} /> : undefined}
        />
      )}
      <p className="fineprint trivia-fineprint">
        Questions and notes are written by our team. Quoted Scripture: Berean Standard Bible (BSB), public domain.
      </p>
    </div>
  );
}
