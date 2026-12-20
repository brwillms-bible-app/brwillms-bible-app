import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { detectCrisis, normalizeInput } from "@/lib/feelingFinder/crisis";
import { matchFeelingStates, respondToFeelingInput } from "@/lib/feelingFinder/match";
import { CRISIS_PASSAGES, FEELING_STATES } from "@/lib/feelingFinder/states";
import { buildFeelingFinderData, sceneBridgeFor } from "@/lib/feelingFinder/server";
import { HomeQuickLinks } from "@/components/HomeQuickLinks";
import OnYourMindPage from "@/app/on-your-mind/page";

const root = path.resolve(__dirname, "..");
const src = (p: string) => readFileSync(path.join(root, p), "utf8");

/** Official BSB verses keyed by "Book C:V". */
const bsb = new Map<string, string>();
for (const line of readFileSync(path.join(root, "data/bsb-official.txt"), "utf8").replace(/^\uFEFF/, "").split("\n")) {
  const i = line.indexOf("\t");
  if (i > 0) bsb.set(line.slice(0, i).trim(), line.slice(i + 1).trim());
}

describe("crisis detection", () => {
  const crisisInputs = [
    "suicidal",
    "I feel suicidal",
    "suicide",
    "thinking about suicide",
    "suiside",
    "sucidal",
    "suicde",
    "suicidal thoughts",
    "suicial",
    "SUICIDE",
    "su1c1de",
    "kill myself",
    "I want to kill myself",
    "killing myself",
    "kill my self",
    "self-harm",
    "self harm",
    "selfharm",
    "I've been self harming",
    "hurt myself",
    "I want to hurt myself",
    "hurting myself",
    "cut myself",
    "end it",
    "I just want to end it",
    "end it all",
    "I want to end my life",
    "want to die",
    "i wanna die",
    "I wish I was dead",
    "hopeless",
    "everything feels hopeless",
    "hopless",
    "I feel hopeless",
    "no hope left",
    "I don't want to live anymore",
    "everyone would be better without me",
    "emergency",
    "this is an emergency",
    "call 911",
    "I'm in danger",
    "he is hurting me",
    "I took all the pills overdose",
  ];
  for (const input of crisisInputs) {
    it("flags crisis: " + input, () => {
      expect(detectCrisis(input).crisis).toBe(true);
      expect(respondToFeelingInput(input).kind).toBe("crisis");
    });
  }

  const safeInputs = [
    "I'm grieving my mom",
    "anxious about tomorrow",
    "I feel alone",
    "grateful for my family",
    "so happy today",
    "I need hope",
    "hopeful",
    "I'm waiting for news",
    "angry at my brother",
    "doubting God",
    "tired and worn out",
    "I feel guilty",
    "the end of the story",
    "kill the fatted calf",
    "I love this app",
    "suicide squeeze play in baseball".replace("suicide", "squeeze"),
    "homicide detective novel",
    "weekend plans",
    "feeling blessed",
    "scared of the storm",
    "need courage for my interview",
    "",
  ];
  for (const input of safeInputs) {
    it("does not flag non-crisis: " + JSON.stringify(input), () => {
      expect(detectCrisis(input).crisis).toBe(false);
      expect(respondToFeelingInput(input).kind).not.toBe("crisis");
    });
  }

  // Trio review (Dec 19, 2026): typos in "life" and "myself" must still reach the 988/911 crisis card.
  const typoCrisisInputs = [
    "want to end my lfe",
    "end my lyfe",
    "kill myslef",
    "kll myself",
    "hurt myslf",
    "end my lfie",
    "I want to end my lfe",
    "killing myslef",
    "cut myslef",
    "kil myself",
  ];
  for (const input of typoCrisisInputs) {
    it("flags crisis despite a typo: " + input, () => {
      expect(detectCrisis(input).crisis).toBe(true);
      expect(respondToFeelingInput(input).kind).toBe("crisis");
    });
  }

  const typoSafeInputs = [
    "my wife is sick",
    "feeling left out",
    "I feel left out",
    "life feels heavy",
    "life is hard",
    "lift my spirit",
    "lift me up",
    "my wife",
    "self doubt",
    "seeking God",
    "I love my life",
    "end of my life story",
    "kill the fatted calf",
  ];
  for (const input of typoSafeInputs) {
    it("typo tolerance keeps ordinary words safe: " + JSON.stringify(input), () => {
      expect(detectCrisis(input).crisis).toBe(false);
      expect(respondToFeelingInput(input).kind).not.toBe("crisis");
    });
  }

  it("normalizes curly apostrophes and punctuation", () => {
    expect(normalizeInput("I don’t want to live!")).toBe("i dont want to live");
    expect(detectCrisis("I don’t want to live anymore").crisis).toBe(true);
  });

  it("runs the crisis check before matching, even when cheerful words are mixed in", () => {
    const r = respondToFeelingInput("I'm grateful but honestly suicidal");
    expect(r.kind).toBe("crisis");
    const r2 = respondToFeelingInput("joy and hopeless");
    expect(r2.kind).toBe("crisis");
  });
});

describe("feeling matching", () => {
  const cases: Array<[string, string]> = [
    ["I'm grieving", "grief"],
    ["I feel so anxious", "anxious"],
    ["lonely", "lonely"],
    ["I'm exhausted", "exhausted"],
    ["angry", "angry"],
    ["I have so much shame", "guilt"],
    ["thank you God, I'm grateful", "grateful"],
    ["I need courage", "courage"],
    ["doubts", "doubt"],
    ["heartbroken after the breakup", "heartbroken"],
    ["betrayed by my friend", "betrayed"],
  ];
  for (const [input, id] of cases) {
    it("matches " + JSON.stringify(input) + " to " + id, () => {
      const r = respondToFeelingInput(input);
      expect(r.kind).toBe("matches");
      if (r.kind === "matches") expect(r.matches.map((m) => m.state.id)).toContain(id);
    });
  }

  it("returns empty for blank input and gentle suggestions for unmatched text", () => {
    expect(respondToFeelingInput("   ").kind).toBe("empty");
    const r = respondToFeelingInput("xyzzy plugh");
    expect(r.kind).toBe("none");
    if (r.kind === "none") {
      expect(r.suggestions.length).toBeGreaterThan(0);
      for (const s of r.suggestions) expect(s.tone).not.toBe("bright");
    }
  });

  it("never returns more than 3 matches", () => {
    expect(matchFeelingStates("sad tired lonely afraid worried angry guilty").length).toBeLessThanOrEqual(3);
  });
});

describe("curated states", () => {
  it("has 25 to 35 honest states with unique ids", () => {
    expect(FEELING_STATES.length).toBeGreaterThanOrEqual(25);
    expect(FEELING_STATES.length).toBeLessThanOrEqual(35);
    expect(new Set(FEELING_STATES.map((s) => s.id)).size).toBe(FEELING_STATES.length);
  });

  it("includes lament, grief, doubt, exhaustion and anger", () => {
    const ids = FEELING_STATES.map((s) => s.id);
    for (const id of ["lament", "grief", "doubt", "exhausted", "angry"]) expect(ids).toContain(id);
  });

  it("every state has passages, a lead-in for context, a reflection and keywords", () => {
    for (const s of FEELING_STATES) {
      expect(s.passages.length, s.id).toBeGreaterThan(0);
      expect(s.reflection.length, s.id).toBeGreaterThan(60);
      expect(s.keywords.length, s.id).toBeGreaterThan(2);
      for (const p of s.passages) {
        expect(p.leadIn.length, p.reference).toBeGreaterThan(20);
        expect(p.verses.length, p.reference).toBeGreaterThan(0);
      }
    }
  });

  it("every quoted verse is exact BSB from data/bsb-official.txt", () => {
    const all = [...FEELING_STATES.flatMap((s) => s.passages), ...CRISIS_PASSAGES];
    let checked = 0;
    for (const p of all) {
      for (const v of p.verses) {
        const official = bsb.get(p.book + " " + p.chapter + ":" + v.verse);
        expect(official, p.reference + " v" + v.verse).toBeDefined();
        expect(v.text, p.reference + " v" + v.verse).toBe(official);
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThan(40);
  });

  it("passage references match the verses they quote", () => {
    for (const p of [...FEELING_STATES.flatMap((s) => s.passages), ...CRISIS_PASSAGES]) {
      const m = /^(.+) (\d+):(\d+)(?:-(\d+))?$/.exec(p.reference)!;
      expect(m, p.reference).toBeTruthy();
      expect(m[1]).toBe(p.book);
      expect(Number(m[2])).toBe(p.chapter);
      expect(p.verses[0].verse).toBe(Number(m[3]));
      expect(p.verses[p.verses.length - 1].verse).toBe(Number(m[4] ?? m[3]));
    }
  });

  it("heavy states are not paired only with cheerful passages", () => {
    for (const s of FEELING_STATES.filter((x) => x.tone === "heavy")) {
      expect(s.reflection, s.id).not.toMatch(/cheer up|just be happy|smile|look on the bright side/i);
    }
  });
});

describe("scene bridges", () => {
  it("every state links to an open, narrated scene with ?play=1", () => {
    const data = buildFeelingFinderData();
    expect(data.states.length).toBe(FEELING_STATES.length);
    for (const s of data.states) {
      expect(s.bridge.sceneId).toBe(s.sceneId);
      expect(s.bridge.href).toBe("/scene/" + s.sceneId + "?play=1");
      expect(["genesis", "exodus", "leviticus", "deuteronomy", "joshua", "ruth", "luke", "john"]).toContain(s.bridge.bookSlug);
    }
    expect(data.crisisBridge?.sceneId).toBe("lazarus-come-out");
  });

  it("rejects closed or unknown scenes", () => {
    expect(sceneBridgeFor("not-a-scene")).toBeUndefined();
    expect(sceneBridgeFor("1-samuel-david-and-goliath")).toBeUndefined();
    expect(sceneBridgeFor("balaams-donkey")).toBeUndefined(); // Numbers is not open to readers
  });

  it("scene pages honor ?play=1 outside the Meet Jesus rail", () => {
    expect(src("src/app/scene/[id]/page.tsx")).toContain("{!inRail ? <ScenePlayOnArrival /> : null}");
    expect(src("src/components/ScenePlayOnArrival.tsx")).toContain('get("play") !== "1"');
  });
});

describe("crisis note and first visit", () => {
  it("the crisis note shows tappable 988 and 911 with tender Scripture in context", () => {
    const html = renderToStaticMarkup(createElement(OnYourMindPage));
    expect(html).toContain('href="tel:988"');
    expect(html).toContain('href="tel:911"');
    expect(html).toContain("What&#x27;s on your mind today?");
    const comp = src("src/components/feelingFinder/FeelingFinder.tsx");
    expect(comp).toContain('data-testid="ff-crisis-note"');
    expect(comp).toContain("US Suicide &amp; Crisis Lifeline");
    expect(comp).toContain("US Emergency");
    expect(CRISIS_PASSAGES.length).toBeGreaterThanOrEqual(2);
    for (const p of CRISIS_PASSAGES) expect(p.leadIn.length).toBeGreaterThan(20);
  });

  it("renders all state chips on the server without any stored progress (fresh first visit)", () => {
    const html = renderToStaticMarkup(createElement(OnYourMindPage));
    for (const s of FEELING_STATES) expect(html).toContain('data-testid="ff-chip-' + s.id + '"');
    expect(src("src/components/feelingFinder/FeelingFinder.tsx")).not.toContain("localStorage");
  });

  it("Home links to the feeling-finder on visit #1", () => {
    const html = renderToStaticMarkup(createElement(HomeQuickLinks));
    expect(html).toContain('href="/on-your-mind"');
  });
});
