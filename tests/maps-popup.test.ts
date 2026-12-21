import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { albumMapsByBook } from "@/lib/albumMedia";
import { findAlbumMap } from "@/components/collection/CollectionExplore";

const root = path.resolve(__dirname, "..");
const read = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("Maps page opens each map in a popup", () => {
  it("serves a standalone /maps page with the shared Maps list", () => {
    const page = read("src/app/maps/page.tsx");
    // The standalone /maps page renders the same popup map list via MapsStandalone (map popup list + back-navigation audit).
    expect(page).toMatch(/<(AlbumMaps standalone|MapsStandalone) \/>/);
  });

  it("opens a map card into an accessible dialog instead of an off-screen stage", () => {
    const explore = read("src/components/collection/CollectionExplore.tsx");
    expect(explore).toContain("aria-haspopup=\"dialog\"");
    expect(explore).toContain("<AlbumMapPopup entry={open} onClose={closeMap} />");
    expect(explore).not.toContain("album-map-stage");
    // No pre-selected card: nothing is active until a popup is open.
    expect(explore).not.toContain("first?.id");
    expect(explore).toContain('open?.id === item.id ? " is-active" : ""');
  });

  it("makes the popup a modal dialog with close button, backdrop tap, Escape, and scroll lock", () => {
    const popup = read("src/components/collection/AlbumMapPopup.tsx");
    expect(popup).toContain('role="dialog"');
    expect(popup).toContain('aria-modal="true"');
    expect(popup).toContain('data-testid="album-map-popup-close"');
    expect(popup).toContain("if (e.target === e.currentTarget) onClose();");
    expect(popup).toContain('e.key === "Escape"');
    expect(popup).toContain('body.style.position = "fixed"');
    expect(popup).toContain("trapTabKey");
    expect(popup).toContain("Read in {entry.bookName}");
    expect(popup).toContain("<NationsMap");
    expect(popup).toContain("<MapPanel");
  });

  it("supports deep links via ?map=<id> or #<id>, by list id or map id", () => {
    const explore = read("src/components/collection/CollectionExplore.tsx");
    expect(explore).toContain('params.get("map")');
    expect(explore).toContain("window.location.hash");
    const books = albumMapsByBook();
    const first = books[0].maps[0];
    expect(findAlbumMap(books, first.id)?.id).toBe(first.id);
    expect(findAlbumMap(books, first.mapId)?.mapId).toBe(first.mapId);
    expect(findAlbumMap(books, "table-of-nations")?.mapId).toBe("table-of-nations");
    expect(findAlbumMap(books, "no-such-map")).toBeUndefined();
    expect(findAlbumMap(books, null)).toBeUndefined();
  });
});
