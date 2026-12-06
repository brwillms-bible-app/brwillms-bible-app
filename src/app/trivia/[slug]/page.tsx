import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SetPalette } from "@/components/SetPalette";
import { TriviaQuiz } from "@/components/trivia/TriviaQuiz";
import { paletteForBookSlug } from "@/lib/palette";
import { CHALLENGE_PARAM, getTriviaSet, parseChallenge } from "@/lib/trivia";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const set = getTriviaSet(slug);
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

  return (
    <div className="trivia-page" data-book={set.slug}>
      <SetPalette palette={paletteForBookSlug(set.slug)} />
      <nav className="hub-crumb" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span aria-hidden="true"> / </span>
        <Link href={bookHref}>{set.book}</Link>
        <span aria-hidden="true"> / </span>
        <span aria-current="page">Quiz</span>
      </nav>
      <TriviaQuiz set={set} challenge={challenge} bookHref={bookHref} />
      <p className="fineprint trivia-fineprint">
        Questions and notes are written by our team. Quoted Scripture: Berean Standard Bible (BSB), public domain.
      </p>
    </div>
  );
}
