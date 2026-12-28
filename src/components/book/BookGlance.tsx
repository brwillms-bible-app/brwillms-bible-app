"use client";

import { isGodOrLordPerson } from "@/lib/divinePeople";

import { useCallback, useEffect, useId, useState } from "react";
import type { BookGlance as BookGlanceData } from "@/lib/books";
import { FavoriteCrossIcon } from "@/components/FavoriteCrossIcon";
import { FAVORITES_EVENT, isFavorite, toggleFavorite } from "@/lib/favorites";
import { readCollectionProgress } from "@/lib/collectionProgressStore";
import { whoTarget, whereTarget } from "@/lib/glanceTargets";
import { authorshipFor } from "@/lib/bookAuthorship";
import type { BookIntro } from "@/lib/content";
import { GlanceOverlay, type GlanceOverlayState } from "./GlanceOverlay";

/**
 * Book at a Glance: the 5 W's intro card at the top of a book page, above the scenes.
 * Written in our own words; only keyVerse.text is Scripture (exact BSB, tested).
 * Who and Where pills open an in-place overlay; the key verse can be saved with the rust cross.
 */
export function BookGlance({
  glance,
  bookSlug,
  intro,
  showAuthor = true,
}: {
  glance?: BookGlanceData;
  bookSlug: string;
  intro?: BookIntro;
  /** The landing page shows the author in its orientation block, so it skips the Background rows here. */
  showAuthor?: boolean;
}) {
  const [overlay, setOverlay] = useState<GlanceOverlayState | null>(null);
  const [completedSceneIds, setCompletedSceneIds] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  const [favoriteStatus, setFavoriteStatus] = useState("");
  const statusId = useId();

  useEffect(() => {
    setCompletedSceneIds(readCollectionProgress().completedSceneIds);
  }, [overlay]);

  useEffect(() => {
    if (!glance) return;
    const sync = () => setSaved(isFavorite(glance.keyVerse.ref));
    sync();
    window.addEventListener(FAVORITES_EVENT, sync);
    return () => window.removeEventListener(FAVORITES_EVENT, sync);
  }, [glance]);

  const closeOverlay = useCallback(() => setOverlay(null), []);

  const authorship = showAuthor ? authorshipFor(bookSlug, intro) : undefined;
  const authorBlock = authorship ? (
    <div className="glance-author" data-testid="glance-author">
      <p className="glance-author-label">Background</p>
      <p data-testid="glance-author-who">{authorship.writtenBy}</p>
      <p data-testid="glance-author-when">{authorship.transmitted}</p>
      <p className="fineprint glance-author-note">Background commentary, not Scripture text.</p>
    </div>
  ) : null;

  if (!glance) {
    return authorBlock ? (
      <section className="card book-glance" data-testid="book-glance" data-book={bookSlug} aria-label="Book background">
        <p className="glance-kicker">Book at a Glance</p>
        {authorBlock}
      </section>
    ) : null;
  }

  const onToggleFavorite = () => {
    const next = toggleFavorite(glance.keyVerse.ref, "bsb");
    const nowSaved = isFavorite(glance.keyVerse.ref, next);
    setSaved(nowSaved);
    setFavoriteStatus(
      nowSaved
        ? `Saved ${glance.keyVerse.ref} to Favorite verses.`
        : `Removed ${glance.keyVerse.ref} from Favorite verses.`,
    );
  };

  const openWho = (name: string) => {
    setOverlay({ kind: "who", target: whoTarget(bookSlug, name) });
  };
  const openWhere = (place: string) => {
    setOverlay({ kind: "where", target: whereTarget(bookSlug, place) });
  };

  return (
    <section className="card book-glance" data-testid="book-glance" data-book={bookSlug} aria-labelledby={`glance-${bookSlug}`}>
      <p className="glance-kicker">Book at a Glance</p>
      <h2 id={`glance-${bookSlug}`} className="glance-title">
        {glance.title}
      </h2>
      <p className="glance-tagline">
        <em>{glance.tagline}</em>
      </p>
      {authorBlock}
      <dl className="glance-grid">
        <div className="glance-row" data-testid="glance-why">
          <dt>Why</dt>
          <dd>{glance.why}</dd>
        </div>
        <div className="glance-row" data-testid="glance-who">
          <dt>Who</dt>
          <dd>
            <ul className="glance-chips">
              {glance.who.filter((name) => !isGodOrLordPerson(undefined, name)).map((name) => (
                <li key={name}>
                  <button
                    type="button"
                    className="glance-chip"
                    aria-haspopup="dialog"
                    aria-expanded={overlay?.kind === "who" && overlay.target.name === name}
                    onClick={() => openWho(name)}
                    data-testid={`glance-who-${name}`}
                  >
                    {name}
                  </button>
                </li>
              ))}
            </ul>
          </dd>
        </div>
        <div className="glance-row" data-testid="glance-what">
          <dt>What</dt>
          <dd>{glance.what}</dd>
        </div>
        <div className="glance-row" data-testid="glance-where">
          <dt>Where</dt>
          <dd>
            <ul className="glance-chips">
              {glance.where.map((place) => (
                <li key={place}>
                  <button
                    type="button"
                    className="glance-chip glance-chip-place"
                    aria-haspopup="dialog"
                    aria-expanded={overlay?.kind === "where" && overlay.target.name === place}
                    onClick={() => openWhere(place)}
                    data-testid={`glance-where-${place}`}
                  >
                    {place}
                  </button>
                </li>
              ))}
            </ul>
          </dd>
        </div>
        <div className="glance-row" data-testid="glance-when">
          <dt>When</dt>
          <dd>{glance.when}</dd>
        </div>
      </dl>
      <blockquote className="glance-verse" data-testid="glance-key-verse">
        <div className="glance-verse-head">
          <cite>{glance.keyVerse.ref} (BSB)</cite>
        </div>
        <p className="glance-verse-text">“{glance.keyVerse.text}”</p>
        <div className="glance-verse-actions">
          <button
            type="button"
            className={saved ? "favorite-btn favorite-btn-compact is-saved" : "favorite-btn favorite-btn-compact"}
            aria-pressed={saved}
            aria-label={saved ? "Saved" : "Save to favorites"}
            aria-describedby={statusId}
            data-testid="glance-favorite"
            onClick={onToggleFavorite}
          >
            <FavoriteCrossIcon saved={saved} />
            <span className="favorite-btn-label" aria-hidden="true">{saved ? "Saved" : "Save"}</span>
          </button>
        </div>
        <p className="sr-only" id={statusId} role="status" aria-live="polite" data-testid="glance-favorite-status">
          {favoriteStatus}
        </p>
      </blockquote>
      <p className="glance-journey" data-testid="glance-journey">
        <strong>On your journey.</strong> {glance.journey}
      </p>
      <p className="fineprint">Intro written by our team. The key verse is Berean Standard Bible text.</p>
      {overlay ? (
        <GlanceOverlay state={overlay} completedSceneIds={completedSceneIds} onClose={closeOverlay} />
      ) : null}
    </section>
  );
}
