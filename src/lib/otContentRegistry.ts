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
import kings2Scenes from "@/data/ot-scenes/2-kings.json";
import kings2Maps from "@/data/maps/2-kings.json";
import chronicles1Scenes from "@/data/ot-scenes/1-chronicles.json";
import chronicles1Maps from "@/data/maps/1-chronicles.json";
import chronicles2Scenes from "@/data/ot-scenes/2-chronicles.json";
import chronicles2Maps from "@/data/maps/2-chronicles.json";
import ezraScenes from "@/data/ot-scenes/ezra.json";
import ezraMaps from "@/data/maps/ezra.json";
import nehemiahScenes from "@/data/ot-scenes/nehemiah.json";
import nehemiahMaps from "@/data/maps/nehemiah.json";
import estherScenes from "@/data/ot-scenes/esther.json";
import estherMaps from "@/data/maps/esther.json";
import jobScenes from "@/data/ot-scenes/job.json";
import jobMaps from "@/data/maps/job.json";
import psalmsScenes from "@/data/ot-scenes/psalms.json";
import psalmsMaps from "@/data/maps/psalms.json";
import proverbsScenes from "@/data/ot-scenes/proverbs.json";
import proverbsMaps from "@/data/maps/proverbs.json";
import ecclesiastesScenes from "@/data/ot-scenes/ecclesiastes.json";
import ecclesiastesMaps from "@/data/maps/ecclesiastes.json";
import songOfSolomonScenes from "@/data/ot-scenes/song-of-solomon.json";
import songOfSolomonMaps from "@/data/maps/song-of-solomon.json";
import isaiahScenes from "@/data/ot-scenes/isaiah.json";
import isaiahMaps from "@/data/maps/isaiah.json";
import jeremiahScenes from "@/data/ot-scenes/jeremiah.json";
import jeremiahMaps from "@/data/maps/jeremiah.json";
import lamentationsScenes from "@/data/ot-scenes/lamentations.json";
import lamentationsMaps from "@/data/maps/lamentations.json";
import ezekielScenes from "@/data/ot-scenes/ezekiel.json";
import ezekielMaps from "@/data/maps/ezekiel.json";
import danielScenes from "@/data/ot-scenes/daniel.json";
import danielMaps from "@/data/maps/daniel.json";
import hoseaScenes from "@/data/ot-scenes/hosea.json";
import hoseaMaps from "@/data/maps/hosea.json";
import joelScenes from "@/data/ot-scenes/joel.json";
import joelMaps from "@/data/maps/joel.json";
import amosScenes from "@/data/ot-scenes/amos.json";
import amosMaps from "@/data/maps/amos.json";
import obadiahScenes from "@/data/ot-scenes/obadiah.json";
import obadiahMaps from "@/data/maps/obadiah.json";
import jonahScenes from "@/data/ot-scenes/jonah.json";
import jonahMaps from "@/data/maps/jonah.json";
import micahScenes from "@/data/ot-scenes/micah.json";
import micahMaps from "@/data/maps/micah.json";
import nahumScenes from "@/data/ot-scenes/nahum.json";
import nahumMaps from "@/data/maps/nahum.json";
import habakkukScenes from "@/data/ot-scenes/habakkuk.json";
import habakkukMaps from "@/data/maps/habakkuk.json";
import matthewScenes from "@/data/ot-scenes/matthew.json";
import matthewMaps from "@/data/maps/matthew.json";
import markScenes from "@/data/ot-scenes/mark.json";
import markMaps from "@/data/maps/mark.json";
import actsScenes from "@/data/ot-scenes/acts.json";
import actsMaps from "@/data/maps/acts.json";

import zephaniahScenes from "@/data/ot-scenes/zephaniah.json";
import zephaniahMaps from "@/data/maps/zephaniah.json";
import haggaiScenes from "@/data/ot-scenes/haggai.json";
import haggaiMaps from "@/data/maps/haggai.json";
import zechariahScenes from "@/data/ot-scenes/zechariah.json";
import zechariahMaps from "@/data/maps/zechariah.json";
import malachiScenes from "@/data/ot-scenes/malachi.json";
import malachiMaps from "@/data/maps/malachi.json";
import romansScenes from "@/data/ot-scenes/romans.json";
import romansMaps from "@/data/maps/romans.json";
import corinthians1Scenes from "@/data/ot-scenes/1-corinthians.json";
import corinthians1Maps from "@/data/maps/1-corinthians.json";
import corinthians2Scenes from "@/data/ot-scenes/2-corinthians.json";
import corinthians2Maps from "@/data/maps/2-corinthians.json";
import galatiansScenes from "@/data/ot-scenes/galatians.json";
import galatiansMaps from "@/data/maps/galatians.json";
import ephesiansScenes from "@/data/ot-scenes/ephesians.json";
import ephesiansMaps from "@/data/maps/ephesians.json";
import philippiansScenes from "@/data/ot-scenes/philippians.json";
import philippiansMaps from "@/data/maps/philippians.json";
import colossiansScenes from "@/data/ot-scenes/colossians.json";
import colossiansMaps from "@/data/maps/colossians.json";
import thessalonians1Scenes from "@/data/ot-scenes/1-thessalonians.json";
import thessalonians1Maps from "@/data/maps/1-thessalonians.json";
import thessalonians2Scenes from "@/data/ot-scenes/2-thessalonians.json";
import thessalonians2Maps from "@/data/maps/2-thessalonians.json";
import timothy1Scenes from "@/data/ot-scenes/1-timothy.json";
import timothy1Maps from "@/data/maps/1-timothy.json";
import timothy2Scenes from "@/data/ot-scenes/2-timothy.json";
import timothy2Maps from "@/data/maps/2-timothy.json";
import titusScenes from "@/data/ot-scenes/titus.json";
import titusMaps from "@/data/maps/titus.json";
import philemonScenes from "@/data/ot-scenes/philemon.json";
import philemonMaps from "@/data/maps/philemon.json";
import hebrewsScenes from "@/data/ot-scenes/hebrews.json";
import hebrewsMaps from "@/data/maps/hebrews.json";
import jamesScenes from "@/data/ot-scenes/james.json";
import jamesMaps from "@/data/maps/james.json";
import peter1Scenes from "@/data/ot-scenes/1-peter.json";
import peter1Maps from "@/data/maps/1-peter.json";
import peter2Scenes from "@/data/ot-scenes/2-peter.json";
import peter2Maps from "@/data/maps/2-peter.json";
import john1Scenes from "@/data/ot-scenes/1-john.json";
import john1Maps from "@/data/maps/1-john.json";
import john2Scenes from "@/data/ot-scenes/2-john.json";
import john2Maps from "@/data/maps/2-john.json";
import john3Scenes from "@/data/ot-scenes/3-john.json";
import john3Maps from "@/data/maps/3-john.json";
import judeScenes from "@/data/ot-scenes/jude.json";
import judeMaps from "@/data/maps/jude.json";
import revelationScenes from "@/data/ot-scenes/revelation.json";
import revelationMaps from "@/data/maps/revelation.json";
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
  { slug: "2-kings", scenes: kings2Scenes, maps: kings2Maps },
  { slug: "1-chronicles", scenes: chronicles1Scenes, maps: chronicles1Maps },
  { slug: "2-chronicles", scenes: chronicles2Scenes, maps: chronicles2Maps },
  { slug: "ezra", scenes: ezraScenes, maps: ezraMaps },
  { slug: "nehemiah", scenes: nehemiahScenes, maps: nehemiahMaps },
  { slug: "esther", scenes: estherScenes, maps: estherMaps },
  { slug: "job", scenes: jobScenes, maps: jobMaps },
  { slug: "psalms", scenes: psalmsScenes, maps: psalmsMaps },
  { slug: "proverbs", scenes: proverbsScenes, maps: proverbsMaps },
  { slug: "ecclesiastes", scenes: ecclesiastesScenes, maps: ecclesiastesMaps },
  { slug: "song-of-solomon", scenes: songOfSolomonScenes, maps: songOfSolomonMaps },
  { slug: "isaiah", scenes: isaiahScenes, maps: isaiahMaps },
  { slug: "jeremiah", scenes: jeremiahScenes, maps: jeremiahMaps },
  { slug: "lamentations", scenes: lamentationsScenes, maps: lamentationsMaps },
  { slug: "ezekiel", scenes: ezekielScenes, maps: ezekielMaps },
  { slug: "daniel", scenes: danielScenes, maps: danielMaps },
  { slug: "hosea", scenes: hoseaScenes, maps: hoseaMaps },
  { slug: "joel", scenes: joelScenes, maps: joelMaps },
  { slug: "amos", scenes: amosScenes, maps: amosMaps },
  { slug: "obadiah", scenes: obadiahScenes, maps: obadiahMaps },
  { slug: "jonah", scenes: jonahScenes, maps: jonahMaps },
  { slug: "micah", scenes: micahScenes, maps: micahMaps },
  { slug: "nahum", scenes: nahumScenes, maps: nahumMaps },
  { slug: "habakkuk", scenes: habakkukScenes, maps: habakkukMaps },
  { slug: "matthew", scenes: matthewScenes, maps: matthewMaps },
  { slug: "mark", scenes: markScenes, maps: markMaps },
  { slug: "acts", scenes: actsScenes, maps: actsMaps },
  { slug: "zephaniah", scenes: zephaniahScenes, maps: zephaniahMaps },
  { slug: "haggai", scenes: haggaiScenes, maps: haggaiMaps },
  { slug: "zechariah", scenes: zechariahScenes, maps: zechariahMaps },
  { slug: "malachi", scenes: malachiScenes, maps: malachiMaps },
  { slug: "romans", scenes: romansScenes, maps: romansMaps },
  { slug: "1-corinthians", scenes: corinthians1Scenes, maps: corinthians1Maps },
  { slug: "2-corinthians", scenes: corinthians2Scenes, maps: corinthians2Maps },
  { slug: "galatians", scenes: galatiansScenes, maps: galatiansMaps },
  { slug: "ephesians", scenes: ephesiansScenes, maps: ephesiansMaps },
  { slug: "philippians", scenes: philippiansScenes, maps: philippiansMaps },
  { slug: "colossians", scenes: colossiansScenes, maps: colossiansMaps },
  { slug: "1-thessalonians", scenes: thessalonians1Scenes, maps: thessalonians1Maps },
  { slug: "2-thessalonians", scenes: thessalonians2Scenes, maps: thessalonians2Maps },
  { slug: "1-timothy", scenes: timothy1Scenes, maps: timothy1Maps },
  { slug: "2-timothy", scenes: timothy2Scenes, maps: timothy2Maps },
  { slug: "titus", scenes: titusScenes, maps: titusMaps },
  { slug: "philemon", scenes: philemonScenes, maps: philemonMaps },
  { slug: "hebrews", scenes: hebrewsScenes, maps: hebrewsMaps },
  { slug: "james", scenes: jamesScenes, maps: jamesMaps },
  { slug: "1-peter", scenes: peter1Scenes, maps: peter1Maps },
  { slug: "2-peter", scenes: peter2Scenes, maps: peter2Maps },
  { slug: "1-john", scenes: john1Scenes, maps: john1Maps },
  { slug: "2-john", scenes: john2Scenes, maps: john2Maps },
  { slug: "3-john", scenes: john3Scenes, maps: john3Maps },
  { slug: "jude", scenes: judeScenes, maps: judeMaps },
  { slug: "revelation", scenes: revelationScenes, maps: revelationMaps },
];

export const OT_CONTENT_REGISTRY: OtContentEntry[] = ALL.filter((b) => OT_ENABLED_SLUGS.has(b.slug));
export const OT_CONTENT_REGISTRY_ALL: OtContentEntry[] = ALL;
