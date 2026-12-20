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
import kings2Index from "@/data/books/2-kings.json";
import kings2Cast from "@/data/cast/2-kings.json";
import chronicles1Index from "@/data/books/1-chronicles.json";
import chronicles1Cast from "@/data/cast/1-chronicles.json";
import chronicles2Index from "@/data/books/2-chronicles.json";
import chronicles2Cast from "@/data/cast/2-chronicles.json";
import ezraIndex from "@/data/books/ezra.json";
import ezraCast from "@/data/cast/ezra.json";
import nehemiahIndex from "@/data/books/nehemiah.json";
import nehemiahCast from "@/data/cast/nehemiah.json";
import estherIndex from "@/data/books/esther.json";
import estherCast from "@/data/cast/esther.json";
import jobIndex from "@/data/books/job.json";
import jobCast from "@/data/cast/job.json";
import psalmsIndex from "@/data/books/psalms.json";
import psalmsCast from "@/data/cast/psalms.json";
import proverbsIndex from "@/data/books/proverbs.json";
import proverbsCast from "@/data/cast/proverbs.json";
import ecclesiastesIndex from "@/data/books/ecclesiastes.json";
import ecclesiastesCast from "@/data/cast/ecclesiastes.json";
import songOfSolomonIndex from "@/data/books/song-of-solomon.json";
import songOfSolomonCast from "@/data/cast/song-of-solomon.json";
import isaiahIndex from "@/data/books/isaiah.json";
import isaiahCast from "@/data/cast/isaiah.json";
import jeremiahIndex from "@/data/books/jeremiah.json";
import jeremiahCast from "@/data/cast/jeremiah.json";
import lamentationsIndex from "@/data/books/lamentations.json";
import lamentationsCast from "@/data/cast/lamentations.json";
import ezekielIndex from "@/data/books/ezekiel.json";
import ezekielCast from "@/data/cast/ezekiel.json";
import danielIndex from "@/data/books/daniel.json";
import danielCast from "@/data/cast/daniel.json";
import hoseaIndex from "@/data/books/hosea.json";
import hoseaCast from "@/data/cast/hosea.json";
import joelIndex from "@/data/books/joel.json";
import joelCast from "@/data/cast/joel.json";
import amosIndex from "@/data/books/amos.json";
import amosCast from "@/data/cast/amos.json";
import obadiahIndex from "@/data/books/obadiah.json";
import obadiahCast from "@/data/cast/obadiah.json";
import jonahIndex from "@/data/books/jonah.json";
import jonahCast from "@/data/cast/jonah.json";
import micahIndex from "@/data/books/micah.json";
import micahCast from "@/data/cast/micah.json";
import nahumIndex from "@/data/books/nahum.json";
import nahumCast from "@/data/cast/nahum.json";
import habakkukIndex from "@/data/books/habakkuk.json";
import habakkukCast from "@/data/cast/habakkuk.json";
import matthewIndex from "@/data/books/matthew.json";
import matthewCast from "@/data/cast/matthew.json";
import markIndex from "@/data/books/mark.json";
import markCast from "@/data/cast/mark.json";
import actsIndex from "@/data/books/acts.json";
import actsCast from "@/data/cast/acts.json";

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
  { slug: "2-kings", index: kings2Index, cast: kings2Cast },
  { slug: "1-chronicles", index: chronicles1Index, cast: chronicles1Cast },
  { slug: "2-chronicles", index: chronicles2Index, cast: chronicles2Cast },
  { slug: "ezra", index: ezraIndex, cast: ezraCast },
  { slug: "nehemiah", index: nehemiahIndex, cast: nehemiahCast },
  { slug: "esther", index: estherIndex, cast: estherCast },
  { slug: "job", index: jobIndex, cast: jobCast },
  { slug: "psalms", index: psalmsIndex, cast: psalmsCast },
  { slug: "proverbs", index: proverbsIndex, cast: proverbsCast },
  { slug: "ecclesiastes", index: ecclesiastesIndex, cast: ecclesiastesCast },
  { slug: "song-of-solomon", index: songOfSolomonIndex, cast: songOfSolomonCast },
  { slug: "isaiah", index: isaiahIndex, cast: isaiahCast },
  { slug: "jeremiah", index: jeremiahIndex, cast: jeremiahCast },
  { slug: "lamentations", index: lamentationsIndex, cast: lamentationsCast },
  { slug: "ezekiel", index: ezekielIndex, cast: ezekielCast },
  { slug: "daniel", index: danielIndex, cast: danielCast },
  { slug: "hosea", index: hoseaIndex, cast: hoseaCast },
  { slug: "joel", index: joelIndex, cast: joelCast },
  { slug: "amos", index: amosIndex, cast: amosCast },
  { slug: "obadiah", index: obadiahIndex, cast: obadiahCast },
  { slug: "jonah", index: jonahIndex, cast: jonahCast },
  { slug: "micah", index: micahIndex, cast: micahCast },
  { slug: "nahum", index: nahumIndex, cast: nahumCast },
  { slug: "habakkuk", index: habakkukIndex, cast: habakkukCast },
  { slug: "matthew", index: matthewIndex, cast: matthewCast },
  { slug: "mark", index: markIndex, cast: markCast },
  { slug: "acts", index: actsIndex, cast: actsCast },
];

export const OT_META_REGISTRY: OtMetaEntry[] = ALL.filter((b) => (b.index as { enabled?: boolean }).enabled === true);
export const OT_META_REGISTRY_ALL: OtMetaEntry[] = ALL;
export const OT_ENABLED_SLUGS: ReadonlySet<string> = new Set(OT_META_REGISTRY.map((b) => b.slug));
