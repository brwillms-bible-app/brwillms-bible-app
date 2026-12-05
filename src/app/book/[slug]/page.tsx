import { notFound } from "next/navigation";
import { getBookIndex } from "@/lib/books";
import { maps, routes } from "@/lib/content";
import { BookHubClient } from "@/components/book/BookHubClient";
import { BookIntroCard } from "@/components/BookIntroCard";
import { SetPalette } from "@/components/SetPalette";
import { GenesisCarousel } from "@/components/GenesisCarousel";
import { bookCarouselSlides } from "@/lib/genesisCarousel";
import { builtScenesInStoryOrder } from "@/lib/books";
import { paletteForBookSlug } from "@/lib/palette";
import { BookGlance } from "@/components/book/BookGlance";
import { MediaSection } from "@/components/book/MediaSection";
import { SetWalkingThrough } from "@/components/book/WalkingThrough";

export const dynamic = "force-dynamic";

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

  return (
    <div className="book-hub" data-testid="book-hub" data-book={book.slug}>
      <SetWalkingThrough bookName={book.name} />
      <SetPalette palette={paletteForBookSlug(book.slug)} />
      <header className="hub-hero">
        <div className="hub-hero-band">
          <span className="pill">{intro.testament}</span>
          <p className="hub-kicker">{book.name}</p>
          <h1>{book.subtitle ?? book.name}</h1>
        </div>
        <div className="hub-hero-body">
          <BookGlance glance={book.glance} bookSlug={book.slug} intro={intro} />
          <p className="hub-focus">{intro.focus}</p>
          {book.slug === "genesis" ? (
            <GenesisCarousel />
          ) : (
            <GenesisCarousel
              label={`${book.name} scenes`}
              slides={bookCarouselSlides(
                builtScenesInStoryOrder(book).map((s) => ({
                  id: s.id,
                  title: s.title,
                  passage: s.reference,
                  image: s.thumbnail,
                })),
              )}
            />
          )}
          <BookIntroCard name={book.name} intro={intro} />
        </div>
      </header>

      <BookHubClient book={book} map={map} mapId={book.mapId} overviewMaps={overviewMaps} routes={overviewRoutes} />

      <MediaSection items={book.media} bookSlug={book.slug} bookName={book.name} periods={book.periods} />
    </div>
  );
}
