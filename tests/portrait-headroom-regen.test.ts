import { describe, expect, it } from "vitest";
import path from "node:path";
import sharp from "sharp";
import { cardFrontVisual, cardsForBook, getCollectionCard } from "@/lib/cards";

/**
 * Regenerated / hand-checked character portraits. hairTop is the top of the hair or head covering as a
 * fraction of the 1200px-tall source (measured with the headroom audit's detector, or by eye for the
 * two Marys, whose scene paintings the detector could not read). Headroom is measured in the 1:1 card
 * well, the tightest crop the app shows: (hairTop - windowTop) / windowHeight, with a 5:7 source.
 */
const TARGET = 0.11; // the Jesus fix landed at 11.1%
const WELL = 5 / 7; // square well height as a fraction of a 5:7 source
const CASES: Record<string, { hairTop: number; file: string; bookId?: string }> = {
  "char-miriam": { hairTop: 0.0867, file: "public/art/vignettes/exodus/char-miriam.jpg" },
  "char-pharaoh-exodus": { hairTop: 0.0875, file: "public/art/vignettes/exodus/char-pharaoh-exodus.jpg" },
  "char-reuben": { hairTop: 0.13, file: "public/art/vignettes/char-reuben.jpg" },
  "char-bezalel": { hairTop: 0.1167, file: "public/art/vignettes/exodus/char-bezalel.jpg" },
  "char-oholiab": { hairTop: 0.2, file: "public/art/vignettes/exodus/char-oholiab.jpg" },
  "char-mary-of-bethany": { hairTop: 271 / 1200, file: "public/art/vignettes/char-mary-of-bethany.jpg" },
  "char-mary-magdalene": { hairTop: 302 / 1200, file: "public/art/vignettes/char-mary-magdalene.jpg" },
  "char-judah": { hairTop: 0.1117, file: "public/art/vignettes/char-judah.jpg" },
  "char-benjamin": { hairTop: 0.0933, file: "public/art/vignettes/char-benjamin.jpg" },
  // Leviticus cards share some ids with Exodus; look them up by book.
  "char-moses": { hairTop: 0.0933, file: "public/art/vignettes/leviticus/char-moses.jpg", bookId: "leviticus" },
  "char-aaron": { hairTop: 0.0933, file: "public/art/vignettes/leviticus/char-aaron.jpg", bookId: "leviticus" },
  "char-nadab": { hairTop: 0.0925, file: "public/art/vignettes/leviticus/char-nadab.jpg", bookId: "leviticus" },
  "char-abihu": { hairTop: 0.1, file: "public/art/vignettes/leviticus/char-abihu.jpg", bookId: "leviticus" },
  "char-eleazar": { hairTop: 0.0925, file: "public/art/vignettes/leviticus/char-eleazar.jpg", bookId: "leviticus" },
  "char-ithamar": { hairTop: 0.0933, file: "public/art/vignettes/leviticus/char-ithamar.jpg", bookId: "leviticus" },
};

function posY(pos: string): number {
  const m = pos.match(/(-?\d+(?:\.\d+)?)\s*%\s*$/);
  return m ? Number(m[1]) / 100 : Number.NaN;
}

describe("regenerated portraits keep clear room above the hair", () => {
  for (const [id, entry] of Object.entries(CASES)) {
    const { hairTop, file } = entry;
    it(`${id} is 857x1200 with at least ${TARGET * 100}% headroom in the card well`, async () => {
      const meta = await sharp(path.resolve(__dirname, "..", file)).metadata();
      expect(meta.width).toBe(857);
      expect(meta.height).toBe(1200);
      const card = (entry.bookId
        ? cardsForBook(entry.bookId).find((c) => c.id === id)
        : getCollectionCard(id))!;
      const visual = cardFrontVisual(card);
      expect(visual.kind).toBe("photo");
      if (visual.kind !== "photo") return;
      const sy = posY(visual.objectPosition) * (1 - WELL);
      const headroom = (hairTop - sy) / WELL;
      expect(headroom, `${id} headroom at ${visual.objectPosition}`).toBeGreaterThanOrEqual(TARGET);
    });
  }
});
