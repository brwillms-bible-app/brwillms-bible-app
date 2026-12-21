"use client";

import { useEffect, useId, useRef } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { TradingCard } from "@/components/collection/TradingCard";
import { sceneForCard } from "@/lib/cards";
import { maps } from "@/lib/content";
import { selectLabeledPoints } from "@/lib/mapPoints";
import { focusableElements } from "@/lib/unlockReveal";
import type { GlanceWhoTarget, GlanceWhereTarget, GlanceSceneLink } from "@/lib/glanceTargets";
import { MapLegend } from "@/components/MapLegend";
import { personForWhoName } from "@/lib/personLinks";
import {
  personHrefFrom,
  sceneFromValue,
  sceneWhoReturnHref,
  withWhoReturn,
  type SceneReturnContext,
} from "@/lib/personBack";
import { bookSlugForSceneId as bookSlugForScene } from "@/lib/sceneBookLookup";
import { rememberWhoReturn, scrollToWho } from "@/lib/sceneWhoReturn";

export interface WhoReturnContext {
  sceneId: string;
  railContext?: SceneReturnContext;
}

function sceneIdOf(href: string): string | null {
  const m = /^\/scene\/([^/?#]+)/.exec(href);
  return m ? decodeURIComponent(m[1]) : null;
}

function backToWhoLater(onClose: () => void): void {
  onClose();
  // Body scroll lock is released when the overlay unmounts; scroll right after, then again once layout settles.
  window.requestAnimationFrame(() => window.requestAnimationFrame(() => scrollToWho()));
  window.setTimeout(() => scrollToWho(), 150);
}

const MapCanvas = dynamic(() => import("@/components/LazyMapCanvas").then((m) => m.LazyMapCanvas), {
  ssr: false,
  loading: () => <p className="muted">Loading the map…</p>,
});

export type GlanceOverlayState =
  | { kind: "who"; target: GlanceWhoTarget }
  | { kind: "where"; target: GlanceWhereTarget };

function SceneList({ scenes, empty }: { scenes: GlanceSceneLink[]; empty: string }) {
  if (scenes.length === 0) return <p className="muted">{empty}</p>;
  return (
    <ul className="glance-overlay-scenes" data-testid="glance-overlay-scenes">
      {scenes.map((scene) => (
        <li key={scene.id}>
          <Link href={`/scene/${scene.id}`}>{scene.title}</Link>
        </li>
      ))}
    </ul>
  );
}

function WhoBody({
  target,
}: {
  target: GlanceWhoTarget;
  completedSceneIds: readonly string[];
}) {
  if (target.kind === "card") {
    const cards = target.cards.length > 0 ? target.cards : [target.card];
    return (
      <div
        className="glance-overlay-card"
        data-testid="glance-overlay-card"
        data-count={cards.length}
      >
        <ul className="glance-overlay-card-list">
          {cards.map((card) => {
            const scene = sceneForCard(card);
            return (
              <li key={card.id} data-card-id={card.id}>
                <TradingCard
                  card={card}
                  size="full"
                  state="unlocked"
                  sceneTitle={scene?.title ?? card.passageRef}
                  sceneHref={scene?.status === "built" ? `/scene/${scene.id}` : undefined}
                />
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  return (
    <div className="glance-overlay-note" data-testid="glance-overlay-note">
      <h2 className="glance-overlay-name">
        {target.name}
      </h2>
      {target.description ? <p>{target.description}</p> : null}
      {target.kind === "scene" ? (
        <p>
          <Link href={target.href} data-testid="glance-overlay-scene-link">
            Open {target.scene.title}
          </Link>
        </p>
      ) : null}
      {target.kind === "chapter" ? (
        <p>
          <Link href={target.href} data-testid="glance-overlay-chapter-link">
            Open Luke {target.chapter}
          </Link>
        </p>
      ) : null}
    </div>
  );
}

function WhereBody({ target }: { target: GlanceWhereTarget }) {
  if (target.kind === "map") {
    const focusNames = target.placeNames?.length ? target.placeNames : [target.placeName];
    const map = maps[target.mapId];
    const focusPlaces = selectLabeledPoints(map?.places ?? [], { preferred: focusNames, focus: focusNames });
    const markers = map
      ? focusPlaces.map((place) => ({
          ...place,
          scenes: target.scenes,
        }))
      : [
          {
            name: target.placeName,
            lng: target.lng,
            lat: target.lat,
            note: target.note,
            scenes: target.scenes,
          },
        ];
    const fallback = (
      <div className="map-fallback" role="img" aria-label={`Map: ${target.mapTitle}`}>
        {target.placeName}
      </div>
    );
    return (
      <div className="glance-overlay-map" data-testid="glance-overlay-map" data-map-id={target.mapId} data-place={target.placeName} data-places={focusNames.join("|")}>
        {/* The sheet heading already names the place; this line names only the map (no repeated title). */}
        <p className="glance-overlay-map-label">{target.mapTitle}</p>
        {map ? (
          <MapCanvas
            key={`${target.mapId}-${focusNames.join("|")}`}
            markers={markers}
            regions={map.regions}
            center={[target.lng, target.lat]}
            zoom={Math.max(map.zoom ?? 6, 7)}
            fit="tight"
            height={260}
            label={`Map of ${target.placeName}: ${target.mapTitle}`}
            fallback={fallback}
            // Framing only: openPlaces never opens a pin card. The reader taps a pin to see its details.
            openPlaces={focusNames}
            frame={(map.places ?? []).map((p) => [p.lng, p.lat] as [number, number])}
          />
        ) : (
          fallback
        )}
        <MapLegend
          className="glance-overlay-legend"
          speech={{
            title: target.mapTitle,
            context: map?.context,
            keys: (map?.regions ?? [])
              .filter((region) => region.note)
              .map((region) => ({ label: region.name, detail: region.note })),
            places: focusPlaces.length > 0 ? focusPlaces : map?.places ?? [{ name: target.placeName, note: target.note }],
            focusPlace: focusNames[0],
          }}
        >
          {focusPlaces.filter((place) => place.note).length > 0 ? (
            <ul className="glance-overlay-place-notes">
              {focusPlaces
                .filter((place) => place.note)
                .map((place) => (
                  <li key={place.name} className="glance-overlay-place-note">
                    <strong>{place.name}</strong>: {place.note}
                  </li>
                ))}
            </ul>
          ) : target.note ? (
            <p className="glance-overlay-place-note">
              <strong>{target.placeName}</strong>: {target.note}
            </p>
          ) : null}
        </MapLegend>
      </div>
    );
  }

  return (
    <div className="glance-overlay-note" data-testid="glance-overlay-note">
      <p>{target.name}</p>
      <SceneList scenes={target.scenes} empty="No scenes are marked at this place yet." />
    </div>
  );
}

export function GlanceOverlay({
  state,
  completedSceneIds,
  onClose,
  whoReturn,
}: {
  state: GlanceOverlayState;
  completedSceneIds: readonly string[];
  onClose: () => void;
  /** Set on a scene page: the card gets a clear way back to this scene's Who list. */
  whoReturn?: WhoReturnContext;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const title = state.kind === "who" ? state.target.name : state.target.name;

  useEffect(() => {
    previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const root = panelRef.current;
      if (!root) return;
      const list = focusableElements(root);
      if (list.length === 0) {
        event.preventDefault();
        root.focus();
        return;
      }
      const first = list[0];
      const last = list[list.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !root.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !root.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previousFocus.current?.focus?.();
    };
  }, [onClose, state]);

  return (
    <div
      className="glance-overlay"
      data-testid="glance-overlay"
      data-kind={state.kind}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="glance-overlay-panel"
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div className="glance-overlay-header">
          <p className="glance-overlay-kicker" id={titleId}>
            {title}
          </p>
          <button
            type="button"
            className="glance-overlay-close"
            ref={closeRef}
            onClick={onClose}
            aria-label="Close"
            data-testid="glance-overlay-close"
          >
            Close
          </button>
        </div>
        {state.kind === "who" ? (
          <div
            onClickCapture={(event) => {
              if (!whoReturn) return;
              const a = (event.target as HTMLElement).closest?.("a");
              const href = a?.getAttribute("href");
              if (!href || sceneIdOf(href) !== whoReturn.sceneId) return;
              // "Open <this scene>" on the card: stay here and return to the Who list, not the top of the page.
              event.preventDefault();
              event.stopPropagation();
              backToWhoLater(onClose);
            }}
          >
            <WhoBody target={state.target} completedSceneIds={completedSceneIds} />
          </div>
        ) : (
          <WhereBody target={state.target} />
        )}
        {state.kind === "who" && whoReturn ? (
          <WhoReturnBar target={state.target} whoReturn={whoReturn} onClose={onClose} />
        ) : null}
      </div>
    </div>
  );
}

/**
 * Under a character card opened from a scene's Who list: "View full profile" (carrying the return context)
 * and a clear "← Back to Who in this scene" (Barry, Dec 20, 2026).
 */
function WhoReturnBar({
  target,
  whoReturn,
  onClose,
}: {
  target: GlanceWhoTarget;
  whoReturn: WhoReturnContext;
  onClose: () => void;
}) {
  const bookSlug = bookSlugForScene(whoReturn.sceneId);
  const ref = bookSlug ? personForWhoName(bookSlug, whoReturn.sceneId, target.name) : undefined;
  const profileHref = ref
    ? withWhoReturn(personHrefFrom(ref.slug, ref.personId, sceneFromValue(whoReturn.sceneId)), whoReturn.railContext)
    : undefined;
  return (
    <div className="glance-overlay-who-return" data-testid="glance-overlay-who-return">
      <button
        type="button"
        className="glance-overlay-back-who"
        onClick={() => backToWhoLater(onClose)}
        data-testid="glance-overlay-back-who"
      >
        ← Back to Who in this scene
      </button>
      {profileHref ? (
        <Link
          href={profileHref}
          className="glance-overlay-profile-link"
          onClick={() => rememberWhoReturn()}
          data-testid="glance-overlay-profile-link"
        >
          View full profile ›
        </Link>
      ) : null}
    </div>
  );
}
