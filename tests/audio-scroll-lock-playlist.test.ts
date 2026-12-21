import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "..");
const read = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("card unlock reveal never locks scroll invisibly", () => {
  const src = read("src/components/collection/UnlockReveal.tsx");
  it("renders the reveal through a portal on document.body", () => {
    expect(src).toContain('import { createPortal } from "react-dom"');
    expect(src).toContain("createPortal(");
    expect(src).toContain("document.body,");
  });
  it("still restores the previous body overflow when it closes", () => {
    expect(src).toContain('document.body.style.overflow = "hidden"');
    expect(src).toContain("document.body.style.overflow = overflow");
  });
  it("the Meet Jesus rail keeps the scene completion inside the collapsed More disclosure (why the portal matters)", () => {
    const page = read("src/app/scene/[id]/page.tsx");
    expect(page).toMatch(/<MeetJesusMore>[\s\S]*<SceneCompletion/);
  });
});

describe("playlist listened indicators", () => {
  it("Meet Jesus intro playlist and in-rail playlist drawer use the listened-aware list", () => {
    expect(read("src/app/meet-jesus/page.tsx")).toContain("<ListenedPlaylist");
    expect(read("src/components/MeetJesusRail.tsx")).toContain("<ListenedPlaylist");
  });
  it("reads the on-device listening history and shows a Listened pill and progress count", () => {
    const src = read("src/components/PlaylistListened.tsx");
    expect(src).toContain("readListening()");
    expect(src).toContain("LISTENING_EVENT");
    expect(src).toContain("Listened");
    expect(src).toContain("of {total} listened");
    expect(src).toContain("completed === true");
  });
  it("reading plan day lists mark days whose narration was listened through", () => {
    expect(read("src/components/plans/PlanDetail.tsx")).toContain("<PlanDayListened");
  });
});

describe("bottom-of-passage navigation", () => {
  const rail = read("src/components/MeetJesusRail.tsx");
  it("every rail scene offers Back to Jesus playlist and Home at the bottom", () => {
    expect(rail).toContain('data-testid="rail-back-to-playlist"');
    expect(rail).toContain('data-testid="rail-footer-home"');
    expect(rail).toContain('data-testid="rail-prev"');
    expect(rail).toContain('data-testid="rail-next"');
  });
  it("the final rail scene (The Empty Tomb) is a completion moment with playlist, Home and full chapter links", () => {
    expect(rail).toContain('data-testid="rail-complete-playlist"');
    expect(rail).toContain('data-testid="rail-complete-home"');
    expect(rail).toContain('data-testid="rail-complete-chapter"');
  });
  it("regular scene pages also get bottom Previous / Next and Home links", () => {
    const page = read("src/app/scene/[id]/page.tsx");
    expect(page).toContain("<SceneBottomLinks");
    const links = read("src/components/SceneBottomLinks.tsx");
    expect(links).toContain('data-testid="scene-bottom-home"');
  });
});

import {
  meetJesusListenProgress,
  orderPlansByCompletion,
  planListenProgress,
} from "../src/lib/planListening";
import { MEET_JESUS_STEPS } from "../src/lib/meetJesusRail";

describe("reading plans page: completion badges and ordering", () => {
  const ids = MEET_JESUS_STEPS.map((s) => s.id);
  const heard = (list: string[]) => ({
    scenes: Object.fromEntries(list.map((id) => [id, { seconds: 60, completed: true, at: 1 }])),
  });

  it("brand-new visitor: Meet Jesus is first, not completed, default order kept", () => {
    const mj = meetJesusListenProgress(null, ids);
    expect(mj).toEqual({ listened: 0, total: 7, completed: false });
    const ordered = orderPlansByCompletion([
      { id: "meet-jesus", completed: mj.completed },
      { id: "life-of-jesus", completed: false },
      { id: "story-of-genesis", completed: false },
    ]);
    expect(ordered.open.map((x) => x.id)).toEqual(["meet-jesus", "life-of-jesus", "story-of-genesis"]);
    expect(ordered.done).toEqual([]);
  });

  it("all 7 Meet Jesus scenes listened: completed, and moved below unfinished plans", () => {
    const mj = meetJesusListenProgress(heard(ids), ids);
    expect(mj).toEqual({ listened: 7, total: 7, completed: true });
    const ordered = orderPlansByCompletion([
      { id: "meet-jesus", completed: true },
      { id: "life-of-jesus", completed: false },
      { id: "story-of-genesis", completed: false },
    ]);
    expect(ordered.open[0].id).toBe("life-of-jesus");
    expect(ordered.done.map((x) => x.id)).toEqual(["meet-jesus"]);
  });

  it("partially listened Meet Jesus shows an accurate count and stays with unfinished plans", () => {
    expect(meetJesusListenProgress(heard(ids.slice(0, 3)), ids)).toEqual({ listened: 3, total: 7, completed: false });
    // Started but not finished scenes do not count.
    const partial = { scenes: { [ids[0]]: { seconds: 5, completed: false, at: 1 } } };
    expect(meetJesusListenProgress(partial, ids).listened).toBe(0);
  });

  it("reading plans count days listened through or marked done", () => {
    const days = [
      { day: 1, passages: [{ book: "John", chapter: 1, label: "John 1", sceneId: "the-word-became-flesh" }] },
      { day: 2, passages: [{ book: "John", chapter: 2, label: "John 2" }] },
      { day: 3, passages: [{ book: "Genesis", chapter: 1, label: "Genesis 1" }] },
    ];
    const progress = heard(["the-word-became-flesh", "chapter:john-2"]);
    expect(planListenProgress(progress, days)).toEqual({ listened: 2, total: 3, completed: false });
    expect(planListenProgress(progress, days, [3])).toEqual({ listened: 3, total: 3, completed: true });
  });

  it("plans page renders the Completed badge, Listen again, and a Completed section", () => {
    const src = read("src/components/plans/PlanList.tsx");
    expect(src).toContain("✓</span> Completed");
    expect(src).toContain("Listen again");
    // Unified Reading Plans layout (feature-bible-in-a-year-blend): completed plans stay in their
    // category with the Completed badge instead of moving to a separate Completed section.
    expect(src).toContain('data-testid="plans-category-tabs"');
    expect(src).toContain("planListenProgress");
  });
});

import { LISTENED_THROUGH_RATIO, reachedListenedThrough } from "../src/components/useListeningTracker";

describe("listened-through recording and compact playlist marks", () => {
  it("counts a scene as listened through from 95% of the recording", () => {
    expect(LISTENED_THROUGH_RATIO).toBe(0.95);
    expect(reachedListenedThrough({ currentTime: 94, duration: 100 })).toBe(false);
    expect(reachedListenedThrough({ currentTime: 95, duration: 100 })).toBe(true);
    expect(reachedListenedThrough({ currentTime: 10, duration: NaN })).toBe(false);
  });
  it("marks listened on pause or leaving near the end, not only on the ended event", () => {
    const src = read("src/components/useListeningTracker.ts");
    expect(src).toContain("notePosition(el)");
    expect(src).toContain("flush(reachedEnd.current)");
  });
  it("playlist re-reads listening history on pageshow, visibilitychange and client navigation", () => {
    const src = read("src/components/PlaylistListened.tsx");
    for (const ev of ["pageshow", "visibilitychange", "usePathname", "focus", "popstate"]) expect(src).toContain(ev);
  });
  it("uses a compact check badge instead of a wide inline Listened pill", () => {
    const src = read("src/components/PlaylistListened.tsx");
    expect(src).not.toContain("<ListenedPill />\n          {current");
    expect(src).toContain("playlist-listened-check");
    expect(src).toContain("playlist-listened-note");
  });
});

describe("short phone viewports keep Listen and View image above the Previous/Next bar", () => {
  it("caps the scene painting height on short, narrow screens using dvh", () => {
    const css = read("src/app/onboarding.css");
    expect(css).toContain("@media (max-width: 860px) and (max-height: 760px)");
    expect(css).toContain("calc(100dvh - 540px)");
  });
});

describe("Meet Jesus start opens Scene 1", () => {
  it("the Start button and first track link to the first rail scene with autoplay", () => {
    const page = read("src/app/meet-jesus/page.tsx");
    expect(page).toContain("href={firstRailHref(true)}");
    expect(page).toContain('href: railHref(step.id, { play: "1" })');
    expect(page).not.toContain("<audio");
  });
});

describe("v2 scene polish", () => {
  it("Explore this scene Who rows use a chevron instead of a wrapping View profile button", () => {
    const src = read("src/components/scene/SceneTeaching.tsx");
    expect(src).toContain("person-profile-chevron");
    expect(src).not.toMatch(/>\s*View profile\s*</);
    expect(read("src/app/person-links.css")).toContain("flex-wrap: nowrap");
  });
  it("More from this scene shows a chevron that flips when open", () => {
    expect(read("src/components/MeetJesusRail.tsx")).toContain("rail-more-chevron");
    expect(read("src/app/onboarding.css")).toContain(".rail-more[open] > summary .rail-more-chevron");
  });
  it("The Empty Tomb does not add a second 'You finished Meet Jesus' pill after the audio", () => {
    expect(read("src/components/MeetJesusRail.tsx")).toContain("if (!pos || !ended || !pos.next) return null;");
  });
});
