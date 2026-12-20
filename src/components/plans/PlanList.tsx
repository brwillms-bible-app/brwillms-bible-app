"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { plansForListing } from "@/lib/readingPlans";
import { MEET_JESUS_INTRO_HREF, MEET_JESUS_STEPS } from "@/lib/meetJesusRail";
import { READING_PLANS, chooseExplore, choosePlan, clearPathChoice, completedDayNumbers, resolveDayHref } from "@/lib/readingPlans";
import { LISTENING_EVENT, readListening, type ListeningProgress } from "@/lib/listeningProgress";
import {
  meetJesusListenProgress,
  orderPlansByCompletion,
  planListenProgress,
  type PlanListenProgress,
} from "@/lib/planListening";
import { useReadingPlan } from "./useReadingPlan";
import { SectionHeader } from "@/components/SectionHeader";
import { planFromValue, withReadFrom } from "@/lib/readBack";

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
    // iOS Safari can restore a cached page (bfcache) or resume the app without remounting.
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
    // Re-read after every client-side navigation too.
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

  const meetJesus = meetJesusListenProgress(listening, MEET_JESUS_SCENE_IDS);

  const meetJesusCard = (
    <li
      key="meet-jesus"
      className={"plan-card plan-card-meet-jesus" + (meetJesus.completed ? " is-completed" : "")}
      data-testid="plans-meet-jesus"
      aria-labelledby="plans-meet-jesus-title"
    >
      <h2 id="plans-meet-jesus-title">Meet Jesus</h2>
      <PlanStatusBadge status={meetJesus} unit="listened" id="meet-jesus" />
      <p className="plan-card-desc">
        A short guided visit: seven painted, narrated scenes from the Gospel of John, from Water into Wine to the Empty Tomb.
      </p>
      <p className="plan-card-length">7 scenes · about 15 minutes</p>
      <div className="plan-card-actions">
        <Link
          href={MEET_JESUS_INTRO_HREF}
          className={meetJesus.completed ? "hub-btn secondary" : "hub-btn primary"}
          data-testid="plans-meet-jesus-start"
        >
          {meetJesus.completed ? "↻ Listen again" : "▶ Meet Jesus"}
        </Link>
      </div>
    </li>
  );

  const planCards = plansForListing().map((plan) => {
    const active = ready && state.path === "plan" && state.planId === plan.id;
    const marked = ready ? completedDayNumbers(state, plan) : [];
    const status = planListenProgress(listening, plan.days, marked);
    const card = (
      <li
        key={plan.id}
        className={"plan-card" + (active ? " is-active" : "") + (status.completed ? " is-completed" : "")}
        data-testid={`plan-card-${plan.id}`}
      >
        <h2>{plan.title}</h2>
        <PlanStatusBadge status={status} unit={plan.days.length === 1 ? "day" : "days"} id={plan.id} />
        <p className="plan-card-desc">{plan.description}</p>
        <p className="plan-card-length">{plan.lengthLabel}</p>
        {marked.length > 0 && !status.completed ? (
          <p className="plan-card-progress">
            {marked.length} of {plan.days.length} days marked done
          </p>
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
                ? "Continue this plan"
                : marked.length > 0 || status.listened > 0
                  ? "Resume this plan"
                  : "Start this plan"}
          </button>
          <Link href={`/plans/${plan.id}`} className="hub-btn secondary" data-testid={`plan-details-${plan.id}`}>
            See the path
          </Link>
        </div>
      </li>
    );
    return { id: plan.id, completed: status.completed, card };
  });

  const entries = [{ id: "meet-jesus", completed: meetJesus.completed, card: meetJesusCard }, ...planCards];
  const { open, done } = orderPlansByCompletion(entries);

  const renderCards = (items: { id: string; card: ReactNode }[]) => items.map((item) => item.card);

  return (
    <div className="plan-page" data-testid="plan-list">
      <SectionHeader
        className="plan-page-head"
        eyebrow="Reading plans"
        title="Choose a plan, or go on your own"
        lede="Every plan can be left or changed at any time. There are no streaks and no catch-up guilt — if you miss a day, we simply keep your place."
        ledeClassName="plan-page-lead"
      />

      <ul className="plan-card-list" data-testid="plan-card-list">
        {renderCards(open)}
      </ul>

      {done.length > 0 ? (
        <section className="plan-completed-block" aria-labelledby="plan-completed-title" data-testid="plan-completed-block">
          <h2 id="plan-completed-title" className="plan-completed-heading">
            Completed
          </h2>
          <p className="plan-completed-note">Finished on this device. Open any of these again whenever you like.</p>
          <ul className="plan-card-list">{renderCards(done)}</ul>
        </section>
      ) : null}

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
