import { OT_ENABLED_SLUGS } from "@/lib/otMetaRegistry";
import exodusScripts from "@/data/narration-scripts/exodus.json";
import leviticusScripts from "@/data/narration-scripts/leviticus.json";
import numbersScripts from "@/data/narration-scripts/numbers.json";
import deuteronomyScripts from "@/data/narration-scripts/deuteronomy.json";
import joshuaScripts from "@/data/narration-scripts/joshua.json";
import judgesScripts from "@/data/narration-scripts/judges.json";
import ruthScripts from "@/data/narration-scripts/ruth.json";
import samuel1Scripts from "@/data/narration-scripts/1-samuel.json";
import samuel2Scripts from "@/data/narration-scripts/2-samuel.json";
import kings1Scripts from "@/data/narration-scripts/1-kings.json";
import actsScripts from "@/data/narration-scripts/acts.json";

import matthewScripts from "@/data/narration-scripts/matthew.json";

export interface OtScriptsEntry {
  slug: string;
  scripts: unknown;
}

const ALL: OtScriptsEntry[] = [
  { slug: "exodus", scripts: exodusScripts },
  { slug: "leviticus", scripts: leviticusScripts },
  { slug: "numbers", scripts: numbersScripts },
  { slug: "deuteronomy", scripts: deuteronomyScripts },
  { slug: "joshua", scripts: joshuaScripts },
  { slug: "judges", scripts: judgesScripts },
  { slug: "ruth", scripts: ruthScripts },
  { slug: "1-samuel", scripts: samuel1Scripts },
  { slug: "2-samuel", scripts: samuel2Scripts },
  { slug: "1-kings", scripts: kings1Scripts },
  { slug: "matthew", scripts: matthewScripts },
];

export const OT_SCRIPTS_REGISTRY: OtScriptsEntry[] = ALL.filter((b) => OT_ENABLED_SLUGS.has(b.slug));
export const OT_SCRIPTS_REGISTRY_ALL: OtScriptsEntry[] = ALL;
