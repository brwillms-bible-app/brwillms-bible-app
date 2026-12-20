import { OT_ENABLED_SLUGS } from "@/lib/otMetaRegistry";
import exodusCards from "@/data/cards/exodus.json";
import leviticusCards from "@/data/cards/leviticus.json";
import numbersCards from "@/data/cards/numbers.json";
import deuteronomyCards from "@/data/cards/deuteronomy.json";
import joshuaCards from "@/data/cards/joshua.json";
import judgesCards from "@/data/cards/judges.json";
import ruthCards from "@/data/cards/ruth.json";
import samuel1Cards from "@/data/cards/1-samuel.json";
import samuel2Cards from "@/data/cards/2-samuel.json";
import kings1Cards from "@/data/cards/1-kings.json";
import actsCards from "@/data/cards/acts.json";

import matthewCards from "@/data/cards/matthew.json";

export interface OtCardsEntry {
  slug: string;
  cards: unknown;
}

const ALL: OtCardsEntry[] = [
  { slug: "exodus", cards: exodusCards },
  { slug: "leviticus", cards: leviticusCards },
  { slug: "numbers", cards: numbersCards },
  { slug: "deuteronomy", cards: deuteronomyCards },
  { slug: "joshua", cards: joshuaCards },
  { slug: "judges", cards: judgesCards },
  { slug: "ruth", cards: ruthCards },
  { slug: "1-samuel", cards: samuel1Cards },
  { slug: "2-samuel", cards: samuel2Cards },
  { slug: "1-kings", cards: kings1Cards },
  { slug: "matthew", cards: matthewCards },
];

export const OT_CARDS_REGISTRY: OtCardsEntry[] = ALL.filter((b) => OT_ENABLED_SLUGS.has(b.slug));
export const OT_CARDS_REGISTRY_ALL: OtCardsEntry[] = ALL;
