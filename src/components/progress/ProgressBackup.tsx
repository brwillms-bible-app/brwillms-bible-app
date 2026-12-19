"use client";

/**
 * Backup & move to another device (v1.1, Feature 4), shown at the bottom of /progress.
 * Download or copy a backup on one device, then preview and restore it on another. No account needed.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import {
  applyBrowserRestore,
  backupFileName,
  backupToJson,
  buildBackup,
  codeFromHash,
  decodeBackupText,
  encodeSyncCode,
  previewRestore,
  readBrowserSnapshot,
  summarizeSnapshot,
  transferLink,
  type BackupFile,
  type BackupSummary,
  type RestoreMode,
  type StorageSnapshot,
} from "@/lib/progressBackup";

function currentSnapshot(): StorageSnapshot {
  return readBrowserSnapshot();
}

function plural(n: number, one: string, many: string): string {
  return n + " " + (n === 1 ? one : many);
}

function SummaryList({ s, label }: { s: BackupSummary; label: string }) {
  const rows: [string, number][] = [
    ["Scenes finished", s.scenesFinished],
    ["Chapters finished", s.chaptersFinished],
    ["Maps opened", s.mapsOpened],
    ["Favorite verses", s.favorites],
    ["Reflections & notes", s.reflections],
    ["Reading-plan parts done", s.planDaysDone],
    ["Books with quiz results", s.quizBooks],
  ];
  return (
    <dl className="pb-summary" aria-label={label}>
      {rows.map(([name, n]) => (
        <div key={name} className="pb-summary-row">
          <dt>{name}</dt>
          <dd>{n}</dd>
        </div>
      ))}
    </dl>
  );
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* Fall through to the manual copy. */
  }
  return false;
}

export function ProgressBackup() {
  const [ready, setReady] = useState(false);
  const [here, setHere] = useState<BackupSummary | null>(null);
  const [code, setCode] = useState("");
  const [link, setLink] = useState("");
  const [shareNote, setShareNote] = useState("");
  const [paste, setPaste] = useState("");
  const [error, setError] = useState("");
  const [incoming, setIncoming] = useState<BackupFile | null>(null);
  const [mode, setMode] = useState<RestoreMode>("merge");
  const [done, setDone] = useState("");
  const [showCode, setShowCode] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  const refresh = useCallback(() => setHere(summarizeSnapshot(currentSnapshot())), []);

  useEffect(() => {
    refresh();
    setReady(true);
    const fromHash = codeFromHash(window.location.hash);
    if (fromHash) {
      const result = decodeBackupText(fromHash);
      if (result.ok) setIncoming(result.backup);
      else setError(result.error);
      // Don't leave the backup sitting in the address bar or browser history.
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }, [refresh]);

  useEffect(() => {
    if (incoming) previewRef.current?.focus();
  }, [incoming]);

  const makeBackup = () => buildBackup(currentSnapshot());

  const onDownload = () => {
    const backup = makeBackup();
    const blob = new Blob([backupToJson(backup)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = backupFileName();
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setShareNote("Backup file downloaded.");
  };

  const onMakeCode = async () => {
    const backup = makeBackup();
    const c = encodeSyncCode(backup);
    const l = transferLink(backup, window.location.origin);
    setCode(c);
    setLink(l);
    setShowCode(true);
    setShareNote((await copyText(c)) ? "Sync code copied." : "Your sync code is ready below. Select it and copy.");
  };

  const onCopyLink = async () => {
    setShareNote((await copyText(link)) ? "Transfer link copied." : "Select the transfer link below and copy it.");
  };

  const review = (text: string) => {
    setDone("");
    const result = decodeBackupText(text);
    if (!result.ok) {
      setIncoming(null);
      setError(result.error);
      return;
    }
    setError("");
    setMode("merge");
    setIncoming(result.backup);
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 4_000_000) {
      setError("This file is too large to be an Emmaus backup.");
      return;
    }
    try {
      review(await file.text());
    } catch {
      setError("This file couldn't be opened.");
    }
    if (fileRef.current) fileRef.current.value = "";
  };

  const onRestore = () => {
    if (!incoming) return;
    const result = applyBrowserRestore(incoming, mode);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setIncoming(null);
    setPaste("");
    setDone(
      mode === "merge"
        ? "Restored. This device now has what was saved here and in the backup."
        : "Restored. This device now matches the backup.",
    );
    refresh();
    // Let every part of the app re-read its saved data.
    window.setTimeout(() => window.location.reload(), 1200);
  };

  const current = ready ? currentSnapshotSafe() : {};
  const after = incoming ? summarizeSnapshot(previewRestore(current, incoming, mode)) : null;
  const backupSummary = incoming ? summarizeSnapshot(incoming.entries, incoming.savedAt || null) : null;

  return (
    <section className="pb-panel" aria-labelledby="pb-title" data-testid="progress-backup" id="backup">
      <h2 id="pb-title" className="pb-title">
        Backup &amp; move to another device
      </h2>
      <p className="pb-lead">
        Your reading progress, reading plans, favorite verses, My Album and reflections are saved on this device only.
        Make a backup here, then open it on another phone, computer or browser. No account needed.
      </p>

      <div className="pb-block" data-testid="backup-make">
        <h3 className="pb-subtitle">1. On this device</h3>
        {here ? (
          <p className="pb-here" data-testid="backup-here">
            Saved here now: {plural(here.scenesFinished, "scene", "scenes")} finished,{" "}
            {plural(here.chaptersFinished, "chapter", "chapters")} finished, {plural(here.favorites, "favorite verse", "favorite verses")}.
          </p>
        ) : null}
        <div className="pb-actions">
          <button type="button" className="pb-btn is-primary" onClick={onDownload} data-testid="backup-download">
            Download backup file
          </button>
          <button type="button" className="pb-btn" onClick={onMakeCode} data-testid="backup-make-code">
            Copy sync code
          </button>
        </div>
        {showCode ? (
          <div className="pb-code-wrap" data-testid="backup-code-wrap">
            <label htmlFor="pb-code" className="pb-label">
              Sync code
            </label>
            <textarea id="pb-code" className="pb-code" readOnly value={code} rows={3} onFocus={(e) => e.currentTarget.select()} data-testid="backup-code" />
            <label htmlFor="pb-link" className="pb-label">
              Transfer link
            </label>
            <div className="pb-link-row">
              <input id="pb-link" className="pb-link" readOnly value={link} onFocus={(e) => e.currentTarget.select()} data-testid="backup-link" />
              <button type="button" className="pb-btn" onClick={onCopyLink} data-testid="backup-copy-link">
                Copy link
              </button>
            </div>
            <p className="pb-fine">Anyone with this code or link can load your saved progress, so keep it to yourself.</p>
          </div>
        ) : null}
        <p className="pb-status" role="status" aria-live="polite" data-testid="backup-share-note">
          {shareNote}
        </p>
      </div>

      <div className="pb-block" data-testid="backup-restore">
        <h3 className="pb-subtitle">2. On the other device</h3>
        <p className="pb-fine">Open this page there, then paste the sync code or transfer link, or choose the backup file.</p>
        <label htmlFor="pb-paste" className="pb-label">
          Sync code or transfer link
        </label>
        <textarea
          id="pb-paste"
          className="pb-code"
          rows={3}
          value={paste}
          onChange={(e) => setPaste(e.target.value)}
          placeholder="EMMAUS1-…"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          data-testid="backup-paste"
        />
        <div className="pb-actions">
          <button type="button" className="pb-btn is-primary" onClick={() => review(paste)} data-testid="backup-review">
            Review backup
          </button>
          <label className="pb-btn pb-file" htmlFor="pb-file">
            Choose backup file
          </label>
          <input
            ref={fileRef}
            id="pb-file"
            type="file"
            accept="application/json,.json,text/plain"
            className="pb-file-input"
            onChange={(e) => void onFile(e.target.files?.[0])}
            data-testid="backup-file"
          />
        </div>
        {error ? (
          <p className="pb-error" role="alert" data-testid="backup-error">
            {error}
          </p>
        ) : null}
        {done ? (
          <p className="pb-done" role="status" data-testid="backup-done">
            {done}
          </p>
        ) : null}
      </div>

      {incoming && backupSummary && after ? (
        <div className="pb-preview" ref={previewRef} tabIndex={-1} data-testid="backup-preview" aria-labelledby="pb-preview-title">
          <h3 id="pb-preview-title" className="pb-subtitle">
            Review before restoring
          </h3>
          <p className="pb-fine">
            {backupSummary.savedAt
              ? "Backup saved " + new Date(backupSummary.savedAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" }) + "."
              : "Backup ready."}{" "}
            Nothing changes until you tap Restore.
          </p>
          <div className="pb-compare">
            <div>
              <h4 className="pb-compare-title">In the backup</h4>
              <SummaryList s={backupSummary} label="In the backup" />
            </div>
            <div>
              <h4 className="pb-compare-title">On this device now</h4>
              <SummaryList s={summarizeSnapshot(current)} label="On this device now" />
            </div>
            <div>
              <h4 className="pb-compare-title">After restore</h4>
              <SummaryList s={after} label="After restore" />
            </div>
          </div>
          <fieldset className="pb-modes">
            <legend className="pb-label">How should it be restored?</legend>
            <label className="pb-mode">
              <input type="radio" name="pb-mode" value="merge" checked={mode === "merge"} onChange={() => setMode("merge")} data-testid="backup-mode-merge" />
              <span>
                <strong>Merge</strong> (recommended): keep what is saved on both devices.
              </span>
            </label>
            <label className="pb-mode">
              <input type="radio" name="pb-mode" value="replace" checked={mode === "replace"} onChange={() => setMode("replace")} data-testid="backup-mode-replace" />
              <span>
                <strong>Replace</strong>: make this device match the backup. Saved progress here that isn&apos;t in the backup is removed.
              </span>
            </label>
          </fieldset>
          <div className="pb-actions">
            <button type="button" className="pb-btn is-primary" onClick={onRestore} data-testid="backup-restore-apply">
              Restore
            </button>
            <button
              type="button"
              className="pb-btn"
              onClick={() => {
                setIncoming(null);
                setError("");
              }}
              data-testid="backup-cancel"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function currentSnapshotSafe(): StorageSnapshot {
  if (typeof window === "undefined") return {};
  return currentSnapshot();
}
