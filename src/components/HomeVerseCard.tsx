"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAppSettings } from "@/components/useAppSettings";
import { FavoriteCrossIcon } from "@/components/FavoriteCrossIcon";
import { FAVORITES_EVENT, isFavorite, toggleFavorite } from "@/lib/favorites";
import {
  chicagoDateString,
  copyTextToClipboard,
  verseForDate,
  votdContextLink,
  votdSharePayload,
  type VotdVerse,
} from "@/lib/verseOfTheDay";

/**
 * Verse of the day as a small card in the Home page flow. It is never a pop-up: nothing opens over
 * the page, nothing traps focus, and it does not ask to be dismissed. The "Show verse of the day"
 * switch in Settings hides it. The BSB text comes from the bundled pool, unaltered.
 */
export function HomeVerseCard() {
  const settings = useAppSettings();
  const [verse, setVerse] = useState<VotdVerse>(() => verseForDate(chicagoDateString()));
  const [saved, setSaved] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    const today = verseForDate(chicagoDateString());
    setVerse(today);
    setSaved(isFavorite(today.ref));
  }, []);

  useEffect(() => {
    const sync = () => setSaved(isFavorite(verse.ref));
    window.addEventListener(FAVORITES_EVENT, sync);
    return () => window.removeEventListener(FAVORITES_EVENT, sync);
  }, [verse.ref]);

  if (!settings.showVerseOfTheDay) return null;

  const context = votdContextLink(verse.ref);

  const onToggleFavorite = () => {
    const next = toggleFavorite(verse.ref, "bsb");
    setSaved(isFavorite(verse.ref, next));
  };

  const onShare = async () => {
    const payload = votdSharePayload(verse, window.location.origin);
    try {
      if (typeof navigator.share === "function") {
        await navigator.share(payload);
        setStatus("Shared.");
        return;
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        setStatus("");
        return;
      }
    }
    const ok = await copyTextToClipboard(`${payload.text}\n${payload.url}`);
    setStatus(ok ? "Copied the verse and link." : "Could not copy the verse.");
  };

  return (
    <section className="home-votd" aria-labelledby="home-votd-kicker" data-testid="home-votd">
      <p className="home-votd-kicker" id="home-votd-kicker">
        Verse of the day
      </p>
      <p className="home-votd-ref">{verse.ref} · BSB</p>
      <blockquote className="home-votd-text">{verse.text}</blockquote>
      <div className="home-votd-actions">
        {context ? (
          context.inApp ? (
            <Link href={context.href} className="home-votd-link" data-testid="votd-context">
              Read in context
            </Link>
          ) : (
            <a href={context.href} className="home-votd-link" data-testid="votd-context" target="_blank" rel="noopener noreferrer">
              Read in context
            </a>
          )
        ) : null}
        <button
          type="button"
          className={saved ? "favorite-btn is-saved" : "favorite-btn"}
          aria-pressed={saved}
          aria-label={saved ? "Saved" : "Save to favorites"}
          data-testid="votd-favorite"
          onClick={onToggleFavorite}
        >
          <FavoriteCrossIcon saved={saved} />
          <span className="favorite-btn-label">{saved ? "Saved" : "Save to favorites"}</span>
        </button>
        <button type="button" className="home-votd-link home-votd-share" data-testid="votd-share" onClick={() => void onShare()}>
          Share
        </button>
      </div>
      <p className="home-votd-status" role="status" data-testid="votd-share-status">
        {status}
      </p>
    </section>
  );
}
