#!/usr/bin/env python3
"""Fixes src/data/narration-scripts/numbers.json (2026-12-12).

Reads the file as committed on next-bundle-2026-12-06 (a9f134d) and:
  1. replaces the generic speaker "speaker" (52 segments) and every other wrong speaker tag with
     the real speaker id, read from the BSB sentence that introduces each line;
  2. splits the eight places where two spoken lines had been merged into one segment (the text was
     no longer an exact substring of the BSB there, e.g. Numbers 9:7-8, 10:29-32, 20:18-19);
  3. adds unclosed: true / continued: true where the BSB leaves a speech open across a scene edge
     (Numbers 18:21, 18:20 end, 28:31 end).
Biblical wording is untouched. Balaam's donkey (the_donkey) is read by the narrator (Roger),
Barry's decision of 2026-12-12; the id stays so the speech keeps its own styling.
"""
import json
import pathlib
import subprocess

ROOT = pathlib.Path(__file__).resolve().parent.parent
PATH = ROOT / "src/data/narration-scripts/numbers.json"
L, M = "the_lord", "moses"
RG = "the_reubenites_and_gadites"

OVERRIDES = {
    "levites-set-apart": {1: L},
    "the-second-passover": {5: L},
    "israel-sets-out": {7: M, 9: M},
    "fire-at-taberah": {1: "the_israelites"},
    "the-seventy-and-the-quail": {5: L, 7: "a_young_man", 9: "joshua"},
    "miriam-and-aaron": {1: "miriam_and_aaron", 3: "miriam_and_aaron", 9: "aaron", 13: L},
    "the-twelve-spies": {3: M, 5: "the_spies", 7: "caleb", 9: "the_spies", 11: "the_spies"},
    "the-people-rebel": {5: "joshua_and_caleb"},
    "forty-years-decreed": {0: L, 6: "the_people", 8: "the_people"},
    "korahs-rebellion": {1: "korah", 3: M, 5: M, 7: "dathan_and_abiram", 9: M, 15: "moses_and_aaron",
                         19: M, 23: "the_israelites"},
    "aaron-stands-between": {3: "the_people"},
    "aarons-staff-buds": {5: "the_israelites"},
    "the-levites-tithe": {2: L},
    "water-at-meribah": {1: "the_people", 7: L},
    "edom-refuses-passage": {1: "israels_messengers", 5: "the_israelites", 7: "the_edomites"},
    "the-bronze-serpent": {1: "the_israelites", 3: "the_people", 5: "the_people"},
    "the-song-of-the-well": {1: "narrator", 5: "the_israelites"},
    "sihon-and-og": {1: "israels_messengers", 3: "the_poets"},
    "balak-summons-balaam": {1: "moabites", 3: "balak", 5: "balak", 7: "balaam", 11: L, 15: L,
                             19: "balaks_messengers", 21: "balaks_messengers", 23: "balaam", 25: L},
    "balaams-donkey": {1: "the_donkey", 5: "the_donkey", 12: L},
    "balaams-first-oracles": {11: L, 17: "balaam", 21: "balaam", 23: L, 25: "balak", 27: "balaam", 35: "balaam"},
    "a-star-out-of-jacob": {1: "balaam", 3: "balak"},
    "the-second-census": {3: M},
    "the-daughters-of-zelophehad": {1: "zelophehads_daughters"},
    "joshua-is-appointed": {3: M},
    "war-with-midian": {5: M, 7: M, 9: "eleazar"},
    "the-spoils-of-midian": {3: "the_commanders"},
    "reuben-and-gad": {3: RG, 7: RG, 11: RG},
    "settled-east-of-the-jordan": {3: RG},
    "boundaries-of-the-land": {5: L},
    "zelophehads-daughters-marry": {1: "the_family_heads_of_gilead"},
}


def seg(speaker, chapter, verses, quoted, text):
    return {"speaker": speaker, "chapter": chapter, "verses": verses, "quoted": quoted, "text": text}


# scene -> (first original index, last original index, replacement segments)
REPLACE = {
    "the-second-passover": (3, 3, [
        seg("the_unclean_men", 9, "7", True,
            "We are unclean because of a dead body, but why should we be excluded from presenting the LORD’s offering with the other Israelites at the appointed time?"),
        seg(M, 9, "8", True, "Wait here until I find out what the LORD commands concerning you,"),
    ]),
    "israel-sets-out": (1, 5, [
        seg(M, 10, "29", True,
            "We are setting out for the place of which the LORD said: ‘I will give it to you.’ Come with us, and we will treat you well, for the LORD has promised good things to Israel."),
        seg("hobab", 10, "30", True, "I will not go,"),
        seg("narrator", 10, "30", False, "Hobab replied."),
        seg("hobab", 10, "30", True, "Instead, I am going back to my own land and my own people."),
        seg(M, 10, "31", True, "Please do not leave us,"),
        seg("narrator", 10, "31", False, "Moses said,"),
        seg(M, 10, "31-32", True,
            "since you know where we should camp in the wilderness, and you can serve as our eyes. If you come with us, we will share with you whatever good things the LORD gives us."),
    ]),
    "edom-refuses-passage": (3, 4, [
        seg("the_edomites", 20, "18", True,
            "You may not travel through our land, or we will come out and confront you with the sword."),
        seg("the_israelites", 20, "19", True, "We will stay on the main road,"),
        seg("narrator", 20, "19", False, "the Israelites replied,"),
    ]),
    "balaams-donkey": (8, 9, [
        seg(L, 22, "32-33", True,
            "Why have you beaten your donkey these three times? Behold, I have come out to oppose you, because your way is perverse before me. The donkey saw me and turned away from me these three times. If she had not turned away, then by now I would surely have killed you and let her live."),
        seg("balaam", 22, "34", True, "I have sinned,"),
        seg("narrator", 22, "34", False, "Balaam said to the angel of the LORD,"),
    ]),
    "balaams-first-oracles": (31, 32, [
        seg("balaam", 23, "26", True, "Did I not tell you that whatever the LORD says, I must do?"),
        seg("balak", 23, "27", True, "Please come,"),
        seg("narrator", 23, "27", False, "said Balak,"),
    ]),
    "reuben-and-gad": (1, 2, [
        seg(RG, 32, "3-4", True,
            "Ataroth, Dibon, Jazer, Nimrah, Heshbon, Elealeh, Sebam, Nebo, and Beon, which the LORD conquered before the congregation of Israel, are suitable for livestock—and your servants have livestock."),
        seg(RG, 32, "5", True, "If we have found favor in your sight,"),
        seg("narrator", 32, "5", False, "they said,"),
    ]),
}
# Second replacement in the donkey scene (original indices 14-15).
REPLACE_2 = {
    "balaams-donkey": (14, 15, [
        seg("balak", 22, "37", True,
            "Did I not send you an urgent summons? Why did you not come to me? Am I really not able to reward you richly?"),
        seg("balaam", 22, "38", True, "See, I have come to you,"),
        seg("narrator", 22, "38", False, "Balaam replied,"),
    ]),
}
FLAGS = {  # scene -> (segment index, flag)
    "the-priests-share": (5, "unclosed"),
    "the-levites-tithe": (0, "continued"),
    "the-appointed-offerings": (1, "unclosed"),
}


def main():
    raw = subprocess.check_output(
        ["git", "show", "a9f134d:src/data/narration-scripts/numbers.json"], cwd=ROOT, text=True
    )
    data = json.loads(raw)
    for scene in data["scenes"]:
        sid = scene["sceneId"]
        segs = scene["segments"]
        for idx, who in OVERRIDES.get(sid, {}).items():
            segs[idx]["speaker"] = who
        if sid in FLAGS:
            i, flag = FLAGS[sid]
            segs[i][flag] = True
        out, i = [], 0
        regions = {r[0]: r for r in (REPLACE.get(sid), REPLACE_2.get(sid)) if r}
        while i < len(segs):
            if i in regions:
                lo, hi, new = regions[i]
                out.extend(json.loads(json.dumps(new)))
                i = hi + 1
                continue
            out.append(segs[i])
            i += 1
        scene["segments"] = out
    data["_note"] = (
        data["_note"]
        + " 2026-12-12: every line tagged with its real speaker (no generic speaker ids left); merged lines"
        " split where the BSB has two quotations; unclosed/continued mark a speech left open across a scene"
        " edge. Balaam's donkey (the_donkey) is read by the narrator, Barry's decision of 2026-12-12."
    )
    PATH.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    print("numbers.json rewritten")


if __name__ == "__main__":
    main()
