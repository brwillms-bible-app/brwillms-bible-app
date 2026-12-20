"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { MEET_JESUS_INTRO_HREF } from "@/lib/meetJesusRail";
import {
  PLAN_CATEGORIES,
  READING_PLANS,
  activePlanFromState,
  chooseExplore,
  choosePlan,
  clearPathChoice,
  completedDayNumbers,
  plansForListing,
  resolveBlendedPassageLink,
  resolveDayHref,
  type PlanCategory,
  type ReadingPlan,
} from "@/lib/readingPlans";
import { useReadingPlan } from "./useReadingPlan";
import { SectionHeader } from "@/components/SectionHeader";
import { planFromValue, withReadFrom } from "@/lib/readBack";

type FilterValue = "all" | PlanCategory;

export function PlanList() {
  const router = useRouter();
  const { ready, state } = useReadingPlan();
  const [selectedCategory, setSelectedCategory] = useState<FilterValue>("all");

  const activePlan = ready ? activePlanFromState(state) : undefined;
  const activeDone = activePlan ? completedDayNumbers(state, activePlan).length : 0;

  const startPlan = (planId: string) => {
    const plan = READING_PLANS.find((entry) => entry.id === planId);
    const done = plan ? completedDayNumbers(state, plan).length : 0;
    choosePlan(planId);
    if (plan && done === 0 && plan.days[0]) {
      if (plan.blended) {
        const firstLive = plan.days[0].passages
          .map((p) => resolveBlendedPassageLink(p))
          .find((res) => res.live && res.href);
        router.push(
          firstLive?.href
            ? withReadFrom(firstLive.href, planFromValue(plan.id))
            : `/plans/${plan.id}`,
        );
        return;
      }
      // Starting a plan opens its first day from the plan, so /read goes back to that plan.
      router.push(withReadFrom(resolveDayHref(plan.days[0].passages).href, planFromValue(plan.id)));
      return;
    }
    router.push("/");
  };

  const listed = plansForListing();
  const visibleCategories =
    selectedCategory === "all"
      ? PLAN_CATEGORIES
      : PLAN_CATEGORIES.filter((cat) => cat.id === selectedCategory);

  const renderPlanCard = (plan: ReadingPlan) => {
    const active = ready && state.path === "plan" && state.planId === plan.id;
    const done = completedDayNumbers(state, plan).length;
    const pct = plan.days.length > 0 ? Math.round((done / plan.days.length) * 100) : 0;
    return (
      <li
        key={plan.id}
        className={active ? "plan-card plan-card-compact is-active" : "plan-card plan-card-compact"}
        data-testid={`plan-card-${plan.id}`}
      >
        <div className="plan-card-top">
          <h3>{plan.title}</h3>
          <div className="plan-card-badges">
            {active ? <span className="plan-pill is-active">Active</span> : null}
            <span className="plan-pill">Free</span>
          </div>
        </div>
        <p className="plan-card-desc">{plan.description}</p>
        <p className="plan-card-length">{plan.lengthLabel}</p>
        {done > 0 ? (
          <div className="plan-card-progress-wrap">
            <p className="plan-card-progress">
              {done} of {plan.days.length} days marked done
            </p>
            <div className="plan-progress-bar" aria-hidden="true">
              <span style={{ width: `${Math.max(4, pct)}%` }} />
            </div>
          </div>
        ) : null}
        <div className="plan-card-actions">
          <button
            type="button"
            className="hub-btn primary"
            data-testid={`plan-start-${plan.id}`}
            onClick={() => startPlan(plan.id)}
          >
            {active ? "Continue" : done > 0 ? "Resume" : "Start this plan"}
          </button>
          <Link href={`/plans/${plan.id}`} className="hub-btn secondary" data-testid={`plan-details-${plan.id}`}>
            See the path
          </Link>
        </div>
      </li>
    );
  };

  return (
    <div className="plan-page" data-testid="plan-list">
      <SectionHeader
        className="plan-page-head"
        eyebrow="Reading plans"
        title="Choose a plan, or go on your own"
        lede="Every plan is free and can be left or changed at any time. There are no streaks and no catch-up guilt — if you miss a day, we simply keep your place."
        ledeClassName="plan-page-lead"
      />

      {activePlan ? (
        <div className="plan-active-banner" data-testid="plans-active-banner">
          <div className="plan-active-banner-copy">
            <span className="plan-active-kicker">Your current plan</span>
            <strong>{activePlan.title}</strong>
            <span className="plan-active-meta">
              {activeDone} of {activePlan.days.length} days done
            </span>
          </div>
          <Link href={`/plans/${activePlan.id}`} className="hub-btn primary">
            Open plan
          </Link>
        </div>
      ) : null}

      <section
        className="plan-card plan-card-compact plan-card-meet-jesus"
        data-testid="plans-meet-jesus"
        aria-labelledby="plans-meet-jesus-title"
      >
        <div className="plan-card-top">
          <h2 id="plans-meet-jesus-title">Meet Jesus</h2>
          <span className="plan-pill">15 min</span>
        </div>
        <p className="plan-card-desc">
          A short guided visit: seven painted, narrated scenes from the Gospel of John, from Water into Wine to the Empty Tomb.
        </p>
        <div className="plan-card-actions">
          <Link href={MEET_JESUS_INTRO_HREF} className="hub-btn primary" data-testid="plans-meet-jesus-start">
            ▶ Meet Jesus
          </Link>
        </div>
      </section>

      <div className="plan-category-bar" role="tablist" aria-label="Filter reading plans" data-testid="plans-category-tabs">
        <button
          type="button"
          role="tab"
          aria-selected={selectedCategory === "all"}
          className={selectedCategory === "all" ? "plan-category-chip is-selected" : "plan-category-chip"}
          data-testid="plans-tab-all"
          onClick={() => setSelectedCategory("all")}
        >
          All ({listed.length})
        </button>
        {PLAN_CATEGORIES.map((category) => {
          const count = listed.filter((plan) => plan.category === category.id).length;
          const isSelected = selectedCategory === category.id;
          return (
            <button
              key={category.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              className={isSelected ? "plan-category-chip is-selected" : "plan-category-chip"}
              data-testid={`plans-tab-${category.id}`}
              onClick={() => setSelectedCategory(category.id)}
            >
              {category.shortLabel} ({count})
            </button>
          );
        })}
      </div>

      <div className="plan-category-groups">
        {visibleCategories.map((category) => {
          const plans = listed.filter((plan) => plan.category === category.id);
          if (plans.length === 0) return null;
          return (
            <section
              key={category.id}
              className="plan-category-section"
              data-testid={`plans-group-${category.id}`}
              aria-labelledby={`plans-group-title-${category.id}`}
            >
              <div className="plan-category-head">
                <h2 id={`plans-group-title-${category.id}`}>{category.label}</h2>
                <p className="plan-category-desc">{category.description}</p>
              </div>
              <ul className="plan-card-list plan-card-list-compact">
                {plans.map((plan) => renderPlanCard(plan))}
              </ul>
            </section>
          );
        })}
      </div>

      <div className="plan-explore-block plan-explore-compact">
        <div>
          <h2>Explore on my own</h2>
          <p>No plan, no schedule. The pictures and books are yours to wander.</p>
        </div>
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
