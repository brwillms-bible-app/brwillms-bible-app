import exodusIndex from "@/data/books/exodus.json";
import exodusCast from "@/data/cast/exodus.json";
import leviticusIndex from "@/data/books/leviticus.json";
import leviticusCast from "@/data/cast/leviticus.json";
import numbersIndex from "@/data/books/numbers.json";
import numbersCast from "@/data/cast/numbers.json";
import deuteronomyIndex from "@/data/books/deuteronomy.json";
import deuteronomyCast from "@/data/cast/deuteronomy.json";
import joshuaIndex from "@/data/books/joshua.json";
import joshuaCast from "@/data/cast/joshua.json";
import judgesIndex from "@/data/books/judges.json";
import judgesCast from "@/data/cast/judges.json";
import ruthIndex from "@/data/books/ruth.json";
import ruthCast from "@/data/cast/ruth.json";
import samuel1Index from "@/data/books/1-samuel.json";
import samuel1Cast from "@/data/cast/1-samuel.json";
import samuel2Index from "@/data/books/2-samuel.json";
import samuel2Cast from "@/data/cast/2-samuel.json";
import kings1Index from "@/data/books/1-kings.json";
import kings1Cast from "@/data/cast/1-kings.json";
import actsIndex from "@/data/books/acts.json";
import actsCast from "@/data/cast/acts.json";

import matthewIndex from "@/data/books/matthew.json";
import matthewCast from "@/data/cast/matthew.json";

export interface OtMetaEntry {
  slug: string;
  index: unknown;
  cast: unknown;
}

const ALL: OtMetaEntry[] = [
  { slug: "exodus", index: exodusIndex, cast: exodusCast },
  { slug: "leviticus", index: leviticusIndex, cast: leviticusCast },
  { slug: "numbers", index: numbersIndex, cast: numbersCast },
  { slug: "deuteronomy", index: deuteronomyIndex, cast: deuteronomyCast },
  { slug: "joshua", index: joshuaIndex, cast: joshuaCast },
  { slug: "judges", index: judgesIndex, cast: judgesCast },
  { slug: "ruth", index: ruthIndex, cast: ruthCast },
  { slug: "1-samuel", index: samuel1Index, cast: samuel1Cast },
  { slug: "2-samuel", index: samuel2Index, cast: samuel2Cast },
  { slug: "1-kings", index: kings1Index, cast: kings1Cast },
  { slug: "matthew", index: matthewIndex, cast: matthewCast },
];

export const OT_META_REGISTRY: OtMetaEntry[] = ALL.filter((b) => (b.index as { enabled?: boolean }).enabled === true);
export const OT_META_REGISTRY_ALL: OtMetaEntry[] = ALL;
export const OT_ENABLED_SLUGS: ReadonlySet<string> = new Set(OT_META_REGISTRY.map((b) => b.slug));
