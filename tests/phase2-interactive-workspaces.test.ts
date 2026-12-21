import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import QuizzesPage from "@/app/quizzes/page";
import TopicsIndexPage from "@/app/topics/page";
import TopicPage from "@/app/topics/[slug]/page";
import { BibleTimelineView } from "@/components/timeline/BibleTimelineView";
import { getChapterContext } from "@/lib/scripture/chapterContext";

const root = path.resolve(__dirname, "..");

describe("Phase 2 Interactive Master-Detail Workspaces (B5–B7)", () => {
  it("B5: /maps renders a live master-detail workspace with rail and live map host", () => {
    const src = fs.readFileSync(path.join(root, "src/app/maps/MapsStandalone.tsx"), "utf8");
    expect(src).toContain('data-testid="maps-rail"');
    expect(src).toContain('data-testid="maps-live-stage"');
    expect(src).toContain("<MapPanel");
    expect(src).toContain("pickDefaultMap");
    // The wide workspace itself never opens the popup; AlbumMapPopup belongs only to the restored
    // production phone list (< 1200px, Barry Dec 21, 2026).
    const workspace = src.slice(src.indexOf("function MapsWorkspace"), src.indexOf("function MapsPhoneList"));
    expect(workspace).not.toContain("AlbumMapPopup");
    expect(src).toContain("phone-prod-only maps-phone-prod");
  });

  it("B6: /quizzes renders a live quiz runner right in the workspace", () => {
    const html = renderToStaticMarkup(createElement(QuizzesPage));
    expect(html).toContain('data-testid="quizzes-workspace"');
    expect(html).toContain('data-testid="quizzes-rail"');
    expect(html).toContain('data-testid="quizzes-live-stage"');
    expect(html).toContain('data-testid="quiz-live-runner"');
    expect(html).toContain('data-testid="quiz-hub-card-genesis"');
  });

  it("B7: /timeline renders an interactive era rail driving the live era stage", () => {
    const html = renderToStaticMarkup(createElement(BibleTimelineView));
    expect(html).toContain('data-testid="timeline-workspace"');
    expect(html).toContain('data-testid="timeline-era-rail"');
    expect(html).toContain('data-testid="timeline-live-stage"');
    expect(html).toContain('data-testid="timeline-era-books"');
  });

  it("B7: /topics renders a live 3-pane Subject Guide with full-chapter context and strict branding", async () => {
    const el = await TopicsIndexPage({ searchParams: Promise.resolve({}) });
    const html = renderToStaticMarkup(el as React.ReactElement);
    expect(html).toContain('data-testid="topics-workspace"');
    expect(html).toContain('data-testid="topics-rail"');
    expect(html).toContain('data-testid="topics-chapter-context"');
    expect(html).toContain('data-testid="topics-chapter-verses"');
    // "Open in Emmaus" badges belong only to the restored production phone Subject Guide (< 1200px).
    const wideStart = html.indexOf("topics-wide-dash");
    expect(wideStart).toBeGreaterThan(0);
    expect(html.slice(wideStart)).not.toContain("Open in Emmaus");
    const footerStart = html.indexOf('data-testid="topic-attribution"');
    expect(footerStart).toBeGreaterThan(0);
    const before = html.slice(0, footerStart);
    expect(before).not.toMatch(/Nave/);
    expect(before).not.toMatch(/OpenBible/);
    expect(before).not.toMatch(/BibleData/);
  });

  it("B7: /topics/suicide keeps the 988/911 crisis card before the heading", async () => {
    const el = await TopicPage({ params: Promise.resolve({ slug: "suicide" }) });
    const html = renderToStaticMarkup(el as React.ReactElement);
    expect(html).toContain('data-testid="topic-crisis"');
    expect(html).toContain("988");
    expect(html.indexOf('data-testid="topic-crisis"')).toBeLessThan(html.indexOf("<h1"));
  });

  it("getChapterContext returns full official BSB chapters across OT and NT", () => {
    const rom8 = getChapterContext("romans", 8);
    expect(rom8).not.toBeNull();
    expect(rom8!.bookName).toBe("Romans");
    expect(rom8!.verses.length).toBeGreaterThanOrEqual(38);
    const gen1 = getChapterContext("genesis", 1);
    expect(gen1).not.toBeNull();
    expect(gen1!.verses.length).toBe(31);
  });
});
