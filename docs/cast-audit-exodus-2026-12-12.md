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
