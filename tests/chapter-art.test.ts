import { describe, expect, it } from "vitest";
import { chapterArtMap, startChapterOf } from "@/lib/chapterArt";

describe("chapter art", () => {
  it("reads the starting chapter of a reference", () => {
    expect(startChapterOf("Genesis 1:1-5")).toBe(1);
    expect(startChapterOf("1 Samuel 17:4-11")).toBe(17);
    expect(startChapterOf("Genesis 11:27-12:9")).toBe(11);
    expect(startChapterOf("Introduction")).toBeNull();
  });

  it("uses the first painted scene that starts in each chapter", () => {
    const map = chapterArtMap([
      { id: "a", title: "A", reference: "Ruth 1:1-5", thumbnail: "/art/a.jpg" },
      { id: "b", title: "B", reference: "Ruth 1:6-18", thumbnail: "/art/b.jpg" },
      { id: "c", title: "C", reference: "Ruth 2:1-3", thumbnail: null },
      { id: "d", title: "D", reference: "Ruth 2:4-7", thumbnail: "/art/d.jpg" },
    ]);
    expect(map.get(1)?.sceneId).toBe("a");
    expect(map.get(2)?.sceneId).toBe("d");
    expect(map.has(3)).toBe(false);
  });

  it("leaves a book with no paintings empty", () => {
    expect(chapterArtMap([{ id: "x", title: "X", reference: "Luke 1:1-4", thumbnail: "" }]).size).toBe(0);
  });
});
