import { JESUS_AVATAR } from "@/lib/speech/jesusMark";

/**
 * Inline mark at the start of each run of Jesus' words: a small gold cross and a small round
 * portrait. The cross is decorative (aria-hidden). The first portrait has alt="Jesus"; later
 * runs hide the portrait and announce "Jesus:" with screen-reader-only text instead.
 */
export function JesusMark({ first }: { first: boolean }) {
  return (
    <span className="jesus-mark" data-testid="jesus-mark">
      <svg
        className="jesus-cross"
        data-testid="jesus-cross"
        viewBox="0 0 10 14"
        width="9"
        height="13"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M4 0h2v4h4v2H6v8H4V6H0V4h4z" fill="currentColor" />
      </svg>
      {first ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="jesus-avatar" data-testid="jesus-avatar" src={JESUS_AVATAR} alt="Jesus" width={22} height={22} />
      ) : (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="jesus-avatar"
            data-testid="jesus-avatar"
            src={JESUS_AVATAR}
            alt=""
            aria-hidden="true"
            width={22}
            height={22}
          />
          <span className="sr-only">Jesus:</span>
        </>
      )}
    </span>
  );
}

/** Legend under a passage that has divine speech. Mentions Jesus' mark only when He speaks. */
export function DivineSpeechLegend({ hasLord, hasJesus }: { hasLord: boolean; hasJesus: boolean }) {
  if (!hasLord && !hasJesus) return null;
  return (
    <p className="speech-red-letter-note" data-testid="red-letter-legend">
      {hasLord ? (
        <>
          * The LORD&apos;s words appear in <span className="speech-red-letter">bold blue</span>.
        </>
      ) : null}
      {hasLord && hasJesus ? " " : null}
      {hasJesus ? (
        <span data-testid="jesus-legend">
          * Jesus&apos; words appear in <span className="speech-red-letter">bold blue</span>, marked with a small gold
          cross and His picture.
        </span>
      ) : null}
    </p>
  );
}
