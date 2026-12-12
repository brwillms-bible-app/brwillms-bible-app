import { HEAVEN_VOICE_SPEAKER, JESUS_AVATAR, LORD_LIGHT } from "@/lib/speech/jesusMark";

const CROSS_PATH = "M4 0h2v4h4v2H6v8H4V6H0V4h4z";

function GoldCross({ testId }: { testId?: string }) {
  return (
    <svg
      className="jesus-cross"
      data-testid={testId}
      viewBox="0 0 10 14"
      width="9"
      height="13"
      aria-hidden="true"
      focusable="false"
    >
      <path d={CROSS_PATH} fill="currentColor" />
    </svg>
  );
}

/**
 * Inline mark at the start of each run of the Father's words: a small round picture of light (cropped
 * from the LORD card art) in a gold ring. Never a figure. The first run is announced as an image;
 * later runs are decorative with screen-reader-only text.
 */
export function LordLightMark({ first, speaker }: { first: boolean; speaker: string }) {
  const who = speaker === HEAVEN_VOICE_SPEAKER ? "A voice from heaven" : "The LORD";
  return (
    <span className="god-mark" data-testid="god-mark" data-speaker-mark={speaker}>
      {first ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="god-light" data-testid="god-light" src={LORD_LIGHT} alt={`${who} speaking, shown as light`} width={22} height={22} />
      ) : (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="god-light" data-testid="god-light" src={LORD_LIGHT} alt="" aria-hidden="true" width={22} height={22} />
          <span className="sr-only">{who}:</span>
        </>
      )}
    </span>
  );
}

/** The boy Jesus (Luke 2:49): the gold cross only, since the portrait shows the grown Jesus. */
export function ChildJesusMark() {
  return (
    <span className="jesus-mark" data-testid="child-jesus-mark">
      <GoldCross testId="jesus-cross" />
      <span className="sr-only">Jesus as a boy:</span>
    </span>
  );
}

/** John 1:14 only: the gold cross and the light together mark the Word becoming flesh (Christ). */
export function WordBecameFleshMark() {
  return (
    <span
      className="word-mark"
      data-testid="word-mark"
      role="img"
      aria-label="Light and cross: the Word, Christ, became flesh"
    >
      <svg className="jesus-cross" viewBox="0 0 10 14" width="9" height="13" aria-hidden="true" focusable="false">
        <path d={CROSS_PATH} fill="currentColor" />
      </svg>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="god-light" src={LORD_LIGHT} alt="" aria-hidden="true" width={22} height={22} />
    </span>
  );
}

/**
 * Inline mark at the start of each run of Jesus' words: a small gold cross and a small round
 * portrait. The cross is decorative (aria-hidden). The first portrait has alt="Jesus"; later
 * runs hide the portrait and announce "Jesus:" with screen-reader-only text instead.
 */
export function JesusMark({ first }: { first: boolean }) {
  return (
    <span className="jesus-mark" data-testid="jesus-mark">
      <GoldCross testId="jesus-cross" />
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
export function DivineSpeechLegend({
  hasLord,
  hasJesus,
  hasWord = false,
}: {
  hasLord: boolean;
  hasJesus: boolean;
  hasWord?: boolean;
}) {
  if (!hasLord && !hasJesus && !hasWord) return null;
  return (
    <p className="speech-red-letter-note" data-testid="red-letter-legend">
      {hasLord ? (
        <>
          * The LORD&apos;s words appear in <span className="speech-red-letter">bold blue</span>, marked with a small ring
          of light.
        </>
      ) : null}
      {hasLord && hasJesus ? " " : null}
      {hasJesus ? (
        <span data-testid="jesus-legend">
          * Jesus&apos; words appear in <span className="speech-red-letter">bold blue</span>, marked with a small gold
          cross and His picture.
        </span>
      ) : null}
      {(hasLord || hasJesus) && hasWord ? " " : null}
      {hasWord ? (
        <span data-testid="word-legend">* The cross and the light together mark where the Word became flesh.</span>
      ) : null}
    </p>
  );
}
