import { describe, expect, it } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { buildChapterStudyData } from "@/lib/chapterStudyData";
import { inlineSceneHeadings } from "@/lib/inlineSceneHeadings";
import { ChapterStudyWorkspace } from "@/components/ChapterStudyWorkspace";
import { HomeCommandCenter } from "@/components/HomeCommandCenter";
import { resolveActiveBook } from "@/lib/activeBook";

describe("Phase 1 Interactive Dashboard Redesign (B1–B4, B8–B12)", () => {
  it("assembles live study data for Genesis 1 (scenes, map, people without narrator, history, quiz)", () => {
    const scenes = inlineSceneHeadings("genesis", 1, 31);
    const data = buildChapterStudyData({
      slug: "genesis",
      bookName: "Genesis",
      chapter: 1,
      lastChapter: 50,
      baseHref: "/book/genesis",
      fromSuffix: "",
      hasAudio: true,
      textOnly: false,
      hasBookHub: true,
      scenes,
    });

    expect(data.scenes.length).toBeGreaterThan(0);
    expect(data.map).toBeDefined();
    expect(data.people.length).toBeGreaterThan(0);
    // Narrator rule: never include char-narrator or Narrator in People
    expect(data.people.some((p) => p.id.includes("narrator") || p.name.toLowerCase() === "narrator")).toBe(false);
    expect(data.history.length).toBeGreaterThan(0);
    expect(data.quizQuestions.length).toBeGreaterThan(0);
  });

  it("assembles full live companion data for text-only Romans 8 (no empty dead-end rail)", () => {
    const data = buildChapterStudyData({
      slug: "romans",
      bookName: "Romans",
      chapter: 8,
      lastChapter: 16,
      baseHref: "/book/romans",
      fromSuffix: "",
      hasAudio: false,
      textOnly: true,
      hasBookHub: true,
      scenes: [],
    });

    expect(data.map).toBeDefined();
    expect(data.people.length).toBeGreaterThan(0);
    expect(data.people.some((p) => p.id.includes("narrator") || p.name.toLowerCase() === "narrator")).toBe(false);
    expect(data.history.length).toBeGreaterThan(0);
    expect(data.quizQuestions.length).toBeGreaterThan(0);
  });

  it("renders ChapterStudyWorkspace with all 5 Companion tabs, Focus toggle, and Phone bottom bar", () => {
    const scenes = inlineSceneHeadings("genesis", 1, 31);
    const data = buildChapterStudyData({
      slug: "genesis",
      bookName: "Genesis",
      chapter: 1,
      lastChapter: 50,
      baseHref: "/book/genesis",
      fromSuffix: "",
      hasAudio: true,
      textOnly: false,
      hasBookHub: true,
      scenes,
    });

    const html = renderToStaticMarkup(
      React.createElement(ChapterStudyWorkspace, {
        data,
        back: React.createElement("a", { href: "/book/genesis", className: "back-btn" }, "Genesis"),
        children: React.createElement("p", null, "In the beginning"),
      }),
    );

    expect(html).toContain('data-testid="study-topbar"');
    expect(html).toContain('data-testid="chapter-focus-toggle"');
    expect(html).toContain('data-testid="study-tab-art"');
    expect(html).toContain('data-testid="study-tab-map"');
    expect(html).toContain('data-testid="study-tab-people"');
    expect(html).toContain('data-testid="study-tab-history"');
    expect(html).toContain('data-testid="study-tab-quiz"');
    expect(html).toContain('data-testid="phone-companion-bar"');
  });

  it("renders HomeCommandCenter with painted story switcher, 66-book picker, and interactive feelings preview", () => {
    const html = renderToStaticMarkup(
      React.createElement(HomeCommandCenter, { book: resolveActiveBook({}) }),
    );
    expect(html).toContain('data-testid="home-command-center"');
    expect(html).toContain('data-testid="home-painting-strip"');
    expect(html).toContain('data-testid="home-book-picker"');
    expect(html).toContain('data-testid="home-book-filter"');
    expect(html).toContain('data-testid="home-feeling-preview"');
    // Dec 29 left-bar build (Barry approved): the wide Home Explore row is replaced by the left bar
    // and the mode-aware band, so Home now renders the wide start card and band instead of quick links.
    expect(html).toContain('data-testid="home-start-new"');
    expect(html).toContain('hw-band');
  });
});
