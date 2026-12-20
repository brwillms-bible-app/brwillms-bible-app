
import fs from "node:fs";
const R = "/workspace/emmaus-naves-topics";
const BOOKS = ["genesis","exodus","leviticus","numbers","deuteronomy","joshua","judges","ruth","1-samuel","2-samuel","1-kings","2-kings","1-chronicles","2-chronicles","ezra","nehemiah","esther","job","psalms","proverbs","ecclesiastes","song-of-songs","isaiah","jeremiah","lamentations","ezekiel","daniel","hosea","joel","amos","obadiah","jonah","micah","nahum","habakkuk","zephaniah","haggai","zechariah","malachi","matthew","mark","luke","john","acts","romans","1-corinthians","2-corinthians","galatians","ephesians","philippians","colossians","1-thessalonians","2-thessalonians","1-timothy","2-timothy","titus","philemon","hebrews","james","1-peter","2-peter","1-john","2-john","3-john","jude","revelation"];
// BSB verse counts for validation
const src = fs.readFileSync(R + "/src/lib/bible/books.ts", "utf8");
const cv = [];
const re = /chapterVerses:\s*\[([0-9,\s]+)\]/g; let m;
while ((m = re.exec(src))) cv.push(m[1].split(",").map((x) => Number(x.trim())));
if (cv.length !== 66) throw new Error("books " + cv.length);
function dec(id) {
  const n = Number(id); const b = Math.floor(n / 1e6); const c = Math.floor((n % 1e6) / 1e3); const v = n % 1e3;
  if (b < 1 || b > 66) return null;
  const chs = cv[b - 1]; if (c < 1 || c > chs.length) return null;
  if (v < 1 || v > chs[c - 1]) return null;
  return { b: BOOKS[b - 1], c, v };
}
const slugify = (t) => t.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const L = fs.readFileSync(R + "/data/sources/topic-votes.txt", "utf8").split(/\r?\n/);
const header = L[0];
const topics = new Map();
let bad = 0, rows = 0;
for (const line of L.slice(1)) {
  if (!line.trim()) continue;
  const [topic, s, e, votesRaw] = line.split("\t");
  rows++;
  const a = dec(s); if (!a) { bad++; continue; }
  const ref = { b: a.b, c: a.c, vs: a.v };
  if (e) { const z = dec(e); if (z && z.b === a.b && z.c === a.c && z.v > a.v) ref.ve = z.v; }
  const votes = Number(votesRaw);
  const slug = slugify(topic);
  if (!topics.has(slug)) topics.set(slug, { slug, title: topic, rows: [] });
  topics.get(slug).rows.push({ ...ref, votes });
}
const MIN_VOTES = 10;
let kept = 0;
const out = [];
for (const t of topics.values()) {
  t.rows.sort((x, y) => y.votes - x.votes);
  const top = t.rows.length ? t.rows[0].votes : 0;
  const floor = Math.max(MIN_VOTES, Math.round(top * 0.15));
  const seen = new Set();
  const refs = [];
  for (const x of t.rows) {
    if (x.votes < floor) break;
    const k = x.b + ":" + x.c + ":" + x.vs + ":" + (x.ve ?? x.vs);
    if (seen.has(k)) continue;
    seen.add(k);
    refs.push(x);
    if (refs.length >= 16) break; // keep a small reserve so dedupe against Nave's can still fill 5-8
  }
  kept += refs.length;
  const title = t.title.replace(/(^|\s)([a-z])/g, (_, p, ch) => p + ch.toUpperCase());
  out.push({ slug: t.slug, title, topVotes: top, refs });
}
out.sort((a, b) => a.slug.localeCompare(b.slug));
const payload = { meta: { source: "OpenBible.info Topical Bible topic votes (CC BY 4.0), https://www.openbible.info/topics/", file: "https://a.openbible.info/data/topic-votes.txt", header, imported: "topic names, verse references, vote scores only; no verse text", rows, invalidRefs: bad, topicCount: out.length, keptRefs: kept, minVotes: MIN_VOTES }, topics: out };
fs.writeFileSync(R + "/data/openbible-topics.json", JSON.stringify(payload));
console.log(payload.meta, (fs.statSync(R + "/data/openbible-topics.json").size / 1024).toFixed(0) + " KB");
const byslug = new Map(out.map((t) => [t.slug, t]));
for (const s of ["grief","loneliness","depression","stress","addiction","suicide","weary","tired","burnout"]) { const t = byslug.get(s); console.log(s, t ? t.refs.slice(0, 8).map((x) => x.b + " " + x.c + ":" + x.vs + (x.ve ? "-" + x.ve : "") + "(" + x.votes + ")").join(" ") : "MISSING"); }
