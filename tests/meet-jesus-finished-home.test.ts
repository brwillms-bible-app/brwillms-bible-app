import { describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {}, refresh: () => {}, prefetch: () => {} }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

import { HomeFirstVisitHero } from "@/components/HomeFirstVisitHero";
import { HomePaintingStrip } from "@/components/HomePaintingStrip";
import { MEET_JESUS_STEPS } from "@/lib/meetJesusRail";
import {
  MEET_JESUS_SCENE_CHAPTERS,
  meetJesusBootScript,
  meetJesusDoneIds,
  meetJesusHomeState,
} from "@/lib/meetJesusProgress";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");
const IDS = MEET_JESUS_STEPS.map((s) => s.id);

const listened = (ids: string[]) => ({
  scenes: Object.fromEntries(ids.map((id) => [id, { seconds: 60, completed: true, at: 1 }])),
});

describe("Meet Jesus progress on Home (Barry, Dec 21, 2026)", () => {
  it("has a John chapter for every Meet Jesus scene", () => {
    for (const id of IDS) expect(MEET_JESUS_SCENE_CHAPTERS[id]).toBeGreaterThan(0);
  });

  it("first-time visitor: untouched, leads with Water into Wine", () => {
    const s = meetJesusHomeState({});
    expect(s.untouched).toBe(true);
    expect(s.allDone).toBe(false);
    expect(s.nextId).toBe("water-into-wine");
    const html = renderToStaticMarkup(createElement(HomeFirstVisitHero));
    expect(html).toContain("Water into Wine");
    expect(html).toContain("Seven short painted scenes, about 15 minutes");
    // Barry, Dec 21, 2026 (10:13 PM): Home story taps open the words in the chapter reader, with Back to Home.
    expect(html).not.toContain('href="/meet-jesus');
    expect(html).toContain('href="/book/john/2?from=home#v1"');
    const strip = renderToStaticMarkup(createElement(HomePaintingStrip));
    expect(strip.indexOf("home-strip-water-into-wine")).toBeLessThan(strip.indexOf("home-strip-the-woman-at-the-well"));
  });

  it("partly done: leads with the next unfinished scene in rail order", () => {
    const s = meetJesusHomeState({ listening: listened(IDS.slice(0, 3)) });
    expect(s.doneCount).toBe(3);
    expect(s.nextId).toBe("the-good-shepherd");
    // Out-of-order finishes still lead with the earliest unfinished one.
    const gap = meetJesusHomeState({ listening: listened(["water-into-wine", "the-good-shepherd"]) });
    expect(gap.nextId).toBe("the-woman-at-the-well");
  });

  it("counts every existing completion route: listening, Finish/album, chapter reading, chapter narration, rail tap-through", () => {
    expect(meetJesusDoneIds({ listening: listened(["water-into-wine"]) })).toEqual(["water-into-wine"]);
    expect(meetJesusDoneIds({ collection: { completedSceneIds: ["the-woman-at-the-well"] } })).toEqual([
      "the-woman-at-the-well",
    ]);
    expect(meetJesusDoneIds({ collection: { completedChapterKeys: ["john:6"] } })).toEqual([
      "feeding-the-five-thousand",
    ]);
    expect(meetJesusDoneIds({ listening: listened(["chapter:john-10"]) })).toEqual(["the-good-shepherd"]);
    expect(meetJesusDoneIds({ rail: { passed: ["jesus-washes-feet"] } })).toEqual(["jesus-washes-feet"]);
    // Partly heard narration is not finished.
    expect(meetJesusDoneIds({ listening: { scenes: { "water-into-wine": { seconds: 20, completed: false } } } })).toEqual([]);
  });

  it("all done by any mix of routes: allDone, no next scene", () => {
    const mixed = meetJesusHomeState({
      listening: listened(["water-into-wine", "the-crucifixion"]),
      collection: { completedSceneIds: ["the-woman-at-the-well"], completedChapterKeys: ["john:6", "john:10"] },
      rail: { passed: ["jesus-washes-feet", "the-empty-tomb"] },
    });
    expect(mixed.allDone).toBe(true);
    expect(mixed.nextId).toBeNull();
    expect(meetJesusHomeState({ listening: listened(IDS) }).allDone).toBe(true);
    expect(meetJesusHomeState({ collection: { completedSceneIds: IDS } }).allDone).toBe(true);
  });

  it("bad stored data never throws", () => {
    expect(meetJesusHomeState({ listening: "junk", collection: 5, rail: [] }).untouched).toBe(true);
  });

  it("pre-paint boot script agrees with the TypeScript rule", () => {
    const run = (store: Record<string, string>, pathname = "/") => {
      let attr: string | null = null;
      const ctx = {
        location: { pathname },
        localStorage: { getItem: (k: string) => store[k] ?? null },
        document: { documentElement: { setAttribute: (_k: string, v: string) => (attr = v) } },
      };
      vm.runInNewContext(meetJesusBootScript(), ctx);
      return attr;
    };
    expect(run({})).toBeNull();
    expect(run({ "pba.listening.v1": JSON.stringify(listened(IDS.slice(0, 6))) })).toBeNull();
    expect(run({ "pba.listening.v1": JSON.stringify(listened(IDS)) })).toBe("done");
    expect(run({ "pba.collection.v1": JSON.stringify({ completedSceneIds: IDS }) })).toBe("done");
    expect(
      run({ "pba.collection.v1": JSON.stringify({ completedChapterKeys: IDS.map((id) => "john:" + MEET_JESUS_SCENE_CHAPTERS[id]) }) }),
    ).toBe("done");
    expect(run({ "pba.meetJesus.v1": JSON.stringify({ passed: IDS }) })).toBe("done");
    expect(run({ "pba.listening.v1": "not json" })).toBeNull();
    expect(run({ "pba.listening.v1": JSON.stringify(listened(IDS)) }, "/plans")).toBeNull();
  });

  it("Home hides the finished block with nothing in its place, and keeps a way back via Reading plans", () => {
    const phone = src("src/components/HomeStoryFocus.tsx");
    expect(phone).toContain("meetJesusDone || inPlaylist ? null : (");
    const cc = src("src/components/HomeCommandCenter.tsx");
    // Dec 29 left-bar build (Barry approved): on wide screens the finished Meet Jesus state keeps the
    // painting column and shows the Empty Tomb, so the story column renders whenever a stage scene exists.
    // Phones still hide the finished block (asserted on HomeStoryFocus above).
    expect(cc).toContain(") : stageScene ? (");
    expect(cc).toContain("is-meet-jesus-done");
    expect(src("src/components/HomeFirstVisitHero.tsx")).toContain("if (mj.allDone) return null;");
    expect(src("src/components/HomePaintingStrip.tsx")).toContain("mj.allDone) return null;");
    expect(src("src/app/phone-production-scope.css")).toContain('html[data-mj-home="done"] .home-hero');
    expect(src("src/app/layout.tsx")).toContain("meetJesusBootScript()");
    expect(src("src/components/plans/PlanList.tsx")).toContain('data-testid="plans-meet-jesus"');
    expect(src("src/app/scene/[id]/page.tsx")).toContain("<MeetJesusRailProgress sceneId={id} />");
  });
});
