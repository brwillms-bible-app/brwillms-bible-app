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

import zephaniahCards from "@/data/cards/zephaniah.json";
import haggaiCards from "@/data/cards/haggai.json";
import zechariahCards from "@/data/cards/zechariah.json";
import malachiCards from "@/data/cards/malachi.json";
import romansCards from "@/data/cards/romans.json";
import corinthians1Cards from "@/data/cards/1-corinthians.json";
import corinthians2Cards from "@/data/cards/2-corinthians.json";
import galatiansCards from "@/data/cards/galatians.json";
import ephesiansCards from "@/data/cards/ephesians.json";
import philippiansCards from "@/data/cards/philippians.json";
import colossiansCards from "@/data/cards/colossians.json";
import thessalonians1Cards from "@/data/cards/1-thessalonians.json";
import thessalonians2Cards from "@/data/cards/2-thessalonians.json";
import timothy1Cards from "@/data/cards/1-timothy.json";
import timothy2Cards from "@/data/cards/2-timothy.json";
import titusCards from "@/data/cards/titus.json";
import philemonCards from "@/data/cards/philemon.json";
import hebrewsCards from "@/data/cards/hebrews.json";
import jamesCards from "@/data/cards/james.json";
import peter1Cards from "@/data/cards/1-peter.json";
import peter2Cards from "@/data/cards/2-peter.json";
import john1Cards from "@/data/cards/1-john.json";
import john2Cards from "@/data/cards/2-john.json";
import john3Cards from "@/data/cards/3-john.json";
import judeCards from "@/data/cards/jude.json";
import revelationCards from "@/data/cards/revelation.json";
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
  { slug: "zephaniah", cards: zephaniahCards },
  { slug: "haggai", cards: haggaiCards },
  { slug: "zechariah", cards: zechariahCards },
  { slug: "malachi", cards: malachiCards },
  { slug: "romans", cards: romansCards },
  { slug: "1-corinthians", cards: corinthians1Cards },
  { slug: "2-corinthians", cards: corinthians2Cards },
  { slug: "galatians", cards: galatiansCards },
  { slug: "ephesians", cards: ephesiansCards },
  { slug: "philippians", cards: philippiansCards },
  { slug: "colossians", cards: colossiansCards },
  { slug: "1-thessalonians", cards: thessalonians1Cards },
  { slug: "2-thessalonians", cards: thessalonians2Cards },
  { slug: "1-timothy", cards: timothy1Cards },
  { slug: "2-timothy", cards: timothy2Cards },
  { slug: "titus", cards: titusCards },
  { slug: "philemon", cards: philemonCards },
  { slug: "hebrews", cards: hebrewsCards },
  { slug: "james", cards: jamesCards },
  { slug: "1-peter", cards: peter1Cards },
  { slug: "2-peter", cards: peter2Cards },
  { slug: "1-john", cards: john1Cards },
  { slug: "2-john", cards: john2Cards },
  { slug: "3-john", cards: john3Cards },
  { slug: "jude", cards: judeCards },
  { slug: "revelation", cards: revelationCards },
];

export const OT_CARDS_REGISTRY: OtCardsEntry[] = ALL.filter((b) => OT_ENABLED_SLUGS.has(b.slug));
export const OT_CARDS_REGISTRY_ALL: OtCardsEntry[] = ALL;
