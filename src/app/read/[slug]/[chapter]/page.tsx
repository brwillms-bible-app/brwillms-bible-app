import Link from "next/link";
import { BackButton } from "@/components/BackButton";
import { notFound } from "next/navigation";
import { ScripturePane } from "@/components/scripture/ScripturePane";
import { StoryStepNav } from "@/components/StoryStepNav";
import { PlanReadingEnd } from "@/components/plans/PlanReadingEnd";
import { RecordLastScene } from "@/components/RecordLastScene";
import { officialBsbBookBySlug, officialBsbChapter } from "@/lib/scripture/officialBsb";
import { displayBookName, passageLabel } from "@/lib/readingPlans/catalog";
import { ILLUSTRATED_SCENES_COMING_NOTE } from "@/lib/plainReading";
import { PlainReadingNote } from "@/components/plainReading/PlainReadingNote";
import { SetWalkingThrough } from "@/components/book/WalkingThrough";
import { SectionHeader } from "@/components/SectionHeader";
import { SetPalette } from "@/components/SetPalette";
import { EndOfBookCard } from "@/components/EndOfBookCard";
import { endOfBookForChapter } from "@/lib/endOfBook";
import { paletteForBookSlug } from "@/lib/palette";
import { readBackTarget, readFromSuffix } from "@/lib/readBack";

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
  searchParams?: Promise<{ from?: string | string[] }>;
}) {
  const { slug, chapter } = await params;
  const from = (await searchParams)?.from;
  const book = officialBsbBookBySlug(slug);
  const n = Number(chapter);
  if (!book || !Number.isInteger(n) || n < 1 || n > book.lastChapter) notFound();
  const verses = officialBsbChapter(book.name, n);
  if (!verses || verses.length === 0) notFound();

  const prev = n > 1 ? n - 1 : undefined;
  const next = n < book.lastChapter ? n + 1 : undefined;
  const heading = passageLabel(book.name, n);
  const endOfBook = endOfBookForChapter(book.slug, n, book.lastChapter, displayBookName(book.name));
  // Back goes where the reader came from (?from=), otherwise to the book's page.
  const back = readBackTarget(from, book);

  return (
    <><SetPalette palette={paletteForBookSlug(book.slug)} />
    <SetWalkingThrough bookName={displayBookName(book.name)} />
    <RecordLastScene bookSlug={book.slug} chapter={n} href={`/read/${book.slug}/${n}`} />
    <div className="chapter-page read-page" data-testid="plain-chapter-page" data-book={book.slug} data-chapter={n}>
      <BackButton href={back.href} label={back.label} />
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
    </>
  );
}
