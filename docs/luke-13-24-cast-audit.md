# Luke 13–24 cast audit

Audited 2026-12-12 (CT) before any further recording, per Barry's standing rule: every speaking role is checked against its assigned voice, missing voices are flagged and filled, and no British voices are used.

**Result: every speaking role in Luke 13–24 has an assigned, approved voice. There are no British voices, no narrator (Roger) fallbacks and no new library voices.** All 358 segments in chapters 13–24 were already recorded (commit 1392a80) with the voices below. Zacchaeus was re-recorded as Tyler (43fafe4). No new recording was needed, so no credits were spent in this audit.

Sources checked:
- the narration script `src/data/narration-scripts/luke.json`;
- the per-clip voice ids in `/workspace/luke-audio/audio-usage.json` (the recorder's log of every take);
- the chapter entries `luke-13` … `luke-24` in `src/data/audio.json`;
- `src/data/voices.json`;
- the recorder role maps in `/workspace/luke-audio/record-luke.py` (`SPEAKER_ROLE`, and `LATER_ROLE` for chapters 13–24).

Luke keeps one cast for the whole book. Chapters 1–12 are unchanged.

## Roles, voices and where they resolve

| Script speaker | Voice | Voice id | Lines | Chapters | Resolves via |
|---|---|---|---|---|---|
| narrator | Roger | CwhRBWXzGAHq8TQ4Fs17 | 176 | 13–24 | role narrator |
| jesus | Bradley | RexqLjNzkCjWogguKyff | 103 | 13–24 | role jesus |
| pharisees, scribes, chief_priests, chief_priests_and_scribes, scribes_and_pharisees, the_council, rulers, sadducees | Odom | gPiEpcKoaZywgOzc0Zn9 | 16 | 13–23 | recorder role map → pharisee |
| spies | Odom | gPiEpcKoaZywgOzc0Zn9 | 3 | 20 | **filled:** alias → pharisee |
| the_people, soldiers, guards | Jeremy | snODv2VnG1inLn1Ba0dk | 9 | 18–23 | recorder role map → crowd |
| a_guest, owners, ten_lepers | Jeremy | snODv2VnG1inLn1Ba0dk | 3 | 14, 17, 19 | **filled:** alias → crowd |
| someone, another_man | Jeremy | snODv2VnG1inLn1Ba0dk | 4 | 13–22 | by chapter (shared id, see below) |
| peter | Brian S. | PGoKnSD4gKn2aS99wOR2 | 7 | 18–22 | role peter |
| peter_and_john | Brian S. | PGoKnSD4gKn2aS99wOR2 | 1 | 22 | **filled:** alias → peter |
| pilate | Jerry B. | Dg1lUQiSAGVHkoQMG3QX | 4 | 23 | role pilate |
| centurion | Philip | exurTFaGNF2gnRcPNH8I | 1 | 23 | role centurion |
| apostles, the_eleven | Will | bIHbv24MWmeRgasZH58o | 2 | 17, 24 | **filled:** alias → generic_male (new role) |
| disciples, two_disciples | Will | bIHbv24MWmeRgasZH58o | 13 | 17–24 | by chapter (shared id) |
| cleopas | Brian | nPczCjzI2devNBz1zQrb | 1 | 24 | **filled:** role cleopas |
| blind_man | Liam | TX3LPaxmHKxFdv7VOQHJ | 4 | 18 | **filled:** role blind_man |
| synagogue_leader | Adam | pNInz6obpgDQGcFmaJgB | 2 | 13 | **filled:** role synagogue_leader |
| rich_ruler | Charlie (Australian, not British) | IKne3meq5aSn9XLyUdCD | 2 | 18 | **filled:** role rich_ruler |
| zacchaeus | Tyler | I1ejplf72DWHJzwAiw4n | 1 | 19 | role zacchaeus (43fafe4) |
| criminal (23:39, mocks) | Harry | SOYHLrjzK2X1ezoPC6cr | 2 | 23 | **filled:** role criminal |
| the_thief (23:40–42, repents) | Admiral Action | GLSWsaquVBsIPLPPRi2s | 2 | 23 | **filled:** role the_thief |
| angels | Jason | FmtiHEcHpocK7YiZwa46 | 1 | 24 | by chapter (shared id) |
| servant_girl | Jessica | cgSgspJ2msm6clMCkdW9 | 1 | 22 | by chapter (shared id) |

## Flags and fills

1. **Fixed before this audit:** in the first run, 7 clips (synagogue_leader ×2, someone ×2, a_guest, apostles, ten_lepers) were recorded in Roger because those speakers had no voice. They were set aside in `/workspace/luke-audio/rejected-roger-fallback/` and re-recorded with the approved voices before Luke 13 was stitched. Every clip in chapters 13–24 now matches its approved voice id.
2. **Filled in `voices.json`:** 13 speakers were on the narrator-fallback allowlist as "unreviewed" even though they were recorded with their approved voices. Six roles that only Luke uses were added: blind_man, cleopas, synagogue_leader, rich_ruler, criminal and the_thief. A generic_male role (Will) was added, which is part of the core cast. Seven aliases were added: peter_and_john → peter, spies → pharisee, a_guest, owners and ten_lepers → crowd, and apostles and the_eleven → generic_male. All 13 were removed from the allowlist.
3. **Shared ids, voiced by book:** disciples, two_disciples, angels, servant_girl, someone and another_man are also used in John, Luke 1–12 or Genesis, where they were recorded as the narrator. A global role would mislabel those recordings, so the recorder maps these ids per chapter (`LATER_ROLE`). They are now listed in their own allowlist group, `shared-ids-voiced-by-book`, with that reason.
4. **No roles outside the table:** every role is covered by the approved table, so generic Will and Bella did not need to fill in for anyone. Bella (generic female) has no lines in Luke 13–24.
5. **Non-human voices:** there are no animal or demon lines in chapters 13–24. The only non-human speakers are the angels at the tomb (Luke 24:23), cast as Jason under the approved table.
6. **No British voices:** every voice above is American except Charlie, who is Australian. George, Daniel, Alice and Lily (British) are not used, and neither are Kai or Chris.
7. **Pronunciation:** "Job" does not occur in Luke 13–24.
8. **BSB text:** the spoken text of each chapter matches the official BSB chapter text, ignoring outer quotation marks. Luke 17:36 and 23:17 are blank in the BSB and have no audio.

## Levelling

Per-voice levelling, done line by line with the v2 engine in `/workspace/voice-levelling-2026-12-12/v2/`, has been run on all 12 chapters (Luke 13–24). That is commit 40ad41a on `voice-levelling-bundle-2026-12-12`, which is not yet merged into this bundle. Results are in `measure-after-luke.json`:

- every file measures -23.0 LUFS;
- true peak ranges from -1.7 to -3.5 dBFS;
- the worst line is within 1.09 LU of the narrator;
- no line is more than 1.5 LU off.
