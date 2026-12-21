import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { joinTrail, originForLocation, pageBackTarget, resolveReturnOrigin, honoursFrom } from "@/lib/returnOrigin";
import { readBackTarget } from "@/lib/readBack";

const src = (p: string) => readFileSync(p, "utf8");

describe("back-navigation audit: every internal page resolves its ?from= origin", () => {
  it("maps plain origins to their pages with plain labels", () => {
    expect(resolveReturnOrigin("home")).toMatchObject({ href: "/", label: "Home" });
    expect(resolveReturnOrigin("album")).toMatchObject({ href: "/collection", label: "My Album" });
    expect(resolveReturnOrigin("album:cards")).toMatchObject({ href: "/collection?tab=cards" });
    expect(resolveReturnOrigin("plans")).toMatchObject({ href: "/plans" });
    expect(resolveReturnOrigin("quizzes")).toMatchObject({ href: "/quizzes" });
    expect(resolveReturnOrigin("meet-jesus")).toMatchObject({ href: "/meet-jesus" });
    expect(resolveReturnOrigin("on-your-mind")).toMatchObject({ href: "/on-your-mind" });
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
    expect(originForLocation("/topics/fear")).toBe("topic:fear");
    expect(honoursFrom("/maps?map=john%2Fjohn-land")).toBe(true);
    expect(honoursFrom("/")).toBe(false);
    expect(honoursFrom("https://example.com/")).toBe(false);
  });

  it("scene Who profiles return to Explore this scene -> Who", () => {
    expect(resolveReturnOrigin("scene:the-empty-tomb:who")?.href).toBe("/scene/the-empty-tomb#recap-who");
  });

  it("wires the app-wide keeper, top Back and floating Back", () => {
    expect(src("src/app/layout.tsx")).toContain("<ReturnOriginKeeper />");
    expect(src("src/components/BackButton.tsx")).toContain("<FloatingBack");
    for (const p of ["src/app/plans/page.tsx", "src/app/collection/page.tsx", "src/app/maps/page.tsx", "src/app/meet-jesus/page.tsx", "src/app/topics/[slug]/page.tsx", "src/app/quizzes/page.tsx", "src/app/copyright/page.tsx", "src/app/on-your-mind/page.tsx", "src/app/book/[slug]/page.tsx"]) {
      expect(src(p)).toContain("<PageBack");
    }
    expect(src("src/components/VerseJump.tsx")).toContain("withSearchOrigin(href)");
    expect(src("src/app/back-navigation.css")).toContain("body:has(.scene-page .story-step-nav) .floating-back");
  });
});
