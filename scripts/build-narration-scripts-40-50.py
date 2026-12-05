#!/usr/bin/env python3
"""Build John-style speaker-marked BSB narration scripts for Genesis 40–50.

Segment text is official BSB wording with outer quotation marks stripped only.
Each segment includes a `chapter` field (John narration-script shape).
Nothing here calls ElevenLabs or writes audio.json.
"""
from __future__ import annotations
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BSB = json.loads((ROOT / "src/data/bsb-genesis-40-50.json").read_text())
OPEN, CLOSE = "\u201c", "\u201d"
OUT = ROOT / "src/data/narration-scripts/genesis-40-50.json"

# (sceneId, title-unused, chapter, start, end, speakers in top-level quote order)
SCENES = [
    ("joseph-in-prison", 40, 1, 23, ["joseph", "officials", "officials", "joseph", "cupbearer", "joseph", "baker", "joseph"]),
    ("pharaohs-dreams", 41, 1, 36, ["cupbearer", "pharaoh", "joseph", "joseph", "pharaoh", "joseph"]),
    ("joseph-over-egypt", 41, 37, 57, ["pharaoh", "pharaoh", "pharaoh", "heralds", "pharaoh", "joseph", "joseph", "pharaoh"]),
    ("brothers-in-egypt", 42, 1, 38, [
        "jacob", "jacob", "jacob", "jacob", "joseph", "brothers", "brothers", "joseph",
        "brothers", "brothers", "joseph", "joseph", "brothers", "joseph", "joseph",
        "brothers", "reuben", "brother", "brother", "brothers", "brothers", "jacob", "reuben", "jacob",
    ]),
    ("benjamin-goes-down", 43, 1, 34, [
        "jacob", "judah", "jacob", "jacob", "brothers", "judah", "jacob", "joseph",
        "brothers", "brothers", "brothers", "brothers", "steward", "steward",
        "joseph", "brothers", "brothers", "joseph", "joseph", "joseph",
    ]),
    ("the-silver-cup", 44, 1, 34, [
        "joseph", "joseph", "brothers", "brothers", "steward", "steward",
        "joseph", "joseph", "judah", "judah", "joseph", "judah",
    ]),
    ("joseph-reveals-himself", 45, 1, 28, [
        "joseph", "joseph", "joseph", "joseph", "joseph", "pharaoh", "joseph",
        "brothers", "brothers", "jacob", "jacob",
    ]),
    ("jacob-goes-to-egypt", 46, 1, 34, ["the_lord", "jacob", "the_lord", "the_lord", "jacob", "joseph"]),
    ("jacob-before-pharaoh", 47, 1, 31, [
        "joseph", "pharaoh", "brothers", "brothers", "brothers", "pharaoh", "pharaoh",
        "jacob", "jacob", "egyptians", "joseph", "joseph", "egyptians", "joseph",
        "egyptians", "egyptians", "jacob", "joseph", "jacob",
    ]),
    ("ephraim-and-manasseh", 48, 1, 22, [
        "messenger", "messenger", "jacob", "jacob", "joseph", "jacob",
        "jacob", "jacob", "jacob", "joseph", "joseph", "jacob", "jacob", "jacob", "jacob",
    ]),
    ("jacobs-blessing", 49, 1, 33, ["jacob", "jacob"]),
    ("joseph-buries-jacob", 50, 1, 14, ["joseph", "pharaoh", "canaanites"]),
    ("meant-for-good", 50, 15, 26, ["brothers", "brothers", "brothers", "joseph", "joseph", "joseph"]),
]


def verse_label(a, b):
    return str(a) if a == b else f"{a}-{b}"


def official(chapter, start, end):
    verses = next(c for c in BSB["chapters"] if c["chapter"] == chapter)["verses"]
    return [v for v in verses if start <= v["verse"] <= end]


def split_pieces(verses, speakers):
    pieces = []  # (speaker, quoted, verse, text, open)
    q = 0
    depth = 0
    buf = ""
    start_verse = None
    for v in verses:
        for ch in v["text"]:
            if ch == OPEN:
                if depth == 0:
                    if buf.strip():
                        pieces.append(("narrator", False, v["verse"], buf, False))
                    buf = ""
                    depth = 1
                    start_verse = v["verse"]
                else:
                    buf += ch
                    depth += 1
                continue
            if ch == CLOSE and depth:
                depth -= 1
                if depth == 0:
                    if q >= len(speakers):
                        raise SystemExit(f"extra quote at {v['verse']}: {buf[:60]!r}")
                    spk = speakers[q]
                    q += 1
                    pieces.append((spk, True, v["verse"], buf, False))
                    buf = ""
                else:
                    buf += ch
                continue
            buf += ch
        if buf.strip() or (depth and buf):
            if depth:
                if q >= len(speakers):
                    raise SystemExit(f"unclosed extra at {v['verse']}")
                spk = speakers[q]
                pieces.append((spk, True, v["verse"], buf, True))
            else:
                pieces.append(("narrator", False, v["verse"], buf, False))
            buf = ""
        pieces.append(None)
    if q != len(speakers):
        raise SystemExit(f"quote count {q} != {len(speakers)} (pending depth={depth})")
    if depth:
        raise SystemExit("unclosed quote at end of passage")
    return pieces


def merge(pieces, chapter):
    segs = []
    boundary = False
    open_quote = False
    for p in pieces:
        if p is None:
            boundary = True
            continue
        spk, quoted, verse, text, still_open = p
        last = segs[-1] if segs else None
        continuing_quote = (
            last and quoted and last["quoted"] and last["speaker"] == spk and last["_open"]
        )
        joinable_narr = (
            last and not quoted and not last["quoted"] and spk == "narrator" and last["speaker"] == "narrator"
        )
        if continuing_quote or joinable_narr:
            sep = " " if boundary else ""
            last["_text"] += sep + text
            last["_v1"] = verse
            last["_open"] = still_open if quoted else False
        else:
            segs.append({
                "speaker": spk,
                "quoted": quoted,
                "_v0": verse,
                "_v1": verse,
                "_text": text,
                "_open": still_open if quoted else False,
                "chapter": chapter,
            })
        boundary = False
    out = []
    for s in segs:
        t = " ".join(s["_text"].split())
        if not t:
            continue
        rec = {
            "speaker": s["speaker"],
            "chapter": s["chapter"],
            "verses": verse_label(s["_v0"], s["_v1"]),
            "quoted": s["quoted"],
            "text": t,
        }
        if s["_open"]:
            rec["unclosed"] = True
        out.append(rec)
    return out


def recon(segs):
    return " ".join(OPEN + s["text"] + CLOSE if s["quoted"] else s["text"] for s in segs)


def main():
    data = {
        "_note": "Speaker-marked BSB narration scripts for Genesis 40–50, built by scripts/build-narration-scripts-40-50.py from src/data/bsb-genesis-40-50.json. John-style segments include a chapter field. Not wired to audio.json and never sent to ElevenLabs until voices are cast and Barry approves character counts. Segment text is official BSB wording with outer quotes removed only.",
        "translation": "bsb",
        "scenes": [],
    }
    for scene_id, ch, a, b, speakers in SCENES:
        verses = official(ch, a, b)
        pieces = split_pieces(verses, speakers)
        segs = merge(pieces, ch)
        off = " ".join(v["text"] for v in verses)
        got = recon(segs)
        if got != off:
            # show first difference
            for i, (c1, c2) in enumerate(zip(got, off)):
                if c1 != c2:
                    raise SystemExit(f"MISMATCH {scene_id} at {i}\n script {got[max(0,i-50):i+50]!r}\n official {off[max(0,i-50):i+50]!r}")
            raise SystemExit(f"MISMATCH {scene_id} lens script={len(got)} official={len(off)}")
        counts = {}
        for s in segs:
            counts[s["speaker"]] = counts.get(s["speaker"], 0) + len(s["text"])
        total = sum(len(s["text"]) for s in segs)
        if total > 5000:
            raise SystemExit(f"{scene_id} over 5000: {total}")
        spk_list = []
        for s in segs:
            if s["speaker"] not in spk_list:
                spk_list.append(s["speaker"])
        data["scenes"].append({
            "sceneId": scene_id,
            "passage": f"Genesis {ch}:{a}-{b}",
            "speakers": spk_list,
            "characters": {"total": total, **counts},
            "segments": segs,
        })
        print(f"ok {scene_id} Genesis {ch}:{a}-{b} chars={total} segs={len(segs)} speakers={spk_list}")
    OUT.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n")
    print("wrote", OUT, "scenes", len(data["scenes"]), "total chars", sum(s["characters"]["total"] for s in data["scenes"]))


if __name__ == "__main__":
    main()
