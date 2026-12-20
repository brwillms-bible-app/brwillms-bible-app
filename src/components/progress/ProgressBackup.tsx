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

type SummaryRow = [string, number, number, number];

function summaryRows(backup: BackupSummary, here: BackupSummary, after: BackupSummary): SummaryRow[] {
  const rows: SummaryRow[] = [
    ["Scenes finished", backup.scenesFinished, here.scenesFinished, after.scenesFinished],
    ["Chapters finished", backup.chaptersFinished, here.chaptersFinished, after.chaptersFinished],
    ["Maps opened", backup.mapsOpened, here.mapsOpened, after.mapsOpened],
    ["Favorite verses", backup.favorites, here.favorites, after.favorites],
    ["Reflections & notes", backup.reflections, here.reflections, after.reflections],
    ["Reading-plan parts done", backup.planDaysDone, here.planDaysDone, after.planDaysDone],
    ["Books with quiz results", backup.quizBooks, here.quizBooks, after.quizBooks],
  ];
  // Only rows that hold something, or that change, so the review is not a wall of zeros.
  return rows.filter(([, b, h, a]) => b !== 0 || h !== 0 || a !== 0 || b !== h || h !== a);
}

function isEmptySummary(s: BackupSummary): boolean {
  return (
    s.scenesFinished === 0 &&
    s.chaptersFinished === 0 &&
    s.mapsOpened === 0 &&
    s.favorites === 0 &&
    s.reflections === 0 &&
    s.planDaysDone === 0 &&
    s.quizBooks === 0
  );
}

function sameSummary(a: BackupSummary, b: BackupSummary): boolean {
  return (
    a.scenesFinished === b.scenesFinished &&
    a.chaptersFinished === b.chaptersFinished &&
    a.mapsOpened === b.mapsOpened &&
    a.favorites === b.favorites &&
    a.reflections === b.reflections &&
    a.planDaysDone === b.planDaysDone &&
    a.quizBooks === b.quizBooks
  );
}

/** Plain-English line for a backup that is empty or already matches this device. */
export function restoreReviewNote(backup: BackupSummary, here: BackupSummary, after: BackupSummary): string | null {
  if (isEmptySummary(backup) && isEmptySummary(here)) {
    return "This backup has no saved progress, and nothing is saved on this device yet. There is nothing to restore.";
  }
  if (isEmptySummary(backup)) {
    return "This backup has no saved progress. Merge keeps what is saved on this device; Replace would clear it.";
  }
  if (sameSummary(backup, here) && sameSummary(here, after)) {
    return "This backup matches what is already saved on this device, so restoring it changes nothing.";
  }
  return null;
}

/** True only when the backup and this device are both empty, so restoring cannot change anything. */
export function restoreHasNothingToRestore(backup: BackupSummary, here: BackupSummary): boolean {
  return isEmptySummary(backup) && isEmptySummary(here);
}

function ReviewCompare({ backup, here, after }: { backup: BackupSummary; here: BackupSummary; after: BackupSummary }) {
  const note = restoreReviewNote(backup, here, after);
  const rows = summaryRows(backup, here, after);
  if (note || rows.length === 0) {
    return (
      <p className="pb-review-note" data-testid="backup-review-note">
        {note ?? "There is nothing saved in this backup or on this device yet."}
      </p>
    );
  }
  return (
    <table className="pb-review-table" data-testid="backup-review-table">
      <caption className="pb-fine">Only the items that are saved or would change are listed.</caption>
      <thead>
        <tr>
          <th scope="col">Item</th>
          <th scope="col">In the backup</th>
          <th scope="col">On this device now</th>
          <th scope="col">After restore</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, b, h, a]) => (
          <tr key={name}>
            <th scope="row">{name}</th>
            <td>{b}</td>
            <td>{h}</td>
            <td>{a}</td>
          </tr>
        ))}
      </tbody>
    </table>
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
  const hereSummary = summarizeSnapshot(current);
  const nothingToRestore = Boolean(backupSummary && restoreHasNothingToRestore(backupSummary, hereSummary));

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
            {nothingToRestore ? null : "Nothing changes until you tap Restore."}
          </p>
          <ReviewCompare backup={backupSummary} here={hereSummary} after={after} />
          {nothingToRestore ? null : (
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
          )}
          <div className="pb-actions">
            {nothingToRestore ? null : (
              <button type="button" className="pb-btn is-primary" onClick={onRestore} data-testid="backup-restore-apply">
                Restore
              </button>
            )}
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
