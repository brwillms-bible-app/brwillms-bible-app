"use client";

import { useCallback, useEffect, useState } from "react";

type BookEntry = { name?: string; status?: string; bytes?: number; audio?: number; art?: number; reason?: string; lastUsed?: number };
type Status = {
  books?: Record<string, BookEntry>;
  planBooks?: string[];
  heavy?: boolean;
  meteredOptIn?: boolean;
  estimate?: { usage?: number; quota?: number } | null;
  version?: string;
};

function ask(message: Record<string, unknown>): Promise<Status | null> {
  return new Promise((resolve) => {
    const sw = navigator.serviceWorker?.controller;
    if (!sw) return resolve(null);
    const ch = new MessageChannel();
    const timer = window.setTimeout(() => resolve(null), 4000);
    ch.port1.onmessage = (e) => {
      window.clearTimeout(timer);
      resolve(e.data as Status);
    };
    sw.postMessage(message, [ch.port2]);
  });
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
    const t = window.setInterval(() => void refresh(), 4000);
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
  const planNames = (status?.planBooks ?? []).map((s) => status?.books?.[s]?.name ?? s);

  const remove = async () => {
    await ask({ type: "REMOVE_DOWNLOADS" });
    setConfirming(false);
    setNote("Saved pictures and narration were removed. Your progress, notes and settings are still here.");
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
            <strong>Space used by Emmaus:</strong> {status?.estimate?.usage != null ? mb(status.estimate.usage) : "checking…"}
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
            <p className="offline-note" data-testid="offline-plan-ahead">Your reading plan is also saving the next few days: {planNames.join(", ")}.</p>
          ) : null}
          {status?.heavy ? <p className="offline-note" data-testid="offline-heavy">You read a lot, so Emmaus keeps a little more saved ahead.</p> : null}
          <label className="offline-toggle">
            <input
              type="checkbox"
              checked={!!status?.meteredOptIn}
              onChange={(e) => void toggleMetered(e.currentTarget.checked)}
              data-testid="offline-metered-opt-in"
            />
            <span>Also save pictures and narration when my connection saves data</span>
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
          <p className="offline-note">Removing downloads frees space. Your progress, notes and settings stay.</p>
          <p className="offline-status" role="status" aria-live="polite">{note}</p>
        </>
      )}
    </section>
  );
}
