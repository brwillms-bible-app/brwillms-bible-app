import { OT_ENABLED_SLUGS } from "@/lib/otMetaRegistry";
import exodusScenes from "@/data/ot-scenes/exodus.json";
import exodusMaps from "@/data/maps/exodus.json";
import leviticusScenes from "@/data/ot-scenes/leviticus.json";
import leviticusMaps from "@/data/maps/leviticus.json";
import numbersScenes from "@/data/ot-scenes/numbers.json";
import numbersMaps from "@/data/maps/numbers.json";
import deuteronomyScenes from "@/data/ot-scenes/deuteronomy.json";
import deuteronomyMaps from "@/data/maps/deuteronomy.json";
import joshuaScenes from "@/data/ot-scenes/joshua.json";
import joshuaMaps from "@/data/maps/joshua.json";
import judgesScenes from "@/data/ot-scenes/judges.json";
import judgesMaps from "@/data/maps/judges.json";
import ruthScenes from "@/data/ot-scenes/ruth.json";
import ruthMaps from "@/data/maps/ruth.json";
import samuel1Scenes from "@/data/ot-scenes/1-samuel.json";
import samuel1Maps from "@/data/maps/1-samuel.json";
import samuel2Scenes from "@/data/ot-scenes/2-samuel.json";
import samuel2Maps from "@/data/maps/2-samuel.json";
import kings1Scenes from "@/data/ot-scenes/1-kings.json";
import kings1Maps from "@/data/maps/1-kings.json";
import thessalonians1Scenes from "@/data/ot-scenes/1-thessalonians.json";
import thessalonians1Maps from "@/data/maps/1-thessalonians.json";

export interface OtContentEntry {
  slug: string;
  scenes: unknown;
  maps: unknown;
}

const ALL: OtContentEntry[] = [
  { slug: "exodus", scenes: exodusScenes, maps: exodusMaps },
  { slug: "leviticus", scenes: leviticusScenes, maps: leviticusMaps },
  { slug: "numbers", scenes: numbersScenes, maps: numbersMaps },
  { slug: "deuteronomy", scenes: deuteronomyScenes, maps: deuteronomyMaps },
  { slug: "joshua", scenes: joshuaScenes, maps: joshuaMaps },
  { slug: "judges", scenes: judgesScenes, maps: judgesMaps },
  { slug: "ruth", scenes: ruthScenes, maps: ruthMaps },
  { slug: "1-samuel", scenes: samuel1Scenes, maps: samuel1Maps },
  { slug: "2-samuel", scenes: samuel2Scenes, maps: samuel2Maps },
  { slug: "1-kings", scenes: kings1Scenes, maps: kings1Maps },
  { slug: "1-thessalonians", scenes: thessalonians1Scenes, maps: thessalonians1Maps },
];

export const OT_CONTENT_REGISTRY: OtContentEntry[] = ALL.filter((b) => OT_ENABLED_SLUGS.has(b.slug));
export const OT_CONTENT_REGISTRY_ALL: OtContentEntry[] = ALL;
