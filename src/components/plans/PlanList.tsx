"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { MEET_JESUS_INTRO_HREF, MEET_JESUS_STEPS } from "@/lib/meetJesusRail";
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
import { LISTENING_EVENT, readListening, type ListeningProgress } from "@/lib/listeningProgress";
import {
  meetJesusListenProgress,
  planListenProgress,
  type PlanListenProgress,
} from "@/lib/planListening";
import { useReadingPlan } from "./useReadingPlan";
import { SectionHeader } from "@/components/SectionHeader";
import { planFromValue, withReadFrom } from "@/lib/readBack";

type FilterValue = "all" | PlanCategory;

const MEET_JESUS_SCENE_IDS = MEET_JESUS_STEPS.map((step) => step.id);

/** null until mounted, so the server HTML and first client render match (default order, no badges). */
function useDeviceListening(): ListeningProgress | null {
  const [progress, setProgress] = useState<ListeningProgress | null>(null);
  const pathname = usePathname();
  useEffect(() => {
    const update = () => setProgress(readListening());
    const onVisible = () => {
      if (document.visibilityState === "visible") update();
    };
    update();
    window.addEventListener(LISTENING_EVENT, update);
    window.addEventListener("storage", update);
    window.addEventListener("pageshow", update);
    window.addEventListener("focus", update);
    window.addEventListener("popstate", update);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener(LISTENING_EVENT, update);
      window.removeEventListener("storage", update);
      window.removeEventListener("pageshow", update);
      window.removeEventListener("focus", update);
      window.removeEventListener("popstate", update);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [pathname]);
  return progress;
}

function PlanStatusBadge({ status, unit, id }: { status: PlanListenProgress; unit: string; id: string }) {
  if (status.completed) {
    return (
      <p className="plan-status is-completed" data-testid={`plan-status-${id}`}>
        <span className="plan-status-pill">
          <span aria-hidden="true">✓</span> Completed
        </span>
        <span className="plan-status-detail">
          · {status.listened} of {status.total} {unit}
        </span>
      </p>
    );
  }
  if (status.listened > 0) {
    return (
      <p className="plan-status is-partial" data-testid={`plan-status-${id}`}>
        <span className="plan-status-pill is-partial">In progress</span>
        <span className="plan-status-detail">
          · {status.listened} of {status.total} {unit}
        </span>
      </p>
    );
  }
  return null;
}

export function PlanList() {
  const router = useRouter();
  const { ready, state } = useReadingPlan();
  const listening = useDeviceListening();
  const [selectedCategory, setSelectedCategory] = useState<FilterValue>("all");
  const [previewPlanId, setPreviewPlanId] = useState<string | null>(null);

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

  const meetJesus = meetJesusListenProgress(listening, MEET_JESUS_SCENE_IDS);
  const listed = plansForListing();
  const visibleCategories =
    selectedCategory === "all"
      ? PLAN_CATEGORIES
      : PLAN_CATEGORIES.filter((cat) => cat.id === selectedCategory);
  const previewPlan =
    listed.find((p) => p.id === previewPlanId) ??
    (activePlan ? listed.find((p) => p.id === activePlan.id) : undefined) ??
    listed[0];
  const previewDone = previewPlan && ready ? new Set(completedDayNumbers(state, previewPlan)) : new Set<number>();

  const renderPlanCard = (plan: ReadingPlan) => {
    const active = ready && state.path === "plan" && state.planId === plan.id;
    const marked = ready ? completedDayNumbers(state, plan) : [];
    const done = marked.length;
    const status = planListenProgress(listening, plan.days, marked);
    const pct = plan.days.length > 0 ? Math.round((done / plan.days.length) * 100) : 0;
    return (
      <li
        key={plan.id}
        className={
          "plan-card plan-card-compact" +
          (active ? " is-active" : "") +
          (status.completed ? " is-completed" : "") +
          (previewPlan?.id === plan.id ? " is-b2-selected" : "")
        }
        data-testid={`plan-card-${plan.id}`}
      >
        <div className="plan-card-top">
          <h3>{plan.title}</h3>
          {active ? (
            <div className="plan-card-badges">
              <span className="plan-pill is-active">Active</span>
            </div>
          ) : null}
        </div>
        <PlanStatusBadge status={status} unit={plan.days.length === 1 ? "day" : "days"} id={plan.id} />
        <p className="plan-card-desc">{plan.description}</p>
        <p className="plan-card-length">{plan.lengthLabel}</p>
        {done > 0 && !status.completed ? (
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
            className={status.completed ? "hub-btn secondary" : "hub-btn primary"}
            data-testid={`plan-start-${plan.id}`}
            onClick={() => startPlan(plan.id)}
          >
            {status.completed
              ? "Open again"
              : active
                ? "Continue"
                : done > 0 || status.listened > 0
                  ? "Resume"
                  : "Start this plan"}
          </button>
          <Link href={`/plans/${plan.id}`} className="hub-btn secondary" data-testid={`plan-details-${plan.id}`}>
            See the path
          </Link>
          <button
            type="button"
            className="hub-link plan-b2-preview-btn"
            onClick={() => setPreviewPlanId(plan.id)}
            aria-pressed={previewPlan?.id === plan.id}
          >
            {previewPlan?.id === plan.id ? "Showing schedule" : "Preview days"}
          </button>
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
        className={
          "plan-card plan-card-compact plan-card-meet-jesus" +
          (meetJesus.completed ? " is-completed" : "")
        }
        data-testid="plans-meet-jesus"
        aria-labelledby="plans-meet-jesus-title"
      >
        <div className="plan-card-top">
          <h2 id="plans-meet-jesus-title">Meet Jesus</h2>
          <span className="plan-pill">15 min</span>
        </div>
        <PlanStatusBadge status={meetJesus} unit="listened" id="meet-jesus" />
        <p className="plan-card-desc">
          A short guided visit: seven painted, narrated scenes from the Gospel of John, from Water into Wine to the Empty Tomb.
        </p>
        <div className="plan-card-actions">
          <Link
            href={MEET_JESUS_INTRO_HREF}
            className={meetJesus.completed ? "hub-btn secondary" : "hub-btn primary"}
            data-testid="plans-meet-jesus-start"
          >
            {meetJesus.completed ? "↻ Listen again" : "▶ Meet Jesus"}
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

      <div className="plans-b2-split" data-testid="plans-b2-split">
        <div className="plans-b2-left">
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

        </div>
        {previewPlan ? (
          <aside className="plans-b2-right" aria-label={`${previewPlan.title} schedule`} data-testid="plans-b2-schedule">
            <div className="plans-b2-schedule-head">
              <div>
                <p className="home-hero-eyebrow">Day-by-day schedule</p>
                <h2 className="plans-b2-schedule-title">{previewPlan.title}</h2>
                <p className="plans-b2-schedule-desc">{previewPlan.description}</p>
                <p className="plans-b2-schedule-meta">
                  {previewPlan.lengthLabel}
                  {previewDone.size > 0 ? ` · ${previewDone.size} of ${previewPlan.days.length} days done` : ""}
                </p>
              </div>
              <div className="plans-b2-schedule-actions">
                <button
                  type="button"
                  className="hub-btn primary"
                  onClick={() => startPlan(previewPlan.id)}
                >
                  {ready && state.path === "plan" && state.planId === previewPlan.id ? "Continue plan" : "Start this plan"}
                </button>
                <Link href={`/plans/${previewPlan.id}`} className="hub-btn secondary">
                  Full plan page →
                </Link>
              </div>
            </div>
            <ol className="plans-b2-day-grid">
              {previewPlan.days.map((day) => {
                const doneDay = previewDone.has(day.day);
                const href = previewPlan.blended
                  ? (day.passages.map((p) => resolveBlendedPassageLink(p)).find((r) => r.live && r.href)?.href ?? `/plans/${previewPlan.id}`)
                  : resolveDayHref(day.passages).href;
                const targetHref = href.startsWith("/plans/") ? href : withReadFrom(href, planFromValue(previewPlan.id));
                return (
                  <li key={day.day} className={"plans-b2-day-card" + (doneDay ? " is-done" : "")}>
                    <Link href={targetHref} className="plans-b2-day-link">
                      <span className="plans-b2-day-num">
                        Day {day.day}{doneDay ? " ✓" : ""}
                      </span>
                      <strong className="plans-b2-day-title">{day.title}</strong>
                      <span className="plans-b2-day-passages">
                        {day.passages.map((p) => p.label).join(" · ")}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </aside>
        ) : null}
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
