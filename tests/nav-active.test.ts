import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { MAIN_NAV, navSectionForPath } from "@/lib/navSections";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("main nav active section mapping", () => {
  it("lists Home and My Album only (no Continue tab) and highlights by route, not index", () => {
    expect(MAIN_NAV.map((item) => item.label)).toEqual(["Home", "My Album"]);
    expect(MAIN_NAV.map((item) => item.id)).toEqual(["scenes", "collection"]);
    expect(MAIN_NAV.map((item) => item.href)).toEqual(["/", "/collection"]);
    const nav = src("src/components/MainNav.tsx");
    expect(nav).toContain("active === item.id");
    expect(nav).not.toMatch(/MAIN_NAV\[\s*\d+\s*\]/);
    expect(nav).not.toMatch(/index\s*===|idx\s*===/);
    expect(nav).not.toContain("continueTabHref");
    expect(nav).not.toContain('label: "Continue"');
  });

  it("marks the home page as the Home tab", () => {
    expect(navSectionForPath("/")).toBe("scenes");
    expect(navSectionForPath("")).toBe("scenes");
    expect(navSectionForPath(null)).toBe("scenes");
    expect(navSectionForPath("/?x=1")).toBe("scenes");
    expect(navSectionForPath("/#home-scenes")).toBe("scenes");
  });

  it.each([
    ["book hub", "/book/genesis"],
    ["book hub", "/book/luke/"],
    ["chapter reader", "/book/genesis/4"],
    ["chapter reader", "/book/luke/13#v6"],
    ["plain-text reader", "/read/psalm/23"],
    ["scene page", "/scene/creation-light"],
    ["scene page", "/scene/garden-of-eden/"],
    ["Ten Commandments", "/ten-commandments"],
    ["Ten Commandments", "/ten-commandments/"],
    ["person page", "/person/genesis/abraham"],
    ["book quiz", "/trivia/ruth"],
    ["timeline", "/timeline"],
    ["timeline for a book", "/timeline?book=luke"],
    ["reading plans", "/plans"],
    ["reading plan", "/plans/start-with-john"],
    ["progress", "/progress"],
    ["quizzes hub", "/quizzes"],
  ])("%s %s highlights Home", (_kind, route) => {
    expect(navSectionForPath(route)).toBe("scenes");
  });

  it.each(["/collection", "/collection/", "/collection?tab=family-tree", "/collection?tab=explore&view=maps"])(
    "My Album %s highlights My Album",
    (route) => {
      expect(navSectionForPath(route)).toBe("collection");
    },
  );

  it.each(["/copyright", "/not-a-page", "/bookstore", "/api/metrics"])("utility or unknown page %s highlights nothing", (route) => {
    expect(navSectionForPath(route)).toBeNull();
  });

  it("sets aria-current=page in the client nav and does not highlight dashboard Go-to tiles", () => {
    const nav = src("src/components/MainNav.tsx");
    const css = src("src/app/globals.css");
    const dash = src("src/components/dashboard/HomeDashboard.tsx");
    expect(nav).toContain("usePathname");
    expect(nav).toContain('aria-current={isActive ? "page" : undefined}');
    expect(css).toMatch(/aria-current="page".*::after|::after[\s\S]*aria-current="page"/);
    expect(css).toMatch(/height:\s*3px/);
    expect(css).toMatch(/#9dc0be/);
    expect(css).toMatch(/font-weight:\s*800/);
    // The hidden bold copy stacks above the label, so the underline is no wider than the label at 1280px.
    expect(css).toMatch(/\.topbar nav a \{\s*flex-direction:\s*column;\s*\}/);
    expect(dash).not.toMatch(/aria-current/);
  });
});
