"use client";

import Link from "next/link";
import { chooseExplore } from "@/lib/readingPlans";
import { useReadingPlan } from "./useReadingPlan";

/**
 * First-visit prompt: a short choice on parchment until a path is chosen.
 * Plan options live on the /plans selection screen, not here.
 */
export function FirstVisitChoice() {
  const { ready, state } = useReadingPlan();
  if (!ready || state.path != null) return null;

  return (
    <section className="plan-choice" data-testid="first-visit-choice" aria-labelledby="plan-choice-title">
      <p className="plan-choice-eyebrow">A way to begin</p>
      <h2 id="plan-choice-title" className="plan-choice-title">
        How would you like to read?
      </h2>
      <p className="plan-choice-body">
        Follow a reading plan, or simply explore. You can change this later.
      </p>
      <div className="plan-choice-actions">
        <Link href="/plans" className="hub-btn primary" data-testid="choose-follow-plan">
          Follow a reading plan
        </Link>
        <button
          type="button"
          className="hub-btn secondary"
          data-testid="choose-explore"
          onClick={() => chooseExplore()}
        >
          Explore on my own
        </button>
      </div>
    </section>
  );
}
