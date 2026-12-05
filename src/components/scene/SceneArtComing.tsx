/**
 * Placeholder for a scene that has no painting yet (text-only books).
 * Fills the same 16:9 slot as the final 1280x720 art so nothing shifts when art arrives;
 * reuses the "Art coming" pattern from CardFrontArt (.card-art-coming). Decorative only:
 * no figures, not tappable, hidden from assistive tech (the scene title is in the page heading).
 * A later art pass adds /art/<book>/<scene-id>.jpg and sets `image` on the scene row.
 */
export function SceneArtComing({ className = "" }: { className?: string }) {
  return (
    <div className={`card-art-coming scene-art-coming ${className}`.trim()} aria-hidden="true" data-testid="scene-art-coming">
      <span className="card-art-coming-frame">
        <span className="card-art-coming-label">Art coming</span>
      </span>
    </div>
  );
}
