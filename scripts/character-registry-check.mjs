#!/usr/bin/env node
// Canonical character registry gate.
//   node scripts/character-registry-check.mjs
//   node scripts/character-registry-check.mjs --strict
// Fails (exit 1 with --strict) when character cards or cast entries do not resolve
// to src/data/canonical-characters.json, when two distinct people share a card id,
// when a portrait drifts from the canonical portrait or a registered age-stage variant,
// when the Narrator appears in cast, cards, or FRONT_STILLS, or when a portrait file
// is missing or an orphan char-*.webp remains on disk.

import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const strict = args.includes("--strict");
const rootFlag = args.indexOf("--root");
const root = rootFlag >= 0 ? path.resolve(args[rootFlag + 1]) : process.cwd();

const findings = [];
const fail = (msg) => findings.push(msg);

const registryPath = path.join(root, "src/data/canonical-characters.json");
if (!fs.existsSync(registryPath)) {
  console.error("Missing src/data/canonical-characters.json");
  process.exit(strict ? 1 : 0);
}
const registry = JSON.parse(fs.readFileSync(registryPath, "utf8"));
const people = registry.people || [];
if (people.length !== 368) fail("registry peopleCount is " + people.length + ", expected 368");

const byId = new Map();
for (const p of people) {
  if (!p.canonicalId) fail("registry entry missing canonicalId");
  if (byId.has(p.canonicalId)) fail("duplicate canonicalId " + p.canonicalId);
  byId.set(p.canonicalId, p);
  if (/narrator/i.test(p.canonicalId) || /narrator/i.test(p.name || "")) fail("Narrator must not be in the canonical registry: " + p.canonicalId);
}

const cardOwner = new Map(); // book:cardId -> canonicalId
const globalCardOwner = new Map(); // cardId -> Set(canonicalId)
for (const p of people) {
  for (const c of p.cards || []) {
    const key = c.book + ":" + c.cardId;
    if (cardOwner.has(key) && cardOwner.get(key) !== p.canonicalId) {
      fail("card " + key + " mapped to both " + cardOwner.get(key) + " and " + p.canonicalId);
    }
    cardOwner.set(key, p.canonicalId);
    if (!globalCardOwner.has(c.cardId)) globalCardOwner.set(c.cardId, new Set());
    globalCardOwner.get(c.cardId).add(p.canonicalId);
  }
}
for (const [cardId, owners] of globalCardOwner) {
  if (owners.size > 1) fail("card id " + cardId + " is shared by distinct people: " + [...owners].join(", "));
}

function allowedPortraits(person, book) {
  const allowed = new Set();
  if (person.variants && person.variants.length) {
    for (const v of person.variants) {
      if ((v.books || []).includes(book)) allowed.add(v.portrait.desktop);
    }
    if (!allowed.size && person.primaryPortrait) allowed.add(person.primaryPortrait.desktop);
  } else if (person.primaryPortrait) {
    allowed.add(person.primaryPortrait.desktop);
  }
  return allowed;
}

function phoneOf(desktop) {
  return desktop.replace(/\.webp$/, "-phone.webp");
}

const cardsTs = fs.readFileSync(path.join(root, "src/lib/cards.ts"), "utf8");
const frontBlock = cardsTs.slice(cardsTs.indexOf("const FRONT_STILLS"), cardsTs.indexOf("export type CardFrontVisual"));
if (/char-narrator|"narrator"/.test(frontBlock)) fail("Narrator appears in FRONT_STILLS");
const front = {};
for (const m of frontBlock.matchAll(/"([^"]+)":\s*\{\s*src:\s*"([^"]+)"/g)) front[m[1]] = m[2];

const cardsDir = path.join(root, "src/data/cards");
const seenCards = new Set();
for (const file of fs.readdirSync(cardsDir).filter((f) => f.endsWith(".json"))) {
  const book = file.replace(/\.json$/, "");
  const data = JSON.parse(fs.readFileSync(path.join(cardsDir, file), "utf8"));
  for (const card of data.cards || []) {
    if (card.id === "char-narrator" || card.characterId === "narrator" || /narrator/i.test(card.title || "")) {
      fail("Narrator card in " + book + ": " + card.id);
    }
    if (card.type !== "character") continue;
    const key = book + ":" + card.id;
    seenCards.add(key);
    const pid = cardOwner.get(key);
    if (!pid) {
      fail("character card " + key + " does not resolve to the canonical registry");
      continue;
    }
    const person = byId.get(pid);
    const portrait = card.portrait || front[card.id] || null;
    if (!portrait) {
      fail("character card " + key + " has no portrait");
      continue;
    }
    const allowed = allowedPortraits(person, book);
    if (!allowed.has(portrait)) {
      fail("character card " + key + " uses " + portrait + " but " + pid + " allows " + [...allowed].join(", "));
    }
  }
}
for (const key of cardOwner.keys()) {
  if (!seenCards.has(key)) fail("registry card " + key + " is missing from src/data/cards");
}

const castIndex = registry.castIndex || {};
const uncarded = new Set((registry.uncardedCast || []).map((u) => u.book + ":" + u.personId));
const castDir = path.join(root, "src/data/cast");
for (const file of fs.readdirSync(castDir).filter((f) => f.endsWith(".json"))) {
  const book = file.replace(/\.json$/, "");
  const data = JSON.parse(fs.readFileSync(path.join(castDir, file), "utf8"));
  for (const person of data.people || []) {
    if (person.id === "narrator" || person.cardId === "char-narrator" || /^narrator$/i.test(person.name || "")) {
      fail("Narrator cast entry in " + book);
      continue;
    }
    const key = book + ":" + person.id;
    const pid = castIndex[key];
    if (!pid && !uncarded.has(key)) {
      fail("cast entry " + key + " does not resolve to the canonical registry");
      continue;
    }
    if (person.portrait && pid) {
      const personReg = byId.get(pid);
      const allowed = allowedPortraits(personReg, book);
      if (!allowed.has(person.portrait)) {
        fail("cast entry " + key + " uses " + person.portrait + " but " + pid + " allows " + [...allowed].join(", "));
      }
    }
  }
}

// Portrait files on disk
const referenced = new Set();
function note(desktop) {
  if (!desktop) return;
  referenced.add(desktop);
}
for (const p of people) {
  note(p.primaryPortrait && p.primaryPortrait.desktop);
  for (const v of p.variants || []) note(v.portrait && v.portrait.desktop);
}
for (const file of fs.readdirSync(cardsDir).filter((f) => f.endsWith(".json"))) {
  const data = JSON.parse(fs.readFileSync(path.join(cardsDir, file), "utf8"));
  for (const card of data.cards || []) if (card.type === "character" && card.portrait) note(card.portrait);
}
for (const src of Object.values(front)) if (String(src).includes("char-") || String(src).includes("/portraits/jesus")) note(src);
for (const file of fs.readdirSync(castDir).filter((f) => f.endsWith(".json"))) {
  const data = JSON.parse(fs.readFileSync(path.join(castDir, file), "utf8"));
  for (const person of data.people || []) if (person.portrait) note(person.portrait);
}

for (const desktop of referenced) {
  const disk = path.join(root, "public", desktop.replace(/^\//, ""));
  if (!fs.existsSync(disk)) fail("missing portrait " + desktop);
  const phone = phoneOf(desktop);
  const phoneDisk = path.join(root, "public", phone.replace(/^\//, ""));
  if (!fs.existsSync(phoneDisk)) fail("missing phone portrait " + phone);
}

function walk(dir, out) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p, out);
    else out.push(p);
  }
}
const artFiles = [];
walk(path.join(root, "public"), artFiles);
for (const file of artFiles) {
  const base = path.basename(file);
  if (!base.endsWith(".webp")) continue;
  const isPhone = base.endsWith("-phone.webp");
  const stem = isPhone ? base.replace(/-phone\.webp$/, ".webp") : base;
  if (!stem.startsWith("char-") && stem !== "jesus.webp") continue;
  if (stem === "jesus-avatar.webp") continue;
  const web = "/" + path.relative(path.join(root, "public"), file).split(path.sep).join("/");
  const desktopWeb = isPhone ? web.replace(/-phone\.webp$/, ".webp") : web;
  if (!referenced.has(desktopWeb)) fail("orphan portrait on disk: " + web);
}

const variantCount = people.reduce((n, p) => n + ((p.variants && p.variants.length) || 0), 0);
if (findings.length) {
  console.log("Character registry check: " + findings.length + " finding(s)");
  for (const f of findings) console.log("  - " + f);
} else {
  console.log("Character registry check: PASS (" + people.length + " people, " + variantCount + " age-stage/ministry-stage variants)");
}
process.exit(strict && findings.length ? 1 : 0);
