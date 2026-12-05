/**
 * Registry of the Old Testament books built after Genesis (Exodus through 1 Kings).
 * Every book keeps its data in its own files so book branches never collide:
 *   src/data/books/<slug>.json            book index (+ glance, media, enabled)
 *   src/data/cast/<slug>.json             roster
 *   src/data/cards/<slug>.json            collectible cards
 *   src/data/bsb-<slug>.json              verbatim BSB text pack
 *   src/data/ot-scenes/<slug>.json        playable scene rows (scenes.json shape)
 *   src/data/maps/<slug>.json             map panels + routes (maps.json shape)
 *   src/data/narration-scripts/<slug>.json speaker-marked lines (styling only)
 * A book stays hidden everywhere until its index sets "enabled": true.
 * This module imports only JSON so any lib can use it without import cycles.
 */
import exodusIndex from "@/data/books/exodus.json";
import exodusCast from "@/data/cast/exodus.json";
import exodusCards from "@/data/cards/exodus.json";
import exodusBsb from "@/data/bsb-exodus.json";
import exodusScenes from "@/data/ot-scenes/exodus.json";
import exodusMaps from "@/data/maps/exodus.json";
import exodusScripts from "@/data/narration-scripts/exodus.json";
import leviticusIndex from "@/data/books/leviticus.json";
import leviticusCast from "@/data/cast/leviticus.json";
import leviticusCards from "@/data/cards/leviticus.json";
import leviticusBsb from "@/data/bsb-leviticus.json";
import leviticusScenes from "@/data/ot-scenes/leviticus.json";
import leviticusMaps from "@/data/maps/leviticus.json";
import leviticusScripts from "@/data/narration-scripts/leviticus.json";
import numbersIndex from "@/data/books/numbers.json";
import numbersCast from "@/data/cast/numbers.json";
import numbersCards from "@/data/cards/numbers.json";
import numbersBsb from "@/data/bsb-numbers.json";
import numbersScenes from "@/data/ot-scenes/numbers.json";
import numbersMaps from "@/data/maps/numbers.json";
import numbersScripts from "@/data/narration-scripts/numbers.json";
import deuteronomyIndex from "@/data/books/deuteronomy.json";
import deuteronomyCast from "@/data/cast/deuteronomy.json";
import deuteronomyCards from "@/data/cards/deuteronomy.json";
import deuteronomyBsb from "@/data/bsb-deuteronomy.json";
import deuteronomyScenes from "@/data/ot-scenes/deuteronomy.json";
import deuteronomyMaps from "@/data/maps/deuteronomy.json";
import deuteronomyScripts from "@/data/narration-scripts/deuteronomy.json";
import joshuaIndex from "@/data/books/joshua.json";
import joshuaCast from "@/data/cast/joshua.json";
import joshuaCards from "@/data/cards/joshua.json";
import joshuaBsb from "@/data/bsb-joshua.json";
import joshuaScenes from "@/data/ot-scenes/joshua.json";
import joshuaMaps from "@/data/maps/joshua.json";
import joshuaScripts from "@/data/narration-scripts/joshua.json";
import judgesIndex from "@/data/books/judges.json";
import judgesCast from "@/data/cast/judges.json";
import judgesCards from "@/data/cards/judges.json";
import judgesBsb from "@/data/bsb-judges.json";
import judgesScenes from "@/data/ot-scenes/judges.json";
import judgesMaps from "@/data/maps/judges.json";
import judgesScripts from "@/data/narration-scripts/judges.json";
import ruthIndex from "@/data/books/ruth.json";
import ruthCast from "@/data/cast/ruth.json";
import ruthCards from "@/data/cards/ruth.json";
import ruthBsb from "@/data/bsb-ruth.json";
import ruthScenes from "@/data/ot-scenes/ruth.json";
import ruthMaps from "@/data/maps/ruth.json";
import ruthScripts from "@/data/narration-scripts/ruth.json";
import samuel1Index from "@/data/books/1-samuel.json";
import samuel1Cast from "@/data/cast/1-samuel.json";
import samuel1Cards from "@/data/cards/1-samuel.json";
import samuel1Bsb from "@/data/bsb-1-samuel.json";
import samuel1Scenes from "@/data/ot-scenes/1-samuel.json";
import samuel1Maps from "@/data/maps/1-samuel.json";
import samuel1Scripts from "@/data/narration-scripts/1-samuel.json";
import samuel2Index from "@/data/books/2-samuel.json";
import samuel2Cast from "@/data/cast/2-samuel.json";
import samuel2Cards from "@/data/cards/2-samuel.json";
import samuel2Bsb from "@/data/bsb-2-samuel.json";
import samuel2Scenes from "@/data/ot-scenes/2-samuel.json";
import samuel2Maps from "@/data/maps/2-samuel.json";
import samuel2Scripts from "@/data/narration-scripts/2-samuel.json";
import kings1Index from "@/data/books/1-kings.json";
import kings1Cast from "@/data/cast/1-kings.json";
import kings1Cards from "@/data/cards/1-kings.json";
import kings1Bsb from "@/data/bsb-1-kings.json";
import kings1Scenes from "@/data/ot-scenes/1-kings.json";
import kings1Maps from "@/data/maps/1-kings.json";
import kings1Scripts from "@/data/narration-scripts/1-kings.json";

export interface OtRegistryEntry {
  slug: string;
  index: unknown;
  cast: unknown;
  cards: unknown;
  bsb: unknown;
  scenes: unknown;
  maps: unknown;
  scripts: unknown;
}

const ALL: OtRegistryEntry[] = [
  { slug: "exodus", index: exodusIndex, cast: exodusCast, cards: exodusCards, bsb: exodusBsb, scenes: exodusScenes, maps: exodusMaps, scripts: exodusScripts },
  { slug: "leviticus", index: leviticusIndex, cast: leviticusCast, cards: leviticusCards, bsb: leviticusBsb, scenes: leviticusScenes, maps: leviticusMaps, scripts: leviticusScripts },
  { slug: "numbers", index: numbersIndex, cast: numbersCast, cards: numbersCards, bsb: numbersBsb, scenes: numbersScenes, maps: numbersMaps, scripts: numbersScripts },
  { slug: "deuteronomy", index: deuteronomyIndex, cast: deuteronomyCast, cards: deuteronomyCards, bsb: deuteronomyBsb, scenes: deuteronomyScenes, maps: deuteronomyMaps, scripts: deuteronomyScripts },
  { slug: "joshua", index: joshuaIndex, cast: joshuaCast, cards: joshuaCards, bsb: joshuaBsb, scenes: joshuaScenes, maps: joshuaMaps, scripts: joshuaScripts },
  { slug: "judges", index: judgesIndex, cast: judgesCast, cards: judgesCards, bsb: judgesBsb, scenes: judgesScenes, maps: judgesMaps, scripts: judgesScripts },
  { slug: "ruth", index: ruthIndex, cast: ruthCast, cards: ruthCards, bsb: ruthBsb, scenes: ruthScenes, maps: ruthMaps, scripts: ruthScripts },
  { slug: "1-samuel", index: samuel1Index, cast: samuel1Cast, cards: samuel1Cards, bsb: samuel1Bsb, scenes: samuel1Scenes, maps: samuel1Maps, scripts: samuel1Scripts },
  { slug: "2-samuel", index: samuel2Index, cast: samuel2Cast, cards: samuel2Cards, bsb: samuel2Bsb, scenes: samuel2Scenes, maps: samuel2Maps, scripts: samuel2Scripts },
  { slug: "1-kings", index: kings1Index, cast: kings1Cast, cards: kings1Cards, bsb: kings1Bsb, scenes: kings1Scenes, maps: kings1Maps, scripts: kings1Scripts },
];

/** Registered OT books whose index sets "enabled": true. */
export const OT_REGISTRY: OtRegistryEntry[] = ALL.filter((b) => (b.index as { enabled?: boolean }).enabled === true);

/** Every registered slug, enabled or not (for tests). */
export const OT_REGISTRY_ALL: OtRegistryEntry[] = ALL;
