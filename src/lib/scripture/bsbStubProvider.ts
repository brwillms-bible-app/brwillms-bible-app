import "server-only";
import type { ScriptureProvider } from "./types";
import genesis12 from "@/data/bsb-stub/genesis-12.json";
import { bsbBookRange } from "./bsbGenesis";

/**
 * Berean Standard Bible provider (public domain — no key, no license fees).
 * Genesis 1–50, John 1–21, and Luke 1–24 are the official text from https://bereanbible.com/bsb.txt.
 * Genesis 12:1-9 remains the earlier bundled excerpt. Other references still
 * return clearly marked placeholder verses. Audio: "coming soon" unless a chapter recording exists.
 */
export const bsbStubProvider: ScriptureProvider = {
  id: "bsb",
  name: "Berean Standard Bible",
  attribution: "Berean Standard Bible (BSB) — public domain. BereanBible.com",
  isConfigured: () => true,
  async getPassage(p) {
    const verses = [];
    let usedOfficialGenesis13 = false;
    let usedPlaceholder = false;
    for (let c = p.startChapter; c <= p.endChapter; c++) {
      const first = c === p.startChapter ? p.startVerse : 1;
      const last = c === p.endChapter ? p.endVerse : p.book.chapterVerses[c - 1];
      const official = bsbBookRange(p.book.name, c, first, last);
      if (official && official.length === last - first + 1) {
        usedOfficialGenesis13 = true;
        for (const verse of official) verses.push({ number: verse.verse, text: verse.text });
        continue;
      }
      for (let v = first; v <= last; v++) {
        const real =
          p.book.name === genesis12.book && c === genesis12.chapter
            ? genesis12.verses.find((x) => x.number === v)
            : undefined;
        if (real) verses.push({ number: v, text: real.text });
        else {
          usedPlaceholder = true;
          verses.push({ number: v, text: `[Placeholder — BSB text for ${p.book.name} ${c}:${v} coming soon]` });
        }
      }
    }
    return {
      reference: p.display,
      stub: usedPlaceholder || !usedOfficialGenesis13,
      verses,
      audio: { url: null, comingSoon: true },
    };
  },
};
