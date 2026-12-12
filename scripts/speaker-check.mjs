#!/usr/bin/env node
// Per-book speaker report. Usage:
//   node scripts/speaker-check.mjs                      every book with a narration script (this repo)
//   node scripts/speaker-check.mjs --book luke          one book (repeat --book for several)
//   node scripts/speaker-check.mjs --root /path/to/wt   read scripts and BSB text from another worktree (read-only)
//   node scripts/speaker-check.mjs --strict             ignore the scheduled-fix baseline: ANY finding fails (recording gate)
//   node scripts/speaker-check.mjs --examples 5 --json  more examples per rule / machine-readable output
// Exit code 0 = clean (or equal to the scheduled baseline), 1 = findings, 2 = bad usage.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkRoot, countByRule, RULES } from "./lib/speakerCheck.mjs";
import config from "./lib/speakerCheckConfig.mjs";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const all = (n) => args.flatMap((a, i) => (a === n ? [args[i + 1]] : []));
const root = path.resolve(opt("--root") || repo);
const only = all("--book");
const strict = args.includes("--strict");
const asJson = args.includes("--json");
const examples = Number(opt("--examples") || 3);
const voicesFile = path.resolve(opt("--voices") || path.join(repo, "src/data/voices.json"));
const catalogFile = path.join(repo, "tests/fixtures/speaker-check/voice-catalog.json");
for (const f of [voicesFile, catalogFile]) if (!fs.existsSync(f)) { console.error("missing " + f); process.exit(2); }

const results = checkRoot({ root, voicesFile, catalogFile, config, only });
if (only.length && !results.length) { console.error("no scripted book matches " + only.join(", ")); process.exit(2); }

let failed = false;
const summary = [];
for (const r of results) {
  const counts = countByRule(r.findings);
  const baseline = strict || root !== repo ? {} : config.scheduledBaseline[r.book] || {};
  const diff = RULES.filter((k) => (counts[k] || 0) !== (baseline[k] || 0));
  if (diff.length || r.error) failed = true;
  summary.push({ book: r.book, segments: r.segments, aligned: r.aligned, unaligned: r.unaligned, counts, diff, error: r.error });
}
if (asJson) {
  console.log(JSON.stringify({ root, strict, books: summary.map((s) => ({ ...s, findings: results.find((r) => r.book === s.book).findings })) }, null, 2));
} else {
  console.log("Speaker check  root=" + root + (strict ? "  (strict: no baseline)" : "") + "\n");
  for (const r of results) {
    const s = summary.find((x) => x.book === r.book);
    const total = r.findings.length;
    console.log("== " + r.book + ": " + r.segments + " lines (" + r.aligned + " aligned to BSB, " + r.unaligned + " not), " + total + " findings" + (r.error ? " ERROR " + r.error : ""));
    for (const rule of RULES) {
      const list = r.findings.filter((f) => f.rule === rule);
      if (!list.length) continue;
      console.log("   " + rule + ": " + list.length);
      const bySpeaker = {};
      for (const f of list) bySpeaker[f.speaker] = (bySpeaker[f.speaker] || 0) + 1;
      console.log("      speakers: " + Object.entries(bySpeaker).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => k + " x" + v).join(", "));
      for (const f of list.slice(0, examples)) console.log("      - " + f.passage + " v" + f.verses + " [" + f.speaker + " -> " + f.voiceName + "] \"" + f.text.slice(0, 60) + "\"");
    }
    if (s.diff.length) console.log("   vs scheduled baseline: differs on " + s.diff.join(", "));
  }
  console.log("\n" + (failed ? "FAIL" : "PASS") + (strict ? " (strict)" : " (matches scheduled baseline)"));
}
process.exit(failed ? 1 : 0);
