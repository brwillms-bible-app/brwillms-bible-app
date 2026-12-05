"use client";

import Link from "next/link";
import type { BookSceneEntry, TimelinePeriod } from "@/lib/books";
import { paletteForBookScene } from "@/lib/palette";
import { eraTickRanges, journeyPinKind } from "@/lib/timelineJourney";
import { SCOPE_LABEL } from "@/lib/v1Scope";

function pinLabel(scene: BookSceneEntry): string {
  const soon = scene.status === "coming-soon" ? ", coming soon" : "";
  return `${scene.order}. ${scene.title} (${scene.reference})${soon}`;
}


export function TimelinePeriodRow({
  periods,
  activePeriodId = "",
  onPeriodSelect,
}: {
  periods: TimelinePeriod[];
  activePeriodId?: string;
  onPeriodSelect?: (timelineId: string) => void;
}) {
  if (!periods.length) return null;
  return (
    <div className="timeline-period-row" data-testid="timeline-period-row" role="toolbar" aria-label="Timeline periods">
      {periods.map((period) => {
        const pressed = activePeriodId === period.id;
        return (
          <button
            key={period.id}
            type="button"
            className={`timeline-era-label${pressed ? " is-active" : ""}`}
            aria-pressed={pressed}
            aria-controls="story-grid"
            onClick={() => onPeriodSelect?.(period.id)}
          >
            {period.label}
          </button>
        );
      })}
    </div>
  );
}

export function TimelineStrip({
  periods,
  scenes,
  compact = false,
  bookSlug,
  label = SCOPE_LABEL,
}: {
  bookSlug: string;
  label?: string;
  periods: TimelinePeriod[];
  scenes: BookSceneEntry[];
  activePeriodId?: string;
  onPeriodSelect?: (timelineId: string) => void;
  compact?: boolean;
}) {
  const ticks = eraTickRanges(scenes, periods);
  const firstPathOrder = scenes.find((s) => journeyPinKind(s) === "path")?.order ?? 4;

  return (
    <section
      id="hub-timeline"
      className={`hub-section hub-timeline${compact ? " is-compact" : ""}`}
      aria-labelledby="hub-timeline-heading"
    >
      <div className="discuss-head">
        <h2 id="hub-timeline-heading">The story in order</h2>
        <Link href="/timeline" className="hub-link" data-testid="whole-bible-timeline-link">
          Whole Bible timeline
        </Link>
      </div>
      {!compact && (
        <p className="muted">
          Dates are approximate. This strip shows the sequence of the scenes, not exact years.
        </p>
      )}
      <div
        className="timeline-scroll"
        tabIndex={0}
        aria-label={`${label} timeline, scroll sideways for every scene`}
      >
        <div
            className="timeline-journey"
            data-testid="timeline-journey"
            style={{ ["--timeline-pins" as string]: scenes.length }}
          >
          {bookSlug === "genesis" ? (
          <div
            className="timeline-void"
            data-testid="timeline-void"
            aria-label="Nothing yet, Genesis 1:1–2, the time before the earth exists"
          >
            <p className="timeline-void-kicker">Before the earth</p>
            <p className="timeline-void-title">Nothing yet</p>
            <p className="timeline-void-ref">Genesis 1:1–2</p>
          </div>
          ) : null}

          <div className="timeline-track">
            <div className="timeline-route" aria-hidden="true">
              <span
                className="timeline-route-glow"
                style={{ gridColumn: `1 / ${firstPathOrder}` }}
              />
              <span
                className="timeline-route-rust"
                style={{ gridColumn: `${firstPathOrder} / -1` }}
              />
            </div>

            <ol className="timeline-stops">
              {scenes.map((scene) => {
                const kind = journeyPinKind(scene);
                const palette = paletteForBookScene(scene);
                const soon = scene.status === "coming-soon";
                const className = [
                  "timeline-mark",
                  kind === "day-one" ? "day-one" : kind === "creation-glow" ? "creation-glow" : "path",
                  soon ? "soon" : "built",
                ].join(" ");
                const label = pinLabel(scene);

                return (
                  <li
                    key={scene.id}
                    className="timeline-stop"
                    style={{ gridColumn: scene.order }}
                    data-palette={palette}
                    data-kind={kind}
                    data-testid={`timeline-pin-${scene.id}`}
                  >
                    <Link
                      href={`/scene/${scene.id}`}
                      className={className}
                      title={label}
                      aria-label={label}
                      data-palette={palette}
                    >
                      <span className="timeline-pin" aria-hidden="true">
                        {scene.order}
                      </span>
                      <span className="timeline-mark-name">{scene.title}</span>
                      {soon && <span className="timeline-soon-label">Soon</span>}
                    </Link>
                  </li>
                );
              })}
            </ol>

            <ol className="timeline-era-ticks" aria-hidden="true">
              {ticks.map((tick) => {
                return (
                  <li
                    key={tick.id}
                    className="timeline-tick"
                    style={{ gridColumn: `${tick.start} / ${tick.end + 1}` }}
                    data-testid={`timeline-tick-${tick.id}`}
                  >
                    <span className="timeline-era-mark">{tick.label}</span>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
