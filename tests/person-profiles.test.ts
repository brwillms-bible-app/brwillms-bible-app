import { isGodOrLordPerson } from "@/lib/divinePeople";
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { getRawBookIndex, listBookSlugs } from "@/lib/books";
import { OT_REGISTRY } from "@/lib/otRegistry";
import { visibleCardsForBook } from "@/lib/cards";
import { versesForPassageLabel } from "@/lib/scripture/bsbGenesis";
import { LandingChecklist } from "@/components/book/landing/LandingChecklist";
import { LandingOtherCards, LandingPeopleList } from "@/components/book/landing/LandingPeople";
import {
  albumCardHref,
  monogram,
  otherCardsForBook,
  peopleBackHref,
  personProfile,
  personRowsForBook,
  profileHref,
} from "@/lib/personProfile";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

/** Every book with a cast: the template promise holds for all of them, not only Ruth. */
const SLUGS = ["genesis", "john", "luke", ...OT_REGISTRY.map((b) => b.slug)].filter((s) => (getRawBookIndex(s)?.cast.length ?? 0) > 0);

describe("people profiles: every book's cast follows the pattern", () => {
  it("covers every book that has a cast", () => {
    expect(SLUGS.length).toBeGreaterThanOrEqual(8);
    expect(SLUGS).toContain("ruth");
    expect(SLUGS).toContain("genesis");
  });

  it.each(SLUGS)("%s: every person has a profile with a name, bio, a portrait or monogram, and scene links", (slug) => {
    const book = getRawBookIndex(slug)!;
    for (const person of book.cast.filter((p) => p.id !== "narrator")) {
      const profile = personProfile(slug, person.id);
      expect(profile, `${slug}/${person.id}`).toBeDefined();
      expect(profile!.person.name.length).toBeGreaterThan(0);
      expect(profile!.hasBio, `${slug}/${person.id} needs a role`).toBe(true);
      expect(profile!.bio.length).toBeLessThanOrEqual(3);
      // Never a silhouette: either a real portrait or an initial.
      expect(Boolean(profile!.portrait) || profile!.initial.length === 1, `${slug}/${person.id}`).toBe(true);
      for (const s of profile!.scenes) expect(book.scenes.some((x) => x.id === s.id)).toBe(true);
    }
  });

  it.each(SLUGS)("%s: ids are unique so every person has exactly one profile URL", (slug) => {
    const ids = getRawBookIndex(slug)!.cast.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(SLUGS)("%s: key verses are real references and BSB text is the unaltered bundled text", (slug) => {
    for (const person of getRawBookIndex(slug)!.cast.filter((p) => p.id !== "narrator")) {
      const kv = personProfile(slug, person.id)!.keyVerse;
      if (!kv?.verses) continue;
      const official = versesForPassageLabel(kv.ref)!;
      expect(kv.verses).toEqual(official);
      expect(kv.verses.length).toBeLessThanOrEqual(3);
    }
  });

  it.each(SLUGS)("%s: a person's card shows once, in their row, and Other cards holds only non-people", (slug) => {
    const rows = personRowsForBook(slug);
    const rowCardIds = rows.map((r) => r.card?.id).filter(Boolean) as string[];
    expect(new Set(rowCardIds).size).toBe(rowCardIds.length);
    const others = otherCardsForBook(slug, rows);
    for (const card of others) expect(rowCardIds).not.toContain(card.id);
    // Visible cards of this book are either in a person row or in Other cards; nothing is listed twice.
    const visible = visibleCardsForBook(slug).filter((c) => !isGodOrLordPerson(c.characterId ?? c.id, c.title)).map((c) => c.id);
    expect(others.map((c) => c.id).sort()).toEqual(visible.filter((id) => !rowCardIds.includes(id)).sort());
  });
});

describe("Ruth profiles", () => {
  it("Naomi: portrait, bio from the cast file and card back, key verse in BSB, scene links", () => {
    const p = personProfile("ruth", "naomi")!;
    expect(p.portrait?.src).toBe("/art/vignettes/char-naomi.webp");
    expect(p.bio[0]).toBe(getRawBookIndex("ruth")!.cast.find((x) => x.id === "naomi")!.role);
    expect(p.person.alsoCalled).toEqual(["Mara"]);
    expect(p.keyVerse?.ref).toBe("Ruth 1:5");
    expect(p.keyVerse?.verses?.map((v) => v.text).join(" ")).toContain("Naomi was left without her two sons and without her husband");
    expect(p.scenes.map((s) => s.id)).toContain("ruth-gleans");
    expect(p.cardScene?.id).toBe("to-moab");
  });

  it("Boaz: card is earned by reading Ruth Gleans, which the profile links", () => {
    const p = personProfile("ruth", "boaz")!;
    expect(p.card?.id).toBe("char-boaz");
    expect(p.cardScene).toEqual({ id: "ruth-gleans", title: "Ruth Gleans", built: true });
    expect(p.keyVerse?.ref).toBe("Ruth 2:12");
  });

  it("people without a card (the servant, the nearer kinsman, the elders) still get a profile and a monogram", () => {
    for (const id of ["servant", "kinsman", "elders"]) {
      const p = personProfile("ruth", id)!;
      expect(p.card).toBeUndefined();
      expect(p.portrait).toBeUndefined();
      expect(p.hasBio).toBe(true);
      expect(p.initial).toMatch(/^[A-Z]$/);
    }
    expect(monogram("The nearer kinsman")).toBe("N");
    expect(monogram("The LORD")).toBe("L");
    expect(monogram("Servant in charge of the reapers")).toBe("S");
  });

  it("the shared LORD card never borrows another book's card text", () => {
    const p = personProfile("ruth", "the_lord")!;
    expect(p.sharedCard).toBe(true);
    expect(p.bio).toEqual([getRawBookIndex("ruth")!.cast.find((x) => x.id === "the_lord")!.role]);
  });

  it("never gives the Narrator a person page or a People row (Barry, Dec 20 2026)", () => {
    for (const slug of SLUGS) {
      expect(personProfile(slug, "narrator"), slug).toBeUndefined();
      expect(personRowsForBook(slug).some((r) => r.person.id === "narrator"), slug).toBe(false);
    }
  });

  it("unknown people and books are not found", () => {
    expect(personProfile("ruth", "nobody")).toBeUndefined();
    expect(personProfile("nowhere", "naomi")).toBeUndefined();
  });

  it("links: profile route, album card, and back to the People group", () => {
    expect(profileHref("ruth", "naomi")).toBe("/person/ruth/naomi");
    expect(albumCardHref("char-naomi")).toBe("/collection?tab=cards&card=char-naomi");
    expect(peopleBackHref("ruth")).toBe("/book/ruth#people");
    // Every live book now has the dashboard, so its People group is #people.
    expect(peopleBackHref("genesis")).toBe("/book/genesis#people");
  });
});

describe("People group markup", () => {
  const rows = personRowsForBook("ruth");

  it("every person row is a link to their profile with a portrait or monogram and no silhouette", () => {
    const html = renderToStaticMarkup(createElement(LandingPeopleList, { slug: "ruth", rows, completed: [], ready: true }));
    for (const row of rows) {
      expect(html).toContain(`href="/person/ruth/${row.person.id}"`);
      expect(html).toContain(`data-testid="landing-person-${row.person.id}"`);
    }
    expect(html).not.toContain("card-silhouette");
    // Minor unnamed/group roles (servant, nearer kinsman, town elders) are excluded from Ruth's People grid,
    // so every Ruth row shows a real painted portrait with zero bare monograms.
    expect(html).not.toContain('data-testid="person-monogram"');
    expect(html).toContain("/art/vignettes/char-naomi.webp");
  });

  it("an unread person's portrait is still shown, with a 'Card to earn' badge; an earned one says In album", () => {
    const fresh = renderToStaticMarkup(createElement(LandingPeopleList, { slug: "ruth", rows, completed: [], ready: true }));
    expect(fresh).toContain("/art/vignettes/char-boaz.webp");
    expect(fresh).toContain("Card to earn");
    expect(fresh).not.toContain("In album");
    const read = renderToStaticMarkup(createElement(LandingPeopleList, { slug: "ruth", rows, completed: ["ruth-gleans"], ready: true }));
    expect(read).toContain("In album");
  });

  it("before progress loads, no badge claims anything", () => {
    const html = renderToStaticMarkup(createElement(LandingPeopleList, { slug: "ruth", rows, completed: [], ready: false }));
    expect(html).not.toContain("Card to earn");
    expect(html).not.toContain("In album");
  });

  it("Other cards in Ruth lists only places, moments, promises and journeys, never a person twice", () => {
    const html = renderToStaticMarkup(createElement(LandingOtherCards, { slug: "ruth", bookName: "Ruth", rows, completed: [], ready: true }));
    expect(html).toContain("Other cards in Ruth");
    expect(html).toContain("Bethlehem");
    expect(html).toContain("A Redeemer");
    for (const row of rows) if (row.card) expect(html).not.toContain(`landing-card-${row.card.id}"`);
    const peopleHtml = renderToStaticMarkup(createElement(LandingPeopleList, { slug: "ruth", rows, completed: [], ready: true }));
    expect(peopleHtml).not.toContain("Trading cards");
  });

  it("the checklist no longer renders a separate Trading cards list", () => {
    const checklist = src("src/components/book/landing/LandingChecklist.tsx");
    expect(checklist).not.toContain("CardTile");
    expect(checklist).not.toContain("CardSilhouette");
    expect(checklist).toContain("<LandingPeopleList");
    expect(checklist).toContain("<LandingOtherCards");
    const html = renderToStaticMarkup(
      createElement(LandingChecklist, {
        slug: "ruth",
        bookName: "Ruth",
        chapters: [{ n: 1, verses: 22 }],
        sections: { scenes: true, people: true, maps: true, timeline: true, quiz: true },
        scenes: [],
        people: getRawBookIndex("ruth")!.cast.map((p) => ({ id: p.id, name: p.name, role: p.role, cardId: p.cardId })),
        personRows: personRowsForBook("ruth"),
        mapIds: [],
        mapsMeta: "",
        mapsContent: null,
        timelineMeta: "",
        timelineContent: null,
        quiz: null,
      }),
    );
    expect(html).not.toContain("Trading cards</h3>");
  });
});

describe("profile page and styles", () => {
  it("the route and status component exist and use the shared pieces", () => {
    const page = src("src/app/person/[slug]/[id]/page.tsx");
    expect(page).toContain("personProfile(");
    expect(page).toContain("BackButton");
    expect(page).toContain("PersonCardStatus");
    expect(page).toContain("notFound()");
    const status = src("src/components/person/PersonCardStatus.tsx");
    expect(status).toContain("In your album");
    expect(status).toContain("to add {name} to your album");
  });

  it("styles use palette variables only and keep 44px+ tap targets", () => {
    for (const file of ["src/app/person-profile.css", "src/app/book-landing.css"]) {
      const css = src(file);
      expect(css, file).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      expect(css, file).not.toMatch(/rgba?\(/);
    }
    expect(src("src/app/book-landing.css")).toMatch(/\.landing-person-link \{[^}]*min-height: 64px/);
    expect(src("src/app/person-profile.css")).toMatch(/\.person-scene-link \{[^}]*min-height: 48px/);
  });

  it("every listed book still resolves", () => {
    expect(listBookSlugs().length).toBeGreaterThan(0);
  });
});
