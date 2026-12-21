import Link from "next/link";
import { BackButton } from "@/components/BackButton";
import { BsbTextNotes } from "@/components/scripture/BsbTextNote";
import { notFound } from "next/navigation";
import { getBookIndex } from "@/lib/books";
import { SetPalette } from "@/components/SetPalette";
import { paletteForBookSlug } from "@/lib/palette";
import { SetWalkingThrough } from "@/components/book/WalkingThrough";
import { SectionHeader } from "@/components/SectionHeader";
import { ChapterScripture } from "@/components/ChapterScripture";
import { RecordLastScene } from "@/components/RecordLastScene";
import { VerseJumpHighlight } from "@/components/VerseJumpHighlight";
import { RecordChapterFinished } from "@/components/book/RecordChapterFinished";
import { StoryStepNav } from "@/components/StoryStepNav";
import { PlanReadingEnd } from "@/components/plans/PlanReadingEnd";
import { findChapterAudio, staticSpeechFile } from "@/lib/speech/audioMap";
import { speakerSegmentsForChapter } from "@/lib/scenes/narrationScripts";
import { bsbBookChapter, bsbTextNotes, bundledBookBySlug } from "@/lib/scripture/bsbGenesis";
import { chapterHasBuiltScene, ILLUSTRATED_SCENES_COMING_NOTE } from "@/lib/plainReading";
import { PlainReadingNote } from "@/components/plainReading/PlainReadingNote";
import { ChapterSceneChip } from "@/components/book/ChapterSceneChip";
import { scenesForChapter } from "@/lib/resumeChapter";
import { chapterReaderDashData } from "@/lib/chapterReaderDash";
import { ChapterReaderDash } from "@/components/ChapterReaderDash";
import { EndOfBookCard } from "@/components/EndOfBookCard";
import { readBackTarget, readFromSuffix } from "@/lib/readBack";
import { endOfBookForChapter } from "@/lib/endOfBook";
import { ChapterTimelineLink } from "@/components/ReadingEscapeLinks";
import { isRailParam } from "@/lib/meetJesusRail";
import { inlineSceneHeadings, inlineSceneHeadingsEnabled, parseInlineSceneStyle } from "@/lib/inlineSceneHeadings";
import { ChapterFocusToggle, ChapterLeftRail, ChapterRightRail } from "@/components/ChapterSideRails";
import { bookSynopsisBySlug } from "@/lib/bookSynopsis";
import { getTriviaSet } from "@/lib/trivia";

export const dynamic = "force-dynamic";

function bundledChapter(slug: string, chapter: string) {
  const book = bundledBookBySlug(slug);
  const n = Number(chapter);
  if (!book || !Number.isInteger(n) || n < 1 || n > book.lastChapter) return undefined;
  return { book, n };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; chapter: string }>;
}) {
  const { slug, chapter } = await params;
  const found = bundledChapter(slug, chapter);
  if (!found) return { title: "Chapter" };
  return { title: `${found.book.name} ${found.n}` };
}

export default async function ChapterPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; chapter: string }>;
  searchParams?: Promise<{ from?: string | string[]; via?: string | string[]; rail?: string | string[]; style?: string | string[] }>;
}) {
  const { slug, chapter } = await params;
  const query = await searchParams;
  const from = query?.from;
  // Guided Meet Jesus rail: keep its readers in the 7-scene flow, so no Timeline escape link.
  const inRail = isRailParam(query?.rail);
  const index = getBookIndex(slug);
  const found = bundledChapter(slug, chapter);
  if (!index || !found) notFound();
  const { book, n } = found;
  const verses = bsbBookChapter(book.name, n);
  if (!verses || verses.length !== book.counts[n]) notFound();

  const prev = n > 1 ? n - 1 : undefined;
  const next = n < book.lastChapter ? n + 1 : undefined;
  const chapterAudio = findChapterAudio(book.name, n);
  const chapterAudioSrc = chapterAudio ? staticSpeechFile(chapterAudio) : undefined;
  const hub = `/book/${book.slug}`;
  // Back goes where the reader came from (?from=, same as /read), otherwise to the book's page.
  const back = readBackTarget(from, { slug: book.slug, name: book.name }, true, query?.via);
  const fromSuffix = readFromSuffix(from);
  const endOfBook = endOfBookForChapter(book.slug, n, book.lastChapter, book.name);
  const readerDash = chapterAudio && chapterAudioSrc ? chapterReaderDashData(book.slug, n) : null;
  const inlineScenes = inlineSceneHeadings(book.slug, n, book.counts[n]);
  const railsData = {
    slug: book.slug,
    bookName: book.name,
    chapter: n,
    lastChapter: book.lastChapter,
    baseHref: hub,
    fromSuffix,
    hasAudio: Boolean(chapterAudio && chapterAudioSrc),
    textOnly: Boolean(index.textOnly),
    hasBookHub: true,
    hasQuiz: Boolean(getTriviaSet(book.slug)?.questions.length),
    synopsis: bookSynopsisBySlug(book.slug),
    scenes: inlineScenes,
  };

  return (
    <div className={`chapter-page${chapterHasBuiltScene(book.slug, n) ? "" : " is-plain-reading"}`} data-testid="chapter-page" data-chapter={n} data-book={book.slug} data-reader={chapterAudio && chapterAudioSrc ? "fixed" : undefined}>
      <SetPalette palette={paletteForBookSlug(book.slug)} />
      <VerseJumpHighlight />
      <RecordLastScene bookSlug={book.slug} chapter={n} />
      <RecordChapterFinished slug={book.slug} chapter={n} lastVerse={book.counts[n] ?? verses.length} />
      <SetWalkingThrough bookName={index.name} />
      <div className="b2-chapter-topbar">
        <BackButton href={back.href} label={back.label} />
        <ChapterFocusToggle />
      </div>
      <div className="b2-chapter-shell">
        <ChapterLeftRail data={railsData} />
        <div className="b2-chapter-center">
          <header className="chapter-head">
            <SectionHeader as="div" title={`${book.name} ${n}`} bookSwitcher={index.name} />
            <div className="chapter-view-row">
              {/* Inline scene prototype: the scene headings now sit inside the chapter, so the duplicate top pill is hidden on all 8 built books. */}
              {inlineSceneHeadingsEnabled(book.slug) ? null : <ChapterSceneChip scenes={scenesForChapter(book.slug, n)} />}
              <ChapterTimelineLink bookSlug={book.slug} hidden={inRail} />
              {index.textOnly && !chapterAudio ? (
                <span className="pill" data-testid="read-only-badge">
                  Read only · Audio coming soon
                </span>
              ) : null}
            </div>
            {!chapterHasBuiltScene(book.slug, n) ? <PlainReadingNote note={ILLUSTRATED_SCENES_COMING_NOTE} /> : null}
            <BsbTextNotes notes={bsbTextNotes(book.name, [n, 1], [n, book.counts[n]])} />
          </header>
          <ChapterScripture
            book={book.name}
            inlineScenes={inlineScenes}
            inlineStyle={parseInlineSceneStyle(query?.style)}
            chapter={n}
            verses={verses}
            audio={
              chapterAudio && chapterAudioSrc
                ? {
                    id: chapterAudio.id,
                    src: chapterAudioSrc,
                    segments: chapterAudio.segments,
                    measuredTimings: chapterAudio.measuredTimings,
                  }
                : undefined
            }
            segments={speakerSegmentsForChapter(
              n,
              verses.map((verse) => ({ number: verse.verse, text: verse.text })),
              book.name,
            )}
          />
          <PlanReadingEnd book={book.name} chapter={n} />
          {endOfBook ? <EndOfBookCard data={endOfBook} /> : null}
          {readerDash ? <ChapterReaderDash data={readerDash} /> : null}
          <StoryStepNav
            testId="chapter-nav"
            ariaLabel="Chapter"
            prev={prev ? { href: `${hub}/${prev}` + fromSuffix, label: `${book.name} ${prev}` } : undefined}
            next={next ? { href: `${hub}/${next}` + fromSuffix, label: `${book.name} ${next}` } : undefined}
          />
        </div>
        <ChapterRightRail data={railsData} />
      </div>
    </div>
  );
}
