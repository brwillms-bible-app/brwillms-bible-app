import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import QuizzesPage from "@/app/quizzes/page";
import CollectionPage from "@/app/collection/page";
import { HomeQuickLinks } from "@/components/HomeQuickLinks";
import { listBookSlugs } from "@/lib/books";
import { listQuizHubEntries, quizHubScoreLine } from "@/lib/quizHub";
import { getTriviaSet, triviaSlugs } from "@/lib/trivia";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("/quizzes hub", () => {
  const html = renderToStaticMarkup(createElement(QuizzesPage));

  it("lists exactly the quizzes that exist, each linking to /trivia/<slug>", () => {
    const available = new Set(listBookSlugs());
    const existing = triviaSlugs().filter((slug) => available.has(slug) && (getTriviaSet(slug)?.questions.length ?? 0) > 0);
    expect(existing.sort()).toEqual(["1-chronicles","1-corinthians","1-john","1-kings","1-peter","1-samuel","1-thessalonians","1-timothy","2-chronicles","2-corinthians","2-john","2-kings","2-peter","2-samuel","2-thessalonians","2-timothy","3-john","acts","amos","colossians","daniel","deuteronomy","ecclesiastes","ephesians","esther","exodus","ezekiel","ezra","galatians","genesis","habakkuk","haggai","hebrews","hosea","isaiah","james","jeremiah","job","joel","john","jonah","joshua","jude","judges","lamentations","leviticus","luke","malachi","mark","matthew","micah","nahum","nehemiah","numbers","obadiah","philemon","philippians","proverbs","psalms","revelation","romans","ruth","song-of-solomon","titus","zechariah","zephaniah"]);
    // The production phone hub (< 1200px) and the wide workspace (>= 1200px) are both in the HTML;
    // each must list every quiz exactly once.
    const phoneHtml = html.slice(html.indexOf("quizzes-phone-prod"), html.indexOf("quizzes-wide-dash"));
    const wideHtml = html.slice(html.indexOf("quizzes-wide-dash"));
    const listed = [...phoneHtml.matchAll(/data-testid="quiz-hub-card-([a-z0-9-]+)"/g)].map((m) => m[1]).sort();
    const listedWide = [...wideHtml.matchAll(/data-testid="quiz-hub-card-([a-z0-9-]+)"/g)].map((m) => m[1]).sort();
    expect(listedWide).toEqual(existing.sort());
    expect(listed).toEqual(existing.sort());
    expect(listQuizHubEntries().map((q) => q.slug).sort()).toEqual(existing.sort());
    for (const slug of existing) {
      expect(html).toContain(`href="/trivia/${slug}"`);
      expect(html).toContain(`${getTriviaSet(slug)!.questions.length} questions`);
    }
    // Books in the app's book order.
    expect(listQuizHubEntries().length).toBe(66);
    expect(listQuizHubEntries()[0].book).toBe("Genesis");
    expect(listQuizHubEntries()[listQuizHubEntries().length - 1].book).toBe("Revelation");
  });

  it("has no stale coming-soon copy", () => {
    expect(html).not.toMatch(/coming soon/i);
    expect(src("src/app/quizzes/page.tsx")).not.toMatch(/coming soon/i);
    expect(src("src/app/quizzes/page.tsx")).not.toContain("SCOPE_LABEL");
  });

  it("is titled Quizzes and says more books' quizzes are on the way", () => {
    expect(html).toContain(">Quizzes<");
    expect(html).toContain("More books’ quizzes are on the way.");
  });

  it("shows the reader's own results from this device's trivia record", () => {
    expect(quizHubScoreLine(undefined)).toBe("Not taken yet");
    expect(quizHubScoreLine({ before: { score: 9, total: 15, at: 1 } })).toBe("Before reading: 9 of 15");
    expect(
      quizHubScoreLine({
        before: { score: 9, total: 15, at: 1 },
        after: { best: { score: 14, total: 15, at: 2 }, last: { score: 12, total: 15, at: 3 }, attempts: 2 },
      }),
    ).toBe("Before reading: 9 of 15 · Best after reading: 14 of 15");
  });
});

describe("links to /quizzes", () => {
  const home = renderToStaticMarkup(createElement(HomeQuickLinks));

  it("Home quick chips include Quizzes once the visitor has finished a scene (hidden on visit #1)", () => {
    // Server render is the fresh-visit state: visit #1 hides the empty-room chips (onboarding, Dec 18 2026).
    expect(home).not.toMatch(/href="\/quizzes"/);
    // H4 (council review, Dec 21, 2026): the phone Home Quizzes pill is removed; Quizzes stays linked from My Album.
    expect(src("src/components/HomeQuickLinks.tsx")).not.toMatch(/href="\/quizzes"/);
  });

  it("My Album (/collection) links to Quizzes", () => {
        // The Quizzes link now lives in the album's Sections grid, rendered by the client component.
    const album = src("src/components/collection/CollectionClient.tsx");
    expect(album).toMatch(/<Link[^>]*href="\/quizzes"[^>]*>\s*Quizzes\s*<\/Link>/);
  });

  it("on a fresh install (visit #1) the empty-room chips are hidden and the onward links stay", () => {
    // Onboarding bundle (Dec 18 2026): visit #1 hides My Album, Quizzes and Progress until a scene is finished.
    const labels = [...home.matchAll(/>([^<]+)<\/(?:a|span)>/g)].map((m) => m[1]).filter((t) => t !== "Choose a book");
    expect(labels).toEqual(["Timeline", "Maps", "Browse books", "Reading plans", "What&#x27;s on your mind?"]);
    const links = src("src/components/HomeQuickLinks.tsx");
    for (const chip of ['href="/collection"', 'href="/quizzes"', 'href="/progress"']) expect(links).not.toContain(chip);
  });
});
