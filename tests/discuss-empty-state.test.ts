import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { discussionPromptsEmptyMessage } from "@/components/book/DiscussionPrompts";
import { getBookIndex, listBookSlugs } from "@/lib/books";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("Go Deeper empty state when a book has no discussion prompts", () => {
  it("uses one swappable helper for the coming-soon sentence", () => {
    expect(discussionPromptsEmptyMessage("Deuteronomy")).toBe(
      "Discussion prompts for Deuteronomy are coming soon.",
    );
    expect(discussionPromptsEmptyMessage("Luke")).toBe("Discussion prompts for Luke are coming soon.");
  });

  it("decides from book.discussions rather than a hard-coded book list", () => {
    const extras = src("src/components/book/OverviewExtras.tsx");
    const discuss = src("src/components/book/DiscussionPrompts.tsx");
    expect(extras).toContain("book.discussions.length > 0");
    expect(extras).not.toMatch(/deuteronomy|joshua|judges|1-samuel|luke/i);
    expect(discuss).toContain("prompts.length === 0");
    expect(discuss).toContain("discussionPromptsEmptyMessage");
  });

  it("skips the Go Deeper accordion and Show prompts button when there are no prompts", () => {
    const extras = src("src/components/book/OverviewExtras.tsx");
    const discuss = src("src/components/book/DiscussionPrompts.tsx");
    // Books with prompts still get the existing accordion and heading.
    expect(extras).toContain("<strong>Go Deeper</strong>");
    expect(extras).toContain("Tap to open");
    expect(discuss).toContain("Go Deeper");
    expect(discuss).toContain("Show prompts");
    // The empty path is a non-expandable note, not a details accordion or toggle.
    expect(extras).toContain("overview-notes-empty");
    expect(extras).toContain('id="hub-discuss"');
    expect(discuss).toContain("discuss-empty");
    expect(discuss).toContain("What we learn in {bookName}");
    const emptyFn = discuss.slice(discuss.indexOf("function DiscussionPromptsEmpty"), discuss.indexOf("export function DiscussionPrompts"));
    expect(emptyFn).toContain("discussionPromptsEmptyMessage");
    expect(emptyFn).not.toContain("Show prompts");
    expect(emptyFn).not.toContain("Tap to open");
    expect(emptyFn).not.toContain("<details");
  });

  it("keeps id hub-discuss so the Go Deeper nav still works on books with and without prompts", () => {
    const extras = src("src/components/book/OverviewExtras.tsx");
    const discuss = src("src/components/book/DiscussionPrompts.tsx");
    expect(extras).toMatch(/details id="hub-discuss"/);
    expect(extras).toMatch(/div id="hub-discuss"/);
    expect(discuss).toContain('id={embedded ? undefined : "hub-discuss"}');
  });

  it("treats books with an empty discussions list as empty, and leaves Ruth unchanged", () => {
    const emptySlugs = ["deuteronomy", "judges", "1-samuel", "2-samuel", "1-kings"];
    for (const slug of emptySlugs) {
      const data = JSON.parse(src(`src/data/books/${slug}.json`)) as { name: string; discussions: unknown[] };
      expect(data.discussions, slug).toEqual([]);
      expect(discussionPromptsEmptyMessage(data.name)).toBe(
        `Discussion prompts for ${data.name} are coming soon.`,
      );
    }
    // Only enabled/visible books are in getBookIndex; Judges and the Samuels / 1 Kings
    // indexes exist but are not enabled on this branch.
    for (const slug of ["deuteronomy"]) {
      const book = getBookIndex(slug);
      expect(book, slug).toBeTruthy();
      expect(book!.discussions, slug).toEqual([]);
    }
    const luke = getBookIndex("luke")!;
    expect(luke.intro.objectives.length).toBeGreaterThan(0);
    // Joshua gained Go Deeper prompts in its Definition of Done pass (Dec 18, 2026).
    expect(getBookIndex("joshua")!.discussions.length).toBeGreaterThan(0);
    const ruth = getBookIndex("ruth")!;
    expect(ruth.discussions.length).toBeGreaterThan(0);
    const prompted = listBookSlugs()
      .map((slug) => getBookIndex(slug))
      .filter((book): book is NonNullable<typeof book> => book != null && book.discussions.length > 0)
      .map((book) => book.slug);
    expect(prompted).toContain("ruth");
    expect(prompted).toContain("genesis");
  });
});
