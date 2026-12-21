import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { START_SCENE_BLURB, resolveContinueChoice, v1SceneSummaries } from "@/lib/continueProgress";
import {
  HOME_CONTINUE_CTA,
  HOME_CONTINUE_EYEBROW,
  HOME_START_CTA,
  homeContinueView,
  homeTopState,
} from "@/lib/homeContinue";
import { VOTD_POOL } from "@/lib/verseOfTheDay";
import { HomeContinueCard } from "@/components/ContinueCard";
import { HomeQuickLinks } from "@/components/HomeQuickLinks";
import { HomeVerseCard } from "@/components/HomeVerseCard";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");
const scenes = v1SceneSummaries();
const fallback = scenes[0]!;
const hrefFor = (c: { href?: string; sceneId: string | null }) => c.href ?? `/scene/${c.sceneId}`;

describe("Home Continue-first: the three top states", () => {
  it("first-time reader (no progress): a Start card that opens Genesis 1", () => {
    const choice = resolveContinueChoice({ scenes });
    expect(choice.kind).toBe("start");
    expect(homeTopState({ planActive: false, choiceKind: choice.kind })).toBe("start");
    const view = homeContinueView(choice, fallback, hrefFor);
    expect(view.eyebrow).toBe("Start here");
    expect(view.ctaLabel).toBe(HOME_START_CTA);
    expect(HOME_START_CTA).toBe("Start reading");
    expect(view.passage).toBe("Genesis 1:1-5");
    expect(view.blurb).toBe(START_SCENE_BLURB);
    expect(view.href).toBe("/scene/creation-light");
  });

  it("returning reader: the card shows the last place, one 'Continue Genesis 12' button, and resumes in the chapter", () => {
    const choice = resolveContinueChoice({
      scenes,
      completedSceneIds: ["creation-light"],
      last: { sceneId: "abram-called", at: Date.now(), verse: 4 },
      lastSceneId: "abram-called",
    });
    expect(choice.kind).toBe("continue");
    expect(homeTopState({ planActive: false, choiceKind: choice.kind })).toBe("continue");
    const view = homeContinueView(choice, fallback, hrefFor);
    expect(view.eyebrow).toBe(HOME_CONTINUE_EYEBROW);
    expect(HOME_CONTINUE_EYEBROW).toBe("Pick up where you left off");
    expect(view.ctaLabel).toBe("Continue Genesis 12");
    expect(view.title.length).toBeGreaterThan(0);
    expect(view.blurb).toBeNull();
    // A resume lands in the chapter reader at the verse (existing Option B logic), not on the scene page.
    expect(view.href).toMatch(/^\/book\/genesis\/12#v4$/);
  });

  it("returning reader between scenes: 'Up next' opens the next scene", () => {
    const choice = resolveContinueChoice({ scenes, completedSceneIds: ["creation-light"] });
    expect(choice.kind).toBe("up-next");
    expect(homeTopState({ planActive: false, choiceKind: choice.kind })).toBe("continue");
    const view = homeContinueView(choice, fallback, hrefFor);
    expect(view.eyebrow).toBe("Up next");
    expect(view.href).toMatch(/^\/scene\//);
  });

  it("reader on a reading plan: Today's reading leads, whatever the continue choice is", () => {
    for (const kind of ["start", "continue", "up-next", "finished"] as const) {
      expect(homeTopState({ planActive: true, choiceKind: kind })).toBe("plan");
    }
    const focus = src("src/components/HomeStoryFocus.tsx");
    // Plan active renders TodayReadingCard in place of the Continue card.
    expect(focus).toMatch(/planActive \? \(\s*<div className="home-continue" data-testid="home-today">\s*<TodayReadingCard \/>/);
    expect(src("src/components/plans/TodayReadingCard.tsx")).toContain("Today's reading");
  });

  it("the Continue card component itself still server-renders its Start view (Home no longer mounts it for first-time readers; see home-first-visit-no-start-card)", () => {
    const html = renderToStaticMarkup(createElement(HomeContinueCard, { fallback }));
    expect(html).toContain('data-testid="continue-card"');
    expect(html).toContain('data-continue-kind="start"');
    expect(html).toContain("Start here");
    expect(html).toContain("Start reading");
    expect(html).toContain('href="/scene/creation-light"');
    expect((html.match(/hub-btn primary/g) ?? []).length).toBe(1);
  });

  it("the quiet link row has the visit-#1 links, in order, and keeps all six once a scene is finished", () => {
    const html = renderToStaticMarkup(createElement(HomeQuickLinks));
    const labels = [...html.matchAll(/>([^<]+)<\/a>/g)].map((m) => m[1]);
    // Fresh render = visit #1: My Album, Quizzes and Progress chips wait until a scene is finished.
    expect(labels).toEqual(["Timeline", "Maps", "Browse books", "Reading plans", "What&#x27;s on your mind?"]);
    const links = src("src/components/HomeQuickLinks.tsx");
    const order = ["Timeline", "Browse books", "Reading plans", "My Album", "Quizzes", "Progress"].map((l) => links.indexOf(">\n            " + l) >= 0 ? links.indexOf(">\n            " + l) : links.indexOf(l + "\n"));
    expect(order.every((i, k) => i >= 0 && (k === 0 || i > order[k - 1]))).toBe(true);
    const links2 = src("src/components/HomeQuickLinks.tsx");
    for (const href of ['href="/quizzes"', 'href="/progress"', 'href="/timeline"', 'href="#books-at-a-glance"', 'href="/plans"', 'href="/collection"']) {
      expect(links2).toContain(href);
    }
    expect(html).toContain('href="/plans"');
  });
});

describe("Home Continue-first: layout order and no second hero", () => {
  it("has no second Emmaus hero block on Home; the slim top bar keeps the wordmark visible", () => {
    const page = src("src/app/page.tsx");
    expect(page).not.toContain("SectionHeader");
    expect(page).not.toContain("hero-brand");
    expect(page).not.toContain("Explore the Bible, one picture at a time");
    const css = src("src/app/globals.css") + src("src/app/friday-fixes.css");
    expect(css).not.toContain("html[data-home]");
    expect(src("src/app/layout.tsx")).not.toContain("HomeChrome");
  });

  it("orders: Continue listening, Continue / Today's reading, quiet links, verse card, progress", () => {
    const focus = src("src/components/HomeStoryFocus.tsx");
    const order = [
      "<ContinueListeningBar",
      "<TodayReadingCard",
      "<HomeContinueCard",
      "<HomeQuickLinks",
      "<FirstVisitChoice",
      "<HomeVerseCard",
      "<HomeDashboard",
    ].map((token) => focus.indexOf(token));
    expect(order.every((i) => i > -1)).toBe(true);
    expect(focus).not.toContain("BrowseAllScenes");
    // TodayReadingCard and HomeContinueCard are alternatives in one slot; the rest are strictly ordered.
    const [listen, today, resume, links, choice, verse, dash] = order;
    expect(listen).toBeLessThan(today!);
    expect(today).toBeLessThan(resume!);
    expect(resume).toBeLessThan(links!);
    expect(links).toBeLessThan(choice!);
    expect(choice).toBeLessThan(verse!);
    expect(verse).toBeLessThan(dash!);
  });

  it("progress and the Go to panel are on the page lower down, and Quick settings live only in Settings", () => {
    const dash = src("src/components/dashboard/HomeDashboard.tsx");
    expect(dash).toContain('data-testid="dash-progress"');
    expect(dash).not.toContain("dash-quick-settings");
    expect(dash).not.toContain("dash-goto");
    const settings = src("src/components/SettingsMenu.tsx");
    for (const label of ['label="Narration"', 'label="Night mode"', "<legend>Text size</legend>"]) {
      expect(settings).toContain(label);
    }
  });

  it("shows the first-visit prompt only while there is nothing read yet", () => {
    const focus = src("src/components/HomeStoryFocus.tsx");
    expect(focus).toContain('const showFirstVisitChoice = choosing && continueChoice.kind === "start"');
  });
});

describe("Home Continue-first: Verse of the Day is never a pop-up", () => {
  it("renders no VOTD modal anywhere: not in the layout, not in any component", () => {
    const layout = src("src/app/layout.tsx");
    expect(layout).not.toContain("VerseOfTheDay");
    expect(fs.existsSync(path.join(root, "src/components/VerseOfTheDay.tsx"))).toBe(false);
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.(tsx|ts)$/.test(entry.name)) files.push(full);
      }
    };
    walk(path.join(root, "src"));
    const offenders = files.filter((f) => /votd-backdrop|votd-dialog|\bVerseOfTheDay\b/.test(fs.readFileSync(f, "utf8")));
    expect(offenders.map((f) => path.relative(root, f))).toEqual([]);
  });

  it("server-renders the verse as an in-page card with unaltered BSB text, and no dialog markup", () => {
    const html = renderToStaticMarkup(createElement(HomeVerseCard));
    expect(html).toContain('data-testid="home-votd"');
    expect(html).toContain("Verse of the day");
    expect(html).not.toContain('role="dialog"');
    expect(html).not.toContain("aria-modal");
    expect(html).not.toContain("votd-backdrop");
    // The text on the card is one of the bundled BSB verses, character for character.
    const decode = (s: string) => s.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, "&");
    const quote = decode(html.match(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/)![1]!);
    const ref = decode(html.match(/home-votd-ref">([^<]*)</)![1]!).replace(" · BSB", "");
    const entry = VOTD_POOL.find((v) => v.ref === ref);
    expect(entry).toBeDefined();
    expect(quote).toBe(entry!.text);
  });
});

describe("Home Continue-first: styling, tap targets, palette, Night", () => {
  const css = src("src/app/home-continue.css");
  const block = (selector: string) => {
    const i = css.indexOf(`${selector} {`);
    expect(i, selector).toBeGreaterThan(-1);
    return css.slice(i, css.indexOf("}", i));
  };

  it("gives every tappable Home control at least 44px", () => {
    for (const selector of [".home-quick-links a", ".home-votd-link", ".home-resume-btn"]) {
      const m = block(selector).match(/min-height:\s*(\d+)px/);
      expect(Number(m?.[1] ?? 0), selector).toBeGreaterThanOrEqual(44);
    }
    expect(block(".home-quick-links a")).toMatch(/min-width:\s*44px/);
    expect(css).toMatch(/\.home-votd \.favorite-btn \{ min-height: 44px; \}/);
    expect(css).toMatch(/\.home-top \.plan-today \.plan-today-actions \.hub-btn \{[^}]*min-height: 48px/);
  });

  it("uses theme and palette tokens (no full-screen palette swaps) and a rust primary via --accent", () => {
    for (const token of ["var(--card)", "var(--card-border)", "var(--soft)", "var(--soft-border)", "var(--accent2)", "var(--text-reading)"]) {
      expect(css, token).toContain(token);
    }
    expect(css).not.toMatch(/data-palette/);
    expect(css).not.toMatch(/\bbody\b|html\s*\{|:root/);
    // The button is the shared .hub-btn.primary (var(--accent): rust in light, gold in Night).
    expect(src("src/components/ContinueCard.tsx")).toContain('className="hub-btn primary home-resume-btn"');
    expect(css).not.toContain("#a5502e");
  });

  it("covers Night mode for the cards and keeps the page background neutral", () => {
    expect(css).toMatch(/html\[data-theme="night"\] \.home-resume/);
    expect(css).toMatch(/html\[data-theme="night"\] \.home-votd/);
    expect(css).not.toMatch(/\.home-top \{[^}]*background/);
  });

  it("keeps the top-bar wordmark at its size and the gear in place", () => {
    const g = src("src/app/globals.css");
    expect(g).toMatch(/\.topbar \.logo-name \{[\s\S]*?font-size: clamp\(1\.35rem, 0\.8vw \+ 1\.2rem, 1\.75rem\)/);
    expect(src("src/app/layout.tsx")).toContain("<SettingsMenu />");
  });
});
