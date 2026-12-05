/** Scene atmosphere beds: looping backgrounds that duck under narration. */

export const AMBIENT_TYPES = [
  "desert",
  "sea",
  "city",
  "garden",
  "night",
  "river",
  "wilderness",
] as const;

export type AmbientType = (typeof AMBIENT_TYPES)[number];

export function isAmbientType(value: unknown): value is AmbientType {
  return typeof value === "string" && (AMBIENT_TYPES as readonly string[]).includes(value);
}

/** Quiet bed under the story (kept well below narration). Linear gain, applied with a smooth ramp. */
export const AMBIENT_BED_GAIN = 0.07;
/** Level while verse or journey narration is playing. */
export const AMBIENT_DUCKED_GAIN = 0.015;
export const AMBIENT_DUCK_DOWN_SEC = 0.4;
export const AMBIENT_DUCK_UP_SEC = 0.9;
export const AMBIENT_FADE_SEC = 0.7;

export interface AmbientSource {
  type: AmbientType;
  /** Public path to the encoded loop. Wilderness shares the desert bed. */
  src: string;
  title: string;
  author: string;
  url: string;
  license: "CC0";
  licenseUrl: string;
  /** How we obtained the file (originals on Freesound require a login). */
  obtained: string;
  notes: string;
}

export const AMBIENT_SOURCES: readonly AmbientSource[] = [
  {
    type: "desert",
    src: "/audio/ambient/desert.m4a",
    title: "Looping Gentle Wind Ambience on an Open Desert Plain",
    author: "dhallcomposer",
    url: "https://freesound.org/people/dhallcomposer/sounds/697217/",
    license: "CC0",
    licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
    obtained: "Freesound HQ preview, transcoded to 64 kb/s mono AAC, 22 Nov 2026",
    notes: "41 s wind bed, already authored as a loop.",
  },
  {
    type: "sea",
    src: "/audio/ambient/sea.m4a",
    title: "Calm ocean waves",
    author: "SamsterBirdies",
    url: "https://freesound.org/people/SamsterBirdies/sounds/578524/",
    license: "CC0",
    licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
    obtained: "Freesound HQ preview, trimmed and crossfaded to a ~50 s loop, transcoded to 64 kb/s mono AAC, 22 Nov 2026",
    notes: "Recorded at Whidbey Island, WA. The original file is a 3-minute loop; this preview uses a seamless excerpt.",
  },
  {
    type: "city",
    src: "/audio/ambient/city.m4a",
    title: "Seamless City Loop",
    author: "qubodup",
    url: "https://freesound.org/people/qubodup/sounds/223093/",
    license: "CC0",
    licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
    obtained: "Freesound HQ preview, transcoded to 64 kb/s mono AAC, 22 Nov 2026",
    notes: "30 s night-city ambience, based on a CC0 window recording by jmbphilmes.",
  },
  {
    type: "garden",
    src: "/audio/ambient/garden.m4a",
    title: "Perfect SongBirds (Seamlessly Loopable)",
    author: "DreamSavvyr",
    url: "https://freesound.org/people/DreamSavvyr/sounds/781115/",
    license: "CC0",
    licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
    obtained: "Freesound HQ preview, transcoded to 64 kb/s mono AAC, 22 Nov 2026",
    notes: "60 s rural Michigan songbirds, crossfaded by the author to loop seamlessly.",
  },
  {
    type: "night",
    src: "/audio/ambient/night.m4a",
    title: "Outdoors_Night_CricketsLoop",
    author: "MrFossy",
    url: "https://freesound.org/people/MrFossy/sounds/521843/",
    license: "CC0",
    licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
    obtained: "Freesound HQ preview, tiled to ~40 s with a short seam crossfade, transcoded to 64 kb/s mono AAC, 22 Nov 2026",
    notes: "The source is a short cricket loop; tiled so the file sits in the 30–60 s budget.",
  },
  {
    type: "river",
    src: "/audio/ambient/river.m4a",
    title: "Relaxing river stream running water seamless loop",
    author: "steaq",
    url: "https://freesound.org/people/steaq/sounds/548767/",
    license: "CC0",
    licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
    obtained: "Freesound HQ preview, tiled to ~40 s with a short seam crossfade, transcoded to 64 kb/s mono AAC, 22 Nov 2026",
    notes: "The source is a 10 s seamless stream loop; tiled to the 30–60 s budget.",
  },
  {
    type: "wilderness",
    src: "/audio/ambient/desert.m4a",
    title: "Looping Gentle Wind Ambience on an Open Desert Plain",
    author: "dhallcomposer",
    url: "https://freesound.org/people/dhallcomposer/sounds/697217/",
    license: "CC0",
    licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
    obtained: "Same encoded file as the desert bed.",
    notes: "Wilderness scenes share the desert wind bed in this first pass.",
  },
];

const SOURCE_BY_TYPE = Object.fromEntries(AMBIENT_SOURCES.map((source) => [source.type, source])) as Record<
  AmbientType,
  AmbientSource
>;

export function ambientSourceFor(type: AmbientType): AmbientSource {
  return SOURCE_BY_TYPE[type];
}

export const AMBIENT_TYPE_LABEL: Record<AmbientType, string> = {
  desert: "desert",
  sea: "sea",
  city: "city",
  garden: "garden",
  night: "night",
  river: "river",
  wilderness: "wilderness",
};

/**
 * Scene-type tags for every Genesis and John scene (plus the bundled Luke Nativity scene).
 * Tags follow the setting of the passage, not the painting palette.
 */
export const SCENE_AMBIENT_TYPE: Record<string, AmbientType> = {
  // Genesis 1–11
  "creation-light": "night",
  "creation-sky-sea-land": "sea",
  "creation-sun-stars-animals": "garden",
  "creation-people": "garden",
  "garden-of-eden": "garden",
  "the-fall": "garden",
  "east-of-eden": "garden",
  "cain-and-abel": "garden",
  "adam-to-noah": "garden",
  "building-the-ark": "wilderness",
  "the-flood": "sea",
  "dove-and-altar": "sea",
  "rainbow-covenant": "garden",
  "noahs-drunkenness": "garden",
  "table-of-nations": "city",
  "tower-of-babel": "city",
  "shem-line": "wilderness",
  // Patriarchs — Canaan and the journeys
  "ur-to-haran": "desert",
  "abram-called": "desert",
  "abram-in-egypt": "desert",
  "abram-lot-separate": "desert",
  "melchizedek-blesses": "desert",
  "covenant-promise": "night",
  "hagar-god-who-sees": "desert",
  "a-new-name": "desert",
  "promise-of-isaac": "desert",
  "visitors-at-the-tent": "desert",
  "the-mob-at-lots-door": "city",
  "lot-flees-sodom": "desert",
  "lot-in-the-cave": "wilderness",
  "abimelech-and-abraham": "desert",
  "the-promised-son": "desert",
  "binding-of-isaac": "wilderness",
  "burial-at-machpelah": "desert",
  "rebekah-at-the-well": "river",
  "rebekah-goes-to-isaac": "desert",
  "abrahams-rest": "desert",
  "two-brothers": "desert",
  "the-promise-renewed": "desert",
  "isaac-and-rebekah-at-gerar": "desert",
  "isaac-and-the-wells": "river",
  "the-stolen-blessing": "desert",
  "jacob-flees": "desert",
  "the-dream-at-bethel": "night",
  "rachel-at-the-well": "river",
  "it-was-leah": "desert",
  "sons-in-paddan-aram": "desert",
  "jacobs-flocks": "desert",
  "jacob-leaves-laban": "desert",
  "covenant-at-mizpah": "desert",
  "jacob-wrestles": "river",
  "brothers-reconcile": "desert",
  "dinah-and-shechem": "city",
  "return-to-bethel": "desert",
  "rachel-and-benjamin": "desert",
  "reuben-and-bilhah": "desert",
  "jacobs-twelve-sons": "desert",
  "esaus-line": "desert",
  "joseph-to-egypt": "desert",
  "judah-and-tamar": "desert",
  // Egypt
  "joseph-and-potiphars-wife": "city",
  "joseph-in-prison": "city",
  "pharaohs-dreams": "city",
  "joseph-over-egypt": "city",
  "brothers-in-egypt": "city",
  "benjamin-goes-down": "desert",
  "the-silver-cup": "city",
  "joseph-reveals-himself": "city",
  "jacob-goes-to-egypt": "desert",
  "jacob-before-pharaoh": "city",
  "ephraim-and-manasseh": "city",
  "jacobs-blessing": "city",
  "joseph-buries-jacob": "desert",
  "meant-for-good": "city",
  // John (and the bundled Luke Nativity scene)
  "word-was-god": "night",
  "shepherds-angels": "night",
  "the-word-became-flesh": "city",
  "the-lamb-of-god": "river",
  "come-and-see": "city",
  "water-into-wine": "city",
  "the-temple-courts": "city",
  "nicodemus-at-night": "night",
  "he-must-increase": "river",
  "the-woman-at-the-well": "river",
  "fields-ripe-for-harvest": "garden",
  "the-officials-son": "city",
  "the-pool-of-bethesda": "city",
  "the-son-gives-life": "city",
  "feeding-the-five-thousand": "garden",
  "walking-on-the-water": "sea",
  "the-bread-of-life": "city",
  "words-of-eternal-life": "city",
  "the-feast-of-tabernacles": "city",
  "rivers-of-living-water": "city",
  "writing-in-the-dust": "city",
  "the-light-of-the-world": "city",
  "the-truth-will-set-you-free": "city",
  "the-man-born-blind": "city",
  "now-i-see": "city",
  "the-good-shepherd": "garden",
  "the-feast-of-dedication": "city",
  "i-am-the-resurrection": "city",
  "lazarus-come-out": "city",
  "the-plot-to-kill-jesus": "city",
  "mary-anoints-jesus": "city",
  "the-triumphal-entry": "city",
  "the-grain-of-wheat": "city",
  "light-has-come": "city",
  "jesus-washes-feet": "city",
  "and-it-was-night": "night",
  "the-way-the-truth-and-the-life": "city",
  "another-advocate": "city",
  "the-true-vine": "garden",
  "grief-turned-to-joy": "city",
  "the-high-priestly-prayer": "city",
  "the-arrest-in-the-garden": "garden",
  "peter-denies-jesus": "city",
  "before-pilate": "city",
  "behold-the-man": "city",
  "the-crucifixion": "city",
  "the-burial": "garden",
  "the-empty-tomb": "garden",
  "my-lord-and-my-god": "city",
  "breakfast-by-the-sea": "sea",
  "feed-my-sheep": "sea",
  // Exodus, Leviticus, and Ruth (books release): Egypt court and brickyards = city, the Nile = river,
  // the wilderness road = desert, Sinai and the camp = wilderness.
  "exodus-israel-in-egypt": "city",
  "exodus-moses-returns-to-egypt": "city",
  "exodus-bricks-without-straw": "city",
  "exodus-i-am-the-lord": "city",
  "exodus-the-family-of-moses-and-aaron": "city",
  "exodus-aaron-before-pharaoh": "city",
  "exodus-the-plague-of-frogs": "city",
  "exodus-gnats-and-flies": "city",
  "exodus-livestock-and-boils": "city",
  "exodus-the-plague-of-hail": "city",
  "exodus-the-plague-of-locusts": "city",
  "exodus-the-final-plague-announced": "city",
  "exodus-the-exodus": "city",
  "exodus-consecrate-the-firstborn": "city",
  "exodus-the-passover-statute": "city",
  "exodus-the-birth-of-moses": "river",
  "exodus-the-nile-turned-to-blood": "river",
  "exodus-moses-flees-to-midian": "desert",
  "exodus-the-burning-bush": "wilderness",
  "exodus-signs-for-moses": "wilderness",
  "exodus-the-plague-of-darkness": "night",
  "exodus-the-passover": "night",
  "exodus-the-pillars-of-cloud-and-fire": "desert",
  "exodus-pursued-to-the-sea": "sea",
  "exodus-through-the-sea": "sea",
  "exodus-the-song-of-the-sea": "sea",
  "exodus-the-waters-of-marah": "desert",
  "exodus-manna-and-quail": "desert",
  "exodus-water-from-the-rock": "desert",
  "exodus-amalek-defeated": "desert",
  "exodus-jethros-counsel": "desert",
  "exodus-at-mount-sinai": "wilderness",
  "exodus-the-ten-commandments": "wilderness",
  "exodus-the-altar-of-earth": "wilderness",
  "exodus-ordinances-for-israel": "wilderness",
  "exodus-laws-of-restitution": "wilderness",
  "exodus-justice-and-the-feasts": "wilderness",
  "exodus-the-covenant-confirmed": "wilderness",
  "exodus-offerings-for-the-sanctuary": "wilderness",
  "exodus-the-tabernacle": "wilderness",
  "exodus-the-altar-and-the-courtyard": "wilderness",
  "exodus-the-ephod-and-breastpiece": "wilderness",
  "exodus-the-robe-and-the-plate": "wilderness",
  "exodus-the-consecration-of-the-priests": "wilderness",
  "exodus-the-daily-offerings": "wilderness",
  "exodus-the-incense-altar-and-the-oil": "wilderness",
  "exodus-bezalel-and-the-sabbath": "wilderness",
  "exodus-the-golden-calf": "wilderness",
  "exodus-moses-breaks-the-tablets": "wilderness",
  "exodus-the-tent-of-meeting": "wilderness",
  "exodus-show-me-your-glory": "wilderness",
  "exodus-the-new-tablets": "wilderness",
  "exodus-the-shining-face-of-moses": "wilderness",
  "exodus-offerings-for-the-tabernacle": "wilderness",
  "exodus-bezalel-and-oholiab": "wilderness",
  "exodus-more-than-enough": "wilderness",
  "exodus-making-the-tabernacle": "wilderness",
  "exodus-the-ark-table-and-lampstand": "wilderness",
  "exodus-the-altar-basin-and-courtyard": "wilderness",
  "exodus-the-holy-garments-made": "wilderness",
  "exodus-the-work-completed": "wilderness",
  "exodus-the-tabernacle-set-up": "wilderness",
  "exodus-the-glory-fills-the-tabernacle": "wilderness",
  "called-from-the-tent": "wilderness",
  "grain-and-fellowship": "wilderness",
  "sin-guilt-and-portions": "wilderness",
  "aaron-is-consecrated": "wilderness",
  "fire-from-the-lord": "wilderness",
  "nadab-and-abihu": "wilderness",
  "clean-and-unclean": "wilderness",
  "the-leper-cleansed": "wilderness",
  "the-day-of-atonement": "wilderness",
  "the-life-is-in-the-blood": "wilderness",
  "be-holy": "wilderness",
  "priests-and-holy-things": "wilderness",
  "the-appointed-feasts": "wilderness",
  "the-blasphemer": "wilderness",
  "the-year-of-jubilee": "wilderness",
  "blessings-and-warnings": "wilderness",
  "to-moab": "desert",
  "ruths-vow": "wilderness",
  "return-to-bethlehem": "city",
  "ruth-gleans": "garden",
  "boazs-kindness": "garden",
  "at-the-threshing-floor": "night",
  "at-the-town-gate": "city",
  "obed-is-born": "city",
};

export function ambientTypeForScene(sceneId: string | undefined | null): AmbientType | null {
  if (!sceneId) return null;
  return SCENE_AMBIENT_TYPE[sceneId] ?? null;
}

export function ambientGain(enabled: boolean, ducked: boolean): number {
  if (!enabled) return 0;
  return ducked ? AMBIENT_DUCKED_GAIN : AMBIENT_BED_GAIN;
}

export function ambientRampSeconds(from: number, to: number): number {
  if (from === to) return 0;
  if (to === 0) return AMBIENT_FADE_SEC;
  if (to < from) return AMBIENT_DUCK_DOWN_SEC;
  if (from === 0) return AMBIENT_FADE_SEC;
  return AMBIENT_DUCK_UP_SEC;
}
