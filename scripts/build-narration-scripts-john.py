#!/usr/bin/env python3
"""Builds speaker-marked narration scripts for the whole Gospel of John from the bundled BSB text.

Output: src/data/narration-scripts/john.json. HARD RULE: wording is never changed. The only
differences from the BSB are that the outer curly quotes of dialogue are removed and each line
is tagged with a speaker; the build asserts that restoring the quotes reproduces the BSB exactly.
Nothing here calls ElevenLabs, and these entries are not in audio.json.
"""
import json, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1]
BSB = json.loads((ROOT / "src/data/bsb-john.json").read_text())
BY = {c["chapter"]: c["verses"] for c in BSB["chapters"]}
OPEN, CLOSE = "\u201c", "\u201d"

# Each scene: id, passage label, ranges [(ch, start, end), ...], speakers in quote order.
# Jesus is speaker "jesus" (bold blue plus a small gold cross in the text). His voice is not chosen yet.
JB = "john_baptist"; J = "jesus"; SW = "samaritan_woman"; PL = "priests_and_levites"
PH = "pharisees"; HB = "healed_blind_man"; PI = "pilate"; MM = "mary_magdalene"
SCENES = [
    ("the-word-became-flesh", "John 1:1-18", [(1,1,18)], [JB]),
    ("the-lamb-of-god", "John 1:19-34", [(1,19,34)], [PL, JB, PL, PL, JB, PL, JB, PL, JB, "pharisees", JB, JB, JB, JB]),
    ("come-and-see", "John 1:35-51", [(1,35,51)], [JB, J, "two_disciples", "two_disciples", J, "andrew", J, J, "philip", "nathanael", "philip", J, "nathanael", J, "nathanael", "nathanael", J, J]),
    ("water-into-wine", "John 2:1-12", [(2,1,12)], ["mary", J, J, "mary", J, J, J, "master_of_the_banquet"]),
    ("the-temple-courts", "John 2:13-25", [(2,13,25)], [J, "narrator", "the_jews", J, "the_jews", "the_jews"]),
    ("nicodemus-at-night", "John 3:1-21", [(3,1,21)], ["nicodemus", J, "nicodemus", "nicodemus", J, "nicodemus", J, J]),
    ("he-must-increase", "John 3:22-36", [(3,22,36)], ["johns_disciples", JB]),
    ("the-woman-at-the-well", "John 4:1-26", [(4,1,26)], [J, SW, SW, J, SW, SW, J, SW, J, SW, J, SW, SW, J, J, SW, SW, J]),
    ("fields-ripe-for-harvest", "John 4:27-42", [(4,27,42)], ["disciples", "disciples", SW, "disciples", J, "disciples", J, SW, "samaritans"]),
    ("the-officials-son", "John 4:43-54", [(4,43,54)], [J, "royal_official", "royal_official", J, J, "servants", J]),
    ("the-pool-of-bethesda", "John 5:1-18", [(5,1,18)], [J, "healed_man", "healed_man", J, "the_jews", "healed_man", "the_jews", J, J]),
    ("the-son-gives-life", "John 5:19-47", [(5,19,47)], [J]),
    ("feeding-the-five-thousand", "John 6:1-15", [(6,1,15)], [J, "philip", "andrew", J, J, "the_people"]),
    ("walking-on-the-water", "John 6:16-21", [(6,16,21)], [J]),
    ("the-bread-of-life", "John 6:22-40", [(6,22,40)], ["crowd", J, "crowd", J, "crowd", J, "crowd", "crowd", J]),
    ("words-of-eternal-life", "John 6:41-71", [(6,41,71)], [J, "the_jews", J, J, "the_jews", J, "disciples", J, J, J, "peter", J]),
    # John 7–21. Scripture citations by the narrator stay "narrator"; Jesus' words that the narrator
    # repeats (13:11, 18:6, 18:9, 21:17, 21:23) are still His words, so they are "jesus".
    # The voice from heaven (12:28) is God the Father, styled like the LORD ("the_lord").
    ("the-feast-of-tabernacles", "John 7:1-24", [(7,1,24)], ["brothers", J, "the_jews", "crowd", "crowd", "the_jews", J, J, "crowd", "crowd", J]),
    ("rivers-of-living-water", "John 7:25-52", [(7,25,52)], ["people_of_jerusalem", J, "crowd", J, "the_jews", J, "crowd", "crowd", "crowd", PH, "officers", PH, PH, "nicodemus", PH, PH]),
    ("writing-in-the-dust", "John 7:53-8:11", [(7,53,53),(8,1,11)], ["scribes_and_pharisees", J, J, "accused_woman", J, J]),
    ("the-light-of-the-world", "John 8:12-30", [(8,12,30)], [J, PH, J, PH, J, J, J, "the_jews", J, "the_jews", J, J, J]),
    ("the-truth-will-set-you-free", "John 8:31-59", [(8,31,59)], [J, "the_jews", "the_jews", J, "the_jews", J, J, "the_jews", "the_jews", J, "the_jews", J, J, "the_jews", "the_jews", J, "the_jews", J, J]),
    ("the-man-born-blind", "John 9:1-12", [(9,1,12)], ["disciples", J, J, "narrator", "neighbors", "neighbors", HB, "neighbors", HB, "neighbors", HB]),
    ("now-i-see", "John 9:13-41", [(9,13,41)], [HB, PH, PH, PH, HB, PH, "parents", "parents", PH, HB, PH, PH, HB, PH, HB, HB, PH, J, HB, HB, J, J, HB, J, PH, J, J]),
    ("the-good-shepherd", "John 10:1-21", [(10,1,21)], [J, J, "the_jews", "the_jews"]),
    ("the-feast-of-dedication", "John 10:22-42", [(10,22,42)], ["the_jews", J, J, J, "the_jews", "the_jews", J, "crowd"]),
    ("i-am-the-resurrection", "John 11:1-27", [(11,1,27)], ["sisters", J, J, "disciples", "disciples", J, J, "disciples", J, "thomas", "martha", J, "martha", J, "martha", "martha"]),
    ("lazarus-come-out", "John 11:28-44", [(11,28,44)], ["martha", "mary_of_bethany", J, "mourners", "mourners", "mourners", J, "martha", "martha", J, J, J, J]),
    ("the-plot-to-kill-jesus", "John 11:45-57", [(11,45,57)], ["chief_priests_and_pharisees", "caiaphas", "crowd"]),
    ("mary-anoints-jesus", "John 12:1-11", [(12,1,11)], ["judas", J, J]),
    ("the-triumphal-entry", "John 12:12-19", [(12,12,19)], ["crowd", "crowd", "crowd", "narrator", PH]),
    ("the-grain-of-wheat", "John 12:20-36", [(12,20,36)], ["greeks", J, "the_lord", J, "crowd", J]),
    ("light-has-come", "John 12:37-50", [(12,37,50)], ["narrator", "narrator", J]),
    ("jesus-washes-feet", "John 13:1-20", [(13,1,20)], ["peter", J, "peter", J, "peter", "peter", J, J, J]),
    ("and-it-was-night", "John 13:21-38", [(13,21,38)], [J, "beloved_disciple", J, J, J, "peter", J, "peter", "peter", J, J]),
    ("the-way-the-truth-and-the-life", "John 14:1-21", [(14,1,21)], [J, "thomas", "thomas", J, "philip", J]),
    ("another-advocate", "John 14:22-31", [(14,22,31)], ["judas_not_iscariot", J]),
    ("the-true-vine", "John 15:1-27", [(15,1,27)], [J]),
    ("grief-turned-to-joy", "John 16:1-33", [(16,1,33)], [J, "disciples", "disciples", J, "disciples", J, J]),
    ("the-high-priestly-prayer", "John 17:1-26", [(17,1,26)], [J]),
    ("the-arrest-in-the-garden", "John 18:1-14", [(18,1,14)], [J, "soldiers", J, J, J, "soldiers", J, J, J, J, J]),
    ("peter-denies-jesus", "John 18:15-27", [(18,15,27)], ["servant_girl", "peter", J, J, "officer", J, "servants", "peter", "high_priests_servant"]),
    ("before-pilate", "John 18:28-40", [(18,28,40)], [PI, "the_jews", "the_jews", PI, "the_jews", PI, J, J, PI, PI, J, PI, J, J, PI, PI, "the_jews", "the_jews"]),
    ("behold-the-man", "John 19:1-16", [(19,1,16)], ["soldiers", PI, PI, "chief_priests", PI, PI, "the_jews", "the_jews", PI, PI, J, "the_jews", PI, "the_jews", PI, "chief_priests"]),
    ("the-crucifixion", "John 19:17-30", [(19,17,30)], ["chief_priests", PI, "soldiers", "narrator", J, J, J, J]),
    ("the-burial", "John 19:31-42", [(19,31,42)], ["narrator", "narrator"]),
    ("the-empty-tomb", "John 20:1-18", [(20,1,18)], [MM, MM, "angels", MM, MM, J, J, MM, J, MM, "narrator", J, J, MM]),
    ("my-lord-and-my-god", "John 20:19-31", [(20,19,31)], [J, J, J, "disciples", "thomas", J, J, "thomas", J]),
    ("breakfast-by-the-sea", "John 21:1-14", [(21,1,14)], ["peter", "disciples", J, "disciples", J, "beloved_disciple", J, J, "disciples"]),
    ("feed-my-sheep", "John 21:15-25", [(21,15,25)], [J, "peter", "peter", J, J, "peter", "peter", J, J, J, "peter", "peter", J, J, "beloved_disciple", "peter", J, J]),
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
        if text:
            pieces.append(None)
    # A speech may run past the end of the scene without a closing mark (BSB paragraph convention).
    assert q == len(speakers) or (inside and q + 1 == len(speakers)), (ranges, q, len(speakers))
    ends_inside = inside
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
        out.append({"speaker": s["speaker"], "chapter": s["_ch"], "verses": verse_label(s["_v0"], s["_v1"]), "quoted": s["quoted"], "text": t})
    if ends_inside and out and out[-1]["quoted"]:
        out[-1]["unclosed"] = True
    return out, [v for _, v in verses]


def recon(segs):
    return " ".join(OPEN + s["text"] + ("" if s.get("unclosed") else CLOSE) if s["quoted"] else s["text"] for s in segs)


def main():
    data = {
        "_note": "Speaker-marked BSB narration scripts for the Gospel of John (1–21), built by scripts/build-narration-scripts-john.py from src/data/bsb-john.json. Wording is word-for-word BSB: only outer quotation marks are removed and speakers tagged (unclosed: true marks a BSB paragraph that ends mid-speech without a closing mark). Not wired to audio.json and never sent to ElevenLabs until Barry approves the character counts. Segment text is what the Genesis 3 pipeline would send (outer quotes removed).",
        "translation": "bsb",
        "scenes": [],
    }
    for scene_id, passage, ranges, speakers in SCENES:
        segs, verses = build(ranges, speakers)
        # John 5:4 is empty in the BSB (omitted from the earliest manuscripts); empty verses are skipped.
        joined = " ".join(v["text"] for v in verses if v["text"])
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
    out = ROOT / "src/data/narration-scripts/john.json"
    out.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    for s in data["scenes"]:
        print(f"{s['sceneId']:28} {s['passage']:26} {s['characters']['total']:5}")
    print("TOTAL", sum(s["characters"]["total"] for s in data["scenes"]))


if __name__ == "__main__":
    main()
