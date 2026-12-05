import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { bibleTimeline } from "@/lib/bibleTimeline";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("whole-Bible timeline book rows start collapsed", () => {
  it("still lists Ruth with 8 scenes in Conquest and judges, the book the old short-book rule would auto-open", () => {
    const conquest = bibleTimeline().find((era) => era.period.label === "Conquest and judges");
    expect(conquest, "expected the Conquest and judges era").toBeTruthy();
    const ruth = conquest!.books.find((book) => book.slug === "ruth");
    expect(ruth, "expected Ruth in Conquest and judges").toBeTruthy();
    expect(ruth!.name).toBe("Ruth");
    expect(ruth!.scenes).toHaveLength(8);
    expect(ruth!.scenes.map((s) => s.title)).toEqual([
      "To Moab",
      "Ruth's Vow",
      "Return to Bethlehem",
      "Ruth Gleans",
      "Boaz's Kindness",
      "At the Threshing Floor",
      "At the Town Gate",
      "Obed Is Born",
    ]);
  });

  it("keeps the /timeline route on the shared view", () => {
    expect(src("src/app/timeline/page.tsx")).toContain("<BibleTimelineView");
  });

  it("leaves every book details closed on load, including books with 8 or fewer scenes", () => {
    const page = src("src/components/timeline/BibleTimelineView.tsx");
    expect(page).toMatch(/<details key=\{book\.slug\} className="bible-era-book"[^>]*>/);
    expect(page).not.toMatch(/<details[^>]*\sopen[=\s>]/);
    expect(page).not.toContain("open={book.scenes.length");
    expect(page).not.toContain("scenes.length <= 8");
    // Native <details>/<summary> still provides expand and collapse on tap.
    expect(page).toContain("<summary");
    expect(page).toContain("{book.name}");
    expect(page).toContain("Open {book.name}");
  });
});
