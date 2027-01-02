// After next build: list the shell files the service worker precaches, stamped with the build id.
// Writes public/offline/precache.json (not committed).
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const dist = path.join(root, process.env.NEXT_DIST_DIR || ".next");
const buildId = fs.readFileSync(path.join(dist, "BUILD_ID"), "utf8").trim();
const files = [];
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p);
    else files.push(p);
  }
};
walk(path.join(dist, "static"));
const assets = files
  .filter((f) => /\.(js|css|woff2?|ttf|otf|png|svg|webp|jpg)$/.test(f))
  .map((f) => "/_next/static/" + path.relative(path.join(dist, "static"), f).split(path.sep).map(encodeURIComponent).join("/"));
const shell = ["/", "/settings", "/settings/backup", "/plans", "/progress", "/collection", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png", "/offline/scripture.json", "/offline/books.json", "/offline/unavailable.html", "/offline/read.html"];
const out = path.join(root, "public", "offline");
fs.mkdirSync(out, { recursive: true });
for (const dir of ["brand", "art/portraits"]) {
  const d = path.join(root, "public", dir);
  if (fs.existsSync(d)) for (const n of fs.readdirSync(d)) if (/\.(png|svg|webp|jpg)$/.test(n)) shell.push("/" + dir + "/" + n);
}
shell.push("/icon.svg", "/apple-icon.png");
fs.writeFileSync(path.join(out, "precache.json"), JSON.stringify({ version: buildId, shell, assets }));
console.log(`offline: precache.json version ${buildId}, ${shell.length} shell pages, ${assets.length} assets`);
