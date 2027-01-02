import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import scenes from "@/data/scenes.json";
import { objectives, routes } from "@/lib/content";
import { validatePassageRequest } from "@/lib/bible/reference";
import { ESV_NOTICE } from "@/lib/esv/notice";

const root = path.resolve(__dirname, "..");
function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)],
  );
}
const srcFiles = walk(path.join(root, "src"));
const clientFiles = srcFiles.filter((f) => /\.(tsx?|jsx?)$/.test(f) && fs.readFileSync(f, "utf8").includes('"use client"'));

describe("compliance guards", () => {
  it("notice text is exactly Crossway's required wording", () => {
    expect(ESV_NOTICE).toBe(
      "Scripture quotations are from the ESV® Bible (The Holy Bible, English Standard Version®), © 2001 by Crossway, a publishing ministry of Good News Publishers. Used by permission. All rights reserved. https://www.esv.org",
    );
  });

  it("scenes contain only references/artwork/timing — no text fields", () => {
    const allowed = new Set(["id", "book", "title", "passage", "image", "duration", "mapId", "objectiveId", "mapRoute", "palette", "visual"]);
    for (const s of scenes.scenes) {
      for (const k of Object.keys(s)) expect(allowed.has(k), `unexpected key ${k}`).toBe(true);
      expect(validatePassageRequest(s.passage).ok, s.passage).toBe(true);
      expect(s.duration).toBeGreaterThan(0);
      // Scenes without art (Luke scene pages, text-only books) omit image and show the coded "Art coming" slot.
      if (s.image) expect(fs.existsSync(path.join(root, "public", s.image)), s.image).toBe(true);
      const sc = s as { objectiveId?: string; mapRoute?: string };
      if (sc.objectiveId) expect(objectives[sc.objectiveId], sc.objectiveId).toBeTruthy();
      if (sc.mapRoute) expect(routes[sc.mapRoute], sc.mapRoute).toBeTruthy();
    }
  });

  it("no client-side persistence APIs or service workers anywhere in src except collection and reflection progress", () => {
    const allowed = new Set([
      path.join(root, "src/lib/collectionProgress.ts"),
      path.join(root, "src/lib/collectionProgressStore.ts"),
      path.join(root, "src/lib/continueProgress.ts"),
      path.join(root, "src/lib/appSettings.ts"),
      path.join(root, "src/lib/cards.ts"),
      path.join(root, "src/components/collection/useCollectionProgress.ts"),
      path.join(root, "src/lib/reflectionStorage.ts"),
      // Narration minutes for the home dashboard (pba.listening.v1), device-only like collection progress.
      path.join(root, "src/lib/listeningProgress.ts"),
      // Meet Jesus scenes tapped past in the guided rail (pba.meetJesus.v1), device-only like other progress.
      path.join(root, "src/lib/meetJesusProgress.ts"),
      path.join(root, "src/lib/resetProgress.ts"),
      path.join(root, "src/lib/favorites.ts"),
      path.join(root, "src/lib/verseOfTheDay.ts"),
      path.join(root, "src/lib/votdCore.ts"),
      // Recently viewed books on home (pba.recentBooks.v1): book ids and timestamps only.
      path.join(root, "src/lib/recentBooks.ts"),
      // Reading-plan choice and day checks (pba.readingPlan.v1), device-only like other progress.
      path.join(root, "src/lib/readingPlans/progress.ts"),
      // Scene audio speed (pba.playbackSpeed.v1), per-scene journal (pba.sceneJournal.v1),
      // and Add to Home Screen visit/dismiss flags — device-only like other progress.
      path.join(root, "src/lib/playbackSpeed.ts"),
      path.join(root, "src/lib/sceneJournal.ts"),
      path.join(root, "src/lib/addToHomeScreen.ts"),
      // Anonymous analytics (pba.analytics.v1): first-seen date and sent-once flags only; off unless flagged.
      path.join(root, "src/lib/analytics.ts"),
      // Continue listening (pba.listenResume.v1): one page path, label, and seconds — device-only.
      path.join(root, "src/lib/listenResume.ts"),
      // Book trivia attempts (pba.trivia.v1): per-book scores, attempt count and lock — device-only.
      path.join(root, "src/lib/trivia.ts"),
      // Backup & move to another device (v1.1): reads and restores the same device-only saved items above.
      path.join(root, "src/lib/progressBackup.ts"),
      // Offline mode: registers the service worker and keeps only a usage flag on the device.
      path.join(root, "src/components/offline/OfflineKeeper.tsx"),
      // Ultra-wide shelf expand/collapse, remembered for this session only (UX finding 16). Uses sessionStorage, see below.
      path.join(root, "src/lib/shelfShowAll.ts"),
    ]);
    // The one file allowed to use sessionStorage: a per-session UI preference, cleared when the tab closes.
    const sessionAllowed = new Set([path.join(root, "src/lib/shelfShowAll.ts")]);
    for (const f of srcFiles) {
      const code = fs.readFileSync(f, "utf8");
      // Offline mode (approved Jan 1, 2027): the offline keeper registers the service worker and reads its status.
      if (f === path.join(root, "src/components/offline/OfflineKeeper.tsx") || f === path.join(root, "src/components/offline/OfflineStorageSettings.tsx") || f === path.join(root, "src/components/offline/SavedOfflineMark.tsx") || f === path.join(root, "src/components/offline/offlineClient.ts")) {
        expect(code, f).not.toMatch(/sessionStorage|indexedDB|caches\.open|localStorage/);
        continue;
      }
      if (allowed.has(f)) {
        expect(code, f).not.toMatch(sessionAllowed.has(f) ? /indexedDB|caches\.open|serviceWorker/ : /sessionStorage|indexedDB|caches\.open|serviceWorker/);
        continue;
      }
      expect(code, f).not.toMatch(/localStorage|sessionStorage|indexedDB|caches\.open|serviceWorker/);
    }
    // Offline mode (approved Jan 1, 2027) ships public/sw.js; it must never cache ESV responses.
    expect(fs.readFileSync(path.join(root, "public/sw.js"), "utf8")).toContain("/api/esv");
  });

  it("client components never touch the key or server ESV modules", () => {
    expect(clientFiles.length).toBeGreaterThan(0);
    for (const f of clientFiles) {
      const code = fs.readFileSync(f, "utf8");
      expect(code, f).not.toMatch(/process\.env\.ESV|process\.env\.ELEVENLABS|@\/lib\/esv\/(config|proxy)|@\/lib\/speech\/speechRoute|api\.esv\.org|api\.elevenlabs\.io/);
    }
    for (const f of srcFiles) expect(fs.readFileSync(f, "utf8"), f).not.toMatch(/NEXT_PUBLIC_ESV|NEXT_PUBLIC_ELEVENLABS/);
  });

  it("no TTS / speech synthesis and no monetization hooks", () => {
    // Verbatim Scripture text is exempt (BSB packs, verse-of-the-day pool, narration scripts):
    // e.g. "stripes" in Isaiah 53:5 and "stripe for stripe" in Exodus 21:25 would otherwise match /stripe/.
    const scriptureData = /(?:^|[\\/])(?:bsb-[^\\/]*|votd-verses|narration-scripts[\\/][^\\/]+|audio)\.json$/;
    for (const f of srcFiles) {
      if (scriptureData.test(f)) continue;
      const code = fs.readFileSync(f, "utf8");
      expect(code, f).not.toMatch(/speechSynthesis|SpeechSynthesisUtterance|\bstripe\b|adsbygoogle|paypal|subscribe now/i);
    }
  });

  it("committed audio may only be public-domain files under public/audio (never ESV)", () => {
    const all = walk(path.join(root, "public")).concat(srcFiles);
    const audio = all.filter((f) => /\.(mp3|m4a|wav|ogg)$/i.test(f));
    for (const f of audio) {
      const rel = path.relative(root, f);
      expect(rel.startsWith("public/audio/"), rel).toBe(true);
      expect(rel, rel).not.toMatch(/esv/i);
    }
  });

  it("Genesis 12 scene matches the first-deliverable spec", () => {
    const g = scenes.scenes.find((x) => x.passage === "Genesis 12:1-9") as Record<string, unknown>;
    expect(g).toMatchObject({ image: "/art/genesis-12.webp", objectiveId: "gen12-trust-obey", mapRoute: "haran-to-shechem" });
    expect(objectives["gen12-trust-obey"].text).toBe(
      "God calls Abram to trust and obey, with a promise of blessing for all nations",
    );
    const r = routes["haran-to-shechem"];
    expect(r.path[0]).toEqual([39.03, 36.87]);
    expect(r.path[r.path.length - 1]).toEqual([35.28, 32.21]);
  });

  it("bundled Scripture is public-domain BSB only (no ESV)", () => {
    const stubDir = path.join(root, "src/data/bsb-stub");
    for (const f of fs.readdirSync(stubDir)) {
      const j = JSON.parse(fs.readFileSync(path.join(stubDir, f), "utf8"));
      expect(j._note).toMatch(/public domain/i);
      expect(j._note).toMatch(/NOT ESV/);
    }
    const official = JSON.parse(fs.readFileSync(path.join(root, "src/data/bsb-genesis-1-3.json"), "utf8"));
    expect(official._note).toMatch(/public domain/i);
    expect(official._note).toMatch(/NOT ESV/);
    expect(official._source).toBe("https://bereanbible.com/bsb.txt");
    const votd = JSON.parse(fs.readFileSync(path.join(root, "src/data/votd-verses.json"), "utf8"));
    expect(votd._note).toMatch(/public domain/i);
    expect(votd._note).toMatch(/NOT ESV/);
    expect(votd._source).toBe("https://bereanbible.com/bsb.txt");
    expect(votd.translation).toBe("BSB");
    expect(votd.verses.length).toBeGreaterThanOrEqual(365);
  });

  it(".env files are gitignored and .env.example has no value", () => {
    expect(fs.readFileSync(path.join(root, ".gitignore"), "utf8")).toMatch(/^\.env\*$/m);
    const example = fs.readFileSync(path.join(root, ".env.example"), "utf8");
    expect(example).toMatch(/^ESV_API_KEY=$/m);
    expect(example).toMatch(/^ELEVENLABS_API_KEY=$/m);
    expect(example).toMatch(/^ELEVENLABS_VOICE_NARRATOR=$/m);
    expect(example).toMatch(/^ELEVENLABS_VOICE_JESUS=$/m);
    expect(example).toMatch(/^ELEVENLABS_VOICE_PETER=$/m);
    expect(example).toMatch(/^ELEVENLABS_VOICE_GOD=$/m);
    expect(example).toMatch(/^ELEVENLABS_VOICE_SATAN=$/m);
    expect(example).toMatch(/^ELEVENLABS_VOICE_ADAM=$/m);
    expect(example).toMatch(/^ELEVENLABS_VOICE_EVE=$/m);
    expect(example).toMatch(/^ELEVENLABS_VOICE_ABRAM=$/m);
    expect(example).toMatch(/^ELEVENLABS_VOICE_PHARAOH=$/m);
  });
});
