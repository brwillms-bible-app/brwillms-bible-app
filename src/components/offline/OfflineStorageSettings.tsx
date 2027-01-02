"use client";

import { useCallback, useEffect, useState } from "react";
import { askOffline } from "@/components/offline/offlineClient";

type BookEntry = { name?: string; status?: string; bytes?: number; audio?: number; art?: number; reason?: string; lastUsed?: number };
type Status = {
  books?: Record<string, BookEntry>;
  planBooks?: string[];
  heavy?: boolean;
  meteredOptIn?: boolean;
  estimate?: { usage?: number; quota?: number } | null;
  version?: string;
  bookNames?: Record<string, string>;
  budget?: number;
  plan?: { complete?: boolean; days?: number };
  paused?: boolean;
};

function ask(message: Record<string, unknown>): Promise<Status | null> {
  return askOffline<Status>(message, message.type === "REMOVE_DOWNLOADS" ? 120000 : 15000);
}

function mb(bytes: number | undefined) {
  if (!bytes) return "0 MB";
  const v = bytes / (1024 * 1024);
  return v < 0.1 ? "under 0.1 MB" : v < 10 ? v.toFixed(1) + " MB" : Math.round(v) + " MB";
}

function describe(b: BookEntry) {
  if (b.status === "saving") return "Saving…";
  if (b.status === "text") return "Text saved · pictures and narration not saved";
  if (b.status === "partial") return "Partly saved";
  if (b.audio && b.audio > 0) return "Pictures and narration · " + mb(b.bytes);
  return "Pictures · " + mb(b.bytes);
}

export function OfflineStorageSettings() {
  const [status, setStatus] = useState<Status | null>(null);
  const [supported, setSupported] = useState(true);
  const [online, setOnline] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [note, setNote] = useState("");

  const refresh = useCallback(async () => {
    if (!("serviceWorker" in navigator)) {
      setSupported(false);
      return;
    }
    const s = await ask({ type: "STATUS" });
    setStatus(s);
  }, []);

  useEffect(() => {
    setOnline(navigator.onLine);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    void refresh();
    const onMsg = () => void refresh();
    navigator.serviceWorker?.addEventListener("message", onMsg);
    const t = window.setInterval(() => void refresh(), 8000);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
      navigator.serviceWorker?.removeEventListener("message", onMsg);
      window.clearInterval(t);
    };
  }, [refresh]);

  const saved = Object.entries(status?.books ?? {})
    .filter(([, b]) => b.status && b.status !== "removed")
    .sort((a, b) => (b[1].lastUsed ?? 0) - (a[1].lastUsed ?? 0));
  const planNames = (status?.planBooks ?? []).map((slug) => status?.bookNames?.[slug] ?? status?.books?.[slug]?.name ?? slug);

  const remove = async () => {
    const result = await ask({ type: "REMOVE_DOWNLOADS" });
    setConfirming(false);
    setNote(result ? "Downloads were removed. The app, Scripture text, your progress, notes and settings are still here." : "Could not confirm the removal. Please try again.");
    await refresh();
  };

  const toggleMetered = async (value: boolean) => {
    await ask({ type: "SET_METERED_OPT_IN", value });
    await refresh();
  };

  return (
    <section className="offline-card" aria-labelledby="offline-title" data-testid="offline-storage">
      <h2 id="offline-title" className="offline-title">Offline &amp; storage</h2>
      <p className="offline-lead">
        The app and all Scripture text work without internet. When you open a book, its pictures and narration are saved quietly for offline reading.
      </p>
      <p className="offline-pill" data-testid="offline-online-state">{online ? "Online" : "Offline"}</p>
      {!supported ? (
        <p>This browser does not support saving books for offline use.</p>
      ) : (
        <>
          <p className="offline-space" data-testid="offline-space">
            <strong>Space used by Emmaus:</strong> {status?.estimate?.usage != null ? mb(status.estimate.usage) : "checking…"} <span className="offline-detail">(includes the app and all Scripture)</span>
          </p>
          <h3 className="offline-subtitle">Saved books</h3>
          {saved.length === 0 ? (
            <p className="offline-note" data-testid="offline-no-books">No books saved yet. Open a book while online and it will be saved here.</p>
          ) : (
            <ul className="offline-books" data-testid="offline-books">
              {saved.map(([slug, b]) => (
                <li key={slug} data-status={b.status}>
                  <span className="offline-book-name">{b.name ?? slug}</span>
                  <span className="offline-book-detail">{describe(b)}</span>
                </li>
              ))}
            </ul>
          )}
          {planNames.length > 0 ? (
            <p className="offline-note" data-testid="offline-plan-ahead">{status?.plan?.complete ? "Saved for your upcoming reading plan days" : "Upcoming reading plan days"}: {planNames.join(", ")}.</p>
          ) : null}
          {status?.heavy ? <p className="offline-note" data-testid="offline-heavy">Emmaus is saving a few extra readings ahead for you.</p> : null}
          <label className="offline-toggle">
            <input
              type="checkbox"
              checked={!!status?.meteredOptIn}
              onChange={(e) => void toggleMetered(e.currentTarget.checked)}
              data-testid="offline-metered-opt-in"
            />
            <span>Also download pictures and narration on mobile data or when saving data</span>
          </label>
          {!confirming ? (
            <div className="offline-actions">
              <button type="button" className="offline-btn" onClick={() => setConfirming(true)} data-testid="offline-remove">
                Remove downloads
              </button>
            </div>
          ) : (
            <div className="offline-confirm" role="group" aria-label="Remove saved pictures and narration?" data-testid="offline-remove-confirm">
              <p>Remove saved pictures and narration?</p>
              <div className="offline-actions">
                <button type="button" className="offline-btn offline-btn-danger" onClick={() => void remove()} data-testid="offline-remove-yes">Remove</button>
                <button type="button" className="offline-btn offline-btn-keep" onClick={() => setConfirming(false)} data-testid="offline-remove-keep">Keep</button>
              </div>
            </div>
          )}
          <p className="offline-note">Removing downloads frees space. Scripture text, your progress, notes and settings stay.{status?.paused ? " Automatic downloads resume when you open a book." : ""}</p>
          <p className="offline-status" role="status" aria-live="polite">{note}</p>
        </>
      )}
    </section>
  );
}
