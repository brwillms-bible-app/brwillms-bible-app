import Link from "next/link";
import type { BookTimeline, TimelineEvent } from "@/lib/bookTimeline";

function eventPeek(e: TimelineEvent): string {
  return e.reference ? `${e.title} \u00b7 ${e.reference}` : e.title;
}

/**
 * Era-grouped book timeline (only for a book whose data says timelineGrouping "eras"):
 * one section per era, a heading row ("Creation \u00b7 5") and then every scene as a chip.
 * Each chip opens its scene, like the dots on the compact card. Chips are 44px or taller and long titles wrap.
 */
export function BookTimelineEras({ timeline }: { timeline: BookTimeline }) {
  const sections = timeline.sections ?? [];
  let n = 0;
  return (
    <div className="bte" data-testid="book-timeline-eras" data-mode={timeline.mode} data-grouping="eras">
      {sections.map((s) => {
        const headId = `bte-h-${s.id}`;
        return (
          <section
            key={s.id}
            className="bte-era"
            data-era={s.id}
            data-size={s.events.length > 8 ? "large" : "small"}
            aria-labelledby={headId}
            data-testid={`book-timeline-era-${s.id}`}
          >
            <h2 className="bte-head" id={headId} data-testid={`book-timeline-era-heading-${s.id}`}>
              <span className="bte-name">{s.label}</span>
              <span className="bte-count" aria-label={`${s.events.length} scenes`}>
                <span aria-hidden="true">{"\u00b7 "}</span>
                {s.events.length}
              </span>
              {s.reference ? <span className="bte-ref">{s.reference}</span> : null}
            </h2>
            <ol className="bte-chips">
              {s.events.map((e) => {
                n += 1;
                const body = (
                  <>
                    <span className="bte-num" aria-hidden="true">{n}</span>
                    <span className="bte-txt">{e.label}</span>
                  </>
                );
                return (
                  <li key={e.id} className="bte-li">
                    {e.sceneId ? (
                      <Link href={`/scene/${e.sceneId}`} className="bte-chip" aria-label={eventPeek(e)} title={eventPeek(e)} data-testid={`book-timeline-dot-${e.id}`}>
                        {body}
                      </Link>
                    ) : (
                      <span className="bte-chip is-static" title={eventPeek(e)} data-testid={`book-timeline-dot-${e.id}`}>
                        {body}
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
