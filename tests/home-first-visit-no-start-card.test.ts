import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { resolveContinueChoice, v1SceneSummaries } from "@/lib/continueProgress";
import { homeTopState } from "@/lib/homeContinue";
import { HomeStoryFocus } from "@/components/HomeStoryFocus";
import { ContinueCard } from "@/components/ContinueCard";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");
const scenes = v1SceneSummaries();
const fallback = scenes[0]!;
const renderHome = () => renderToStaticMarkup(createElement(HomeStoryFocus, null));

describe("Home first visit: no competing Genesis Start here card (Barry, Dec 19, 2026)", () => {
  it("server-renders Home for a first-time visitor without the Genesis Start here card or a Begin with Genesis CTA", () => {
    const html = renderHome();
    expect(html).toContain('data-testid="home-hero"');
    expect(html).toContain('data-testid="home-painting-strip"');
    expect(html).toContain('data-testid="home-quick-links"');
    expect(html).toContain('data-testid="home-votd"');
    expect(html).toContain('data-testid="home-dashboard"');
    // useContinueChoice starts as "start" on the server and first paint, so nothing flashes before hydration.
    expect(html).toContain('data-top-state="start"');
    expect(html).not.toContain('data-testid="continue-card"');
    expect(html).not.toContain('data-testid="home-continue"');
    expect(html).not.toMatch(/Start here/i);
    expect(html).not.toContain("Day One: Light Shines");
    expect(html).not.toContain('data-testid="home-start-the-story"');
    expect(html).not.toContain("Begin with Genesis");
  });

  it("hides both the Start card and the active-book start CTA while the continue choice is start", () => {
    const focus = src("src/components/HomeStoryFocus.tsx");
    expect(focus).toMatch(
      /planActive \? \(\s*<div className="home-continue" data-testid="home-today">\s*<TodayReadingCard \/>\s*<\/div>\s*\) : continueChoice\.kind === "start" \? \([\s\S]*?data-testid="home-hero"[\s\S]*?\) : book\.firstScene \? \(/,
    );
    // The start guard comes before the firstScene and home-active-head branches.
    const guard = focus.indexOf('continueChoice.kind === "start" ? (');
    expect(guard).toBeGreaterThan(-1);
    expect(guard).toBeLessThan(focus.indexOf("book.firstScene ? ("));
    expect(guard).toBeLessThan(focus.indexOf('className="home-active-head"'));
  });

  it("returning reader with saved progress: the continue choice is not start, so the Continue card slot renders", () => {
    const resumed = resolveContinueChoice({
      scenes,
      completedSceneIds: ["creation-light"],
      last: { sceneId: "abram-called", at: Date.now(), verse: 4 },
      lastSceneId: "abram-called",
    });
    expect(resumed.kind).toBe("continue");
    expect(homeTopState({ planActive: false, choiceKind: resumed.kind })).toBe("continue");

    const between = resolveContinueChoice({ scenes, completedSceneIds: ["creation-light"] });
    expect(between.kind).toBe("up-next");

    // Chapter-only readers (e.g. /book/john/3) save an empty sceneId with an href; still "continue".
    const chapter = resolveContinueChoice({ last: { sceneId: "", at: 1, verse: 6, href: "/book/john/3#v6" } });
    expect(chapter.kind).toBe("continue");

    const focus = src("src/components/HomeStoryFocus.tsx");
    expect(focus).toMatch(/book\.firstScene \? \(\s*<div className="home-continue" data-testid="home-continue">\s*<HomeContinueCard fallback=\{book\.firstScene\} \/>/);
  });

  it("reader on a reading plan still gets Today's reading, whatever the continue choice", () => {
    for (const kind of ["start", "continue", "up-next", "finished"] as const) {
      expect(homeTopState({ planActive: true, choiceKind: kind })).toBe("plan");
    }
    const focus = src("src/components/HomeStoryFocus.tsx");
    expect(focus).toMatch(/\{planActive \? \(\s*<div className="home-continue" data-testid="home-today">/);
  });

  it("leaves the Genesis book hub's own Start here card alone", () => {
    const hub = src("src/components/book/BookHubClient.tsx");
    expect(hub).toContain("<ContinueCard");
    const html = renderToStaticMarkup(createElement(ContinueCard, { fallback }));
    expect(html).toContain('data-continue-kind="start"');
    expect(html).toContain("Start here");
  });
});
