#!/usr/bin/env python3
"""Builds speaker-marked narration scripts for Genesis 11–25 from the bundled BSB text.

Output: src/data/narration-scripts/genesis-11-25.json. Segments follow the Genesis 3
pipeline (audio.json tts-segments): dialogue drops its outer curly quotes and is tagged with
a speaker; everything else is narrator. Nothing here calls ElevenLabs, and these entries are
NOT in audio.json, so no scene can request synthesis from them.
"""
import json, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1]
BSB = json.loads((ROOT / "src/data/bsb-genesis-11-25.json").read_text())
OPEN, CLOSE = "\u201c", "\u201d"


SCENES = [
    ("tower-of-babel", 11, 1, 9, ["people_of_babel", "people_of_babel", "people_of_babel", "the_lord"]),
    ("shem-line", 11, 10, 26, []),
    ("ur-to-haran", 11, 27, 32, []),
    ("abram-in-egypt", 12, 10, 20, ["abram", "pharaoh"]),
    ("abram-lot-separate", 13, 1, 18, ["abram", "the_lord"]),
    ("melchizedek-blesses", 14, 1, 24, ["melchizedek", "king_of_sodom", "abram"]),
    ("covenant-promise", 15, 1, 21, ["the_lord", "abram", "abram", "the_lord", "the_lord", "the_lord", "the_lord", "abram", "the_lord", "the_lord", "the_lord"]),
    ("hagar-god-who-sees", 16, 1, 16, ["sarai", "sarai", "abram", "abram", "the_lord", "the_lord", "hagar", "the_lord", "the_lord", "the_lord", "hagar", "hagar"]),
    ("a-new-name", 17, 1, 8, ["the_lord", "the_lord"]),
    ("promise-of-isaac", 17, 15, 22, ["the_lord", "abraham", "abraham", "the_lord"]),
    ("visitors-at-the-tent", 18, 1, 33, [
        "abraham", "abraham", "the_visitors", "the_visitors",
        "abraham",
        "the_visitors", "abraham",
        "the_lord",
        "sarah",
        "the_lord",
        "sarah", "the_lord", "the_lord",
        "the_lord",
        "the_lord",
        "abraham",
        "the_lord",
        "abraham",
        "the_lord",
        "abraham", "the_lord",
        "abraham", "the_lord",
        "abraham", "the_lord",
        "abraham", "the_lord",
    ]),
    ("lot-flees-sodom", 19, 12, 29, ["the_angels", "lot", "lot", "the_angels", "the_angels", "lot", "the_angels", "the_angels"]),
    ("the-promised-son", 21, 1, 21, ["sarah", "sarah", "sarah", "the_lord", "hagar", "the_lord"]),
    ("binding-of-isaac", 22, 1, 19, [
        "the_lord", "abraham", "the_lord", "the_lord", "abraham", "abraham",
        "isaac", "abraham", "isaac", "isaac", "abraham",
        "the_lord", "abraham", "the_lord", "the_lord", "narrator", "the_lord",
    ]),
    ("burial-at-machpelah", 23, 1, 20, ["abraham", "hittites", "abraham", "abraham", "ephron", "abraham", "ephron"]),
    ("rebekah-at-the-well", 24, 1, 28, [
        "abraham", "servant", "abraham", "servant", "servant",
        "servant", "rebekah", "rebekah", "servant", "servant", "rebekah", "rebekah", "servant",
    ]),
    ("rebekah-goes-to-isaac", 24, 29, 67, [
        "laban", "laban", "laban", "servant", "laban", "servant", "servant",
        "laban", "servant", "family", "servant", "family", "family", "rebekah",
        "family", "rebekah", "servant",
    ]),
    ("abrahams-rest", 25, 1, 18, []),
    ("two-brothers", 25, 19, 34, ["rebekah", "the_lord", "esau", "jacob", "esau", "esau", "jacob"]),
]


def verse_label(a, b):
    return str(a) if a == b else f"{a}-{b}"

def build(chapter, start, end, speakers):
    verses = next(c for c in BSB["chapters"] if c["chapter"] == chapter)["verses"]
    verses = [v for v in verses if start <= v["verse"] <= end]
    pieces = []  # (speaker, quoted, verse, text)
    q = 0
    inside = False
    for v in verses:
        text = v["text"]
        buf = ""
        for ch in text:
            if ch == OPEN and not inside:
                if buf.strip():
                    pieces.append(("narrator", False, v["verse"], buf))
                buf = ""
                inside = True
                continue
            if ch == CLOSE and inside:
                spk = speakers[q]
                q += 1
                if spk == "narrator":
                    pieces.append(("narrator", False, v["verse"], OPEN + buf + CLOSE))
                else:
                    pieces.append((spk, True, v["verse"], buf))
                buf = ""
                inside = False
                continue
            buf += ch
        if buf.strip() or (inside and buf):
            spk = speakers[q] if inside else "narrator"
            if inside and spk == "narrator":
                raise SystemExit("narrator quote spanning verses is not supported")
            pieces.append((spk, inside, v["verse"], buf))
        pieces.append(None)  # verse boundary
    assert q == len(speakers), (chapter, q, len(speakers))
    # Merge: within a verse join adjacent same-speaker same-kind runs; across verses join
    # unbroken narrator text and continuing dialogue (a quote that runs into the next verse).
    segs = []
    boundary = False
    for p in pieces:
        if p is None:
            boundary = True
            continue
        spk, quoted, verse, text = p
        last = segs[-1] if segs else None
        continuing_quote = last and quoted and last["quoted"] and last["speaker"] == spk and boundary and last["_open"]
        joinable_narr = last and not quoted and not last["quoted"] and spk == "narrator" and last["speaker"] == "narrator"
        if continuing_quote or joinable_narr:
            sep = " " if boundary else ""
            last["_text"] += sep + text
            last["_v1"] = verse
        else:
            segs.append({"speaker": spk, "quoted": quoted, "_v0": verse, "_v1": verse, "_text": text, "_open": False})
        # A dialogue piece that ended at a verse end without a closing quote stays open.
        segs[-1]["_open"] = quoted and not text.endswith(CLOSE)
        boundary = False
    out = []
    for s in segs:
        t = " ".join(s["_text"].split())
        if not t:
            continue
        out.append({"speaker": s["speaker"], "verses": verse_label(s["_v0"], s["_v1"]), "quoted": s["quoted"], "text": t})
    return out, verses

def recon(segs):
    return " ".join(OPEN + s["text"] + CLOSE if s["quoted"] else s["text"] for s in segs)

def main():
    data = {
        "_note": "Speaker-marked BSB narration scripts for Genesis 11–25, built by scripts/build-narration-scripts.py from src/data/bsb-genesis-11-25.json. Not wired to audio.json and never sent to ElevenLabs until Barry approves the character counts. Segment text is what the Genesis 3 pipeline would send (outer quotes removed).",
        "translation": "bsb",
        "scenes": [],
    }
    for scene_id, ch, a, b, speakers in SCENES:
        segs, verses = build(ch, a, b, speakers)
        joined = " ".join(v["text"] for v in verses)
        assert recon(segs) == joined, scene_id
        chars = {}
        for s in segs:
            chars[s["speaker"]] = chars.get(s["speaker"], 0) + len(s["text"])
        data["scenes"].append({
            "sceneId": scene_id,
            "passage": f"Genesis {ch}:{a}-{b}",
            "speakers": sorted(chars, key=lambda k: (k != "narrator", k)),
            "characters": {"total": sum(chars.values()), **dict(sorted(chars.items(), key=lambda kv: (kv[0] != "narrator", kv[0])))},
            "segments": segs,
        })
    out = ROOT / "src/data/narration-scripts/genesis-11-25.json"
    out.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    for s in data["scenes"]:
        print(s["sceneId"], s["passage"], s["characters"])

if __name__ == "__main__":
    main()
