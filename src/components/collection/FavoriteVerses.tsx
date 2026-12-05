"use client";

import { useEffect, useState } from "react";
import { FavoriteCrossIcon } from "@/components/FavoriteCrossIcon";
import { useAppSettings } from "@/components/useAppSettings";
import {
  FAVORITES_EVENT,
  readFavorites,
  removeFavorite,
  type FavoriteVerse,
} from "@/lib/favorites";
import { bundledVerseText, translationShort } from "@/lib/verseOfTheDay";
import type { TranslationId } from "@/lib/appSettings";

async function textForFavorite(ref: string, current: TranslationId, signal: AbortSignal): Promise<{ text: string; used: TranslationId; fallback?: boolean }> {
  if (current !== "esv") {
    const bundled = bundledVerseText(ref, current) ?? bundledVerseText(ref, "bsb");
    if (!bundled) return { text: "", used: "bsb" };
    return { text: bundled.text, used: bundled.translationId };
  }
  try {
    const res = await fetch(`/api/passage?ref=${encodeURIComponent(ref)}&translation=esv`, {
      cache: "no-store",
      signal,
    });
    const body = await res.json();
    if (!res.ok) throw new Error("esv failed");
    if (Array.isArray(body.verses) && body.verses.length) {
      return { text: body.verses.map((v: { text?: string }) => v.text ?? "").join(" ").trim(), used: "esv" };
    }
    if (Array.isArray(body.passages) && body.passages.length) {
      const text = String(body.passages[0] ?? "")
        .replace(/^\s*\d+\s*/, "")
        .replace(/\s*\(\s*ESV\s*\)\s*$/i, "")
        .trim();
      if (text) return { text, used: "esv" };
    }
    throw new Error("esv empty");
  } catch (error) {
    if ((error as Error)?.name === "AbortError") throw error;
    const bsb = bundledVerseText(ref, "bsb");
    return { text: bsb?.text ?? "", used: "bsb", fallback: true };
  }
}

function FavoriteRow({ item, current }: { item: FavoriteVerse; current: TranslationId }) {
  const [body, setBody] = useState<{ text: string; used: TranslationId; fallback?: boolean } | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    void textForFavorite(item.ref, current, ctrl.signal)
      .then(setBody)
      .catch((error) => {
        if ((error as Error)?.name !== "AbortError") setBody({ text: "", used: current === "esv" ? "bsb" : current });
      });
    return () => ctrl.abort();
  }, [item.ref, current]);

  const note =
    item.translationId !== current
      ? `Saved in the ${translationShort(item.translationId)}. Shown in the ${translationShort(body?.used ?? current)}.`
      : body?.fallback
        ? "The ESV could not be loaded, so this is shown in the BSB."
        : null;

  return (
    <li className="favorite-verse" data-testid="favorite-verse" data-ref={item.ref}>
      <div className="favorite-verse-head">
        <p className="favorite-verse-ref">
          {item.ref} · {translationShort(body?.used ?? current)}
        </p>
        <button
          type="button"
          className="favorite-btn is-saved"
          onClick={() => removeFavorite(item.ref)}
          data-testid="favorite-unsave"
          aria-pressed="true"
          aria-label="Remove from favorites"
        >
          <FavoriteCrossIcon saved />
          <span className="favorite-btn-label">Saved</span>
        </button>
      </div>
      <p className="favorite-verse-text">{body?.text || "Loading…"}</p>
      {note ? <p className="favorite-verse-note">{note}</p> : null}
    </li>
  );
}

export function FavoriteVerses() {
  const settings = useAppSettings();
  const [items, setItems] = useState<FavoriteVerse[]>([]);

  useEffect(() => {
    const sync = () => setItems(readFavorites());
    sync();
    window.addEventListener(FAVORITES_EVENT, sync);
    return () => window.removeEventListener(FAVORITES_EVENT, sync);
  }, []);

  return (
    <section className="favorite-verses" aria-labelledby="favorite-verses-heading" data-testid="favorite-verses">
      <h2 id="favorite-verses-heading" className="favorite-verses-heading">
        Favorite verses
      </h2>
      {items.length === 0 ? (
        <p className="favorite-verses-empty" data-testid="favorite-verses-empty">
          <FavoriteCrossIcon saved={false} />
          <span>No favorite verses yet. When a verse of the day blesses you, tap the cross to save it here.</span>
        </p>
      ) : (
        <ul className="favorite-verses-list">
          {items.map((item) => (
            <FavoriteRow key={`${item.ref}-${item.savedAt}`} item={item} current={settings.translation} />
          ))}
        </ul>
      )}
    </section>
  );
}
