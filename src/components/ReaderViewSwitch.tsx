"use client";

/** Two-option segmented switch between Study view and Focus view. */
export function ReaderViewSwitch({ focused, onToggle, className = "" }: { focused: boolean; onToggle: () => void; className?: string }) {
  return (
    <div
      role="group"
      aria-label="Reading view"
      className={"reader-view-switch " + className + (focused ? " is-focused" : "")}
      data-testid="chapter-focus-toggle"
    >
      <span className="reader-view-switch-thumb" aria-hidden="true" />
      <button
        type="button"
        aria-pressed={!focused}
        className={"reader-view-switch-label" + (focused ? "" : " is-current")}
        data-testid="reader-view-study"
        onClick={() => { if (focused) onToggle(); }}
      >
        Study view
      </button>
      <button
        type="button"
        aria-pressed={focused}
        title="Focus view: Hide panels, just the text"
        className={"reader-view-switch-label" + (focused ? " is-current" : "")}
        data-testid="reader-view-focus"
        onClick={() => { if (!focused) onToggle(); }}
      >
        Focus view
      </button>
    </div>
  );
}
