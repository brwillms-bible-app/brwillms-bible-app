import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
// @ts-expect-error plain .mjs helper without type declarations
import * as dict from "../scripts/lib/pronunciationDictionary.mjs";

const root = path.resolve(__dirname, "..");
const read = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

const source = dict.readSource(root) as { entries: { grapheme: string; alias: string; ipa: string; say: string; group: string; note: string }[]; errors: string[] };
const entries = source.entries;
const pls = read("data/elevenlabs-biblical-pronunciation.pls");
const guide = JSON.parse(read("src/data/pronunciation-guide.json")) as {
  count: number;
  entries: { term: string; say: string; alias: string; ipa: string; group: string; note?: string }[];
};

function lexemes(xml: string) {
  return [...xml.matchAll(/<lexeme>\s*<grapheme>([^<]*)<\/grapheme>\s*<(alias|phoneme)>([^<]*)<\/\2>\s*<\/lexeme>/g)].map((m) => ({
    grapheme: m[1],
    kind: m[2],
    value: m[3],
  }));
}

const unescape = (s: string) => s.replace(/&quot;/g, '"').replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&amp;/g, "&");

describe("Emmaus biblical pronunciation dictionary", () => {
  it("has a clean curated source with 150-250+ entries", () => {
    expect(source.errors).toEqual([]);
    expect(entries.length).toBeGreaterThanOrEqual(150);
  });

  it("is well-formed XML with the W3C PLS lexicon header", () => {
    expect(pls.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(pls).toMatch(/<lexicon version="1\.0" xmlns="http:\/\/www\.w3\.org\/2005\/01\/pronunciation-lexicon" alphabet="ipa" xml:lang="en-US">/);
    expect(pls.trimEnd().endsWith("</lexicon>")).toBe(true);
    // Real XML parse (Python stdlib) so malformed markup fails the gate.
    const out = execFileSync("python3", ["-c", "import sys, xml.etree.ElementTree as ET; r = ET.parse(sys.argv[1]).getroot(); print(r.tag, len(r))", path.join(root, "data/elevenlabs-biblical-pronunciation.pls")], { encoding: "utf8" });
    expect(out.trim()).toBe("{http://www.w3.org/2005/01/pronunciation-lexicon}lexicon " + entries.length);
    // No raw ampersands or stray angle brackets inside text.
    expect(pls.replace(/<[^>]*>/g, "").replace(/<!--[\s\S]*?-->/g, "")).not.toMatch(/[<>]/);
    expect(pls.replace(/&(amp|lt|gt|quot|apos);/g, "")).not.toMatch(/&/);
  });

  it("uses only valid alias rules (eleven_multilingual_v2 skips IPA phoneme rules) with no duplicates", () => {
    const lx = lexemes(pls);
    expect(lx.length).toBe(entries.length);
    expect((pls.match(/<lexeme>/g) || []).length).toBe(entries.length);
    expect(pls).not.toMatch(/<phoneme[ >]/);
    for (const l of lx) {
      expect(l.kind).toBe("alias");
      expect(unescape(l.value).trim().length).toBeGreaterThan(0);
      expect(unescape(l.value)).not.toMatch(/[<>&]/);
      expect(unescape(l.value), l.grapheme).not.toMatch(/-/); // hyphens can be read as pauses
    }
    const g = lx.map((l) => l.grapheme);
    expect(new Set(g).size).toBe(g.length);
  });

  it("lists phrases before the single words they contain", () => {
    const g = lexemes(pls).map((l) => unescape(l.grapheme));
    for (const phrase of g.filter((x) => /[\s,]/.test(x))) {
      for (const word of phrase.split(/[\s,]+/).filter(Boolean)) {
        const wi = g.indexOf(word);
        if (wi >= 0) expect(g.indexOf(phrase), phrase + " before " + word).toBeLessThan(wi);
      }
    }
    for (const poss of g.filter((x) => /['’]s$/.test(x))) {
      const base = poss.replace(/['’]s$/, "");
      if (g.includes(base)) expect(g.indexOf(poss)).toBeLessThan(g.indexOf(base));
    }
  });

  it("enforces the standing rules: Job rhymes with robe, kilometers is American", () => {
    const byG = new Map(entries.map((e) => [e.grapheme, e]));
    const job = byG.get("Job");
    expect(job).toBeDefined();
    expect(job!.ipa).toBe("dʒoʊb");
    expect(job!.alias).toBe("Jobe");
    expect(job!.say).toMatch(/long O, rhymes with robe/);
    expect(byG.get("Job’s")!.alias).toBe("Jobe’s");
    expect(byG.get("Job's")!.alias).toBe("Jobe's");
    for (const k of ["kilometers", "kilometer"]) expect(byG.has(k), k).toBe(true);
    expect(byG.get("kilometers")!.ipa).toBe("kɪˈlɑmɪtərz");
    expect(byG.get("kilometer")!.ipa).toBe("kɪˈlɑmɪtər");
    // Offline substitution behaves: Job -> Jobe, but Jobab and lowercase "job" untouched.
    const { text } = dict.applyAliases("Job’s friends met Job and Jobab; he had a job. 650 km.", entries) as { text: string };
    expect(text).toBe("Jobe’s friends met Jobe and Jobab; he had a job. 650 KILL uh meeters.");
  });

  it("covers the key Old and New Testament names", () => {
    const g = new Set(entries.map((e) => e.grapheme));
    const required = [
      "Melchizedek", "Chedorlaomer", "Zelophehad", "Bezalel", "Oholiab", "Mephibosheth", "Ahithophel", "Sennacherib", "Zerubbabel", "Artaxerxes", "Nebuchadnezzar", "Nebuzaradan",
      "Maher-shalal-hash-baz", "Shear-jashub", "Jehoiachin", "Habakkuk", "Zephaniah", "Malachi", "Abednego", "Belshazzar",
      "Capernaum", "Bethsaida", "Gennesaret", "Zacchaeus", "Bartimaeus", "Gethsemane", "Syrophoenician", "Areopagus", "Eutychus", "Puteoli", "Talitha koum", "Ephphatha",
      "Epaphroditus", "Onesiphorus", "Diotrephes", "Hierapolis", "Colossae", "Thyatira", "Nicolaitans", "Apollyon", "Euodia", "Syntyche",
    ];
    for (const r of required) expect(g.has(r), r).toBe(true);
    for (const grp of ["ot-pentateuch-history", "ot-poetry-prophets", "nt-gospels-acts", "nt-epistles-revelation"]) {
      expect(entries.filter((e) => e.group === grp).length, grp).toBeGreaterThan(20);
    }
  });

  it("keeps src/data/pronunciation-guide.json in sync with the PLS dictionary", () => {
    const lx = lexemes(pls).map((l) => ({ grapheme: unescape(l.grapheme), alias: unescape(l.value) }));
    expect(guide.count).toBe(lx.length);
    expect(guide.entries.map((e) => e.term)).toEqual(lx.map((l) => l.grapheme));
    expect(guide.entries.map((e) => e.alias)).toEqual(lx.map((l) => l.alias));
    expect(guide.entries.map((e) => e.term)).toEqual(entries.map((e) => e.grapheme));
    for (const [i, e] of guide.entries.entries()) {
      expect(e.say.length).toBeGreaterThan(0);
      expect(e.ipa).toBe("/" + entries[i].ipa + "/");
    }
    expect(pls).toBe(dict.renderPls(entries));
    expect(read("src/data/pronunciation-guide.json")).toBe(dict.renderGuide(entries));
  });

  it("does not change ElevenLabs request bodies until the dictionary is uploaded", () => {
    const cfg = JSON.parse(read("data/elevenlabs-pronunciation-dictionary.json"));
    expect(cfg).toHaveProperty("pronunciation_dictionary_id");
    expect(cfg).toHaveProperty("version_id");
    const loc = dict.loadLocators(root, {});
    if (!cfg.pronunciation_dictionary_id) expect(loc).toBeNull();
    const envLoc = dict.loadLocators(root, { ELEVENLABS_PRONUNCIATION_DICTIONARY_ID: "abc", ELEVENLABS_PRONUNCIATION_DICTIONARY_VERSION_ID: "v1" });
    expect(envLoc).toEqual({ pronunciation_dictionary_id: "abc", version_id: "v1" });
    const py = execFileSync("python3", ["-c", "import sys, json; sys.path.insert(0, sys.argv[1]); import pronunciation_dictionary as p; print(json.dumps(p.tts_body('Job', 'eleven_multilingual_v2')))", path.join(root, "scripts/lib")], {
      encoding: "utf8",
      env: { ...process.env, ELEVENLABS_PRONUNCIATION_DICTIONARY_ID: "", ELEVENLABS_PRONUNCIATION_DICTIONARY_VERSION_ID: "" },
    });
    if (!cfg.pronunciation_dictionary_id) expect(JSON.parse(py)).toEqual({ text: "Job", model_id: "eleven_multilingual_v2" });
  });
});
