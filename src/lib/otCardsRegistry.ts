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
import kings2Cards from "@/data/cards/2-kings.json";
import chronicles1Cards from "@/data/cards/1-chronicles.json";
import chronicles2Cards from "@/data/cards/2-chronicles.json";
import ezraCards from "@/data/cards/ezra.json";
import nehemiahCards from "@/data/cards/nehemiah.json";
import estherCards from "@/data/cards/esther.json";
import jobCards from "@/data/cards/job.json";
import psalmsCards from "@/data/cards/psalms.json";
import proverbsCards from "@/data/cards/proverbs.json";
import ecclesiastesCards from "@/data/cards/ecclesiastes.json";
import songOfSolomonCards from "@/data/cards/song-of-solomon.json";
import isaiahCards from "@/data/cards/isaiah.json";
import jeremiahCards from "@/data/cards/jeremiah.json";
import lamentationsCards from "@/data/cards/lamentations.json";
import ezekielCards from "@/data/cards/ezekiel.json";
import danielCards from "@/data/cards/daniel.json";
import hoseaCards from "@/data/cards/hosea.json";
import joelCards from "@/data/cards/joel.json";
import amosCards from "@/data/cards/amos.json";
import obadiahCards from "@/data/cards/obadiah.json";
import jonahCards from "@/data/cards/jonah.json";
import micahCards from "@/data/cards/micah.json";
import nahumCards from "@/data/cards/nahum.json";
import habakkukCards from "@/data/cards/habakkuk.json";
import matthewCards from "@/data/cards/matthew.json";
import markCards from "@/data/cards/mark.json";
import actsCards from "@/data/cards/acts.json";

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
  { slug: "2-kings", cards: kings2Cards },
  { slug: "1-chronicles", cards: chronicles1Cards },
  { slug: "2-chronicles", cards: chronicles2Cards },
  { slug: "ezra", cards: ezraCards },
  { slug: "nehemiah", cards: nehemiahCards },
  { slug: "esther", cards: estherCards },
  { slug: "job", cards: jobCards },
  { slug: "psalms", cards: psalmsCards },
  { slug: "proverbs", cards: proverbsCards },
  { slug: "ecclesiastes", cards: ecclesiastesCards },
  { slug: "song-of-solomon", cards: songOfSolomonCards },
  { slug: "isaiah", cards: isaiahCards },
  { slug: "jeremiah", cards: jeremiahCards },
  { slug: "lamentations", cards: lamentationsCards },
  { slug: "ezekiel", cards: ezekielCards },
  { slug: "daniel", cards: danielCards },
  { slug: "hosea", cards: hoseaCards },
  { slug: "joel", cards: joelCards },
  { slug: "amos", cards: amosCards },
  { slug: "obadiah", cards: obadiahCards },
  { slug: "jonah", cards: jonahCards },
  { slug: "micah", cards: micahCards },
  { slug: "nahum", cards: nahumCards },
  { slug: "habakkuk", cards: habakkukCards },
  { slug: "matthew", cards: matthewCards },
  { slug: "mark", cards: markCards },
  { slug: "acts", cards: actsCards },
];

export const OT_CARDS_REGISTRY: OtCardsEntry[] = ALL.filter((b) => OT_ENABLED_SLUGS.has(b.slug));
export const OT_CARDS_REGISTRY_ALL: OtCardsEntry[] = ALL;
