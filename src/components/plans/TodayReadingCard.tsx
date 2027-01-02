"use client";

import Link from "next/link";
import { bookProgressLabel, firstIncompletePassage, planDayCtaHref, readButtonLabel, readReadingPlan, resolveReadingHref } from "@/lib/readingPlans";
import { useReadingPlan } from "./useReadingPlan";
import { withReadFrom } from "@/lib/readBack";

/** Home card: where the reader is in the plan, and a single Read button. No done checkbox. */
export function TodayReadingCard() {
  const { ready, todayReading } = useReadingPlan();
  if (!ready) return null;
  if (todayReading.kind === "hidden" || todayReading.kind === "choose") return null;

  if (todayReading.kind === "finished" && todayReading.plan) {
    return (
      <div className="plan-today" data-testid="today-reading" data-today-kind="finished">
        <p className="plan-today-kicker">Reading plan</p>
        <h2 className="plan-today-title">You finished {todayReading.plan.title}</h2>
        <Link href="/plans" className="hub-btn secondary" data-testid="today-choose-another">
          Choose another plan
        </Link>
      </div>
    );
  }

  const plan = todayReading.plan;
  const day = todayReading.day;
  if (!plan || !day || todayReading.dayNumber == null) return null;

  const passage = firstIncompletePassage(readReadingPlan(), plan, day) ?? day.passages[0];
  // This card is on Home, so a /read chapter opened from it goes back to Home.
  const mainHref = withReadFrom(planDayCtaHref({
    day,
    dayNumber: todayReading.dayNumber,
    kind: todayReading.kind,
    passage,
  }), "home");
  const side = day.side ? resolveReadingHref(day.side) : null;
  const sideHref = side ? withReadFrom(side.href, "home") : null;
  const bookNote =
    todayReading.completedBook && todayReading.nextBook
      ? `${todayReading.completedBook} is complete. ${todayReading.nextBook} is next, whenever you are ready.`
      : todayReading.completedBook && !todayReading.nextBook
        ? `${todayReading.completedBook} is complete, and so is this path.`
        : null;

  return (
    <div className="plan-today" data-testid="today-reading" data-today-kind={todayReading.kind} data-plan={plan.id}>
      <p className="plan-today-kicker">{todayReading.kind === "keep-reading" ? "Keep reading" : "Today's reading"} · {plan.title} · Day {todayReading.dayNumber} of {todayReading.total}</p>
      <h2 className="plan-today-title">{day.title}</h2>
      {day.summary ? <p className="plan-today-summary">{day.summary}</p> : null}
      <p className="plan-today-meta" data-testid="today-book-progress">
        {bookProgressLabel(day)}
      </p>
      {bookNote ? <p className="plan-today-note">{bookNote}</p> : null}
      {side ? (
        <p className="plan-today-side">
          Also today, if you like:{" "}
          <Link href={sideHref!} data-testid="today-side-reading">
            {day.side!.label}
          </Link>
        </p>
      ) : null}
      <div className="plan-today-actions">
        <Link href={mainHref} className="hub-btn primary" data-testid="today-open">
          {readButtonLabel(day)}
        </Link>
      </div>
      {todayReading.projection ? (
        <p className="plan-today-projection" data-testid="today-projection">
          {todayReading.projection.label}
        </p>
      ) : null}
      <p className="plan-today-change">
        <Link href="/plans" data-testid="today-change-plan">
          Change plan
        </Link>
      </p>
    </div>
  );
}
