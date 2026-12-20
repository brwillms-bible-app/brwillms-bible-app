#!/usr/bin/env node
/**
 * Adds canonical Nave's Topical Bible topic slugs (topics: string[]) to every question
 * (both main questions and checkpoint questions) in src/data/trivia/*.json.
 *
 * Strategy:
 *   1. Exact verse overlap against data/naves-topics.json (verse-level hits beat chapter-level hits).
 *   2. Lexical/thematic boost when a Nave's topic title appears in the question, why, or proof quote.
 *   3. Fallback lexical match against Nave's titles if a verse has fewer than 2 direct Nave's hits.
 *   4. Every assigned slug is guaranteed to exist in data/naves-topics.json.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const NAVES = JSON.parse(fs.readFileSync(path.join(ROOT, "data/naves-topics.json"), "utf8"));
const TRIVIA_DIR = path.join(ROOT, "src/data/trivia");

const VALID_SLUGS = new Set(NAVES.topics.map((t) => t.slug));
const TOPIC_BY_SLUG = new Map(NAVES.topics.map((t) => [t.slug, t]));

// Build reverse index: "book:chapter:verse" -> [{ slug, exactVerse: boolean }]
// and "book:chapter" -> [slug]
const byVerse = new Map();
const byChapter = new Map();

for (const topic of NAVES.topics) {
  if (topic.refCount === 0) continue;
  const seenCh = new Set();
  for (const st of topic.subtopics) {
    for (const r of st.refs) {
      if (r.vs == null) {
        const ck = r.b + ":" + r.c;
        if (!seenCh.has(ck)) {
          seenCh.add(ck);
          let arr = byChapter.get(ck);
          if (!arr) byChapter.set(ck, (arr = []));
          arr.push(topic.slug);
        }
      } else {
        const end = r.ve ?? r.vs;
        for (let v = r.vs; v <= end; v++) {
          const vk = r.b + ":" + r.c + ":" + v;
          let arr = byVerse.get(vk);
          if (!arr) byVerse.set(vk, (arr = []));
          arr.push(topic.slug);
        }
      }
    }
  }
}

const STOP = new Set([
  "the", "and", "for", "that", "with", "this", "from", "they", "them", "their", "have", "were",
  "what", "when", "where", "which", "who", "whom", "whose", "will", "into", "unto", "upon",
  "about", "after", "before", "being", "does", "did", "done", "each", "even", "here", "there",
  "then", "than", "only", "over", "some", "such", "very", "your", "ours", "himself", "herself",
  "itself", "said", "says", "told", "asked", "came", "went", "made", "make", "take", "took",
  "give", "gave", "chapter", "book", "verse", "does", "call", "called", "name", "first",
]);

function wordsOf(text) {
  return (text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP.has(w));
}

// High-value thematic topics get a mild preference when tied with obscure names
const THEMATIC_BOOST = new Set([
  "creation", "faith", "forgiveness", "prayer", "courage", "love", "peace", "hope", "joy",
  "obedience", "covenant", "mercy", "grace-of-god", "repentance", "salvation", "worship",
  "humility", "patience", "wisdom", "justice", "holiness", "sacrifice", "praise", "redemption",
  "providence", "resurrection", "miracles", "temptation", "sin", "idolatry", "compassion",
  "hospitality", "kindness", "loyalty", "leadership", "prophecy", "angels", "healing",
  "passover", "sabbath", "tabernacle", "ten-commandments", "shepherd", "baptism", "parables",
  "kingdom-of-god", "holy-spirit", "eternal-life", "disciples", "atonement", "law",
]);

// Curated keyword -> Nave's slug hints for fallback
const KEYWORD_HINTS = [
  [/\bimage of god|created|creation\b/i, "creation"],
  [/\bforgiv/i, "forgiveness"],
  [/\bpray/i, "prayer"],
  [/\bcourag|strong and courageous\b/i, "courage"],
  [/\bfaith|believ/i, "faith"],
  [/\blove|loved\b/i, "love"],
  [/\bpeace\b/i, "peace"],
  [/\bhope\b/i, "hope"],
  [/\bjoy|rejoic/i, "joy"],
  [/\bobey|obedien/i, "obedience"],
  [/\bcovenant|promise/i, "covenant"],
  [/\bmercy|merciful|compassion/i, "mercy"],
  [/\bsacrifice|offering|altar|atonement\b/i, "sacrifice"],
  [/\bpassover|unleavened\b/i, "passover"],
  [/\bsabbath\b/i, "sabbath"],
  [/\bcommandment|sinai|law\b/i, "commandments"],
  [/\bshepherd|flock|sheep\b/i, "shepherd"],
  [/\bresurrect|risen|tomb\b/i, "resurrection"],
  [/\bmiracle|heal|blind|lame|leper\b/i, "miracles"],
  [/\btempt|serpent|deceiv\b/i, "temptation"],
  [/\bidol|golden calf\b/i, "idolatry"],
  [/\bhumbl|humility|meek\b/i, "humility"],
  [/\bwisdom|wise\b/i, "wisdom"],
  [/\bworship|praise\b/i, "worship"],
  [/\bholy|holiness\b/i, "holiness"],
  [/\bangel|gabriel\b/i, "angels"],
  [/\bparable\b/i, "parables"],
  [/\bking|kingdom|throne|anoint\b/i, "kings"],
  [/\bprophet|prophes/i, "prophets"],
  [/\bpriest|levite|tabernacle|ark\b/i, "priests"],
];

function tagQuestion(bookSlug, q) {
  const scores = new Map();
  const add = (slug, pts) => {
    if (!VALID_SLUGS.has(slug)) return;
    scores.set(slug, (scores.get(slug) ?? 0) + pts);
  };

  const ch = q.proof?.chapter ?? q.chapter;
  const vs = q.proof?.verseStart ?? 1;
  const ve = q.proof?.verseEnd ?? vs;

  // 1. Direct verse hits
  const verseHits = new Set();
  for (let v = vs; v <= ve; v++) {
    const arr = byVerse.get(bookSlug + ":" + ch + ":" + v);
    if (arr) {
      for (const slug of arr) {
        verseHits.add(slug);
        add(slug, 10);
      }
    }
  }

  // 2. Chapter-level hits (lower weight)
  const chArr = byChapter.get(bookSlug + ":" + ch);
  if (chArr) {
    for (const slug of chArr) {
      add(slug, 3);
    }
  }

  // 3. Lexical match against question + why + quote
  const text = [q.question, q.why, q.proof?.quote].filter(Boolean).join(" ");
  const lowerText = text.toLowerCase();
  const qWords = new Set(wordsOf(text));

  for (const [slug] of scores) {
    const topic = TOPIC_BY_SLUG.get(slug);
    if (!topic) continue;
    const tLower = topic.title.toLowerCase();
    if (lowerText.includes(tLower) && tLower.length >= 4) add(slug, 14);
    else {
      const tWords = wordsOf(topic.title);
      for (const w of tWords) {
        if (qWords.has(w)) add(slug, 6);
      }
    }
    if (THEMATIC_BOOST.has(slug)) add(slug, 5);
    // Slight preference for well-populated topics over 1-ref micro-entries
    if (topic.refCount >= 10) add(slug, 2);
  }

  // 4. Thematic regex hints
  for (const [re, slug] of KEYWORD_HINTS) {
    if (re.test(text) && VALID_SLUGS.has(slug)) {
      add(slug, verseHits.has(slug) ? 12 : 7);
    }
  }

  // 5. Fallback: exact single-word Nave's title matches from question words
  if (scores.size < 2) {
    for (const w of qWords) {
      if (VALID_SLUGS.has(w) && (TOPIC_BY_SLUG.get(w)?.refCount ?? 0) >= 3) {
        add(w, 6);
      }
    }
  }

  const ranked = [...scores.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 4)
    .map(([slug]) => slug);

  // Guarantee at least 1 valid topic slug
  if (ranked.length === 0) {
    const fallback = VALID_SLUGS.has(bookSlug) ? bookSlug : "faith";
    ranked.push(fallback);
  }
  return ranked;
}

let totalMain = 0;
let totalCheckpoint = 0;
const distinctTopics = new Set();

for (const file of fs.readdirSync(TRIVIA_DIR).sort()) {
  if (!file.endsWith(".json")) continue;
  const fullPath = path.join(TRIVIA_DIR, file);
  const data = JSON.parse(fs.readFileSync(fullPath, "utf8"));
  const bookSlug = data.slug;

  for (const q of data.questions ?? []) {
    q.topics = tagQuestion(bookSlug, q);
    totalMain++;
    for (const t of q.topics) distinctTopics.add(t);
  }
  for (const cp of data.checkpoints ?? []) {
    for (const q of cp.questions ?? []) {
      q.topics = tagQuestion(bookSlug, q);
      totalCheckpoint++;
      for (const t of q.topics) distinctTopics.add(t);
    }
  }

  fs.writeFileSync(fullPath, JSON.stringify(data, null, 2) + "\n");
}

console.log("Tagged trivia questions:", {
  main: totalMain,
  checkpoint: totalCheckpoint,
  total: totalMain + totalCheckpoint,
  distinctTopics: distinctTopics.size,
});

// Spot-check first 3 questions of genesis and john
for (const slug of ["genesis", "john"]) {
  const data = JSON.parse(fs.readFileSync(path.join(TRIVIA_DIR, slug + ".json"), "utf8"));
  console.log("\n=== " + slug + " sample ===");
  for (const q of data.questions.slice(0, 3)) {
    console.log(" ", q.id, "(" + q.reference + "):", q.topics, "—", q.question.slice(0, 70));
  }
}
