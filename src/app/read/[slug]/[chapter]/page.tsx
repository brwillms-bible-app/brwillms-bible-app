import Link from "next/link";
import { BackButton } from "@/components/BackButton";
import { notFound, redirect } from "next/navigation";
import { ScripturePane } from "@/components/scripture/ScripturePane";
import { StoryStepNav } from "@/components/StoryStepNav";
import { PlanReadingEnd } from "@/components/plans/PlanReadingEnd";
import { RecordLastScene } from "@/components/RecordLastScene";
import { VerseJumpHighlight } from "@/components/VerseJumpHighlight";
import { officialBsbBookBySlug, officialBsbChapter } from "@/lib/scripture/officialBsb";
import { displayBookName, passageLabel } from "@/lib/readingPlans/catalog";
import { hasBookPage, ILLUSTRATED_SCENES_COMING_NOTE } from "@/lib/plainReading";
import { hasBundledChapterPage } from "@/lib/readingPlans/href";
import { RecordChapterFinished } from "@/components/book/RecordChapterFinished";
import { PlainReadingNote } from "@/components/plainReading/PlainReadingNote";
import { SetWalkingThrough } from "@/components/book/WalkingThrough";
import { SectionHeader } from "@/components/SectionHeader";
import { SetPalette } from "@/components/SetPalette";
import { EndOfBookCard } from "@/components/EndOfBookCard";
import { endOfBookForChapter } from "@/lib/endOfBook";
import { paletteForBookSlug } from "@/lib/palette";
import { readBackTarget, readFromSuffix } from "@/lib/readBack";
import { ChapterFocusToggle, ChapterLeftRail, ChapterRightRail } from "@/components/ChapterSideRails";
import { bookSynopsisBySlug } from "@/lib/bookSynopsis";
import { getTriviaSet } from "@/lib/trivia";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; chapter: string }>;
}) {
  const { slug, chapter } = await params;
  const book = officialBsbBookBySlug(slug);
  const n = Number(chapter);
  if (!book || !Number.isInteger(n)) return { title: "Chapter" };
  return { title: `${displayBookName(book.name)} ${n}` };
}

export default async function PlainChapterPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; chapter: string }>;
  searchParams?: Promise<{ from?: string | string[]; via?: string | string[] }>;
}) {
  const { slug, chapter } = await params;
  const readQuery = await searchParams;
  const from = readQuery?.from;
  const via = readQuery?.via;
  const book = officialBsbBookBySlug(slug);
  const n = Number(chapter);
  if (!book || !Number.isInteger(n) || n < 1 || n > book.lastChapter) notFound();
  // One chapter reader: a book with book data (scenes, audio, side panels) is rendered by /book/<slug>/<n>,
  // so every link lands on the same layout. ?from= goes along so the back label stays the same.
  if (hasBundledChapterPage(book.name, n)) redirect(`/book/${book.slug}/${n}` + readFromSuffix(from));
  const verses = officialBsbChapter(book.name, n);
  if (!verses || verses.length === 0) notFound();

  const prev = n > 1 ? n - 1 : undefined;
  const next = n < book.lastChapter ? n + 1 : undefined;
  const heading = passageLabel(book.name, n);
  const endOfBook = endOfBookForChapter(book.slug, n, book.lastChapter, displayBookName(book.name));
  // Back goes where the reader came from (?from=), otherwise to the book's page, or to Home for a book
  // that has no book page (/book/<slug> would be a 404).
  const back = readBackTarget(from, book, hasBookPage(book.slug), via);
  const fromSuffix = readFromSuffix(from);
  const railsData = {
    slug: book.slug,
    bookName: displayBookName(book.name),
    chapter: n,
    lastChapter: book.lastChapter,
    baseHref: `/read/${book.slug}`,
    fromSuffix,
    hasAudio: false,
    textOnly: true,
    hasBookHub: hasBookPage(book.slug),
    hasQuiz: Boolean(getTriviaSet(book.slug)?.questions.length),
    synopsis: bookSynopsisBySlug(book.slug),
    scenes: [],
  };

  return (
    <><SetPalette palette={paletteForBookSlug(book.slug)} />
    <SetWalkingThrough bookName={displayBookName(book.name)} />
    <VerseJumpHighlight />
    <RecordLastScene bookSlug={book.slug} chapter={n} href={`/read/${book.slug}/${n}`} />
    <RecordChapterFinished slug={book.slug} chapter={n} lastVerse={verses.length} />
    <div className="chapter-page read-page" data-testid="plain-chapter-page" data-book={book.slug} data-chapter={n}>
      <div className="b2-chapter-topbar">
        <BackButton href={back.href} label={back.label} />
        <ChapterFocusToggle />
      </div>
      <div className="b2-chapter-shell">
        <ChapterLeftRail data={railsData} />
        <div className="b2-chapter-center">
          <header className="chapter-head">
            <SectionHeader as="div" title={heading} bookSwitcher={displayBookName(book.name)} />
            <PlainReadingNote note={ILLUSTRATED_SCENES_COMING_NOTE} />
          </header>
          <ScripturePane reference={heading} verses={verses} />
          <PlanReadingEnd book={book.name} chapter={n} />
          {endOfBook ? <EndOfBookCard data={endOfBook} /> : null}
          <StoryStepNav
            testId="plain-chapter-nav"
            ariaLabel="Chapter"
            prev={prev ? { href: `/read/${book.slug}/${prev}` + readFromSuffix(from), label: `${displayBookName(book.name)} ${prev}` } : undefined}
            next={next ? { href: `/read/${book.slug}/${next}` + readFromSuffix(from), label: `${displayBookName(book.name)} ${next}` } : undefined}
          />
        </div>
        <ChapterRightRail data={railsData} />
      </div>
    </div>
    </>
  );
}
