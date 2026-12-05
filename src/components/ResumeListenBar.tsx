"use client";

/**
 * Inline "Listen from verse N" bar for the chapter reader. It sits in its own reserved row directly
 * above the resume verse (never over text or art) and scrolls with the page. The audio element and
 * the playing state belong to ChapterNarration, so this bar and the top Listen button always agree.
 * The wrapper element stays mounted for the life of the page, so the entrance animation and the
 * single gold pulse play once, on first appearance only.
 */
export function ResumeListenBar({
  verse,
  startLabel,
  playing,
  resumable,
  activeVerse,
  onToggle,
}: {
  verse: number;
  /** m:ss of the verse start (or of the pause point when resumable). */
  startLabel: string;
  playing: boolean;
  /** Paused after starting from this bar: the next tap continues instead of restarting at the verse. */
  resumable: boolean;
  activeVerse: number;
  onToggle: () => void;
}) {
  const label = playing
    ? "Pause"
    : resumable
      ? "Resume"
      : `Listen from verse ${verse}`;
  const aria = playing
    ? "Pause narration"
    : resumable
      ? `Resume narration at ${startLabel}`
      : `Listen from verse ${verse}, starting at ${startLabel}`;
  const right = playing ? (activeVerse > 0 ? `v${activeVerse}` : "") : startLabel;
  return (
    <div className="resume-listen-bar" data-testid="resume-listen-bar" data-resume-verse={verse}>
      <button
        type="button"
        className="resume-listen-btn"
        onClick={onToggle}
        aria-label={aria}
        data-testid="resume-listen-play"
      >
        <span className="resume-listen-icon" aria-hidden="true">
          {playing ? (
            <svg width="20" height="20" viewBox="0 0 24 24" focusable="false">
              <path fill="currentColor" d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z" />
            </svg>
          ) : (
            <svg width="22" height="22" viewBox="0 0 24 24" focusable="false">
              <path fill="currentColor" d="M8.2 5.2v13.6L19.4 12 8.2 5.2z" />
            </svg>
          )}
        </span>
        <span className="resume-listen-label">{label}</span>
        <span className="resume-listen-time" aria-hidden="true">
          {right}
        </span>
      </button>
    </div>
  );
}
