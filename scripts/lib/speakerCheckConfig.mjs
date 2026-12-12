// Settings and the commented allow-list for the speaker check (scripts/lib/speakerCheck.mjs).
// Read this file before adding an exception. An exception hides a real problem, so give a reason.

// The cast Barry confirmed on Dec 12, 2026: every speaking role uses one of these six voices and no others.
// (Narrator Roger, the LORD Bill, Jesus Bradley, Satan Callum, generic male Will, generic female Bella.)
export const sixVoices = {
  CwhRBWXzGAHq8TQ4Fs17: "Roger (narrator)",
  pqHfZKP75CvOlQylNhV4: "Bill (the LORD)",
  RexqLjNzkCjWogguKyff: "Bradley (Jesus)",
  N2lVS1w4EtoT3dr4eOWO: "Callum (Satan)",
  bIHbv24MWmeRgasZH58o: "Will (generic male)",
  hpp4J3VqNfWAUOO0d1Us: "Bella (generic female)",
};

// Speaker ids that are female or male people. Groups and mixed or unknown speakers are left out on purpose, so they
// are never gender-checked. Barry, Dec 12, 2026: Mary, Elizabeth and Anna use Bella; Zechariah and Simeon use Will.
export const femaleSpeakers = [
  "eve", "sarah", "sarai", "hagar", "rebekah", "rachel", "leah", "tamar", "potiphars_wife", "midwife", "midwives",
  "first_daughter", "jethros_daughters", "zipporah", "miriam", "pharaohs_daughter", "zelophehads_daughters",
  "mary", "elizabeth", "anna", "martha", "mary_magdalene", "mary_of_bethany", "samaritan_woman", "accused_woman",
  "servant_girl", "a_woman", "sisters", "rachel_and_leah",
];
export const maleSpeakers = [
  "aaron", "abimelech", "abraham", "abram", "andrew", "balaam", "balak", "baker", "caiaphas", "cain", "caleb", "cleopas",
  "cupbearer", "eleazar", "ephron", "esau", "hamor", "herod", "hobab", "isaac", "israel", "jacob", "jesus", "child_jesus",
  "jethro", "john", "john_baptist", "john_the_baptist", "joseph", "joshua", "judah", "judas", "korah", "laban", "lamech",
  "lamech_of_cain", "lot", "melchizedek", "moses", "nathanael", "nicodemus", "noah", "pharaoh", "peter", "philip",
  "pilate", "reuben", "satan", "shechem", "simeon", "thomas", "zacchaeus", "zechariah", "the_lord", "centurion",
  "rich_ruler", "synagogue_leader", "blind_man", "gabriel",
];

// Non-human speakers. Barry's rule: animal and non-human lines are read by Roger, so having no voice of their own
// is correct for them and is not flagged as "no-voice".
export const nonHumanReadByRoger = {
  the_donkey: "Balaam's donkey (Numbers 22:28-30): an animal, read by Roger.",
  gabriel: "The angel Gabriel: non-human, read by Roger.",
  angel: "An angel (Luke 2:10-12): non-human, read by Roger.",
  angels: "A host of angels: non-human, read by Roger.",
  the_angels: "The angels (Genesis 19): non-human, read by Roger.",
  demon: "A demon (Luke): non-human, read by Roger.",
  demons: "Demons (Luke): non-human, read by Roger.",
};

// Findings that Barry knows about and has scheduled to be fixed (he said the other books are fixed next week, the
// week of Dec 14, 2026). The test requires each book's finding counts to match this table exactly: a NEW finding
// fails the test, and a fixed one fails it until the count is lowered here. Do not raise a number to hide a new bug.
// "node scripts/speaker-check.mjs --strict" ignores this table (use it as the gate before recording a book).
// Filled in from the first full run on Dec 12, 2026.
export const scheduledBaseline = {
  // Exodus: Moses, Pharaoh and the others have no voice of their own (Roger reads them); Egyptian and Midianite women read by Roger.
  exodus: { "no-voice": 165, "female-speaker-male-voice": 11 },
  // Genesis: patriarchs and matriarchs have no voice in voices.json; Abraham/Abram use Brian, the visitors Jason.
  "genesis-11-25": { "no-voice": 77, "voice-outside-cast": 39, "female-speaker-male-voice": 20 },
  "genesis-26-36": { "no-voice": 153, "female-speaker-male-voice": 27, "voice-outside-cast": 4 },
  "genesis-37-39": { "no-voice": 43, "voice-outside-cast": 12, "female-speaker-male-voice": 13 },
  "genesis-4-10": { "no-voice": 8 },
  "genesis-40-50": { "no-voice": 132, "voice-outside-cast": 5 },
  // John: Peter, Pilate, Martha, Mary Magdalene, John the Baptist and the crowd have their own non-cast voices; the rest are read by Roger.
  john: { "voice-outside-cast": 79, "no-voice": 166, "female-speaker-male-voice": 16 },
  // Luke: the other Luke voices (Pharisee, crowd, Peter, John the Baptist, Pilate, ...) are outside the six; shepherds, disciples,
  // a woman in the crowd and the servant girl (Luke 22) have no voice. Mary, Elizabeth, Anna, Zechariah and Simeon are FIXED
  // (Dec 12, 2026, backup-2026-12-12-luke-mary-voice) and must stay at zero findings (see tests/speaker-check.test.ts).
  luke: { "voice-outside-cast": 103, "no-voice": 48, "female-speaker-male-voice": 2 },
  numbers: { "no-voice": 121 },
};

export default { sixVoices, femaleSpeakers, maleSpeakers, nonHumanReadByRoger, scheduledBaseline };
