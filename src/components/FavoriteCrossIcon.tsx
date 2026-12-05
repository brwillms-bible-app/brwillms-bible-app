/**
 * Latin cross used as the save/favorite mark. Outline when unsaved, filled when
 * saved. Drawn in rust so it stays distinct from the small gold cross that marks
 * Jesus' words in scripture.
 */
export function FavoriteCrossIcon({ saved }: { saved: boolean }) {
  const path = "M7 1.5h2v4.5h5.5v2H9v12.5H7V8H1.5V6H7z";
  return (
    <svg
      className={saved ? "favorite-cross is-filled" : "favorite-cross"}
      viewBox="0 0 16 22"
      width="20"
      height="28"
      aria-hidden="true"
      focusable="false"
      data-testid="favorite-cross"
    >
      <path
        className="favorite-cross-outline"
        d={path}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path className="favorite-cross-fill" d={path} fill="currentColor" />
    </svg>
  );
}
