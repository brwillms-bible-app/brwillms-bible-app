# Joshua book build

Local branch `joshua-build` in worktree `/workspace/emmaus-joshua`, off production `360f559`. Not pushed (Hobby-plan preview bundling). The book stays `enabled: false`, so it is hidden from hubs, Home, and the chapter reader until Barry flips the flag for a combined preview.

## Done

- Book metadata and glance: subtitle "Into the Land", intro, 5 W's, key verse Joshua 1:9 (verbatim BSB).
- 20 scenes in the book index, all `coming-soon` with empty thumbnails. Art is pending; no stills were generated. `ot-scenes/joshua.json` is empty so playable rows are not merged until art exists.
- Chapter reader data: all 24 Joshua chapters (658 verses) in `src/data/bsb-joshua.json`, extracted verbatim from `data/bsb-official.txt`. Scripture text was not altered.
- Teaching for all 20 scenes in `src/data/scene-teaching/joshua.json`, wired in `src/lib/sceneTeaching.ts`. Quoted phrases match the BSB.
- Cast of 9 people/groups, dormant until the book is enabled. No new portraits.
- Narration is wired to the existing chapter-audio pipeline (`findChapterAudio`). No ElevenLabs calls were made.

## Narration that is missing

- **All 24 chapter recordings are missing.** There are no `audio.json` chapter or scene entries for Joshua, so chapter pages will have no Listen control once the book is enabled.
- `public/audio/ot-books/joshua.m4a` already exists: an 11.6-second OT-at-a-glance synopsis clip (197 characters), not a chapter reading. Leave it as the home-page Listen control for the Joshua synopsis.

## Scene coverage gap (decision)

These chapters have official BSB text in the reader but no scene of their own:

- Joshua 12 (list of defeated kings)
- Joshua 13 (land still to be taken; eastern allotments)
- Joshua 15 (Judah's allotment)
- Joshua 16–17 (Ephraim and Manasseh)
- Joshua 19 (remaining tribal allotments, and Joshua's town)

Options: (A) leave them as chapter-reader-only for now, (B) add allotment/list scenes in a follow-up, (C) widen a neighboring scene's range (for example fold ch. 12 into "The Land Is Taken").

## Hard passages — for Barry's review, not decided here

Scripture text stays verbatim in every option. The questions are about teaching tone, whether to illustrate, and whether a scene should stay text-only (the Deuteronomy 21–23 and 25 pattern).

1. **Rahab hides the spies — Joshua 2:1-24** (`joshua-rahab-hides-the-spies`)
   BSB 2:1 names her "a prostitute named Rahab." Current teaching calls her "a woman of Jericho" and highlights her faith and her place in Jesus' family line (Matthew 1:5). She also hides the spies with a true report of fear in Jericho and a promise made under her roof.
   Options: (A) keep the current wording, (B) use the BSB's word "prostitute" in the teaching, (C) add a short note that she is in Jesus' genealogy, (D) illustrate (spies on the roof / scarlet cord) or keep text-only.

2. **The walls of Jericho (herem) — Joshua 6:1-27** (`joshua-the-walls-of-jericho`)
   Israel devotes the city to destruction, killing man and woman, young and old, and burns it; only Rahab and her family are spared. Current teaching states this plainly and frames victory as God's, by faith and obedience.
   Options: (A) keep the scene and teaching, illustrate only the march/walls falling (no killing), (B) text-only / no art, (C) tighten or lengthen the herem wording, (D) split the fall of the walls from the destruction of the city.

3. **Achan's execution — Joshua 7:1-26** (`joshua-achans-sin`)
   After the defeat at Ai, Achan confesses, and all Israel stones Achan and his household in the Valley of Achor and burns their bodies (7:24-26).
   Options: (A) keep the current teaching (hidden sin harms the community), (B) text-only / no art, (C) illustrate only the defeat or the confession, not the stoning, (D) soften the household wording in the teaching (scripture itself is unchanged).

4. **Victory at Ai (herem) — Joshua 8:1-29** (`joshua-victory-at-ai`)
   All twelve thousand people of Ai, men and women, are killed; the city is burned; the king of Ai is hung on a tree.
   Options: (A) keep the scene and teaching (a fresh start after Achan), illustrate only the ambush, (B) text-only / no art, (C) split the battle from the king's hanging.

5. **The Gibeonite deception — Joshua 9:1-27** (`joshua-the-gibeonite-deception`)
   The Gibeonites trick Israel into a treaty; Israel did not ask counsel from the LORD, but they keep the oath and put the Gibeonites to forced labor as woodcutters and water carriers.
   Options: (A) keep the current teaching (seek God; still keep your word), (B) say more about the treaty standing even when it was obtained by deceit, (C) say more about the later cost of that oath (see 10:1-15 and 2 Samuel 21), (D) illustrate the worn clothes / the treaty, or text-only.

6. **The sun stands still / southern campaign begins — Joshua 10:1-15** (`joshua-the-sun-stands-still`)
   The LORD sends hailstones that kill more than the sword; Joshua prays and the sun stands still; five kings are later executed in the next scene. Hail that kills is in this scene's range.
   Options: (A) keep the scene (miracle and defense of Gibeon), illustrate the long day rather than the hail or deaths, (B) text-only, (C) fold this into the southern campaign scene.

7. **Southern and northern campaigns (herem) — Joshua 10:16-11:23** (`joshua-the-land-is-taken`)
   Joshua kills the five kings and hangs their bodies on trees. Israel devotes city after city to destruction, leaving no survivors, as the LORD commanded; the land has rest from war. Current teaching says this was the LORD's judgment on Canaan's sin (Genesis 15:16), not a pattern for His people today.
   Options: (A) keep this teaching, (B) text-only / no art, (C) split south (ch. 10) and north (ch. 11) into two scenes, (D) expand or reduce the judgment framing, (E) illustrate maps and movements only, never executions.

Related but milder, not blocked: circumcision at Gilgal (5:1-12) and the commander with a drawn sword (5:13-15). Art for those can wait with the rest.

## Not in this commit

- No maps, media, or discussion prompts.
- No cards or vignettes.
- No GitHub push, no Vercel deploy.
