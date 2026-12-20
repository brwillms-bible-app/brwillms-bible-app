#!/usr/bin/env node
// Shared Emmaus Biblical Pronunciation Dictionary helpers (Node). Makes NO network calls.
// Source of truth: data/pronunciation-dictionary.tsv (curated by hand).
// Generated from it: data/elevenlabs-biblical-pronunciation.pls and src/data/pronunciation-guide.json.
//
// ElevenLabs notes (docs, Dec 2026):
//  - Dictionary searches are case sensitive; rules are checked top to bottom and only the first match is used.
//  - Alias rules work on every model, including eleven_multilingual_v2 (the model Emmaus records with).
//  - Phoneme (IPA) rules are skipped on eleven_multilingual_v2, so the Emmaus .pls uses <alias> rules only.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
export const SOURCE_TSV = "data/pronunciation-dictionary.tsv";
export const PLS_FILE = "data/elevenlabs-biblical-pronunciation.pls";
export const GUIDE_FILE = "src/data/pronunciation-guide.json";
export const CONFIG_FILE = "data/elevenlabs-pronunciation-dictionary.json";
export const COLUMNS = ["grapheme", "alias", "ipa", "say", "group", "note"];
export const GROUPS = ["standing", "ot-pentateuch-history", "ot-poetry-prophets", "nt-gospels-acts", "nt-epistles-revelation"];

export function parseSource(text) {
  const entries = [];
  const errors = [];
  text.split(/\r?\n/).forEach((line, i) => {
    if (!line.trim() || line.startsWith("#")) return;
    const cols = line.split("\t");
    if (cols.length !== COLUMNS.length) {
      errors.push("line " + (i + 1) + ": expected " + COLUMNS.length + " tab-separated columns, got " + cols.length);
      return;
    }
    const e = Object.fromEntries(COLUMNS.map((c, k) => [c, cols[k].trim()]));
    for (const c of ["grapheme", "alias", "ipa", "say", "group"]) if (!e[c]) errors.push("line " + (i + 1) + ": empty " + c);
    if (!GROUPS.includes(e.group)) errors.push("line " + (i + 1) + ': unknown group "' + e.group + '"');
    entries.push(e);
  });
  return { entries, errors };
}

export function readSource(root = REPO_ROOT) {
  return parseSource(fs.readFileSync(path.join(root, SOURCE_TSV), "utf8"));
}

const xmlEscape = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function renderPls(entries) {
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    "<!-- Emmaus Biblical Pronunciation Dictionary for ElevenLabs. GENERATED from data/pronunciation-dictionary.tsv",
    "     by scripts/build-pronunciation-dictionary.mjs; edit the TSV, not this file.",
    "     Alias rules only: Emmaus records with eleven_multilingual_v2, which applies alias rules and skips IPA phoneme rules.",
    "     Case sensitive; longer phrases are listed before the single words they contain. -->",
    '<lexicon version="1.0" xmlns="http://www.w3.org/2005/01/pronunciation-lexicon" alphabet="ipa" xml:lang="en-US">',
  ];
  for (const e of entries) {
    lines.push("  <lexeme>");
    lines.push("    <grapheme>" + xmlEscape(e.grapheme) + "</grapheme>");
    lines.push("    <alias>" + xmlEscape(e.alias) + "</alias>");
    lines.push("  </lexeme>");
  }
  lines.push("</lexicon>", "");
  return lines.join("\n");
}

export function renderGuide(entries) {
  const guide = {
    _note:
      "Emmaus biblical pronunciation guide. GENERATED from data/pronunciation-dictionary.tsv by scripts/build-pronunciation-dictionary.mjs; edit the TSV, not this file. " +
      "Mirrors data/elevenlabs-biblical-pronunciation.pls one-for-one (same graphemes, same order). 'say' = reader-friendly syllables with the stressed syllable in CAPS; " +
      "'alias' = the respelling sent to ElevenLabs; 'ipa' = reference pronunciation (American English). Matching is case sensitive and whole-word.",
    version: 1,
    source: SOURCE_TSV,
    pls: PLS_FILE,
    count: entries.length,
    entries: entries.map((e) => ({
      term: e.grapheme,
      say: e.say,
      alias: e.alias,
      ipa: "/" + e.ipa + "/",
      group: e.group,
      ...(e.note ? { note: e.note } : {}),
    })),
  };
  return JSON.stringify(guide, null, 2) + "\n";
}

/** Saved dictionary ids: env vars win, then the committed config file. Returns null when not uploaded yet. */
export function loadLocators(root = REPO_ROOT, env = process.env) {
  let cfg = {};
  const f = path.join(root, CONFIG_FILE);
  if (fs.existsSync(f)) cfg = JSON.parse(fs.readFileSync(f, "utf8"));
  const id = (env.ELEVENLABS_PRONUNCIATION_DICTIONARY_ID || cfg.pronunciation_dictionary_id || "").trim();
  const ver = (env.ELEVENLABS_PRONUNCIATION_DICTIONARY_VERSION_ID || cfg.version_id || "").trim();
  if (!id) return null;
  return ver ? { pronunciation_dictionary_id: id, version_id: ver } : { pronunciation_dictionary_id: id };
}

const escapeRe = (s) => s.replace(/[.*+?^\${}()|[\]\\]/g, "\\$&");

/** Case-sensitive, whole-word alias substitution (offline preview / fallback). Returns { text, hits }. */
export function applyAliases(text, entries) {
  const hits = {};
  const sorted = [...entries].sort((a, b) => b.grapheme.length - a.grapheme.length);
  const alt = sorted.map((e) => escapeRe(e.grapheme)).join("|");
  if (!alt) return { text, hits };
  const re = new RegExp("(?<![\\p{L}\\p{N}\\p{M}])(?:" + alt + ")(?![\\p{L}\\p{N}\\p{M}])", "gu");
  const map = new Map(entries.map((e) => [e.grapheme, e.alias]));
  const out = text.replace(re, (m) => {
    if (!map.has(m)) return m;
    hits[m] = (hits[m] || 0) + 1;
    return map.get(m);
  });
  return { text: out, hits };
}
