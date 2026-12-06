# Joshua book build

Local branch `joshua-build` in `/workspace/emmaus-joshua`, off production `360f559`. Never pushed (Hobby-plan preview bundling). The book stays `enabled: false`, so it is hidden from hubs, Home, and the chapter reader until Barry flips the flag for a combined preview.

## Barry's decisions (Dec 5, 2026, 11:37 AM CT), applied

- All seven hard-passage teaching drafts kept exactly as written. No scene is text-only; every scene has a picture.
- Heavy moments are drawn gently, like Genesis `cain-and-abel.jpg` (the moment and its weight, no gore).
- Rahab stays as drafted. BSB text is never altered.
- Chapters 12, 13, 15, 16, 17 and 19 each got their own scene.
- No audio until ElevenLabs credits renew.

## Contents

- 24 BSB chapters (658 verses), verbatim from `data/bsb-official.txt` (`src/data/bsb-joshua.json`).
- 26 scenes, all `built`, every chapter 1–24 covered. Teaching for all 26 (`src/data/scene-teaching/joshua.json`), wired in `src/lib/sceneTeaching.ts`; quoted phrases are verified BSB.
- 26 stills, 1280×720 JPEG, `public/art/joshua/<scene-id>.jpg`; 26 playable rows in `src/data/ot-scenes/joshua.json` (duration is a reading estimate, no audio).
- Cast: 15 people/groups (`src/data/cast/joshua.json`), no portraits yet.
- Generator: `scripts/books/build-joshua.py`; still installer: `scripts/books/install-joshua-still.py`. Raw renders and contact sheets: `/workspace/emmaus-joshua-review/`.

## New scenes

12 Thirty-One Kings (12:1-24) · 13 The Land That Remains (13:1-33) · 15 Judah's Inheritance and Acsah's Springs (15:1-63) · 16 The Sons of Joseph (16:1-10) · 17 The Daughters of Zelophehad (17:1-18) · 19 The Last Allotments (18:11-19:51, includes Benjamin)

## How the hard scenes were drawn

- Walls of Jericho (6): priests blowing ram's horns, the ark, walls collapsing in golden dust, soldiers seen from behind, scarlet cord in Rahab's window. No fighting or bodies.
- Achan (7): inside his tent, Achan kneels in shame over the uncovered cloak, gold and silver; Joshua grave at the doorway, elders behind. No stoning shown.
- Ai (8:1-29): Joshua on a ridge holding out the javelin; Ai smoking in the distance, ambushers small on the road. No killing, no hanging.
- The long day (10:1-15): Joshua from behind with arms raised, sun and moon in the sky, hail falling far off over tiny distant chariots. No bodies.
- Campaigns and the five kings (10:16-11:23): Joshua standing still at sunset, smoke rising from distant towns, the Makkedah cave, five bare trees on a ridge with nothing hanging on them.
- Rahab (2): two spies under the flax on her roof at dusk; modest.
- Commander of the LORD's army (5:13-15): hooded, faceless, backlit figure with a sword pointing down; Joshua facedown, sandals off. No face, no wings.
- Gibeonites (9): ragged envoys with donkeys offering moldy bread; Joshua and elders skeptical.

God appears only as light or cloud (Joshua 1, 13, Shiloh; the storm in ch. 10). No visible lettering.

## Gaps / for Barry

- **No narration:** all 24 chapter recordings and all 26 scene recordings are missing. No ElevenLabs calls made. `public/audio/ot-books/joshua.m4a` is only the 11.6 s synopsis clip.
- **No maps or media yet,** so no map labels were added. When maps come: 2–3 labels each, nothing over the art.
- **No cards, vignettes or portraits yet.**
- Minor art notes: the commander's sword has a small crossguard, like the Exodus Joshua card. There's a small carved animal figure at the right edge of Caleb's Inheritance. The Jericho soldiers' shields have a sun/star emblem.

## Preview branch (next-bundle-2026-12-06)

Barry approved the scene art on Dec 5, 2026, 6:26 PM America/Chicago. This preview branch merges joshua-build onto preview-bundle-2026-12-05 (4e49bd1) and sets `enabled: true` and `textOnly: true` so Joshua is visible without narration: no Listen/play controls, no draft labels. No maps or media yet, so the hub Media section stays hidden. Audio is still not recorded.
