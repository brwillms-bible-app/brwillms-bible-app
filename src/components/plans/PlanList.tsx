"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { READING_PLANS, chooseExplore, choosePlan, clearPathChoice, completedDayNumbers, resolveDayHref } from "@/lib/readingPlans";
import { useReadingPlan } from "./useReadingPlan";
import { SectionHeader } from "@/components/SectionHeader";
import { planFromValue, withReadFrom } from "@/lib/readBack";

export function PlanList() {
  const router = useRouter();
  const { ready, state } = useReadingPlan();

  const startPlan = (planId: string) => {
    const plan = READING_PLANS.find((entry) => entry.id === planId);
    const done = plan ? completedDayNumbers(state, plan).length : 0;
    choosePlan(planId);
    if (plan && done === 0 && plan.days[0]) {
      // Starting a plan opens its first day from the plan, so /read goes back to that plan.
      router.push(withReadFrom(resolveDayHref(plan.days[0].passages).href, planFromValue(plan.id)));
      return;
    }
    router.push("/");
  };

  return (
    <div className="plan-page" data-testid="plan-list">
      <SectionHeader
        className="plan-page-head"
        eyebrow="Reading plans"
        title="Choose a plan, or go on your own"
        lede="Every plan can be left or changed at any time. There are no streaks and no catch-up guilt — if you miss a day, we simply keep your place."
        ledeClassName="plan-page-lead"
      />

      <ul className="plan-card-list">
        {READING_PLANS.map((plan) => {
          const active = ready && state.path === "plan" && state.planId === plan.id;
          const done = completedDayNumbers(state, plan).length;
          return (
            <li key={plan.id} className={active ? "plan-card is-active" : "plan-card"} data-testid={`plan-card-${plan.id}`}>
              <h2>{plan.title}</h2>
              <p className="plan-card-desc">{plan.description}</p>
              <p className="plan-card-length">{plan.lengthLabel}</p>
              {done > 0 ? (
                <p className="plan-card-progress">
                  {done} of {plan.days.length} days marked done
                </p>
              ) : null}
              <div className="plan-card-actions">
                <button
                  type="button"
                  className="hub-btn primary"
                  data-testid={`plan-start-${plan.id}`}
                  onClick={() => startPlan(plan.id)}
                >
                  {active ? "Continue this plan" : done > 0 ? "Resume this plan" : "Start this plan"}
                </button>
                <Link href={`/plans/${plan.id}`} className="hub-btn secondary" data-testid={`plan-details-${plan.id}`}>
                  See the path
                </Link>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="plan-explore-block">
        <h2>Explore on my own</h2>
        <p>No plan, no schedule. The pictures and books are yours to wander.</p>
        <button
          type="button"
          className="hub-btn secondary"
          data-testid="plans-explore"
          onClick={() => {
            chooseExplore();
            router.push("/");
          }}
        >
          Explore on my own
        </button>
      </div>

      {ready && state.path != null ? (
        <p className="plan-choice-skip">
          <button
            type="button"
            className="plan-choice-skip-btn"
            data-testid="plans-show-first-visit"
            onClick={() => clearPathChoice()}
          >
            Choose how to read
          </button>
        </p>
      ) : null}
    </div>
  );
}
