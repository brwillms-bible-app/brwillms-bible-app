import familyTree from "@/data/genesis-5-family-tree.json";
import shemTree from "@/data/genesis-11-family-tree.json";
import jacobsSonsTree from "@/data/genesis-35-family-tree.json";
import esauTree from "@/data/genesis-36-family-tree.json";
import nations from "@/data/genesis-10-nations.json";

/** Non-painted scene visuals: Genesis 5 is a family tree and Genesis 10 is a map. */
export type SceneVisual = "family-tree" | "nations-map";

export interface FamilyTreePerson {
  name: string;
  fatherAt: number;
  yearsAfter?: number;
  lifespan?: number;
  refs: string;
  child?: string;
  walkedWithGod?: boolean;
  note?: string;
}

export interface NationsPeople {
  name: string;
  refs: string;
  lng: number;
  lat: number;
  anchor?: "start" | "end" | "middle";
}

export interface NationsRegion {
  son: string;
  color: string;
  summary: string;
  refs: string;
  labelAt: [number, number];
  outline: [number, number][];
  peoples: NationsPeople[];
}

export const GENESIS_5_LINE = (familyTree as { line: FamilyTreePerson[] }).line;
export const NOAH_SONS = (familyTree as { sons: string[] }).sons;
export const SHEM_LINE = (shemTree as { line: FamilyTreePerson[] }).line;
export const TERAH_SONS = (shemTree as { sons: string[] }).sons;

export interface FamilyTreeGroup {
  mother: string;
  refs: string;
  children: string[];
  note?: string;
}

export interface GroupedFamilyTree {
  heading: string;
  intro: string;
  closing?: string;
  groups: FamilyTreeGroup[];
}

export const JACOB_SONS_TREE = jacobsSonsTree as GroupedFamilyTree;
export const ESAU_LINE_TREE = esauTree as GroupedFamilyTree;
export const GENESIS_10_REGIONS = (nations as unknown as { regions: NationsRegion[] }).regions;

/** Scene ids whose passage is only part of a chapter, because another scene covers the rest. */
export const PARTIAL_CHAPTER_SCENES: Record<string, string> = {
  // Genesis 9 is split: the covenant, then Noah's drunkenness.
  "rainbow-covenant": "Genesis 9:1-17",
  "noahs-drunkenness": "Genesis 9:18-29",
  // Genesis 11–25 splits (contiguous). Chapter 20 is now its own full-chapter scene.
  "tower-of-babel": "Genesis 11:1-9",
  "shem-line": "Genesis 11:10-26",
  "ur-to-haran": "Genesis 11:27-32",
  "abram-called": "Genesis 12:1-9",
  "abram-in-egypt": "Genesis 12:10-20",
  "a-new-name": "Genesis 17:1-14",
  "promise-of-isaac": "Genesis 17:15-27",
  "the-mob-at-lots-door": "Genesis 19:1-11",
  "lot-flees-sodom": "Genesis 19:12-29",
  "lot-in-the-cave": "Genesis 19:30-38",
  "rebekah-at-the-well": "Genesis 24:1-28",
  "rebekah-goes-to-isaac": "Genesis 24:29-67",
  "abrahams-rest": "Genesis 25:1-18",
  "two-brothers": "Genesis 25:19-34",
  // Genesis 26–36 splits. Chapter 34 is now its own full-chapter scene.
  "the-promise-renewed": "Genesis 26:1-5",
  "isaac-and-rebekah-at-gerar": "Genesis 26:6-11",
  "isaac-and-the-wells": "Genesis 26:12-35",
  "the-stolen-blessing": "Genesis 27:1-40",
  "jacob-flees": "Genesis 27:41-28:9",
  "the-dream-at-bethel": "Genesis 28:10-22",
  "rachel-at-the-well": "Genesis 29:1-20",
  "it-was-leah": "Genesis 29:21-30",
  "sons-in-paddan-aram": "Genesis 29:31-30:24",
  "jacobs-flocks": "Genesis 30:25-43",
  "jacob-leaves-laban": "Genesis 31:1-21",
  "covenant-at-mizpah": "Genesis 31:22-55",
  "rachel-and-benjamin": "Genesis 35:16-21",
  "reuben-and-bilhah": "Genesis 35:22",
  "return-to-bethel": "Genesis 35:1-15",
  "jacobs-twelve-sons": "Genesis 35:23-29",
};
