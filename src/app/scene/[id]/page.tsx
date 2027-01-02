import { artSrcSet } from "@/lib/artSrcSet";
import Link from "next/link";
import { notFound } from "next/navigation";
import { bookIntros, getScene, maps, objectives, routes } from "@/lib/content";
import { findBookScene, getRawBookIndex, hubHrefForBook, sceneNavigation } from "@/lib/books";
import { SceneArtComing } from "@/components/scene/SceneArtComing";
import { SceneCompletion } from "@/components/collection/SceneCompletion";
import { SetPalette } from "@/components/SetPalette";
import { DEFAULT_PALETTE, paletteForBookScene, paletteForScene, sceneOverrideCaption } from "@/lib/palette";
import { getActiveProvider, providerInfo } from "@/lib/scripture/registry";
import { ScenePlayer } from "@/components/ScenePlayer";
import { BookIntroCard } from "@/components/BookIntroCard";
import { MapPanel } from "@/components/MapPanel";
import { preferredPlacesForScene } from "@/lib/mapPoints";
import { ScenePinNav } from "@/components/book/ScenePinNav";
import { sceneTeaching } from "@/lib/sceneTeaching";
import { SceneRecap, SceneSynopsis, SceneWhyItMatters } from "@/components/scene/SceneTeaching";
import { BackButton, backButtonText } from "@/components/BackButton";
import { resolveReturnOrigin } from "@/lib/returnOrigin";
import { ScenePlayOnArrival } from "@/components/ScenePlayOnArrival";
import { RecordLastScene } from "@/components/RecordLastScene";
import { SceneScrollReset } from "@/components/SceneScrollReset";
import { SceneWhoReturn } from "@/components/SceneWhoReturn";
import { staticJourneyFile, staticMapFile, staticSpeechFile } from "@/lib/speech/audioMap";
import { findSceneAudio } from "@/lib/speech/chapterClip";
import {
  bsbTextNotesForPassage,
  chapterNumberFromPassage,
  versesForPassageLabel,
} from "@/lib/scripture/bsbGenesis";
import { FamilyTree, type TreeKind } from "@/components/scene/FamilyTree";
import { BsbTextNotes } from "@/components/scripture/BsbTextNote";
import { NationsMap } from "@/components/scene/NationsMap";
import { continueChapterCta } from "@/lib/readingPlans";
import { DIVINE_SPEAKERS, narrationScriptSegments } from "@/lib/scenes/narrationScripts";
import { SetWalkingThrough } from "@/components/book/WalkingThrough";
import { SectionHeader } from "@/components/SectionHeader";
import { TriviaSectionCard } from "@/components/trivia/TriviaSectionCard";
import { EndOfBookCard } from "@/components/EndOfBookCard";
import { endOfBookForScene } from "@/lib/endOfBook";
import { isRailParam, meetJesusPosition, railFromValue, railHref } from "@/lib/meetJesusRail";
import { SceneEscapeLinks } from "@/components/ReadingEscapeLinks";
import { chapterHrefForScene, sceneSpanForId } from "@/lib/resumeChapter";
import { SceneBottomLinks } from "@/components/SceneBottomLinks";
import {
  MeetJesusAudioNext,
  MeetJesusMore,
  MeetJesusRailFooter,
  MeetJesusBackPill,
  MeetJesusRailKeeper,
  MeetJesusRailProgress,
  MeetJesusRailPill,
} from "@/components/MeetJesusRail";

// Rendered per request so the active provider reflects the live server env.
export const revalidate = 3600;

export default async function ScenePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const query = searchParams ? await searchParams : {};
  // Guided "Meet Jesus" rail (?rail=meet-jesus), only for the seven scenes in that sequence.
  const inRail = isRailParam(query.rail) && meetJesusPosition(id) !== null;
  const railFrom = inRail ? null : railFromValue(query.railFrom);
  // A rail scene opened from Home (?from=home) goes Back to Home, not to the Meet Jesus intro (H2).
  const railFromHome =
    inRail && ["home", "/"].includes((Array.isArray(query.from) ? query.from[0] : query.from) ?? "");
  const resolvedOrigin = inRail || railFromValue(query.railFrom) ? undefined : resolveReturnOrigin(query.from as string | string[] | undefined, query.via as string | string[] | undefined);
  const originBack = resolvedOrigin && resolvedOrigin.href.split(/[?#]/)[0] !== `/scene/${id}` ? resolvedOrigin : undefined;
  const railPos = inRail ? meetJesusPosition(id) : null;
  // Stepping Previous/Next inside the rail keeps "came from Home", so Back still returns to Home.
  const railHomeSuffix = railFromHome ? "&from=home" : "";
  const railAutoplay = inRail && (Array.isArray(query.play) ? query.play[0] : query.play) === "1";
  const scene = getScene(id);
  const bookScene = findBookScene(id);
  if (!scene && !bookScene) notFound();
  const isPreview = !scene || bookScene?.entry.status === "coming-soon";
  const title = scene?.title ?? bookScene!.entry.title;
  const passage = scene?.passage ?? bookScene!.entry.reference;
  // A scene with no painting of its own (Luke's Art coming slots) may have no book-index entry to fall back on.
  const image = scene?.image ?? bookScene?.entry.thumbnail;
  const bookName = scene?.book ?? bookScene!.book.name;
  const nav = sceneNavigation(id);
  const endOfBook = endOfBookForScene(id);
  const prev = nav.prev;
  const next = nav.next;
  const bookSlug = nav.hub?.slug ?? bookScene?.book.slug ?? "genesis";
  // The two hidden-nav Gospel scenes (Shepherds and Angels, The Word and the Light) have no book-index entry, so a map pin
  // must look up its scene links in the scene's own book, not the "genesis" fallback (it sent the Bethlehem pin to Rachel and Benjamin).
  const mapBookSlug = nav.hub?.slug ?? bookScene?.book.slug ?? (scene?.book ? scene.book.toLowerCase().replace(/\s+/g, "-") : "genesis");
  const teaching = sceneTeaching(bookSlug, id);
  const textOnly = getRawBookIndex(bookSlug)?.textOnly === true;
  const hubHref = nav.hub ? `/book/${nav.hub.slug}` : hubHrefForBook(bookName);
  // Only secret-free provider info crosses to the client.
  const provider = providerInfo(getActiveProvider());
  const foundAudio = !isPreview && scene && provider.id !== "esv" ? findSceneAudio(scene.passage) : undefined;
  // The old single-voice John 21 voice test is not scene narration (Jesus' voice is still Barry's call).
  const audio = foundAudio && !foundAudio.entry.id.endsWith("-voice-test") ? foundAudio : undefined;
  // Luke scene pages: chapters 1-12 reuse the existing recordings; chapters 13-24 are text-only with no Listen control
  // and no "coming" note, because no recordings are planned yet (audio is decoupled from the web work).
  const noListen = bookSlug === "luke" && !audio;
  // Scenes without a recording still mark who speaks (Genesis 4–10 scripts) so the LORD's words show in bold blue.
  const speechClip = audio && "clip" in audio ? audio.clip : undefined;
  const speechSegments =
    speechClip?.segments ??
    (audio?.entry.kind === "tts-segments"
      ? audio.entry.segments
      : !audio && scene
        ? narrationScriptSegments(scene.id)
        : undefined);

  const palette = scene
    ? paletteForScene(scene)
    : bookScene
      ? paletteForBookScene(bookScene.entry)
      : DEFAULT_PALETTE;
  // A caption only when the scene's palette differs from its book's default (a scene override).
  const moodLine = sceneOverrideCaption({
    id,
    book: bookName,
    palette: scene?.palette ?? bookScene?.entry.palette,
  });
  const scriptureVerses = versesForPassageLabel(passage);
  const chapterNum = chapterNumberFromPassage(passage);
  const continueChapter = continueChapterCta({
    passageRef: passage,
    book: bookName,
    chapter: chapterNum,
  });
  const fullChapterHref = continueChapter?.kind === "read-the-rest" ? continueChapter.href : undefined;
  const sceneEndsChapter = continueChapter?.kind === "chapter-end";

  const sceneBack = railFromHome
    ? { href: "/", label: "Home" }
    : inRail
    ? { href: "/meet-jesus", label: "Meet Jesus" }
    : originBack
      ? { href: originBack.href, label: originBack.label }
      : hubHref && nav.hub
        ? { href: hubHref, label: nav.hub.name }
        : hubHref
          ? { href: hubHref, label: bookName }
          : { href: "/", label: "Home" };
  const sceneBottomBack = { href: sceneBack.href, label: backButtonText(sceneBack.label) };

  return (
    <div className="scene-page">
      <SetWalkingThrough bookName={nav.hub?.name ?? bookName} />
      <RecordLastScene sceneId={id} />
      <SceneScrollReset sceneId={id} />
      <SetPalette palette={palette} />
      <div className="scene-head">
        {railFromHome ? (
          // Guided Meet Jesus rail opened from Home: Back returns to Home (H2).
          <BackButton href="/" label="Home" />
        ) : inRail ? (
          // Guided Meet Jesus rail: back returns to the Meet Jesus intro, not the John book hub.
          <BackButton href="/meet-jesus" label="Meet Jesus" />
        ) : originBack ? (
          // Back-navigation rule: return to the exact page the reader came from (?from=).
          <BackButton href={originBack.href} label={originBack.label} />
        ) : hubHref && nav.hub ? (
          <BackButton href={hubHref} label={nav.hub.name} />
        ) : hubHref ? (
          // A standalone scene (no book-index entry, e.g. Luke's Shepherds and Angels) still goes back to its own book.
          <BackButton href={hubHref} label={bookName} />
        ) : (
          <BackButton href="/" label="Home" />
        )}
        {moodLine ? (
          <p className="scene-mood-line" data-testid="scene-mood-line">
            {moodLine}
          </p>
        ) : null}
        {inRail ? <MeetJesusRailPill sceneId={id} /> : null}
        <MeetJesusRailKeeper sceneId={id} inRail={inRail} />
        {inRail ? <MeetJesusRailProgress sceneId={id} /> : null}
        {railFrom ? <MeetJesusBackPill railFrom={railFrom} /> : null}
        <SectionHeader as="div" title={title} />
        <p className="scene-ref" data-testid="scene-ref">{passage}</p>
        <SceneEscapeLinks sceneId={id} bookSlug={sceneSpanForId(id)?.slug ?? mapBookSlug} hidden={inRail} />
        <BsbTextNotes notes={bsbTextNotesForPassage(passage)} />
      </div>
      {inRail ? (
        // In the rail the pinned arrows step through the 7 Meet Jesus scenes, carrying ?rail=meet-jesus.
        <ScenePinNav
          back={sceneBottomBack}
          prev={railPos?.prev ? { id: railPos.prev.id, title: railPos.prev.title, href: railHref(railPos.prev.id) + railHomeSuffix } : undefined}
          next={railPos?.next ? { id: railPos.next.id, title: railPos.next.title, href: railHref(railPos.next.id) + railHomeSuffix } : undefined}
        />
      ) : (
        <ScenePinNav prev={prev} next={next} back={sceneBottomBack} />
      )}
      <div className="scene-layout">
      {isPreview ? (
        <div className="preview-soon" data-testid="story-coming-soon">
          <div className="art-frame" data-testid="scene-art">
            {image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={image} srcSet={artSrcSet(image)} sizes="(max-width: 640px) 100vw, 1280px" decoding="async" alt={`Illustration: ${title}`} />
            ) : (
              <SceneArtComing />
            )}
          </div>
          <p className="banner warn">Story coming soon.</p>
        </div>
      ) : (
        <ScenePlayer
          key={scene!.id}
          sceneId={scene!.id}
          passage={scene!.passage}
          image={scene!.image || undefined}
          textOnly={textOnly}
          noListen={noListen}
          title={scene!.title}
          duration={scene!.duration}
          provider={provider}
          objective={scene!.objectiveId ? objectives[scene!.objectiveId] : undefined}
          route={scene!.mapRoute ? routes[scene!.mapRoute] : undefined}
          speechRef={audio?.mapped.display}
          speechFile={audio ? staticSpeechFile(audio.entry) : undefined}
          speechSegments={speechSegments}
          speechClip={speechClip ? { startRatio: speechClip.startRatio, endRatio: speechClip.endRatio, segmentRatios: speechClip.segmentRatios } : undefined}
          mapRouteId={scene!.mapRoute}
          journeyFile={scene!.mapRoute ? staticJourneyFile(scene!.mapRoute) : undefined}
          redLetterSpeakers={DIVINE_SPEAKERS}
          initialVerses={scriptureVerses?.map((v) => ({ number: v.verse, text: v.text }))}
          // Rail mode: no "Read the rest of John 2" chapter CTA competing with the 7-scene Meet Jesus flow.
          continueChapter={inRail ? undefined : (continueChapter ?? undefined)}
          fullChapterHref={inRail ? undefined : fullChapterHref}
          sceneEndsChapter={inRail ? false : sceneEndsChapter}
          bookName={bookName}
          bookSlug={bookSlug}
          intro={teaching ? <SceneSynopsis text={teaching.synopsis} /> : undefined}
          afterReading={
            teaching && teaching.whyItMatters ? (
              <>
                <SceneWhyItMatters text={teaching.whyItMatters} />
                <SceneRecap
                  teaching={teaching}
                  bookSlug={bookSlug}
                  sceneId={id}
                  railContext={{
                    rail: inRail,
                    railFrom: (Array.isArray(query.railFrom) ? query.railFrom[0] : query.railFrom) ?? null,
                  }}
                />
                <SceneWhoReturn sceneId={id} />
              </>
            ) : undefined
          }
          chapter={chapterNum}
          visualSlot={
            scene?.visual ? (
              <div className="scene-visual">
                {scene.visual === "family-tree" ? (
                  <FamilyTree
                    tree={
                      (
                        {
                          "shem-line": "shem-line",
                          "jacobs-twelve-sons": "jacobs-sons",
                          "esaus-line": "esaus-line",
                          "adam-to-noah": "adam-to-noah",
                        } as Record<string, TreeKind>
                      )[scene.id] ?? "adam-to-noah"
                    }
                  />
                ) : (
                  <NationsMap bookSlug={bookSlug} />
                )}
              </div>
            ) : undefined
          }
          completionSlot={
            !inRail ? (
              <>
                <SceneCompletion sceneId={scene!.id} sceneTitle={scene!.title} bookId={bookSlug} />
                <TriviaSectionCard sceneId={scene!.id} />
              </>
            ) : undefined
          }
          mapSlot={
            !inRail && scene!.mapId && scene!.mapId !== "table-of-nations" ? (
              <div className="side-by-side">
                <MapPanel map={maps[scene!.mapId]} mapId={scene!.mapId} listenSrc={staticMapFile(scene!.mapId)} preferredPlaces={preferredPlacesForScene(id)} bookSlug={mapBookSlug} />
              </div>
            ) : undefined
          }
          bsbNotesSlot={(() => {
            const bsbNotes = bsbTextNotesForPassage(passage);
            return bsbNotes.length > 0 ? <div className="scene-wide-bsb-notes"><BsbTextNotes notes={bsbNotes} /></div> : undefined;
          })()}
          endOfBookSlot={!inRail && endOfBook ? <EndOfBookCard data={endOfBook} /> : undefined}
        />
      )}
      {inRail ? <MeetJesusAudioNext sceneId={id} autoplay={railAutoplay} /> : null}
      {/* "Listen to this scene" links (for example from /on-your-mind) arrive with ?play=1. */}
      {!inRail ? <ScenePlayOnArrival /> : null}
      {!isPreview && scene && inRail ? (
        <MeetJesusMore>
          <SceneCompletion sceneId={scene.id} sceneTitle={scene.title} bookId={bookSlug} />
          <TriviaSectionCard sceneId={scene.id} />
          <div className="side-by-side">
            {scene.mapId && scene.mapId !== "table-of-nations" ? (
              <MapPanel map={maps[scene.mapId]} mapId={scene.mapId} listenSrc={staticMapFile(scene.mapId)} preferredPlaces={preferredPlacesForScene(id)} bookSlug={mapBookSlug} />
            ) : null}
          </div>
        </MeetJesusMore>
      ) : null}
      </div>
      {inRail ? <MeetJesusRailFooter sceneId={id} chapterHref={chapterHrefForScene(id)} /> : <SceneBottomLinks sceneId={id} prev={prev} next={next} />}
      {inRail && endOfBook ? <EndOfBookCard data={endOfBook} /> : null}

    </div>
  );
}
