import { describe, expect, it } from "vitest";
import { isGodOrLordPerson } from "@/lib/divinePeople";
import { personRowsForBook } from "@/lib/personProfile";
import { albumPortraitCards } from "@/lib/albumMedia";
import { chapterReaderDashData } from "@/lib/chapterReaderDash";
import { sceneTeaching } from "@/lib/sceneTeaching";
import { getCollectionCard } from "@/lib/cards";
import fs from "node:fs";
import path from "node:path";

const BOOKS = fs.readdirSync(path.resolve(__dirname, "../src/data/books")).filter((f) => f.endsWith(".json")).map((f) => f.replace(/\.json$/, ""));

describe("The LORD and God are not listed among people (D21)", () => {
  it("recognizes God and the LORD without treating related people as God", () => {
    expect(isGodOrLordPerson("the_lord", "The LORD")).toBe(true);
    expect(isGodOrLordPerson("the_lord", "God the Father")).toBe(true);
    expect(isGodOrLordPerson(undefined, "God")).toBe(true);
    expect(isGodOrLordPerson(undefined, "The LORD God")).toBe(true);
    expect(isGodOrLordPerson("james-brother-of-the-lord", "James, Brother of the Lord")).toBe(false);
    expect(isGodOrLordPerson("abraham-friend-of-god", "Abraham")).toBe(false);
    expect(isGodOrLordPerson("the-angel-of-the-lord", "The angel of the LORD")).toBe(false);
    expect(isGodOrLordPerson("the-commander-of-the-lords-army", "The commander of the LORD's army")).toBe(false);
    expect(isGodOrLordPerson("those-who-feared-the-lord", "Those Who Feared the LORD")).toBe(false);
  });

  it("keeps the shared LORD card record so registry ids and unlocks stay intact", () => {
    expect(getCollectionCard("char-the_lord")?.id).toBe("char-the_lord");
  });

  it("removes God and the LORD from every book's People rows and from album portraits", () => {
    expect(BOOKS.length).toBe(66);
    for (const slug of BOOKS) {
      const rows = personRowsForBook(slug);
      expect(rows.some((row) => isGodOrLordPerson(row.person.id, row.person.name)), slug).toBe(false);
    }
    expect(albumPortraitCards().some((card) => isGodOrLordPerson(card.characterId ?? card.id, card.title))).toBe(false);
    expect(personRowsForBook("james").some((row) => row.person.id === "james-brother-of-the-lord")).toBe(true);
  });

  it("removes the LORD from chapter people and scene Who chips", () => {
    const dash = chapterReaderDashData("genesis", 1);
    expect(dash?.people.some((person) => isGodOrLordPerson(person.id, person.name))).toBe(false);
    const teaching = sceneTeaching("genesis", "creation-light");
    expect(teaching?.who?.some((name) => isGodOrLordPerson(undefined, name)) ?? false).toBe(false);
  });
});
