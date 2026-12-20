import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { getRawBookIndex, listBookSlugs } from "@/lib/books";
import { peopleBackHref, personProfile } from "@/lib/personProfile";
import { personBackTarget, personHrefFrom, sceneFromValue } from "@/lib/personBack";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");
const SLUGS = listBookSlugs().filter((s) => (getRawBookIndex(s)?.cast.length ?? 0) > 0);

describe("finding 19 part 1: person page Back follows where the reader came from", () => {
  const luke = { slug: "luke", name: "Luke" };

  it("falls back to the book's People section when the origin is missing or unknown", () => {
    for (const from of [undefined, "", "nonsense", "scene:", "scene:no-such-scene", "scene:../x", ["", "x"]]) {
      const back = personBackTarget(from as string | string[] | undefined, luke);
      expect(back).toEqual({ href: peopleBackHref("luke"), label: "People in Luke", origin: "people" });
    }
    expect(personBackTarget("people", { slug: "genesis", name: "Genesis" }).href).toBe(peopleBackHref("genesis"));
  });

  it("goes back to My Album, Home and the Timeline", () => {
    expect(personBackTarget("album", luke)).toEqual({ href: "/collection", label: "My Album", origin: "album" });
    expect(personBackTarget("home", luke)).toEqual({ href: "/", label: "Home", origin: "home" });
    expect(personBackTarget("timeline", luke)).toEqual({ href: "/timeline", label: "Timeline", origin: "timeline" });
    expect(personBackTarget(["album"], luke).origin).toBe("album");
  });

  it("goes back to the scene the reader came from, named by its title", () => {
    const scene = getRawBookIndex("genesis")!.scenes.find((s) => s.id === "garden-of-eden")!;
    expect(personBackTarget(sceneFromValue("garden-of-eden"), { slug: "genesis", name: "Genesis" })).toEqual({
      href: "/scene/garden-of-eden",
      label: scene.title,
      origin: "scene",
    });
  });

  it("builds profile links that carry the origin", () => {
    expect(personHrefFrom("genesis", "adam", "album")).toBe("/person/genesis/adam?from=album");
    expect(personHrefFrom("luke", "jesus", sceneFromValue("luke-nativity"))).toBe("/person/luke/jesus?from=scene%3Aluke-nativity");
  });

  it("the person page reads ?from= and uses the context-aware Back button", () => {
    const page = src("src/app/person/[slug]/[id]/page.tsx");
    expect(page).toContain("searchParams");
    expect(page).toContain("personBackTarget(from");
    expect(page).toContain("<BackButton href={back.href} label={back.label} />");
    expect(page).not.toContain("peopleBackHref(slug)");
  });
});

describe("finding 19 part 2: every person page shows its scene list", () => {
  it.each(SLUGS)("%s: every cast person has at least one scene on their profile", (slug) => {
    const book = getRawBookIndex(slug)!;
    const ids = new Set(book.scenes.map((s) => s.id));
    for (const person of book.cast.filter((p) => p.id !== "narrator")) {
      const profile = personProfile(slug, person.id)!;
      expect(profile.scenes.length, `${slug}/${person.id} has no scenes`).toBeGreaterThan(0);
      for (const s of profile.scenes) expect(ids.has(s.id)).toBe(true);
      expect(new Set(profile.scenes.map((s) => s.id)).size).toBe(profile.scenes.length);
    }
  });

  it("Luke Jesus lists his scenes, from the nativity to the ascension, including the burial", () => {
    const jesus = personProfile("luke", "jesus")!;
    const ids = jesus.scenes.map((s) => s.id);
    expect(ids.length).toBeGreaterThan(50);
    expect(ids).toContain("luke-nativity");
    expect(ids).toContain("luke-the-burial");
    expect(ids).toContain("luke-the-ascension");
    expect(ids).not.toContain("luke-theophilus");
    expect(ids).not.toContain("luke-the-empty-tomb");
  });

  it("Luke Mary is Jesus' mother, not Mary of Bethany; the LORD is the voice at the baptism and transfiguration", () => {
    expect(personProfile("luke", "mary")!.scenes.map((s) => s.id)).toEqual([
      "luke-annunciation",
      "luke-magnificat",
      "luke-nativity",
      "luke-simeon-and-anna",
      "luke-the-boy-jesus",
    ]);
    expect(personProfile("luke", "the_lord")!.scenes.map((s) => s.id)).toEqual(["luke-the-baptism", "luke-the-transfiguration"]);
    expect(personProfile("luke", "satan")!.scenes.map((s) => s.id)).toEqual(["luke-the-temptation"]);
  });

  it("Genesis Pharaoh (Abram in Egypt) lists Abram in Egypt, and Genesis Adam keeps his authored list", () => {
    expect(personProfile("genesis", "pharaoh")!.scenes.map((s) => s.id)).toEqual(["abram-in-egypt"]);
    const adam = getRawBookIndex("genesis")!.cast.find((p) => p.id === "adam")!;
    expect(personProfile("genesis", "adam")!.scenes.map((s) => s.id)).toEqual(adam.sceneIds);
  });

  it.each(SLUGS)("%s: people with an authored scene list keep it unchanged", (slug) => {
    const book = getRawBookIndex(slug)!;
    const ids = new Set(book.scenes.map((s) => s.id));
    for (const person of book.cast.filter((p) => p.id !== "narrator")) {
      const authored = person.sceneIds.filter((id) => ids.has(id));
      if (authored.length === 0) continue;
      expect(personProfile(slug, person.id)!.scenes.map((s) => s.id), `${slug}/${person.id}`).toEqual(authored);
    }
  });
});
