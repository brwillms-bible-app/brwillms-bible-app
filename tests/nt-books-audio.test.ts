import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { NT_BOOKS, ntBookAudioPath } from "@/lib/ntBooks";
import { isSafeAudioFilePath } from "@/lib/speech/audioMap";
import manifest from "@/data/nt-book-audio.json";

const root = path.resolve(__dirname, "..");

describe("New Testament at-a-glance audio", () => {
  it("registers one clip for each of the 27 New Testament books, in canonical order", () => {
    expect(NT_BOOKS).toHaveLength(27);
    expect(manifest.books.map((b) => b.slug)).toEqual(NT_BOOKS.map((b) => b.slug));
    for (const book of NT_BOOKS) {
      const entry = manifest.books.find((b) => b.slug === book.slug);
      expect(entry, book.slug).toBeDefined();
      expect(entry!.file).toBe(ntBookAudioPath(book.slug));
      expect(fs.existsSync(path.join(root, "public", entry!.file)), entry!.file).toBe(true);
      expect(isSafeAudioFilePath(entry!.file), entry!.file).toBe(true);
      // The clip speaks the synopsis exactly, so its character count must match the on-page text.
      expect(entry!.characters, book.name).toBe(book.synopsis.length);
    }
  });

  it("shows the updated Luke synopsis without the outdated chapters 1-12 line", () => {
    const luke = NT_BOOKS.find((b) => b.slug === "luke")!;
    expect(luke.synopsis).toBe(
      "Luke writes a careful, orderly account of Jesus' life, showing that He came for everyone — the poor, the outsider, and the forgotten.",
    );
  });

  it("gives the New Testament list the same Listen controls as the Old Testament list", () => {
    const ui = fs.readFileSync(path.join(root, "src/components/NtBookSynopses.tsx"), "utf8");
    expect(ui).toContain('testId="nt-listen-all"');
    expect(ui).toContain("nt-book-listen-");
    expect(ui).toContain("ntBookAudioPath(book.slug)");
    expect(ui).toContain("settings.narration");
  });
});
