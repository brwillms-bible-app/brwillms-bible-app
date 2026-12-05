"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useState, type ReactNode } from "react";
import {
  OPEN_SETTINGS_EVENT,
  dashboardStats,
  dayPartForHour,
  greetingFor,
  hasDashboardProgress,
  minutesLabel,
  type DayPart,
} from "@/lib/dashboard";
import { readingProgressCounts } from "@/lib/readingPlans";
import { useReadingPlan } from "@/components/plans/useReadingPlan";
import { TEXT_SIZES, writeAppSettings, type TextSize } from "@/lib/appSettings";
import { useAppSettings } from "@/components/useAppSettings";
import { ToggleSwitch } from "@/components/ToggleSwitch";
import { useSceneProgress } from "@/components/useSceneProgress";
import { COLLECTION_PROGRESS_EVENT, readCollectionProgress } from "@/lib/collectionProgress";
import { hasResumeTarget, LAST_SCENE_EVENT } from "@/lib/continueProgress";
import { useListeningSummary } from "./useListeningSummary";
import { AddToHomeScreen } from "@/components/pwa/AddToHomeScreen";
import { openBrowseScenesList } from "@/components/BrowseAllScenes";

const TEXT_SIZE_LABEL: Record<TextSize, string> = { s: "Small", m: "Medium", l: "Large" };

function StatTile({
  label,
  value,
  of,
  detail,
  testId,
}: {
  label: string;
  value: number | string;
  of?: number;
  detail?: string;
  testId: string;
}) {
  const numeric = typeof value === "number" && typeof of === "number" && of > 0;
  const pct = numeric ? Math.round(((value as number) / (of as number)) * 100) : 0;
  return (
    <li className="dash-stat" data-testid={testId}>
      <span className="dash-stat-label">{label}</span>
      <span className="dash-stat-value">
        {value}
        {typeof of === "number" ? <span className="dash-stat-of"> of {of}</span> : null}
      </span>
      {numeric ? (
        <span
          className="dash-meter"
          role="progressbar"
          aria-label={`${label}: ${value} of ${of}`}
          aria-valuemin={0}
          aria-valuemax={of}
          aria-valuenow={value as number}
        >
          <span className="dash-meter-fill" style={{ width: `${pct}%` }} />
        </span>
      ) : null}
      {detail ? <span className="dash-stat-detail">{detail}</span> : null}
    </li>
  );
}

function Segmented<T extends string>({
  legend,
  name,
  options,
  value,
  onChange,
  testId,
}: {
  legend: string;
  name: string;
  options: readonly { value: T; label: string; title?: string }[];
  value: T;
  onChange: (next: T) => void;
  testId: string;
}) {
  return (
    <fieldset className="dash-setting" data-testid={testId}>
      <legend>{legend}</legend>
      <div className="settings-size" role="radiogroup" aria-label={legend}>
        {options.map((option) => (
          <label key={option.value} className={value === option.value ? "is-selected" : undefined} title={option.title}>
            <input
              type="radio"
              name={`dash-${name}`}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * Home command center: a greeting that fits where the reader is, the next step (the Continue card
 * passed in as children), progress at a glance, quick links, and the settings people change most.
 */
export function HomeDashboard({
  children,
  journeyHref = "/book/genesis",
  planActive = false,
}: {
  children?: ReactNode;
  journeyHref?: string;
  /** When a reading plan is active, hide the Day One welcome so Today's reading can lead. */
  planActive?: boolean;
}) {
  const { ready, choice } = useSceneProgress();
  const listening = useListeningSummary();
  const settings = useAppSettings();
  const [part, setPart] = useState<DayPart | null>(null);
  const [completedSceneIds, setCompletedSceneIds] = useState<string[]>([]);
  const [canResume, setCanResume] = useState(false);

  useEffect(() => {
    setPart(dayPartForHour(new Date().getHours()));
  }, []);

  useEffect(() => {
    const sync = () => setCompletedSceneIds(readCollectionProgress().completedSceneIds);
    sync();
    window.addEventListener(COLLECTION_PROGRESS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(COLLECTION_PROGRESS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  useLayoutEffect(() => {
    const sync = () => setCanResume(hasResumeTarget());
    sync();
    window.addEventListener(LAST_SCENE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(LAST_SCENE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const plan = useReadingPlan();
  const planCounts = plan.ready ? readingProgressCounts(plan.state) : undefined;
  const stats = dashboardStats({ completedSceneIds, listening, plan: planCounts });
  const showProgress = hasDashboardProgress(stats);

  const kind = ready ? choice.kind : "start";
  const greeting = greetingFor({
    kind,
    title: choice.title,
    scenesDone: stats.scenesDone,
    scenesTotal: stats.scenesTotal,
    part,
  });

  const openSettings = () => window.dispatchEvent(new Event(OPEN_SETTINGS_EVENT));

  return (
    <section className="dash" aria-labelledby={!planActive && showProgress ? "dash-greeting" : undefined} data-testid="home-dashboard" data-dash-state={kind} data-plan-active={planActive ? "true" : "false"} data-has-goto={canResume ? "true" : "false"}>
      {planActive || !showProgress ? null : (
      <header className="dash-greeting">
        <p className="dash-eyebrow" data-testid="dash-eyebrow">
          {greeting.eyebrow}
        </p>
        <h2 id="dash-greeting" className="dash-headline" data-testid="dash-headline">
          {greeting.headline}
        </h2>
        <p className="dash-body">{greeting.body}</p>
      </header>
      )}

      {children ? <div className="dash-next">{children}</div> : null}

      <div className="dash-panels">
        {showProgress ? (
        <section className="dash-panel dash-panel-progress" aria-labelledby="dash-progress-title" data-testid="dash-progress">
          <h3 id="dash-progress-title" className="dash-panel-title">
            Your progress
          </h3>
          <ul className="dash-stats" data-testid="dash-stats">
            {stats.planActive ? (
              <StatTile testId="dash-stat-plan-days" label="Plan days" value={stats.planDaysDone} of={stats.planDaysTotal} />
            ) : null}
            <StatTile testId="dash-stat-chapters" label="Chapters read" value={stats.chaptersRead} />
            <StatTile testId="dash-stat-scenes" label="Scenes finished" value={stats.scenesDone} of={stats.scenesTotal} />
            <StatTile
              testId="dash-stat-audio"
              label="Audio listened"
              value={minutesLabel(stats)}
              detail={
                stats.scenesHeard === 0
                  ? "Tap Listen in a scene"
                  : `${stats.scenesHeard} of ${stats.scenesTotal} scenes heard`
              }
            />
            <StatTile testId="dash-stat-cards" label="Cards earned" value={stats.cardsEarned} of={stats.cardsTotal} />
          </ul>
        </section>
        ) : null}

        {canResume ? (
        <nav className="dash-panel dash-panel-links" aria-labelledby="dash-links-title" data-testid="dash-goto">
          <h3 id="dash-links-title" className="dash-panel-title">
            Go to
          </h3>
          <ul className="dash-links" data-testid="dash-links">
            <li>
              <Link href={journeyHref} data-testid="dash-link-continue">
                <span>
                  <strong>Continue</strong>
                  <span className="dash-link-meta">The story in order</span>
                </span>
              </Link>
            </li>
            <li>
              <Link href="/plans" data-testid="dash-link-plans">
                <span>
                  <strong>Reading plans</strong>
                  <span className="dash-link-meta">A plan, or on your own</span>
                </span>
              </Link>
            </li>
            <li>
              <a href="#browse-scenes" data-testid="dash-link-scenes" onClick={() => openBrowseScenesList()}>
                <span>
                  <strong>All pictures</strong>
                </span>
              </a>
            </li>
            <li>
              <Link href="/collection">
                <span>
                  <strong>My Album</strong>
                  <span className="dash-link-meta">
                    {stats.cardsEarned} of {stats.cardsTotal} cards
                  </span>
                </span>
              </Link>
            </li>
          </ul>
        </nav>
        ) : null}

        <section className="dash-panel dash-quick-settings" aria-labelledby="dash-settings-title" data-testid="dash-quick-settings">
          <h3 id="dash-settings-title" className="dash-panel-title">
            Quick settings
          </h3>
          <Segmented
            legend="Text size"
            name="text-size"
            testId="dash-text-size"
            value={settings.textSize}
            options={TEXT_SIZES.map((size) => ({ value: size, label: size.toUpperCase(), title: TEXT_SIZE_LABEL[size] }))}
            onChange={(size) => writeAppSettings({ textSize: size })}
          />
          <ToggleSwitch
            label="Narration"
            checked={settings.narration}
            onChange={(narration) => writeAppSettings({ narration })}
            testId="dash-narration"
          />
          <ToggleSwitch
            label="Night mode"
            checked={settings.nightMode}
            onChange={(nightMode) => writeAppSettings({ nightMode })}
            testId="dash-night-mode"
          />
          <button type="button" className="hub-btn secondary dash-all-settings" onClick={openSettings} data-testid="dash-all-settings">
            All settings
          </button>
        </section>
      </div>

      <AddToHomeScreen placement="home" />
    </section>
  );
}
