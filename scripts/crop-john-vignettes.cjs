const sharp = require('sharp');
// card id -> [scene painting, horizontal focus 0..1]
const M = {
  'char-john-baptist': ['the-lamb-of-god', 0.76],
  'char-andrew': ['come-and-see', 0.06],
  // char-peter: standalone painting (2026-12-05 distinct fisherman portrait), not a crop
  // char-nathanael: standalone painting (2026-12-05 distinct fig-tree portrait), not a crop
  'char-mary': ['water-into-wine', 0.93],
  'char-nicodemus': ['nicodemus-at-night', 0.27],
  'char-samaritan-woman': ['the-woman-at-the-well', 0.76],
  'char-royal-official': ['the-officials-son', 0.3],
  'moment-the-word-became-flesh': ['the-word-became-flesh', 0.8],
  'moment-the-dove-descends': ['the-lamb-of-god', 0.44],
  'moment-water-to-wine': ['water-into-wine', 0.4],
  'moment-my-fathers-house': ['the-temple-courts', 0.62],
  'moment-he-must-increase': ['he-must-increase', 0.34],
  'moment-fields-ripe': ['fields-ripe-for-harvest', 0.66],
  'moment-your-son-will-live': ['the-officials-son', 0.58],
  'moment-get-up-and-walk': ['the-pool-of-bethesda', 0.4],
  'moment-five-loaves': ['feeding-the-five-thousand', 0.5],
  'moment-it-is-i': ['walking-on-the-water', 0.77],
  'place-cana': ['water-into-wine', 0.5],
  'place-jacobs-well': ['the-woman-at-the-well', 0.42],
  'place-pool-of-bethesda': ['the-pool-of-bethesda', 0.12],
  'place-sea-of-galilee': ['feeding-the-five-thousand', 0.85],
  'journey-judea-to-galilee': ['the-woman-at-the-well', 0.62],
  'promise-the-light-shines': ['the-word-became-flesh', 0.8],
  'promise-god-so-loved': ['nicodemus-at-night', 0.5],
  'promise-living-water': ['the-woman-at-the-well', 0.5],
  'promise-life-from-the-son': ['the-son-gives-life', 0.35],
  'promise-bread-of-life': ['the-bread-of-life', 0.56],
  'promise-words-of-eternal-life': ['words-of-eternal-life', 0.5],
  // John 7–21
  'char-man-born-blind': ['now-i-see', 0.5],
  'char-martha-and-mary': ['i-am-the-resurrection', 0.62],
  'char-lazarus': ['lazarus-come-out', 0.77],
  'char-thomas': ['my-lord-and-my-god', 0.64],
  'char-pilate': ['before-pilate', 0.3],
  'char-mary-magdalene': ['the-empty-tomb', 0.52],
  'char-beloved-disciple': ['the-crucifixion', 0.38],
  'moment-come-and-drink': ['rivers-of-living-water', 0.32],
  'moment-writing-in-the-dust': ['writing-in-the-dust', 0.45],
  'moment-now-i-see': ['the-man-born-blind', 0.45],
  'moment-lazarus-come-out': ['lazarus-come-out', 0.72],
  'moment-the-anointing': ['mary-anoints-jesus', 0.42],
  'moment-palm-branches': ['the-triumphal-entry', 0.6],
  'moment-foot-washing': ['jesus-washes-feet', 0.5],
  'moment-the-rooster-crows': ['peter-denies-jesus', 0.62],
  'moment-it-is-finished': ['the-crucifixion', 0.57],
  'moment-the-empty-tomb': ['the-empty-tomb', 0.82],
  'moment-my-lord-and-my-god': ['my-lord-and-my-god', 0.55],
  'moment-breakfast-by-the-sea': ['breakfast-by-the-sea', 0.38],
  'place-pool-of-siloam': ['now-i-see', 0.7],
  'place-bethany': ['i-am-the-resurrection', 0.48],
  'place-golgotha': ['the-crucifixion', 0.82],
  'place-the-garden-tomb': ['the-burial', 0.43],
  'journey-bethany-to-jerusalem': ['the-triumphal-entry', 0.25],
  'promise-light-of-the-world': ['the-light-of-the-world', 0.12],
  'promise-truth-sets-free': ['the-truth-will-set-you-free', 0.55],
  'promise-good-shepherd': ['the-good-shepherd', 0.45],
  'promise-resurrection-and-life': ['lazarus-come-out', 0.8],
  'promise-the-way': ['the-way-the-truth-and-the-life', 0.4],
  'promise-peace-i-leave': ['another-advocate', 0.47],
  'promise-the-vine': ['the-true-vine', 0.48],
  'promise-that-they-may-be-one': ['the-high-priestly-prayer', 0.25],
  'promise-take-courage': ['grief-turned-to-joy', 0.75],
  'promise-that-you-may-believe': ['my-lord-and-my-god', 0.3],
};
(async () => {
  for (const [id, [scene, fx]] of Object.entries(M)) {
    const img = sharp(`public/art/john-${scene}.jpg`);
    // 1280x720 source -> 5:7 crop of full height (514 wide)
    const w = Math.round(720 * 5 / 7);
    const left = Math.max(0, Math.min(1280 - w, Math.round(fx * 1280 - w / 2)));
    await img.extract({ left, top: 0, width: w, height: 720 }).resize(857, 1200).jpeg({ quality: 84, mozjpeg: true }).toFile(`public/art/vignettes/${id}.jpg`);
  }
  console.log(Object.keys(M).length);
})();
