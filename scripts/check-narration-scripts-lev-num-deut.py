#!/usr/bin/env python3
"""Coverage + text check for the Leviticus, Numbers and Deuteronomy narration scripts.

For every scene in src/data/ot-scenes/<book>.json it checks that the script
  * has the same sceneId and passage, in the same order,
  * rebuilds the BSB exactly: the segments, with the outer quotation marks restored
    (open mark unless continued, close mark unless unclosed) and joined with one space,
    equal the verses of the passage joined with one space, so no verse is skipped,
    repeated or reworded,
  * labels every verse of the passage in at least one segment, in order, and every
    segment's text is an exact substring of its labelled verses (outer quotes aside),
  * uses the same keys as the Exodus script (speaker, chapter, verses, quoted, text,
    plus unclosed/continued when needed),
  * uses only speaker ids that are mapped to one of the four base voices
    (narrator Roger, the LORD Bill, every other male Will, every other female Bella),
  * never labels a generic "speaker".
Exit code 1 on any failure. Never calls any API.
"""
from __future__ import annotations

import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / "src" / "data"
OPEN, CLOSE = "\u201c", "\u201d"

# speaker id -> base voice. Roger = narrator, Bill = the LORD, Will = every other male, Bella = every other female.
VOICE = {
    "narrator": "Roger",
    # Non-human speaker: Barry decided on 2026-12-12 that Balaam's donkey is read by the narrator.
    "the_donkey": "Roger",
    "the_lord": "Bill",
}
for _id in (
    # individual men
    "moses", "aaron", "joshua", "caleb", "korah", "balaam", "balak", "hobab", "eleazar", "a_young_man",
    # pairs and groups of men (and mixed groups), read by the one male voice
    "dathan_and_abiram", "joshua_and_caleb", "moses_and_aaron", "moses_and_the_elders",
    "moses_and_the_levitical_priests", "miriam_and_aaron", "balaks_messengers", "israels_messengers",
    "moabites", "the_commanders", "the_edomites", "the_family_heads_of_gilead", "the_israelites",
    "the_people", "the_poets", "the_reubenites_and_gadites", "the_spies", "the_unclean_men",
):
    VOICE[_id] = "Will"
for _id in ("zelophehads_daughters",):
    VOICE[_id] = "Bella"
GENERIC = {"speaker"}
EXODUS_KEYS = {"speaker", "chapter", "verses", "quoted", "text"}
OPTIONAL_KEYS = {"unclosed", "continued"}


def norm(s: str) -> str:
    return " ".join(s.split())


def parse_passage(passage: str, book: str):
    m = re.match(rf"^{re.escape(book)} (\d+):(\d+)(?:-(?:(\d+):)?(\d+))?$", passage)
    if not m:
        raise SystemExit(f"unparseable passage {passage!r}")
    c1, v1 = int(m.group(1)), int(m.group(2))
    c2 = int(m.group(3)) if m.group(3) else c1
    v2 = int(m.group(4)) if m.group(4) else v1
    return c1, v1, c2, v2


def verse_label(label: str):
    a, _, b = label.partition("-")
    return int(a), int(b or a)


def check_book(slug: str, book: str):
    errs = []
    notes = {"scenes": 0, "segments": 0, "verses": 0}
    bsb = json.loads((DATA / f"bsb-{slug}.json").read_text())
    by = {(c["chapter"], v["verse"]): v["text"] for c in bsb["chapters"] for v in c["verses"]}
    last_verse = {}
    for (c, v) in by:
        last_verse[c] = max(last_verse.get(c, 0), v)
    scenes = json.loads((DATA / "ot-scenes" / f"{slug}.json").read_text())["scenes"]
    script = json.loads((DATA / "narration-scripts" / f"{slug}.json").read_text())
    got = script["scenes"]
    if [s["sceneId"] for s in got] != [s["id"] for s in scenes]:
        errs.append(f"{slug}: scene ids differ from ot-scenes ({len(got)} vs {len(scenes)})")
        return errs, notes
    covered_all = set()
    for sc, row in zip(got, scenes):
        sid = sc["sceneId"]
        if sc["passage"] != row["passage"]:
            errs.append(f"{sid}: passage {sc['passage']!r} != {row['passage']!r}")
        c1, v1, c2, v2 = parse_passage(row["passage"], book)
        verses = []
        for c in range(c1, c2 + 1):
            lo = v1 if c == c1 else 1
            hi = v2 if c == c2 else last_verse[c]
            for v in range(lo, hi + 1):
                if (c, v) not in by:
                    errs.append(f"{sid}: {book} {c}:{v} missing from BSB file")
                else:
                    verses.append((c, v))
        joined = norm(" ".join(by[k] for k in verses))
        pieces = []
        prev_key = (0, 0)
        covered = set()
        for i, seg in enumerate(sc["segments"]):
            keys = set(seg)
            if not EXODUS_KEYS <= keys or keys - EXODUS_KEYS - OPTIONAL_KEYS:
                errs.append(f"{sid}[{i}]: bad keys {sorted(keys)}")
            if seg["speaker"] in GENERIC or seg["speaker"] not in VOICE:
                errs.append(f"{sid}[{i}]: unmapped or generic speaker {seg['speaker']!r}")
            if seg["speaker"] == "the_lord" and not seg["quoted"]:
                errs.append(f"{sid}[{i}]: the_lord must be a quoted voice line")
            if seg["quoted"]:
                start = "" if seg.get("continued") else OPEN
                end = "" if seg.get("unclosed") else CLOSE
                pieces.append(start + norm(seg["text"]) + end)
            else:
                pieces.append(norm(seg["text"]))
            a, b = verse_label(seg["verses"])
            ch = seg["chapter"]
            if (ch, a) < prev_key:
                errs.append(f"{sid}[{i}]: verses go backwards at {ch}:{a}")
            prev_key = (ch, a)
            span = [(ch, v) for v in range(a, b + 1)]
            bad = [k for k in span if k not in verses]
            if bad:
                errs.append(f"{sid}[{i}]: labelled verses outside scene: {bad[:3]}")
                continue
            covered.update(span)
            seg_text = norm(seg["text"])
            if seg_text not in norm(" ".join(by[k] for k in span)):
                errs.append(f"{sid}[{i}] {ch}:{seg['verses']}: text is not an exact substring of the BSB verses")
        rebuilt = norm(" ".join(pieces))
        if rebuilt != joined:
            n = next((j for j, (x, y) in enumerate(zip(rebuilt, joined)) if x != y), min(len(rebuilt), len(joined)))
            errs.append(
                f"{sid}: rebuilt BSB != verses (len {len(rebuilt)} vs {len(joined)}), first diff at {n}: "
                f"{rebuilt[max(0, n - 40):n + 40]!r} vs {joined[max(0, n - 40):n + 40]!r}"
            )
        missing = [k for k in verses if k not in covered]
        if missing:
            errs.append(f"{sid}: verses with no segment: {missing[:5]}")
        covered_all |= covered
        notes["scenes"] += 1
        notes["segments"] += len(sc["segments"])
        notes["verses"] += len(verses)
    return errs, notes


def main():
    books = [("leviticus", "Leviticus"), ("numbers", "Numbers"), ("deuteronomy", "Deuteronomy")]
    failed = 0
    for slug, book in books:
        errs, notes = check_book(slug, book)
        print(f"{book}: {notes['scenes']} scenes, {notes['segments']} segments, {notes['verses']} verses checked")
        for e in errs[:400]:
            print("  FAIL", e)
        if len(errs) > 400:
            print(f"  ... {len(errs) - 40} more")
        failed += len(errs)
    print("CHECK FAILED" if failed else "CHECK OK: text exact, coverage complete, schema matches Exodus")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
