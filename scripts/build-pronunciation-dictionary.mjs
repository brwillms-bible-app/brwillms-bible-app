#!/usr/bin/env node
// Regenerate the ElevenLabs .pls dictionary and the reader guide JSON from the curated TSV.
//   node scripts/build-pronunciation-dictionary.mjs           write both generated files
//   node scripts/build-pronunciation-dictionary.mjs --check   exit 1 if either generated file is stale
//   node scripts/build-pronunciation-dictionary.mjs --preview "text"   show text after offline alias substitution
//   node scripts/build-pronunciation-dictionary.mjs --coverage   count dictionary hits in BSB text + narration scripts
// Makes NO network calls.
import fs from "node:fs";
import path from "node:path";
import { REPO_ROOT, PLS_FILE, GUIDE_FILE, readSource, renderPls, renderGuide, applyAliases, loadLocators } from "./lib/pronunciationDictionary.mjs";

const args = process.argv.slice(2);
const { entries, errors } = readSource();
if (errors.length) {
  console.error("pronunciation source errors:\n" + errors.join("\n"));
  process.exit(1);
}
const graphs = entries.map((e) => e.grapheme);
const dups = graphs.filter((g, i) => graphs.indexOf(g) !== i);
if (dups.length) {
  console.error("duplicate graphemes: " + dups.join(", "));
  process.exit(1);
}
const pls = renderPls(entries);
const guide = renderGuide(entries);
const targets = [[PLS_FILE, pls], [GUIDE_FILE, guide]];

if (args.includes("--check")) {
  let stale = 0;
  for (const [rel, want] of targets) {
    const f = path.join(REPO_ROOT, rel);
    const have = fs.existsSync(f) ? fs.readFileSync(f, "utf8") : "";
    if (have !== want) { console.error("stale: " + rel + " (run node scripts/build-pronunciation-dictionary.mjs)"); stale++; }
  }
  if (!stale) console.log("pronunciation dictionary generated files are current (" + entries.length + " entries)");
  process.exit(stale ? 1 : 0);
}

const pi = args.indexOf("--preview");
if (pi >= 0) {
  const { text, hits } = applyAliases(args[pi + 1] || "", entries);
  console.log(text);
  console.log("hits: " + JSON.stringify(hits));
  process.exit(0);
}

if (args.includes("--coverage")) {
  const files = [path.join(REPO_ROOT, "data/bsb-official.txt")];
  const nd = path.join(REPO_ROOT, "src/data/narration-scripts");
  for (const f of fs.readdirSync(nd)) if (f.endsWith(".json")) files.push(path.join(nd, f));
  const total = {};
  for (const f of files) {
    const { hits } = applyAliases(fs.readFileSync(f, "utf8"), entries);
    for (const [k, v] of Object.entries(hits)) total[k] = (total[k] || 0) + v;
  }
  const unused = graphs.filter((g) => !total[g]);
  console.log("entries: " + entries.length + "; matched in BSB/narration text: " + (entries.length - unused.length));
  console.log("not found in current text (kept for authored notes / future books): " + (unused.join(", ") || "none"));
  const loc = loadLocators();
  console.log("dictionary uploaded: " + (loc ? "yes" : "no (ids empty; requests stay unchanged until upload)"));
  process.exit(0);
}

for (const [rel, data] of targets) fs.writeFileSync(path.join(REPO_ROOT, rel), data);
console.log("wrote " + PLS_FILE + " and " + GUIDE_FILE + " (" + entries.length + " entries)");
