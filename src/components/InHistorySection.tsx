import type { InHistoryEntry } from "@/lib/inHistory";
import "@/app/in-history.css";

interface Props {
  entries: readonly InHistoryEntry[];
  /** Rendering surface: inside "Explore this scene", on a Person profile, or inside a Map card. */
  variant?: "scene" | "person" | "map";
  /** Optional heading id for aria-labelledby. */
  headingId?: string;
}

/**
 * Quiet, honest "In History" block citing verified outside historical witnesses and archaeology
 * with explicit source, date, summary, and limits. Renders nothing when entries is empty.
 */
export function InHistorySection({ entries, variant = "scene", headingId }: Props) {
  if (!entries || entries.length === 0) return null;

  const id = headingId ?? `in-history-${variant}`;
  const headingText = entries.length === 1 ? "In History" : "In History";

  if (variant === "person") {
    return (
      <section
        className="person-section in-history-section in-history-person"
        aria-labelledby={id}
        data-testid="in-history-section"
        data-variant="person"
      >
        <div className="in-history-header">
          <span className="in-history-badge" aria-hidden="true">In History</span>
          <h2 id={id} className="in-history-sr-heading">{headingText}</h2>
          <span className="in-history-subtitle">Outside historical witnesses &amp; archaeology</span>
        </div>
        <ul className="in-history-list">
          {entries.map((entry) => (
            <li key={entry.id} className="in-history-item" data-testid={`in-history-item-${entry.id}`}>
              <h3 className="in-history-title">{entry.title}</h3>
              <p className="in-history-meta">
                <span>{entry.source}</span>
                <span className="in-history-dot" aria-hidden="true">·</span>
                <span>{entry.date}</span>
              </p>
              <p className="in-history-summary">{entry.summary}</p>
              <p className="in-history-limits">
                <strong>Limits:</strong> {entry.limits}
              </p>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  return (
    <aside
      className={`in-history-box in-history-${variant}`}
      aria-labelledby={id}
      data-testid="in-history-section"
      data-variant={variant}
    >
      <div className="in-history-header">
        <span className="in-history-badge" id={id}>{headingText}</span>
        <span className="in-history-subtitle">Outside historical witnesses &amp; archaeology</span>
      </div>
      <ul className="in-history-list">
        {entries.map((entry) => (
          <li key={entry.id} className="in-history-item" data-testid={`in-history-item-${entry.id}`}>
            <h3 className="in-history-title">{entry.title}</h3>
            <p className="in-history-meta">
              <span>{entry.source}</span>
              <span className="in-history-dot" aria-hidden="true">·</span>
              <span>{entry.date}</span>
            </p>
            <p className="in-history-summary">{entry.summary}</p>
            <p className="in-history-limits">
              <strong>Limits:</strong> {entry.limits}
            </p>
          </li>
        ))}
      </ul>
    </aside>
  );
}
