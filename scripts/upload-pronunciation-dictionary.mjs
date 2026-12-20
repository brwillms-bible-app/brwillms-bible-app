#!/usr/bin/env node
// Upload the Emmaus Biblical Pronunciation Dictionary to ElevenLabs ONCE, then save its ids.
//
//   node scripts/upload-pronunciation-dictionary.mjs            dry run (default): validates files, prints the plan, NO network call
//   node scripts/upload-pronunciation-dictionary.mjs --upload   POST the .pls to /v1/pronunciation-dictionaries/add-from-file
//   node scripts/upload-pronunciation-dictionary.mjs --upload --update   push every current rule to the already-uploaded dictionary
//                                                                       (POST /v1/pronunciation-dictionaries/{id}/add-rules; same string_to_replace is replaced)
//   node scripts/upload-pronunciation-dictionary.mjs --status   show saved ids (no network call)
//
// Run --upload only after the ElevenLabs credits reset (Mon Dec 21, 2026, 8:02 PM CT).
// Needs ELEVENLABS_API_KEY in the environment. Never prints the key.
import fs from "node:fs";
import path from "node:path";
import { REPO_ROOT, PLS_FILE, CONFIG_FILE, readSource, renderPls } from "./lib/pronunciationDictionary.mjs";

const API = "https://api.elevenlabs.io/v1/pronunciation-dictionaries";
const args = process.argv.slice(2);
const doUpload = args.includes("--upload");
const doUpdate = args.includes("--update");

const { entries, errors } = readSource();
const plsPath = path.join(REPO_ROOT, PLS_FILE);
const cfgPath = path.join(REPO_ROOT, CONFIG_FILE);
const cfg = fs.existsSync(cfgPath) ? JSON.parse(fs.readFileSync(cfgPath, "utf8")) : {};
const pls = fs.existsSync(plsPath) ? fs.readFileSync(plsPath, "utf8") : "";

const problems = [...errors];
if (!pls) problems.push("missing " + PLS_FILE);
else if (pls !== renderPls(entries)) problems.push(PLS_FILE + " is stale; run node scripts/build-pronunciation-dictionary.mjs");
if (!pls.startsWith('<?xml version="1.0" encoding="UTF-8"?>')) problems.push("PLS must start with the XML declaration");
if (/<phoneme>/.test(pls)) problems.push("PLS contains <phoneme> rules, which eleven_multilingual_v2 skips; use <alias>");
const lexemes = (pls.match(/<lexeme>/g) || []).length;
if (lexemes !== entries.length) problems.push("PLS lexeme count " + lexemes + " != source entries " + entries.length);

if (args.includes("--status")) {
  console.log(JSON.stringify({ pronunciation_dictionary_id: cfg.pronunciation_dictionary_id || "", version_id: cfg.version_id || "", uploaded_at: cfg.uploaded_at || "", rules: cfg.rules || 0 }, null, 2));
  process.exit(0);
}

console.log("Dictionary: " + (cfg.name || "Emmaus Biblical Pronunciation Dictionary"));
console.log("PLS file:   " + PLS_FILE + " (" + lexemes + " alias rules)");
console.log("Saved ids:  " + (cfg.pronunciation_dictionary_id ? cfg.pronunciation_dictionary_id + " / " + (cfg.version_id || "(latest)") : "none yet"));
if (problems.length) {
  console.error("Problems:\n - " + problems.join("\n - "));
  process.exit(1);
}

if (!doUpload) {
  console.log("Dry run: no ElevenLabs call made. Re-run with --upload (after credits reset) to upload once and save the ids to " + CONFIG_FILE + ".");
  process.exit(0);
}

const key = (process.env.ELEVENLABS_API_KEY || "").trim();
if (!key) { console.error("ELEVENLABS_API_KEY is not set."); process.exit(2); }
if (cfg.pronunciation_dictionary_id && !doUpdate) {
  console.error("Dictionary already uploaded (id " + cfg.pronunciation_dictionary_id + "). Use --update to add a new version instead of creating a duplicate.");
  process.exit(2);
}
if (doUpdate && !cfg.pronunciation_dictionary_id) { console.error("--update needs an existing pronunciation_dictionary_id."); process.exit(2); }

let res;
if (doUpdate) {
  const rules = entries.map((e) => ({ string_to_replace: e.grapheme, type: "alias", alias: e.alias }));
  res = await fetch(API + "/" + encodeURIComponent(cfg.pronunciation_dictionary_id) + "/add-rules", {
    method: "POST",
    headers: { "xi-api-key": key, "Content-Type": "application/json" },
    body: JSON.stringify({ rules }),
  });
} else {
  const form = new FormData();
  form.append("file", new Blob([pls], { type: "application/pls+xml" }), path.basename(PLS_FILE));
  form.append("name", cfg.name || "Emmaus Biblical Pronunciation Dictionary");
  form.append("description", "Emmaus shared biblical names, places, and standing rules (Job = long O; American kilometers). Alias rules for eleven_multilingual_v2.");
  res = await fetch(API + "/add-from-file", { method: "POST", headers: { "xi-api-key": key }, body: form });
}
const text = await res.text();
if (!res.ok) { console.error("Upload failed: HTTP " + res.status + " " + text.slice(0, 400)); process.exit(1); }
const out = JSON.parse(text);
const id = out.id || out.pronunciation_dictionary_id || cfg.pronunciation_dictionary_id;
const version = out.version_id || "";
if (!id) { console.error("Upload response had no dictionary id."); process.exit(1); }
const next = { ...cfg, pronunciation_dictionary_id: id, version_id: version, uploaded_at: new Date().toISOString(), rules: out.version_rules_num ?? entries.length };
fs.writeFileSync(cfgPath, JSON.stringify(next, null, 2) + "\n");
console.log("Uploaded. pronunciation_dictionary_id=" + id + " version_id=" + (version || "(latest)"));
console.log("Saved to " + CONFIG_FILE + ". Commit that file so every recording script picks up the dictionary.");
