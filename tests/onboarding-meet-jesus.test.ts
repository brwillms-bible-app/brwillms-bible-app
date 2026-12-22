import { describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { HomeFirstVisitHero } from "@/components/HomeFirstVisitHero";
import { HomePaintingStrip } from "@/components/HomePaintingStrip";
import { HomeQuickLinks } from "@/components/HomeQuickLinks";
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {}, refresh: () => {}, prefetch: () => {} }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

import ScenePage from "@/app/scene/[id]/page";
import type { ReactElement } from "react";
import MeetJesusIntroPage from "@/app/meet-jesus/page";
import scenesData from "@/data/scenes.json";
import {
  HOME_PAINTING_STRIP_IDS,
  MEET_JESUS_INTRO_LINE,
  MEET_JESUS_STEPS,
  backToRailLabel,
  firstRailHref,
  homePaintingStrip,
  keepOnRail,
  meetJesusPosition,
  nextButtonLabel,
  personBackWithRail,
  railFromValue,
  upNextLabel,
} from "@/lib/meetJesusRail";
import { READING_PLANS, START_WITH_JOHN_ID, plansForListing } from "@/lib/readingPlans";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");
async function renderScene(id: string, query: Record<string, string | string[] | undefined> = {}): Promise<string> {
  const element = (await ScenePage({ params: Promise.resolve({ id }), searchParams: Promise.resolve(query) })) as ReactElement;
  return renderToStaticMarkup(createElement(() => element));
}
const exists = (pub: string) => fs.existsSync(path.join(root, "public", pub));

describe("Meet Jesus rail order", () => {
  it("is the curated seven John scenes, in order", () => {
    expect(MEET_JESUS_STEPS.map((s) => s.id)).toEqual([
      "water-into-wine",
      "the-woman-at-the-well",
      "feeding-the-five-thousand",
      "the-good-shepherd",
      "jesus-washes-feet",
      "the-crucifixion",
      "the-empty-tomb",
    ]);
    expect(MEET_JESUS_STEPS.map((s) => s.title)).toEqual([
      "Water into Wine",
      "The Woman at the Well",
      "Five Loaves and Two Fish",
      "The Good Shepherd",
      "Jesus Washes Their Feet",
      "It Is Finished",
      "The Empty Tomb",
    ]);
    expect(MEET_JESUS_STEPS[0].passage).toBe("John 2:1-12");
  });

  it("every rail scene has its painting and a saved narrated .m4a recording", () => {
    for (const step of MEET_JESUS_STEPS) {
      expect(exists(step.image), step.image).toBe(true);
      expect(step.audio.endsWith(".m4a")).toBe(true);
      expect(exists(step.audio), step.audio).toBe(true);
    }
  });

  it("numbers scenes and links forward with Next / Up next labels", () => {
    const first = meetJesusPosition("water-into-wine")!;
    expect(first.number).toBe(1);
    expect(first.prev).toBeUndefined();
    expect(nextButtonLabel(first.next!)).toBe("Next: The Woman at the Well →");
    const mid = meetJesusPosition("the-good-shepherd")!;
    expect(mid.number).toBe(4);
    expect(upNextLabel(mid.next!)).toBe("Up next: Jesus Washes Their Feet →");
    const last = meetJesusPosition("the-empty-tomb")!;
    expect(last.number).toBe(7);
    expect(last.isLast).toBe(true);
    expect(last.next).toBeUndefined();
    expect(meetJesusPosition("creation-light")).toBeNull();
  });

  it("keeps map-pin, step-nav and person links on the rail", () => {
    expect(keepOnRail("/scene/the-good-shepherd", "water-into-wine")).toBe("/scene/the-good-shepherd?rail=meet-jesus");
    expect(keepOnRail("/scene/nicodemus-at-night", "water-into-wine")).toBe(
      "/scene/nicodemus-at-night?railFrom=water-into-wine",
    );
    expect(keepOnRail("/person/john/mary?from=scene%3Awater-into-wine", "water-into-wine")).toBe(
      "/person/john/mary?from=scene%3Awater-into-wine&railFrom=water-into-wine",
    );
    expect(keepOnRail("/plans", "water-into-wine")).toBe("/plans");
    // Person Back keeps its ?from=scene target and returns into rail mode.
    expect(personBackWithRail("/scene/water-into-wine", "water-into-wine")).toBe("/scene/water-into-wine?rail=meet-jesus");
    expect(personBackWithRail("/scene/nicodemus-at-night", "water-into-wine")).toBe(
      "/scene/nicodemus-at-night?railFrom=water-into-wine",
    );
    expect(personBackWithRail("/scene/water-into-wine", undefined)).toBe("/scene/water-into-wine");
    expect(railFromValue("the-empty-tomb")).toBe("the-empty-tomb");
    expect(railFromValue("creation-light")).toBeNull();
    expect(backToRailLabel(3)).toBe("← Back to Meet Jesus · Scene 3 of 7");
  });

  it("wires the rail into the scene page: pill, audio-end handoff, bottom Next, More disclosure, completion card", () => {
    const page = src("src/app/scene/[id]/page.tsx");
    expect(page).toContain("<MeetJesusRailPill");
    expect(page).toContain("<MeetJesusAudioNext");
    expect(page).toContain("<MeetJesusMore>");
    expect(page).toContain("<MeetJesusRailFooter");
    expect(page).toContain("<MeetJesusBackPill");
    const rail = src("src/components/MeetJesusRail.tsx");
    expect(rail).toContain("pba:scene-audio-ended");
    expect(rail).toContain("More from this scene");
    expect(rail).toContain("Choose a reading plan");
    expect(src("src/components/ScenePlayer.tsx").match(/pba:scene-audio-ended/g)?.length).toBe(2);
  });
});

describe("/plans ordering", () => {
  it("puts the 7-day John and 14-day Genesis plans above the 3-year Start with John plan", () => {
    const ids = plansForListing().map((p) => p.id);
    expect(ids.slice(0, 2)).toEqual(["life-of-jesus", "story-of-genesis"]);
    expect(ids.indexOf("life-of-jesus")).toBeLessThan(ids.indexOf(START_WITH_JOHN_ID));
    expect(ids.indexOf("story-of-genesis")).toBeLessThan(ids.indexOf(START_WITH_JOHN_ID));
    expect(ids[ids.length - 1]).toBe(START_WITH_JOHN_ID);
    expect([...ids].sort()).toEqual(READING_PLANS.map((p) => p.id).sort());
  });

  it("renders the Meet Jesus card on /plans and lists plans in the short-first order", () => {
    const list = src("src/components/plans/PlanList.tsx");
    expect(list).toContain('data-testid="plans-meet-jesus"');
    expect(list).toContain("href={MEET_JESUS_INTRO_HREF}");
    expect(list).toContain("plansForListing()");
    expect(list.indexOf('data-testid="plans-meet-jesus"')).toBeLessThan(list.indexOf("plan-category-groups"));
  });
});

describe("Home first-visit rendering", () => {
  it("offers a 1-tap Play of the real Water into Wine recording and a Meet Jesus entry", () => {
    const html = renderToStaticMarkup(createElement(HomeFirstVisitHero));
    expect(html).toContain('data-testid="home-hero-play"');
    expect(html).toContain("▶ Listen to Water into Wine");
    // Barry, Dec 21, 2026: Listen opens the chapter reader with the full chapter recording; no Meet Jesus button.
    expect(html).toContain('href="/book/john/2?from=home&amp;listen=1#v1"');
    expect(html).not.toContain('href="/meet-jesus');
    expect(html).toContain('href="/book/john/2?from=home#v1"');
    expect(html).toContain("/art/john-water-into-wine");
  });

  it("shows 4–7 painted scenes on Home", () => {
    const strip = homePaintingStrip();
    expect(strip.length).toBeGreaterThanOrEqual(4);
    expect(strip.length).toBeLessThanOrEqual(7);
    for (const scene of strip) expect(exists(scene.image), scene.image).toBe(true);
    const html = renderToStaticMarkup(createElement(HomePaintingStrip));
    expect(html).toContain('data-testid="home-painting-strip"');
    expect((html.match(/<img /g) ?? []).length).toBe(strip.length);
    const focus = src("src/components/HomeStoryFocus.tsx");
    const home = src("src/app/page.tsx");
    expect(focus.indexOf("<HomePaintingStrip")).toBeLessThan(focus.indexOf("<HomeDashboard"));
    expect(home.indexOf("<HomeStoryFocus")).toBeLessThan(home.indexOf('id="books-at-a-glance"'));
  });

  it("shows all 7 Meet Jesus scenes in the Home painting strip, in the same order as the Meet Jesus rail", () => {
    expect(HOME_PAINTING_STRIP_IDS).toEqual([
      "water-into-wine",
      "the-woman-at-the-well",
      "feeding-the-five-thousand",
      "the-good-shepherd",
      "jesus-washes-feet",
      "the-crucifixion",
      "the-empty-tomb",
    ]);
    expect(HOME_PAINTING_STRIP_IDS).toEqual(MEET_JESUS_STEPS.map((step) => step.id));
    const strip = homePaintingStrip();
    expect(strip.map((scene) => scene.id)).toEqual(HOME_PAINTING_STRIP_IDS);
    expect(strip).toHaveLength(7);
    const rows = (scenesData as { scenes: { id: string; book?: string }[] }).scenes;
    for (const scene of strip) {
      expect(rows.find((row) => row.id === scene.id)?.book, scene.id).toBe("John");
    }
    const html = renderToStaticMarkup(createElement(HomePaintingStrip));
    expect(html).toContain('data-testid="home-strip-jesus-washes-feet"');
    expect(html).toContain('data-testid="home-strip-the-crucifixion"');
    expect(html).not.toContain('data-testid="home-strip-creation-light"');
    expect(html).not.toContain("Day One");
  });

  it("hides empty-room chips and defers the reading-plan chooser on visit #1, keeping /plans reachable", () => {
    const html = renderToStaticMarkup(createElement(HomeQuickLinks));
    expect(html).not.toContain('href="/collection"');
    expect(html).toContain('href="/plans"');
    const focus = src("src/components/HomeStoryFocus.tsx");
    expect(focus).toContain('continueChoice.kind === "start" && !firstVisit');
  });

  it("Meet Jesus intro shows the warm line and one button into Scene 1 with audio ready", () => {
    const html = renderToStaticMarkup(createElement(MeetJesusIntroPage));
    expect(html).toContain(MEET_JESUS_INTRO_LINE);
    expect(html).toContain("▶ Meet Jesus");
    expect(firstRailHref(true)).toBe("/scene/water-into-wine?rail=meet-jesus&play=1");
    expect(html).toContain('href="/scene/water-into-wine?rail=meet-jesus&amp;play=1"');
  });
});

describe("Meet Jesus 7-scene playlist flow", () => {
  it("/meet-jesus lists all 7 scenes as clickable playlist tracks carrying ?rail=meet-jesus&play=1", () => {
    const html = renderToStaticMarkup(createElement(MeetJesusIntroPage));
    expect(html).toContain('data-testid="meet-jesus-playlist"');
    for (const step of MEET_JESUS_STEPS) {
      expect(html).toContain(`data-testid="meet-jesus-track-${step.id}"`);
      expect(html).toContain(`href="/scene/${step.id}?rail=meet-jesus&amp;play=1"`);
      expect(html).toContain(step.title);
      expect(html).toContain(step.passage);
    }
    expect((html.match(/data-testid="meet-jesus-track-/g) ?? []).length).toBe(7);
  });

  it("the Up next button after narration continues listening on the next rail scene", () => {
    const rail = src("src/components/MeetJesusRail.tsx");
    expect(rail).toContain('href={railHref(pos.next.id, { play: "1" })}');
    expect(rail).toContain('data-testid="rail-playlist"');
  });
});

describe("rail-mode navigation leaks on the scene page", () => {
  const anchor = (html: string, testId: string) =>
    (html.match(/<a\b[^>]*>/g) ?? []).find((tag) => tag.includes(`data-testid="${testId}"`)) ?? null;

  it("in ?rail=meet-jesus on water-into-wine: back is Meet Jesus, no chapter CTA, pin nav follows the rail, playlist lists 7", async () => {
    const html = await renderScene("water-into-wine", { rail: "meet-jesus" });
    expect(anchor(html, "back-button")).toContain('href="/meet-jesus"');
    expect(html).toContain("←</span> Back to Meet Jesus");
    expect(html).not.toContain('data-testid="continue-chapter"');
    expect(html).not.toContain("Read the rest of John 2");
    expect(anchor(html, "scene-next")).toContain('href="/scene/the-woman-at-the-well?rail=meet-jesus"');
    expect(html).not.toContain('data-testid="scene-prev"');
    expect(html).toContain('data-testid="rail-playlist"');
    for (const step of MEET_JESUS_STEPS) expect(html).toContain(`data-testid="rail-playlist-${step.id}"`);
    expect(html).toContain('href="/scene/the-good-shepherd?rail=meet-jesus&amp;play=1"');
  });

  it("in rail mode a middle scene's pinned prev/next are the neighbouring Meet Jesus scenes", async () => {
    const html = await renderScene("the-good-shepherd", { rail: "meet-jesus" });
    expect(anchor(html, "scene-prev")).toContain('href="/scene/feeding-the-five-thousand?rail=meet-jesus"');
    expect(anchor(html, "scene-next")).toContain('href="/scene/jesus-washes-feet?rail=meet-jesus"');
  });

  it("outside rail mode water-into-wine keeps ← John, the chapter CTA and John's book order", async () => {
    const html = await renderScene("water-into-wine");
    expect(html).toContain("←</span> Back to John");
    expect(anchor(html, "back-button")).not.toContain('href="/meet-jesus"');
    expect(html).toContain('data-testid="continue-chapter"');
    expect(html).toContain("Read the rest of John 2");
    expect(html).not.toContain('data-testid="rail-playlist"');
    const next = anchor(html, "scene-next");
    expect(next).not.toBeNull();
    expect(next).not.toContain("rail=meet-jesus");
    expect(next).not.toContain("/scene/the-woman-at-the-well");
    if (html.includes('data-testid="scene-prev"')) expect(anchor(html, "scene-prev")).not.toContain("rail=meet-jesus");
  });
});
