import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildStream, checkBook, checkRoot, countByRule, discoverBooks, makeResolver, RULES } from "../scripts/lib/speakerCheck.mjs";
import config from "../scripts/lib/speakerCheckConfig.mjs";
import voices from "../src/data/voices.json";
import catalog from "./fixtures/speaker-check/voice-catalog.json";

/**
 * Automated speaker check (Barry, Dec 12, 2026), run over every book that has a narration script.
 * See scripts/lib/speakerCheck.mjs for the rules and scripts/lib/speakerCheckConfig.mjs for the commented allow-list and
 * the scheduled-fix baseline. CLI report: node scripts/speaker-check.mjs [--strict] [--book luke].
 */
const root = path.resolve(__dirname, "..");
const voicesFile = path.join(root, "src/data/voices.json");
const catalogFile = path.join(__dirname, "fixtures/speaker-check/voice-catalog.json");
const results = checkRoot({ root, voicesFile, catalogFile, config });

const NARRATOR = "CwhRBWXzGAHq8TQ4Fs17";
const BELLA = "hpp4J3VqNfWAUOO0d1Us";
const WILL = "bIHbv24MWmeRgasZH58o";

describe("speaker check over every scripted book", () => {
  it("covers every book that has narration-script scenes", () => {
    const ids = results.map((r: { book: string }) => r.book).sort();
    expect(ids).toEqual(discoverBooks(root).map((b: { id: string }) => b.id).sort());
    for (const need of ["luke", "john", "exodus", "numbers", "genesis-11-25"]) expect(ids, need).toContain(need);
  });

  it("every script line aligns to the BSB text (so the quote check really ran)", () => {
    for (const r of results) {
      expect(r.error, r.book).toBeUndefined();
      expect(r.unaligned, r.book + " has script lines that do not match the BSB text").toBe(0);
    }
  });

  for (const r of results) {
    it(r.book + ": findings match the scheduled-fix baseline exactly (a new finding fails; a fixed one lowers the baseline)", () => {
      const counts = countByRule(r.findings);
      const expected = (config.scheduledBaseline as Record<string, Record<string, number>>)[r.book] ?? {};
      const show = r.findings.slice(0, 8).map((f: { rule: string; passage: string; verses: string; speaker: string; voiceName: string }) => f.rule + " " + f.passage + " v" + f.verses + " " + f.speaker + " -> " + f.voiceName).join("\n");
      expect(counts, "speaker check findings changed for " + r.book + "; first findings:\n" + show).toEqual(expected);
    });
  }

  it("no book has an open-quote problem or a British voice, and none is on the schedule", () => {
    for (const r of results) {
      const counts = countByRule(r.findings);
      for (const rule of ["narrator-in-open-quote", "character-outside-quote", "british-voice", "unknown-voice", "male-speaker-female-voice"]) {
        expect(counts[rule] ?? 0, r.book + " " + rule).toBe(0);
      }
    }
  });

  it("baseline only names books and rules that exist", () => {
    const books = new Set(results.map((r: { book: string }) => r.book));
    for (const [book, rules] of Object.entries(config.scheduledBaseline as Record<string, Record<string, number>>)) {
      expect(books.has(book), "baseline names unknown book " + book).toBe(true);
      for (const rule of Object.keys(rules)) expect(RULES, rule).toContain(rule);
    }
  });
});

describe("the cast: six voices, Mary/Elizabeth/Anna = Bella, Zechariah/Simeon = Will", () => {
  const resolve = makeResolver(voices);
  it("resolves the Luke 1-2 speakers to the confirmed voices", () => {
    for (const s of ["mary", "elizabeth", "anna"]) expect(resolve(s), s).toMatchObject({ voiceId: BELLA, explicit: true });
    for (const s of ["zechariah", "simeon"]) expect(resolve(s), s).toMatchObject({ voiceId: WILL, explicit: true });
    expect(resolve("narrator").voiceId).toBe(NARRATOR);
  });

  it("the six voices are Roger, Bill, Bradley, Callum, Will and Bella", () => {
    expect(Object.keys(config.sixVoices).sort()).toEqual(
      ["CwhRBWXzGAHq8TQ4Fs17", "pqHfZKP75CvOlQylNhV4", "RexqLjNzkCjWogguKyff", "N2lVS1w4EtoT3dr4eOWO", "bIHbv24MWmeRgasZH58o", "hpp4J3VqNfWAUOO0d1Us"].sort(),
    );
    expect(resolve("the_lord").voiceId).toBe("pqHfZKP75CvOlQylNhV4");
    expect(resolve("jesus").voiceId).toBe("RexqLjNzkCjWogguKyff");
    expect(resolve("satan").voiceId).toBe("N2lVS1w4EtoT3dr4eOWO");
    expect(resolve("generic_male").voiceId).toBe(WILL);
    expect(resolve("generic_female").voiceId).toBe(BELLA);
  });

  it("Luke 1-2: Mary's song, Elizabeth, Zechariah, Simeon and Mary in 2:48 have no findings at all", () => {
    const luke = results.find((r: { book: string }) => r.book === "luke");
    const mine = luke!.findings.filter((f: { speaker: string }) => ["mary", "elizabeth", "anna", "zechariah", "simeon"].includes(f.speaker));
    expect(mine).toEqual([]);
  });

  it("no catalog voice used in the cast has a British accent", () => {
    for (const [id, v] of Object.entries(catalog.voices as Record<string, { name: string; accent: string | null }>)) {
      expect(/brit|scottish|irish|welsh/i.test(v.accent ?? ""), id + " " + v.name).toBe(false);
    }
  });
});

describe("the rules catch the bugs they exist for (synthetic scripts)", () => {
  const bsb = {
    chapters: [
      {
        chapter: 1,
        verses: [
          { verse: 1, text: "Then Mary said: “My soul magnifies the Lord," },
          { verse: 2, text: "and my spirit rejoices in God my Savior!" },
          { verse: 3, text: "He has brought down rulers from their thrones, but has exalted the humble.”" },
          { verse: 4, text: "Mary stayed with Elizabeth for three months." },
        ],
      },
    ],
  };
  const run = (segments: { speaker: string; verses: string; text: string }[]) =>
    checkBook({ book: "t", script: { scenes: [{ sceneId: "s", passage: "Luke 1:1-4", segments }] }, bsb, voices, catalog, config });
  const rules = (r: { findings: { rule: string }[] }) => r.findings.map((f) => f.rule);

  it("flags the narrator reading verse 3 while Mary's song is still open across verses", () => {
    const r = run([
      { speaker: "narrator", verses: "1", text: "Then Mary said:" },
      { speaker: "mary", verses: "1-2", text: "My soul magnifies the Lord, and my spirit rejoices in God my Savior!" },
      { speaker: "narrator", verses: "3", text: "He has brought down rulers from their thrones, but has exalted the humble." },
      { speaker: "narrator", verses: "4", text: "Mary stayed with Elizabeth for three months." },
    ]);
    expect(rules(r)).toEqual(["narrator-in-open-quote"]);
    expect(r.findings[0].verses).toBe("3");
  });

  it("flags a character voice reading narration, and a female speaker read by the narrator's male voice", () => {
    const r = run([
      { speaker: "mary", verses: "1", text: "Then Mary said:" },
      { speaker: "elizabeth", verses: "1-3", text: "My soul magnifies the Lord, and my spirit rejoices in God my Savior! He has brought down rulers from their thrones, but has exalted the humble." },
      { speaker: "narrator", verses: "4", text: "Mary stayed with Elizabeth for three months." },
    ]);
    expect(rules(r)).toEqual(["character-outside-quote"]);
  });

  it("flags a female speaker with no voice (read by Roger), a speaker with no voice, and a male speaker read by a female voice", () => {
    const fakeVoices = JSON.parse(JSON.stringify(voices));
    delete fakeVoices.aliases.elizabeth;
    const r = checkBook({
      book: "t", bsb, voices: fakeVoices, catalog, config,
      script: { scenes: [{ sceneId: "s", passage: "Luke 1:1-4", segments: [
        { speaker: "narrator", verses: "1", text: "Then Mary said:" },
        { speaker: "elizabeth", verses: "1-3", text: "My soul magnifies the Lord, and my spirit rejoices in God my Savior! He has brought down rulers from their thrones, but has exalted the humble." },
      ] }] },
    });
    expect(new Set(rules(r))).toEqual(new Set(["no-voice", "female-speaker-male-voice"]));
  });

  it("flags a voice outside the six and a British voice", () => {
    const fakeVoices = JSON.parse(JSON.stringify(voices));
    fakeVoices.roles.mary.defaultVoiceId = "LtYRTlMfWU5Q6Me90AIR"; // Lily D: not one of the six
    const fakeCatalog = JSON.parse(JSON.stringify(catalog));
    fakeCatalog.voices.LtYRTlMfWU5Q6Me90AIR.accent = "british";
    const r = checkBook({
      book: "t", bsb, voices: fakeVoices, catalog: fakeCatalog, config,
      script: { scenes: [{ sceneId: "s", passage: "Luke 1:1-4", segments: [
        { speaker: "narrator", verses: "1", text: "Then Mary said:" },
        { speaker: "mary", verses: "1-3", text: "My soul magnifies the Lord, and my spirit rejoices in God my Savior! He has brought down rulers from their thrones, but has exalted the humble." },
      ] }] },
    });
    expect(new Set(rules(r))).toEqual(new Set(["voice-outside-cast", "british-voice"]));
  });

  it("tracks a speech that stays open past a nested quotation and a new paragraph", () => {
    const s = buildStream({ chapters: [{ chapter: 1, verses: [
      { verse: 1, text: "He said, “I will say, “Father, I sinned.”" }, // nested double mark closes the inner quotation only
      { verse: 2, text: "And he went away.’”" },
    ] }] });
    const stream = s as { text: string; inside: boolean[] };
    const state = (needle: string) => stream.inside[stream.text.indexOf(needle)];
    expect(state("wentaway")).toBe(true);
    expect(stream.inside[stream.text.length - 1]).toBe(true);
  });
});
