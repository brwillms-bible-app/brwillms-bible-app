import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { MAIN_NAV, navSectionForPath } from "@/lib/navSections";
import {
  ALBUM_EXPLORE_VIEWS,
  ALBUM_GENEALOGY_SCENE_IDS,
  albumGenealogyScenes,
  albumMapCount,
  albumMapsByBook,
  albumPortraitCards,
} from "@/lib/albumMedia";
import { cardFrontVisual } from "@/lib/cards";

const root = path.resolve(__dirname, "..");

function read(rel: string) {
  return fs.readFileSync(path.join(root, rel), "utf8");
}

describe("My Album as the media home (version A)", () => {
  it("keeps the two-item top bar (Home, My Album) and does not add a Media tab", () => {
    expect(MAIN_NAV.map((item) => item.label)).toEqual(["Home", "My Album"]);
    expect(MAIN_NAV.map((item) => item.id)).toEqual(["scenes", "collection"]);
    expect(MAIN_NAV.some((item) => /media/i.test(item.label) || (item.id as string) === "media")).toBe(false);
    expect(navSectionForPath("/collection?tab=explore&view=maps")).toBe("collection");
    expect(navSectionForPath("/timeline")).toBeNull();
  });

  it("adds an Explore section in My Album, separate from earned cards", () => {
    const client = read("src/components/collection/CollectionClient.tsx");
    expect(client).toContain('{ id: "cards", label: "Cards" }');
    expect(client).toContain('{ id: "favorites", label: "Favorite verses" }');
    expect(client).not.toContain('{ id: "family-tree", label: "Family Tree" }');
    expect(client).toContain('{ id: "explore", label: "Explore" }');
    expect(client).toContain("<CollectionExplore");
    expect(client).toContain('params.set("tab", "explore")');
    expect(client).toContain('params.set("view", next)');
    expect(client).toContain("onOpenFamilyTree");
    // Cards remain the default section and keep the earned counter.
    expect(client).toContain('data-testid="collection-count"');
    expect(client).toContain('{section === "cards" ? (');
  });

  it("lists maps, timeline, portraits, and genealogy as Explore views with deep links", () => {
    expect(ALBUM_EXPLORE_VIEWS.map((item) => item.id)).toEqual([
      "maps",
      "timeline",
      "portraits",
      "genealogy",
    ]);
    const explore = read("src/components/collection/CollectionExplore.tsx");
    expect(explore).toContain("album-explore-tab-\${item.id}");
    expect(explore).toContain("album-explore-door-\${item.id}");
    expect(explore).toContain('data-testid="album-explore-tab-home"');
    expect(explore).toContain('data-testid="album-explore-home"');
    expect(explore).toContain('data-testid="album-explore-maps"');
    expect(explore).toContain('data-testid="album-explore-timeline"');
    expect(explore).toContain('data-testid="album-explore-portraits"');
    expect(explore).toContain('data-testid="album-explore-genealogy"');
  });

  it("catalogs book maps including Genesis, and does not invent empty books", () => {
    const books = albumMapsByBook();
    expect(books.length).toBeGreaterThan(0);
    expect(albumMapCount()).toBeGreaterThan(0);
    const genesis = books.find((book) => book.slug === "genesis");
    expect(genesis).toBeTruthy();
    const titles = genesis!.maps.map((item) => item.title);
    expect(titles.some((title) => /ancient near east/i.test(title))).toBe(true);
    expect(genesis!.maps.some((item) => item.mapId === "table-of-nations")).toBe(true);
    expect(books.every((book) => book.maps.length > 0)).toBe(true);
  });

  it("lists character portraits once for the LORD and Jesus, and never the narrator", () => {
    const portraits = albumPortraitCards();
    expect(portraits.length).toBeGreaterThan(0);
    expect(portraits.every((card) => card.type === "character")).toBe(true);
    expect(portraits.every((card) => cardFrontVisual(card).kind === "photo")).toBe(true);
    const byPerson = (id: string) => portraits.filter((card) => card.characterId === id);
    expect(byPerson("narrator")).toHaveLength(0);
    expect(byPerson("the_lord")).toHaveLength(0);
    expect(byPerson("jesus")).toHaveLength(1);
    expect(portraits.some((card) => card.characterId === "adam" || card.id === "char-adam")).toBe(true);
  });

  it("includes the four Genesis genealogy paintings and a path to the Family Tree", () => {
    expect([...ALBUM_GENEALOGY_SCENE_IDS]).toEqual([
      "adam-to-noah",
      "shem-line",
      "jacobs-twelve-sons",
      "esaus-line",
    ]);
    const scenes = albumGenealogyScenes();
    expect(scenes.map((scene) => scene.id)).toEqual([...ALBUM_GENEALOGY_SCENE_IDS]);
    expect(scenes.every((scene) => scene.image && scene.href.startsWith("/scene/"))).toBe(true);
    const explore = read("src/components/collection/CollectionExplore.tsx");
    expect(explore).toContain('data-testid="album-open-family-tree"');
    expect(explore).toContain("Family Tree");
    expect(explore).toContain("<CollectionFamilyTree");
  });

  it("keeps the standalone timeline page and points it back to My Album", () => {
    const page = read("src/app/timeline/page.tsx");
    expect(page).toContain("BibleTimelineView");
    const view = read("src/components/timeline/BibleTimelineView.tsx");
    expect(view).toContain('href="/collection?tab=explore&view=timeline"');
    expect(view).toContain('data-testid="timeline-album-link"');
    expect(view).toContain('variant === "embedded"');
  });

  it("keeps captions under portraits and genealogy art, never over the painting", () => {
    const css = read("src/app/globals.css");
    expect(css).toContain(".album-portrait-caption");
    expect(css).toContain(".album-genealogy-art");
    expect(css).toContain("object-fit: contain");
    const captionAt = css.indexOf(".album-portrait-caption");
    const frameAt = css.indexOf(".album-portrait-frame");
    expect(frameAt).toBeGreaterThan(-1);
    expect(captionAt).toBeGreaterThan(frameAt);
    // No absolute overlay of title text on the genealogy painting.
    const artBlock = css.slice(css.indexOf(".album-genealogy-art"), css.indexOf(".bible-timeline-page.is-embedded"));
    expect(artBlock).not.toContain("position: absolute");
  });
});
