import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { cardFrontVisual, getCollectionCard } from "@/lib/cards";

/** Parse the vertical object-position percentage (e.g. "50% 16%" -> 16). */
function posY(pos: string | undefined): number {
  const m = pos?.match(/(-?\d+(?:\.\d+)?)\s*%\s*$/);
  return m ? Number(m[1]) : Number.NaN;
}

describe("character portrait headroom", () => {
  it("keeps Barry's reported standing portraits focused near the top of the frame", () => {
    // Jacob is given extra top padding (16%) at Barry's request.
    const expected: Record<string, { maxY: number }> = {
      "char-narrator": { maxY: 16 },
      "char-adam": { maxY: 26 },
      "char-jacob": { maxY: 16 },
      "char-moses": { maxY: 1 },
      "char-aaron": { maxY: 6 },
      "char-miriam": { maxY: 0 },
      "char-pharaoh-exodus": { maxY: 0 },
      "char-jethro": { maxY: 2 },
      "char-zipporah": { maxY: 0 },
      "char-joshua": { maxY: 3 },
    };
    for (const [id, { maxY }] of Object.entries(expected)) {
      const card = getCollectionCard(id);
      expect(card, id).toBeTruthy();
      const visual = cardFrontVisual(card!);
      expect(visual.kind, `${id} has a photo`).toBe("photo");
      if (visual.kind === "photo") {
        expect(posY(visual.objectPosition), `${id} objectPosition ${visual.objectPosition}`).toBeLessThanOrEqual(maxY);
      }
    }
  });

  it("leaves Bezalel's work-scene crop alone (his head already sits in the well)", () => {
    const card = getCollectionCard("char-bezalel")!;
    const visual = cardFrontVisual(card);
    expect(visual.kind).toBe("photo");
    if (visual.kind === "photo") {
      expect(visual.objectPosition).toBe("50% 40%");
    }
  });

  it("defaults a character card without an explicit position to 50% 12%", () => {
    const text = fs.readFileSync(path.resolve(__dirname, "../src/lib/cards.ts"), "utf8");
    expect(text).toMatch(/portraitPosition \?\? "50% 12%"/);
  });

  it("keeps Abram's already-approved focal point near the top", () => {
    const visual = cardFrontVisual(getCollectionCard("char-abram")!);
    expect(visual.kind).toBe("photo");
    if (visual.kind === "photo") {
      expect(posY(visual.objectPosition)).toBeLessThanOrEqual(18);
    }
  });
});
