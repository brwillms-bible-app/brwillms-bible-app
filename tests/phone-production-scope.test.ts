import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "..");
const read = (p: string) => fs.readFileSync(path.join(root, p), "utf8");

describe("Phone production scope (Barry, Dec 21, 2026: only wide and ultra-wide formats change for now)", () => {
  const css = read("src/app/phone-production-scope.css");

  it("loads after the dashboard CSS so the phone scope wins", () => {
    const layout = read("src/app/layout.tsx");
    expect(layout.indexOf('import "./phone-production-scope.css"')).toBeGreaterThan(
      layout.indexOf('import "./dashboard-redesign.css"'),
    );
  });

  it("hides dashboard wrappers below 1200px and production phone copies at >= 1200px", () => {
    expect(css).toMatch(/\.wide-dash-only,\s*\.walking-label-wide \{\s*display: none !important;/);
    const wide = css.slice(css.indexOf("@media (min-width: 1200px)"));
    expect(wide).toContain(".phone-prod-only");
    expect(wide).toContain(".home-phone-prod");
    const narrow = css.slice(css.indexOf("@media (max-width: 1199px)"));
    expect(narrow).toContain(".home-wide-dash");
  });

  it("removes the phone study companion tabs and restores the production phone header below 1200px", () => {
    const narrow = css.slice(css.indexOf("@media (max-width: 1199px)"));
    expect(narrow).toContain(".b3-phone-bar");
    expect(narrow).toContain(".topbar .logo-tagline");
  });

  it("pairs a production phone copy with the wide dashboard on Home, Maps, Quizzes, Timeline and Subject Guide", () => {
    const home = read("src/components/HomeStoryFocus.tsx");
    expect(home).toContain("home-phone-prod");
    expect(home).toContain("<HomeFirstVisitHero />");
    // Barry, Dec 21, 2026: Home shows one story card, no painted-scenes row.
    expect(home).not.toContain("<HomePaintingStrip />");
    expect(home).toContain("home-wide-dash");
    expect(home).toContain("<HomeCommandCenter");

    const maps = read("src/app/maps/MapsStandalone.tsx");
    expect(maps).toContain("maps-phone-prod");
    expect(maps).toContain("maps-wide-dash");

    const quizzes = read("src/app/quizzes/page.tsx");
    expect(quizzes).toContain("quizzes-phone-prod");
    expect(quizzes).toContain("quizzes-wide-dash");

    const timeline = read("src/components/timeline/BibleTimelineView.tsx");
    expect(timeline).toContain("timeline-phone-prod");
    expect(timeline).toContain("timeline-wide-dash");

    for (const f of ["src/app/topics/page.tsx", "src/app/topics/[slug]/page.tsx"]) {
      const topics = read(f);
      expect(topics).toContain("topics-phone-prod");
      expect(topics).toContain("<TopicProductionBody topic={topic} />");
      expect(topics).toContain("topics-wide-dash");
    }
  });

  it("restores production phone Jump icon, Scripture colors and fixed reader below 1200px", () => {
    const narrow = css.slice(css.indexOf("Production fidelity below 1200px"));
    expect(narrow).toContain(".topbar .verse-jump-trigger span");
    expect(narrow).toContain("--lord: #1d4ed8 !important;");
    expect(narrow).toContain("display: contents !important;");
    expect(narrow).toContain('.chapter-page[data-reader="fixed"]');
  });

  it("keeps the art and portrait fixes independent of screen size", () => {
    const chapter = read("src/app/book/[slug]/[chapter]/page.tsx");
    expect(chapter).toContain("chapterStudyScenes");
    expect(chapter).toContain("chapterHasBuiltScene");
  });
});
