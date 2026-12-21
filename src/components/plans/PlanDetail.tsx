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
  completedChapterKeys,
  completedDayNumbers,
  firstChroniclesDay,
  getReadingPlan,
  isDayComplete,
  markPlanDay,
  markPlanPassage,
  passageKey,
  planChapterTotal,
  planMonthRanges,
  planMonthStart,
  projectionForPlan,
  resolveBlendedPassageLink,
  resolveDayHref,
  slicePlanDays,
  type ReadingTrack,
} from "@/lib/readingPlans";
import { useReadingPlan } from "./useReadingPlan";
import { SectionHeader } from "@/components/SectionHeader";
import { PlanDayListened, chapterListeningKey } from "@/components/PlaylistListened";
import { planFromValue, withReadFrom } from "@/lib/readBack";

const TRACK_LABELS: Record<ReadingTrack, string> = {
  ot: "OT",
  nt: "NT",
  psalm: "Psalm",
  proverb: "Proverb",
};

export function PlanDetail({ planId }: { planId: string }) {
  const router = useRouter();
  const plan = getReadingPlan(planId);
  const { ready, state } = useReadingPlan();
  const doneDays = plan && ready ? completedDayNumbers(state, plan) : [];
  const nextDay = plan ? (plan.days.find((day) => !doneDays.includes(day.day))?.day ?? plan.days[0]?.day ?? 1) : 1;
  const [pickedStart, setPickedStart] = useState<number | null>(null);
  const [dayJumpInput, setDayJumpInput] = useState<string>("");
  const [limit, setLimit] = useState(PLAN_DAY_PAGE_SIZE);
  const currentStart = pickedStart ?? planMonthStart(nextDay);

  if (!plan) return null;

  const active = ready && state.path === "plan" && state.planId === plan.id;
  const done = doneDays.length;
  const doneKeys = ready ? new Set(completedChapterKeys(state, plan)) : new Set<string>();
  const totalPassages = planChapterTotal(plan);
  const donePassages = doneKeys.size;
  const pct = plan.days.length > 0 ? Math.round((done / plan.days.length) * 100) : 0;

  // ?from=plan:<id> lets the /read reader send the reader back to this plan.
  const fromPlan = planFromValue(plan.id);
  const firstHref = (() => {
    if (plan.blended && plan.days[0]) {
      const firstLive = plan.days[0].passages
        .map((p) => resolveBlendedPassageLink(p))
        .find((res) => res.live && res.href);
      if (firstLive?.href) return withReadFrom(firstLive.href, fromPlan);
      return `/plans/${plan.id}`;
    }
    return withReadFrom(resolveDayHref(plan.days[0]?.passages ?? []).href, fromPlan);
  })();

  const projection = ready ? projectionForPlan(plan, state) : null;
  const months = planMonthRanges(plan.days.length);
  const visible = slicePlanDays(plan.days, currentStart, limit);
  const remaining = plan.days.filter((day) => day.day >= currentStart).length - visible.length;
  const chronicles = firstChroniclesDay(plan.days);
  const needsWindow = plan.days.length > PLAN_DAY_PAGE_SIZE;

  const jumpToDay = (targetDay: number) => {
    const clamped = Math.min(Math.max(1, Math.round(targetDay)), plan.days.length);
    setPickedStart(clamped);
    setLimit(PLAN_DAY_PAGE_SIZE);
    const el = document.getElementById(`plan-day-${clamped}`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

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
        <div className="plan-detail-meta-row">
          <p className="plan-card-length">{plan.lengthLabel}</p>
        </div>
        {plan.blended ? (
          <p className="plan-grace-note" data-testid="plan-grace-note">
            Continue without guilt — no streaks, no penalties. Check off readings one at a time or a whole day at once, and pick up right where you left off.
          </p>
        ) : null}
        {done > 0 || donePassages > 0 ? (
          <div className="plan-card-progress-wrap">
            <p className="plan-card-progress">
              {done} of {plan.days.length} days marked done
              {plan.blended ? ` · ${donePassages} of ${totalPassages} readings` : ""}
            </p>
            <div className="plan-progress-bar" aria-hidden="true">
              <span style={{ width: `${Math.max(2, pct)}%` }} />
            </div>
          </div>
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
          {needsWindow ? (
            <button
              type="button"
              className="hub-btn secondary"
              data-testid="plan-jump-unread"
              onClick={() => jumpToDay(nextDay)}
            >
              Jump to Day {nextDay} (next unread)
            </button>
          ) : null}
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
            <div className="plan-day-controls">
              <label className="plan-month-picker">
                <span>Month</span>
                <select
                  data-testid="plan-month-picker"
                  value={planMonthStart(currentStart)}
                  onChange={(event) => {
                    setPickedStart(Number(event.target.value));
                    setLimit(PLAN_DAY_PAGE_SIZE);
                  }}
                >
                  {months.map((month, idx) => (
                    <option key={month.start} value={month.start}>
                      Month {idx + 1} · Days {month.start}–{month.end}
                    </option>
                  ))}
                </select>
              </label>
              <form
                className="plan-day-jump-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  const parsed = Number(dayJumpInput);
                  if (Number.isFinite(parsed) && parsed >= 1) {
                    jumpToDay(parsed);
                    setDayJumpInput("");
                  }
                }}
              >
                <label className="plan-day-jump-label">
                  <span>Day</span>
                  <input
                    type="number"
                    min={1}
                    max={plan.days.length}
                    inputMode="numeric"
                    placeholder={String(nextDay)}
                    value={dayJumpInput}
                    onChange={(event) => setDayJumpInput(event.target.value)}
                    data-testid="plan-day-jump"
                  />
                </label>
                <button type="submit" className="hub-btn secondary plan-day-jump-btn">
                  Go
                </button>
              </form>
            </div>
            <p className="plan-day-window-meta">
              Showing days {visible[0]?.day ?? currentStart}–{visible[visible.length - 1]?.day ?? currentStart} of {plan.days.length}
            </p>
          </div>
        ) : null}

        {plan.blended ? (
          <ol className="plan-blend-day-list" data-testid="plan-day-list">
            {visible.map((day) => {
              const marked = isDayComplete(state, plan.id, day.day);
              const dayDoneCount = day.passages.filter((p) => doneKeys.has(passageKey(p))).length;
              return (
                <li
                  key={day.day}
                  id={`plan-day-${day.day}`}
                  className={marked ? "plan-blend-day is-done" : "plan-blend-day"}
                  data-plan-day={day.day}
                >
                  <div className="plan-blend-day-head">
                    <div className="plan-blend-day-title">
                      <span className="plan-day-num">Day {day.day}</span>
                      <span className="plan-blend-day-count">
                        {dayDoneCount}/{day.passages.length} read
                      </span>
                    </div>
                    {marked ? (
                      <button
                        type="button"
                        className="plan-undo"
                        data-testid={`plan-undo-day-${day.day}`}
                        onClick={() => markPlanDay(plan.id, day.day, false)}
                      >
                        Done ✓ · Undo
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="plan-mark-day-btn"
                        data-testid={`plan-mark-day-${day.day}`}
                        onClick={() => markPlanDay(plan.id, day.day, true)}
                      >
                        Mark day done
                      </button>
                    )}
                  </div>
                  <ul className="plan-blend-passages">
                    {day.passages.map((passage) => {
                      const key = passageKey(passage);
                      const checked = doneKeys.has(key);
                      const link = resolveBlendedPassageLink(passage);
                      const trackLabel = passage.track ? TRACK_LABELS[passage.track] : null;
                      return (
                        <li
                          key={key}
                          className={checked ? "plan-blend-passage is-checked" : "plan-blend-passage"}
                        >
                          <label className="plan-blend-check">
                            <input
                              type="checkbox"
                              checked={checked}
                              aria-label={`Mark ${passage.label} read`}
                              onChange={(event) => markPlanPassage(plan.id, day.day, key, event.target.checked)}
                            />
                          </label>
                          {trackLabel ? (
                            <span className={`plan-track-pill is-${passage.track}`}>{trackLabel}</span>
                          ) : null}
                          {link.live && link.href ? (
                            <Link
                              href={withReadFrom(link.href, fromPlan)}
                              className="plan-blend-link"
                              data-testid="plan-passage-live"
                            >
                              {passage.label}
                            </Link>
                          ) : (
                            <span className="plan-blend-upcoming" data-testid="plan-passage-coming-soon">
                              <span className="plan-blend-upcoming-label">{passage.label}</span>
                              <span className="plan-coming-soon-badge">Coming soon</span>
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </li>
              );
            })}
          </ol>
        ) : (
          <ol className="plan-day-list" data-testid="plan-day-list">
            {visible.map((day) => {
              const href = withReadFrom(resolveDayHref(day.passages).href, fromPlan);
              const marked = isDayComplete(state, plan.id, day.day);
              return (
                <li key={day.day} id={`plan-day-${day.day}`} className={marked ? "is-done" : undefined} data-plan-day={day.day}>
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
        )}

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
