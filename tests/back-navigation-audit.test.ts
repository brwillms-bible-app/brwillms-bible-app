import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { joinTrail, originForLocation, pageBackTarget, resolveReturnOrigin, honoursFrom } from "@/lib/returnOrigin";
import { readBackTarget } from "@/lib/readBack";
import { computeReturnOriginHref } from "@/components/ReturnOriginKeeper";

const src = (p: string) => readFileSync(p, "utf8");

function findAllAppPages(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) out.push(...findAllAppPages(full));
    else if (entry === "page.tsx") out.push(relative(process.cwd(), full).replace(/\\/g, "/"));
  }
  return out.sort();
}

describe("back-navigation audit: every internal page resolves its ?from= origin", () => {
  it("maps plain origins to their pages with plain labels", () => {
    expect(resolveReturnOrigin("home")).toMatchObject({ href: "/", label: "Home" });
    expect(resolveReturnOrigin("album")).toMatchObject({ href: "/collection", label: "My Album" });
    expect(resolveReturnOrigin("album:cards")).toMatchObject({ href: "/collection?tab=cards" });
    expect(resolveReturnOrigin("plans")).toMatchObject({ href: "/plans" });
    expect(resolveReturnOrigin("quizzes")).toMatchObject({ href: "/quizzes" });
    expect(resolveReturnOrigin("meet-jesus")).toMatchObject({ href: "/meet-jesus" });
    expect(resolveReturnOrigin("on-your-mind")).toMatchObject({ href: "/on-your-mind" });
    expect(resolveReturnOrigin("topics")).toMatchObject({ href: "/topics", label: "Subject guide" });
    expect(resolveReturnOrigin("maps")).toMatchObject({ href: "/maps" });
    expect(resolveReturnOrigin("topic:fear")).toMatchObject({ href: "/topics/fear", label: "Fear" });
    expect(resolveReturnOrigin("chapter:john:3")).toMatchObject({ href: "/book/john/3", label: "John 3" });
  });

  it("rejects unknown, malformed and unsafe origins", () => {
    for (const bad of ["", "nope", "topic:", "chapter:john:999", "javascript:alert(1)", "//evil", "person:john:no-such-person"]) {
      expect(resolveReturnOrigin(bad)).toBeUndefined();
    }
  });

  it("carries ?via= back so the previous page keeps its own origin", () => {
    expect(resolveReturnOrigin("quizzes", "album")?.href).toBe("/quizzes?from=album");
    expect(resolveReturnOrigin("topic:fear", "on-your-mind")?.href).toBe("/topics/fear?from=on-your-mind");
    expect(resolveReturnOrigin("topic:fear", "topics")?.href).toBe("/topics/fear?from=topics");
    expect(readBackTarget("topic:fear", { slug: "john", name: "John" }, true, "on-your-mind").href).toBe("/topics/fear?from=on-your-mind");
    expect(readBackTarget("plan:gospels-in-30-days", { slug: "matthew", name: "Matthew" }, false, "plans").href).toBe("/plans/gospels-in-30-days?from=plans");
  });

  it("carries a multi-step trail (~) so Back, Back, Back retraces the whole path", () => {
    expect(joinTrail("on-your-mind", "album")).toBe("on-your-mind~album");
    expect(joinTrail(null, "album")).toBeUndefined();
    expect(resolveReturnOrigin("topic:fear", "on-your-mind~album")?.href).toBe("/topics/fear?from=on-your-mind&via=album");
    expect(resolveReturnOrigin("plan:gospels-in-30-days", "plans~home")?.href).toBe("/plans/gospels-in-30-days?from=plans&via=home");
    expect(resolveReturnOrigin("quizzes", "album~javascript:alert(1)")?.href).toBe("/quizzes?from=album");
  });

  it("never points Back at the page itself and falls back to the natural parent", () => {
    expect(pageBackTarget({ from: "plans" }, { href: "/", label: "Home", origin: "home" }, "/plans").href).toBe("/");
    expect(pageBackTarget({ from: "bogus" }, { href: "/plans", label: "Reading plans", origin: "plans" }).href).toBe("/plans");
  });

  it("knows the origin token of each internal page and which pages honour ?from=", () => {
    expect(originForLocation("/")).toBe("home");
    expect(originForLocation("/collection", "?tab=cards")).toBe("album:cards");
    expect(originForLocation("/book/john/3")).toBe("chapter:john:3");
    expect(originForLocation("/read/psalm/23")).toBe("chapter:psalm:23");
    expect(originForLocation("/topics")).toBe("topics");
    expect(originForLocation("/topics/fear")).toBe("topic:fear");
    expect(honoursFrom("/topics")).toBe(true);
    expect(honoursFrom("/maps?map=john%2Fjohn-land")).toBe(true);
    expect(honoursFrom("/")).toBe(false);
    expect(honoursFrom("https://example.com/")).toBe(false);
  });

  it("never carries a stale ?from= across navigations (Back to Joel / Back to Psalms regression)", () => {
    const origin = "https://emmaus.test";
    // Step 1: clicking Maps from /book/joel stamps from=book:joel
    const fromJoel = computeReturnOriginHref("/maps", { pathname: "/book/joel", search: "", origin });
    expect(fromJoel).toBe("/maps?from=book%3Ajoel");
    // Step 2: later, clicking the SAME persistent nav link (using its original href) from Home stamps from=home, NOT book:joel
    const fromHome = computeReturnOriginHref("/maps", { pathname: "/", search: "", origin });
    expect(fromHome).toBe("/maps?from=home");
    // Step 3: clicking Quizzes from /book/psalms then later from /plans
    expect(computeReturnOriginHref("/quizzes", { pathname: "/book/psalms", search: "", origin })).toBe("/quizzes?from=book%3Apsalms");
    expect(computeReturnOriginHref("/quizzes", { pathname: "/plans", search: "?from=home", origin })).toBe("/quizzes?from=plans&via=home");
  });

  it("scene Who profiles return to Explore this scene -> Who", () => {
    expect(resolveReturnOrigin("scene:the-empty-tomb:who")?.href).toBe("/scene/the-empty-tomb#recap-who");
  });

  it("GATE: every non-Home route in src/app has an explicit back path", () => {
    const pages = findAllAppPages("src/app").filter((p) => p !== "src/app/page.tsx");
    expect(pages.length).toBeGreaterThanOrEqual(19);
    const missing: string[] = [];
    for (const p of pages) {
      const text = src(p);
      const hasDirectBack = text.includes("<PageBack") || text.includes("<BackButton");
      // /timeline delegates its BackButton to BibleTimelineView / BookTimelineView with originBack.
      // /collection renders its PageBack inside CollectionClient so it can sit in the compact album header.
      const delegatesAlbum = p === "src/app/collection/page.tsx" && text.includes("<CollectionClient") && src("src/components/collection/CollectionClient.tsx").includes("<PageBack");
      const delegatesBack = delegatesAlbum || (p === "src/app/timeline/page.tsx" && text.includes("originBack=") && src("src/components/timeline/BibleTimelineView.tsx").includes("<BackButton"));
      if (!hasDirectBack && !delegatesBack) {
        missing.push(p);
      }
    }
    expect(missing).toEqual([]);
  });

  it("enforces unified high-contrast back pill CSS and wide scene BsbTextNotes", () => {
    expect(src("src/app/layout.tsx")).toContain("<ReturnOriginKeeper />");
    expect(src("src/components/BackButton.tsx")).toContain("<FloatingBack");
    expect(src("src/components/VerseJump.tsx")).toContain("withSearchOrigin(href)");
    expect(src("src/app/back-navigation.css")).toContain("body:has(.scene-page .story-step-nav) .floating-back");
    // No legacy teal/cream-ring override on .floating-back or .maps-page > .back-btn in map-dashboard.css
    expect(src("src/app/map-dashboard.css")).not.toContain(".maps-page > .back-btn {");
    // Unified back pill rule in button-colors.css covers all four back button classes
    const btnCss = src("src/app/button-colors.css");
    expect(btnCss).toContain(".back-btn,");
    expect(btnCss).toContain(".floating-back,");
    expect(btnCss).toContain(".story-step-phone-back {");
    // Wide scene reader surfaces BsbTextNotes inside Notes & Recap tab
    expect(src("src/app/scene/[id]/page.tsx")).toContain("bsbNotesSlot=");
    expect(src("src/components/ScenePlayer.tsx")).toContain("{bsbNotesSlot}");
    // No hardcoded "Back to Exodus" on ten-commandments or hardcoded "Back to Home" in TopicProductionBody
    expect(src("src/app/ten-commandments/page.tsx")).not.toContain("Back to Exodus");
    expect(src("src/components/topics/TopicProductionBody.tsx")).not.toContain("← Back to Home");
  });
});
