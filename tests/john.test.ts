import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import { getScene, maps, objectives } from "@/lib/content";
import { getBookIndex, getRawBookIndex, sceneNavigation, builtScenesInStoryOrder } from "@/lib/books";
import {
  cardForCastPerson,
  cardFrontVisual,
  cardsForBook,
  cardsForScene,
  characterCardsForJourney,
  completeScene,
  isCardUnlockable,
  visibleCardsForBook,
} from "@/lib/cards";
import { albumPortraitCards } from "@/lib/albumMedia";
import { reflectionPromptFor } from "@/lib/reflections";
import {
  BSB_JOHN_CHAPTER_COUNTS,
  bsbBookChapter,
  bsbTextNotes,
  bsbTextNotesForPassage,
  bundledBookBySlug,
  versesForPassageLabel,
} from "@/lib/scripture/bsbGenesis";
import { reconstructBsbText } from "@/lib/speech/segments";
import { PD_TRANSLATION_IDS, pdChapter, versesForTranslation } from "@/lib/scripture/pdGenesis";
import { audioEntries, findAudioEntry, findChapterAudio, staticSpeechFile } from "@/lib/speech/audioMap";
import { ChapterScripture } from "@/components/ChapterScripture";
import { layoutVersesWithSegments } from "@/lib/speech/sync";
import { JESUS_PORTRAIT, JESUS_AVATAR, jesusRunStarts } from "@/lib/speech/jesusMark";
import {
  DIVINE_SPEAKERS,
  johnNarrationScripts,
  narrationScriptSegments,
  speakerSegmentsForChapter,
} from "@/lib/scenes/narrationScripts";
import { JOHN_CARD_IDS, JOHN_SCENE_IDS, JOHN_SCOPE_LABEL, V1_SCENE_IDS, isPlayableSceneInV1Nav, scopeLabelForBook } from "@/lib/v1Scope";
import { knownBooks, resolveActiveBook } from "@/lib/activeBook";
import { formalBookTitle } from "@/lib/carouselLabel";
import { NT_BOOKS } from "@/lib/ntBooks";
import { SyncedSpeechPassage } from "@/components/SyncedSpeechPassage";
import { TradingCard } from "@/components/collection/TradingCard";

const root = path.resolve(__dirname, "..");
const read = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");
const exists = (publicPath: string) => fs.existsSync(path.join(root, "public", publicPath.replace(/^\//, "")));

/** The whole Gospel of John, every verse covered once, in order. */
const SCENES: [string, string][] = [
  ["the-word-became-flesh", "John 1:1-18"],
  ["the-lamb-of-god", "John 1:19-34"],
  ["come-and-see", "John 1:35-51"],
  ["water-into-wine", "John 2:1-12"],
  ["the-temple-courts", "John 2:13-25"],
  ["nicodemus-at-night", "John 3:1-21"],
  ["he-must-increase", "John 3:22-36"],
  ["the-woman-at-the-well", "John 4:1-26"],
  ["fields-ripe-for-harvest", "John 4:27-42"],
  ["the-officials-son", "John 4:43-54"],
  ["the-pool-of-bethesda", "John 5:1-18"],
  ["the-son-gives-life", "John 5:19-47"],
  ["feeding-the-five-thousand", "John 6:1-15"],
  ["walking-on-the-water", "John 6:16-21"],
  ["the-bread-of-life", "John 6:22-40"],
  ["words-of-eternal-life", "John 6:41-71"],
  ["the-feast-of-tabernacles", "John 7:1-24"],
  ["rivers-of-living-water", "John 7:25-52"],
  ["writing-in-the-dust", "John 7:53-8:11"],
  ["the-light-of-the-world", "John 8:12-30"],
  ["the-truth-will-set-you-free", "John 8:31-59"],
  ["the-man-born-blind", "John 9:1-12"],
  ["now-i-see", "John 9:13-41"],
  ["the-good-shepherd", "John 10:1-21"],
  ["the-feast-of-dedication", "John 10:22-42"],
  ["i-am-the-resurrection", "John 11:1-27"],
  ["lazarus-come-out", "John 11:28-44"],
  ["the-plot-to-kill-jesus", "John 11:45-57"],
  ["mary-anoints-jesus", "John 12:1-11"],
  ["the-triumphal-entry", "John 12:12-19"],
  ["the-grain-of-wheat", "John 12:20-36"],
  ["light-has-come", "John 12:37-50"],
  ["jesus-washes-feet", "John 13:1-20"],
  ["and-it-was-night", "John 13:21-38"],
  ["the-way-the-truth-and-the-life", "John 14:1-21"],
  ["another-advocate", "John 14:22-31"],
  ["the-true-vine", "John 15:1-27"],
  ["grief-turned-to-joy", "John 16:1-33"],
  ["the-high-priestly-prayer", "John 17:1-26"],
  ["the-arrest-in-the-garden", "John 18:1-14"],
  ["peter-denies-jesus", "John 18:15-27"],
  ["before-pilate", "John 18:28-40"],
  ["behold-the-man", "John 19:1-16"],
  ["the-crucifixion", "John 19:17-30"],
  ["the-burial", "John 19:31-42"],
  ["the-empty-tomb", "John 20:1-18"],
  ["my-lord-and-my-god", "John 20:19-31"],
  ["breakfast-by-the-sea", "John 21:1-14"],
  ["feed-my-sheep", "John 21:15-25"],
];

describe("John book and scenes", () => {
  it("registers John as a built book hub with 49 scenes in story order", () => {
    const book = getBookIndex("john");
    expect(book?.name).toBe("John");
    expect(book?.intro.testament).toBe("New Testament");
    expect(builtScenesInStoryOrder(book!).map((s) => [s.id, s.reference])).toEqual(SCENES);
    expect([...JOHN_SCENE_IDS]).toEqual(SCENES.map(([id]) => id));
    expect(book!.featuredSceneId).toBe("the-word-became-flesh");
    expect(book!.intro.focus).toMatch(/So that you may believe/);
    expect(book!.periods.map((p) => p.id)).toEqual(["life-of-jesus"]);
  });

  it("covers every verse of John 1–21 exactly once with no gaps or skipped passages", () => {
    const seen: string[] = [];
    for (const [, passage] of SCENES) {
      const m = passage.match(/^John (\d+):(\d+)-(?:(\d+):)?(\d+)$/)!;
      const c1 = Number(m[1]);
      const c2 = m[3] ? Number(m[3]) : c1;
      for (let c = c1; c <= c2; c += 1) {
        const from = c === c1 ? Number(m[2]) : 1;
        const to = c === c2 ? Number(m[4]) : BSB_JOHN_CHAPTER_COUNTS[c as keyof typeof BSB_JOHN_CHAPTER_COUNTS];
        for (let v = from; v <= to; v += 1) seen.push(`${c}:${v}`);
      }
    }
    const expected: string[] = [];
    for (const [ch, count] of Object.entries(BSB_JOHN_CHAPTER_COUNTS)) {
      for (let v = 1; v <= count; v += 1) expected.push(`${ch}:${v}`);
    }
    expect(seen).toEqual(expected);
  });

  it("gives every scene a painted 16:9 film still, the gospels palette, and a reflection", async () => {
    for (const [id, passage] of SCENES) {
      const scene = getScene(id)!;
      expect(scene.book).toBe("John");
      expect(scene.passage).toBe(passage);
      expect(scene.palette).toBe("gospels");
      expect(scene.image).toBe(`/art/john-${id}.webp`);
      expect(exists(scene.image ?? ""), scene.image).toBe(true);
      const meta = await sharp(path.join(root, "public", scene.image ?? "")).metadata();
      expect([meta.width, meta.height]).toEqual([1280, 720]);
      expect(isPlayableSceneInV1Nav({ id })).toBe(true);
      expect(reflectionPromptFor(id)?.prompt.length).toBeGreaterThan(10);
      expect(scene.objectiveId).toBeTruthy();
    }
  });

  it("chains prev/next inside John only, with the John hub", () => {
    expect(sceneNavigation("the-word-became-flesh").prev).toBeUndefined();
    expect(sceneNavigation("the-word-became-flesh").next?.id).toBe("the-lamb-of-god");
    expect(sceneNavigation("words-of-eternal-life").next?.id).toBe("the-feast-of-tabernacles");
    expect(sceneNavigation("feed-my-sheep").next).toBeUndefined();
    expect(sceneNavigation("the-woman-at-the-well").hub?.slug).toBe("john");
    // Genesis is unchanged.
    expect(sceneNavigation("meant-for-good").next).toBeUndefined();
    expect(V1_SCENE_IDS).not.toContain("the-word-became-flesh");
  });
});

describe("John text: word-for-word BSB plus public-domain translations, no stored ESV", () => {
  it("bundles official BSB John 1–21 with exact verse counts", () => {
    for (const [ch, count] of Object.entries(BSB_JOHN_CHAPTER_COUNTS)) {
      expect(bsbBookChapter("John", Number(ch))).toHaveLength(count);
    }
    expect(bsbBookChapter("John", 1)![0].text).toBe(
      "In the beginning was the Word, and the Word was with God, and the Word was God.",
    );
    // John 5:4 is an empty verse in the BSB.
    expect(bsbBookChapter("John", 5)![3]).toEqual({ verse: 4, text: "" });
    expect(versesForPassageLabel("John 4:1-26")).toHaveLength(26);
    expect(bundledBookBySlug("john")?.lastChapter).toBe(21);
    expect(versesForPassageLabel("John 7:53-8:11")).toHaveLength(12);
  });

  it("bundles KJV, WEB, and ASV for John 1–21 and resolves scene passages in each", () => {
    for (const t of PD_TRANSLATION_IDS) {
      for (const [ch, count] of Object.entries(BSB_JOHN_CHAPTER_COUNTS)) {
        expect(pdChapter(t, Number(ch), "John"), `${t} ${ch}`).toHaveLength(count);
      }
      expect(versesForTranslation(t, "John 3:1-21")).toHaveLength(21);
    }
    expect(versesForTranslation("bsb", "John 6:16-21")).toHaveLength(6);
  });

  it("stores no ESV text or ESV audio", () => {
    for (const rel of [
      "src/data/bsb-john.json",
      "src/data/translations/kjv-john.json",
      "src/data/translations/web-john.json",
      "src/data/translations/asv-john.json",
      "src/data/john-segment-audio.json",
      "src/data/john-jesus-audio.json",
    ]) {
      const raw = read(rel);
      expect(raw).not.toMatch(/English Standard Version|Crossway/);
    }
    expect(read("src/data/bsb-john.json")).toContain("bereanbible.com");
    // The old single-voice John 21 test is still ignored by scene pages.
    expect(read("src/app/scene/[id]/page.tsx")).toContain('!foundAudio.entry.id.endsWith("-voice-test")');
  });

  it("opens John chapter pages generically from the bundled-book table", () => {
    const page = read("src/app/book/[slug]/[chapter]/page.tsx");
    expect(page).toContain("bundledBookBySlug");
    expect(page).toContain("speakerSegmentsForChapter(");
    const scenePage = read("src/app/scene/[id]/page.tsx");
    expect(scenePage).toContain("continueChapterCta");
    expect(scenePage).toContain("redLetterSpeakers={DIVINE_SPEAKERS}");
  });
});

describe("Jesus' words: bold blue like the LORD, with a small gold cross and portrait", () => {
  it("treats Jesus as a divine speaker everywhere the LORD is styled", () => {
    expect(DIVINE_SPEAKERS).toEqual(["the_lord", "voice_from_heaven", "jesus", "child_jesus"]);
    expect(read("src/components/ChapterScripture.tsx")).toContain("DIVINE_SPEAKERS");
    expect(read("src/components/ChapterScripture.tsx")).toContain("redLetterSpeakers={DIVINE_SPEAKERS}");
  });

  it("on a narrated John chapter, renders the gold cross and portrait and labels the page John, not Genesis", () => {
    const entry = findChapterAudio("John", 3);
    expect(entry?.measuredTimings).toBeTruthy();
    const src = staticSpeechFile(entry!);
    expect(src).toBeTruthy();
    const html = renderToStaticMarkup(
      createElement(ChapterScripture, {
        book: "John",
        chapter: 3,
        verses: bsbBookChapter("John", 3)!,
        audio: {
          id: entry!.id,
          src: src!,
          segments: entry!.segments,
          measuredTimings: entry!.measuredTimings,
        },
      }),
    );
    expect(html).toContain('data-testid="jesus-mark"');
    expect(html).toContain('data-testid="jesus-cross"');
    expect(html).toContain('data-testid="jesus-avatar"');
    expect(html).toContain('data-speaker="jesus"');
    expect(html).toMatch(/data-speaker="jesus"[^>]*class="speech-red-letter"/);
    expect(html).toContain(JESUS_AVATAR);
    expect(html).toContain('aria-label="Listen to John 3"');
    expect(html).toContain('aria-label="John 3"');
    expect(html).toContain("John");
    expect(html).not.toContain("Genesis 3");
    expect(html).not.toContain("Listen to Genesis");
  });

  it("marks Jesus' lines in every John scene where He speaks", () => {
    const withJesus = SCENES.map(([id]) => id).filter((id) =>
      narrationScriptSegments(id)?.some((s) => s.speaker === "jesus"),
    );
    expect(withJesus).toEqual([
      "come-and-see",
      "water-into-wine",
      "the-temple-courts",
      "nicodemus-at-night",
      "the-woman-at-the-well",
      "fields-ripe-for-harvest",
      "the-officials-son",
      "the-pool-of-bethesda",
      "the-son-gives-life",
      "feeding-the-five-thousand",
      "walking-on-the-water",
      "the-bread-of-life",
      "words-of-eternal-life",
      ...SCENES.slice(16)
        .map(([id]) => id)
        .filter((id) => !["the-plot-to-kill-jesus", "the-triumphal-entry", "the-burial"].includes(id)),
    ]);
    // Words from heaven (12:28) are God the Father, styled like the LORD.
    expect(narrationScriptSegments("the-grain-of-wheat")!.find((s) => s.text.startsWith("I have glorified it"))?.speaker).toBe("the_lord");
    // Jesus' last words on the cross are marked as His.
    expect(narrationScriptSegments("the-crucifixion")!.find((s) => s.text === "It is finished.")?.speaker).toBe("jesus");
    // John 3:16-21 is part of Jesus' words to Nicodemus in the BSB quotation marks.
    const nico = narrationScriptSegments("nicodemus-at-night")!;
    expect(nico.find((s) => s.text.includes("For God so loved the world"))?.speaker).toBe("jesus");
    // John the Baptist is not styled as divine speech.
    expect(narrationScriptSegments("the-lamb-of-god")!.some((s) => s.speaker === "jesus")).toBe(false);
  });

  it("lays out all 21 chapter pages word-for-word with Jesus marked (5:4 empty, 7:53 split, open speeches)", () => {
    for (let ch = 1; ch <= 21; ch += 1) {
      const verses = bsbBookChapter("John", ch)!.map((v) => ({ number: v.verse, text: v.text }));
      const segments = speakerSegmentsForChapter(ch, verses, "John")!;
      const layout = layoutVersesWithSegments(verses, segments);
      // Every verse is laid out from the script (no fallback), and the text is the BSB verse exactly.
      layout.forEach((v, i) => {
        expect(v.parts.map((p) => p.text).join(""), `John ${ch}:${v.number}`).toBe(verses[i].text);
        for (const part of v.parts) expect(part.segmentIndex, `John ${ch}:${v.number}`).toBeGreaterThanOrEqual(0);
      });
      const speakers = new Set(layout.flatMap((v) => v.parts.map((p) => p.speaker)));
      expect(speakers.has("jesus"), `John ${ch}`).toBe(true);
    }
  });

  it("renders bold blue Jesus text with one gold cross and portrait per speech run", () => {
    const passage = versesForPassageLabel("John 4:7-14")!.map((v) => ({ number: v.verse, text: v.text }));
    const scene = narrationScriptSegments("the-woman-at-the-well")!;
    const official = versesForPassageLabel("John 4:1-26")!.map((v) => ({ number: v.verse, text: v.text }));
    const layout = layoutVersesWithSegments(official, scene).filter((v) => v.number >= 7 && v.number <= 14);
    expect(layout.map((v) => v.number)).toEqual(passage.map((v) => v.number));
    const html = renderToStaticMarkup(
      createElement(SyncedSpeechPassage, { verses: layout, activeVerse: -1, redLetterSpeakers: DIVINE_SPEAKERS }),
    );
    expect(html).toMatch(/data-speaker="jesus" data-speech-segment="\d+" class="speech-red-letter"/);
    expect(html).not.toMatch(/data-speaker="samaritan_woman"[^>]*speech-red-letter/);
    expect(html).not.toMatch(/data-speaker="narrator"[^>]*speech-red-letter/);
    // Jesus speaks three times in 4:7-14 (v7, v10, v13-14): three runs, three marks.
    expect(html.match(/data-testid="jesus-cross"/g)).toHaveLength(3);
    expect(html.match(/data-testid="jesus-avatar"/g)).toHaveLength(3);
    // Accessibility: the cross is decorative; the first portrait is labelled; repeats are hidden with sr-only text.
    expect(html.match(/<svg[^>]*class="jesus-cross"[^>]*aria-hidden="true"/g)).toHaveLength(3);
    expect(html.match(/alt="Jesus"/g)).toHaveLength(1);
    expect(html.match(/<img[^>]*aria-hidden="true"/g)).toHaveLength(2);
    expect(html.match(/<span class="sr-only">Jesus:<\/span>/g)).toHaveLength(2);
    expect(html).toContain(JESUS_AVATAR);
  });

  it("does not repeat the mark on a short 'said Jesus' fragment, and never marks other speakers", () => {
    const layout = [
      {
        number: 10,
        parts: [
          { segmentIndex: 0, speaker: "jesus", quoted: true, text: "“You are Israel’s teacher,”" },
          { segmentIndex: 1, speaker: "narrator", quoted: false, text: " said Jesus, " },
          { segmentIndex: 2, speaker: "jesus", quoted: true, text: "“and you do not understand these things?" },
        ],
      },
      { number: 11, parts: [{ segmentIndex: 2, speaker: "jesus", quoted: true, text: "Truly, truly, I tell you…" }] },
      { number: 12, parts: [{ segmentIndex: 3, speaker: "nicodemus", quoted: true, text: "“How can this be?”" }] },
      { number: 13, parts: [{ segmentIndex: 4, speaker: "jesus", quoted: true, text: "“Come and see.”" }] },
    ];
    const starts = [...jesusRunStarts(layout).values()];
    expect(starts).toEqual([
      { verse: 10, partIndex: 0, first: true },
      { verse: 13, partIndex: 0, first: false },
    ]);
    // Genesis passages (no Jesus speaker) get no mark.
    const html = renderToStaticMarkup(
      createElement(SyncedSpeechPassage, {
        verses: [{ number: 1, parts: [{ segmentIndex: 0, speaker: "the_lord", quoted: true, text: "“Let there be light.”" }] }],
        activeVerse: -1,
        redLetterSpeakers: DIVINE_SPEAKERS,
      }),
    );
    expect(html).toContain("speech-red-letter");
    expect(html).not.toContain("jesus-mark");
  });

  it("ships the portrait, an avatar size, gold night-mode styling, and a legend", async () => {
    expect(exists(JESUS_PORTRAIT)).toBe(true);
    expect(exists(JESUS_AVATAR)).toBe(true);
    const meta = await sharp(path.join(root, "public", JESUS_PORTRAIT)).metadata();
    expect(meta.width).toBe(857);
    expect(meta.height).toBe(1200);
    const avatarMeta = await sharp(path.join(root, "public", JESUS_AVATAR)).metadata();
    expect(avatarMeta.width).toBe(avatarMeta.height);
    const css = read("src/app/globals.css");
    expect(css).toMatch(/\.jesus-cross \{[^}]*color: #a87d24/);
    expect(css).toMatch(/html\[data-theme="night"\] \.jesus-cross \{ color: #e2bd62; \}/);
    expect(css).toMatch(/\.jesus-avatar \{[^}]*border-radius: 50%/);
    expect(css).toMatch(/\.jesus-avatar \{[^}]*max-width: 24px/);
    const mark = read("src/components/scripture/JesusMark.tsx");
    expect(mark).toContain("Jesus&apos; words appear in");
    expect(mark).not.toMatch(/halo/i);
  });
});

describe("John cards and Journey characters", () => {
  it("has 66 cards, all in scope, each earned in a built John scene, each with art", () => {
    const cards = cardsForBook("john");
    expect(cards).toHaveLength(66);
    expect(cards.map((c) => c.id)).toEqual([...JOHN_CARD_IDS]);
    expect(visibleCardsForBook("john")).toHaveLength(66);
    for (const card of cards) {
      expect(isCardUnlockable(card), card.id).toBe(true);
      expect(card.era).toBe("Life of Jesus");
      const visual = cardFrontVisual(card);
      expect(visual.kind, card.id).toBe("photo");
      if (visual.kind === "photo") expect(exists(visual.src), visual.src).toBe(true);
    }
    const sceneIds = new Set(SCENES.map(([id]) => id));
    for (const card of cards) expect(sceneIds.has(card.sceneId!), card.id).toBe(true);
    // Every chapter of John earns at least one card.
    const chaptersWithCards = new Set(cards.map((c) => Number(c.passageRef.match(/^John (\d+)/)![1])));
    expect([...chaptersWithCards].sort((a, b) => a - b)).toEqual(Array.from({ length: 21 }, (_, i) => i + 1));
    expect(cards.filter((c) => c.type === "character")).toHaveLength(18);
    expect(cards.filter((c) => c.type === "promise").map((c) => c.id)).toEqual(
      expect.arrayContaining([
        "promise-living-water",
        "promise-bread-of-life",
        "promise-good-shepherd",
        "promise-resurrection-and-life",
        "promise-the-way",
      ]),
    );
  });

  it("uses the Jesus portrait for char-jesus once unlocked", () => {
    const jesus = cardsForBook("john").find((c) => c.id === "char-jesus")!;
    expect(jesus.portrait).toBe(JESUS_PORTRAIT);
    expect(cardFrontVisual(jesus)).toMatchObject({ kind: "photo", src: JESUS_PORTRAIT });
    const html = renderToStaticMarkup(createElement(TradingCard, { card: jesus, state: "unlocked" }));
    expect(html).toContain(JESUS_PORTRAIT);
  });

  it("never shows the Jesus portrait on the LOCKED char-jesus card (normal locked treatment)", () => {
    const jesus = cardsForBook("john").find((c) => c.id === "char-jesus")!;
    expect((jesus as unknown as Record<string, unknown>).lockedPortrait).toBeUndefined();
    for (const state of ["locked", "coming-soon"] as const) {
      const html = renderToStaticMarkup(createElement(TradingCard, { card: jesus, state }));
      expect(html).not.toContain(JESUS_PORTRAIT);
      expect(html).not.toContain("portraits/jesus");
      expect(html).not.toContain("locked-portrait");
      expect(html).toContain("card-silhouette");
    }
    expect(read("src/components/collection/TradingCard.tsx")).not.toContain("lockedPortrait");
  });

  it("keeps Journey characters contextual to John, and My Collection keeps the full archive", () => {
    const john = characterCardsForJourney("john").map((c) => c.id);
    expect(john).toContain("char-jesus");
    expect(john).not.toContain("char-abram");
    expect(characterCardsForJourney("genesis").map((c) => c.id)).not.toContain("char-jesus");
    const all = cardsForBook("all").map((c) => c.id);
    expect(all).toContain("char-jesus");
    expect(all).toContain("char-abram");
    expect(read("src/components/collection/CollectionClient.tsx")).toContain('bookId = "all"');
    const done = completeScene([], "the-woman-at-the-well", "john");
    expect(done.newlyUnlocked.map((c) => c.id)).toEqual(
      expect.arrayContaining(["char-samaritan-woman", "place-jacobs-well"]),
    );
    expect(done.newlyUnlocked.map((c) => c.id)).not.toContain("promise-living-water");
    const first = completeScene([], "the-word-became-flesh", "john");
    expect(first.newlyUnlocked.map((c) => c.id)).toContain("promise-living-water");
    expect(getRawBookIndex("john")!.cast.find((p) => p.id === "jesus")?.sceneIds.length).toBeGreaterThan(5);
  });

  it("puts Nathanael in My Album like the other Come and See disciples", () => {
    const card = cardsForBook("john").find((c) => c.id === "char-nathanael");
    expect(card).toBeTruthy();
    expect(card).toMatchObject({
      title: "Nathanael",
      type: "character",
      bookId: "john",
      sceneId: "come-and-see",
      passageRef: "John 1:45-51",
      characterId: "nathanael",
    });
    expect(JOHN_CARD_IDS).toContain("char-nathanael");
    expect(visibleCardsForBook("john").some((c) => c.id === "char-nathanael")).toBe(true);
    expect(visibleCardsForBook("all").some((c) => c.id === "char-nathanael")).toBe(true);
    expect(isCardUnlockable(card!)).toBe(true);
    const visual = cardFrontVisual(card!);
    expect(visual.kind).toBe("photo");
    if (visual.kind === "photo") {
      expect(visual.src).toBe("/art/vignettes/char-nathanael.webp");
      expect(exists(visual.src)).toBe(true);
    }
    const earned = completeScene([], "come-and-see", "john");
    expect(earned.newlyUnlocked.map((c) => c.id)).toEqual(
      expect.arrayContaining(["char-andrew", "char-peter", "char-nathanael"]),
    );
    const person = getRawBookIndex("john")!.cast.find((p) => p.id === "nathanael");
    expect(person?.name).toBe("Nathanael");
    expect(person?.sceneIds).toEqual(expect.arrayContaining(["come-and-see"]));
    expect(cardForCastPerson(person!, characterCardsForJourney("john"))?.id).toBe("char-nathanael");
    expect(getBookIndex("john")!.cast.some((p) => p.id === "nathanael")).toBe(true);
    expect(albumPortraitCards().some((c) => c.id === "char-nathanael")).toBe(true);
  });
});

describe("John narration scripts (not generated, wording unchanged)", () => {
  it("keeps every scene at or under 5,000 quote-stripped characters and totals the arc", () => {
    const scripts = johnNarrationScripts();
    expect(scripts.map((s) => s.sceneId)).toEqual(SCENES.map(([id]) => id));
    let total = 0;
    for (const script of scripts as unknown as { sceneId: string; characters: { total: number }; segments: { text: string; quoted: boolean }[] }[]) {
      const sum = script.segments.reduce((n, s) => n + s.text.length, 0);
      expect(script.characters.total).toBe(sum);
      expect(sum, script.sceneId).toBeLessThanOrEqual(5000);
      for (const seg of script.segments.filter((s) => s.quoted)) {
        expect(seg.text.startsWith("“") || seg.text.endsWith("”"), script.sceneId).toBe(false);
      }
      total += sum;
    }
    expect(total).toBe(92501);
  });

  it("has no leftover john-1-6 audio ids", () => {
    expect(read("src/data/audio.json")).not.toContain("john-1-6");
  });
});

describe("John maps, including Tiberias for John 6", () => {
  it("pins Tiberias on the southwest shore with a John 6:23 note on the John 6 scene maps", () => {
    for (const id of ["john-galilee", "john-land"]) {
      const tiberias = maps[id].places.find((p) => p.name === "Tiberias")!;
      expect(tiberias, id).toBeTruthy();
      expect(tiberias.lat).toBeCloseTo(32.79, 2);
      expect(tiberias.lng).toBeCloseTo(35.53, 2);
      expect(tiberias.note).toBe("Boats came from here (John 6:23)");
    }
    for (const id of [
      "feeding-the-five-thousand",
      "walking-on-the-water",
      "the-bread-of-life",
      "words-of-eternal-life",
      // John 21 is also by the Sea of Tiberias.
      "breakfast-by-the-sea",
      "feed-my-sheep",
    ]) {
      expect(getScene(id)!.mapId, id).toBe("john-galilee");
    }
    expect(maps["john-galilee"].context).toContain("21:1");
    expect(maps["john-galilee"].context).toContain("Sea of Tiberias");
    expect(read("src/components/MapPanel.tsx")).toContain("map-place-notes");
    expect(read("src/components/MapCanvas.tsx")).toContain("p.note");
  });
});

describe("Home and hub support for John", () => {
  it("lets John become the active book, with its own carousel and a Gospel title", () => {
    const john = resolveActiveBook({ lastSceneId: "come-and-see" });
    expect(john.slug).toBe("john");
    expect(john.slides).toHaveLength(49);
    expect(john.ctaLabel).toBe("Continue John 1");
    expect(john.ctaHref).toBe("/book/john/1#v35"); // resume stays in the reader
    expect(resolveActiveBook({ focusedBookId: "john" }).ctaHref).toBe("/scene/the-word-became-flesh");
    expect(resolveActiveBook({}).slug).toBe("genesis");
    expect(knownBooks().map((b) => b.slug)).toContain("john");
    expect(formalBookTitle("John")).toBe("The Gospel of John");
    expect(formalBookTitle("Genesis")).toBe("The Book of Genesis");
  });

  it("adds a collapsed New Testament row under the Old Testament overview", () => {
    // Barry, Dec 20, 2026: the Home New Testament list now shows all 27 NT books, John and Luke included.
    expect(NT_BOOKS.map((b) => b.slug)).toContain("john");
    expect(NT_BOOKS.map((b) => b.slug)).toContain("luke");
    expect(NT_BOOKS).toHaveLength(27);
    const home = read("src/app/page.tsx");
    expect(home.indexOf("<OtBookSynopses")).toBeLessThan(home.indexOf("<NtBookSynopses"));
    expect(read("src/components/NtBookSynopses.tsx")).toContain("useState(false)");
  });

  it("gives the John hub John-specific labels (the scene picker is gone; the list below is the way in)", () => {
    const hub = read("src/app/book/[slug]/page.tsx");
    expect(hub).not.toContain("GenesisCarousel");
    const client = read("src/components/book/BookHubClient.tsx");
    expect(client).toContain("scopeLabelForBook(book.slug)");
    expect(scopeLabelForBook("john")).toBe(JOHN_SCOPE_LABEL);
    expect(read("src/components/book/TimelineStrip.tsx")).toContain('bookSlug === "genesis"');
  });
});

describe("John text fidelity (hard rule: Scripture is never altered)", () => {
  const full = (bsbBookChapter as (b: string, c: number) => { verse: number; text: string }[] | undefined) &&
    Array.from({ length: 21 }, (_, i) => bsbBookChapter("John", i + 1)!)
      .flat()
      .map((v) => v.text)
      .filter(Boolean)
      .join(" ")
      .replace(/[\u201c\u201d]/g, "");

  it("keeps hard passages complete and word-for-word in the displayed BSB text", () => {
    const verse = (c: number, v: number) => bsbBookChapter("John", c)!.find((x) => x.verse === v)!.text;
    expect(verse(19, 1)).toBe("Then Pilate took Jesus and had Him flogged.");
    expect(verse(19, 2)).toBe(
      "The soldiers twisted together a crown of thorns, set it on His head, and dressed Him in a purple robe.",
    );
    expect(verse(13, 27)).toContain("Satan entered into him.");
    expect(verse(18, 10)).toContain("cutting off his right ear. The servant\u2019s name was Malchus.");
    expect(verse(19, 34)).toContain("immediately blood and water flowed out.");
    // John 7:53–8:11 stays in the text, with the BSB's own footnote shown beside it.
    expect(verse(7, 53)).toBe("Then each went to his own home.");
    expect(verse(8, 11)).toContain("Now go and sin no more.");
    const notes = bsbTextNotesForPassage("John 7:53-8:11");
    expect(notes.map((n) => n.text)).toEqual(["Some early manuscripts do not include John 7:53 through John 8:11."]);
    expect(bsbTextNotesForPassage("John 8:12-30")).toEqual([]);
    expect(bsbTextNotes("John", [7, 1], [7, 53])).toHaveLength(1);
    expect(read("src/app/scene/[id]/page.tsx")).toContain("<BsbTextNotes notes={bsbTextNotesForPassage(passage)} />");
    expect(read("src/app/book/[slug]/[chapter]/page.tsx")).toContain("<BsbTextNotes");
  });

  it("narration scripts only strip quote marks and tag speakers; restoring quotes gives the BSB exactly", () => {
    for (const script of johnNarrationScripts()) {
      const m = script.passage.match(/^John (\d+):(\d+)-(?:(\d+):)?(\d+)$/)!;
      const verses = versesForPassageLabel(script.passage)!.filter((v) => v.text);
      expect(reconstructBsbText(script.segments), script.sceneId).toBe(verses.map((v) => v.text).join(" "));
      expect(m).toBeTruthy();
    }
  });

  it("puts only word-for-word BSB inside curly quotes in John cards, cast, prompts, and objectives", () => {
    const sources = [
      read("src/data/cards/john.json"),
      read("src/data/cast/john.json"),
      read("src/data/books/john.json"),
      read("src/data/reflections/john.json"),
      JSON.stringify(
        Object.fromEntries(Object.entries(objectives).filter(([id]) => id.startsWith("john"))),
      ),
    ];
    let checked = 0;
    for (const raw of sources) {
      for (const match of raw.matchAll(/\u201c(.*?)\u201d/g)) {
        const fragment = match[1].replace(/'/g, "\u2019");
        expect(full.includes(fragment), fragment).toBe(true);
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThan(40);
    // Promise cards quote the verse itself.
    for (const card of cardsForBook("john").filter((c) => c.type === "promise")) {
      expect(card.blurb.startsWith("\u201c") || card.blurb.includes("\u201c"), card.id).toBe(true);
    }
  });
});

describe("John art direction", () => {
  it("has a painting for every scene, including the crucifixion, trial, and empty tomb (no placeholders)", async () => {
    for (const id of ["behold-the-man", "the-crucifixion", "the-empty-tomb", "lazarus-come-out", "writing-in-the-dust", "the-arrest-in-the-garden"]) {
      const file = path.join(root, "public/art", `john-${id}.webp`);
      expect(fs.existsSync(file), id).toBe(true);
      const meta = await sharp(file).metadata();
      expect([meta.width, meta.height]).toEqual([1280, 720]);
    }
  });

  it("maps Jerusalem for the passion and Bethany for Lazarus", () => {
    const names = maps["john-jerusalem"].places.map((p) => p.name);
    expect(names).toEqual(expect.arrayContaining(["Bethany", "Pool of Siloam", "Golgotha (traditional site)", "Garden tomb (traditional site)"]));
    expect(getScene("the-crucifixion")!.mapId).toBe("john-jerusalem");
    expect(getScene("the-triumphal-entry")!.mapRoute).toBe("bethany-to-jerusalem");
  });
});

describe("John: Jesus clips (Bradley)", () => {
  const manifest = JSON.parse(read("src/data/john-jesus-audio.json")) as {
    voice: { voiceId: string };
    clips: { sceneId: string; segmentIndex: number; speaker: string; text: string; file: string; voiceId: string }[];
  };
  const scripts = JSON.parse(read("src/data/narration-scripts/john.json")) as {
    scenes: { sceneId: string; segments: { speaker: string; text: string }[] }[];
  };

  it("has exactly one clip per Jesus segment, with the script's exact text and Bradley's voice", () => {
    const jesusSegs = scripts.scenes.flatMap((s) =>
      s.segments.map((g, i) => ({ s, g, i })).filter(({ g }) => g.speaker === "jesus"),
    );
    expect(manifest.clips.length).toBe(jesusSegs.length);
    expect(manifest.voice.voiceId).toBe("RexqLjNzkCjWogguKyff");
    for (const { s, g, i } of jesusSegs) {
      const clip = manifest.clips.find((c) => c.sceneId === s.sceneId && c.segmentIndex === i)!;
      expect(clip, `${s.sceneId} #${i}`).toBeTruthy();
      expect(clip.text).toBe(g.text);
      expect(clip.speaker).toBe("jesus");
      expect(clip.voiceId).toBe("RexqLjNzkCjWogguKyff");
      expect(clip.file).toBe(`/audio/john/${s.sceneId}/${String(i).padStart(2, "0")}-jesus.m4a`);
      expect(fs.existsSync(path.join(process.cwd(), "public", clip.file))).toBe(true);
    }
    expect(manifest.clips.every((c) => c.speaker === "jesus")).toBe(true);
  });

});

describe("John: full multi-voice audio (narrator + other voices + Bradley Jesus), stitched and wired", () => {
  type Clip = { sceneId: string; segmentIndex: number; speaker: string; text: string; file: string; voiceId: string };
  const other = JSON.parse(read("src/data/john-segment-audio.json")) as { clips: Clip[] };
  const jesus = JSON.parse(read("src/data/john-jesus-audio.json")) as { clips: Clip[] };
  const scripts = johnNarrationScripts();
  const BRADLEY = "RexqLjNzkCjWogguKyff";
  const ROGER = "CwhRBWXzGAHq8TQ4Fs17";
  const REJECTED = [["hfqsl1", "OMbiWsgPpht3el"].join(""), ["iP95p4", "xoKVk53GoZ742B"].join("")];

  it("has one kept per-segment clip for every script segment, with the exact segment text", () => {
    const all = new Map([...other.clips, ...jesus.clips].map((c) => [`${c.sceneId}#${c.segmentIndex}`, c]));
    let n = 0;
    let otherChars = 0;
    for (const script of scripts) {
      script.segments.forEach((g, i) => {
        const clip = all.get(`${script.sceneId}#${i}`)!;
        expect(clip, `${script.sceneId} #${i}`).toBeTruthy();
        expect(clip.text).toBe(g.text);
        expect(clip.speaker).toBe(g.speaker);
        expect(clip.file).toBe(`/audio/john/${script.sceneId}/${String(i).padStart(2, "0")}-${g.speaker}.m4a`);
        expect(fs.existsSync(path.join(root, "public", clip.file))).toBe(true);
        if (g.speaker !== "jesus") otherChars += g.text.length;
        n++;
      });
    }
    expect(all.size).toBe(n);
    expect(otherChars).toBeLessThanOrEqual(56000);
  });

  it("uses Bradley for Jesus, Roger/Will/Bill for narrator/Peter/the LORD, Will for the other speaking roles (six-voice cast), and never Kai or Chris", () => {
    for (const c of jesus.clips) expect(c.voiceId).toBe(BRADLEY);
    for (const c of other.clips) {
      expect(c.speaker).not.toBe("jesus");
      expect(REJECTED).not.toContain(c.voiceId);
      if (c.speaker === "narrator") expect(c.voiceId).toBe(ROGER);
      if (c.speaker === "peter") expect(c.voiceId).toBe("bIHbv24MWmeRgasZH58o");
      if (c.speaker === "the_lord") expect(c.voiceId).toBe("pqHfZKP75CvOlQylNhV4");
      if (c.speaker === "pilate" || c.speaker === "john_baptist") expect(c.voiceId).toBe("bIHbv24MWmeRgasZH58o");
    }
    for (const r of REJECTED) expect(read("src/data/john-segment-audio.json")).not.toContain(r);
  });

  it("wires every John scene to its stitched file, in script order, with measured timings", () => {
    for (const script of scripts) {
      const scene = getScene(script.sceneId)!;
      const found = findAudioEntry(scene.passage)!;
      expect(found.entry.id).toBe(`john-scene-${script.sceneId}`);
      if (found.entry.kind !== "tts-segments") throw new Error("expected segments");
      const whole = /^John (\d+):1-(\d+)$/.exec(scene.passage);
      const isWholeChapter = whole && bsbBookChapter("John", Number(whole[1]))!.length === Number(whole[2]);
      expect(found.entry.file).toBe(isWholeChapter ? `/audio/john-${whole![1]}-1-${whole![2]}.m4a` : `/audio/john-scene-${script.sceneId}.m4a`);
      expect(fs.existsSync(path.join(root, "public", found.entry.file!))).toBe(true);
      expect(found.entry.segments.map((g) => [g.speaker, g.text])).toEqual(script.segments.map((g) => [g.speaker, g.text]));
      expect(found.entry.measuredTimings!.frames).toHaveLength(script.segments.length);
      const verses = versesForPassageLabel(scene.passage)!.filter((v) => v.text);
      expect(reconstructBsbText(found.entry.segments)).toBe(verses.map((v) => v.text).join(" "));
    }
  });

  it("wires a full-chapter recording for John 1–21 whose words are the BSB chapter exactly", () => {
    for (let n = 1; n <= 21; n++) {
      const entry = findChapterAudio("John", n)!;
      expect(entry, `John ${n}`).toBeTruthy();
      expect(fs.existsSync(path.join(root, "public", entry.file!))).toBe(true);
      expect(entry.measuredTimings!.frames).toHaveLength(entry.segments.length);
      const verses = bsbBookChapter("John", n)!.filter((v) => v.text);
      expect(reconstructBsbText(entry.segments), `John ${n}`).toBe(verses.map((v) => v.text).join(" "));
    }
  });
});
