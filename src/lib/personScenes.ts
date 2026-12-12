/**
 * Scene lists for person profiles (UX audit finding 19, part 2, Dec 12, 2026).
 *
 * Most books list each person's scenes in the cast file (sceneIds). Luke's cast file left every
 * sceneIds empty ("Luke has no earnable scenes in this release"), and Luke's scene index has empty
 * castIds, so every Luke profile, including Jesus, showed no "Scenes with ..." list. Genesis Pharaoh
 * (Abram's visit to Egypt, Genesis 12:10-20) also had an empty sceneIds.
 *
 * When a person's sceneIds resolve to no scenes in the book, the list is filled from data we already
 * have: the scene index's castIds, and otherwise the scene teaching's "Who" names (our own words),
 * matched to the cast by name with a few explicit aliases. People whose sceneIds resolve keep their
 * authored list unchanged.
 */
import type { BookSceneEntry, CastPerson } from "@/lib/books";
import { sceneTeaching } from "@/lib/sceneTeaching";
import { isHiddenSceneId } from "@/lib/hiddenScenes";

/** Teaching "Who" names that stand for a cast person, beyond the person's own name and alsoCalled. */
const WHO_ALIASES: Record<string, Record<string, string[]>> = {
  luke: {
    satan: ["The devil"],
    john_baptist: ["John (unborn)"],
    the_disciples: [
      "The disciples",
      "The Twelve",
      "The twelve apostles",
      "The apostles",
      "The Eleven",
      "Peter",
      "Simon",
      "Simon Peter",
      "James",
    ],
  },
};

/**
 * Appearances the teaching's "Who" list doesn't name, checked against the scene synopses:
 *  - Jesus: born in luke-nativity; His body is buried in luke-the-burial. luke-mary-and-martha's "Mary"
 *    is Martha's sister, so Mary (Jesus' mother) is excluded there.
 *  - The LORD (shown as light, cloud or voice): the voice from heaven at the baptism and the transfiguration.
 *  - The narrator: the opening of the book, as in John, Exodus and Genesis.
 */
const EXTRA_SCENES: Record<string, Record<string, string[]>> = {
  luke: {
    jesus: ["luke-nativity", "luke-the-burial"],
    the_lord: ["luke-the-baptism", "luke-the-transfiguration"],
    narrator: ["luke-theophilus"],
  },
  genesis: {
    pharaoh: ["abram-in-egypt"],
  },
};

const EXCLUDED_SCENES: Record<string, Record<string, string[]>> = {
  luke: {
    mary: ["luke-mary-and-martha"],
  },
};

function norm(value: string): string {
  return value.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, " ").trim();
}

function whoNamesFor(slug: string, person: CastPerson): Set<string> {
  const names = [person.name, ...(person.alsoCalled ?? []), ...(WHO_ALIASES[slug]?.[person.id] ?? [])];
  return new Set(names.map(norm));
}

/**
 * Scene ids for a person whose own sceneIds give no scenes: scenes naming them in castIds, or in the
 * teaching "Who" list, plus the checked extras, minus the checked exclusions, in the book's scene order.
 */
export function derivedSceneIdsForPerson(slug: string, person: CastPerson, scenes: BookSceneEntry[]): string[] {
  const names = whoNamesFor(slug, person);
  const extra = new Set(EXTRA_SCENES[slug]?.[person.id] ?? []);
  const excluded = new Set(EXCLUDED_SCENES[slug]?.[person.id] ?? []);
  // "John" alone is ambiguous in Luke (the Baptist as a baby, the apostle); only count it for the Baptist
  // in the birth-of-John scene.
  return scenes
    .filter((scene) => {
      if (isHiddenSceneId(scene.id)) return false;
      if (excluded.has(scene.id)) return false;
      if (extra.has(scene.id)) return true;
      if (scene.castIds?.includes(person.id)) return true;
      const who = sceneTeaching(slug, scene.id)?.who ?? [];
      return who.some((name) => {
        const n = norm(name);
        if (slug === "luke" && n === "john") return person.id === "john_baptist" && scene.id === "luke-birth-of-john";
        return names.has(n);
      });
    })
    .map((scene) => scene.id);
}
