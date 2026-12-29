# Image provenance

This note lists every image under `public/art` and the character reference sheets kept at `/workspace/char-refs` (the refs themselves are working files, not shipped in `public/` except where a vignette was cropped from a painted still or a separately generated card portrait).

**Blanket statement:** In this art pass, no image, crop, texture, or element was downloaded from the web, taken from stock or image libraries, copied from another website, or traced from another creator’s work. Painted stills and character sheets were produced with the `GenerateImage` tool from written prompts, using only our own on-box reference images (the live Abram still and later character sheets). Card vignettes are either crops of those stills or separately generated `GenerateImage` portraits that were then cropped to 5:7. Pre-existing SVG placeholders listed below were already in the repository from the initial app upload; they were not restocked or traced in this pass.

No API keys, tokens, or account details are recorded here.

## Style reference (unchanged)

| File | Provenance |
| --- | --- |
| `public/art/genesis-12.jpg` | Already in the repository as the live Abram’s Journey film-still (commit `6a48789`). **Not regenerated or edited in this pass.** Used only as a style and face-lock reference (`reference_image_paths`) when generating later character sheets and scene paintings. |

## Character reference sheets (`/workspace/char-refs`)

All are 16:9 paintings from `GenerateImage`. Faces were locked, where a person appears, to `public/art/genesis-12.jpg` and then to earlier sheets of the same person.

| File | How it was made | References passed to `GenerateImage` |
| --- | --- | --- |
| `abram.jpg` | `GenerateImage` (repainted in this pass to show adult Abram: dark beard streaked with grey, upright, matching the live genesis-12 Abram). | `genesis-12.jpg` |
| `abraham-elder.jpg` | `GenerateImage` (new in this pass): same facial structure as adult Abram, full white beard, deeper lines, slightly stooped. For Binding of Isaac (Gen 21–22). | `abram.jpg`, `genesis-12.jpg` |
| `sarai.jpg` | `GenerateImage`. Derived from the woman on the path in `genesis-12.jpg`. | `genesis-12.jpg` |
| `adam.jpg` | `GenerateImage`. Full-body sheet still uses post-3:7 leaf covering so the Fall scene can stay consistent; the pre-fall *scene* does not use leaf costumes. | `genesis-12.jpg` |
| `eve.jpg` | `GenerateImage`. Same leaf-covering note as Adam. | `genesis-12.jpg` |
| `noah.jpg` | `GenerateImage`. | `genesis-12.jpg` |
| `isaac.jpg` | `GenerateImage`. Youth / early adolescent. | `genesis-12.jpg` |
| `jacob.jpg` | `GenerateImage`. | `genesis-12.jpg` |
| `joseph.jpg` | `GenerateImage`. Long-sleeved banded robe. | `genesis-12.jpg` |

## Genesis scene paintings (`public/art/*.jpg`)

All scene paintings are 16:9, resized to 1280×720 and saved as JPEG. Each was produced by `GenerateImage` from a written prompt in the film-still style, then compressed. `genesis-12.jpg` is listed above and was not remade.

| File | Scene id | How it was made | References passed to `GenerateImage` | Notes |
| --- | --- | --- | --- | --- |
| `creation-light.jpg` | `creation-light` | `GenerateImage` | `genesis-12.jpg` | First-pass painting, kept. |
| `creation-land.jpg` | `creation-sky-sea-land` | `GenerateImage` | `genesis-12.jpg` | First-pass painting, kept. |
| `creation-animals.jpg` | `creation-sun-stars-animals` | `GenerateImage` | `genesis-12.jpg` | First-pass painting, kept. |
| `creation-people.jpg` | `creation-people` | `GenerateImage` (repaint v2, 2026-11-21) | `adam.jpg`, `eve.jpg`, `genesis-12.jpg` | Pre-fall (Gen 2:25) silhouette pass: two tiny backlit figures walk hand in hand toward an Eden sunrise, modest through distance and solid silhouette (no readable cloth, no 3:7 leaves, no 3:21 skins). Chosen candidate A over closer framings that drifted into robe-shaped outlines. Replaces the 2026-11-21 cloth-from-behind painting. Approved for production 2026-11-21 1:02 AM CT. |
| `the-fall.jpg` | `the-fall` | `GenerateImage` | `adam.jpg`, `eve.jpg`, `genesis-12.jpg` | Satan depicted as a serpent (animal form). Leaf coverings after 3:7 as required. First-pass painting, kept. |
| `the-flood.jpg` | `the-flood` | `GenerateImage` (repaint) | `genesis-12.jpg` | Long, low, box-like wooden vessel that dominates the frame; roof and a single closed side door; no people visible. |
| `tower-of-babel.jpg` | `tower-of-babel` | `GenerateImage` | `genesis-12.jpg` | First-pass painting, kept. |
| `covenant-promise.jpg` | `covenant-promise` | `GenerateImage` (repaint) | `abram.jpg`, `genesis-12.jpg` | Adult Abram (grey-streaked dark beard). The LORD shown only as light/cloud, no human figure. |
| `binding-of-isaac.jpg` | `binding-of-isaac` | `GenerateImage` (repaint) | `abraham-elder.jpg`, `isaac.jpg`, `genesis-12.jpg` | Elder Abraham; Isaac as a youth; ram in a thicket; no graphic violence. |
| `jacob-wrestles.jpg` | `jacob-wrestles` | `GenerateImage` | `jacob.jpg`, `genesis-12.jpg` | The wrestler is a man; face may be in shadow; no wings or halo. First-pass painting, kept. |
| `joseph-to-egypt.jpg` | `joseph-to-egypt` | `GenerateImage` (repaint) | `joseph.jpg`, `genesis-12.jpg` | The trader is a younger/middle-aged Ishmaelite or Midianite merchant with a shorter dark beard and a striped red-ochre headcloth — not Abram-like. |

## Pre-existing SVG placeholders (not film-stills)

These files were already in the repository from the initial app upload (20 Nov 2026). They were not generated, downloaded, or traced in this art pass. The painted Genesis scenes use the JPEG paintings above, not the creation SVGs. The John and Luke scenes still use their original SVGs.

- `public/art/coming-soon.svg`
- `public/art/creation-light.svg`
- `public/art/creation-land.svg`
- `public/art/creation-animals.svg`
- `public/art/creation-people.svg`
- `public/art/john-word.svg`
- `public/art/shepherds.svg`

## Collection vignettes (`public/art/vignettes/`)

Card fronts are 5:7 (about 856×1200). None were downloaded from the web. Two methods were used, both on-box:

1. **Crops** of `public/art/genesis-12.jpg` or of the painted scene sources under `/workspace/painted-scenes/*-src.jpg`.
2. **`GenerateImage` portraits** at 3:4, then cropped to 5:7, with the same film-still style refs (`/workspace/char-refs/<id>.jpg` when a person is shown, plus `genesis-12.jpg` and the matching scene source).

### Crops of `genesis-12.jpg`

| File | Focus in the source still |
| --- | --- |
| `char-abram.jpg` | ~ (0.20, 0.50) — **superseded** by a distinct `GenerateImage` vignette (see follow-up below) |
| `char-sarai.jpg` | ~ (0.40, 0.46) — **superseded** by a distinct `GenerateImage` vignette (see follow-up below) |
| `char-lot.jpg` | ~ (0.56, 0.46) — **superseded** by a distinct `GenerateImage` vignette (see follow-up below) |
| `place-haran-to-canaan.jpg` | ~ (0.50, 0.62) — also used as the front for the renamed `journey-haran-to-canaan` card |
| `promise-bless-all-families.jpg` | ~ (0.78, 0.32) |

### Crops of painted scene stills

First cropped by the cards-preview worker from the first-pass scene sources. Seven were **recropped in this pass** from the new repaint sources so the collection matches the updated paintings.

| File | Source still | Recropped after repaint? |
| --- | --- | --- |
| `moment-in-the-beginning.jpg` | `creation-light-src.jpg` | no |
| `moment-let-there-be-light.jpg` | `creation-light-src.jpg` | no |
| `place-sky-sea-land.jpg` | `creation-land-src.jpg` | no |
| `moment-plants-and-trees.jpg` | `creation-land-src.jpg` | no |
| `moment-sun-moon-stars.jpg` | `creation-animals-src.jpg` | no |
| `moment-living-creatures.jpg` | `creation-animals-src.jpg` | no |
| `promise-in-gods-image.jpg` | `creation-people-v2` (candidate A, `/workspace/creation-repaint-refs/creation-people-v2-src.jpg`) | **yes** (recropped again 2026-11-21 for the silhouette still) |
| `moment-the-serpent-speaks.jpg` | `the-fall-src.jpg` | no |
| `moment-garments-of-skin.jpg` | `the-fall-src.jpg` | no |
| `moment-the-flood.jpg` | `the-flood-repaint-src.jpg` | **yes** |
| `promise-rainbow.jpg` | `the-flood-repaint-src.jpg` | **yes** (sky-side crop; may not clearly show a rainbow) |
| `place-babel.jpg` | `tower-of-babel-src.jpg` | no |
| `promise-covenant-with-abram.jpg` | `covenant-promise-repaint-src.jpg` | **yes** |
| `moment-god-provides.jpg` | `binding-of-isaac-repaint-src.jpg` | **yes** |
| `moment-jacob-wrestles.jpg` | `jacob-wrestles-src.jpg` | no |
| `moment-joseph-to-egypt.jpg` | `joseph-to-egypt-repaint-src.jpg` | **yes** |
| `promise-meant-for-good.jpg` | `joseph-to-egypt-repaint-src.jpg` | **yes** |

### `GenerateImage` card portraits (then cropped to 5:7)

| File | References passed | Prompt summary |
| --- | --- | --- |
| `char-adam.jpg` | `char-refs/adam.jpg`, `genesis-12.jpg`, `creation-people-src.jpg` | Same man, first garden; modest covering; no nudity. |
| `char-eve.jpg` | `char-refs/eve.jpg`, `genesis-12.jpg`, `creation-people-src.jpg` | Same woman, modest full-length robe in the first garden; no nudity. |
| `char-noah.jpg` | `char-refs/noah.jpg`, `genesis-12.jpg`, `the-flood-src.jpg` | Earlier portrait had a second figure on the ark deck; **superseded** by a regenerated vignette with the extra figure removed (see follow-up below). |
| `char-isaac.jpg` | `char-refs/isaac.jpg`, `genesis-12.jpg`, `binding-of-isaac-src.jpg` | Same youth, modest tunic, wood and ram; no violence. |
| `char-jacob.jpg` | `char-refs/jacob.jpg`, `genesis-12.jpg`, `jacob-wrestles-src.jpg` | Same man at a night stream; no wings or halo. |
| `char-joseph.jpg` | `char-refs/joseph.jpg`, `genesis-12.jpg`, `joseph-to-egypt-src.jpg` | Same man in the banded robe on a caravan road. |
| `char-the_lord.jpg` | `genesis-12.jpg`, `creation-light-src.jpg` (no character face) | Light and cloud only; no human figure. |
| `char-satan.jpg` | `genesis-12.jpg`, `the-fall-src.jpg` | A living serpent in a tree; no horns, pitchfork, or humanoid devil. |

Five character fronts (narrator, Terah, Rebekah, Esau, Pharaoh) later received distinct `GenerateImage` vignettes; they are no longer “Art coming” placeholders. See the follow-up below.

## What this document does not cover

- Audio, map tiles, and fonts are outside this art pass.
- The rejected flat-vector / cartoon character set and `/characters` page (`vector-experiment`) are **not** in this build and are not listed here.

---

## Follow-up: distinct character vignettes (21 Nov 2026, America/Chicago)

Brought in from `/tmp/cards-preview` branch `cards-preview`:

- `9debf12021d24488cbbb50bc0845f42481c32db2` — distinct film-still vignettes for Genesis character cards
- `c2b2d740df39869765445959214bfa4e44cde7bc` — collection test expects a photo front for every Genesis character card

Journey-type commit `97a3ab8` was already in this branch.

**Reconciliation with this branch’s repaint recrops:** the new distinct vignettes were preferred for Abram, Sarai, Lot, and Noah, and the five new character fronts (Terah, Rebekah, Esau, Pharaoh, narrator) were added. Six story-card recrops from the painted scene repaints were **kept**: `moment-the-flood.jpg`, `promise-rainbow.jpg`, `promise-covenant-with-abram.jpg`, `moment-god-provides.jpg`, `moment-joseph-to-egypt.jpg`, `promise-meant-for-good.jpg`. `promise-in-gods-image.jpg` was later recropped again from the approved creation-people silhouette still (see below).

Text below is adapted from `/tmp/cards-preview/READY.txt` for that follow-up. No web downloads. No secrets.

### What changed

Abram, Sarai, and Lot no longer share `genesis-12.jpg` crops. Each has a distinct painted film-still vignette. Noah’s ark no longer has an extra figure. New 5:7 fronts were added for Terah, Rebekah, Esau, Pharaoh, and the narrator (Roger, a modern guide). `FRONT_STILLS` in `src/lib/cards.ts` now maps all sixteen character ids. All art was generated with `GenerateImage` from face-lock refs under `/workspace/char-refs/` plus the Abram-journey style still (`/workspace/genesis-12-style-ref.jpg`). `abraham-elder.jpg` was not used for Abram; the Abram ref was `/workspace/char-refs/abram.jpg` only.

Coming-soon characters (Terah, Rebekah, Esau, Pharaoh — and Noah, whose scene is still coming-soon) stay face-down silhouettes until those scenes are built and completed. The vignette files are in place for that later unlock. In `?demo=unlock-some` the visible new fronts include Narrator, Abram, Sarai, and Lot.

### Files

- `public/art/vignettes/char-abram.jpg` (replaced)
- `public/art/vignettes/char-sarai.jpg` (replaced)
- `public/art/vignettes/char-lot.jpg` (replaced)
- `public/art/vignettes/char-noah.jpg` (replaced)
- `public/art/vignettes/char-terah.jpg` (new)
- `public/art/vignettes/char-rebekah.jpg` (new)
- `public/art/vignettes/char-esau.jpg` (new)
- `public/art/vignettes/char-pharaoh.jpg` (new)
- `public/art/vignettes/char-narrator.jpg` (new)
- `src/lib/cards.ts` (`FRONT_STILLS` entries)
- `tests/collection.test.ts` (every Genesis character card has an on-disk 5:7 JPEG)

### Face-lock refs created in that pass (`/workspace/char-refs/`)

| File | Notes |
| --- | --- |
| `lot.jpg` | Nephew of Abram, ~40s, short dark beard, ochre mantle |
| `terah.jpg` | Older than Abram, white/silver beard, staff, Ur/Haran dress |
| `rebekah.jpg` | Young woman, modest sage dress, head cloth, water jar |
| `esau.jpg` | Ruddy, reddish hair and beard, hairy arms, bow, short tunic |
| `pharaoh.jpg` | Nemes, gold collar, linen kilt, clean-shaven |
| `narrator.jpg` | Modern navy blazer, trousers, shoes; short hair grey at temples; tidy modern beard. Roger is a present-day guide, not a biblical figure. |

### Scene vignettes (generated 3:4, cropped to 5:7 / 857×1200)

| File | References passed | Prompt summary |
| --- | --- | --- |
| `char-abram.jpg` | `char-refs/abram.jpg`, `genesis-12-style-ref.jpg` | About 75, upright, dark beard streaked grey, alone on a ridge at dusk. Distinct from the previous genesis-12 crop. Not `abraham-elder.jpg`. |
| `char-sarai.jpg` | `char-refs/sarai.jpg`, `genesis-12-style-ref.jpg` | Modest dress, adult darker hair, tent at dusk, her own scene. |
| `char-lot.jpg` | `char-refs/lot.jpg`, `genesis-12-style-ref.jpg` | Lot on a rise over the Jordan plain, river, distant city on the horizon. |
| `char-noah.jpg` | `char-refs/noah.jpg`, `genesis-12-style-ref.jpg` | Noah on the shore, empty ark behind him; extra figure removed. |
| `char-terah.jpg` | `char-refs/terah.jpg`, `genesis-12-style-ref.jpg` | Elderly Terah on a dusty street of Ur/Haran, ziggurat and oil lamps. |
| `char-rebekah.jpg` | `char-refs/rebekah.jpg`, `genesis-12-style-ref.jpg` | Rebekah at a stone well with a water jar, modest sage dress (Gen 24). |
| `char-esau.jpg` | `char-refs/esau.jpg`, `genesis-12-style-ref.jpg` | Esau on a hunting hill with a bow, ruddy and hairy, modest tunic (Gen 25). |
| `char-pharaoh.jpg` | `char-refs/pharaoh.jpg`, `genesis-12-style-ref.jpg` | Egyptian court colonnade, river glimpse, nemes, collar, linen kilt. Period-accurate bare chest (court dress), not sexualized. |
| `char-narrator.jpg` | `char-refs/narrator.jpg` | Warm present-day study, open book, blazer and trousers; clearly modern. |

A first Abram `GenerateImage` pass produced a studio reference sheet that was discarded and is not a card front. It was not shipped.

### Known gaps that remain

- Terah, Rebekah, Esau, and Pharaoh fronts exist but stay silhouetted because those cards are comingSoon (no built first-appearance scene yet). Rebekah and Pharaoh also have `sceneId` null.
- `promise-rainbow.jpg` may still not clearly show a rainbow.
- Long card backs can still feel tight on the 5:7 face.
- The rejected flat-vector / cartoon character set and `/characters` page are still not in this build.

## 2026-11-21 creation-people silhouette repaint

Brought in from `/tmp/creation-repaint` branch `creation-people-v2`, commit `9376006c90bb4cd68a41f07baff03b32967e820b`. Barry approved this still for production at 1:02 AM CT (America/Chicago). The earlier cloth-from-behind painting and its vignette recrop were replaced.

Barry asked to redo Genesis 2:25 closer to before-the-fall innocence without clothing or leaf coverings, with modesty from composition. After he chose the silhouette direction, three framings were generated with `GenerateImage` (plus a few retries). None of the prompts were blocked.

| Candidate | Framing | Kept? |
| --- | --- | --- |
| A | Tiny distant backlit silhouettes walking hand in hand toward the sunrise in a vast Eden of river, olives, and wildflowers. | **Yes** — installed as `public/art/creation-people.jpg`. Clothing is unreadable at this scale; no leaves. |
| B / B2 | Mid-distance meadow, figures against the sun. | No. First B painted visible robes; B2 is a true silhouette but still reads as long coats. |
| C | Closer river-bank silhouettes, hand in hand. | No. Clear tunic and skirt hems. |
| D, A2 | Further retries of river-path and of A. | No. D has obvious robes; A2 is a near-duplicate of A with a hotter, less teal sky. |

`public/art/vignettes/promise-in-gods-image.jpg` was recropped 5:7 from candidate A (vertical slice centered on the two silhouettes). Contact sheet: `/workspace/creation-people-candidates.png`. Source still: `/workspace/creation-repaint-refs/creation-people-v2-src.jpg`.

## 2026-11-21 v1 scene stills: Garden of Eden, East of Eden

Generated with `GenerateImage` using `/workspace/genesis-12-style-ref.jpg` and the existing `the-fall.jpg` still as style/character references (painted film-still, parchment / muted teal / sage / rust / gold). Private preview only; not approved for production yet.

- `public/art/garden-of-eden.jpg` replaced the earlier still, which was a near-duplicate of `creation-people.jpg`. New still: the garden river, the tree of life (gold fruit) and the tree of knowledge (red fruit), and the man before the fall naming the animals, shown from the waist up behind ferns (no clothing before the fall, modest by framing). The LORD appears only as a beam of light. A robed alternate is at `/workspace/v1scenes-art-garden-alt-robed.jpg`.
- `public/art/east-of-eden.jpg` replaced the earlier still (winged men beside a stone city wall). New still: the man and woman in skin garments walking east, two guardian cherubim of fire and light, and the flaming sword at the garden's edge. A rejected first try painted cupid-like cherubs.
- `public/art/the-fall.jpg` kept as is (leaf garments, serpent in the tree).

## 2026-11-21 Genesis 4–10 scenes and cards

Generated with `GenerateImage` in the mandatory painted film-still style, using `/workspace/genesis-12-style-ref.jpg` as the style reference (plus `/workspace/char-refs/noah.jpg` for Noah, and the new Cain and Abel and rainbow stills for continuity). Realistic adult proportions, draped wool clothing, receding hills, warm-to-cool dusk, parchment / muted teal / sage / rust / gold. The LORD appears only as light. No violence is shown. Sources are kept in `/workspace/gen4-10-refs/`.

Scene stills (16:9, 1280×720 JPEG):

| File | Scene | Notes |
| --- | --- | --- |
| `public/art/cain-and-abel.jpg` | Genesis 4 | Two fieldstone altars: Abel kneeling with a lamb, his smoke rising into a beam of light; Cain standing by his grain offering, troubled. Non-graphic (no violence, no weapons). |
| `public/art/building-the-ark.jpg` | Genesis 6 | Noah with a planed beam, the unfinished ark on scaffolding, three sons working. First try had four younger men; it was edited to remove the extra worker (rejected sources: `building-the-ark-v1-rejected-four-men.jpg`, `building-the-ark-v2-rejected.jpg`). |
| `public/art/the-flood.jpg` | Genesis 7 | **Kept.** Existing repaint (ark on storm waves under a break of light). Checked against the genesis-12 reference and the v1 stills: same painted realism and light; no people, so the proportion rules do not apply. |
| `public/art/dove-and-altar.jpg` | Genesis 8 | Ark on the mountain, Noah at a stone altar as the dove returns with an olive leaf; family and animals on new grass. |
| `public/art/rainbow-covenant.jpg` | Genesis 9:1-17 | Noah, his wife, three sons and their wives (eight people) under the rainbow; ark on a far slope. |

Diagram images (not paintings), built by `scripts/build-gen5-gen10-svg.py` in the Emmaus palette:

- `public/art/adam-to-noah.svg` — Genesis 5 family tree, ages from the BSB text (`src/data/genesis-5-family-tree.json`). Superseded as the scene image by the painting `public/art/adam-to-noah.jpg` (Adam and Noah facing each other across eight generations; Enoch marked by a gentle shaft of light from above). The family-tree list still renders under the scene.
- `public/art/table-of-nations.svg` — Genesis 10 regions of Japheth, Ham, and Shem (`src/data/genesis-10-nations.json`). Coastlines from Natural Earth 1:50m land and lakes (public domain).

Card fronts (5:7, 857×1200 JPEG), all under `public/art/vignettes/`:

| File | Method |
| --- | --- |
| `char-cain.jpg` | Own `GenerateImage` portrait (Cain as a farmer holding grain and a bowl of produce), 3:4 cropped to 5:7. Style refs: genesis-12.jpg, cain-and-abel.jpg, char-abel.jpg. No violence or blood. |
| `char-abel.jpg` | Own `GenerateImage` portrait (Abel holding a lamb), 3:4 cropped to 5:7. |
| `moment-the-two-offerings.jpg` | Recrop of `cain-and-abel.jpg` (both altars). |
| `moment-the-mark-of-cain.jpg` | Own `GenerateImage`: Cain walking east alone under a darkening sky, a single ray of light on him. |
| `moment-enoch-walked-with-god.jpg` | Own `GenerateImage`: Enoch on a hill path beside a column of light. |
| `place-the-ark.jpg` | Recrop of `building-the-ark.jpg`. |
| `moment-two-by-two.jpg` | Own `GenerateImage`: pairs of animals walking up the ramp into the ark. |
| `moment-the-dove-and-olive-leaf.jpg` | Recrop of `dove-and-altar.jpg` (Noah and the dove). |
| `promise-rainbow.jpg` | **Replaced.** Recrop of `rainbow-covenant.jpg`; the old sky crop of the flood still did not clearly show a rainbow. |
| `place-the-nations.jpg` | Own `GenerateImage`: families with flocks and camels setting out on diverging paths. |

`char-noah.jpg` and `moment-the-flood.jpg` were kept as they were (already painted film-still fronts); those cards were only waiting for their scenes to be built.


## Genesis 11–25 (Abraham arc private preview)

New 16:9 paintings from `GenerateImage` in the painted film-still style of `public/art/genesis-12.jpg` (parchment / muted teal / sage / rust / gold). Faces locked, where a known person appears, to `/workspace/char-refs/` plus the Genesis 12 style still. Sources kept in `/workspace/gen11-25-refs/src/`. Resized to 1280×720 JPEG. The LORD appears only as light or cloud. No graphic violence, no nudity, no seduction imagery.

Existing paintings reused and not regenerated: `tower-of-babel.jpg`, `genesis-12.jpg`, `covenant-promise.jpg`, `binding-of-isaac.jpg`.

| File | Scene | Notes |
| --- | --- | --- |
| `public/art/shem-line.svg` | `shem-line` | Original family-tree thumbnail, now superseded. |
| `public/art/shem-line.jpg` | `shem-line` | Painting: Shem talking with his descendants on a river road, young Abram in front, Ur behind. |
| `public/art/ur-to-haran.jpg` | `ur-to-haran` | Terah, Abram, and Sarai leave a ziggurat city with a caravan. |
| `public/art/abram-in-egypt.jpg` | `abram-in-egypt` | Abram and Sarai walk out of Egypt; distant pylons and river. Modest, no seizure imagery. |
| `public/art/abram-lot-separate.jpg` | `abram-lot-separate` | Abram offers Lot first choice on a ridge; two camps below. |
| `public/art/melchizedek-blesses.jpg` | `melchizedek-blesses` | Melchizedek blesses Abram with bread and a cup; no battle gore. |
| `public/art/hagar-god-who-sees.jpg` | `hagar-god-who-sees` | Hagar at a desert spring; the LORD as a column of light only. |
| `public/art/a-new-name.jpg` | `a-new-name` | Abraham under the stars; the LORD as a luminous cloud. No circumcision imagery. |
| `public/art/promise-of-isaac.jpg` | `promise-of-isaac` | Abraham and Sarah hear the promise; the LORD as light in a cloud. |
| `public/art/visitors-at-the-tent.jpg` | `visitors-at-the-tent` | Abraham hosts three ordinary travelers; Sarah at the tent door. |
| `public/art/lot-flees-sodom.jpg` | `lot-flees-sodom` | The family walks away at dawn; a distant city and a column of smoke. No close destruction, no assault. |
| `public/art/the-promised-son.jpg` | `the-promised-son` | Sarah holds a fully wrapped infant; Abraham looks on with joy. |
| `public/art/burial-at-machpelah.jpg` | `burial-at-machpelah` | Elder Abraham before the cave in a field of olives; no body shown. |
| `public/art/rebekah-at-the-well.jpg` | `rebekah-at-the-well` | Rebekah pours water for the servant's camels. |
| `public/art/rebekah-goes-to-isaac.jpg` | `rebekah-goes-to-isaac` | Isaac meets Rebekah in the evening field; space remains between them. |
| `public/art/abrahams-rest.jpg` | `abrahams-rest` | Two sons stand at the cave of Machpelah; no body shown. |
| `public/art/two-brothers.jpg` | `two-brothers` | Jacob and Esau at a pot of stew. |

New 5:7 card vignettes cropped from those paintings: `moment-lot-chooses.jpg`, `moment-bread-and-wine.jpg`, `char-hagar.jpg`, `moment-the-god-who-sees.jpg`, `promise-a-new-name.jpg`, `moment-sarah-laughs.jpg`, `moment-lot-flees.jpg`, `moment-the-birthright.jpg`. Existing vignettes for activated coming-soon cards were already in the repository (`place-babel`, `char-terah`, `promise-covenant-with-abram`, `char-isaac`, `moment-god-provides`, `char-rebekah`, `char-esau`).

## Genesis 26–36 (Jacob arc, private preview)

New painted film stills follow the Genesis 12 Abram scene style: warm clay light, dusk or late-day atmosphere, and no invented faces for the LORD. The LORD appears only as light or cloud. Character likenesses follow `/workspace/char-refs/` (Jacob, Esau, Isaac, Rebekah) plus new Laban and Rachel stills cropped for this arc.

| File | Scene | Notes |
| --- | --- | --- |
| `public/art/the-promise-renewed.jpg` | `the-promise-renewed` | Isaac in a Beersheba field; the LORD as a column of warm light, never a figure. |
| `public/art/isaac-and-the-wells.jpg` | `isaac-and-the-wells` | Isaac's servants at a stone well in the dry south; no confrontation posed as violence. |
| `public/art/the-stolen-blessing.jpg` | `the-stolen-blessing` | A modest indoor blessing; Isaac's age is treated gently, with no mockery of blindness. |
| `public/art/jacob-flees.jpg` | `jacob-flees` | Jacob leaves home at dusk with a staff and pack; no pursuit scene. |
| `public/art/the-dream-at-bethel.jpg` | `the-dream-at-bethel` | A ladder (or stair) of light, with angels on it; the LORD only as light or cloud at the top, never a human figure. |
| `public/art/rachel-at-the-well.jpg` | `rachel-at-the-well` | Jacob and Rachel at the well, an echo of Rebekah; no wedding-night art. |
| `public/art/sons-in-paddan-aram.jpg` | `sons-in-paddan-aram` | A modest family camp with one adult Jacob; not the twelve-son tree (that waits for Genesis 35). |
| `public/art/jacobs-flocks.jpg` | `jacobs-flocks` | Speckled flocks in the hills; a story of work and provision. |
| `public/art/jacob-leaves-laban.jpg` | `jacob-leaves-laban` | The household sets out from Paddan-Aram; household gods are not illustrated. |
| `public/art/covenant-at-mizpah.jpg` | `covenant-at-mizpah` | A stone heap between Jacob and Laban; 31:35 is left in the text, not in the picture. |
| `public/art/jacob-wrestles.jpg` | `jacob-wrestles` | **Existing art, reused.** Jacob wrestles a man whose face is largely hidden, in a river at night; fully clothed; no wings or halo. The wrestler stays ambiguous. |
| `public/art/brothers-reconcile.jpg` | `brothers-reconcile` | Jacob and Esau embrace in the open country. |
| `public/art/return-to-bethel.jpg` | `return-to-bethel` | An altar under a sky of light at Bethel; the LORD as light or cloud. |
| `public/art/rachel-and-benjamin.jpg` | `rachel-and-benjamin` | A modest memorial pillar on the way to Ephrath; no labor or body is shown. |
| `public/art/jacobs-twelve-sons.svg` | `jacobs-twelve-sons` | Original family-tree thumbnail, now superseded. |
| `public/art/jacobs-twelve-sons.jpg` | `jacobs-twelve-sons` | Painting: Jacob with his twelve sons in four groups by mother (Leah six, Rachel two, Bilhah two, Zilpah two). |
| `public/art/esaus-line.svg` | `esaus-line` | Original family-tree thumbnail, now superseded. |
| `public/art/esaus-line.jpg` | `esaus-line` | Painting: Esau with his five sons (Eliphaz, Reuel, Jeush, Jalam, Korah) in the red hills of Edom. |

New 5:7 card vignettes: `char-laban.jpg`, `char-rachel.jpg`, `char-leah.jpg`, `moment-the-wells.jpg`, `moment-the-blessing.jpg`, `moment-jacobs-ladder.jpg`, `place-bethel.jpg`, `moment-wrestling-at-peniel.jpg` (a crop of the existing wrestling painting), `promise-israel.jpg`, `moment-brothers-reconcile.jpg`. The existing `char-jacob.jpg` vignette is reused. The leftover `moment-jacob-wrestles` card stays coming-soon in data and aliases to `moment-wrestling-at-peniel`.



## Honest-preview pass (21 Nov 2026, evening CT)

Adult-first art direction: honest, never gory, never sexually explicit. Biblical text is unchanged (official BSB, word-for-word). The LORD appears only as light, cloud, or voice; Satan only as a serpent. Character sheets and 16:9 film-stills were produced with `GenerateImage` from written prompts, using `genesis-12.jpg` as the style reference and face-locked sheets under `/workspace/char-refs`. Stills were resized to 1280×720 JPEG. New card vignettes are 5:7 (856×1200) crops of those stills or of the new character sheets. No image was downloaded from the web, taken from stock, or traced from another creator’s work.

### New character sheets (`/workspace/char-refs`)

| File | How it was made | References |
| --- | --- | --- |
| `abimelech.jpg` | `GenerateImage`. Bronze circlet, terracotta cloak. | `genesis-12.jpg` |
| `judah.jpg` | `GenerateImage`. Rust cloak, younger bearded adult. | `genesis-12.jpg` |
| `tamar.jpg` | `GenerateImage`. Cream veil, dusty rose robe, modest. | `genesis-12.jpg` |
| `potiphars-wife.jpg` | `GenerateImage`. Egyptian court dress, high neckline, shawl, modest. | `genesis-12.jpg` |
| `dinah.jpg` | `GenerateImage`. Young adult woman (not a child), sage robe, grief. | `genesis-12.jpg` |
| `shechem.jpg` | `GenerateImage`. Teal cloak. | `genesis-12.jpg` |
| `reuben.jpg` | `GenerateImage`. Green-brown cloak. | `genesis-12.jpg` |
| `bilhah.jpg` | `GenerateImage`. Muted work robe, modest. | `genesis-12.jpg` |

Lot’s daughters were not given new sheets; the cave still shows Lot alone.

### New and redone scene paintings (`public/art/*.jpg`)

| File | Scene id | How it was made | Notes |
| --- | --- | --- | --- |
| `noahs-drunkenness.jpg` | `noahs-drunkenness` | `GenerateImage` v2 | Sons walk backward with a cloak, faces averted. Noah clothed. v1 discarded (modern pallet bed). |
| `the-mob-at-lots-door.jpg` | `the-mob-at-lots-door` | `GenerateImage` | Crowd at the door at night, Lot pleading, blinding light. Nothing sexual. |
| `lot-in-the-cave.jpg` | `lot-in-the-cave` | `GenerateImage` | Dark cave, wine jars, Lot alone and sorrowful. Implication only. |
| `abimelech-and-abraham.jpg` | `abimelech-and-abraham` | `GenerateImage` | Abimelech confronting Abraham; Sarah’s return. |
| `isaac-and-rebekah-at-gerar.jpg` | `isaac-and-rebekah-at-gerar` | `GenerateImage` v2 | Adult Isaac and Rebekah, modest shoulder embrace, Abimelech at a window. v1 discarded (Isaac rendered as a child). |
| `dinah-and-shechem.jpg` | `dinah-and-shechem` | `GenerateImage` | Dinah’s grief, brothers with lowered swords, a ruined city. Honest, not gory; nothing sexual. |
| `reuben-and-bilhah.jpg` | `reuben-and-bilhah` | `GenerateImage` | Somber still of Jacob hearing the news. No explicit image of 35:22. A hanging lamp is slightly anachronistic. |
| `it-was-leah.jpg` | `it-was-leah` | `GenerateImage` | Morning reveal; Jacob confronts Laban. All clothed; no bed as the subject. |
| `judah-and-tamar.jpg` | `judah-and-tamar` | `GenerateImage` | Tamar veiled by the road; Judah offers seal, cord, and staff. Implication only. |
| `joseph-and-potiphars-wife.jpg` | `joseph-and-potiphars-wife` | `GenerateImage` | She grabs the cloak as Joseph flees. Tense, not sexually explicit. A modest open collar on Joseph. |
| `cain-and-abel.jpg` | `cain-and-abel` | `GenerateImage` redo | The strike in the field; no blood or gore. |
| `binding-of-isaac.jpg` | `binding-of-isaac` | `GenerateImage` redo | Knife raised, Isaac bound and clothed, the angel as a column of light (not a human figure). |
| `lot-flees-sodom.jpg` | `lot-flees-sodom` | `GenerateImage` v2 | Fire and brimstone on a distant city; Lot’s wife a salt pillar; Lot and two adult daughters fleeing. v1 discarded (extra child / group walking toward the fire). |
| `abram-in-egypt.jpg` | `abram-in-egypt` | `GenerateImage` redo | Officials leading Sarai toward the palace; Abram watching. Abram’s face reads older than the usual Abram sheet. |
| `hagar-god-who-sees.jpg` | `hagar-god-who-sees` | `GenerateImage` v2 | Pregnant Hagar, modest, and Sarai’s contempt; Abram uneasy in the background. v1 discarded (generator painted Sarai as the pregnant woman). |
| `burial-at-machpelah.jpg` | `burial-at-machpelah` | `GenerateImage` redo | Abraham mourning beside Sarah’s shrouded, dignified body. |
| `rachel-and-benjamin.jpg` | `rachel-and-benjamin` | `GenerateImage` redo | Midwife and a wrapped infant on the road; Rachel fully clothed. Softened from peak labor to the moment after birth; not graphic. |
| `sons-in-paddan-aram.jpg` | `sons-in-paddan-aram` | `GenerateImage` redo | Rachel/Leah rivalry and mandrakes; maidservants and children, not sexual. Maidservants’ aprons are slightly anachronistic. |
| `the-stolen-blessing.jpg` | `the-stolen-blessing` | `GenerateImage` redo | Jacob in borrowed clothes and goatskins, deceiving blind Isaac; Rebekah listening. The bowl oddly contains a flame, not stew. |
| `jacob-wrestles.jpg` | `jacob-wrestles` | `GenerateImage` v2 | A flesh-and-blood man, face turned away, with mysterious light around the struggle. v1 discarded (a translucent glowing human figure, too close to depicting the LORD as a person). The wrestler remains a man; the light hints at the theophany of 32:28-30 without painting God as a person. |

`joseph-to-egypt.jpg` was already in the repository and is now used for the built Genesis 37 scene. It was not repainted in this pass.

## Genesis 40–50 (Joseph in Egypt, private preview, 21 Nov 2026 evening CT)

Adult-first art direction continues: honest, never gory, never sexually explicit. Official BSB text is unchanged. God appears only as light, cloud, or voice. Character sheets were produced first with `GenerateImage`, then thirteen 16:9 film-stills in the `genesis-12.jpg` style, resized to 1280×720 JPEG. New card vignettes are 5:7 (857×1200) crops of those stills or of the new character sheets. No image was downloaded from the web, taken from stock, or traced from another creator’s work. Existing `joseph.jpg` (a 3-panel sheet with a shirtless Egyptian panel) was not reused as the face lock for this arc; a new modest vizier sheet was made instead. Existing `pharaoh.jpg` is Abram’s king and was not reused for Joseph’s Pharaoh.

### New character sheets (`/workspace/char-refs`)

| File | How it was made | Notes |
| --- | --- | --- |
| `joseph-vizier.jpg` | `GenerateImage` | Adult vizier Joseph, fully modest court dress, curly dark hair. Full-body panels are nearly identical to one another. |
| `jacob-elder.jpg` | `GenerateImage` | Older Jacob, white beard, travel cloak. |
| `pharaoh-joseph.jpg` | `GenerateImage` | A different, older, clothed king than Abram-era `pharaoh.jpg`. |
| `benjamin.jpg` | `GenerateImage` | Benjamin as a young adult, not a child. |
| `asenath.jpg` | `GenerateImage` | Modest Egyptian dress, high neckline. |
| `cupbearer.jpg` | `GenerateImage` | Court cupbearer, clothed. |
| `baker.jpg` | `GenerateImage` | Court baker; a bit more stylized than the photoreal sheets. |
| `ephraim-manasseh.jpg` | `GenerateImage` (v2, boys only) | Two boys, no adult Joseph in frame. An earlier sheet that included adult Joseph was discarded. |

### New scene paintings (`public/art/*.jpg`)

| File | Scene id | How it was made | Notes |
| --- | --- | --- | --- |
| `joseph-in-prison.jpg` | `joseph-in-prison` | `GenerateImage` | Joseph with the cupbearer and baker in a dim prison. The left figure (cupbearer) drifted toward Joseph’s curly hair. |
| `pharaohs-dreams.jpg` | `pharaohs-dreams` | `GenerateImage` | Modest clothed Pharaoh before cow reliefs. A strong still. |
| `joseph-over-egypt.jpg` | `joseph-over-egypt` | `GenerateImage` | Pharaoh’s ring; modest Asenath. A strong still. |
| `brothers-in-egypt.jpg` | `brothers-in-egypt` | `GenerateImage` | The brothers before the vizier. Judah’s face sometimes drifted toward Joseph in group scenes. |
| `benjamin-goes-down.jpg` | `benjamin-goes-down` | `GenerateImage` | Benjamin going down to Egypt with the brothers. |
| `the-silver-cup.jpg` | `the-silver-cup` | `GenerateImage` | The cup discovered; Judah’s plea. |
| `joseph-reveals-himself.jpg` | `joseph-reveals-himself` | `GenerateImage` | Tears, arms open. A strong still. |
| `jacob-goes-to-egypt.jpg` | `jacob-goes-to-egypt` | `GenerateImage` | Jacob at Beersheba; God only as light, no figure. A strong still. |
| `jacob-before-pharaoh.jpg` | `jacob-before-pharaoh` | `GenerateImage` | Elder Jacob before Joseph’s Pharaoh. |
| `ephraim-and-manasseh.jpg` | `ephraim-and-manasseh` | `GenerateImage` (v1 kept) | Jacob’s arms are crossed on his chest with one hand on the left boy and Joseph’s hand on the right boy — not fully the biblical crossed-hands-on-both-boys. A v2 was uncrossed, so v1 was kept. |
| `jacobs-blessing.jpg` | `jacobs-blessing` | `GenerateImage` | Evening household gathering; about five sons in frame, not twelve. Earlier prompts with “blessing / last / death / twelve sons” wording were blocked by the image filter. |
| `joseph-buries-jacob.jpg` | `joseph-buries-jacob` | `GenerateImage` | Covered bier on the road to Canaan; no gore. A strong still. |
| `meant-for-good.jpg` | `meant-for-good` | `GenerateImage` | Joseph speaking to the brothers. Includes an older bearded man in the brother group though Jacob is already dead. A strong still of the speech itself. |

New 5:7 card vignettes: `char-benjamin.jpg`, `char-pharaoh-joseph.jpg`, `char-asenath.jpg`, `moment-cupbearer-and-baker.jpg`, `moment-pharaohs-dreams.jpg`, `moment-joseph-vizier.jpg`, `moment-judahs-plea.jpg`, `moment-joseph-reveals.jpg`, `journey-jacob-to-egypt.jpg`, `place-goshen.jpg`, `moment-ephraim-and-manasseh.jpg`, `moment-jacobs-blessing.jpg`, and an activated crop for `promise-meant-for-good.jpg`. The existing `char-joseph` vignette was not overwritten. Abram’s `char-pharaoh` card remains coming-soon and unwired.

## Gospel of John paintings (`public/art/john-*.jpg`, preview branch `emmaus-john`)

There are 49 scene paintings, each 16:9 and resized to 1280×720 JPEG. Each was made with `GenerateImage` from a written prompt in the film-still style of `genesis-12.jpg`, which was passed as the style reference. The Jesus portrait (`public/art/portraits/jesus.jpg`, plus `jesus-avatar.webp`) was also made with `GenerateImage`. It is the face lock for Jesus in later paintings, and a copy is kept at `/workspace/char-refs/jesus.jpg`. Card vignettes (`public/art/vignettes/*.jpg`, 5:7) are crops of these paintings made by `scripts/crop-john-vignettes.cjs`. Nothing was downloaded, taken from stock, or traced.

Standing direction for all John art:
- God the Father appears only as light or a dove-and-light.
- Satan is never shown as a figure.
- The art is honest but not gory (adults first, per Barry's decision on 2026-11-21).
- The biblical text is never altered. Art is a separate layer.

### Character sheets added for John (`/workspace/char-refs`)

| File | How it was made | References |
| --- | --- | --- |
| `jesus.jpg` | A copy of the shipped Jesus portrait (`GenerateImage`). | — |
| `mary-and-john-crop.jpg` | A crop of the John 19 crucifixion painting showing Mary and John, kept as their face lock. | — |
| `john-the-baptist.jpg` | `GenerateImage` sheet, cropped to its full-body panel. A weathered wilderness prophet: a shaggy camel-hair garment with a leather belt, wild sun-bleached reddish-brown hair, a long scraggly beard and a gaunt face. It deliberately does not resemble Jesus. The raw three-panel output is `john-the-baptist-raw-sheet.jpg`; its other two panels drifted to a Jesus-like figure and are not used. | `genesis-12.jpg` |

### Retouches (Barry, 2026-11-21 7:36 PM CT)

| File | What changed | References passed to `GenerateImage` |
| --- | --- | --- |
| `john-mary-anoints-jesus.jpg` | Repainted. Mary of Bethany kneels and wipes Jesus' feet with her hair (12:3). An open alabaster jar of nard sits beside her, in the lamplit Bethany house with the disciples at the table. Modest and reverent. | `genesis-12.jpg`, `char-refs/jesus.jpg` |
| `john-lazarus-come-out.jpg` | Repainted. Lazarus stands at the mouth of the cave tomb in plain linen grave clothes, hands and feet bound, with a loose cloth draped over his face (11:44) rather than the earlier mummy-like wrapping. Jesus is seen from behind and the round stone is rolled aside. | `genesis-12.jpg`, `char-refs/jesus.jpg`, previous painting (composition) |
| `john-the-crucifixion.jpg` | An image edit of the previous painting, used as the reference. The background now has exactly two other crosses, one on each side of Jesus (19:18): left behind Mary's group, and right before the city walls. The foreground (Jesus, the crown of thorns, the small marks at the brow, hands and feet, Mary and John) is kept close to the original. Two small soldiers were added at the far left. The first edit pass put both crosses on the right and was rejected. | previous `john-the-crucifixion.jpg` |
| `john-water-into-wine.jpg` | Repainted to fix awkward expressions. Servants pour water into six stone jars, the master of the feast is shown, and Jesus and Mary stand calmly at the side with natural faces. | `genesis-12.jpg`, `char-refs/jesus.jpg`, `char-refs/mary-and-john-crop.jpg` |
| `john-the-lamb-of-god.jpg` | Repainted. The new, distinct John the Baptist stands in the Jordan pointing at Jesus, who is shown in three-quarter profile turned toward John, not facing the viewer. The dove descends in a shaft of light. | `genesis-12.jpg`, `char-refs/john-the-baptist.jpg`, `char-refs/jesus.jpg` |
| `john-he-must-increase.jpg` | Repainted with the distinct John the Baptist, seated with his disciples by reed-lined water at Aenon. Jesus appears only as a distant figure with a crowd. | `genesis-12.jpg`, `char-refs/john-the-baptist.jpg` |
| `john-light-has-come.jpg` | Repainted with Jesus on the temple steps in side profile, arm raised to the crowd at sunset, instead of the earlier face-forward figure. | `genesis-12.jpg`, `char-refs/jesus.jpg` |
| `john-the-way-the-truth-and-the-life.jpg` | Repainted with Jesus in three-quarter profile turned toward Thomas, instead of the earlier face-forward view, in the upper room by lamplight. | `genesis-12.jpg`, `char-refs/jesus.jpg` |

Re-cropped vignettes after the retouches: `char-john-baptist`, `moment-the-dove-descends`, `moment-he-must-increase`, `char-mary`, `moment-water-to-wine`, `place-cana`, `moment-the-anointing`, `char-lazarus`, `moment-lazarus-come-out`, `promise-resurrection-and-life`, `moment-it-is-finished`, `place-golgotha`, `char-beloved-disciple` and `promise-the-way`. Focus points live in `scripts/crop-john-vignettes.cjs`.

## Art redo pass (21 Nov 2026, late evening CT, private preview)

Barry approved a targeted redo of eleven subjects (the original ten plus Jacob’s blessing). New paintings were made with `GenerateImage` in the `genesis-12.jpg` film-still style and the Emmaus palette (parchment, teal, sage, rust, gold). Faces were locked to the existing character sheets. Joseph keeps the short adult beard used in the Egypt paintings. God is not shown as a figure. Nothing gory. No ElevenLabs calls. Originals were copied out of `public/` to `/workspace/art-orig-redo-10/*.orig.jpg` (and `/workspace/art-redo-10/before-*.jpg`) so they can be swapped back. After images and a contact sheet live under `/workspace/art-redo-10/`. Scene stills are 1280×720; card vignettes are 857×1200.

| File | What changed | Notes / leftovers |
| --- | --- | --- |
| `vignettes/moment-cupbearer-and-baker.jpg` | New tall painting, not a Joseph-only crop. Joseph centered between the cupbearer (clay jug, distinct older Egyptian face) and the heavier baker (wicker bread basket). All three faces in frame; light from a high opening. | A small barred window remains in the stone cell (a mild dungeon-grille leftover). |
| `vignettes/moment-pharaohs-dreams.jpg` | New tall composition so Pharaoh’s whole head and nemes are in frame with Joseph speaking. Cattle reliefs retained. | — |
| `vignettes/place-goshen.jpg` | New tall landscape of Goshen: pasture, flocks, goat-hair tents, canal, date palms, delta farmland. Not a palace crop. | Foreground figures from v1 were discarded. Fields read a little like flooded paddies. |
| `benjamin-goes-down.jpg` | Same banquet hall, forks and New World produce removed. Period food (flatbread, roasted meat, dates, figs, onions, cucumbers). Benjamin in a muted olive cloak, not rust-red; Judah may still wear rust at the right. | — |
| `vignettes/char-benjamin.jpg` | New standing character sheet (not a feast crop): younger than Judah, light beard, muted olive cloak, plain background. | — |
| `ephraim-and-manasseh.jpg` | Redo (v5). Aged Jacob’s arms clearly crossed in an X, right hand on the boy at the viewer’s right (Ephraim), left hand on the boy at the viewer’s left (Manasseh). Both boys visible; Joseph reaches to uncross the hands. Earlier uncrossed and extra-hands attempts discarded. | The boys read a little younger than school age. |
| `vignettes/moment-ephraim-and-manasseh.jpg` | New tall painting of the same crossed-hands moment, both boys and Joseph in frame. | — |
| `the-stolen-blessing.jpg` | The bowl is clearly steaming red-brown lentil and meat stew, not a flame. Jacob in goatskins, Rebekah in the doorway, Isaac on the bed. | — |
| `vignettes/moment-the-blessing.jpg` | New 5:7 crop of the stew still, bowl in frame. | Isaac’s face is mostly out of this tight crop; the 16:9 still shows him. |
| `abram-in-egypt.jpg` | Abram matches the character-sheet face and looks vigorous and middle-aged (dark-and-iron-grey beard, upright with staff), not frail or white-haired. Officials still escort modest, fully clothed Sarai; nothing graphic. | — |
| `rachel-and-benjamin.jpg` | No labor or birth moment. Jacob (mature dark beard) sets a stone pillar on a grave mound by the road; an older nurse holds the wrapped newborn; camels and a hill town at dusk. v1 (a young woman who could be mistaken for Rachel) discarded. | — |
| `jacobs-blessing.jpg` | Redo: aged Jacob on his bed, Joseph in Egyptian linen, Judah in rust-red, Benjamin a young adult in an olive-blue cloak (not a child, not rust-red), a packed family circle. | Aimed at all twelve sons; a thirteenth head remains tucked in the back row and could not be removed after several attempts. |
| `vignettes/moment-jacobs-blessing.jpg` | New 5:7 crop of the new still: Jacob on the bed, Joseph in linen, Benjamin in olive, other sons around. | The tight crop does not show all twelve. |


## Art sweep redo pass (2026-11-21)

All 16 REDO items from the visual QA sweep, regenerated with the same image tool (GenerateImage, 16:9 film-still style referenced to `genesis-12.jpg`, Emmaus palette, character face refs). Biblical text unchanged.

| File(s) | Fix |
| --- | --- |
| joseph-to-egypt.jpg, vignettes/moment-joseph-to-egypt.jpg | Joseph stripped to plain tunic and bound; brother holds the striped robe by the cistern; Ishmaelite caravan. Card re-cropped on Joseph. |
| judah-and-tamar.jpg, vignettes/moment-judahs-seal.jpg | Veiled Tamar; Judah offering cord and seal; mudbrick village. Card is a new tall composition with both figures. |
| rebekah-goes-to-isaac.jpg | Isaac shown as a man of ~40; Rebekah veils herself; servant, maids, camels. |
| lot-flees-sodom.jpg, vignettes/moment-lot-flees.jpg | Older Lot with two daughters fleeing at sunrise; burning cities. Lot's wife redone (follow-up pass) as a veiled woman of crystalline salt, frozen mid-turn looking back toward Sodom: her region only was regenerated and composited into the unchanged painting; the card uses the same figure. |
| joseph-and-potiphars-wife.jpg, vignettes/moment-josephs-cloak.jpg | Egyptian interior (plain clerestory, no lattice/Western furniture); Egyptian dress and wig; Joseph in linen. New tall card. |
| hagar-god-who-sees.jpg, vignettes/moment-the-god-who-sees.jpg | Pregnant Hagar alone at a desert spring; God as column of light; no camp. Card re-cropped on Hagar. |
| john-before-pilate.jpg, vignettes/char-pilate.jpg | Pilate clean-shaven in purple-bordered toga with legionaries; Jesus bound. |
| john-walking-on-the-water.jpg, vignettes/moment-it-is-i.jpg | Rough night sea, disciples rowing, no lanterns; Jesus walking on water. Card focus 0.77. |
| john-the-burial.jpg, vignettes/place-the-garden-tomb.jpg | Body fully wrapped in linen with spices; rolling-stone garden tomb. Card focus 0.43. |
| vignettes/moment-god-provides.jpg | Ram caught in thicket, Abraham lowering knife, empty mountaintop. |
| vignettes/moment-garments-of-skin.jpg | Adam and Eve in hide tunics; garden flora only (no New World plants). |
| vignettes/moment-the-serpent-speaks.jpg | Eve with the serpent in the tree; Adam behind. |
| vignettes/moment-plants-and-trees.jpg | Day 3 vegetation, no animals/people. |
| vignettes/moment-lot-chooses.jpg | Lot points to the Jordan valley beside Abram; goat-hair tents. |
| vignettes/promise-bless-all-families.jpg | Abram under the stars with families of the earth as golden light. |
| vignettes/char-nathanael.jpg | Nathanael under the fig tree (standalone; removed from crop script). |


## Jesus before Pilate wall fix (2026-11-22)

Follow-up to the art-sweep redo of `john-before-pilate.jpg`. Barry asked to remove the medieval castle-style crenellated battlement wall in the top right of the 16-redos painting (John 18:28–40, scene `before-pilate`).

The top-right architecture only was regenerated with `GenerateImage` (same pipeline as the Lot's wife region inpaint) and composited into the existing painting so Jesus, Pilate, the soldiers, the crowd, lighting, and palette stay the same. The castle merlons, battlements, and fortress towers were replaced with historically plausible first-century Jerusalem praetorium architecture: plain dressed Herodian ashlar walls, a simple flat roofline and modest cornice, early-morning sky, and the existing cypress trees. No crenellations remain.

`vignettes/char-pilate.jpg` was checked and left unchanged: it is a tight crop of Pilate against the left-hand columns and has no battlement wall.

Production (`c503ed9`) uses a different earlier painting in which Pilate is dressed as a Jewish elder. That image has no castle battlements in the top right (the top right is a column); a more fortress-like courtyard building is visible through the center gateway, but it is a different composition and was not edited in this preview-only pass.

## Jesus before Pilate window fix (2026-11-22)

Second follow-up on `john-before-pilate.jpg` (scene `before-pilate`, on top of the same-day wall fix). The square opening just left of Jesus's face, at chin level toward Pilate, read as a dark-sashed glass pane with a medieval spire visible in it — anachronistic in a first-century praetorium.

That region only was regenerated with `GenerateImage` (same crop-and-composite pipeline as the wall fix and Lot's wife redo) and composited back with a soft mask that does not touch Jesus's face, hair, or robe. The glazed frame and spire were replaced with a deep opening cut into the Herodian ashlar, a heavy plain stone lintel, stone jambs, and a dark shaded interior that fades into the crowd already standing in the lower doorway. No frame, no glass, no spire, no carved lattice.

Jesus, Pilate, the soldiers, the crowd, the column, the lighting, the palette, and the first-century stonework from the earlier wall fix are unchanged. `vignettes/char-pilate.jpg` does not include this opening and was left unchanged.

## Pair portraits for combined glance introductions (2026-12-01)

Barry asked that combined Book at a Glance Who entries, such as Adam and Eve, show every listed person, and that anyone important enough to be listed has a real portrait (no initials fallback). New 5:7 card fronts (857×1200 JPEG) were generated with `GenerateImage` in the Emmaus house style (parchment, teal, sage, rust, gold), then cropped to 5:7. Nothing from this pass went live.

Existing portraits were reused for Adam, Eve, Abram, Sarai, Isaac, Rebekah, Jethro, Zipporah, Lazarus, and for Luke's Jesus, Mary, and John the Baptist.

| File | Person | References passed to `GenerateImage` | Notes |
| --- | --- | --- | --- |
| `vignettes/char-elimelech.jpg` | Elimelech | `char-boaz.jpg`, `char-naomi.jpg`, Boaz and Naomi ref sheets | New. Judges-era traveler, distinct from Boaz. |
| `vignettes/char-orpah.jpg` | Orpah | `char-ruth.jpg`, Ruth ref sheet | New. Moabite woman, sage scarf and terracotta dress, distinct from Ruth. |
| `vignettes/char-obed.jpg` | Obed | `char-ruth.jpg`, `char-boaz.jpg`, `char-naomi.jpg` | New. A fully clothed boy about two years old, son of Ruth and Boaz. |
| `vignettes/char-martha.jpg` | Martha of Bethany | `char-martha-and-mary.jpg`, `char-lazarus.jpg` | New individual portrait matching the existing Martha likeness. |
| `vignettes/char-mary-of-bethany.jpg` | Mary of Bethany | `char-martha-and-mary.jpg`, `char-lazarus.jpg` | New individual portrait; not Mary the mother of Jesus, not Mary Magdalene. |
| `vignettes/luke/char-zechariah.jpg` | Zechariah | `char-peter.jpg`, `char-john-baptist.jpg` | New. Elderly ordinary priest, no high-priest breastplate. |
| `vignettes/luke/char-elizabeth.jpg` | Elizabeth | `char-naomi.jpg`, `char-mary.jpg`, earlier Elizabeth draft | New. Flat-roofed limestone house; an earlier draft with terracotta tiles was discarded. |
| `vignettes/luke/char-the-shepherds.jpg` | The shepherds | `char-peter.jpg`, `char-john-baptist.jpg` | New group portrait. |
| `vignettes/luke/char-the-disciples.jpg` | The disciples | `char-peter.jpg`, `char-thomas.jpg` | New group portrait; Jesus is not in the frame. |
| `vignettes/luke/char-zacchaeus.jpg` | Zacchaeus | `char-peter.jpg`, `char-thomas.jpg` | New. Shown beside a sycamore in Jericho, not as a caricature. |
| `vignettes/luke/char-cleopas.jpg` | Cleopas | `char-peter.jpg`, `char-thomas.jpg` | New. On the road toward a hill village. |


## Caleb character card redo (2026-12-05, preview branch `regen-caleb-card`)

Barry approved regenerating the faded Caleb character portrait used by Deuteronomy's `char-caleb` card (the image file is `public/art/vignettes/numbers/char-caleb.jpg`). The previous front was a washed-out caravan scene (luminance stdev about 32.5, saturation about 85), not a standing character sheet like Joshua and Moses (stdev about 52–53, saturation about 105–107).

A new 3:4 portrait was generated with `GenerateImage` in the Emmaus house style and palette (parchment, teal, sage, rust, gold), with style references `vignettes/exodus/char-joshua.jpg`, `vignettes/exodus/char-moses.jpg`, and `vignettes/numbers/char-hobab.jpg`. Caleb is shown as a vigorous older Judahite warrior/spy, still strong, with iron-gray hair and beard, a rust sash, a sage-teal cloak, and a spear. No text and no modern elements. The final 5:7 card front is 857×1200. About 15% of the frame is clear parchment above the hair (about 12% headroom in the 1:1 card well at the existing `50% 22%` position). Contrast and saturation now sit with the neighboring portraits (luminance stdev about 49, saturation about 105). Nothing from this pass went live.

| File | Person | References passed to `GenerateImage` | Notes |
| --- | --- | --- | --- |
| `vignettes/numbers/char-caleb.jpg` | Caleb | `exodus/char-joshua.jpg`, `exodus/char-moses.jpg`, `numbers/char-hobab.jpg` | Replaced the faded caravan still with a formal character sheet. No thumbnail or WebP variant existed. |

## Distinct Simon Peter and Nathanael portraits (2026-12-05, evening CT, preview only)

Barry asked that Simon Peter and Nathanael be clearly separate characters with distinct faces. The production Simon Peter card (`vignettes/char-peter.jpg`) was a 5:7 crop of `john-come-and-see.jpg` (focus 0.52) that showed a youth and a bearded adult beside a fig tree, so the named disciple was unclear. The production Nathanael card had been generated from a crop of that same bearded adult (`ref-maybe-nathanael.jpg`). The two files were not identical and the paths were not swapped, but they shared one face.

New standalone 5:7 card fronts (857×1200 JPEG) were made with `GenerateImage` in the Emmaus film-still style (parchment, teal, sage, rust, gold). The only style reference passed was the earlier fig-tree-only Nathanael crop, which contains no people. The Come and See painting and `ref-maybe-nathanael.jpg` were not used as face references. Candidates were cropped from 3:4 paintings to 5:7. Barry approved these two files on 2026-12-05. Nothing in this pass went to production.

| File | Person | References passed to `GenerateImage` | Notes |
| --- | --- | --- | --- |
| `vignettes/char-peter.jpg` | Simon Peter | Style only: the fig-tree-only Nathanael crop (no people in the frame). Not the Come and See painting. | New single-figure portrait. A sturdy, sun-weathered Galilean fisherman of about 35 with a broad square face, thick dark curls, and a full short beard, standing in the shallows of the Sea of Galilee with a hemp net and a period fishing boat. `FRONT_STILLS` focus is `50% 16%` so his hair and the boat stay in the card window. Removed from `scripts/crop-john-vignettes.cjs` so a re-run cannot overwrite it. |
| `vignettes/char-nathanael.jpg` | Nathanael | Style only: the fig-tree-only Nathanael crop (no people in the frame). Not `ref-maybe-nathanael.jpg` and not the Come and See painting. | New single-figure portrait, visibly different from Simon Peter: a lean man of about 24 with a narrow face, short light-brown hair, and only a wisp of beard, seated under a fig tree with a scroll (John 1:48). `FRONT_STILLS` focus is `50% 28%` so the tree, face, and scroll stay in the card window. Already a standalone file; the crop-script comment was updated. |

An earlier sitting-under-the-fig-tree Nathanael from the 2026-11-21 art-sweep redo was visually distinct but had been replaced by the Come-and-See-locked portrait. The approved 2026-12-05 Nathanael is a new painting, not that earlier file.

## Distinct Ruth and Naomi portraits (2026-12-06, afternoon CT, preview only)

Barry reported that the Ruth and Naomi character portraits (`public/art/vignettes/char-ruth.jpg` and `char-naomi.jpg`) looked the same at a glance. They were two separate 857×1200 files, not the same image, but they shared a straight-on full-length standing pose, a teal-to-orange dusk sky, and the same rocky hillside; only the faces, ages, and shawl colors differed. That broke the art rule that every character gets a unique background and that images must not be near-duplicates.

New standalone 5:7 card fronts (857×1200 JPEG) were painted with `GenerateImage` in the Emmaus painterly realistic style and palette (parchment, teal, sage, rust, gold). No existing portraits or scene stills were passed as references, so the faces and settings would not be copied. The new paintings were checked against each other and against `ruth-ruth-gleans.jpg`, `ruth-at-the-town-gate.jpg`, `ruth-return-to-bethlehem.jpg`, and `vignettes/char-boaz.jpg` so they would not reuse those compositions. `portraitPosition` stays `50% 28%` on both cards; no code paths or filenames changed. The character-ref thumbs on `public/art/ruth-contact-sheet.jpg` were updated to the new paintings. Nothing in this pass went to production.

| File | Person | References passed to `GenerateImage` | Notes |
| --- | --- | --- | --- |
| `vignettes/char-ruth.jpg` | Ruth | None (style described in the prompt only). | Young Moabite woman in her early twenties: a rounder, softer face, fuller cheeks, warm olive skin, dark brown hair visible at the brow, a hopeful open expression with a slight smile. Mid-step, three-quarter turn, holding a sheaf of barley in a golden harvest field in morning light. No town, no other people, no dusk sky. |
| `vignettes/char-naomi.jpg` | Naomi | None (style described in the prompt only). | Older widow in her late fifties or sixties: a long, narrow face, high cheekbones, deep lines, grey-streaked hair, a weary sorrowful distant expression. Seated on a stone bench at Bethlehem's town gate under an overcast sky, leaning on a staff, with the town walls behind her. No crowd, no barley field, no teal dusk sky. |

Orpah (`vignettes/char-orpah.jpg`) still used the earlier shared dusk-hillside standing composition after this pass. Barry then approved a separate Orpah repaint the same afternoon; see the following section.

## Distinct Orpah portrait (2026-12-06, afternoon CT, preview only)

Barry approved repainting Orpah to match the new Ruth and Naomi portraits. The previous `vignettes/char-orpah.jpg` used the same straight-on full-length standing pose, teal-to-orange dusk sky, and rocky hillside as the old Ruth and Naomi sheets, with only a sage scarf and terracotta dress to distinguish her.

A new standalone 5:7 card front (857×1200 JPEG) was painted with `GenerateImage` in the same painterly realistic style and palette (parchment, teal, sage, rust, gold). No existing portraits or scene stills were passed as references. The painting was checked against the new Ruth and Naomi portraits and against `ruth-to-moab.jpg`, `ruth-ruths-vow.jpg`, `ruth-return-to-bethlehem.jpg`, `ruth-ruth-gleans.jpg`, and `ruth-at-the-town-gate.jpg` so it would not reuse those compositions. `portraitPosition` stays `50% 28%`. The filename is unchanged. An Orpah character-ref thumb was added to `public/art/ruth-contact-sheet.jpg`. Nothing in this pass went to production.

| File | Person | References passed to `GenerateImage` | Notes |
| --- | --- | --- | --- |
| `vignettes/char-orpah.jpg` | Orpah | None (style described in the prompt only). | Young Moabite widow, about the same age as Ruth, with an angular face, darker heavier brows, narrower eyes, near-black hair, and a tearful farewell expression. She looks back over her shoulder as she walks away at a fork in the road on the Moabite plateau, late-day dusty rose and muted gold light, a stone cairn at the fork. Sage mantle and terracotta robe. Not the old dusk-hillside standing pose, not a barley field, not a town gate. |

## Numbers character portrait repaint (2026-12-28, preview branch `preview/numbers-portraits-repaint`)

Barry approved seven replacement Numbers character portraits, repainted so each person stands in a living biblical setting. Each file was replaced in place under its existing name: the 857×1200 WebP card front and its 480×672 `-phone.webp` companion. Card IDs, `portrait` paths, and `portraitPosition` values are unchanged, so My Album and unlock tracking are unaffected. Private preview only; not live.

| File (plus `-phone.webp`) | Card ID | Person | `portraitPosition` (unchanged) | Notes |
| --- | --- | --- | --- | --- |
| `vignettes/numbers/char-caleb.webp` | `char-caleb` | Caleb | `50% 22%` | Caleb with a spear in the terraced hill country, two spies carrying the grape cluster behind him. |
| `vignettes/numbers/char-phinehas.webp` | `char-phinehas` | Phinehas | `50% 22%` | Phinehas with a spear in the wilderness camp, tents and the tabernacle courtyard behind. |
| `vignettes/numbers/char-korah.webp` | `char-korah` | Korah | `50% 22%` | Korah holding a smoking bronze censer amid the camp crowd and tents. |
| `vignettes/numbers/char-balaam.webp` | `char-balaam` | Balaam | `50% 22%` | Balaam with a staff before seven stone altars, plains and distant tents beyond. |
| `vignettes/numbers/char-balak.webp` | `char-balak` | Balak | `50% 20%` | Balak, king of Moab, on a rocky height above a Moabite city and valley. |
| `vignettes/numbers/char-daughters-of-zelophehad.webp` | `char-daughters-of-zelophehad` | The daughters of Zelophehad | `50% 42%` | Mahlah, Noah, Hoglah, Milcah, and Tirzah at a tent entrance in the camp. |
| `vignettes/numbers/char-hobab.webp` | `char-hobab` | Hobab | `50% 20%` | Hobab as Israel marches, with the tabernacle courtyard, tribal banners, and the pillar of cloud. |

The Deuteronomy and Joshua Caleb files and the Joshua daughters of Zelophehad file are separate files on disk and were not changed in this pass.

Release merge note (2026-12-28, `release/2026-12-28-all-previews`): the canonical character registry (`preview/canonical-character-registry`) removed the Numbers copies of the Caleb, Phinehas, Korah, Balaam, and daughters of Zelophehad portraits and pointed those cards at each person's one canonical painting. To keep both the approved repaints and the one-portrait rule, the approved repainted images above were written to those canonical files instead: Caleb to `vignettes/deuteronomy/char-caleb.webp` (the faithful-spy portrait shared by Numbers and Deuteronomy; Joshua's elder-at-Hebron portrait is unchanged), Phinehas to `vignettes/judges/char-phinehas.webp`, Korah to `vignettes/jude/char-korah.webp`, Balaam to `vignettes/jude/char-balaam.webp`, and the daughters of Zelophehad to `vignettes/joshua/char-daughters-of-zelophehad.webp`, each with its `-phone.webp` companion. Balak and Hobab stay in `vignettes/numbers/`. Card IDs and paths are unchanged.

## Cana wedding repaint, scattered oil lamps (2026-12-28, preview only)

Barry picked the Cana repaint with scattered oil lamps for the Home Meet Jesus hero. The native source is `/workspace/cana-jars/final-scattered-lamps.png` (1280×720). The 1600×900 file is only an upscale and was not used.

Replaced in place, with scene and card IDs unchanged:

| File | Size | Source |
| --- | --- | --- |
| `public/art/john-water-into-wine.webp` | 1280×720 | `final-scattered-lamps.png` |
| `public/art/john-water-into-wine-phone.webp` | 640×360 | same, resized |
| `public/art/vignettes/moment-water-to-wine.webp` (+ `-phone.webp`) | 857×1200 (phone 480×672) | 5:7 crop, horizontal focus 0.4 |
| `public/art/vignettes/place-cana.webp` (+ `-phone.webp`) | 857×1200 (phone 480×672) | 5:7 crop, horizontal focus 0.5 |
| `public/art/vignettes/char-mary.webp` (+ `-phone.webp`) | 857×1200 (phone 480×672) | 5:7 crop, horizontal focus 0.93 |

`scripts/crop-john-vignettes.cjs` still points at legacy `.jpg` sources, so the three Water into Wine crops were regenerated with the same crop math (full height, width = 720 × 5/7) from the new WebP source. The Mary crop at 0.93 is already against the right edge of the painting. Mary's head is fully visible. Jesus remains in the left of that portrait because the 5:7 window is wide relative to her position. Private preview only; not live.

## Cana wedding repaint, pour fix (2026-12-28, preview only)

Barry noted that the far-left servant in the scattered-lamps Cana painting was pouring outside the jar. The replacement source is `/workspace/cana-jars/final-pour-fix.png` (1280×720, native). The earlier scattered-lamps files were not reused.

Replaced in place, with scene and card IDs unchanged:

| File | Size | Source |
| --- | --- | --- |
| `public/art/john-water-into-wine.webp` | 1280×720 | `final-pour-fix.png` |
| `public/art/john-water-into-wine-phone.webp` | 640×360 | same, resized |
| `public/art/vignettes/moment-water-to-wine.webp` (+ `-phone.webp`) | 857×1200 (phone 480×672) | 5:7 crop, horizontal focus 0.4 |
| `public/art/vignettes/place-cana.webp` (+ `-phone.webp`) | 857×1200 (phone 480×672) | 5:7 crop, horizontal focus 0.5 |
| `public/art/vignettes/char-mary.webp` (+ `-phone.webp`) | 857×1200 (phone 480×672) | 5:7 crop, horizontal focus 0.93 |

The Mary crop stays against the right edge. Mary's head and veil are fully visible. Private preview only; not live.
