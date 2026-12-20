"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CHRONICLES_PATH_NOTE,
  PLAN_DAY_MONTH,
  PLAN_DAY_PAGE_SIZE,
  bookProgressLabel,
  choosePlan,
  completedDayNumbers,
  firstChroniclesDay,
  getReadingPlan,
  isDayComplete,
  markPlanDay,
  planMonthRanges,
  planMonthStart,
  projectionForPlan,
  resolveDayHref,
  slicePlanDays,
} from "@/lib/readingPlans";
import { useReadingPlan } from "./useReadingPlan";
import { SectionHeader } from "@/components/SectionHeader";
import { PlanDayListened, chapterListeningKey } from "@/components/PlaylistListened";
import { planFromValue, withReadFrom } from "@/lib/readBack";

export function PlanDetail({ planId }: { planId: string }) {
  const router = useRouter();
  const plan = getReadingPlan(planId);
  const { ready, state } = useReadingPlan();
  const doneDays = plan && ready ? completedDayNumbers(state, plan) : [];
  const nextDay = plan ? (plan.days.find((day) => !doneDays.includes(day.day))?.day ?? plan.days[0]?.day ?? 1) : 1;
  const [pickedStart, setPickedStart] = useState<number | null>(null);
  const [limit, setLimit] = useState(PLAN_DAY_PAGE_SIZE);
  const currentStart = pickedStart ?? planMonthStart(nextDay);

  if (!plan) return null;

  const active = ready && state.path === "plan" && state.planId === plan.id;
  const done = doneDays.length;
  // ?from=plan:<id> lets the /read reader send the reader back to this plan.
  const fromPlan = planFromValue(plan.id);
  const firstHref = withReadFrom(resolveDayHref(plan.days[0]?.passages ?? []).href, fromPlan);
  const projection = ready ? projectionForPlan(plan, state) : null;
  const months = planMonthRanges(plan.days.length);
  const visible = slicePlanDays(plan.days, currentStart, limit);
  const remaining = plan.days.filter((day) => day.day >= currentStart).length - visible.length;
  const chronicles = firstChroniclesDay(plan.days);
  const needsWindow = plan.days.length > PLAN_DAY_PAGE_SIZE;

  return (
    <div className="plan-page plan-detail" data-testid="plan-detail" data-plan={plan.id}>
      <nav className="hub-crumb" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span aria-hidden="true"> / </span>
        <Link href="/plans">Reading plans</Link>
        <span aria-hidden="true"> / </span>
        <span aria-current="page">{plan.title}</span>
      </nav>
      <SectionHeader
        className="plan-page-head"
        eyebrow="Reading plan"
        title={plan.title}
      />
      <header className="plan-page-head-rest">
        <p className="plan-card-desc">{plan.description}</p>
        <p className="plan-card-length">{plan.lengthLabel}</p>
        {done > 0 ? (
          <p className="plan-card-progress">
            {done} of {plan.days.length} days marked done
          </p>
        ) : null}
        {projection ? (
          <p className="plan-projection" data-testid="plan-projection">
            {projection.label}
          </p>
        ) : null}
        <div className="plan-card-actions">
          <button
            type="button"
            className="hub-btn primary"
            data-testid="plan-detail-start"
            onClick={() => {
              choosePlan(plan.id);
              router.push(active || done > 0 ? "/" : firstHref);
            }}
          >
            {active ? "Back to today's reading" : done > 0 ? "Resume this plan" : "Start this plan"}
          </button>
        </div>
      </header>

      {plan.path ? (
        <section className="plan-path" aria-labelledby="plan-path-title" data-testid="plan-path">
          <h2 id="plan-path-title">The path</h2>
          <ol className="plan-path-list">
            {plan.path.map((step, index) => (
              <li key={`${step.name}-${index}`} className={step.woven ? "is-woven" : undefined}>
                <span className="plan-path-name">{step.name}</span>
                {step.note ? <span className="plan-path-note">{step.note}</span> : null}
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <section className="plan-days" aria-labelledby="plan-days-title">
        <h2 id="plan-days-title">Days</h2>
        {needsWindow ? (
          <div className="plan-day-window" data-testid="plan-day-window">
            <label className="plan-month-picker">
              <span>Month</span>
              <select
                data-testid="plan-month-picker"
                value={currentStart}
                onChange={(event) => {
                  setPickedStart(Number(event.target.value));
                  setLimit(PLAN_DAY_PAGE_SIZE);
                }}
              >
                {months.map((month) => (
                  <option key={month.start} value={month.start}>
                    Days {month.start}–{month.end}
                  </option>
                ))}
              </select>
            </label>
            <p className="plan-day-window-meta">
              Showing days {visible[0]?.day ?? currentStart}–{visible[visible.length - 1]?.day ?? currentStart} of {plan.days.length}
            </p>
          </div>
        ) : null}
        <ol className="plan-day-list" data-testid="plan-day-list">
          {visible.map((day) => {
            const href = withReadFrom(resolveDayHref(day.passages).href, fromPlan);
            const marked = isDayComplete(state, plan.id, day.day);
            return (
              <li key={day.day} className={marked ? "is-done" : undefined} data-plan-day={day.day}>
                <span className="plan-day-num">{bookProgressLabel(day)}</span>
                <Link href={href}>{day.title}</Link>
                <PlanDayListened
                  groups={day.passages.map((passage) =>
                    passage.sceneId
                      ? [passage.sceneId, chapterListeningKey(passage.book, passage.chapter)]
                      : [chapterListeningKey(passage.book, passage.chapter)],
                  )}
                />
                {day.side ? <span className="plan-day-side">Side reading: {day.side.label}</span> : null}
                {chronicles && chronicles.day === day.day ? (
                  <p className="plan-day-note" data-testid="chronicles-note">
                    {CHRONICLES_PATH_NOTE}
                  </p>
                ) : null}
                {marked ? (
                  <button
                    type="button"
                    className="plan-undo"
                    data-testid={`plan-undo-day-${day.day}`}
                    onClick={() => markPlanDay(plan.id, day.day, false)}
                  >
                    Undo
                  </button>
                ) : null}
              </li>
            );
          })}
        </ol>
        {needsWindow && remaining > 0 ? (
          <button
            type="button"
            className="hub-btn secondary"
            data-testid="plan-days-show-more"
            onClick={() => setLimit((current) => current + PLAN_DAY_MONTH)}
          >
            Show more
          </button>
        ) : null}
      </section>
    </div>
  );
}
