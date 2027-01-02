import { notFound } from "next/navigation";
import { getBookIndex } from "@/lib/books";
import { maps, routes } from "@/lib/content";
import { BookHubClient } from "@/components/book/BookHubClient";
import { BookIntroCard } from "@/components/BookIntroCard";
import { SetPalette } from "@/components/SetPalette";
import { paletteForBookSlug } from "@/lib/palette";
import { BookGlance } from "@/components/book/BookGlance";
import { MediaSection } from "@/components/book/MediaSection";
import { SetWalkingThrough } from "@/components/book/WalkingThrough";
import { SectionHeader } from "@/components/SectionHeader";
import { TriviaEntry } from "@/components/trivia/TriviaEntry";
import { hasTrivia } from "@/lib/trivia";
import { BookLanding } from "@/components/book/landing/BookLanding";
import { hasLandingPage } from "@/lib/bookLanding";
import { PageBack } from "@/components/PageBack";
import { homeFallback } from "@/lib/returnOrigin";
import { SavedOfflineMark } from "@/components/offline/SavedOfflineMark";

export const revalidate = 3600;

export default async function BookPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const book = getBookIndex(slug);
  if (!book) notFound();

  const intro = book.intro;
  const map = book.mapId ? maps[book.mapId] : undefined;
  const overviewMaps = (book.overviewMapIds ?? (book.mapId ? [book.mapId] : []))
    .map((id) => (maps[id] ? { id, map: maps[id] } : undefined))
    .filter((entry): entry is { id: string; map: (typeof maps)[string] } => Boolean(entry));
  const overviewRoutes = (book.overviewRouteIds ?? [])
    .map((id) => (routes[id] ? { id, route: routes[id] } : undefined))
    .filter((r): r is { id: string; route: (typeof routes)[string] } => Boolean(r));

  // Approved "Listen, Learn, Look" landing page: Ruth only for now. Other books keep the page below.
  if (hasLandingPage(book.slug)) {
    return (
      <>
        <PageBack fallback={homeFallback()} selfPath={`/book/${book.slug}`} />
        <SetWalkingThrough bookName={book.name} />
        <SetPalette palette={paletteForBookSlug(book.slug)} />
        <BookLanding book={book} map={map} overviewMaps={overviewMaps} routes={overviewRoutes} />
      </>
    );
  }

  return (
    <div className="book-hub" data-testid="book-hub" data-book={book.slug}>
      <PageBack fallback={homeFallback()} selfPath={`/book/${book.slug}`} />
      <SetWalkingThrough bookName={book.name} />
      <SetPalette palette={paletteForBookSlug(book.slug)} />
      <SectionHeader
        className="hub-hero-band"
        eyebrow={
          <>
            <span className="pill">{intro.testament}</span>
            {book.textOnly ? (
              <span className="pill" data-testid="read-only-badge" style={{ marginLeft: "0.4rem" }}>
                Read only · Audio coming soon
              </span>
            ) : null}
          </>
        }
        title={book.name}
        bookSwitcher={book.name}
        subtitle={book.subtitle}
      />
      <header className="hub-hero">
        <div className="hub-hero-body">
          <BookGlance glance={book.glance} bookSlug={book.slug} intro={intro} />
          <p className="hub-focus">{intro.focus}</p>
          <SavedOfflineMark slug={book.slug} />
          {hasTrivia(book.slug) && <TriviaEntry slug={book.slug} />}
          <BookIntroCard name={book.name} intro={intro} />
        </div>
      </header>

      <BookHubClient book={book} map={map} mapId={book.mapId} overviewMaps={overviewMaps} routes={overviewRoutes} />

      <MediaSection items={book.media} bookSlug={book.slug} bookName={book.name} periods={book.periods} />
    </div>
  );
}
