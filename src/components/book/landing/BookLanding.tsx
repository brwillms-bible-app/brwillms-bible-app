import { artSrcSet } from "@/lib/artSrcSet";
import Link from "next/link";
import type { BookIndex } from "@/lib/books";
import { getRawBookIndex, scenesInStoryOrder } from "@/lib/books";
import type { MapInfo, MapRoute } from "@/lib/content";
import { SectionHeader } from "@/components/SectionHeader";
import { BookGlance } from "@/components/book/BookGlance";
import { MediaSection } from "@/components/book/MediaSection";
import { DiscussionPrompts } from "@/components/book/DiscussionPrompts";
import { JourneyOverviewMap } from "@/components/book/JourneyOverviewMap";
import { landingOrientation, landingSections, lookDetailText } from "@/lib/bookLanding";
import { bookTimelineHref, hasBookTimeline, timelineHeading } from "@/lib/bookTimeline";
import type { BookMediaItem } from "@/lib/books";
import { authorshipFor } from "@/lib/bookAuthorship";
import { bundledBookBySlug } from "@/lib/scripture/bundledBooksMeta";
import { findChapterAudio } from "@/lib/speech/audioMap";
import { getTriviaSet } from "@/lib/trivia";
import { hasTenCommandments } from "@/lib/tenCommandments";
import { ReadContinueButton } from "./ReadContinueButton";
import { LandingDoors } from "./LandingDoors";
import { LandingChecklist } from "./LandingChecklist";
import { personRowsForBook } from "@/lib/personProfile";
import { chapterArtMap } from "@/lib/chapterArt";
import { WideHubPanel, WidePromisesView, type HubPanelItem } from "./WideHubPanel";
import { visibleCardsForBook } from "@/lib/cards";
import "@/app/book-landing.css";
import "@/app/wide-left-panel.css";

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/**
 * Book landing page, "Listen, Learn, Look" (approved Ruth template, Dec 5, 2026):
 * title, art + orientation, one big Read/Continue button, three equal doors, then an open
 * "In this book" checklist. Nothing is locked; Scripture is never gated.
 */
export function BookLanding({
  book,
  map,
  overviewMaps,
  routes,
}: {
  book: BookIndex;
  map?: MapInfo;
  overviewMaps: { id: string; map: MapInfo }[];
  routes: { id: string; route: MapRoute }[];
}) {
  const intro = book.intro;
  const scenes = scenesInStoryOrder(book);
  const orientation = landingOrientation(book.slug);
  const keyVerse = book.glance?.keyVerse;
  const keyMatch = keyVerse?.ref.match(/(\d+):(\d+)/);
  const keyHref = keyMatch ? `/book/${book.slug}/${keyMatch[1]}#v${keyMatch[2]}` : `/book/${book.slug}/1`;
  const featured = scenes.find((s) => s.id === book.featuredSceneId && s.thumbnail) ?? scenes.find((s) => s.thumbnail);

  const chapterArt = chapterArtMap(scenes);
  const bundled = bundledBookBySlug(book.slug);
  const chapters = bundled
    ? Array.from({ length: bundled.lastChapter }, (_, i) => ({ n: i + 1, verses: bundled.counts[i + 1] ?? 0 }))
    : [];
  // Listen links to real chapter narration only when the book has it; otherwise the honest "coming" door.
  const narratedChapters = chapters.filter((c) => findChapterAudio(book.name, c.n)).map((c) => c.n);
  const narrated = narratedChapters[0];
  const listenHref = narrated ? `/book/${book.slug}/${narrated}` : undefined;

  const trivia = getTriviaSet(book.slug);
  const quiz = trivia ? { total: trivia.questions.length } : null;

  const routesWithScenes = routes.map((r) => ({ ...r, scene: scenes.find((s) => s.mapRouteId === r.id) }));
  const mapItems = (book.media ?? []).filter((m) => m.kind === "map");
  // A book with no timeline media item still has its eras (book.periods); show those instead of nothing.
  // The scoped view drops eras with no built scenes (Luke has none yet), so read the eras from the full index.
  const periods = getRawBookIndex(book.slug)?.periods ?? book.periods;
  const timelineItems: BookMediaItem[] = (book.media ?? []).filter((m) => m.kind === "timeline");
  if (timelineItems.length === 0 && periods.length > 0) {
    timelineItems.push({
      id: `${book.slug}-timeline`,
      kind: "timeline",
      title: timelineHeading(book.slug),
      blurb: book.glance?.when ?? "",
    });
  }
  const builtCount = scenes.filter((s) => s.status === "built").length;
  const mapCount = overviewMaps.length || mapItems.length;
  const routeCount = routes.length;
  const mapNames = (overviewMaps.length ? overviewMaps.map((m) => m.map.title) : mapItems.map((m) => m.title)).join(" · ");
  const mapsMeta = `${plural(mapCount, "map", "maps")}${routeCount ? ` and ${plural(routeCount, "journey route", "journey routes")}` : ""}${mapNames ? ` · ${mapNames}` : ""}`;
  const timelineMeta = timelineItems[0]?.blurb || "Where this book sits in the whole Bible story.";
  const sections = landingSections({
    scenes: scenes.length,
    people: book.cast.length,
    maps: mapCount + routeCount + (map ? 1 : 0),
    timeline: timelineItems.length > 0,
    quiz: Boolean(quiz),
  });
  const lookDetail = lookDetailText({
    scenes: builtCount,
    people: book.cast.length,
    maps: mapCount,
    timeline: sections.timeline,
  });

  const authorship = authorshipFor(book.slug, intro);

  // Wide left control panel (>= 1200px): fixed-order switch list; items a book does not have are left out.
  const promiseCards = visibleCardsForBook(book.slug).filter((card) => card.type === "promise");
  const panelItems: HubPanelItem[] = [
    { id: "chapters", label: "Chapters", count: chapters.length ? String(chapters.length) : undefined },
    ...(sections.scenes ? [{ id: "scenes" as const, label: "Painted Scenes", count: String(scenes.length) }] : []),
    ...(sections.people ? [{ id: "people" as const, label: "People", count: String(book.cast.filter((p) => !p.minorRole && p.id !== "narrator").length) }] : []),
    ...(sections.maps ? [{ id: "maps" as const, label: "Maps" }] : []),
    ...(sections.timeline ? [{ id: "timeline" as const, label: "Timeline" }] : []),
    ...(promiseCards.length > 0 ? [{ id: "promises" as const, label: "Promises", count: String(promiseCards.length) }] : []),
    ...(hasTenCommandments(book.slug) ? [{ id: "commandments" as const, label: "The Ten Commandments" }] : []),
    ...(sections.quiz ? [{ id: "quiz" as const, label: "Quiz" }] : []),
    { id: "about", label: "About this book" },
    ...(book.discussions && book.discussions.length > 0 ? [{ id: "deeper" as const, label: "Go Deeper" }] : []),
  ];
  const shortBook = chapters.length > 0 && chapters.length <= 4;

  return (
    <div className="book-hub book-landing" data-testid="book-hub" data-book={book.slug} data-landing="listen-learn-look" data-wide-view="chapters" data-wide-short={shortBook ? "true" : "false"}>
      <SectionHeader
        className="hub-hero-band"
        eyebrow={<span className="pill">{intro.testament}</span>}
        title={book.name}
        bookSwitcher={book.name}
        subtitle={book.subtitle}
      />
      {book.textOnly ? (
        <p className="pill" data-testid="read-only-badge" style={{ marginTop: "0.35rem", display: "inline-block" }}>
          Read only · Audio coming soon
        </p>
      ) : null}
      {book.glance?.tagline ? <p className="landing-tagline">{book.glance.tagline}</p> : null}

      <section className="landing-top" aria-label={`${book.name} at a glance`}>
        {featured ? (
          <figure className="landing-art">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={featured.thumbnail} srcSet={artSrcSet(featured.thumbnail)} sizes="(max-width: 640px) 100vw, 800px" decoding="async" alt={`Illustration: ${featured.title}`} />
          </figure>
        ) : null}
        <dl className="landing-orientation" data-testid="landing-orientation">
          <p className="landing-orientation-kicker">Orientation</p>
          {orientation ? (
            <>
              <div>
                <dt>Author</dt>
                <dd>{orientation.author}</dd>
              </div>
              <div>
                <dt>Set in</dt>
                <dd>{orientation.setIn}</dd>
              </div>
            </>
          ) : null}
          {keyVerse ? (
            <div>
              <dt>Key verse</dt>
              <dd>
                <Link href={keyHref} className="landing-verse-link" data-testid="landing-key-verse">
                  {keyVerse.ref}
                </Link>
              </dd>
            </div>
          ) : null}
        </dl>
        <ReadContinueButton slug={book.slug} bookName={book.name} />
      </section>

      <WideHubPanel slug={book.slug} bookName={book.name} items={panelItems} shortBook={shortBook} art={featured?.thumbnail ? { src: featured.thumbnail, title: featured.title } : undefined} />

      <LandingDoors slug={book.slug} bookName={book.name} listenHref={listenHref} quiz={quiz} lookDetail={lookDetail} />

      <LandingChecklist
        slug={book.slug}
        bookName={book.name}
        chapters={chapters.map((c) => ({ ...c, art: chapterArt.get(c.n) }))}
        sections={sections}
        narratedChapters={narratedChapters}
        scenes={scenes.map((s) => ({ id: s.id, title: s.title, reference: s.reference, thumbnail: s.thumbnail, status: s.status }))}
        people={book.cast.filter((p) => !p.minorRole).map((p) => ({ id: p.id, name: p.name, role: p.role, cardId: p.cardId, minorRole: p.minorRole }))}
        personRows={personRowsForBook(book.slug, book.cast.map((p) => ({ id: p.id, name: p.name, role: p.role, cardId: p.cardId, minorRole: p.minorRole })))}
        mapIds={overviewMaps.length ? overviewMaps.map((m) => m.id) : mapItems.map((m) => m.mapId).filter((id): id is string => Boolean(id))}
        mapsMeta={mapsMeta}
        mapsContent={
          <>
            {map ? (
              <JourneyOverviewMap book={book} map={map} mapId={book.mapId} overviewMaps={overviewMaps} routes={routesWithScenes} scenes={scenes} embedded />
            ) : null}
            <MediaSection items={mapItems} bookSlug={book.slug} bookName={book.name} periods={book.periods} bare />
          </>
        }
        timelineMeta={timelineMeta}
        timelineContent={
          <>
            <MediaSection items={timelineItems} bookSlug={book.slug} bookName={book.name} periods={periods} bare />
            {hasBookTimeline(scenes) ? (
              <p className="landing-timeline-link">
                <Link href={bookTimelineHref(book.slug)} className="hub-link" data-testid="landing-book-timeline-link">
                  {timelineHeading(book.slug)}
                </Link>
              </p>
            ) : null}
            <p className="landing-timeline-link">
              <Link href="/timeline" className="hub-link" data-testid="whole-bible-timeline-link">
                Timeline
              </Link>
            </p>
          </>
        }
        quiz={quiz}
        commandments={hasTenCommandments(book.slug)}
      />

      {promiseCards.length > 0 ? (
        <WidePromisesView bookName={book.name}>
          <ul className="wide-promise-cards">
            {promiseCards.map((card) => (
              <li key={card.id} className="wide-promise-card" data-testid={`wide-promise-${card.id}`}>
                <span className="wide-promise-title">{card.title}</span>
                {card.passageRef ? <span className="wide-promise-ref">{card.passageRef}</span> : null}
                {card.blurb ? <span className="wide-promise-blurb">{card.blurb}</span> : null}
              </li>
            ))}
          </ul>
        </WidePromisesView>
      ) : null}

      <details className="landing-about" data-testid="landing-about">
        <summary>
          <span className="landing-about-title">About {book.name}</span>
          <span className="landing-about-meta">The big idea, who, what, where, and when</span>
        </summary>
        <div className="landing-about-body">
          <p className="hub-focus">{intro.focus}</p>
          <BookGlance glance={book.glance} bookSlug={book.slug} intro={intro} showAuthor={false} />
          {authorship ? (
            <p className="fineprint" data-testid="landing-transmitted">
              {authorship.transmitted} Background commentary, not Scripture text.
            </p>
          ) : null}
        </div>
      </details>

      <DiscussionPrompts prompts={book.discussions} scenes={scenes} objectives={intro.objectives} bookName={book.name} collapseAbove={12} />
    </div>
  );
}
