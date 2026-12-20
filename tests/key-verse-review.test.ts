import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { getTopicDetail } from "@/lib/topics/naves";
import { isExcludedKeyVerse, keyVerseContextNote } from "@/lib/topics/keyVerseReview";
import { FeelingFinder } from "@/components/feelingFinder/FeelingFinder";
import { buildFeelingFinderData } from "@/lib/feelingFinder/server";

type Ref = { b: string; c: number; vs?: number; ve?: number };
const has = (refs: Array<{ ref: Ref }>, b: string, c: number, v: number) =>
  refs.some((x) => x.ref.b === b && x.ref.c === c && (x.ref.vs ?? 1) <= v && (x.ref.ve ?? x.ref.vs ?? 999) >= v);
const top = (slug: string) => getTopicDetail(slug)?.topLayer?.refs ?? [];

describe("Pastoral SME proof-text exclusions", () => {
  it("Ecclesiastes 7:17 is absent from Key verses on suicide-related topics", () => {
    for (const slug of ["taking-your-own-life", "early-death", "euthanasia"]) {
      const d = getTopicDetail(slug);
      expect(d, slug).not.toBeNull();
      expect(has(top(slug), "ecclesiastes", 7, 17), slug).toBe(false);
    }
    expect(isExcludedKeyVerse("suicide", { b: "ecclesiastes", c: 7, vs: 17 })).toBe(true);
  });

  it("/topics/taking-your-own-life is a crisis topic with pastoral comfort verses", () => {
    const d = getTopicDetail("taking-your-own-life");
    expect(d?.crisis).toBe(true);
    expect(d?.locked).toBe(true);
    const page = readFileSync("src/app/topics/[slug]/page.tsx", "utf8");
    expect(page.indexOf('data-testid="topic-crisis"')).toBeLessThan(page.indexOf("<h1"));
  });

  it("1 Corinthians 3:17 is absent from Key verses on body-weight / health topics", () => {
    for (const slug of ["being-overweight", "being-fat", "blood-pressure", "body", "body-is-a-temple", "being-healthy"]) {
      expect(has(top(slug), "1-corinthians", 3, 17), slug).toBe(false);
    }
    expect(isExcludedKeyVerse("self-harm", { b: "1-corinthians", c: 3, vs: 16, ve: 17 })).toBe(true);
  });

  it("Isaiah 53:5 is absent from Key verses on literal medical topics but kept on atonement", () => {
    for (const slug of ["allergies", "faith-healing", "being-sick", "sickness", "healing-the-sick"]) {
      expect(has(top(slug), "isaiah", 53, 5), slug).toBe(false);
    }
    expect(isExcludedKeyVerse("atonement", { b: "isaiah", c: 53, vs: 5 })).toBe(false);
    expect(keyVerseContextNote("atonement", { b: "isaiah", c: 53, vs: 5 })).toBeTruthy();
  });
});

describe("Plain-English context notes on Key verses", () => {
  const cases: Array<[string, string, number, number, string]> = [
    ["jeremiah", "jeremiah", 29, 11, "Spoken to ancient Israelite exiles in Babylon"],
    ["philippians", "philippians", 4, 13, "Paul wrote this about finding strength in Christ"],
    ["matthew", "matthew", 7, 1, "Jesus is warning against harsh, hypocritical judgment"],
    ["romans", "romans", 8, 28, "God can bring real good even through hardship"],
    ["psalms", "psalms", 37, 4, "Finding joy in God gradually shapes our desires"],
    ["mark", "mark", 11, 24, "Read alongside 1 John 5:14"],
    ["matthew", "matthew", 21, 22, "Read alongside 1 John 5:14"],
    ["2-chronicles", "2-chronicles", 7, 14, "Spoken to ancient Israel at the dedication of the Temple"],
    ["matthew", "matthew", 18, 20, "Jesus said this while teaching people how to work through conflict"],
    ["jeremiah", "jeremiah", 33, 3, "Spoken to Jeremiah while he was in prison"],
  ];
  const topics = ["answered-prayer", "achievement", "future", "hope-for-the-future", "judging-others", "hardship", "delight", "revival", "church-discipline", "guidance", "asking", "prayer-requests", "success", "judgment", "conflict"];

  it("each of the 10 reviewed verses carries its note wherever it appears in Key verses", () => {
    for (const [b, , c, v, text] of cases) {
      const note = keyVerseContextNote("anything", { b, c, vs: v });
      expect(note, b + " " + c + ":" + v).toContain(text);
    }
    let seen = 0;
    for (const slug of topics) {
      const d = getTopicDetail(slug);
      if (d?.topLayer?.kind !== "openbible") continue;
      for (const ref of d.topLayer.refs) {
        const match = cases.find(([, b, c, v]) => has([ref], b, c, v));
        if (match) {
          seen++;
          expect(ref.contextNote, slug + " " + ref.label).toContain(match[4]);
        }
      }
    }
    expect(seen).toBeGreaterThan(3);
  });

  it("answered-prayer or achievement shows a context note", () => {
    const notes = [...top("answered-prayer"), ...top("achievement")].map((r) => r.contextNote).filter(Boolean);
    expect(notes.length).toBeGreaterThan(0);
  });

  it("the 5 clean verses carry no extra note", () => {
    for (const [b, c, v] of [["proverbs", 3, 5], ["isaiah", 41, 10], ["joshua", 1, 9], ["1-john", 5, 14], ["habakkuk", 1, 5]] as Array<[string, number, number]>) {
      expect(keyVerseContextNote("anything", { b, c, vs: v }), b).toBeUndefined();
    }
  });
});

describe("Mobile subject search loading indicator", () => {
  it("component and CSS include a calm pulsing indicator that respects reduced motion", () => {
    const src = readFileSync("src/components/feelingFinder/FeelingFinder.tsx", "utf8");
    expect(src).toContain('data-testid="ff-subject-loading"');
    expect(src).toContain("ff-loading-dot");
    expect(src).toMatch(/subjectSearching \? \(/);
    const css = readFileSync("src/app/on-your-mind.css", "utf8");
    expect(css).toContain("ff-loading-pulse");
    expect(css).toContain("prefers-reduced-motion: reduce");
    const data = buildFeelingFinderData();
    const html = renderToStaticMarkup(createElement(FeelingFinder, { states: data.states, crisisPassages: data.crisisPassages, crisisBridge: data.crisisBridge }));
    expect(html).not.toContain("ff-subject-loading"); // hidden until a search is in flight
  });
});
