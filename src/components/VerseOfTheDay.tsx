"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAppSettings } from "@/components/useAppSettings";
import { FavoriteCrossIcon } from "@/components/FavoriteCrossIcon";
import { FAVORITES_EVENT, isFavorite, toggleFavorite } from "@/lib/favorites";
import { RESET_DIALOG_EVENT, type ResetDialogKind } from "@/lib/resetProgress";
import {
  chicagoDateString,
  copyTextToClipboard,
  markVotdShown,
  readVotd,
  shouldShowVotd,
  verseForDate,
  votdContextLink,
  votdSharePayload,
  type VotdVerse,
} from "@/lib/verseOfTheDay";
import { hasChosenReadingPath, readReadingPlan, READING_PLAN_EVENT } from "@/lib/readingPlans";

export function VerseOfTheDay() {
  const settings = useAppSettings();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [verse, setVerse] = useState<VotdVerse | null>(null);
  const [saved, setSaved] = useState(false);
  const [hardResetOpen, setHardResetOpen] = useState(false);
  const [shareStatus, setShareStatus] = useState("");
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const onDialog = (event: Event) => {
      const kind = (event as CustomEvent<{ kind?: ResetDialogKind }>).detail?.kind ?? null;
      setHardResetOpen(kind === "hard");
    };
    window.addEventListener(RESET_DIALOG_EVENT, onDialog);
    return () => window.removeEventListener(RESET_DIALOG_EVENT, onDialog);
  }, []);

  useEffect(() => {
    const today = chicagoDateString();
    const allowed = shouldShowVotd({
      enabled: settings.showVerseOfTheDay,
      lastShown: readVotd().lastShown,
      today,
      pathname,
      hardResetOpen,
      hasChosenPath: hasChosenReadingPath(readReadingPlan()),
    });
    if (!allowed) {
      setOpen(false);
      setVerse(null);
      return;
    }
    const next = verseForDate(today);
    setVerse(next);
    setSaved(isFavorite(next.ref));
    setShareStatus("");
    setOpen(true);
    const onPlan = () => {
      const todayStamp = chicagoDateString();
      const still = shouldShowVotd({
        enabled: settings.showVerseOfTheDay,
        lastShown: readVotd().lastShown,
        today: todayStamp,
        pathname,
        hardResetOpen,
        hasChosenPath: hasChosenReadingPath(readReadingPlan()),
      });
      if (!still) {
        setOpen(false);
        setVerse(null);
      }
    };
    window.addEventListener(READING_PLAN_EVENT, onPlan);
    return () => window.removeEventListener(READING_PLAN_EVENT, onPlan);
  }, [settings.showVerseOfTheDay, pathname, hardResetOpen]);

  useEffect(() => {
    const sync = () => {
      if (verse) setSaved(isFavorite(verse.ref));
    };
    window.addEventListener(FAVORITES_EVENT, sync);
    return () => window.removeEventListener(FAVORITES_EVENT, sync);
  }, [verse]);

  useLayoutEffect(() => {
    if (open) closeRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        dismiss();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable || focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, verse]);

  const dismiss = () => {
    markVotdShown(chicagoDateString());
    setOpen(false);
  };

  const onToggleFavorite = () => {
    if (!verse) return;
    const next = toggleFavorite(verse.ref, "bsb");
    setSaved(isFavorite(verse.ref, next));
  };

  const onShare = async () => {
    if (!verse) return;
    const payload = votdSharePayload(verse, window.location.origin);
    try {
      if (typeof navigator.share === "function") {
        await navigator.share(payload);
        setShareStatus("Shared.");
        return;
      }
    } catch (error) {
      const name = error instanceof Error ? error.name : "";
      if (name === "AbortError") {
        setShareStatus("");
        return;
      }
    }
    const ok = await copyTextToClipboard(`${payload.text}\n${payload.url}`);
    setShareStatus(ok ? "Copied the verse and link." : "Could not copy the verse.");
  };

  if (!open || !verse || hardResetOpen) return null;
  const context = votdContextLink(verse.ref);

  return (
    <div
      className="votd-backdrop"
      data-testid="votd-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) dismiss();
      }}
    >
      <div
        className="votd-dialog"
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        data-testid="verse-of-the-day"
      >
        <button
          type="button"
          className="votd-x"
          onClick={dismiss}
          aria-label="Close"
          data-testid="votd-close-x"
        >
          ×
        </button>
        <p className="votd-kicker" id={titleId}>
          Verse of the day
        </p>
        <p className="votd-ref">
          {verse.ref} · BSB
        </p>
        <blockquote className="votd-text" id={descId}>
          {verse.text}
        </blockquote>
        {context ? (
          context.inApp ? (
            <Link
              href={context.href}
              className="votd-context"
              data-testid="votd-context"
              onClick={dismiss}
            >
              Read in context
            </Link>
          ) : (
            <a
              href={context.href}
              className="votd-context"
              data-testid="votd-context"
              target="_blank"
              rel="noopener noreferrer"
            >
              Read in context
            </a>
          )
        ) : null}
        <div className="votd-actions">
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
          <button
            type="button"
            className="hub-btn secondary votd-share"
            data-testid="votd-share"
            onClick={() => void onShare()}
          >
            Share
          </button>
          <button
            type="button"
            className="hub-btn votd-amen"
            ref={closeRef}
            data-testid="votd-close"
            onClick={dismiss}
          >
            Amen
          </button>
        </div>
        <p className="votd-share-status" role="status" data-testid="votd-share-status">
          {shareStatus}
        </p>
      </div>
    </div>
  );
}
