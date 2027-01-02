// Builds the offline data files before each build (prebuild):
//  - public/offline/scripture.json : the whole public-domain BSB, compact, so every chapter can be read offline.
//  - public/offline/books.json     : for each book, its pages, phone-size art and narration files.
// Generated files are not committed.
import fs from "node:fs";
import crypto from "node:crypto";
import path from "node:path";

const root = process.cwd();
const out = path.join(root, "public", "offline");
fs.mkdirSync(out, { recursive: true });

const slugify = (name) => (name === "Psalm" ? "psalms" : name.toLowerCase().replace(/\s+/g, "-"));

// ---- Scripture ----
const lines = fs.readFileSync(path.join(root, "data", "bsb-official.txt"), "utf8").split(/\r?\n/);
const books = new Map();
for (const line of lines) {
  const tab = line.indexOf("\t");
  if (tab < 0) continue;
  const ref = line.slice(0, tab).trim();
  const text = line.slice(tab + 1).replace(/\t/g, " ").replace(/\s+$/u, "");
  const m = /^(.+?)\s+(\d+):(\d+)$/.exec(ref);
  if (!m) continue;
  const name = m[1];
  if (!books.has(name)) books.set(name, []);
  const chapters = books.get(name);
  const c = Number(m[2]) - 1;
  while (chapters.length <= c) chapters.push([]);
  chapters[c].push(text);
}
const scripture = { translation: "BSB", books: [...books.entries()].map(([name, chapters]) => ({ slug: slugify(name), name, chapters })) };
fs.writeFileSync(path.join(out, "scripture.json"), JSON.stringify(scripture));

// ---- Per-book assets ----
const exists = (p) => fs.existsSync(path.join(root, "public", p));
const phoneOf = (src) => {
  if (!src || !src.startsWith("/art/") || !src.endsWith(".webp")) return null;
  const phone = src.endsWith("-phone.webp") ? src : src.replace(/\.webp$/, "-phone.webp");
  if (exists(phone)) return phone;
  return exists(src) && fs.statSync(path.join(root, "public", src)).size <= 100 * 1024 ? src : null;
};
const audio = JSON.parse(fs.readFileSync(path.join(root, "src", "data", "audio.json"), "utf8"));
const audioByBook = new Map();
const addAudio = (passage, file) => {
  if (!file || !passage) return;
  const b = passage.replace(/\s+\d.*$/, "");
  if (!audioByBook.has(b)) audioByBook.set(b, new Set());
  audioByBook.get(b).add(file);
};
for (const e of [...(audio.entries || []), ...(audio.chapters || [])]) addAudio(e.passage, e.file);

const manifest = { books: {}, sceneBook: {} };
const booksDir = path.join(root, "src", "data", "books");
for (const file of fs.readdirSync(booksDir).filter((f) => f.endsWith(".json"))) {
  const book = JSON.parse(fs.readFileSync(path.join(booksDir, file), "utf8"));
  const slug = book.slug;
  const scriptureBook = scripture.books.find((b) => b.slug === slug);
  const chapterCount = scriptureBook ? scriptureBook.chapters.length : 0;
  const pages = [`/book/${slug}`];
  for (let c = 1; c <= chapterCount; c++) pages.push(`/book/${slug}/${c}`);
  const art = new Set();
  const scenes = [];
  for (const s of book.scenes || []) {
    if (s.status && s.status !== "built") continue;
    scenes.push(s.id);
    manifest.sceneBook[s.id] = slug;
    const p = phoneOf(s.thumbnail);
    if (p) art.add(p);
  }
  const intro = phoneOf(book.intro && (book.intro.image || book.intro.art));
  if (intro) art.add(intro);
  const files = [...(audioByBook.get(book.name) || [])].filter((f) => exists(f));
  for (const dir of ["ot-books", "nt-books"]) {
    const f = `/audio/${dir}/${slug}.m4a`;
    if (exists(f)) files.push(f);
  }
  manifest.books[slug] = {
    name: book.name,
    chapters: chapterCount,
    pages,
    scenes: scenes.map((id) => `/scene/${id}`),
    sceneIds: scenes,
    art: [...art],
    audio: [...new Set(files)],
  };
}
// Books without a book file still get their chapter pages.
for (const b of scripture.books) {
  if (manifest.books[b.slug]) continue;
  const pages = [`/book/${b.slug}`];
  for (let c = 1; c <= b.chapters.length; c++) pages.push(`/book/${b.slug}/${c}`);
  manifest.books[b.slug] = { name: b.name, chapters: b.chapters.length, pages, scenes: [], sceneIds: [], art: [], audio: [] };
}
// Per-chapter selection for reading-plan prefetch and heavy readers.
manifest.order = scripture.books.map((b) => b.slug);
manifest.scenes = {};
const chaptersOf = (passage) => {
  const m = /\s+(\d+)(?::(\d+))?(?:\s*[-–]\s*(?:(\d+):)?(\d+))?/.exec(" " + (passage || "").replace(/^.+?\s+(?=\d)/, ""));
  if (!m) return null;
  const start = Number(m[1]);
  const end = m[3] ? Number(m[3]) : start;
  return { start, end: Math.max(start, end), verse: Number(m[2] || 1) };
};
for (const slug of Object.keys(manifest.books)) {
  const b = manifest.books[slug];
  b.byChapter = {};
  for (let c = 1; c <= b.chapters; c++) b.byChapter[c] = { pages: [`/book/${slug}/${c}`], scenes: [], art: [], audio: [] };
}
const addTo = (b, passage, kind, url) => {
  const r = chaptersOf(passage);
  if (!b || !r || !url) return;
  for (let c = r.start; c <= r.end; c++) {
    const ch = b.byChapter[c];
    if (ch && !ch[kind].includes(url)) ch[kind].push(url);
  }
};
for (const file of fs.readdirSync(booksDir).filter((f) => f.endsWith(".json"))) {
  const book = JSON.parse(fs.readFileSync(path.join(booksDir, file), "utf8"));
  const b = manifest.books[book.slug];
  for (const sc of book.scenes || []) {
    if (sc.status && sc.status !== "built") continue;
    const r = chaptersOf(sc.reference);
    if (r) manifest.scenes[sc.id] = { slug: book.slug, chapter: r.start, verse: r.verse };
    addTo(b, sc.reference, "scenes", `/scene/${sc.id}`);
    addTo(b, sc.reference, "art", phoneOf(sc.thumbnail));
  }
}
for (const e of [...(audio.entries || []), ...(audio.chapters || [])]) {
  if (!e.file || !e.passage || !exists(e.file)) continue;
  const name = e.passage.replace(/\s+\d.*$/, "");
  const b = Object.values(manifest.books).find((x) => x.name === name);
  addTo(b, e.passage, "audio", e.file);
}
// Content fingerprints let a new release replace only the media that changed.
manifest.fingerprints = {};
for (const b of Object.values(manifest.books)) {
  for (const u of [...b.art, ...b.audio]) {
    if (manifest.fingerprints[u]) continue;
    manifest.sizes = manifest.sizes || {};
    manifest.sizes[u] = fs.statSync(path.join(root, "public", u)).size;
    manifest.fingerprints[u] = crypto.createHash("sha1").update(fs.readFileSync(path.join(root, "public", u))).digest("hex").slice(0, 12);
  }
}

fs.writeFileSync(path.join(out, "books.json"), JSON.stringify(manifest));
const size = (f) => (fs.statSync(path.join(out, f)).size / 1048576).toFixed(2);
console.log(`offline: scripture.json ${size("scripture.json")} MB, books.json ${size("books.json")} MB, ${Object.keys(manifest.books).length} books`);
