# Scene audio

Public-domain recordings for mapped passages live in this folder.

## Expected file (not in the repository yet)

- `public/audio/john-21-voice-test.mp3` was an earlier single-voice John 21 test using a rejected Jesus voice. The file was never added to the repository, and its audio.json entry was removed on 2026-11-21 when the full John narration was wired in.

The audio map at `src/data/audio.json` already points at `/audio/john-21-voice-test.mp3`. Until this file is added here, `GET /api/speech?ref=John+21` returns 404.

## Saved recordings (played directly, no ElevenLabs)

- `public/audio/genesis-1-1-31.m4a` — Genesis 1:1–31 chapter reading, multi-voice (Roger = narrator, Bill = the LORD), played on the Genesis 1 chapter page. Frame timings in `src/data/audio.json` were measured from this file.
- `public/audio/genesis-3-1-24.m4a` — Genesis 3:1–24 chapter reading, multi-voice (Roger = narrator, Bill = the LORD, Callum = Satan/the serpent, Eric = Adam, Bella = Eve), played on the Genesis 3 chapter page. Frame timings in `src/data/audio.json` were measured from this file.
- `public/audio/genesis-12-1-9.m4a` — Genesis 12:1–9, multi-voice (Roger = narrator, Bill = the LORD), used by Play audio on Abram's journey. Frame timings in `src/data/audio.json` were measured from this file.
- `public/audio/journey-haran-to-shechem.m4a` — the authored Haran-to-Canaan journey description (Roger / narrator), used by the journey Listen button.

- `public/audio/map-ancient-near-east.m4a` — narrator (Roger) reading the Ancient Near East map context.
- `public/audio/map-galilee-judea.m4a` — narrator (Roger) reading the Galilee and Judea map context.
- `public/audio/map-bethlehem.m4a` — narrator (Roger) reading the Around Bethlehem map context.

The scene page plays these files from `/audio/...`. `GET /api/speech` and `GET /api/speech/journey` redirect to the same files when they exist, and only synthesize with ElevenLabs if a mapping has no saved recording.

Do not commit ESV audio. ESV audio must be streamed live through the ESV proxy and must never be stored or cached.

## ElevenLabs voices

Public default voice IDs live in `src/data/voices.json` and may be overridden by server env vars (no `NEXT_PUBLIC_` prefix). The API key is the only secret and must stay in `ELEVENLABS_API_KEY` on the server (for example, in Vercel).

| Env var | Default ElevenLabs voice | Used for |
| --- | --- | --- |
| `ELEVENLABS_API_KEY` | (account key, env only) | Required for any TTS |
| `ELEVENLABS_VOICE_NARRATOR` | **Roger** (`CwhRBWXzGAHq8TQ4Fs17`) | Narrator, speech tags, and the final fallback for every role |
| `ELEVENLABS_VOICE_JESUS` | **Bradley** (`RexqLjNzkCjWogguKyff`, "Bradley - Earnest Narrator", ElevenLabs community library; add it to the account's voices before generating) | Jesus, and the fallback divine voice for the LORD |
| `ELEVENLABS_VOICE_PETER` | **Brian** (`PGoKnSD4gKn2aS99wOR2`) | Peter, and the default voice for Abram |
| `ELEVENLABS_VOICE_GOD` | **Bill** (`pqHfZKP75CvOlQylNhV4`) | The LORD |
| `ELEVENLABS_VOICE_SATAN` | **Callum** (`N2lVS1w4EtoT3dr4eOWO`) | Satan, appearing only as the serpent |
| `ELEVENLABS_VOICE_ADAM` | **Eric** (`cjVigY5qzO86Huf0OWal`) | Adam (the man) |
| `ELEVENLABS_VOICE_EVE` | **Bella** (`hpp4J3VqNfWAUOO0d1Us`) | Eve (the woman) |
| `ELEVENLABS_VOICE_ABRAM` | none (falls back to Brian, then Roger) | Optional dedicated voice for Abram |
| `ELEVENLABS_VOICE_PHARAOH` | none (falls back to Roger) | Optional dedicated voice for Pharaoh |

Fallback order (env var if set, otherwise that slot's default ID):

- **the_lord:** `ELEVENLABS_VOICE_GOD` (Bill) → `ELEVENLABS_VOICE_JESUS` (Bradley) → `ELEVENLABS_VOICE_NARRATOR` (Roger)
- **satan:** `ELEVENLABS_VOICE_SATAN` (Callum) → `ELEVENLABS_VOICE_NARRATOR` (Roger)
- **adam:** `ELEVENLABS_VOICE_ADAM` (Eric) → `ELEVENLABS_VOICE_NARRATOR` (Roger)
- **eve:** `ELEVENLABS_VOICE_EVE` (Bella) → `ELEVENLABS_VOICE_NARRATOR` (Roger)
- **abram:** `ELEVENLABS_VOICE_ABRAM` → `ELEVENLABS_VOICE_PETER` (Brian) → `ELEVENLABS_VOICE_NARRATOR` (Roger)
- **pharaoh:** `ELEVENLABS_VOICE_PHARAOH` → `ELEVENLABS_VOICE_NARRATOR` (Roger)
- Any other role falls back to the narrator (Roger).

The Genesis 12 scene is **verses 1–9 only**. In that range the LORD speaks twice and Abram and Pharaoh have no dialogue, so Abram and Pharaoh env vars are reserved for a later 10–20 pass.

Genesis 12 TTS is synthesized one segment at a time (under the Free-plan concurrency limit of 2) and returned as a single `audio/mpeg` stream. Same-format MP3 frames from the same model are concatenated; joints may have a tiny click.

## Genesis 3 scene clips (cut from the approved chapter reading)

`genesis-3-1-22.m4a` (The Fall, Genesis 3:1-22) and `genesis-3-23-24.m4a` (East of Eden, Genesis 3:23-24) are trimmed copies of the approved `genesis-3-1-24.m4a` chapter reading (Bill as the LORD, Callum as the serpent, Eric, Bella, Roger narrating). They were cut with ffmpeg at the measured segment boundary (192.0 s, in a natural pause between verse 22 and verse 23). No new ElevenLabs audio was generated. The chapter page still plays the full chapter file.

## Genesis 2 (Garden of Eden)

`genesis-2-1-25.m4a` is the BSB Genesis 2:1-25 reading, approved by Barry on 2026-11-21. It was made with the same pipeline as Genesis 3 (eleven_multilingual_v2, one request per speaker segment, measured 1152-sample frame timings, 64 kb/s mono AAC). Cast: Roger narrates, Bill speaks the LORD God's words (2:16-17, 2:18), and Eric speaks Adam's words (2:23). There are 14 segments and 2,965 characters were sent, with no re-rolls. The Garden of Eden scene (`entries[]`, `genesis-2-garden`) and the Genesis 2 chapter page (`chapters[]`, `genesis-2`) both play this file.

## Old Testament book beats

`public/audio/ot-books/<book>.m4a` are one-clip-per-book narrations of the home-page Old Testament beats (Genesis–Malachi). They were generated once with Roger (`CwhRBWXzGAHq8TQ4Fs17`) and `eleven_multilingual_v2`, using the same settings as the Genesis 2/3 pipeline (`{text, model_id}` only), then encoded as 64 kb/s mono AAC with +faststart and measured 1152-sample frame timings. Texts live in `src/lib/otBooks.ts` (own words, no ESV quotes). Timings and paths are in `src/data/ot-book-audio.json`. The generator is `scripts/generate-ot-book-audio.py`; existing files are skipped so each clip is made only once. Usage totals (no secrets) are in `public/audio/ot-books-usage.json`.

## John: full multi-voice narration (wired)

- **Jesus clips:** `public/audio/john/<sceneId>/<NN>-jesus.mp3` (186 clips, Bradley `RexqLjNzkCjWogguKyff`). Approved 2026-11-21 at 7:59 PM CT, made by `scripts/generate-john-jesus-audio.py`, manifest `src/data/john-jesus-audio.json`.
- **Narrator and other speakers:** `public/audio/john/<sceneId>/<NN>-<speaker>.mp3` (631 clips, 53,283 characters, under the hard cap of 56,000). Approved 2026-11-21 at 8:21 PM CT, made by `scripts/generate-john-other-audio.py`, manifest `src/data/john-segment-audio.json`.
  - **Voices:** these resolve exactly like `src/lib/speech/voices.ts`: Roger is the narrator, Brian is Peter, and Bill is the LORD (the voice from heaven, 12:28).
  - **Uncast roles:** every role without its own entry in `voices.json` falls back to Roger. That covers John the Baptist, Pilate, the Samaritan woman, Martha, Mary Magdalene, Thomas, the crowds, the Pharisees and the rest.
- **Model:** `eleven_multilingual_v2` with default settings, the same as Genesis. The text is each script segment verbatim (BSB with only the quote marks stripped).
- **Stitched files:** `scripts/stitch-john-audio.py` (no ElevenLabs calls) joins the clips in script order with 0.25 s gaps into AAC 64k mono 44.1 kHz files, like Genesis.
  - One file per scene: `public/audio/john-scene-<sceneId>.m4a`.
  - One file per chapter: `public/audio/john-<n>-1-<last>.m4a`.
  - All of them are wired into `src/data/audio.json` (scenes in `entries`, chapters in `chapters`) with measured per-segment frame timings.
  - The per-segment clips are kept, so any role can be recast and re-stitched without re-rendering the others.

## Mandatory levelling step (Barry, Dec 12, 2026)

Every chapter of audio in every book must go through **per-voice level normalization** before the chapter counts as done, whether or not anything is flagged. Quiet or loud voices are evened out against the narrator, using gain only on the same takes (no re-recording, no credits). After that, the chapter is levelled as a whole to -22.8 LUFS, with peaks at or under -1 dBFS. The step is built into `scripts/level_chapter.py` (`stitch_levelled`) and is always on in `scripts/record-exodus-audio.py`; it cannot be skipped. Per-chapter reports of every adjusted clip are written to the recording folder (`voice-levelling/<book>-<ch>.json`). Finished chapters can be rebuilt from the saved clips for free with `scripts/record-exodus-audio.py exodus <through> --rebuild`.

## Speaker-change pause (Barry, Dec 12, 2026)

When the speaker changes between two non-narrator characters, `stitch_levelled` in `scripts/level_chapter.py` inserts about 0.6 s of silence instead of the usual 0.25 s. The length is the `speaker_change_gap` parameter (default `SPEAKER_CHANGE_GAP = 0.6`). Chapters already built keep their old 0.25 s gaps until they are rebuilt.
