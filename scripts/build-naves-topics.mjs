#!/usr/bin/env node
/**
 * Builds data/naves-topics.json from data/sources/naves-topical-dictionary.csv.
 *
 * Source attribution:
 *   - Underlying work: Orville J. Nave, "Nave's Topical Bible" (1896), Public Domain.
 *   - Structured CSV packaging: Brady Stephenson, "BibleData" (NavesTopicalDictionary.csv),
 *     CC BY 4.0, https://github.com/BradyStephenson/bible-data (DOI: 10.5281/zenodo.19539956).
 *
 * Usage: node scripts/build-naves-topics.mjs
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const SRC_CSV = path.join(ROOT, "data/sources/naves-topical-dictionary.csv");
const OUT_JSON = path.join(ROOT, "data/naves-topics.json");
const BOOKS_TS = path.join(ROOT, "src/lib/bible/books.ts");

// Extract chapterVerses bounds directly from src/lib/bible/books.ts so validation stays synced with BSB.
function loadBooksMeta() {
  const src = fs.readFileSync(BOOKS_TS, "utf8");
  const books = [];
  const re = /\{\s*number:\s*(\d+),\s*name:\s*"([^"]+)",\s*aliases:\s*\[[^\]]*\],\s*chapterVerses:\s*\[([0-9,\s]+)\]\s*\}/g;
  let m;
  while ((m = re.exec(src)) !== null) {
    const number = Number(m[1]);
    const canonicalName = m[2];
    const chapterVerses = m[3].split(",").map((n) => Number(n.trim())).filter((n) => !Number.isNaN(n));
    let slug = canonicalName.toLowerCase().replace(/\s+/g, "-");
    if (slug === "psalm") slug = "psalms";
    if (slug === "song-of-solomon") slug = "song-of-songs";
    books.push({ number, canonicalName, slug, chapterVerses });
  }
  if (books.length !== 66) throw new Error("Expected 66 books from books.ts, got " + books.length);
  return books;
}

const BOOKS = loadBooksMeta();
const BY_SLUG = new Map(BOOKS.map((b) => [b.slug, b]));

// Map every book code appearing in NavesTopicalDictionary.csv to canonical Emmaus book slug.
const CODE_TO_SLUG = {
  GEN: "genesis",
  EXO: "exodus",
  LEV: "leviticus",
  NUM: "numbers",
  DEU: "deuteronomy",
  JOS: "joshua",
  JDG: "judges",
  RUT: "ruth",
  "1SA": "1-samuel",
  "2SA": "2-samuel",
  "1KI": "1-kings",
  "2KI": "2-kings",
  "1CH": "1-chronicles",
  "2CH": "2-chronicles",
  EZR: "ezra",
  NEH: "nehemiah",
  EST: "esther",
  JOB: "job",
  PSA: "psalms",
  PRO: "proverbs",
  ECC: "ecclesiastes",
  So: "song-of-songs",
  SNG: "song-of-songs",
  ISA: "isaiah",
  JER: "jeremiah",
  LAM: "lamentations",
  EZK: "ezekiel",
  DAN: "daniel",
  HOS: "hosea",
  JOL: "joel",
  AMO: "amos",
  OBA: "obadiah",
  JON: "jonah",
  MIC: "micah",
  NAM: "nahum",
  HAB: "habakkuk",
  ZEP: "zephaniah",
  HAG: "haggai",
  ZEC: "zechariah",
  MAL: "malachi",
  MAT: "matthew",
  MRK: "mark",
  LUK: "luke",
  JHN: "john",
  JOHN: "john",
  ACT: "acts",
  ROM: "romans",
  "1CO": "1-corinthians",
  "2CO": "2-corinthians",
  GAL: "galatians",
  EPH: "ephesians",
  PHP: "philippians",
  COL: "colossians",
  "1TH": "1-thessalonians",
  "2TH": "2-thessalonians",
  "1TI": "1-timothy",
  "2TI": "2-timothy",
  TIT: "titus",
  PHM: "philemon",
  HEB: "hebrews",
  JAS: "james",
  "1PE": "1-peter",
  "2PE": "2-peter",
  "1JN": "1-john",
  "1JHN": "1-john",
  "2JN": "2-john",
  "3JN": "3-john",
  Jude: "jude",
  JUD: "jude",
  REV: "revelation",
};

const CODE_PATTERN = Object.keys(CODE_TO_SLUG)
  .sort((a, b) => b.length - a.length)
  .join("|");

// RFC 4180 CSV parser
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') inQuotes = true;
      else if (ch === ",") {
        row.push(field);
        field = "";
      } else if (ch === "\n") {
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
      } else if (ch !== "\r") {
        field += ch;
      }
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

const SMALL_WORDS = new Set(["of", "the", "and", "in", "to", "for", "with", "on", "at", "by", "from", "as", "or", "a", "an", "not", "into", "upon", "under", "over"]);

function toDisplayTitle(subject) {
  const clean = subject.trim().replace(/\s+/g, " ");
  return clean
    .split(" ")
    .map((word, idx) => {
      if (/^[IVX]+$/.test(word) && idx > 0) return word;
      const lower = word.toLowerCase();
      if (idx > 0 && SMALL_WORDS.has(lower)) return lower;
      return lower.replace(/(^|[-'(])([a-z])/g, (_, pre, ch) => pre + ch.toUpperCase());
    })
    .join(" ");
}

function toSlug(subject) {
  return subject
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function clampRef(bookSlug, ch, vs, ve) {
  const book = BY_SLUG.get(bookSlug);
  if (!book) return null;
  if (ch < 1 || ch > book.chapterVerses.length) return null;
  const maxV = book.chapterVerses[ch - 1];
  if (vs == null) return { b: bookSlug, c: ch };
  if (vs < 1 || vs > maxV) return null;
  const end = ve != null ? Math.min(Math.max(ve, vs), maxV) : vs;
  return end === vs ? { b: bookSlug, c: ch, vs } : { b: bookSlug, c: ch, vs, ve: end };
}

/**
 * Parses a Scripture reference list starting from the first book code in a line.
 * Example: "EXO 23:4,5; PRO 19:11; 24:17,29; 25:21,22; MAT 5:7,39-41,43-48"
 */
function parseRefsFromSegment(refText) {
  const refs = [];
  const seen = new Set();
  const push = (r) => {
    if (!r) return;
    const key = r.b + ":" + r.c + ":" + (r.vs ?? 0) + ":" + (r.ve ?? 0);
    if (seen.has(key)) return;
    seen.add(key);
    refs.push(r);
  };

  // Split by semicolons; maintain current book across continuation segments like "; 24:17,29"
  const parts = refText.split(";");
  let currentBook = null;
  const bookStartRe = new RegExp("^\\s*(" + CODE_PATTERN + ")\\b\\s*(.*)$");

  for (const rawPart of parts) {
    let part = rawPart.trim();
    if (!part) continue;
    const bm = bookStartRe.exec(part);
    if (bm) {
      currentBook = CODE_TO_SLUG[bm[1]] ?? null;
      part = bm[2].trim();
    }
    if (!currentBook || !part) continue;

    // Handle single-chapter books where "OBA 1-4" or "PHM 10-18" may omit "1:"
    const bookMeta = BY_SLUG.get(currentBook);
    const isSingleChapter = bookMeta && bookMeta.chapterVerses.length === 1;

    // Match ch:verses (e.g. "23:4,5", "5:7,39-41,43-48", "1:10-18")
    const cvMatch = /^(\d+):([0-9,\-\s]+)$/.exec(part.replace(/\..*$/, "").trim());
    if (cvMatch) {
      const ch = Number(cvMatch[1]);
      const verseTokens = cvMatch[2].split(",");
      for (const tok of verseTokens) {
        const t = tok.trim();
        if (!t) continue;
        const range = /^(\d+)(?:-(\d+))?$/.exec(t);
        if (range) {
          const vs = Number(range[1]);
          const ve = range[2] ? Number(range[2]) : vs;
          push(clampRef(currentBook, ch, vs, ve));
        }
      }
      continue;
    }

    // Match chapter or chapter range: "28", "28-30", "1,2"
    const chOnlyMatch = /^([0-9,\-\s]+)$/.exec(part.replace(/\..*$/, "").trim());
    if (chOnlyMatch) {
      const tokens = chOnlyMatch[1].split(",");
      for (const tok of tokens) {
        const t = tok.trim();
        if (!t) continue;
        const range = /^(\d+)(?:-(\d+))?$/.exec(t);
        if (range) {
          const a = Number(range[1]);
          const b = range[2] ? Number(range[2]) : a;
          if (isSingleChapter && a > 1) {
            push(clampRef(currentBook, 1, a, b));
          } else {
            for (let ch = a; ch <= Math.min(b, a + 20); ch++) {
              push(clampRef(currentBook, ch));
            }
          }
        }
      }
    }
  }

  return refs;
}

const KNOWN_SEE_TYPOS = {
  AFFILICTION: "AFFLICTIONS AND ADVERSITIES",
  AFFILICTIONS: "AFFLICTIONS AND ADVERSITIES",
  AFFLICTION: "AFFLICTIONS AND ADVERSITIES",
};

function parseEntry(entryText) {
  const lines = entryText.split(/\r?\n/);
  const subtopics = [];
  const seeAlsoRaw = [];
  const firstBookRe = new RegExp("\\b(" + CODE_PATTERN + ")\\s+\\d+");

  let currentHeading = "";

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;
    const isIndented = /^\s{2,}/.test(rawLine);
    const cleaned = trimmed.replace(/^-+\s*/, "").trim();
    if (!cleaned) continue;

    // Cross-reference line: "See PRIEST, HIGH" or "See also SORROW"
    const seeMatch = /^See(?:\s+also)?\s+(.+)$/i.exec(cleaned);
    if (seeMatch && !firstBookRe.test(cleaned)) {
      const target = seeMatch[1].replace(/[.;]+$/, "").trim();
      if (target) seeAlsoRaw.push(target);
      continue;
    }

    const bm = firstBookRe.exec(cleaned);
    if (!bm) {
      // Section heading without refs (e.g., "INSTANCES OF" or "MISCELLANY OF MINOR SUB-TOPICS")
      if (!isIndented) {
        currentHeading = cleaned.replace(/:$/, "").trim();
      }
      continue;
    }

    const labelPart = cleaned.slice(0, bm.index).replace(/[,:;.-]+\s*$/, "").trim();
    const refPart = cleaned.slice(bm.index).trim();
    const refs = parseRefsFromSegment(refPart);
    if (refs.length === 0) continue;

    let label = labelPart;
    if (isIndented && currentHeading && label && !label.toLowerCase().startsWith(currentHeading.toLowerCase())) {
      const prettyHeading = toDisplayTitle(currentHeading);
      label = prettyHeading + " — " + label;
    } else if (!label && currentHeading) {
      label = toDisplayTitle(currentHeading);
    } else if (!label) {
      label = "General scriptures";
    } else if (label === label.toUpperCase() && label.length > 3) {
      label = toDisplayTitle(label);
    }

    subtopics.push({ label, refs });
  }

  return { subtopics, seeAlsoRaw };
}

function main() {
  const raw = fs.readFileSync(SRC_CSV, "utf8").replace(/^\uFEFF/, "");
  const rows = parseCsv(raw);
  const topics = [];
  const usedSlugs = new Set();
  const titleToSlug = new Map();

  for (let i = 1; i < rows.length; i++) {
    const [sectionRaw = "", subjectRaw = "", entryRaw = ""] = rows[i];
    const subject = subjectRaw.trim();
    if (!subject) continue;

    let slug = toSlug(subject);
    if (!slug) continue;
    let suffix = 2;
    while (usedSlugs.has(slug)) {
      slug = toSlug(subject) + "-" + suffix++;
    }
    usedSlugs.add(slug);

    const title = toDisplayTitle(subject);
    titleToSlug.set(subject.toUpperCase(), slug);

    const { subtopics, seeAlsoRaw } = parseEntry(entryRaw);
    const uniqueRefs = new Set();
    for (const st of subtopics) {
      for (const r of st.refs) {
        uniqueRefs.add(r.b + ":" + r.c + ":" + (r.vs ?? 0) + ":" + (r.ve ?? 0));
      }
    }

    topics.push({
      slug,
      title,
      section: sectionRaw.trim().toUpperCase().slice(0, 1) || title[0].toUpperCase(),
      subtopics,
      seeAlsoRaw,
      refCount: uniqueRefs.size,
    });
  }

  // Resolve seeAlsoRaw into valid topic slugs
  let totalSubtopics = 0;
  let totalRefs = 0;
  let topicsWithRefs = 0;

  const finalTopics = topics.map((t) => {
    const seeAlso = [];
    const seenSee = new Set();
    for (const rawTarget of t.seeAlsoRaw) {
      const upper = rawTarget.toUpperCase();
      const fixed = KNOWN_SEE_TYPOS[upper] ?? upper;
      const targetSlug = titleToSlug.get(fixed) ?? (usedSlugs.has(toSlug(fixed)) ? toSlug(fixed) : null);
      if (targetSlug && targetSlug !== t.slug && !seenSee.has(targetSlug)) {
        seenSee.add(targetSlug);
        seeAlso.push(targetSlug);
      }
    }
    totalSubtopics += t.subtopics.length;
    totalRefs += t.refCount;
    if (t.refCount > 0) topicsWithRefs++;

    return {
      slug: t.slug,
      title: t.title,
      section: t.section,
      refCount: t.refCount,
      subtopics: t.subtopics,
      ...(seeAlso.length > 0 ? { seeAlso } : {}),
    };
  });

  const payload = {
    meta: {
      source: "Orville J. Nave, Nave's Topical Bible (1896), Public Domain",
      dataset: "Brady Stephenson, BibleData (NavesTopicalDictionary.csv), CC BY 4.0, https://github.com/BradyStephenson/bible-data",
      generatedAt: new Date().toISOString(),
      topicCount: finalTopics.length,
      topicsWithRefs,
      subtopicCount: totalSubtopics,
      mappedRefCount: totalRefs,
    },
    topics: finalTopics,
  };

  fs.writeFileSync(OUT_JSON, JSON.stringify(payload));
  const sizeKb = (fs.statSync(OUT_JSON).size / 1024).toFixed(1);
  console.log("Wrote", OUT_JSON, "(" + sizeKb + " KB)");
  console.log("Meta:", payload.meta);

  // Quick spot check
  for (const s of ["forgiveness", "grief", "prayer", "courage", "faith"]) {
    const found = finalTopics.find((t) => t.slug === s);
    console.log("Spot check:", s, "->", found ? { title: found.title, refCount: found.refCount, subtopics: found.subtopics.length, seeAlso: found.seeAlso } : "MISSING");
  }
}

main();
