"use client";

import Link from "next/link";
import { COMMANDMENTS, TEN_COMMANDMENTS_PATH, exodusRef } from "@/lib/tenCommandmentsUnlock";
import { LockedPanel } from "./TenCommandmentsSet";

/** Body of the "Ten Commandments" group on the Exodus dashboard. Locked until Sinai; then a short list that opens the set. */
export function CommandmentsGroupBody({ unlocked, ready }: { unlocked: boolean; ready: boolean }) {
  if (!ready) return <p className="muted">Loading…</p>;
  if (!unlocked) return <LockedPanel compact />;
  return (
    <div className="cmd-album-body" data-testid="landing-commandments-open">
      <p className="landing-fine">The ten cards are open. Tap one to read it in the BSB, with its Deuteronomy 5 retelling.</p>
      <ol className="cmd-mini-list">
        {COMMANDMENTS.map((c) => (
          <li key={c.number}>
            <Link href={TEN_COMMANDMENTS_PATH + "#commandment-" + c.number} className="cmd-mini-link" data-testid={"landing-commandment-" + c.number}>
              <span className="cmd-mini-num" aria-hidden="true">{c.roman}</span>
              <span>
                {c.title}
                <span className="sr-only">, {exodusRef(c)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
      <Link href={TEN_COMMANDMENTS_PATH} className="hub-btn primary cmd-btn" data-testid="landing-commandments-open-page">
        Open the Ten Commandments
      </Link>
    </div>
  );
}
