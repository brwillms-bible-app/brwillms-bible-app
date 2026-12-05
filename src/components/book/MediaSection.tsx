import type { BookMediaItem, TimelinePeriod } from "@/lib/books";
import { maps, routes } from "@/lib/content";
import { MapPanel } from "@/components/MapPanel";
import { NationsMap } from "@/components/scene/NationsMap";
import { RouteMapCard } from "@/components/RouteMapCard";

/**
 * Media section below a book's scenes: maps, timelines, and (later) diagrams such as the
 * tabernacle or temple. Keeps interactive media out of the main scene flow.
 */
export function MediaSection({
  items,
  bookSlug,
  bookName,
  periods = [],
}: {
  items?: BookMediaItem[];
  bookSlug: string;
  bookName: string;
  periods?: TimelinePeriod[];
}) {
  const shown = (items ?? []).filter((item) => item.kind !== "map" || (item.mapId && maps[item.mapId]));
  if (shown.length === 0) return null;
  return (
    <section className="book-media" id="media" data-testid="book-media" data-book={bookSlug} aria-labelledby={`media-${bookSlug}`}>
      <h2 id={`media-${bookSlug}`} className="book-media-title">
        Media
      </h2>
      <p className="book-media-lede">Maps, timelines, and diagrams for {bookName}.</p>
      <div className="book-media-list">
        {shown.map((item) => (
          <article key={item.id} className="book-media-item" data-testid={`media-${item.id}`} data-kind={item.kind}>
            <header className="book-media-head">
              <span className="pill">{item.kind === "map" ? "Map" : item.kind === "timeline" ? "Timeline" : "Diagram"}</span>
              <h3>{item.title}</h3>
              <p>{item.blurb}</p>
            </header>
            {item.kind === "map" && item.mapId === "table-of-nations" ? <NationsMap bookSlug={bookSlug} /> : item.kind === "map" && item.mapId ? <MapPanel map={maps[item.mapId]} mapId={item.mapId} bookSlug={bookSlug} /> : null}
            {item.kind === "map"
              ? (item.routeIds ?? [])
                  .filter((id) => routes[id])
                  .map((id) => <RouteMapCard key={id} route={routes[id]} journeyRouteId={id} bookSlug={bookSlug} />)
              : null}
            {item.kind === "timeline" ? (
              <ol className="book-media-timeline">
                {periods.map((p) => (
                  <li key={p.id}>
                    <strong>{p.label}</strong>
                    {p.caption ? <span> {p.caption}</span> : null}
                  </li>
                ))}
              </ol>
            ) : null}
            {item.kind === "diagram" ? <p className="banner warn">Interactive diagram coming later.</p> : null}
          </article>
        ))}
      </div>
    </section>
  );
}
