# Emmaus Biblical Pronunciation Dictionary (ElevenLabs)

Shared pronunciation dictionary for every Emmaus narration recording, across all 66 books.
Built Dec 20, 2026. **No ElevenLabs API calls were made while building it.**

## Files

| File | Purpose |
| --- | --- |
| `data/pronunciation-dictionary.tsv` | **Source of truth.** One curated entry per line: `grapheme`, `alias`, `ipa`, `say`, `group`, `note` (tab-separated). Edit this file only. |
| `data/elevenlabs-biblical-pronunciation.pls` | Generated W3C PLS lexicon uploaded to ElevenLabs. |
| `src/data/pronunciation-guide.json` | Generated reader-friendly mirror (same terms, same order) with syllables such as `"JOHB (long O, rhymes with robe)"` and `"mel-KIZ-eh-dek"`, for a future in-app tap-to-pronounce helper. |
| `data/elevenlabs-pronunciation-dictionary.json` | Saved `pronunciation_dictionary_id` + `version_id` after upload (empty until then). Not secret. |
| `scripts/build-pronunciation-dictionary.mjs` | Regenerates the .pls and guide JSON; `--check`, `--preview "text"`, `--coverage`. |
| `scripts/upload-pronunciation-dictionary.mjs` | Dry run by default; `--upload` uploads once; `--upload --update` pushes changed rules; `--status`. |
| `scripts/lib/pronunciationDictionary.mjs`, `scripts/lib/pronunciation_dictionary.py`, `src/lib/speech/pronunciationDictionary.ts` | Helpers that add the dictionary to ElevenLabs requests. |
| `tests/pronunciation-dictionary.test.ts` | Validates XML/PLS structure, standing rules, coverage, and PLS/JSON sync. |

## Why alias rules (not IPA phonemes)

Emmaus records with `eleven_multilingual_v2`. ElevenLabs' pronunciation-dictionary guide says
phoneme tags only work with `eleven_v4`, `eleven_v4_turbo`, `eleven_flash_v2`, and `eleven_v3`;
other models skip dictionary phoneme tags and use the default pronunciation, and alias tags
should be used instead. So the .pls declares `alphabet="ipa"` as a W3C lexicon but contains
only `<alias>` respellings (for example `Job` -> `Jobe`). The IPA for each term is kept in the
TSV and the guide JSON for reference, in case the recording model ever changes.

Other ElevenLabs rules the dictionary relies on:
- Matching is **case sensitive** and whole-word, so `Job` is fixed while lowercase `job` (work) and `Jobab` are untouched.
- Rules are checked top to bottom and only the first match is used, so phrases (`Caesarea Philippi`, `Talitha koum`, `Job’s`) are listed before the single words inside them.
- Up to 3 dictionary locators can be sent per request.

Alias respellings use spaces between syllables and CAPS on the stressed syllable, and avoid
hyphens (hyphens and dashes can be read as short pauses).

## Standing rules

- **Job / Job’s / Job's**: long O, rhymes with "robe" (`/dʒoʊb/`), never like the word for work. Alias `Jobe`, the same respelling the Exodus recorder already applies.
- **kilometers / kilometer** (also `kilometres`, `kilometre`, and the `km` abbreviation used in map route text): American English, stress on the first syllable (`/kɪˈlɑmɪtərz/`), alias `KILL uh meeters`.

## Coverage

226 entries: standing rules, Pentateuch and historical books, poetry and prophets, Gospels and
Acts, and epistles and Revelation. Spellings follow the BSB text (for example `Xerxes` for
Ahasuerus, `Kebar` for Chebar, `Susa` for Shushan). A few terms not in the BSB text (Ahasuerus,
Shushan, Chebar, Melita, Maranatha, Pergamos) are kept for authored notes and future use.
`node scripts/build-pronunciation-dictionary.mjs --coverage` lists which entries match current text.

## Before tomorrow night's recording batch (after credits reset Mon Dec 21, 2026, 8:02 PM CT)

1. Regenerate and check:
   ```
   node scripts/build-pronunciation-dictionary.mjs
   node scripts/build-pronunciation-dictionary.mjs --check
   npx vitest run tests/pronunciation-dictionary.test.ts
   ```
2. Dry run (no network call): `node scripts/upload-pronunciation-dictionary.mjs`
3. Upload once (needs `ELEVENLABS_API_KEY` in the environment; the key is never printed):
   ```
   node scripts/upload-pronunciation-dictionary.mjs --upload
   ```
   This saves `pronunciation_dictionary_id` and `version_id` to `data/elevenlabs-pronunciation-dictionary.json`. Commit that file.
4. From then on every ElevenLabs TTS request made by these automatically includes
   `pronunciation_dictionary_locators`:
   - `scripts/record-exodus-audio.py`, `scripts/record-ruth-base-cast.py`
   - `scripts/generate-genesis-4-10-audio.py`, `scripts/generate-john-jesus-audio.py`, `scripts/generate-john-other-audio.py`, `scripts/generate-ot-book-audio.py`
   - the server speech route `src/lib/speech/speechRoute.ts` (live passage, segment, and journey speech)

   Until the ids are saved, request bodies stay exactly `{"text", "model_id"}`, so nothing changes.
   New per-book recording scripts should build their body with `tts_body(text, MODEL)` from
   `scripts/lib/pronunciation_dictionary.py`.
   Env overrides (for example on Vercel): `ELEVENLABS_PRONUNCIATION_DICTIONARY_ID` and
   `ELEVENLABS_PRONUNCIATION_DICTIONARY_VERSION_ID`.
5. Audition a short sample (Job, Melchizedek, Nebuchadnezzar, kilometers) before the full batch.
   Alias respellings can vary by voice, so adjust the TSV if any voice reads one oddly.

## Changing or adding entries

1. Edit `data/pronunciation-dictionary.tsv` (keep phrases above the single words they contain).
2. `node scripts/build-pronunciation-dictionary.mjs`, then run the test.
3. After the first upload, push the changes as a new dictionary version:
   `node scripts/upload-pronunciation-dictionary.mjs --upload --update`, then commit the saved new `version_id`.
   Note: `--update` adds or replaces rules but does not delete removed ones; removing a rule means
   uploading a fresh dictionary with `--upload` after clearing the saved ids.

The speaker check (`scripts/speaker-check.mjs`) still runs before recording as usual; the
Definition of Done also asks for narration scripts to be checked against this dictionary.
