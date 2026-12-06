import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { booksWithScenes, resolveActiveBook, type BookCatalogEntry } from "@/lib/activeBook";
import { bookCarouselSlides, genesisCarouselSlides } from "@/lib/genesisCarousel";
import { V1_SCENE_IDS } from "@/lib/v1Scope";
import { OT_REGISTRY, OT_REGISTRY_ALL } from "@/lib/otRegistry";
// Branch-agnostic: each book branch enables its own OT book, so the "no scenes yet" example is the first disabled one.
// Once every registered OT book is enabled there is no "no scenes yet" example left; those cases are skipped.
const EMPTY_OT = OT_REGISTRY_ALL.find((b) => !OT_REGISTRY.some((e) => e.slug === b.slug))!;
const EMPTY_OT_NAME = EMPTY_OT ? (EMPTY_OT.index as { name: string }).name : "";


const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

const laterGenesis = "jacob-wrestles";

const twoBookCatalog: BookCatalogEntry[] = [
  {
    slug: "genesis",
    name: "Genesis",
    scenes: [
      { id: "creation-light", title: "Day One", image: "/art/creation-light.jpg", passage: "Genesis 1:1-5" },
      { id: laterGenesis, title: "Jacob Wrestles", image: "/art/jacob-wrestles.jpg", passage: "Genesis 32:22-32" },
    ],
  },
  {
    slug: "exodus",
    name: "Exodus",
    scenes: [
      { id: "burning-bush", title: "The Burning Bush", image: "/art/burning-bush.jpg", passage: "Exodus 3:1-12" },
      { id: "parting-sea", title: "Through the Sea", image: "/art/parting-sea.jpg", passage: "Exodus 14:21-31" },
    ],
  },
];

describe("active book selection", () => {
  it("falls back to Genesis for a new visitor", () => {
    const book = resolveActiveBook({});
    expect(book.slug).toBe("genesis");
    expect(book.name).toBe("Genesis");
    expect(book.hubHref).toBe("/book/genesis");
    expect(book.startChapterHref).toBe("/book/genesis/1");
    expect(book.firstScene.id).toBe("creation-light");
    expect(book.ctaLabel).toBe("Begin with Genesis");
    expect(book.ctaHref).toBe("/scene/creation-light");
    expect(book.slides.map((slide) => slide.id)).toEqual([...V1_SCENE_IDS]);
    expect(book.slides).toEqual(genesisCarouselSlides());
  });

  it("uses the book of the last visited scene, including a later Genesis arc", () => {
    const book = resolveActiveBook({ lastSceneId: laterGenesis });
    expect(book.slug).toBe("genesis");
    expect(book.ctaLabel).toBe("Continue the story");
    expect(book.ctaHref).toBe("/book/genesis/32#v1"); // resume stays in the reader, never the scene page
    expect(book.slides.some((slide) => slide.id === laterGenesis)).toBe(true);
  });

  it("uses progress when last-scene is missing, and ignores unknown last-scene ids", () => {
    expect(resolveActiveBook({ lastSceneId: "not-a-scene" }).slug).toBe("genesis");
    expect(resolveActiveBook({ lastSceneId: "word-was-god" }).slug).toBe("genesis");

    const fromProgress = resolveActiveBook({
      completedSceneIds: ["parting-sea"],
      catalog: twoBookCatalog,
    });
    expect(fromProgress.slug).toBe("exodus");
    expect(fromProgress.name).toBe("Exodus");
    expect(fromProgress.ctaLabel).toBe("Continue the story");
    expect(fromProgress.ctaHref).toBe("/scene/burning-bush");
    expect(fromProgress.slides.map((slide) => slide.id)).toEqual(["burning-bush", "parting-sea"]);
    expect(fromProgress.slides).toEqual(bookCarouselSlides(twoBookCatalog[1].scenes));
  });

  it("prefers last-scene over completed progress and stays book-generic", () => {
    const book = resolveActiveBook({
      lastSceneId: "burning-bush",
      completedSceneIds: [laterGenesis, "creation-light"],
      catalog: twoBookCatalog,
    });
    expect(book.slug).toBe("exodus");
    expect(book.name).toBe("Exodus");
    expect(book.firstScene.id).toBe("burning-bush");
    expect(book.ctaHref).toBe("/scene/burning-bush");
    expect(book.startChapterHref).toBe("/book/exodus/1");
  });


  it.skipIf(!EMPTY_OT)("lets an explicit focus override last-scene, including an OT book with no scenes yet", () => {
    const seeded = resolveActiveBook({
      lastSceneId: laterGenesis,
      focusedBookId: EMPTY_OT.slug,
    });
    expect(seeded.slug).toBe(EMPTY_OT.slug);
    expect(seeded.name).toBe(EMPTY_OT_NAME);
    expect(seeded.hasScenes).toBe(false);
    expect(seeded.slides).toEqual([]);
  });
  it("builds today's catalog from in-scope scene data, Genesis first", () => {
    const catalog = booksWithScenes();
    const slugs = catalog.map((book) => book.slug);
    expect(slugs[0]).toBe("genesis");
    expect(slugs).toContain("john");
    expect(slugs).toEqual(["genesis", "john", ...slugs.filter((s) => s !== "genesis" && s !== "john")]);
    expect(slugs).toContain("leviticus");
    expect(catalog[0].scenes.map((scene) => scene.id)).toEqual([...V1_SCENE_IDS]);
  });
});

describe("home story focus wiring", () => {
  it("puts the active book, Start/Continue, and Start/Continue above the collapsed OT summaries", () => {
    const home = src("src/app/page.tsx");
    const focus = src("src/components/HomeStoryFocus.tsx");
    const combined = `${home}\n${focus}`;
    expect(home.indexOf("<HomeStoryFocus")).toBeGreaterThan(-1);
    expect(home.indexOf("<HomeStoryFocus")).toBeLessThan(home.indexOf("<OtBookSynopses"));
    expect(focus).toContain("<HomeDashboard");
    expect(focus).toContain("<HomeContinueCard");
    expect(focus).not.toContain("<GenesisCarousel");
    expect(focus).toContain("book.ctaLabel");
    expect(focus).toContain('data-testid="home-active-book"');
    expect(focus).toContain('data-testid="home-start-the-story"');
    expect(combined.indexOf("<HomeStoryFocus")).toBeLessThan(combined.indexOf("<OtBookSynopses"));
  });
});
