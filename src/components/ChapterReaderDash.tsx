"use client";

import { artSrcSet } from "@/lib/artSrcSet";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { LazyMapCanvas as MapCanvas } from "@/components/LazyMapCanvas";
import { SceneJournalLine } from "@/components/SceneJournalLine";
import { COLLECTION_PROGRESS_EVENT, readCollectionProgress } from "@/lib/collectionProgressStore";
import {
  dashSceneForVerse,
  type ChapterReaderDashData,
  type DashScene,
} from "@/lib/chapterReaderDash";
import { chipVerseFromHash } from "@/lib/resumeChapter";

function useCollapsed() {
  const [collapsed, setCollapsed] = useState(false);
  const toggle = () => setCollapsed((current) => !current);
  return { collapsed, toggle };
}

function useCurrentScene(scenes: DashScene[]) {
  const [verse, setVerse] = useState(1);

  useEffect(() => {
    const fromHash = () => setVerse(chipVerseFromHash(window.location.hash));
    fromHash();
    const fromActive = () => {
      const active = document.querySelector<HTMLElement>(".speech-verse-active[id]");
      const match = active?.id.match(/^v(\d+)$/);
      if (match) setVerse(Number(match[1]));
    };
    window.addEventListener("hashchange", fromHash);
    const timer = window.setInterval(fromActive, 800);
    return () => {
      window.removeEventListener("hashchange", fromHash);
      window.clearInterval(timer);
    };
  }, []);

  return dashSceneForVerse(scenes, verse);
}

function useCompletedScenes() {
  const [ids, setIds] = useState<string[]>([]);
  useEffect(() => {
    const sync = () => setIds(readCollectionProgress().completedSceneIds);
    sync();
    window.addEventListener(COLLECTION_PROGRESS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(COLLECTION_PROGRESS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return ids;
}

function ScenePanel({ scene, done }: { scene: DashScene; done: boolean }) {
  return (
    <section className="reader-dash-panel" data-panel="scene" aria-labelledby="reader-dash-scene-title">
      <h2 id="reader-dash-scene-title" className="reader-dash-kicker">
        This scene
      </h2>
      {scene.image ? (
        <div className="reader-dash-art">
          <img src={scene.image} srcSet={artSrcSet(scene.image)} sizes="320px" alt="" loading="lazy" decoding="async" />
        </div>
      ) : null}
      <h3 className="reader-dash-title">{scene.title}</h3>
      <p className="reader-dash-ref">{scene.reference}</p>
      <p className="reader-dash-status">{done ? "Finished" : "In this chapter"}</p>
      <Link href={`/scene/${scene.id}`} className="hub-btn secondary reader-dash-link">
        Open the scene
      </Link>
    </section>
  );
}

function ProgressPanel({
  bookName,
  chapter,
  lastChapter,
  scenes,
  completed,
}: {
  bookName: string;
  chapter: number;
  lastChapter: number;
  scenes: DashScene[];
  completed: string[];
}) {
  const done = scenes.filter((scene) => completed.includes(scene.id)).length;
  const total = scenes.length;
  const chapterPct = lastChapter > 0 ? Math.min(100, Math.round((chapter / lastChapter) * 100)) : 0;
  return (
    <section className="reader-dash-panel" data-panel="progress" aria-labelledby="reader-dash-progress-title">
      <h2 id="reader-dash-progress-title" className="reader-dash-kicker">
        In this book
      </h2>
      <p className="reader-dash-progress-label">
        {bookName} · chapter {chapter} of {lastChapter}
      </p>
      <div
        className="reader-dash-meter"
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={lastChapter}
        aria-valuenow={chapter}
        aria-label={`${bookName}, chapter ${chapter} of ${lastChapter}`}
      >
        <span style={{ width: `${chapterPct}%` }} />
      </div>
      {total > 0 ? (
        <p className="reader-dash-progress-note">
          {done} of {total} scene{total === 1 ? "" : "s"} in this chapter finished
        </p>
      ) : null}
    </section>
  );
}

function WhoPanel({ people }: { people: ChapterReaderDashData["people"] }) {
  if (people.length === 0) return null;
  return (
    <section className="reader-dash-panel" data-panel="cast" aria-labelledby="reader-dash-cast-title">
      <h2 id="reader-dash-cast-title" className="reader-dash-kicker">
        Who&apos;s in this chapter
      </h2>
      <ul className="reader-dash-cast">
        {people.map((person) => (
          <li key={person.id}>
            {person.asLight ? (
              <span className="reader-dash-light" aria-hidden="true" />
            ) : person.portrait ? (
              <img
                src={person.portrait.src}
                alt=""
                className="reader-dash-face"
                style={{ objectPosition: person.portrait.objectPosition }}
              />
            ) : (
              <span className="reader-dash-initial" aria-hidden="true">
                {person.name.slice(0, 1)}
              </span>
            )}
            <span>
              <strong>{person.name}</strong>
              {person.asLight ? <span className="muted"> Voice, light, and presence</span> : null}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function MapPanel({ data, scene }: { data: NonNullable<ChapterReaderDashData["map"]>; scene?: DashScene }) {
  const markers = useMemo(
    () =>
      data.places.map((place) => ({
        name: place.name,
        lng: place.lng,
        lat: place.lat,
        note: place.note,
        scenes: place.scenes,
      })),
    [data.places],
  );
  const preferred = scene?.places?.slice(0, 3);
  return (
    <section className="reader-dash-panel" data-panel="map" aria-labelledby="reader-dash-map-title">
      <h2 id="reader-dash-map-title" className="reader-dash-kicker">
        On the map
      </h2>
      <p className="reader-dash-ref">{data.title}</p>
      <div className="reader-dash-map">
        <MapCanvas
          markers={markers}
          path={data.routePath}
          center={data.center}
          zoom={data.zoom}
          height={320}
          label={data.title}
          openPlaces={preferred && preferred.length > 0 ? preferred : markers.map((m) => m.name)}
          fit="tight"
          fallback={
            <p className="muted reader-dash-map-fallback">
              {markers.map((place) => place.name).join(", ")}
            </p>
          }
        />
      </div>
    </section>
  );
}

function NotesPanel({ sceneId }: { sceneId: string }) {
  return (
    <section className="reader-dash-panel" data-panel="notes" aria-labelledby="reader-dash-notes-title">
      <h2 id="reader-dash-notes-title" className="reader-dash-kicker">
        Notes
      </h2>
      <SceneJournalLine sceneId={sceneId} />
    </section>
  );
}

/**
 * Side panels for tall / rotated monitors only. Hidden on phones and landscape desktops
 * (see friday-fixes.css). Each panel is a self-contained section so it can be dropped
 * or toggled without touching the reading column.
 */
export function ChapterReaderDash({ data }: { data: ChapterReaderDashData }) {
  const { collapsed, toggle } = useCollapsed();
  const scene = useCurrentScene(data.scenes);
  const completed = useCompletedScenes();

  return (
    <>
      <button
        type="button"
        className={`reader-dash-toggle${collapsed ? " is-collapsed" : ""}`}
        data-testid="reader-dash-toggle"
        onClick={toggle}
      >
        {collapsed ? "Show side panels" : "Hide side panels"}
      </button>
      <aside
        className={`reader-dash${collapsed ? " is-collapsed" : ""}`}
        data-testid="reader-dash"
        hidden={collapsed}
        aria-label="Chapter context"
      >
        <div className="reader-dash-primary">
          {scene ? <ScenePanel scene={scene} done={completed.includes(scene.id)} /> : null}
          <ProgressPanel
            bookName={data.bookName}
            chapter={data.chapter}
            lastChapter={data.lastChapter}
            scenes={data.scenes}
            completed={completed}
          />
        </div>
        <div className="reader-dash-secondary">
          {data.map ? <MapPanel data={data.map} scene={scene} /> : null}
          <WhoPanel people={data.people} />
          {scene ? <NotesPanel sceneId={scene.id} /> : null}
        </div>
      </aside>
    </>
  );
}
