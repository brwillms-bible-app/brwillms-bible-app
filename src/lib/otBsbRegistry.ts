import { OT_ENABLED_SLUGS } from "@/lib/otMetaRegistry";
import exodusBsb from "@/data/bsb-exodus.json";
import leviticusBsb from "@/data/bsb-leviticus.json";
import numbersBsb from "@/data/bsb-numbers.json";
import deuteronomyBsb from "@/data/bsb-deuteronomy.json";
import joshuaBsb from "@/data/bsb-joshua.json";
import judgesBsb from "@/data/bsb-judges.json";
import ruthBsb from "@/data/bsb-ruth.json";
import samuel1Bsb from "@/data/bsb-1-samuel.json";
import samuel2Bsb from "@/data/bsb-2-samuel.json";
import kings1Bsb from "@/data/bsb-1-kings.json";
import actsBsb from "@/data/bsb-acts.json";

import matthewBsb from "@/data/bsb-matthew.json";

export interface OtBsbEntry {
  slug: string;
  bsb: unknown;
}

const ALL: OtBsbEntry[] = [
  { slug: "exodus", bsb: exodusBsb },
  { slug: "leviticus", bsb: leviticusBsb },
  { slug: "numbers", bsb: numbersBsb },
  { slug: "deuteronomy", bsb: deuteronomyBsb },
  { slug: "joshua", bsb: joshuaBsb },
  { slug: "judges", bsb: judgesBsb },
  { slug: "ruth", bsb: ruthBsb },
  { slug: "1-samuel", bsb: samuel1Bsb },
  { slug: "2-samuel", bsb: samuel2Bsb },
  { slug: "1-kings", bsb: kings1Bsb },
  { slug: "matthew", bsb: matthewBsb },
];

export const OT_BSB_REGISTRY: OtBsbEntry[] = ALL.filter((b) => OT_ENABLED_SLUGS.has(b.slug));
export const OT_BSB_REGISTRY_ALL: OtBsbEntry[] = ALL;
