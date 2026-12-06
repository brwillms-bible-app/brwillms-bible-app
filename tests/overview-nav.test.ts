import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("overview mode and sticky navigation", () => {
  it("adds an Overview / Full toggle and section jump chips on the Genesis hub", () => {
    const hub = src("src/components/book/BookHubClient.tsx");
    const nav = src("src/components/book/HubStickyNav.tsx");
    const extras = src("src/components/book/OverviewExtras.tsx");
    expect(hub).toMatch(/HubStickyNav/);
    expect(hub).toMatch(/OverviewExtras/);
    expect(hub).toMatch(/"overview"/);
    expect(nav).toMatch(/Overview/);
    expect(nav).toMatch(/Full/);
    expect(nav).toMatch(/aria-pressed/);
    expect(nav).toMatch(/aria-current/);
    // Dec 4: the per-book Timeline tab was replaced by one whole-Bible timeline on Home.
    expect(nav).not.toContain('label: "Timeline"');
    expect(nav).toContain("Scenes");
    expect(nav).toContain("Cards");
    expect(nav).toContain("Map");
    expect(nav).toContain("Go Deeper");
    expect(nav).toMatch(/hub-bottom-tabs/);
    expect(nav).toMatch(/jumpToHubSection/);
    expect(nav).toMatch(/prefers-reduced-motion/);
    expect(extras).toMatch(/overview-accordion/);
    expect(extras).toMatch(/hub-progress-ring/);
    expect(extras).toMatch(/counts\.total/);
  });

  it("keeps compact timeline and scene-grid variants behind the overview mode", () => {
    const timeline = src("src/components/book/TimelineStrip.tsx");
    const grid = src("src/components/book/SceneGrid.tsx");
    expect(timeline).toMatch(/id="hub-timeline"/);
    expect(timeline).toMatch(/compact/);
    expect(grid).toMatch(/id="story-grid"/);
    expect(grid).toMatch(/is-compact/);
  });

  it("adds a sticky prev/next pin bar and one back-to-hub button on scene pages", () => {
    const page = src("src/app/scene/[id]/page.tsx");
    const pin = src("src/components/book/ScenePinNav.tsx");
    expect(page).toMatch(/ScenePinNav/);
    expect(pin).toMatch(/scene-pin-nav/);
    expect(page).toMatch(/<BackButton href=\{hubHref\} label=\{nav\.hub\.name\} \/>/);
    expect(pin).toMatch(/scene-prev/);
    expect(pin).toMatch(/scene-next/);
    expect(page).not.toMatch(/className="scene-nav"/);
  });

  it("adds sticky collection filter chips", () => {
    const collection = src("src/components/collection/CollectionClient.tsx");
    const css = src("src/app/globals.css");
    expect(collection).toMatch(/collection-filters/);
    // The chip labels live in src/lib/albumShelves.ts (ALBUM_TYPE_CHIPS) since the album got type chips.
    const chips = src("src/lib/albumShelves.ts");
    expect(collection).toMatch(/ALBUM_TYPE_CHIPS/);
    expect(chips).toMatch(/All cards/);
    expect(chips).toMatch(/Characters/);
    expect(css).toMatch(/\.collection-filters/);
    expect(css).toMatch(/position: sticky/);
  });

  it("styles sticky chrome with 44px targets, scroll-spy affordances, and reduced motion", () => {
    const css = src("src/app/globals.css");
    expect(css).toMatch(/\.hub-sticky-nav/);
    expect(css).toMatch(/\.hub-bottom-tabs/);
    expect(css).toMatch(/min-height: 44px/);
    expect(css).toMatch(/scroll-margin-top/);
    expect(css).toMatch(/prefers-reduced-motion/);
    expect(css).toMatch(/\.scene-pin-nav/);
    expect(css).toMatch(/\.story-step-nav/);
    expect(css).toMatch(/\.story-step-back/);
    expect(css).toMatch(/hub-grid\.is-compact/);
  });
});
