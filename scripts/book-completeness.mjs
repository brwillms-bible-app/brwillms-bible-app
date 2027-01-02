#!/usr/bin/env node
// Book completeness check: one gap list per book against docs/book-definition-of-done.md.
//
//   node scripts/book-completeness.mjs                      all enabled books (same as --all)
//   node scripts/book-completeness.mjs --all
//   node scripts/book-completeness.mjs --book ruth --book luke
//   node scripts/book-completeness.mjs --book numbers       a registered book that is not enabled yet
//   node scripts/book-completeness.mjs --strict             exit 1 if any checked book has gaps
//   node scripts/book-completeness.mjs --json               machine-readable report
//   node scripts/book-completeness.mjs --root <dir>         check another checkout (read-only)
//   node scripts/book-completeness.mjs --gaps <dir>         also write <dir>/<slug>.md gap lists
//
// Exit code 0 = ran fine (gaps may exist), 1 = --strict and at least one gap, 2 = bad usage.
// Read-only: never writes inside the repo unless --gaps points somewhere.
//
// Status per area: PASS (nothing open), GAP (something missing or wrong), MANUAL (needs a human check,
// e.g. QA screens or levelling records; never counted as a gap and never counted as a pass).
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const root = path.resolve(opt("--root") || path.join(here, ".."));
const strict = args.includes("--strict");
const asJson = args.includes("--json");
const gapsDir = opt("--gaps");
const wanted = args.flatMap((a, i) => (a === "--book" ? [args[i + 1]] : []));
const known = new Set(["--book", "--all", "--strict", "--json", "--root", "--gaps", "--help", "-h"]);
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a.startsWith("-") && !known.has(a)) { console.error("unknown option " + a); process.exit(2); }
  if (a === "--book" || a === "--root" || a === "--gaps") i++;
}
if (args.includes("--help") || args.includes("-h")) {
  console.log(fs.readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(1, 14).map((l) => l.replace(/^\/\/ ?/, "")).join("\n"));
  process.exitCode = 0;
}

const P = (...p) => path.join(root, ...p);
const exists = (rel) => fs.existsSync(P(rel));
const readJson = (rel) => JSON.parse(fs.readFileSync(P(rel), "utf8"));
const publicFile = (url) => (typeof url === "string" && url.startsWith("/") ? "public" + url : null);
const fileOk = (url) => { const f = publicFile(url); return Boolean(f && fs.existsSync(P(f)) && fs.statSync(P(f)).size > 0); };
const md5 = (rel) => crypto.createHash("md5").update(fs.readFileSync(P(rel))).digest("hex");
const ext = (u) => (String(u || "").match(/\.([a-z0-9]+)$/i) || [, ""])[1].toLowerCase();
const PLACEHOLDER = /coming-soon|placeholder|art-coming/i;

// ---------------------------------------------------------------- books
const ALWAYS_OPEN = ["genesis", "john", "luke"]; // not in the OT registry; open unless removed from books.ts
function bookCatalog() {
  const out = [];
  for (const f of fs.readdirSync(P("src/data/books")).filter((n) => n.endsWith(".json")).sort()) {
    const slug = f.replace(/\.json$/, "");
    const index = readJson("src/data/books/" + f);
    const enabled = ALWAYS_OPEN.includes(slug) ? true : index.enabled === true;
    out.push({ slug, name: index.name || slug, enabled, index });
  }
  return out;
}
const catalog = bookCatalog();
let books;
if (wanted.length) {
  books = [];
  for (const w of wanted) {
    const b = catalog.find((x) => x.slug === w);
    if (!b) { console.error("unknown book slug: " + w + " (known: " + catalog.map((x) => x.slug).join(", ") + ")"); process.exit(2); }
    if (!books.includes(b)) books.push(b);
  }
} else {
  // Canonical Bible order for every report (books missing from this list sort last, by file name).
  const ORDER = ["genesis", "exodus", "leviticus", "numbers", "deuteronomy", "joshua", "judges", "ruth", "1-samuel", "2-samuel", "1-kings", "2-kings", "1-chronicles", "2-chronicles", "ezra", "nehemiah", "esther", "job", "psalms", "proverbs", "ecclesiastes", "song-of-solomon", "isaiah", "jeremiah", "lamentations", "ezekiel", "daniel", "hosea", "joel", "amos", "obadiah", "jonah", "micah", "nahum", "habakkuk", "zephaniah", "haggai", "zechariah", "malachi", "matthew", "mark", "luke", "john", "acts", "romans", "1-corinthians", "2-corinthians", "galatians", "ephesians", "philippians", "colossians", "1-thessalonians", "2-thessalonians", "1-timothy", "2-timothy", "titus", "philemon", "hebrews", "james", "1-peter", "2-peter", "1-john", "2-john", "3-john", "jude", "revelation"];
  const rank = (s) => (ORDER.includes(s) ? ORDER.indexOf(s) : ORDER.length);
  books = catalog.filter((b) => b.enabled).sort((a, b) => rank(a.slug) - rank(b.slug));
}

// ---------------------------------------------------------------- shared data
const audio = exists("src/data/audio.json") ? readJson("src/data/audio.json") : { entries: [], chapters: [] };
const periods = exists("src/data/timeline/periods.json") ? readJson("src/data/timeline/periods.json").periods || [] : [];
const chrono = exists("src/data/timeline/book-chronology.json") ? readJson("src/data/timeline/book-chronology.json").ranks || {} : {};
const triviaSrc = exists("src/lib/trivia.ts") ? fs.readFileSync(P("src/lib/trivia.ts"), "utf8") : "";
const cardsSrc = exists("src/lib/cards.ts") ? fs.readFileSync(P("src/lib/cards.ts"), "utf8") : "";
const frontStills = {};
for (const m of cardsSrc.matchAll(/^\s*"([^"]+)":\s*\{\s*src:\s*"([^"]+)"/gm)) frontStills[m[1]] = m[2];

function triviaRegistered(slug) {
  const block = triviaSrc.slice(triviaSrc.indexOf("const SETS"), triviaSrc.indexOf("};", triviaSrc.indexOf("const SETS")));
  const imported = new RegExp("import\\s+(\\w+)\\s+from\\s+\"@/data/trivia/" + slug + "\\.json\"").exec(triviaSrc);
  if (!imported) return false;
  return new RegExp("(^|[\\s{,])(\"?" + slug + "\"?)\\s*:\\s*" + imported[1] + "\\b", "m").test(block);
}

// Official BSB text, keyed "Book c:v".
const official = new Map();
if (exists("data/bsb-official.txt")) {
  for (const line of fs.readFileSync(P("data/bsb-official.txt"), "utf8").replace(/^\uFEFF/, "").split(/\r?\n/)) {
    const i = line.indexOf("\t");
    if (i > 0) official.set(line.slice(0, i).trim(), line.slice(i + 1).trim());
  }
}

function bsbFiles(slug) {
  if (slug === "genesis") return fs.readdirSync(P("src/data")).filter((f) => /^bsb-genesis-.*\.json$/.test(f)).map((f) => "src/data/" + f);
  return exists("src/data/bsb-" + slug + ".json") ? ["src/data/bsb-" + slug + ".json"] : [];
}
function loadBsb(slug) {
  const chapters = new Map();
  for (const f of bsbFiles(slug)) for (const c of readJson(f).chapters || []) chapters.set(c.chapter, c.verses || []);
  return chapters;
}

// Maps from maps.json plus every per-book maps file.
const allMaps = {};
if (exists("src/data/maps.json")) Object.assign(allMaps, readJson("src/data/maps.json").maps || {});
if (exists("src/data/maps")) for (const f of fs.readdirSync(P("src/data/maps")).filter((n) => n.endsWith(".json"))) Object.assign(allMaps, readJson("src/data/maps/" + f).maps || {});

// Reference parsing: "Ruth 1:6-18", "Leviticus 2:1-3:17", "Genesis 1".
function parseRef(ref) {
  const m = /^\s*((?:\d\s)?[A-Za-z][A-Za-z ]*?)\s+(\d+)(?::(\d+))?(?:\s*[-\u2013]\s*(?:(\d+):)?(\d+))?\s*$/.exec(String(ref || ""));
  if (!m) return null;
  const sc = Number(m[2]);
  const sv = m[3] ? Number(m[3]) : 1;
  let ec = sc, ev;
  if (m[5] !== undefined) { if (m[4]) { ec = Number(m[4]); ev = Number(m[5]); } else if (m[3]) { ev = Number(m[5]); } else { ec = Number(m[5]); ev = Infinity; } }
  else ev = m[3] ? sv : Infinity;
  return { book: m[1].trim(), sc, sv, ec, ev };
}
const key = (c, v) => c * 100000 + (Number.isFinite(v) ? v : 99999);
function overlaps(a, b) { return a && b && a.book === b.book && key(a.sc, a.sv) <= key(b.ec, b.ev) && key(b.sc, b.sv) <= key(a.ec, a.ev); }
function contains(outer, inner) { return outer && inner && outer.book === inner.book && key(outer.sc, outer.sv) <= key(inner.sc, inner.sv) && key(outer.ec, outer.ev) >= key(inner.ec, inner.ev); }

// ffprobe (optional) for the audio media standard.
const haveProbe = spawnSync("ffprobe", ["-version"], { encoding: "utf8" }).status === 0;
const probeCache = new Map();
function probe(rel) {
  if (!haveProbe) return null;
  if (probeCache.has(rel)) return probeCache.get(rel);
  const r = spawnSync("ffprobe", ["-v", "error", "-show_entries", "stream=codec_name,channels,bit_rate", "-of", "json", P(rel)], { encoding: "utf8" });
  let out = null;
  try { const s = JSON.parse(r.stdout).streams[0]; out = { codec: s.codec_name, channels: s.channels, kbps: Math.round(Number(s.bit_rate) / 1000) }; } catch { out = null; }
  probeCache.set(rel, out);
  return out;
}

// Speaker check (scripts/speaker-check.mjs --strict --json), run once.
let speaker = null;
async function speakerResults() {
  if (speaker) return speaker;
  speaker = { byBook: new Map(), error: null };
  const lib = P("scripts/lib/speakerCheck.mjs");
  const cfg = P("scripts/lib/speakerCheckConfig.mjs");
  const voicesFile = P("src/data/voices.json");
  const catalogFile = P("tests/fixtures/speaker-check/voice-catalog.json");
  for (const f of [lib, cfg, voicesFile, catalogFile]) if (!fs.existsSync(f)) { speaker.error = "speaker check file missing: " + path.relative(root, f); return speaker; }
  try {
    const { checkRoot } = await import(pathToFileURL(lib).href);
    const config = (await import(pathToFileURL(cfg).href)).default;
    // Same inputs as: node scripts/speaker-check.mjs --strict --json
    for (const b of checkRoot({ root, voicesFile, catalogFile, config, only: [] })) {
      const slug = b.book.startsWith("genesis") ? "genesis" : b.book;
      const cur = speaker.byBook.get(slug) || { parts: [], findings: 0, counts: {} };
      cur.parts.push(b.book);
      const counts = {};
      for (const f of b.findings || []) counts[f.rule] = (counts[f.rule] || 0) + 1;
      cur.findings += (b.findings || []).length + (b.error ? 1 : 0);
      for (const [k, v] of Object.entries(counts)) cur.counts[k] = (cur.counts[k] || 0) + v;
      speaker.byBook.set(slug, cur);
    }
  } catch (e) { speaker.error = "speaker check failed: " + (e && e.message); }
  return speaker;
}

// Character portraits across every registered book, to find reused art (art-rules.md: reuse allowed for the
// same character, but the card back must say so).
function portraitIndex() {
  const byHash = new Map();
  for (const b of catalog) {
    const f = "src/data/cards/" + b.slug + ".json";
    if (!exists(f)) continue;
    for (const c of readJson(f).cards || []) {
      if (c.type !== "character") continue;
      const p = c.portrait || c.art || frontStills[c.id];
      if (!fileOk(p)) continue;
      const h = md5(publicFile(p));
      if (!byHash.has(h)) byHash.set(h, []);
      byHash.get(h).push({ slug: b.slug, card: c });
    }
  }
  return byHash;
}
const portraitsByHash = portraitIndex();
const REUSE_NOTE = /same (person|man|woman|character|miracle)|seen (him|her|them) before|as in (genesis|exodus|leviticus|numbers|deuteronomy|joshua|ruth|john|luke)/i;
const cardText = (c) => [c.back, c.backNote, c.reuseNote, c.note, c.blurb, c.keyMoment].filter((x) => typeof x === "string").join(" ");

// Scene painting hashes across every registered book (scene paintings must be unique).
function sceneArtIndex() {
  const byHash = new Map();
  for (const b of catalog) for (const s of b.index.scenes || []) {
    if (!fileOk(s.thumbnail)) continue;
    const h = md5(publicFile(s.thumbnail));
    if (!byHash.has(h)) byHash.set(h, []);
    byHash.get(h).push(b.slug + ":" + s.id);
  }
  return byHash;
}
const sceneArtByHash = sceneArtIndex();

// Global character card index (by id and by characterId) for cross-book cardId verification.
const allCharCardsById = new Map();
const allCharCardsByCharId = new Map();
for (const b of catalog) {
  const f = "src/data/cards/" + b.slug + ".json";
  if (!exists(f)) continue;
  for (const c of readJson(f).cards || []) {
    if (c.type !== "character") continue;
    if (!allCharCardsById.has(c.id)) allCharCardsById.set(c.id, { slug: b.slug, card: c });
    if (c.characterId) {
      if (!allCharCardsByCharId.has(c.characterId)) allCharCardsByCharId.set(c.characterId, []);
      allCharCardsByCharId.get(c.characterId).push({ slug: b.slug, card: c });
    }
  }
}

// Named biblical figures + heavenly figures awaiting commissioned portrait cards (Dec 21, 2026 audit).
// Emptied Dec 21, 2026: all 27 approved portraits (25 named people + 2 light-only heavenly figures) are wired,
// so every cast member across all 66 books must now resolve to a portrait card (or be marked minorRole: true).
// Any cast member without a card NOT in this list (and not marked minorRole: true) fails --strict.
const PENDING_PORTRAIT_ALLOWLIST = new Set([]);

// Verify chapter-reader painting & plain-reading wiring globally so multi-chapter / non-inline books never regress.
const chapterWiringGaps = [];
{
  const plainSrc = exists("src/lib/plainReading.ts") ? fs.readFileSync(P("src/lib/plainReading.ts"), "utf8") : "";
  if (!plainSrc.includes("chapterStudyScenes")) {
    chapterWiringGaps.push("src/lib/plainReading.ts: chapterHasBuiltScene must use chapterStudyScenes (multi-chapter range check)");
  }
  for (const routeFile of ["src/app/book/[slug]/[chapter]/page.tsx", "src/app/read/[slug]/[chapter]/page.tsx"]) {
    const rSrc = exists(routeFile) ? fs.readFileSync(P(routeFile), "utf8") : "";
    if (!rSrc.includes("chapterStudyScenes")) {
      chapterWiringGaps.push(routeFile + " does not wire chapterStudyScenes for chapter artwork");
    }
    if (!rSrc.includes("chapterHasBuiltScene")) {
      chapterWiringGaps.push(routeFile + " does not gate ILLUSTRATED_SCENES_COMING_NOTE with chapterHasBuiltScene");
    }
  }
}


// ---------------------------------------------------------------- checks
const AREAS = [
  ["text", "BSB text"],
  ["quiz", "Quiz"],
  ["checkpoints", "Checkpoints"],
  ["scenes", "Scenes"],
  ["timeline", "Timeline"],
  ["maps", "Maps"],
  ["paintings", "Scene paintings"],
  ["portraits", "Portraits"],
  ["audio", "Audio"],
  ["speakers", "Speaker check"],
  ["qa", "QA"],
];

function area() { return { gaps: [], notes: [], manual: [] }; }
function done(a) { a.status = a.gaps.length ? "GAP" : a.manual.length ? "MANUAL" : "PASS"; return a; }

// Verse-to-scene coverage against the bundled BSB text.
function verseCoverage(slug, name, scenes) {
  const bsb = loadBsb(slug);
  if (!bsb.size) return null;
  const all = [];
  for (const ch of [...bsb.keys()].sort((a, b) => a - b)) for (const v of bsb.get(ch)) all.push([ch, v.verse]);
  const covered = new Set();
  const unparsed = [];
  for (const s of scenes) {
    if (s.status !== "built") continue;
    const ref = parseRef(s.reference);
    if (!ref) { unparsed.push(s.id); continue; }
    for (const [ch, v] of all) {
      const k = ch * 100000 + v;
      if (k >= key(ref.sc, ref.sv) && k <= key(ref.ec, ref.ev)) covered.add(ch + ":" + v);
    }
  }
  const missing = all.filter(([ch, v]) => !covered.has(ch + ":" + v));
  return { total: all.length, missing, unparsed };
}
function formatVerseRanges(missing) {
  const out = [];
  let start = null, prev = null;
  const label = ([c, v]) => c + ":" + v;
  const flush = () => { if (start) out.push(label(start) === label(prev) ? label(start) : label(start) + "-" + label(prev)); };
  for (const cur of missing) {
    if (prev && ((cur[0] === prev[0] && cur[1] === prev[1] + 1) || (cur[0] === prev[0] + 1 && cur[1] === 1))) { prev = cur; continue; }
    flush(); start = cur; prev = cur;
  }
  flush();
  return out;
}

function checkBook(b) {
  const slug = b.slug, idx = b.index, name = b.name;
  const scenes = [...(idx.scenes || [])].sort((x, y) => (x.order || 0) - (y.order || 0));
  const sceneIds = new Set(scenes.map((s) => s.id));
  const res = {};

  // BSB text
  {
    const a = area();
    const bsb = loadBsb(slug);
    if (!bsb.size) a.gaps.push("no bundled BSB text (src/data/bsb-" + slug + "*.json)");
    else if (!official.size) a.manual.push("data/bsb-official.txt missing; cannot compare");
    else {
      const bsbName = ({ Psalms: "Psalm", "Song of Songs": "Song of Solomon" })[name] || name;
      let n = 0; const diff = [], unknown = [], seen = new Set();
      for (const [ch, verses] of bsb) for (const v of verses) {
        n++;
        const k = bsbName + " " + ch + ":" + v.verse;
        seen.add(k);
        const o = official.get(k);
        if (o === undefined) unknown.push(k);
        else if (o !== String(v.text).trim()) diff.push(k);
      }
      const officialCount = [...official.keys()].filter((k) => k.startsWith(bsbName + " ") && /^\d+:\d+$/.test(k.slice(bsbName.length + 1))).length;
      if (diff.length) a.gaps.push(diff.length + " verse(s) differ from the official BSB: " + diff.slice(0, 5).join(", "));
      if (unknown.length) a.gaps.push(unknown.length + " verse(s) not in the official BSB: " + unknown.slice(0, 5).join(", "));
      const missing = officialCount - [...seen].filter((k) => official.has(k)).length;
      if (missing > 0) a.gaps.push(missing + " official BSB verse(s) missing from the bundled text (hard passages must stay)");
      a.summary = n + "/" + officialCount + " verses match official BSB";
    }
    res.text = done(a);
  }

  // Quiz + checkpoints
  const triviaFile = "src/data/trivia/" + slug + ".json";
  const trivia = exists(triviaFile) ? readJson(triviaFile) : null;
  const registered = triviaRegistered(slug);
  const bsb = loadBsb(slug);
  const quoteOk = (q) => {
    const p = q.proof;
    if (!p || typeof p.quote !== "string" || !p.quote.trim()) return false;
    let t = "";
    for (let v = p.verseStart; v <= p.verseEnd; v++) { const row = (bsb.get(p.chapter) || []).find((x) => x.verse === v); t += (row ? row.text : "") + " "; }
    return t.includes(p.quote);
  };
  const questionGaps = (qs, label) => {
    const out = [];
    const bad = (fn) => qs.filter(fn).map((q) => q.id);
    const opts = bad((q) => !Array.isArray(q.options) || q.options.length !== 3 || new Set(q.options).size !== 3);
    const ans = bad((q) => !Number.isInteger(q.answer) || !q.options || q.answer < 0 || q.answer >= q.options.length);
    const why = bad((q) => typeof q.why !== "string" || !q.why.trim());
    const quote = bad((q) => !quoteOk(q));
    if (opts.length) out.push(label + ": " + opts.length + " question(s) without exactly 3 distinct options: " + opts.slice(0, 5).join(", "));
    if (ans.length) out.push(label + ": " + ans.length + " question(s) with an invalid answer index: " + ans.slice(0, 5).join(", "));
    if (why.length) out.push(label + ": " + why.length + " question(s) without a one-line why: " + why.slice(0, 5).join(", "));
    if (quote.length) out.push(label + ": " + quote.length + " proof quote(s) not exact BSB: " + quote.slice(0, 5).join(", "));
    return out;
  };
  {
    const a = area();
    if (!trivia) a.gaps.push("no quiz file " + triviaFile);
    else {
      if (!registered) a.gaps.push("quiz exists but is not registered in src/lib/trivia.ts");
      const qs = trivia.questions || [];
      if (qs.length !== 15) a.gaps.push("quiz has " + qs.length + " questions (needs 15)");
      a.gaps.push(...questionGaps(qs, "quiz"));
      if (trivia.translation && trivia.translation !== "BSB") a.gaps.push("quiz translation is " + trivia.translation + ", not BSB");
    }
    a.summary = trivia ? (trivia.questions || []).length + " questions, " + (registered ? "registered" : "NOT registered") : "missing";
    res.quiz = done(a);
  }
  {
    const a = area();
    const cps = trivia ? trivia.checkpoints || [] : [];
    if (!cps.length) a.gaps.push("no section checkpoints");
    for (const c of cps) {
      if (!sceneIds.has(c.lastSceneId)) a.gaps.push("checkpoint " + c.id + " ends at unknown scene id '" + c.lastSceneId + "'");
      const n = (c.questions || []).length;
      if (n < 5 || n > 8) a.gaps.push("checkpoint " + c.id + " has " + n + " questions (needs 5-8)");
      a.gaps.push(...questionGaps(c.questions || [], "checkpoint " + c.id));
    }
    a.summary = cps.length + " checkpoints";
    res.checkpoints = done(a);
  }

  // Scenes
  {
    const a = area();
    if (!scenes.length) a.gaps.push("no scenes");
    const notBuilt = scenes.filter((s) => s.status !== "built").map((s) => s.id);
    if (notBuilt.length) a.gaps.push(notBuilt.length + " scene(s) not built: " + notBuilt.slice(0, 6).join(", "));
    const orders = scenes.map((s) => s.order);
    if (new Set(orders).size !== orders.length) a.gaps.push("duplicate scene order values");
    if (sceneIds.size !== scenes.length) a.gaps.push("duplicate scene ids");
    // 100% verse-to-scene coverage (Barry, Dec 28, 2026): every chapter and verse of the book must belong
    // to a dedicated built scene. Any unassigned verse is a gap, so --strict fails.
    const cov = verseCoverage(slug, name, scenes);
    if (cov) {
      if (cov.unparsed.length) a.gaps.push(cov.unparsed.length + " scene(s) with a reference that cannot be read: " + cov.unparsed.slice(0, 6).join(", "));
      if (cov.missing.length) {
        a.gaps.push(cov.missing.length + " of " + cov.total + " verse(s) are not in any built scene: " + formatVerseRanges(cov.missing).slice(0, 12).join("; ") + (cov.missing.length && formatVerseRanges(cov.missing).length > 12 ? "; ..." : ""));
      }
      a.summary = scenes.length + " scenes, " + (cov.total - cov.missing.length) + "/" + cov.total + " verses covered";
    } else {
      a.summary = scenes.length + " scenes";
    }
    res.scenes = done(a);
  }

  // Timeline
  {
    const a = area();
    const tl = idx.timelineIds || [];
    if (!tl.length) a.gaps.push("no timelineIds");
    for (const t of tl) if (!periods.some((p) => p.id === t)) a.gaps.push("timelineId '" + t + "' is not in periods.json");
    const badTl = scenes.filter((s) => !s.timelineId || !tl.includes(s.timelineId)).map((s) => s.id);
    if (badTl.length) a.gaps.push(badTl.length + " scene(s) without a timelineId from the book's eras: " + badTl.slice(0, 6).join(", "));
    const evs = idx.timelineEvents || [];
    for (const e of evs) if (e.sceneId && !sceneIds.has(e.sceneId)) a.gaps.push("timeline event " + e.id + " opens unknown scene '" + e.sceneId + "'");
    if (evs.length > 12) a.gaps.push(evs.length + " timeline events (at most 12)");
    const secs = idx.timelineSections || [];
    for (const s of secs) if (!sceneIds.has(s.fromSceneId)) a.gaps.push("timeline section " + s.id + " starts at unknown scene '" + s.fromSceneId + "'");
    if (scenes.length > 12 && !secs.length) a.gaps.push("long book (" + scenes.length + " scenes) has no timelineSections");
    if (secs.length && (secs.length < 5 || secs.length > 10)) a.gaps.push(secs.length + " timeline sections (needs 5-10)");
    if (secs.length && scenes.length && secs[0].fromSceneId !== scenes[0].id) a.gaps.push("first timeline section does not start at the first scene");
    if (!(slug in chrono)) a.gaps.push("no rank in timeline/book-chronology.json (order within its era)");
    let back = 0;
    const refKey = (r) => { const p = parseRef(r); return p ? key(p.sc, p.sv) : 0; };
    for (let i = 1; i < scenes.length; i++) if (refKey(scenes[i].reference) < refKey(scenes[i - 1].reference)) back++;
    if (back) a.notes.push(back + " scene(s) step back in reference order (fine for flashbacks; check)");
    a.summary = tl.join("/") + (secs.length ? ", " + secs.length + " sections" : evs.length ? ", " + evs.length + " events" : ", scenes as events");
    res.timeline = done(a);
  }

  // Maps
  {
    const a = area();
    const ids = new Set([idx.mapId, ...(idx.overviewMapIds || []), ...scenes.map((s) => s.mapId), ...(idx.media || []).filter((m) => m.kind === "map").map((m) => m.mapId)].filter(Boolean));
    if (!ids.size) a.gaps.push("no book or scene map wired");
    for (const id of ids) {
      const m = allMaps[id];
      if (!m) { a.gaps.push("map '" + id + "' is wired but not defined"); continue; }
      const labels = (m.focusPlaces && m.focusPlaces.length) ? m.focusPlaces.length : (m.places || []).length;
      if (labels < 2 || labels > 3) a.gaps.push("map '" + id + "' shows " + labels + " labels (needs 2-3)");
    }
    a.summary = ids.size + " map(s)";
    res.maps = done(a);
  }

  // Scene paintings
  {
    const a = area();
    const legacy = [], noPhone = [];
    for (const s of scenes) {
      const t = s.thumbnail;
      if (!t) { a.gaps.push("scene " + s.id + " has no painting"); continue; }
      if (PLACEHOLDER.test(t)) { a.gaps.push("scene " + s.id + " uses placeholder art " + t); continue; }
      if (!fileOk(t)) { a.gaps.push("scene " + s.id + " painting missing on disk: " + t); continue; }
      if (ext(t) === "svg") a.gaps.push("scene " + s.id + " uses a diagram (" + t + ") instead of a painting");
      else if (ext(t) !== "webp") legacy.push(s.id);
      const base = publicFile(t).replace(/\.[a-z0-9]+$/i, "");
      if (![base + "-phone.webp", base + "-sm.webp", base.replace(/\/art\//, "/art/phone/") + ".webp"].some((f) => fs.existsSync(P(f)))) noPhone.push(s.id);
      const same = (sceneArtByHash.get(md5(publicFile(t))) || []).filter((x) => x !== slug + ":" + s.id);
      if (same.length) a.gaps.push("scene " + s.id + " painting is identical to " + same.join(", "));
    }
    if (legacy.length) a.gaps.push(legacy.length + " scene painting(s) not WebP (legacy JPEG; media standard is WebP)");
    if (noPhone.length) a.gaps.push(noPhone.length + " scene painting(s) without a phone-sized version");
    // Verify every chapter covered by any built scene's passage range resolves a valid painting on disk.
    const coveredChapters = new Set();
    const paintedChapters = new Set();
    for (const s of scenes) {
      if (s.status !== "built") continue;
      const ref = parseRef(s.reference);
      if (!ref) continue;
      const okArt = Boolean(s.thumbnail && fileOk(s.thumbnail));
      for (let ch = ref.sc; ch <= ref.ec; ch++) {
        coveredChapters.add(ch);
        if (okArt) paintedChapters.add(ch);
      }
    }
    const unpaintedCovered = [...coveredChapters].filter((ch) => !paintedChapters.has(ch));
    if (unpaintedCovered.length) {
      a.gaps.push(unpaintedCovered.length + " covered chapter(s) resolve no valid painting: ch " + unpaintedCovered.slice(0, 8).join(", "));
    }
    for (const wg of chapterWiringGaps) a.gaps.push(wg);
    a.summary = scenes.filter((s) => s.thumbnail && fileOk(s.thumbnail)).length + "/" + scenes.length + " wired (" + paintedChapters.size + " ch)";
    res.paintings = done(a);
  }

  // Character portraits
  {
    const a = area();
    const cardsFile = "src/data/cards/" + slug + ".json";
    const cards = exists(cardsFile) ? readJson(cardsFile).cards || [] : [];
    const chars = cards.filter((c) => c.type === "character");
    if (!chars.length) a.gaps.push("no character cards/portraits for this book");
    const legacy = [], noPhone = [], reusedNoNote = [];
    const hashInBook = new Map();
    for (const c of chars) {
      const p = c.portrait || c.art || frontStills[c.id];
      if (c.comingSoon) a.gaps.push("character card " + c.id + " is marked coming soon");
      if (!p) { a.gaps.push("character card " + c.id + " has no portrait"); continue; }
      if (PLACEHOLDER.test(p)) { a.gaps.push("character card " + c.id + " uses placeholder art " + p); continue; }
      if (!fileOk(p)) { a.gaps.push("character card " + c.id + " portrait missing on disk: " + p); continue; }
      if (ext(p) !== "webp") legacy.push(c.id);
      const base = publicFile(p).replace(/\.[a-z0-9]+$/i, "");
      if (![base + "-phone.webp", base + "-sm.webp"].some((f) => fs.existsSync(P(f)))) noPhone.push(c.id);
      const h = md5(publicFile(p));
      if (!hashInBook.has(h)) hashInBook.set(h, []);
      hashInBook.get(h).push(c);
      const others = (portraitsByHash.get(h) || []).filter((x) => !(x.slug === slug && x.card.id === c.id));
      if (others.length && !REUSE_NOTE.test(cardText(c))) reusedNoNote.push(c.id + " = " + others.map((x) => x.slug + ":" + x.card.id).join("/"));
    }
    for (const [, list] of hashInBook) {
      const ids = new Set(list.map((c) => c.characterId || c.id));
      if (ids.size > 1) a.gaps.push("different characters share one portrait: " + list.map((c) => c.id).join(", "));
    }
    if (reusedNoNote.length) a.gaps.push(reusedNoNote.length + " reused portrait(s) without a same-person note on the card back: " + reusedNoNote.join("; "));
    const castFile = "src/data/cast/" + slug + ".json";
    if (exists(castFile)) {
      const cast = readJson(castFile).people || [];
      const cardChars = new Set(chars.map((c) => c.characterId));
      const awaitingPortrait = [];
      for (const p of cast) {
        if (["narrator", "the_lord", "the-lord"].includes(p.id) || p.minorRole) continue;
        if (p.cardId) {
          const linked = allCharCardsById.get(p.cardId);
          if (!linked) {
            a.gaps.push("cast member '" + p.id + "' references unknown cardId '" + p.cardId + "'");
            continue;
          }
          const lp = linked.card.portrait || linked.card.art || frontStills[linked.card.id];
          if (!lp || !fileOk(lp)) {
            a.gaps.push("cast member '" + p.id + "' linked card '" + p.cardId + "' is missing portrait file on disk");
            continue;
          }
          const lbase = publicFile(lp).replace(/\.[a-z0-9]+$/i, "");
          if (![lbase + "-phone.webp", lbase + "-sm.webp"].some((f) => fs.existsSync(P(f)))) {
            a.gaps.push("cast member '" + p.id + "' linked card '" + p.cardId + "' is missing phone portrait file on disk");
          }
          continue;
        }
        if (cardChars.has(p.id)) continue;
        const allowKey = slug + ":" + p.id;
        if (PENDING_PORTRAIT_ALLOWLIST.has(allowKey)) {
          awaitingPortrait.push(p.id);
        } else {
          const crossMatches = allCharCardsByCharId.get(p.id) || [];
          if (crossMatches.length) {
            a.gaps.push("cast member '" + p.id + "' is unlinked but matches existing card(s): " + crossMatches.map((m) => m.card.id + " (" + m.slug + ")").join(", "));
          } else {
            a.gaps.push("cast member '" + p.id + "' has no character card/portrait (link cardId, mark minorRole: true if unnamed/group, or add portrait)");
          }
        }
      }
      if (awaitingPortrait.length) {
        a.notes.push(awaitingPortrait.length + " named cast member(s) awaiting commissioned portrait: " + awaitingPortrait.join(", "));
      }
    }
    if (legacy.length) a.gaps.push(legacy.length + " portrait(s) not WebP (legacy JPEG; media standard is WebP)");
    if (noPhone.length) a.gaps.push(noPhone.length + " portrait(s) without a phone-sized version");
    a.manual.push("unique portrait backgrounds and age/appearance research need a visual review");
    a.summary = chars.length + " character card(s)";
    res.portraits = done(a);
  }

  // Audio
  {
    const a = area();
    const entries = (audio.entries || []).map((e) => ({ ...e, ref: parseRef(e.passage) })).filter((e) => e.ref && e.ref.book === name);
    const chapters = (audio.chapters || []).map((e) => ({ ...e, ref: parseRef(e.passage) })).filter((e) => e.ref && e.ref.book === name);
    const bsbCh = [...loadBsb(slug).keys()].sort((x, y) => x - y);
    const used = new Set();
    const missCh = [];
    for (const ch of bsbCh) {
      const e = chapters.find((c) => c.ref.sc === ch && c.ref.ec === ch);
      if (!e || !e.file) { missCh.push(ch); continue; }
      if (!fileOk(e.file)) { a.gaps.push("chapter " + ch + " audio file missing on disk: " + e.file); continue; }
      used.add(e.file);
    }
    if (missCh.length) {
      if (idx.textOnly) a.notes.push("read-only book (textOnly: true): " + missCh.length + "/" + bsbCh.length + " chapter recording(s) pending audio");
      else a.gaps.push(missCh.length + "/" + bsbCh.length + " chapter recording(s) missing: chapter " + missCh.join(", "));
    }
    const missSc = [], viaChapter = [];
    for (const s of scenes) {
      const r = parseRef(s.reference);
      const direct = entries.find((e) => e.file && overlaps(e.ref, r) && (contains(e.ref, r) || e.ref.sc === r?.sc));
      if (direct && fileOk(direct.file)) { used.add(direct.file); continue; }
      const cover = chapters.find((c) => c.file && fileOk(c.file) && contains(c.ref, r));
      if (cover) { viaChapter.push(s.id); used.add(cover.file); continue; }
      missSc.push(s.id);
    }
    if (missSc.length) {
      if (idx.textOnly) a.notes.push("read-only book (textOnly: true): " + missSc.length + "/" + scenes.length + " scene recording(s) pending audio");
      else a.gaps.push(missSc.length + "/" + scenes.length + " scene(s) without narration audio: " + missSc.slice(0, 8).join(", ") + (missSc.length > 8 ? ", ..." : ""));
    }
    if (viaChapter.length) a.notes.push(viaChapter.length + " scene(s) play a clip of the chapter recording");
    const mp3 = [...used].filter((f) => ext(f) === ".mp3" || ext(f) === "mp3");
    if (mp3.length) a.gaps.push(mp3.length + " legacy .mp3 file(s) in use (standard is mono AAC .m4a)");
    const offStd = [];
    for (const f of used) {
      if (ext(f) !== "m4a") continue;
      const p = probe(publicFile(f));
      if (p && (p.codec !== "aac" || p.channels !== 1 || p.kbps < 48 || p.kbps > 80)) offStd.push(f + " (" + p.codec + ", " + p.channels + "ch, " + p.kbps + " kbps)");
    }
    if (offStd.length) a.gaps.push(offStd.length + " file(s) not mono AAC ~64 kbps: " + offStd.slice(0, 4).join(", "));
    if (!haveProbe) a.notes.push("ffprobe not installed; codec/bitrate not checked");
    if (idx.textOnly) a.notes.push("book index is marked textOnly");
    if (used.size) a.manual.push("per-voice level normalization leaves no marker in the repo; confirm from the levelling record");
    a.summary = (bsbCh.length - missCh.length) + "/" + bsbCh.length + " chapters, " + (scenes.length - missSc.length) + "/" + scenes.length + " scenes";
    res.audio = done(a);
  }

  // Speaker check
  {
    const a = area();
    const sp = speaker;
    const scriptIds = slug === "genesis"
      ? fs.readdirSync(P("src/data/narration-scripts")).filter((f) => f.startsWith("genesis")).map((f) => f.replace(/\.json$/, ""))
      : [slug];
    const hasScript = scriptIds.some((id) => { const f = "src/data/narration-scripts/" + id + ".json"; return exists(f) && Array.isArray(readJson(f).scenes) && readJson(f).scenes.length > 0; });
    if (sp.error) { a.gaps.push(sp.error); }
    else if (!hasScript) a.gaps.push("no narration script with scenes, so speaker-check --strict cannot pass");
    else {
      const r = sp.byBook.get(slug);
      if (!r) a.gaps.push("speaker check returned no result for this book");
      else if (r.findings) a.gaps.push("speaker-check --strict: " + r.findings + " finding(s) (" + Object.entries(r.counts).map(([k, v]) => k + " " + v).join(", ") + ")");
      a.summary = r ? r.findings + " findings" : "not checked";
    }
    a.manual.push("six-voice cast audit sign-off (every role voiced, no British voices)");
    res.speakers = done(a);
  }

  // QA
  {
    const a = area();
    a.manual.push("QA at 390px, 1280px and 3440x1440, light and dark, is a human/browser check");
    res.qa = done(a);
  }
  return res;
}

await speakerResults();
const report = books.map((b) => {
  const areas = checkBook(b);
  const gaps = AREAS.flatMap(([k, label]) => areas[k].gaps.map((g) => ({ area: k, label, text: g })));
  return { slug: b.slug, name: b.name, enabled: b.enabled, complete: gaps.length === 0, gapCount: gaps.length, areas, gaps };
});

function gapListMd(r) {
  const lines = ["# " + r.name + " gap list", "", r.complete ? "No gaps found by the completeness check." : r.gapCount + " gap(s).", ""];
  for (const [k, label] of AREAS) {
    const a = r.areas[k];
    lines.push("## " + label + ": " + a.status);
    for (const g of a.gaps) lines.push("- [ ] " + g);
    for (const m of a.manual) lines.push("- (manual) " + m);
    for (const n of a.notes) lines.push("- (note) " + n);
    lines.push("");
  }
  return lines.join("\n");
}

if (gapsDir) {
  fs.mkdirSync(gapsDir, { recursive: true });
  for (const r of report) fs.writeFileSync(path.join(gapsDir, r.slug + ".md"), gapListMd(r));
}

const anyGaps = report.some((r) => r.gapCount > 0);
if (asJson) {
  console.log(JSON.stringify({ root, strict, areas: AREAS.map(([k, label]) => ({ key: k, label })), books: report }, null, 2));
} else {
  const mark = { PASS: "PASS", GAP: "GAP", MANUAL: "manual" };
  console.log("Book completeness  root=" + root + "  (" + report.length + " book(s))\n");
  const w = 13;
  console.log("Area".padEnd(17) + report.map((r) => r.slug.slice(0, w - 1).padEnd(w)).join(""));
  for (const [k, label] of AREAS) console.log(label.padEnd(17) + report.map((r) => mark[r.areas[k].status].padEnd(w)).join(""));
  console.log("Gaps".padEnd(17) + report.map((r) => String(r.gapCount).padEnd(w)).join(""));
  for (const r of report) {
    console.log("\n== " + r.name + " (" + r.slug + ")" + (r.enabled ? "" : " [not enabled]") + ": " + (r.complete ? "no gaps" : r.gapCount + " gap(s)"));
    for (const [k, label] of AREAS) {
      const a = r.areas[k];
      if (!a.gaps.length && !a.notes.length && !a.manual.length) continue;
      for (const g of a.gaps) console.log("   GAP    " + label + ": " + g);
      for (const n of a.notes) console.log("   note   " + label + ": " + n);
      for (const m of a.manual) console.log("   manual " + label + ": " + m);
    }
  }
  console.log("\n" + (anyGaps ? "GAPS: " + report.filter((r) => r.gapCount).length + "/" + report.length + " book(s) have gaps" : "COMPLETE: every checked book passes the automated checks") + (strict ? " (strict)" : ""));
}
let registryFailed = false;
if (strict) {
  const checker = path.join(here, "character-registry-check.mjs");
  const reg = spawnSync(process.execPath, [checker, "--strict", "--root", root], { encoding: "utf8" });
  if (!asJson) {
    if (reg.stdout) process.stdout.write(reg.stdout);
    if (reg.stderr) process.stderr.write(reg.stderr);
  }
  if (reg.status !== 0) {
    registryFailed = true;
    if (!asJson) console.log("GAP    Canonical character registry: scripts/character-registry-check.mjs --strict failed");
  }
}
process.exitCode = strict && (anyGaps || registryFailed) ? 1 : 0;
