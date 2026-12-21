import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  formatNavesRef,
  getNavesMeta,
  getQuestionsByTopic,
  getTopicDetail,
  getTopicStudyBundle,
  searchTopics,
} from "@/lib/topics/naves";
import { keywordSearch } from "@/lib/verseJumpSearch";
import { getTriviaSet, triviaSlugs } from "@/lib/trivia";
import { detectCrisis } from "@/lib/feelingFinder/crisis";
import { respondToFeelingInput } from "@/lib/feelingFinder/match";
import { buildFeelingFinderData } from "@/lib/feelingFinder/server";
import { FeelingFinder } from "@/components/feelingFinder/FeelingFinder";
import { BOOKS } from "@/lib/bible/books";
import { jumpBooks } from "@/lib/verseJump";
import { builtBookSlugs } from "@/lib/bookSwitcher";

/** Single-verse labels whose bundled BSB text is empty because the verse is not in the earliest manuscripts. */
const OMITTED_IN_BSB = new Set([
  "Matthew 17:21", "Matthew 18:11", "Matthew 23:14", "Mark 7:16", "Mark 9:44", "Mark 9:46", "Mark 11:26", "Mark 15:28",
  "Luke 17:36", "Luke 23:17", "John 5:4", "Acts 8:37", "Acts 15:34", "Acts 24:7", "Acts 28:29", "Romans 16:24",
]);

describe("Nave's Topical Bible dataset & reference parsing", () => {
  it("loads the full normalized public-domain dataset with attribution", () => {
    const meta = getNavesMeta();
    expect(meta.source).toContain("Nave's Topical Bible");
    expect(meta.source).toContain("Public Domain");
    expect(meta.topicCount).toBeGreaterThan(5000);
    expect(meta.subtopicCount).toBeGreaterThan(20000);
    expect(meta.mappedRefCount).toBeGreaterThan(65000);
  });

  it("formats single-verse, verse-range, whole-chapter, and single-chapter book refs cleanly", () => {
    const books = new Map(jumpBooks(builtBookSlugs()).map((b) => [b.slug, b]));
    expect(formatNavesRef({ b: "genesis", c: 45, vs: 5, ve: 15 }, books.get("genesis"))).toBe("Genesis 45:5–15");
    expect(formatNavesRef({ b: "john", c: 3, vs: 16 }, books.get("john"))).toBe("John 3:16");
    expect(formatNavesRef({ b: "psalms", c: 23 }, books.get("psalms"))).toBe("Psalms 23");
    expect(formatNavesRef({ b: "philemon", c: 1, vs: 10, ve: 18 }, books.get("philemon"))).toBe("Philemon 10–18");
  });

  it("resolves every ref into a /book/ reader link with BSB text now that all 66 books are live", () => {
    const detail = getTopicDetail("forgiveness");
    expect(detail).not.toBeNull();
    expect(detail!.title).toBe("Forgiveness");
    expect(detail!.openBookRefCount).toBeGreaterThan(0);
    // No book is coming soon any more, so nothing should be flagged or routed to the plain /read reader.
    expect(detail!.comingSoonRefCount).toBe(0);

    const allVerses = detail!.subtopics.flatMap((st) => st.refs);
    expect(allVerses.length).toBeGreaterThan(0);
    expect(allVerses.filter((v) => !v.isOpenBook)).toEqual([]);
    for (const v of allVerses) {
      expect(v.href, v.label).toMatch(/^\/book\//);
      // Verses the BSB leaves empty (not in the earliest manuscripts, e.g. Mark 11:26) carry no text; the topic page hides an empty text.
      if (OMITTED_IN_BSB.has(v.label)) expect(v.text, v.label).toBe("");
      else expect(v.text.length, v.label).toBeGreaterThan(10);
    }
  });

  it("follows cross-references cleanly for pointer topics like anxiety and grief", () => {
    const anxiety = getTopicDetail("anxiety");
    expect(anxiety).not.toBeNull();
    expect(anxiety!.refCount).toBeGreaterThan(0);
    expect(anxiety!.subtopics.length).toBeGreaterThan(0);

    const grief = getTopicDetail("grief");
    expect(grief).not.toBeNull();
    expect(grief!.seeAlso.map((s) => s.slug)).toContain("sorrow");
    expect(grief!.seeAlso.map((s) => s.slug)).toContain("afflictions-and-adversities");
  });
});

describe("Nave's topic search & Jump search integration", () => {
  it("finds core subjects and modern everyday aliases", () => {
    for (const term of ["forgiveness", "grief", "prayer", "courage", "faith"]) {
      const hits = searchTopics(term, 5);
      expect(hits.length).toBeGreaterThan(0);
      expect(hits[0]!.slug).toBe(term);
    }
    expect(searchTopics("worry", 5).some((t) => t.slug === "anxiety" || t.slug === "care")).toBe(true);
    expect(searchTopics("grace", 5).some((t) => t.slug === "grace-of-god")).toBe(true);
    expect(searchTopics("gratitude", 5).some((t) => t.slug === "thankfulness")).toBe(true);
  });

  it("surfaces Nave's topic results inside Jump keywordSearch alongside scenes and verses", () => {
    const res = keywordSearch("forgiveness");
    expect(res.topics && res.topics.length).toBeGreaterThan(0);
    expect(res.topics![0]!.slug).toBe("forgiveness");
    expect(res.topics![0]!.href).toBe("/topics/forgiveness");

    const courageRes = keywordSearch("courage");
    expect(courageRes.topics?.some((t) => t.slug === "courage")).toBe(true);
  });
});

describe("Question-bank topic tags & Emmaus Pro subject query foundation", () => {
  it("tags every main and checkpoint trivia question with valid Nave's topic slugs", () => {
    let totalQuestions = 0;
    for (const slug of triviaSlugs()) {
      const set = getTriviaSet(slug);
      expect(set).toBeDefined();
      for (const q of set!.questions) {
        expect(Array.isArray(q.topics)).toBe(true);
        expect(q.topics!.length).toBeGreaterThanOrEqual(1);
        for (const t of q.topics!) {
          expect(getTopicDetail(t, { maxTotalRefs: 4 })).not.toBeNull();
        }
        totalQuestions++;
      }
      for (const cp of set!.checkpoints ?? []) {
        for (const q of cp.questions) {
          expect(Array.isArray(q.topics)).toBe(true);
          expect(q.topics!.length).toBeGreaterThanOrEqual(1);
          totalQuestions++;
        }
      }
    }
    expect(totalQuestions).toBeGreaterThanOrEqual(350);
  });

  it("queries both verses and quiz questions by subject for Emmaus Pro", () => {
    const faithQs = getQuestionsByTopic("faith");
    expect(faithQs.length).toBeGreaterThan(0);
    expect(faithQs[0]!.proof.quote.length).toBeGreaterThan(5);

    const bundle = getTopicStudyBundle("prayer");
    expect(bundle).not.toBeNull();
    expect(bundle!.topic.subtopics.length).toBeGreaterThan(0);
    expect(bundle!.questions.length).toBeGreaterThan(0);
  });

  it("keeps every canonical book in BOOKS mapped cleanly", () => {
    expect(BOOKS.length).toBe(66);
  });
});

describe("Feeling-finder subject integration & 988/911 crisis-handler priority", () => {
  it("renders the Nave's subject browser section on /on-your-mind", () => {
    const data = buildFeelingFinderData();
    const html = renderToStaticMarkup(
      createElement(FeelingFinder, {
        states: data.states,
        crisisPassages: data.crisisPassages,
        crisisBridge: data.crisisBridge,
      }),
    );
    expect(html).toContain("or search any Bible subject");
    expect(html).toContain("ff-tab-subjects");
    expect(html).toContain('data-testid="ff-tab-feelings"');
  });

  it("keeps 988/911 crisis detection at highest priority over any topic/subject lookup", () => {
    const crisisInputs = [
      "I want to kill myself",
      "thinking about suicide",
      "I want to end my life",
      "hurt myself tonight",
    ];
    for (const phrase of crisisInputs) {
      expect(detectCrisis(phrase).crisis).toBe(true);
      const res = respondToFeelingInput(phrase);
      expect(res.kind).toBe("crisis");
    }
    // Ordinary subject words must never false-trigger crisis
    for (const safe of ["forgiveness", "grief", "prayer", "courage", "faith", "peace"]) {
      expect(detectCrisis(safe).crisis).toBe(false);
    }
  });
});
