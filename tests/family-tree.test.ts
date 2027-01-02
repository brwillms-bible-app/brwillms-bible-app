import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  FAMILY_PEOPLE,
  JACOB_CHILDREN_BIRTH_ORDER,
  JACOB_SONS,
  MAIN_TRUNK_IDS,
  NOAH_SONS,
  SHEM_TO_TERAH_IDS,
  familyChildren,
  familyPersonById,
  isFamilyPersonMet,
} from "@/lib/familyTree";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("Genesis family tree lineage", () => {
  it("keeps a unique, scripturally ordered main trunk from Adam to Joseph", () => {
    const ids = FAMILY_PEOPLE.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(MAIN_TRUNK_IDS.map((id) => familyPersonById(id)?.name)).toEqual([
      "Adam",
      "Seth",
      "Enosh",
      "Kenan",
      "Mahalalel",
      "Jared",
      "Enoch",
      "Methuselah",
      "Lamech",
      "Noah",
      "Shem",
      "Arphaxad",
      "Shelah",
      "Eber",
      "Peleg",
      "Reu",
      "Serug",
      "Nahor",
      "Terah",
      "Abraham",
      "Isaac",
      "Jacob",
      "Joseph",
    ]);
    expect(familyPersonById("seth")?.parentId).toBe("adam");
    expect(familyPersonById("seth")?.branch).toBe("main");
    expect(familyPersonById("cain")?.branch).toBe("side");
    expect(familyPersonById("cain")?.cardId).toBe("char-cain");
    expect(familyPersonById("abel")?.cardId).toBe("char-abel");
    expect(familyPersonById("abel")?.branch).toBe("side");
    expect(familyChildren("adam").map((p) => p.id)).toEqual(["cain", "abel", "seth"]);
  });

  it("records Noah's sons and continues the main line through Shem to Terah", () => {
    expect([...NOAH_SONS]).toEqual(["shem", "ham", "japheth"]);
    expect(familyPersonById("shem")?.branch).toBe("main");
    expect(familyPersonById("ham")?.branch).toBe("side");
    expect(familyPersonById("japheth")?.branch).toBe("side");
    const generations = SHEM_TO_TERAH_IDS.map((id) => familyPersonById(id));
    expect(generations.every((p) => p && p.group === "shem-to-terah")).toBe(true);
    expect(generations.map((p) => p!.parentId)).toEqual([
      "shem",
      "arphaxad",
      "shelah",
      "eber",
      "peleg",
      "reu",
      "serug",
    ]);
    expect(familyPersonById("terah")?.parentId).toBe("nahor-father");
    expect(familyPersonById("abraham")?.parentId).toBe("terah");
    expect(familyPersonById("lot")?.parentId).toBe("haran");
    expect(familyPersonById("lot")?.branch).toBe("side");
  });

  it("lists Isaac, Jacob's twelve sons plus Dinah, and Joseph's sons in birth order", () => {
    expect(familyPersonById("ishmael")?.branch).toBe("side");
    expect(familyPersonById("isaac")?.branch).toBe("main");
    expect(familyPersonById("isaac")?.motherId).toBe("sarah");
    expect(familyPersonById("esau")?.branch).toBe("side");
    expect(familyPersonById("jacob")?.branch).toBe("main");
    expect([...JACOB_CHILDREN_BIRTH_ORDER]).toEqual([
      "reuben",
      "simeon",
      "levi",
      "judah",
      "dan",
      "naphtali",
      "gad",
      "asher",
      "issachar",
      "zebulun",
      "dinah",
      "joseph",
      "benjamin",
    ]);
    expect(JACOB_SONS).toHaveLength(12);
    expect(JACOB_SONS).not.toContain("dinah");
    expect(familyChildren("joseph").map((p) => p.id)).toEqual(["manasseh", "ephraim"]);
    expect(familyPersonById("joseph")?.motherId).toBe("rachel");
    expect(familyPersonById("dinah")?.motherId).toBe("leah");
  });

  it("gives every person a Genesis reference, a who-note, and a valid parent when one is named", () => {
    const ids = new Set(FAMILY_PEOPLE.map((p) => p.id));
    for (const person of FAMILY_PEOPLE) {
      expect(person.who.length, person.id).toBeGreaterThan(8);
      expect(person.note.length, person.id).toBeGreaterThan(20);
      expect(person.refs, person.id).toMatch(/Genesis /);
      if (person.parentId) expect(ids.has(person.parentId), `${person.id} parent`).toBe(true);
      if (person.motherId) expect(ids.has(person.motherId), `${person.id} mother`).toBe(true);
      for (const spouseId of person.spouseIds ?? []) {
        expect(ids.has(spouseId), `${person.id} spouse ${spouseId}`).toBe(true);
      }
    }
    expect(FAMILY_PEOPLE.filter((p) => p.walkedWithGod).map((p) => p.id)).toEqual(["enoch"]);
    expect(isFamilyPersonMet(familyPersonById("abel")!, ["cain-and-abel"])).toBe(true);
    expect(isFamilyPersonMet(familyPersonById("abel")!, [])).toBe(false);
  });

  it("is wired as a Collection section with a tree role and keyboard support", () => {
    const client = src("src/components/collection/CollectionClient.tsx");
    const component = src("src/components/collection/CollectionFamilyTree.tsx");
    expect(client).toContain("CollectionFamilyTree");
        // Family Tree tab removed (Jan 2, 2027): the tree lives on family members' character cards and in Explore > Genealogy.
    expect(client).not.toContain('id: "family-tree"');
    expect(client).toContain('data-testid="card-detail-family"');
    expect(src("src/components/collection/CollectionExplore.tsx")).toContain("<CollectionFamilyTree");
    expect(client).toContain("CollectionFamilyTree");
    expect(component).toContain('role="tree"');
    expect(component).toContain('role="treeitem"');
    expect(component).toContain("ArrowDown");
    expect(component).toContain("ArrowUp");
    expect(component).toContain("data-testid=\"lineage-generations\"");
  });
});
