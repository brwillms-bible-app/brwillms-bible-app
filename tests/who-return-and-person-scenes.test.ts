import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { sceneTeaching } from "@/lib/sceneTeaching";
import { SceneRecap } from "@/components/scene/SceneTeaching";
import { personBackTarget, sceneWhoReturnHref, withWhoReturn } from "@/lib/personBack";
import { sceneProfileHref } from "@/lib/personLinks";
import { personSceneWithRail } from "@/lib/meetJesusRail";
import { shouldHardResetSceneScroll } from "@/lib/sceneScrollReset";
import { wantsWhoReturn } from "@/lib/sceneWhoReturn";
import { PersonScenesList, moreScenesLabel } from "@/components/person/PersonScenesList";
import { personProfile } from "@/lib/personProfile";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("scene Who -> character profile links carry the return context", () => {
  it("adds panel=who to the scene profile link", () => {
    expect(sceneProfileHref("john", "the-empty-tomb", "Simon Peter")).toBe(
      "/person/john/peter?from=scene%3Athe-empty-tomb&panel=who",
    );
  });

  it("keeps the Meet Jesus rail in the React href (rail=meet-jesus)", () => {
    expect(sceneProfileHref("john", "the-empty-tomb", "Mary Magdalene", { rail: true })).toBe(
      "/person/john/mary_magdalene?from=scene%3Athe-empty-tomb&panel=who&rail=meet-jesus",
    );
  });

  it("renders panel=who (and rail) on every Explore this scene Who profile link", () => {
    const teaching = sceneTeaching("john", "the-empty-tomb")!;
    const html = renderToStaticMarkup(
      createElement(SceneRecap, { teaching, bookSlug: "john", sceneId: "the-empty-tomb", railContext: { rail: true } }),
    );
    const hrefs = [...html.matchAll(/data-testid="recap-who-profile-[^"]+"[^>]*href="([^"]+)"|href="([^"]+)"[^>]*data-testid="recap-who-profile-[^"]+"/g)].map(
      (m) => m[1] ?? m[2],
    );
    expect(hrefs.length).toBeGreaterThanOrEqual(3);
    for (const h of hrefs) {
      expect(h).toContain("from=scene%3Athe-empty-tomb");
      expect(h).toContain("panel=who");
      expect(h).toContain("rail=meet-jesus");
    }
    expect(html).toContain('id="explore-who"');
    expect(html).toContain('id="explore-this-scene"');
  });

  it("profile Back and the origin scene link return to the Who list, keeping the rail", () => {
    const back = personBackTarget("scene:the-empty-tomb", { slug: "john", name: "John" }, { panel: "who", rail: "meet-jesus" });
    expect(back.href).toBe("/scene/the-empty-tomb?rail=meet-jesus&panel=who#explore-who");
    expect(back.label).toBe("Back to The Empty Tomb · Who");
    const plain = personBackTarget("scene:the-empty-tomb", { slug: "john", name: "John" }, { panel: "who" });
    expect(plain.href).toBe("/scene/the-empty-tomb?panel=who#explore-who");
    // Older links without panel keep the old behavior.
    expect(personBackTarget("scene:the-empty-tomb", { slug: "john", name: "John" }).href).toBe("/scene/the-empty-tomb");
    expect(sceneWhoReturnHref("come-and-see", { railFrom: "the-empty-tomb" })).toBe(
      "/scene/come-and-see?railFrom=the-empty-tomb&panel=who#explore-who",
    );
    expect(withWhoReturn("/person/john/peter?from=album")).toBe("/person/john/peter?from=album&panel=who");
  });

  it("profile scene links keep the rail when opened with rail=meet-jesus, and keep #anchors last", () => {
    expect(personSceneWithRail("/scene/the-good-shepherd", "meet-jesus", undefined)).toBe("/scene/the-good-shepherd?rail=meet-jesus");
    expect(personSceneWithRail("/scene/come-and-see", undefined, "the-empty-tomb")).toBe(
      "/scene/come-and-see?railFrom=the-empty-tomb",
    );
  });

  it("scene page restores the Who list on return and does not hard-reset scroll to the top", () => {
    expect(wantsWhoReturn("?rail=meet-jesus&panel=who", "")).toBe(true);
    expect(wantsWhoReturn("", "#explore-who")).toBe(true);
    expect(wantsWhoReturn("", "#explore-this-scene")).toBe(true);
    expect(wantsWhoReturn("?rail=meet-jesus", "")).toBe(false);
    expect(shouldHardResetSceneScroll({ hash: "", search: "?panel=who", isPopstate: false })).toBe(false);
    expect(shouldHardResetSceneScroll({ hash: "", search: "", isPopstate: false })).toBe(true);
    const page = src("src/app/scene/[id]/page.tsx");
    expect(page).toContain("<SceneWhoReturn sceneId={id} />");
    expect(src("src/components/scene/SceneTeaching.tsx")).toContain("rememberWhoReturn()");
  });

  it("character card overlay opened from Who offers a clear Back to Who in this scene", () => {
    const overlay = src("src/components/book/GlanceOverlay.tsx");
    expect(overlay).toContain("← Back to Who in this scene");
    expect(overlay).toContain("sceneIdOf(href) !== whoReturn.sceneId");
  });
});

describe("person profile scenes: one continuous list", () => {
  const mk = (n: number) =>
    Array.from({ length: n }, (_, i) => ({ id: `s${i + 1}`, title: `Scene ${i + 1}`, reference: "John 1", built: true, href: `/scene/s${i + 1}` }));

  it("Simon Peter (9 scenes) shows every scene with no toggle", () => {
    const peter = personProfile("john", "peter")!;
    expect(peter.scenes.length).toBe(9);
    const html = renderToStaticMarkup(
      createElement(PersonScenesList, {
        scenes: peter.scenes.map((s) => ({ ...s, href: `/scene/${s.id}` })),
      }),
    );
    expect((html.match(/<ul/g) ?? []).length).toBe(1);
    expect((html.match(/<li/g) ?? []).length).toBe(9);
    expect(html).not.toContain("more scene");
    expect(html).not.toContain("<details");
  });

  it("hides nothing behind a toggle when only 1 or 2 scenes overflow", () => {
    for (const n of [9, 10]) {
      const html = renderToStaticMarkup(createElement(PersonScenesList, { scenes: mk(n) }));
      expect((html.match(/<li/g) ?? []).length).toBe(n);
      expect(html).not.toContain("person-scenes-toggle");
    }
  });

  it("more than 2 overflow: toggle at the bottom, one list, correct plural", () => {
    const html = renderToStaticMarkup(createElement(PersonScenesList, { scenes: mk(12) }));
    expect((html.match(/<ul/g) ?? []).length).toBe(1);
    expect((html.match(/<li/g) ?? []).length).toBe(8);
    expect(html).toContain("Show 4 more scenes");
    expect(html.indexOf("person-scenes-toggle")).toBeGreaterThan(html.indexOf("</ul>"));
    expect(moreScenesLabel(1)).toBe("Show 1 more scene");
    expect(moreScenesLabel(3)).toBe("Show 3 more scenes");
  });

  it("profile page no longer splits the list with a details block", () => {
    const page = src("src/app/person/[slug]/[id]/page.tsx");
    expect(page).toContain("<PersonScenesList");
    expect(page).not.toContain("person-more");
  });
});
