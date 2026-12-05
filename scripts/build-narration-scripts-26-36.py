#!/usr/bin/env python3
"""Builds speaker-marked narration scripts for Genesis 26–36 from the bundled BSB text.

Output: src/data/narration-scripts/genesis-26-36.json. Outer curly quotes are stripped from
dialogue. Nothing here calls ElevenLabs, and these entries are not in audio.json.
"""
import json, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1]
BSB = json.loads((ROOT / "src/data/bsb-genesis-26-36.json").read_text())
BY = {c["chapter"]: c["verses"] for c in BSB["chapters"]}
OPEN, CLOSE = "\u201c", "\u201d"

# Each scene: id, passage label, ranges [(ch, start, end), ...], speakers in quote order.
SCENES = [
    ("the-promise-renewed", "Genesis 26:1-5", [(26,1,5)], ["the_lord"]),
    ("isaac-and-the-wells", "Genesis 26:12-33", [(26,12,33)], [
        "abimelech", "herdsmen_of_gerar", "isaac", "the_lord",
        "isaac", "isaac", "abimelech", "abimelech", "servants",
    ]),
    ("the-stolen-blessing", "Genesis 27:1-40", [(27,1,40)], [
        "isaac", "esau", "isaac", "isaac",
        "rebekah", "jacob", "rebekah",
        "jacob", "isaac", "isaac", "jacob",
        "isaac", "jacob", "isaac", "isaac", "isaac", "jacob",
        "isaac", "isaac", "isaac", "isaac",
        "esau", "isaac", "esau", "isaac", "esau", "isaac",
        "esau", "esau", "isaac", "esau", "isaac",
    ]),
    ("jacob-flees", "Genesis 27:41-28:9", [(27,41,46),(28,1,9)], [
        "esau", "rebekah", "rebekah", "isaac", "isaac", "narrator",
    ]),
    ("the-dream-at-bethel", "Genesis 28:10-22", [(28,10,22)], [
        "the_lord", "jacob", "jacob", "jacob",
    ]),
    ("rachel-at-the-well", "Genesis 29:1-30", [(29,1,30)], [
        "jacob", "jacob", "shepherds", "jacob", "shepherds",
        "jacob", "shepherds", "shepherds",
        "jacob", "jacob", "shepherds",
        "laban", "laban", "jacob", "laban",
        "jacob", "jacob", "jacob", "laban",
    ]),
    ("sons-in-paddan-aram", "Genesis 29:31-30:24", [(29,31,35),(30,1,24)], [
        "leah", "leah", "leah", "leah",
        "rachel", "jacob", "rachel",
        "rachel", "rachel", "leah", "leah",
        "rachel", "leah", "leah", "leah", "leah",
        "leah", "leah", "leah",
        "rachel", "rachel",
    ]),
    ("jacobs-flocks", "Genesis 30:25-43", [(30,25,43)], [
        "jacob", "laban", "laban", "jacob", "laban", "jacob", "jacob", "laban", "laban",
    ]),
    ("jacob-leaves-laban", "Genesis 31:1-21", [(31,1,21)], [
        "labans_sons", "the_lord", "jacob", "rachel_and_leah",
    ]),
    ("covenant-at-mizpah", "Genesis 31:22-55", [(31,22,55)], [
        "the_lord", "laban", "jacob", "jacob", "rachel",
        "jacob", "jacob", "laban", "jacob", "laban", "laban", "laban",
    ]),
    ("jacob-wrestles", "Genesis 32:1-32", [(32,1,32)], [
        "jacob", "jacob", "messengers", "jacob", "jacob",
        "jacob", "jacob", "jacob", "jacob",
        "the_man", "jacob", "the_man", "jacob", "the_man",
        "jacob", "the_man", "jacob",
    ]),
    ("brothers-reconcile", "Genesis 33:1-20", [(33,1,20)], [
        "esau", "jacob", "esau", "jacob", "esau", "esau",
        "jacob", "esau", "jacob", "esau", "jacob",
    ]),
    ("return-to-bethel", "Genesis 35:1-15", [(35,1,15)], [
        "the_lord", "jacob", "the_lord", "the_lord",
    ]),
    ("rachel-and-benjamin", "Genesis 35:16-21", [(35,16,21)], ["midwife"]),
    ("jacobs-twelve-sons", "Genesis 35:23-29", [(35,23,29)], []),
    ("esaus-line", "Genesis 36:1-19", [(36,1,19)], []),
]


def verse_label(a, b):
    return str(a) if a == b else f"{a}-{b}"


def build(ranges, speakers):
    verses = []
    for ch, start, end in ranges:
        verses.extend((ch, v) for v in BY[ch] if start <= v["verse"] <= end)
    pieces = []
    q = 0
    inside = False
    for ch, v in verses:
        text = v["text"]
        buf = ""
        for c in text:
            if c == OPEN and not inside:
                if buf.strip():
                    pieces.append(("narrator", False, ch, v["verse"], buf))
                buf = ""
                inside = True
                continue
            if c == CLOSE and inside:
                spk = speakers[q]
                q += 1
                if spk == "narrator":
                    pieces.append(("narrator", False, ch, v["verse"], OPEN + buf + CLOSE))
                else:
                    pieces.append((spk, True, ch, v["verse"], buf))
                buf = ""
                inside = False
                continue
            buf += c
        if buf.strip() or (inside and buf):
            spk = speakers[q] if inside else "narrator"
            if inside and spk == "narrator":
                raise SystemExit("narrator quote spanning verses is not supported")
            pieces.append((spk, inside, ch, v["verse"], buf))
        pieces.append(None)
    assert q == len(speakers), (ranges, q, len(speakers))
    segs = []
    boundary = False
    for p in pieces:
        if p is None:
            boundary = True
            continue
        spk, quoted, ch, verse, text = p
        last = segs[-1] if segs else None
        same_chapter = last and last["_ch"] == ch
        continuing_quote = last and quoted and last["quoted"] and last["speaker"] == spk and boundary and last["_open"] and same_chapter
        joinable_narr = last and not quoted and not last["quoted"] and spk == "narrator" and last["speaker"] == "narrator" and same_chapter
        if continuing_quote or joinable_narr:
            sep = " " if boundary else ""
            last["_text"] += sep + text
            last["_v1"] = verse
        else:
            segs.append({"speaker": spk, "quoted": quoted, "_ch": ch, "_v0": verse, "_v1": verse, "_text": text, "_open": False})
        segs[-1]["_open"] = quoted and not text.endswith(CLOSE)
        boundary = False
    out = []
    for s in segs:
        t = " ".join(s["_text"].split())
        if not t:
            continue
        out.append({"speaker": s["speaker"], "verses": verse_label(s["_v0"], s["_v1"]), "quoted": s["quoted"], "text": t})
    return out, [v for _, v in verses]


def recon(segs):
    return " ".join(OPEN + s["text"] + CLOSE if s["quoted"] else s["text"] for s in segs)


def main():
    data = {
        "_note": "Speaker-marked BSB narration scripts for Genesis 26–36, built by scripts/build-narration-scripts-26-36.py from src/data/bsb-genesis-26-36.json. Not wired to audio.json and never sent to ElevenLabs until Barry approves the character counts. Segment text is what the Genesis 3 pipeline would send (outer quotes removed).",
        "translation": "bsb",
        "scenes": [],
    }
    for scene_id, passage, ranges, speakers in SCENES:
        segs, verses = build(ranges, speakers)
        joined = " ".join(v["text"] for v in verses)
        assert recon(segs) == joined, (scene_id, recon(segs)[:80], joined[:80])
        chars = {}
        for s in segs:
            chars[s["speaker"]] = chars.get(s["speaker"], 0) + len(s["text"])
        total = sum(chars.values())
        assert total <= 5000, (scene_id, total)
        data["scenes"].append({
            "sceneId": scene_id,
            "passage": passage,
            "speakers": sorted(chars, key=lambda k: (k != "narrator", k)),
            "characters": {"total": total, **dict(sorted(chars.items(), key=lambda kv: (kv[0] != "narrator", kv[0])))},
            "segments": segs,
        })
    out = ROOT / "src/data/narration-scripts/genesis-26-36.json"
    out.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    for s in data["scenes"]:
        print(f"{s['sceneId']:28} {s['passage']:26} {s['characters']['total']:5}")
    print("TOTAL", sum(s["characters"]["total"] for s in data["scenes"]))


if __name__ == "__main__":
    main()
