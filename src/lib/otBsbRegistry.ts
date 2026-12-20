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
import kings2Bsb from "@/data/bsb-2-kings.json";
import chronicles1Bsb from "@/data/bsb-1-chronicles.json";
import chronicles2Bsb from "@/data/bsb-2-chronicles.json";
import ezraBsb from "@/data/bsb-ezra.json";
import nehemiahBsb from "@/data/bsb-nehemiah.json";
import estherBsb from "@/data/bsb-esther.json";
import jobBsb from "@/data/bsb-job.json";
import psalmsBsb from "@/data/bsb-psalms.json";
import proverbsBsb from "@/data/bsb-proverbs.json";
import ecclesiastesBsb from "@/data/bsb-ecclesiastes.json";
import songOfSolomonBsb from "@/data/bsb-song-of-solomon.json";
import isaiahBsb from "@/data/bsb-isaiah.json";
import jeremiahBsb from "@/data/bsb-jeremiah.json";
import lamentationsBsb from "@/data/bsb-lamentations.json";
import ezekielBsb from "@/data/bsb-ezekiel.json";
import danielBsb from "@/data/bsb-daniel.json";
import hoseaBsb from "@/data/bsb-hosea.json";
import joelBsb from "@/data/bsb-joel.json";
import amosBsb from "@/data/bsb-amos.json";
import obadiahBsb from "@/data/bsb-obadiah.json";
import jonahBsb from "@/data/bsb-jonah.json";
import micahBsb from "@/data/bsb-micah.json";
import nahumBsb from "@/data/bsb-nahum.json";
import habakkukBsb from "@/data/bsb-habakkuk.json";
import matthewBsb from "@/data/bsb-matthew.json";
import markBsb from "@/data/bsb-mark.json";
import actsBsb from "@/data/bsb-acts.json";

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
  { slug: "2-kings", bsb: kings2Bsb },
  { slug: "1-chronicles", bsb: chronicles1Bsb },
  { slug: "2-chronicles", bsb: chronicles2Bsb },
  { slug: "ezra", bsb: ezraBsb },
  { slug: "nehemiah", bsb: nehemiahBsb },
  { slug: "esther", bsb: estherBsb },
  { slug: "job", bsb: jobBsb },
  { slug: "psalms", bsb: psalmsBsb },
  { slug: "proverbs", bsb: proverbsBsb },
  { slug: "ecclesiastes", bsb: ecclesiastesBsb },
  { slug: "song-of-solomon", bsb: songOfSolomonBsb },
  { slug: "isaiah", bsb: isaiahBsb },
  { slug: "jeremiah", bsb: jeremiahBsb },
  { slug: "lamentations", bsb: lamentationsBsb },
  { slug: "ezekiel", bsb: ezekielBsb },
  { slug: "daniel", bsb: danielBsb },
  { slug: "hosea", bsb: hoseaBsb },
  { slug: "joel", bsb: joelBsb },
  { slug: "amos", bsb: amosBsb },
  { slug: "obadiah", bsb: obadiahBsb },
  { slug: "jonah", bsb: jonahBsb },
  { slug: "micah", bsb: micahBsb },
  { slug: "nahum", bsb: nahumBsb },
  { slug: "habakkuk", bsb: habakkukBsb },
  { slug: "matthew", bsb: matthewBsb },
  { slug: "mark", bsb: markBsb },
  { slug: "acts", bsb: actsBsb },
];

export const OT_BSB_REGISTRY: OtBsbEntry[] = ALL.filter((b) => OT_ENABLED_SLUGS.has(b.slug));
export const OT_BSB_REGISTRY_ALL: OtBsbEntry[] = ALL;
