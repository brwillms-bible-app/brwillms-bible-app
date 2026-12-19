# Cast audit: Exodus 1–40 (2026-12-12)

Done before any Exodus recording. No text-to-speech was called; the only ElevenLabs calls were the free `GET /v1/user/subscription` and `GET /v1/voices` (accent labels below come from that call). The key was never printed.

Branch `exodus-audio-2026-12-12` off `a9f134d` in `/workspace/emmaus-exodus-audio-wt` (local only, not pushed). Voices live in `src/data/voices.json`. Recorder: `scripts/record-exodus-audio.py`, a copy of the Ruth/Joshua `record.py` (model `eleven_multilingual_v2`, AAC 64k mono, 0.25 s gaps, stops before the balance would drop below 5,000).

## Summary
- **26 speaker ids** in `src/data/narration-scripts/exodus.json`. Before this audit only the narrator (Roger) and the LORD (Bill) had voices. The other 24 sat in the allowlist group `exodus-unreviewed` and would all have been read by Roger. **All 26 now resolve to their own cast voice**, and that allowlist group is removed.
- **No British voices.** ElevenLabs labels every voice used as `american`. George, Alice, Daniel and Lily (British) and Charlie (Australian) are not used. Bradley (Jesus) and Tyler (Zacchaeus) have no Exodus role. God is voiced only as the LORD (Bill).
- No earlier cast data gave Moses, Aaron, Miriam or Pharaoh a voice. I checked voices.json on every local branch, the Numbers, Deuteronomy and Joshua cast files, and the book-intro audio. So those are new picks. Joshua reuses Philip from the Dec 11 Ruth/Joshua cast, and Joseph reuses the locked governor Joseph voice (Hale).
- **Text check:** for all 40 chapters, the script's segments joined together equal the BSB chapter text in `src/data/bsb-exodus.json`, ignoring only quote marks and spacing. Nothing is altered or skipped.
- Size: 150,724 characters. At the measured ~0.44 credits per character, that is about 66,319 credits. The balance at audit time was **96,633**, so about 30,314 would remain after all 40 chapters.

## Roster (most speech first)

| Role | Speaker id | Chapters | Lines | Characters | Voice | Voice id | Accent | How it resolves | New / existing |
|---|---|---|---|---|---|---|---|---|---|
| The LORD (voice only) | `the_lord` | 3–4, 6–17, 19–34, 40 | 99 | 68,383 | Bill | `pqHfZKP75CvOlQylNhV4` | american | role | existing, unchanged |
| Narrator | `narrator` | 1–20, 24–25, 30–40 | 270 | 57,122 | Roger | `CwhRBWXzGAHq8TQ4Fs17` | american | role | existing, unchanged |
| Moses | `moses` | 2–6, 8–14, 16–20, 24, 32–36 | 77 | 14,160 | Eric | `cjVigY5qzO86Huf0OWal` | american | role | new to Exodus, reuses account voice |
| Pharaoh (of the Exodus) | `pharaoh` | 1, 5, 8–10, 12 | 25 | 2,697 | Adam | `pNInz6obpgDQGcFmaJgB` | american | Exodus override to exodus_pharaoh | new to Exodus, reuses account voice |
| Moses and the Israelites (Song of the Sea) | `moses_and_the_israelites` | 15 | 1 | 1,980 | Eric | `cjVigY5qzO86Huf0OWal` | american | alias to moses | new to Exodus, reuses account voice |
| Jethro (Reuel) | `jethro` | 2, 4, 18 | 8 | 1,565 | Brian | `nPczCjzI2devNBz1zQrb` | american | role | new to Exodus, reuses account voice |
| The people (Israelites) | `the_people` | 14–17, 19–20, 24, 32 | 15 | 1,164 | Jeremy | `snODv2VnG1inLn1Ba0dk` | american | Exodus override to crowd | new to Exodus, reuses approved voice |
| Moses and Aaron together | `moses_and_aaron` | 5, 10, 16 | 5 | 1,137 | Eric | `cjVigY5qzO86Huf0OWal` | american | alias to moses | new to Exodus, reuses account voice |
| Aaron | `aaron` | 32 | 4 | 507 | Chris | `iP95p4xoKVk53GoZ742B` | american | role | new (voice first used in app) |
| Israelite foremen | `israelite_foremen` | 5 | 3 | 349 | Will | `bIHbv24MWmeRgasZH58o` | american | alias to exodus_work_groups | new to Exodus, reuses account voice |
| Taskmasters | `taskmasters` | 5 | 3 | 202 | Admiral Action | `GLSWsaquVBsIPLPPRi2s` | american | role | new to Exodus, reuses account voice |
| Miriam | `miriam` | 2, 15 | 2 | 162 | Matilda | `XrExE9yKIg1WjnnlVkGX` | american | role | new (voice first used in app) |
| Taskmasters and foremen | `taskmasters_and_foremen` | 5 | 1 | 158 | Admiral Action | `GLSWsaquVBsIPLPPRi2s` | american | alias to taskmasters | new to Exodus, reuses account voice |
| Pharaoh's officials | `pharaohs_officials` | 10 | 1 | 153 | Will | `bIHbv24MWmeRgasZH58o` | american | alias to exodus_work_groups | new to Exodus, reuses account voice |
| Pharaoh's daughter | `pharaohs_daughter` | 2 | 4 | 136 | Molly | `NIPHfiR4kB4aHfvaKvYb` | american | role | new to Exodus, reuses account voice |
| The Egyptians | `the_egyptians` | 12, 14 | 4 | 118 | Jeremy | `snODv2VnG1inLn1Ba0dk` | american | alias to crowd | new to Exodus, reuses approved voice |
| Hebrew midwives | `midwives` | 1 | 1 | 112 | Juliet | `tsbhFO2bJJJOVV5mYQis` | american | role | new to Exodus, reuses account voice |
| Hebrew man (2:14) | `hebrew_man` | 2 | 1 | 93 | Harry | `SOYHLrjzK2X1ezoPC6cr` | american | role | new to Exodus, reuses account voice |
| Skilled craftsmen | `skilled_craftsmen` | 36 | 1 | 92 | Will | `bIHbv24MWmeRgasZH58o` | american | alias to exodus_work_groups | new to Exodus, reuses account voice |
| Jethro's daughters | `jethros_daughters` | 2 | 2 | 90 | Laura | `FGY2WhTYpPnrIDTdsKH5` | american | role | new (voice first used in app) |
| Joseph (his words quoted, 13:19) | `joseph` | 13 | 1 | 89 | Hale v3 | `wWWn96OtTHu1sn8SRGEr` | american | Exodus override to governor_joseph | new to Exodus, reuses approved voice |
| Heralds (36:6) | `heralds` | 36 | 1 | 75 | Liam | `TX3LPaxmHKxFdv7VOQHJ` | american | Exodus override to exodus_heralds | new to Exodus, reuses account voice |
| Zipporah | `zipporah` | 4 | 2 | 63 | Fiona | `RXtWW6etvimS8QJ5nhVk` | american | role | new to Exodus, reuses account voice |
| Pharaoh and his officials | `pharaoh_and_officials` | 14 | 1 | 59 | Adam | `pNInz6obpgDQGcFmaJgB` | american | alias to exodus_pharaoh | new to Exodus, reuses account voice |
| Joshua | `joshua` | 32 | 1 | 32 | Philip | `exurTFaGNF2gnRcPNH8I` | american | role | new to Exodus, reuses approved voice |
| Egyptian magicians | `magicians` | 8 | 1 | 26 | Will | `bIHbv24MWmeRgasZH58o` | american | alias to exodus_work_groups | new to Exodus, reuses account voice |

## Shared speaker ids
`pharaoh`, `joseph`, `the_people` and `heralds` are also used in Genesis or John recordings with other voices. A global voice for them would mislabel those books, so the Exodus recorder maps them **only for Exodus**: pharaoh to exodus_pharaoh (Adam), joseph to governor_joseph (Hale), the_people to crowd (Jeremy), and heralds to exodus_heralds (Liam). Group ids new to Exodus got aliases in voices.json. moses_and_aaron and moses_and_the_israelites go to moses. the_egyptians goes to crowd, pharaoh_and_officials to exodus_pharaoh, and taskmasters_and_foremen to taskmasters. israelite_foremen, pharaohs_officials, magicians and skilled_craftsmen go to exodus_work_groups (Will). The cast id pharaohs-daughter goes to pharaohs_daughter. `tests/voice-speakers.test.ts` passes (6 of 6).

## Judgement calls for Barry (easy to change before recording)
1. **Moses = Eric.** Eric's only other part is Adam (Genesis 2–3). The alternative is Brian (Deep, Resonant), who is Jethro here and Boaz in Ruth. Moses has about 17,000 characters in Exodus, and Numbers will reuse the voice.
2. **Combined lines go to the leader's voice.** "Moses and Aaron" (5 lines) and the Song of the Sea by "Moses and the Israelites" (15:1–18) are read by Moses. That follows the Ruth precedent, where Ruth and Orpah together were read by Ruth's voice. The alternative is the crowd voice (Jeremy) for the Song.
3. **The Egyptians and the Israelites share the crowd voice (Jeremy)**, as requested. Both groups speak in chapter 14. The alternative is Harry for the Egyptians.
4. **Miriam = Matilda (middle-aged).** One voice covers both the young sister at 2:7 and the older prophetess at 15:21.
5. **Three voices are new to the app:** Chris for Aaron, Matilda for Miriam and Laura for Jethro's daughters.


---

# Update: minimal BASE CAST (Barry, Dec 12, 2026, 5:15 AM CT), supersedes the per-character cast above

Settings only. No audio was recorded or re-recorded, and no text-to-speech was called. ElevenLabs was only read (voice details for Will and Bella, and the subscription balance).

## Base cast
| Base role | Voice | Voice id | Accent |
|---|---|---|---|
| Narrator | Roger | CwhRBWXzGAHq8TQ4Fs17 | american |
| The LORD | Bill | pqHfZKP75CvOlQylNhV4 | american |
| Jesus (not in Exodus) | Bradley | RexqLjNzkCjWogguKyff | american |
| Satan (not in Exodus) | Callum | N2lVS1w4EtoT3dr4eOWO | american |
| Generic male (generic_male) | Will | bIHbv24MWmeRgasZH58o | american |
| Generic female (generic_female) | Bella | hpp4J3VqNfWAUOO0d1Us | american |

## Result
- All **26** Exodus 1-40 speaker ids map to a base-cast voice: narrator to Roger, the LORD to Bill, 19 male roles to Will, and 5 female roles to Bella (midwives, Pharaoh's daughter, Miriam, Zipporah, Jethro's daughters).
- **No British voices.** Every mapped voice is labelled american by ElevenLabs.
- The map is Exodus-only, in scripts/record-exodus-audio.py (base_role). Other books' roles in voices.json are unchanged, and Bella stays Eve in Genesis.
- generic_male and generic_female are new roles in voices.json. They are roles, not narrator covers, so they are not listed in tests/fixtures/voice-speaker-allowlist.json. That file only lists speakers that fall back to the narrator, and listing a role there fails tests/voice-speakers.test.ts.

| Speaker id | Chapters | Segments | Characters | Base role | Voice | Voice id | Accent |
|---|---|---|---|---|---|---|---|
| `the_lord` | 3, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 40 | 99 | 68,383 | the_lord | Bill | `pqHfZKP75CvOlQylNhV4` | american |
| `narrator` | 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 24, 25, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40 | 270 | 57,122 | narrator | Roger | `CwhRBWXzGAHq8TQ4Fs17` | american |
| `moses` | 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14, 16, 17, 18, 19, 20, 24, 32, 33, 34, 35, 36 | 77 | 14,160 | generic_male | Will | `bIHbv24MWmeRgasZH58o` | american |
| `pharaoh` | 1, 5, 8, 9, 10, 12 | 25 | 2,697 | generic_male | Will | `bIHbv24MWmeRgasZH58o` | american |
| `moses_and_the_israelites` | 15 | 1 | 1,980 | generic_male | Will | `bIHbv24MWmeRgasZH58o` | american |
| `jethro` | 2, 4, 18 | 8 | 1,565 | generic_male | Will | `bIHbv24MWmeRgasZH58o` | american |
| `the_people` | 14, 15, 16, 17, 19, 20, 24, 32 | 15 | 1,164 | generic_male | Will | `bIHbv24MWmeRgasZH58o` | american |
| `moses_and_aaron` | 5, 10, 16 | 5 | 1,137 | generic_male | Will | `bIHbv24MWmeRgasZH58o` | american |
| `aaron` | 32 | 4 | 507 | generic_male | Will | `bIHbv24MWmeRgasZH58o` | american |
| `israelite_foremen` | 5 | 3 | 349 | generic_male | Will | `bIHbv24MWmeRgasZH58o` | american |
| `taskmasters` | 5 | 3 | 202 | generic_male | Will | `bIHbv24MWmeRgasZH58o` | american |
| `miriam` | 2, 15 | 2 | 162 | generic_female | Bella | `hpp4J3VqNfWAUOO0d1Us` | american |
| `taskmasters_and_foremen` | 5 | 1 | 158 | generic_male | Will | `bIHbv24MWmeRgasZH58o` | american |
| `pharaohs_officials` | 10 | 1 | 153 | generic_male | Will | `bIHbv24MWmeRgasZH58o` | american |
| `pharaohs_daughter` | 2 | 4 | 136 | generic_female | Bella | `hpp4J3VqNfWAUOO0d1Us` | american |
| `the_egyptians` | 12, 14 | 4 | 118 | generic_male | Will | `bIHbv24MWmeRgasZH58o` | american |
| `midwives` | 1 | 1 | 112 | generic_female | Bella | `hpp4J3VqNfWAUOO0d1Us` | american |
| `hebrew_man` | 2 | 1 | 93 | generic_male | Will | `bIHbv24MWmeRgasZH58o` | american |
| `skilled_craftsmen` | 36 | 1 | 92 | generic_male | Will | `bIHbv24MWmeRgasZH58o` | american |
| `jethros_daughters` | 2 | 2 | 90 | generic_female | Bella | `hpp4J3VqNfWAUOO0d1Us` | american |
| `joseph` | 13 | 1 | 89 | generic_male | Will | `bIHbv24MWmeRgasZH58o` | american |
| `heralds` | 36 | 1 | 75 | generic_male | Will | `bIHbv24MWmeRgasZH58o` | american |
| `zipporah` | 4 | 2 | 63 | generic_female | Bella | `hpp4J3VqNfWAUOO0d1Us` | american |
| `pharaoh_and_officials` | 14 | 1 | 59 | generic_male | Will | `bIHbv24MWmeRgasZH58o` | american |
| `joshua` | 32 | 1 | 32 | generic_male | Will | `bIHbv24MWmeRgasZH58o` | american |
| `magicians` | 8 | 1 | 26 | generic_male | Will | `bIHbv24MWmeRgasZH58o` | american |

## Patch plan (not run)
A recorded Exodus 1-10 clip is kept only if it was already recorded in its base-cast voice. Narrator (Roger), the LORD (Bill) and the lines already in Will (Israelite foremen, Pharaoh's officials, magicians) are kept: 165 segments. The midwives line (Juliet) is not kept, because the female voice is now Bella.

| Speaker (1-10) | Segments to re-record | Characters | Recorded in | New voice |
|---|---|---|---|---|
| `moses` | 28 | 2,881 | Eric | Will |
| `pharaoh` | 24 | 2,510 | Adam | Will |
| `moses_and_aaron` | 4 | 897 | Eric | Will |
| `taskmasters` | 3 | 202 | Admiral Action | Will |
| `taskmasters_and_foremen` | 1 | 158 | Admiral Action | Will |
| `pharaohs_daughter` | 4 | 136 | Molly | Bella |
| `jethro` | 4 | 134 | Brian | Will |
| `midwives` | 1 | 112 | Juliet | Bella |
| `hebrew_man` | 1 | 93 | Harry | Will |
| `jethros_daughters` | 2 | 90 | Laura | Bella |
| `miriam` | 1 | 71 | Matilda | Bella |
| `zipporah` | 2 | 63 | Fiona | Bella |

| Work | Segments | Characters | Credits (est. 0.44/char) |
|---|---|---|---|
| Patch Exodus 1-10 | 75 | 7,347 | ~3,233 |
| Record Exodus 11-40 (all segments) | 294 | 115,208 | ~50,692 |
| **Total** | **369** | **122,555** | **~53,924** |

Segments to re-record in 1-10: 1:9 pharaoh (Adam to Will); 1:9-10 pharaoh (Adam to Will); 1:16 pharaoh (Adam to Will); 1:18 pharaoh (Adam to Will); 1:19 midwives (Juliet to Bella); 1:22 pharaoh (Adam to Will); 2:6 pharaohs_daughter (Molly to Bella); 2:7 miriam (Matilda to Bella); 2:8 pharaohs_daughter (Molly to Bella); 2:9 pharaohs_daughter (Molly to Bella); 2:10 pharaohs_daughter (Molly to Bella); 2:13 moses (Eric to Will); 2:14 hebrew_man (Harry to Will); 2:14 moses (Eric to Will); 2:18 jethro (Brian to Will); 2:19 jethros_daughters (Laura to Bella); 2:19 jethros_daughters (Laura to Bella); 2:20 jethro (Brian to Will); 2:20 jethro (Brian to Will); 2:22 moses (Eric to Will); 3:3 moses (Eric to Will); 3:4 moses (Eric to Will); 3:11 moses (Eric to Will); 3:13 moses (Eric to Will); 4:1 moses (Eric to Will); 4:2 moses (Eric to Will); 4:10 moses (Eric to Will); 4:10 moses (Eric to Will); 4:13 moses (Eric to Will); 4:18 moses (Eric to Will); 4:18 jethro (Brian to Will); 4:25 zipporah (Fiona to Bella); 4:26 zipporah (Fiona to Bella); 5:1 moses_and_aaron (Eric to Will); 5:2 pharaoh (Adam to Will); 5:3 moses_and_aaron (Eric to Will); 5:3 moses_and_aaron (Eric to Will); 5:4 pharaoh (Adam to Will); 5:5 pharaoh (Adam to Will); 5:7-9 pharaoh (Adam to Will); 5:10-11 taskmasters_and_foremen (Admiral Action to Will); 5:13 taskmasters (Admiral Action to Will); 5:14 taskmasters (Admiral Action to Will); 5:17 pharaoh (Adam to Will); 5:17-18 pharaoh (Adam to Will); 5:19 taskmasters (Admiral Action to Will); 5:22-23 moses (Eric to Will); 6:12 moses (Eric to Will); 6:30 moses (Eric to Will); 8:8 pharaoh (Adam to Will); 8:9 moses (Eric to Will); 8:10 pharaoh (Adam to Will); 8:10 moses (Eric to Will); 8:10-11 moses (Eric to Will); 8:25 pharaoh (Adam to Will); 8:26-27 moses (Eric to Will); 8:28 pharaoh (Adam to Will); 8:29 moses (Eric to Will); 8:29 moses (Eric to Will); 9:27 pharaoh (Adam to Will); 9:27-28 pharaoh (Adam to Will); 9:29-30 moses (Eric to Will); 10:3-6 moses_and_aaron (Eric to Will); 10:8 pharaoh (Adam to Will); 10:8 pharaoh (Adam to Will); 10:9 moses (Eric to Will); 10:9 moses (Eric to Will); 10:10-11 pharaoh (Adam to Will); 10:16-17 pharaoh (Adam to Will); 10:24 pharaoh (Adam to Will); 10:25-26 moses (Eric to Will); 10:28 pharaoh (Adam to Will); 10:28 pharaoh (Adam to Will); 10:29 moses (Eric to Will); 10:29 moses (Eric to Will).

Machine-readable plan: docs/exodus-base-cast-patch-plan.json (copy in /workspace/exodus-audio-2026-12-12/).
