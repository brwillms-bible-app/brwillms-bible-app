"use client";

import { ExpandMark } from "@/components/ExpandMark";

import Link from "next/link";
import { COMMANDMENTS, TEN_COMMANDMENTS_PATH } from "@/lib/tenCommandmentsUnlock";
import { TenCommandmentsSet } from "./TenCommandmentsSet";
import { useCommandmentsUnlock } from "./useCommandmentsUnlock";

export const COMMANDMENTS_SHELF_SLUG = "ten-commandments";

/** My Album shelf for the Ten Commandments set. Same shelf look as the book shelves; counts 0 or 10, since the set opens together. */
export function CommandmentsShelf({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  const { ready, unlocked } = useCommandmentsUnlock();
  const headingId = "collection-ten-commandments";
  const panelId = headingId + "-panel";
  const total = COMMANDMENTS.length;
  const countText = !ready ? "" : unlocked ? total + " of " + total : "Unlocks at Mount Sinai (Exodus 19)";
  return (
    <section
      className={"collection-shelf" + (open ? " is-open" : " is-collapsed")}
      aria-labelledby={headingId}
      data-testid={headingId}
      data-open={open ? "true" : "false"}
      data-state={unlocked ? "unlocked" : "locked"}
    >
      <h2 id={headingId}>
        <button
          type="button"
          className="collection-shelf-toggle"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          data-testid={headingId + "-toggle"}
        >
          <span className="collection-shelf-label">
            <span className="collection-shelf-name">The Ten Commandments</span>
            <span className="collection-shelf-count" data-testid={headingId + "-count"}>
              {countText ? " · " + countText : ""}
            </span>
          </span>
          <ExpandMark expanded={open} />
        </button>
      </h2>
      <div id={panelId} className="collection-shelf-panel" role="region" aria-labelledby={headingId} hidden={!open}>
        {open ? (
          <div className="cmd-album-body">
            {unlocked ? (
              <Link href={TEN_COMMANDMENTS_PATH} className="cmd-open-link hub-link" data-testid="commandments-open-page">
                Open the Ten Commandments page
              </Link>
            ) : null}
            <TenCommandmentsSet showPreface={false} />
          </div>
        ) : null}
      </div>
    </section>
  );
}
