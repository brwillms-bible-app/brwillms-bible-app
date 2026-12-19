// Automated speaker check for narration scripts (Barry, Dec 12, 2026).
//
// Why: Luke 1:46-55 (Mary's song) and Elizabeth's lines were recorded in the narrator's voice, and nobody noticed
// until Barry heard it. This check reads every book's narration script and its BSB text and flags:
//   1. narrator-in-open-quote      a line the narrator reads while a quotation is still open in the BSB text
//   2. character-outside-quote     a line a character voice reads while no quotation is open
//   3. female-speaker-male-voice / male-speaker-female-voice   speaker gender vs. the assigned voice's gender
//   4. no-voice                    a speaking character with no voice in the cast (it would fall back to Roger)
//      british-voice               any voice labelled with a British accent
//      unknown-voice               a voice id that is not in the voice catalog (gender/accent unknown)
//      voice-outside-cast          a voice that is not one of the six cast voices Barry confirmed (see config)
//
// Quote state is tracked over the BSB text of the whole book, across verse and chapter boundaries, because a speech
// that spans several verses (poetry especially) has no opening mark on the later verses. Script segments are
// aligned to the BSB text by letters and digits only (quote marks and punctuation ignored).
//
// Plain ES module with no dependencies so vitest, the CLI (scripts/speaker-check.mjs) and the recording gate all use it.
import fs from "node:fs";
import path from "node:path";

const OPEN = new Set(["\u201C"]);
const CLOSE = new Set(["\u201D"]);
const isAlnum = (c) => /[\p{L}\p{N}]/u.test(c);

/** Every book that has a non-empty narration script under <root>/src/data/narration-scripts. */
export function discoverBooks(root) {
  const dir = path.join(root, "src/data/narration-scripts");
  if (!fs.existsSync(dir)) return [];
  const books = [];
  for (const f of fs.readdirSync(dir).filter((n) => n.endsWith(".json")).sort()) {
    const data = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
    if (!Array.isArray(data.scenes) || data.scenes.length === 0) continue;
    const id = f.replace(/\.json$/, "");
    books.push({ id, scriptFile: path.join(dir, f), bsbFile: path.join(root, "src/data", "bsb-" + id + ".json") });
  }
  return books;
}

/** Build the quote-state stream for a BSB file: one entry per letter or digit. */
export function buildStream(bsb) {
  let text = "";
  const inside = [];
  const verseAt = [];
  const chapterAt = [];
  const verseStart = new Map();
  // A stack of the quotation marks that are open. A double mark opens/closes a speech, a single mark a quote inside it.
  // A right single mark (U+2019) is an apostrophe unless it closes a single quote, so it only pops when it is not
  // followed by a letter. A double mark at the very start of a verse while a speech is open is the usual BSB
  // "new paragraph, same speech" reopening, so it does not nest.
  const stack = [];
  for (const ch of bsb.chapters) {
    for (const v of ch.verses) {
      verseStart.set(ch.chapter + ":" + v.verse, text.length);
      const chars = [...v.text];
      for (let k = 0; k < chars.length; k++) {
        const c = chars[k];
        if (OPEN.has(c)) {
          const atStart = chars.slice(0, k).every((x) => !isAlnum(x));
          if (!(atStart && stack.length && stack[stack.length - 1] === "d")) stack.push("d");
        } else if (CLOSE.has(c)) {
          const i = stack.lastIndexOf("d");
          if (i >= 0) stack.length = i;
        } else if (c === "\u2018") stack.push("s");
        else if (c === "\u2019") {
          if (stack.length && stack[stack.length - 1] === "s" && !(chars[k + 1] && isAlnum(chars[k + 1]))) stack.pop();
        } else if (c === '"') {
          const i = stack.lastIndexOf("d");
          if (i >= 0) stack.length = i; else stack.push("d");
        } else if (isAlnum(c)) {
          text += c.toLowerCase();
          inside.push(stack.length > 0);
          verseAt.push(v.verse);
          chapterAt.push(ch.chapter);
        }
      }
    }
  }
  return { text, inside, verseAt, chapterAt, verseStart };
}

const norm = (s) => {
  let o = "";
  for (const c of s) if (isAlnum(c)) o += c.toLowerCase();
  return o;
};

/** Align one scene's segments to the stream. Returns [{start,end}|null] per segment. */
function alignScene(stream, scene) {
  const m = /(\d+):(\d+)/.exec(scene.passage || "");
  const sceneStart = (m && stream.verseStart.get(m[1] + ":" + m[2])) ?? 0;
  let cursor = sceneStart;
  return scene.segments.map((seg) => {
    const k = norm(seg.text || "");
    if (!k) return null;
    for (const from of [cursor, sceneStart, 0]) {
      let i = stream.text.indexOf(k, from);
      if (i < 0 && k.length > 40) i = stream.text.indexOf(k.slice(0, 40), from);
      if (i >= 0) {
        cursor = i + k.length;
        return { start: i, end: Math.min(i + k.length, stream.text.length) };
      }
    }
    return null;
  });
}

/** Resolve a speaker id to a voice, the same way src/lib/speech/voices.ts does, using defaults only (no env). */
export function makeResolver(voicesJson) {
  const roles = voicesJson.roles;
  const aliases = Object.fromEntries(Object.entries(voicesJson.aliases || {}).filter(([k]) => k !== "_note"));
  const narratorId = roles.narrator.defaultVoiceId;
  const idForEnv = (env) => {
    for (const r of Object.values(roles)) if (r.voiceEnv === env && (r.defaultVoiceId || "").trim()) return r.defaultVoiceId.trim();
    return "";
  };
  return function resolve(speaker) {
    if (speaker === "narrator") return { role: "narrator", voiceId: narratorId, explicit: true };
    const role = Object.prototype.hasOwnProperty.call(roles, speaker) ? speaker : aliases[speaker];
    const cfg = role ? roles[role] : undefined;
    if (cfg) {
      const own = (cfg.defaultVoiceId || "").trim();
      if (own) return { role, voiceId: own, explicit: true };
      for (const env of cfg.fallbackEnvs || []) {
        const id = idForEnv(env);
        if (id && id !== narratorId) return { role, voiceId: id, explicit: true };
      }
    }
    return { role: role || null, voiceId: narratorId, explicit: false };
  };
}

/**
 * Check one book. Returns { book, segments, aligned, unaligned, findings }.
 * finding = { rule, scene, passage, verses, speaker, voiceId, voiceName, text, detail }
 */
export function checkBook({ book, script, bsb, voices, catalog, config }) {
  const resolve = makeResolver(voices);
  const stream = buildStream(bsb);
  const female = new Set(config.femaleSpeakers);
  const male = new Set(config.maleSpeakers);
  const nonHuman = new Set(Object.keys(config.nonHumanReadByRoger));
  const unquotedBook = new Set((config.unquotedDiscourseSpeakers && config.unquotedDiscourseSpeakers[book]) || []);
  const six = new Map(Object.entries(config.sixVoices).map(([id, name]) => [id, name]));
  const findings = [];
  let segments = 0, aligned = 0, unaligned = 0;
  const add = (rule, scene, seg, r, detail) =>
    findings.push({
      rule, scene: scene.sceneId, passage: scene.passage, verses: seg.verses, chapter: seg.chapter, speaker: seg.speaker,
      voiceId: r.voiceId, voiceName: (catalog.voices[r.voiceId] || {}).name || r.voiceId, text: (seg.text || "").slice(0, 90), detail,
    });
  for (const scene of script.scenes) {
    const spans = alignScene(stream, scene);
    scene.segments.forEach((seg, i) => {
      segments++;
      const r = resolve(seg.speaker);
      const isNarrator = seg.speaker === "narrator";
      const span = spans[i];
      if (!span) unaligned++;
      else {
        aligned++;
        let inside = 0;
        for (let j = span.start; j < span.end; j++) if (stream.inside[j]) inside++;
        const frac = inside / Math.max(1, span.end - span.start);
        const where = "BSB " + stream.chapterAt[span.start] + ":" + stream.verseAt[span.start] + ", " + Math.round(frac * 100) + "% of the line is inside a quotation";
        if (isNarrator && frac >= 0.5) add("narrator-in-open-quote", scene, seg, r, "The narrator reads a line while a quotation is open (" + where + ").");
        if (!isNarrator && frac < 0.5 && !(seg.quoted === false && unquotedBook.has(seg.speaker))) add("character-outside-quote", scene, seg, r, "A character voice reads narration, no quotation is open (" + where + ").");
      }
      if (isNarrator) return;
      const cat = catalog.voices[r.voiceId];
      if (!r.explicit && !nonHuman.has(seg.speaker)) add("no-voice", scene, seg, r, "Speaker \"" + seg.speaker + "\" has no voice in the cast; it is read by the narrator (Roger).");
      if (!six.has(r.voiceId)) add("voice-outside-cast", scene, seg, r, "Voice " + ((cat && cat.name) || r.voiceId) + " is not one of the six cast voices (" + [...six.values()].join(", ") + ").");
      if (!cat) add("unknown-voice", scene, seg, r, "Voice id " + r.voiceId + " is not in tests/fixtures/speaker-check/voice-catalog.json.");
      else {
        if (/brit|\bgb\b|\buk\b|scottish|irish|welsh/i.test(cat.accent || "")) add("british-voice", scene, seg, r, "Voice " + cat.name + " has accent \"" + cat.accent + "\".");
        if (female.has(seg.speaker) && cat.gender === "male") add("female-speaker-male-voice", scene, seg, r, "\"" + seg.speaker + "\" is female but voice " + cat.name + " is male.");
        if (male.has(seg.speaker) && cat.gender === "female") add("male-speaker-female-voice", scene, seg, r, "\"" + seg.speaker + "\" is male but voice " + cat.name + " is female.");
      }
    });
  }
  return { book, segments, aligned, unaligned, findings };
}

export const RULES = [
  "narrator-in-open-quote", "character-outside-quote", "female-speaker-male-voice", "male-speaker-female-voice",
  "no-voice", "british-voice", "unknown-voice", "voice-outside-cast",
];

/** Load everything for a root (a repo or worktree) and check the chosen books (default: all with scripts). */
export function checkRoot({ root, voicesFile, catalogFile, config, only }) {
  const voices = JSON.parse(fs.readFileSync(voicesFile, "utf8"));
  const catalog = JSON.parse(fs.readFileSync(catalogFile, "utf8"));
  const results = [];
  for (const b of discoverBooks(root)) {
    if (only && only.length && !only.includes(b.id) && !only.includes(b.id.split("-")[0])) continue;
    if (!fs.existsSync(b.bsbFile)) { results.push({ book: b.id, error: "no BSB file " + b.bsbFile, findings: [], segments: 0, aligned: 0, unaligned: 0 }); continue; }
    const script = JSON.parse(fs.readFileSync(b.scriptFile, "utf8"));
    const bsb = JSON.parse(fs.readFileSync(b.bsbFile, "utf8"));
    results.push(checkBook({ book: b.id, script, bsb, voices, catalog, config }));
  }
  return results;
}

export function countByRule(findings) {
  const out = {};
  for (const f of findings) out[f.rule] = (out[f.rule] || 0) + 1;
  return out;
}
