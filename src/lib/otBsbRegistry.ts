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

import zephaniahBsb from "@/data/bsb-zephaniah.json";
import haggaiBsb from "@/data/bsb-haggai.json";
import zechariahBsb from "@/data/bsb-zechariah.json";
import malachiBsb from "@/data/bsb-malachi.json";
import romansBsb from "@/data/bsb-romans.json";
import corinthians1Bsb from "@/data/bsb-1-corinthians.json";
import corinthians2Bsb from "@/data/bsb-2-corinthians.json";
import galatiansBsb from "@/data/bsb-galatians.json";
import ephesiansBsb from "@/data/bsb-ephesians.json";
import philippiansBsb from "@/data/bsb-philippians.json";
import colossiansBsb from "@/data/bsb-colossians.json";
import thessalonians1Bsb from "@/data/bsb-1-thessalonians.json";
import thessalonians2Bsb from "@/data/bsb-2-thessalonians.json";
import timothy1Bsb from "@/data/bsb-1-timothy.json";
import timothy2Bsb from "@/data/bsb-2-timothy.json";
import titusBsb from "@/data/bsb-titus.json";
import philemonBsb from "@/data/bsb-philemon.json";
import hebrewsBsb from "@/data/bsb-hebrews.json";
import jamesBsb from "@/data/bsb-james.json";
import peter1Bsb from "@/data/bsb-1-peter.json";
import peter2Bsb from "@/data/bsb-2-peter.json";
import john1Bsb from "@/data/bsb-1-john.json";
import john2Bsb from "@/data/bsb-2-john.json";
import john3Bsb from "@/data/bsb-3-john.json";
import judeBsb from "@/data/bsb-jude.json";
import revelationBsb from "@/data/bsb-revelation.json";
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
  { slug: "zephaniah", bsb: zephaniahBsb },
  { slug: "haggai", bsb: haggaiBsb },
  { slug: "zechariah", bsb: zechariahBsb },
  { slug: "malachi", bsb: malachiBsb },
  { slug: "romans", bsb: romansBsb },
  { slug: "1-corinthians", bsb: corinthians1Bsb },
  { slug: "2-corinthians", bsb: corinthians2Bsb },
  { slug: "galatians", bsb: galatiansBsb },
  { slug: "ephesians", bsb: ephesiansBsb },
  { slug: "philippians", bsb: philippiansBsb },
  { slug: "colossians", bsb: colossiansBsb },
  { slug: "1-thessalonians", bsb: thessalonians1Bsb },
  { slug: "2-thessalonians", bsb: thessalonians2Bsb },
  { slug: "1-timothy", bsb: timothy1Bsb },
  { slug: "2-timothy", bsb: timothy2Bsb },
  { slug: "titus", bsb: titusBsb },
  { slug: "philemon", bsb: philemonBsb },
  { slug: "hebrews", bsb: hebrewsBsb },
  { slug: "james", bsb: jamesBsb },
  { slug: "1-peter", bsb: peter1Bsb },
  { slug: "2-peter", bsb: peter2Bsb },
  { slug: "1-john", bsb: john1Bsb },
  { slug: "2-john", bsb: john2Bsb },
  { slug: "3-john", bsb: john3Bsb },
  { slug: "jude", bsb: judeBsb },
  { slug: "revelation", bsb: revelationBsb },
];

export const OT_BSB_REGISTRY: OtBsbEntry[] = ALL.filter((b) => OT_ENABLED_SLUGS.has(b.slug));
export const OT_BSB_REGISTRY_ALL: OtBsbEntry[] = ALL;
