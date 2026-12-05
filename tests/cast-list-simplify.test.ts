import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("Who's in this book is a clean trading-card list", () => {
  const cast = src("src/components/book/CastList.tsx");
  const hub = src("src/components/book/BookHubClient.tsx");
  const extras = src("src/components/book/OverviewExtras.tsx");

  it("keeps earned collectible cards and their existing tap behavior", () => {
    expect(cast).toContain("TradingCard");
    expect(cast).toContain("characterCardsForJourney(bookId)");
    expect(cast).toContain("cardState(");
    expect(cast).toContain("onActivate");
    expect(cast).toContain("sceneHref");
    expect(cast).toContain("Who&apos;s in this book");
    expect(hub).toContain("<CastList");
    expect(extras).toContain("<CastList");
  });

  it("removes the scene-list dropdown and does not add First seen in links", () => {
    expect(cast).not.toContain("cast-scene-filter");
    expect(cast).not.toContain("Filter by scene");
    expect(cast).not.toContain("setFilter");
    expect(cast).not.toMatch(/<select[\s>]/);
    expect(cast).not.toMatch(/First seen in/);
    expect(cast).not.toMatch(/<details className="cast-item">/);
    expect(cast).not.toContain("visiblePeople");
  });
});
