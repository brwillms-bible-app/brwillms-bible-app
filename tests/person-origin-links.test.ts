import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { allCollectionCards } from "@/lib/cards";
import { getRawBookIndex, listBookSlugs } from "@/lib/books";
import { sceneTeaching } from "@/lib/sceneTeaching";
import { albumProfileHref, personForCard, personForWhoName, sceneProfileHref } from "@/lib/personLinks";
import { personBackTarget } from "@/lib/personBack";
import { SceneRecap } from "@/components/scene/SceneTeaching";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("finding 19 follow-up: album character cards link to profiles with ?from=album", () => {
  it("maps character cards to their own book's person, including repeated card ids across books", () => {
    expect(albumProfileHref(allCollectionCards().find((c) => c.id === "char-adam")!)).toBe("/person/genesis/adam?from=album");
    expect(albumProfileHref(allCollectionCards().find((c) => c.id === "char-jesus-luke")!)).toBe("/person/luke/jesus?from=album");
    const moses = allCollectionCards().filter((c) => c.id === "char-moses");
    expect(moses.length).toBeGreaterThan(1);
    for (const card of moses) expect(personForCard(card)?.slug).toBe(card.bookId);
  });

  it("every character card either maps to a real profile or is a combined card with no single person", () => {
    const unmapped: string[] = [];
    for (const card of allCollectionCards()) {
      if (card.type !== "character") continue;
      const ref = personForCard(card);
      if (!ref) {
        unmapped.push(card.id);
        continue;
      }
      expect(getRawBookIndex(ref.slug)!.cast.some((p) => p.id === ref.personId), card.id).toBe(true);
    }
    expect(unmapped).toEqual(["char-martha-and-mary"]);
  });

  it("non-character cards get no profile link", () => {
    for (const card of allCollectionCards().filter((c) => c.type !== "character")) expect(albumProfileHref(card)).toBeUndefined();
  });

  it("the album card detail and portrait tiles add a View profile link without changing the card tap", () => {
    const client = src("src/components/collection/CollectionClient.tsx");
    expect(client).toContain('data-testid="card-detail-profile"');
    expect(client).toContain("albumProfileHref(selected)");
    const explore = src("src/components/collection/CollectionExplore.tsx");
    expect(explore).toContain("album-portrait-profile-");
    expect(src("src/components/collection/TradingCard.tsx")).not.toContain("personLinks");
  });

  it("Back from a profile opened from the album says My Album", () => {
    expect(personBackTarget("album", { slug: "genesis", name: "Genesis" })).toEqual({ href: "/collection", label: "My Album", origin: "album" });
  });
});

describe("finding 19 follow-up: scene Who chips link to profiles with ?from=scene:<id>", () => {
  it("builds scene profile links", () => {
    expect(sceneProfileHref("luke", "luke-nativity", "Jesus")).toBe("/person/luke/jesus?from=scene%3Aluke-nativity&panel=who");
    expect(sceneProfileHref("luke", "luke-the-temptation", "The devil")).toBe("/person/luke/satan?from=scene%3Aluke-the-temptation&panel=who");
    expect(sceneProfileHref("john", "come-and-see", "Simon Peter")).toBe("/person/john/peter?from=scene%3Acome-and-see&panel=who");
    expect(sceneProfileHref("ruth", "ruth-gleans", "Servant in charge of the reapers")).toBe("/person/ruth/servant?from=scene%3Aruth-gleans&panel=who");
  });

  it("does not link names that have no profile, or a different person with the same name", () => {
    expect(personForWhoName("luke", "luke-annunciation", "Gabriel")).toBeUndefined();
    expect(personForWhoName("luke", "luke-mary-and-martha", "Mary")).toBeUndefined();
    expect(personForWhoName("luke", "luke-the-great-catch", "John")).toBeUndefined();
    expect(personForWhoName("luke", "luke-birth-of-john", "John")?.personId).toBe("john_baptist");
    expect(personForWhoName("luke", "luke-johns-question", "John's disciples")).toBeUndefined();
  });

  it("renders a View profile link beside the Who chip, and the chip still opens its card", () => {
    const teaching = sceneTeaching("luke", "luke-nativity")!;
    const html = renderToStaticMarkup(createElement(SceneRecap, { teaching, bookSlug: "luke", sceneId: "luke-nativity" }));
    expect(html).toContain('data-testid="recap-who-Jesus"');
    expect(html).toContain('href="/person/luke/jesus?from=scene%3Aluke-nativity&amp;panel=who"');
    expect(html).toContain('data-testid="recap-who-profile-Mary"');
    expect(html).not.toContain('data-testid="recap-who-profile-Joseph"');
  });

  it("every mapped Who name points at a person in that book", () => {
    for (const slug of listBookSlugs()) {
      for (const scene of getRawBookIndex(slug)!.scenes) {
        for (const name of sceneTeaching(slug, scene.id)?.who ?? []) {
          const ref = personForWhoName(slug, scene.id, name);
          if (ref) expect(getRawBookIndex(slug)!.cast.some((p) => p.id === ref.personId)).toBe(true);
        }
      }
    }
  });
});

describe("finding 19 follow-up: profile links are 44px tap targets", () => {
  it("the link style sets a 44px minimum height", () => {
    const css = src("src/app/person-links.css");
    expect(css).toMatch(/\.person-profile-link \{[^}]*min-height: 44px/);
  });
});
