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
import kings2Scripts from "@/data/narration-scripts/2-kings.json";
import chronicles1Scripts from "@/data/narration-scripts/1-chronicles.json";
import chronicles2Scripts from "@/data/narration-scripts/2-chronicles.json";
import ezraScripts from "@/data/narration-scripts/ezra.json";
import nehemiahScripts from "@/data/narration-scripts/nehemiah.json";
import estherScripts from "@/data/narration-scripts/esther.json";
import jobScripts from "@/data/narration-scripts/job.json";
import psalmsScripts from "@/data/narration-scripts/psalms.json";
import proverbsScripts from "@/data/narration-scripts/proverbs.json";
import ecclesiastesScripts from "@/data/narration-scripts/ecclesiastes.json";
import songOfSolomonScripts from "@/data/narration-scripts/song-of-solomon.json";
import isaiahScripts from "@/data/narration-scripts/isaiah.json";
import jeremiahScripts from "@/data/narration-scripts/jeremiah.json";
import lamentationsScripts from "@/data/narration-scripts/lamentations.json";
import ezekielScripts from "@/data/narration-scripts/ezekiel.json";
import danielScripts from "@/data/narration-scripts/daniel.json";
import hoseaScripts from "@/data/narration-scripts/hosea.json";
import joelScripts from "@/data/narration-scripts/joel.json";
import amosScripts from "@/data/narration-scripts/amos.json";
import obadiahScripts from "@/data/narration-scripts/obadiah.json";
import jonahScripts from "@/data/narration-scripts/jonah.json";
import micahScripts from "@/data/narration-scripts/micah.json";
import nahumScripts from "@/data/narration-scripts/nahum.json";
import habakkukScripts from "@/data/narration-scripts/habakkuk.json";
import matthewScripts from "@/data/narration-scripts/matthew.json";
import markScripts from "@/data/narration-scripts/mark.json";
import actsScripts from "@/data/narration-scripts/acts.json";

import zephaniahScripts from "@/data/narration-scripts/zephaniah.json";
import haggaiScripts from "@/data/narration-scripts/haggai.json";
import zechariahScripts from "@/data/narration-scripts/zechariah.json";
import malachiScripts from "@/data/narration-scripts/malachi.json";
import romansScripts from "@/data/narration-scripts/romans.json";
import corinthians1Scripts from "@/data/narration-scripts/1-corinthians.json";
import corinthians2Scripts from "@/data/narration-scripts/2-corinthians.json";
import galatiansScripts from "@/data/narration-scripts/galatians.json";
import ephesiansScripts from "@/data/narration-scripts/ephesians.json";
import philippiansScripts from "@/data/narration-scripts/philippians.json";
import colossiansScripts from "@/data/narration-scripts/colossians.json";
import thessalonians1Scripts from "@/data/narration-scripts/1-thessalonians.json";
import thessalonians2Scripts from "@/data/narration-scripts/2-thessalonians.json";
import timothy1Scripts from "@/data/narration-scripts/1-timothy.json";
import timothy2Scripts from "@/data/narration-scripts/2-timothy.json";
import titusScripts from "@/data/narration-scripts/titus.json";
import philemonScripts from "@/data/narration-scripts/philemon.json";
import hebrewsScripts from "@/data/narration-scripts/hebrews.json";
import jamesScripts from "@/data/narration-scripts/james.json";
import peter1Scripts from "@/data/narration-scripts/1-peter.json";
import peter2Scripts from "@/data/narration-scripts/2-peter.json";
import john1Scripts from "@/data/narration-scripts/1-john.json";
import john2Scripts from "@/data/narration-scripts/2-john.json";
import john3Scripts from "@/data/narration-scripts/3-john.json";
import judeScripts from "@/data/narration-scripts/jude.json";
import revelationScripts from "@/data/narration-scripts/revelation.json";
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
  { slug: "2-kings", scripts: kings2Scripts },
  { slug: "1-chronicles", scripts: chronicles1Scripts },
  { slug: "2-chronicles", scripts: chronicles2Scripts },
  { slug: "ezra", scripts: ezraScripts },
  { slug: "nehemiah", scripts: nehemiahScripts },
  { slug: "esther", scripts: estherScripts },
  { slug: "job", scripts: jobScripts },
  { slug: "psalms", scripts: psalmsScripts },
  { slug: "proverbs", scripts: proverbsScripts },
  { slug: "ecclesiastes", scripts: ecclesiastesScripts },
  { slug: "song-of-solomon", scripts: songOfSolomonScripts },
  { slug: "isaiah", scripts: isaiahScripts },
  { slug: "jeremiah", scripts: jeremiahScripts },
  { slug: "lamentations", scripts: lamentationsScripts },
  { slug: "ezekiel", scripts: ezekielScripts },
  { slug: "daniel", scripts: danielScripts },
  { slug: "hosea", scripts: hoseaScripts },
  { slug: "joel", scripts: joelScripts },
  { slug: "amos", scripts: amosScripts },
  { slug: "obadiah", scripts: obadiahScripts },
  { slug: "jonah", scripts: jonahScripts },
  { slug: "micah", scripts: micahScripts },
  { slug: "nahum", scripts: nahumScripts },
  { slug: "habakkuk", scripts: habakkukScripts },
  { slug: "matthew", scripts: matthewScripts },
  { slug: "mark", scripts: markScripts },
  { slug: "acts", scripts: actsScripts },
  { slug: "zephaniah", scripts: zephaniahScripts },
  { slug: "haggai", scripts: haggaiScripts },
  { slug: "zechariah", scripts: zechariahScripts },
  { slug: "malachi", scripts: malachiScripts },
  { slug: "romans", scripts: romansScripts },
  { slug: "1-corinthians", scripts: corinthians1Scripts },
  { slug: "2-corinthians", scripts: corinthians2Scripts },
  { slug: "galatians", scripts: galatiansScripts },
  { slug: "ephesians", scripts: ephesiansScripts },
  { slug: "philippians", scripts: philippiansScripts },
  { slug: "colossians", scripts: colossiansScripts },
  { slug: "1-thessalonians", scripts: thessalonians1Scripts },
  { slug: "2-thessalonians", scripts: thessalonians2Scripts },
  { slug: "1-timothy", scripts: timothy1Scripts },
  { slug: "2-timothy", scripts: timothy2Scripts },
  { slug: "titus", scripts: titusScripts },
  { slug: "philemon", scripts: philemonScripts },
  { slug: "hebrews", scripts: hebrewsScripts },
  { slug: "james", scripts: jamesScripts },
  { slug: "1-peter", scripts: peter1Scripts },
  { slug: "2-peter", scripts: peter2Scripts },
  { slug: "1-john", scripts: john1Scripts },
  { slug: "2-john", scripts: john2Scripts },
  { slug: "3-john", scripts: john3Scripts },
  { slug: "jude", scripts: judeScripts },
  { slug: "revelation", scripts: revelationScripts },
];

export const OT_SCRIPTS_REGISTRY: OtScriptsEntry[] = ALL.filter((b) => OT_ENABLED_SLUGS.has(b.slug));
export const OT_SCRIPTS_REGISTRY_ALL: OtScriptsEntry[] = ALL;
