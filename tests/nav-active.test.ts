import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { MAIN_NAV, navSectionForPath } from "@/lib/navSections";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("main nav active section mapping", () => {

  it("lists Continue, Home, My Album and highlights by route, not index", () => {
    expect(MAIN_NAV.map((item) => item.label)).toEqual([
      "Continue",
      "Home",
      "My Album",
    ]);
    expect(MAIN_NAV.map((item) => item.id)).toEqual(["journey", "scenes", "collection"]);
    expect(navSectionForPath("/scene/creation-light")).toBe("scenes");
    expect(navSectionForPath("/scene/cain-and-abel")).toBe("scenes");
    expect(navSectionForPath("/book/genesis")).toBe("journey");
    expect(navSectionForPath("/book/genesis/4")).toBe("journey");
    expect(navSectionForPath("/collection")).toBe("collection");
    expect(navSectionForPath("/collection?tab=family-tree")).toBe("collection");
    expect(navSectionForPath("/quizzes")).toBeNull();
    const nav = src("src/components/MainNav.tsx");
    expect(nav).toContain("active === item.id");
    expect(nav).not.toMatch(/MAIN_NAV\[\s*\d+\s*\]/);
    expect(nav).not.toMatch(/index\s*===|idx\s*===/);
  });

  it("marks the home page as the Home tab", () => {
    expect(navSectionForPath("/")).toBe("scenes");
    expect(navSectionForPath("")).toBe("scenes");
    expect(navSectionForPath("/?x=1")).toBe("scenes");
    expect(navSectionForPath("/#home-scenes")).toBe("scenes");
  });

  it("counts scene detail pages as Home, including nested ids", () => {
    expect(navSectionForPath("/scene/creation-light")).toBe("scenes");
    expect(navSectionForPath("/scene/the-fall")).toBe("scenes");
    expect(navSectionForPath("/scene/garden-of-eden/")).toBe("scenes");
  });

  it("counts book and chapter pages as Continue", () => {
    expect(navSectionForPath("/book/genesis")).toBe("journey");
    expect(navSectionForPath("/book/genesis/1")).toBe("journey");
    expect(navSectionForPath("/book/genesis/3")).toBe("journey");
    expect(navSectionForPath("/book/exodus")).toBe("journey");
    expect(navSectionForPath("/read/psalm/23")).toBe("journey");
  });

  it("maps collection and leaves quizzes and other routes inactive", () => {
    expect(navSectionForPath("/collection")).toBe("collection");
    expect(navSectionForPath("/collection/")).toBe("collection");
    expect(navSectionForPath("/quizzes")).toBeNull();
    expect(navSectionForPath("/copyright")).toBeNull();
    expect(navSectionForPath("/not-a-page")).toBeNull();
  });

  it("sets aria-current=page in the client nav and does not highlight dashboard Go-to tiles", () => {
    const nav = src("src/components/MainNav.tsx");
    const css = src("src/app/globals.css");
    const dash = src("src/components/dashboard/HomeDashboard.tsx");
    expect(nav).toContain("usePathname");
    expect(nav).toContain("continueTabHref");
    expect(nav).toContain("journeyHref");
    expect(nav).toContain('aria-current={isActive ? "page" : undefined}');
    expect(css).toMatch(/aria-current="page".*::after|::after[\s\S]*aria-current="page"/);
    expect(css).toMatch(/height:\s*3px/);
    expect(css).toMatch(/#9dc0be/);
    expect(css).toMatch(/font-weight:\s*800/);
    expect(dash).not.toMatch(/aria-current/);
  });
});
