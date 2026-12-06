#!/usr/bin/env python3
"""Build Joshua book data for emmaus-joshua (production base).

enabled stays false. Scenes are coming-soon (art pending). BSB is verbatim
from data/bsb-official.txt. No ElevenLabs, no art generation.
"""
from __future__ import annotations

import json
import re
from collections import defaultdict
from pathlib import Path

ROOT = Path("/workspace/emmaus-joshua")
OFFICIAL = ROOT / "data/bsb-official.txt"

SCENES_TXT = r'''
joshua-be-strong-and-courageous|Be Strong and Courageous|Joshua 1:1-18|After Moses dies, the LORD tells Joshua to lead Israel across the Jordan. He promises, "I will never leave you nor forsake you", and tells him to be strong and courageous.|God's presence is the reason for courage. The same promise is given to Christians in Hebrews 13:5.|Joshua|The Jordan River|Right after the death of Moses.|The LORD commissions Joshua.|To bring Israel into the promised land.|By a promise of presence and a call to keep God's law.
joshua-rahab-hides-the-spies|Rahab Hides the Spies|Joshua 2:1-24|Joshua sends two spies to Jericho, and Rahab hides them on her roof. She says the LORD is God in heaven above and on earth below, and they promise to spare her family.|Faith can come from unexpected places. Rahab is later named in the family line of Jesus (Matthew 1:5).|Rahab;The two spies|Jericho|Just before Israel crossed the Jordan.|Rahab protects the spies.|Because she had heard what the LORD had done and believed.|By hiding them and letting them down by a rope from her window.
joshua-crossing-the-jordan|Crossing the Jordan|Joshua 3:1-17|The priests carry the ark into the flooded Jordan, and the waters stop flowing. All Israel crosses on dry ground.|The God who parted the sea for the parents parts the river for the children.|Joshua;The priests|The Jordan River|At harvest time, when the Jordan overflowed its banks.|Israel crosses the Jordan.|So Israel would know the living God was among them.|By the ark going first and the waters standing in a heap.
joshua-twelve-memorial-stones|Twelve Memorial Stones|Joshua 4:1-24|Twelve men each take a stone from the riverbed, and Joshua sets them up at Gilgal. When children ask what they mean, parents will tell how the LORD dried up the Jordan.|Remembering God's faithfulness out loud helps the next generation trust Him.|Joshua;The priests|The Jordan River;Gilgal|The day of the crossing.|A memorial of stones is set up.|So all the earth would know the LORD's hand is mighty.|By twelve stones, one for each tribe.
joshua-circumcision-at-gilgal|Circumcision at Gilgal|Joshua 5:1-12|The new generation is circumcised at Gilgal, and Israel keeps the Passover in the land. The next day the manna stops, and they eat the produce of Canaan.|A new chapter begins with renewed covenant and worship. God's provision changes form but never stops.|Joshua|Gilgal|Just after crossing the Jordan.|Israel renews the covenant and keeps Passover.|Because the new generation had not been circumcised in the wilderness.|By circumcision, the Passover meal, and the end of the manna.
joshua-commander-of-the-lords-army|The Commander of the LORD's Army|Joshua 5:13-15|Near Jericho, Joshua meets a man with a drawn sword. He says he is the commander of the LORD's army, and Joshua falls facedown and removes his sandals.|The question is not whether God is on our side, but whether we are on His.|Joshua;The commander of the LORD's army|Jericho|Before the battle of Jericho.|Joshua meets the commander of the LORD's army.|To remind Joshua who truly leads Israel.|By an encounter on holy ground.
joshua-the-walls-of-jericho|The Walls of Jericho|Joshua 6:1-27|Israel marches around Jericho once a day for six days and seven times on the seventh. At the trumpet blast and the people's shout the walls fall. Israel devotes the city to destruction, killing man and woman, young and old, and burns it; only Rahab and her family are spared.|Victory comes God's way, by faith and obedience, not by human strength.|Joshua;Rahab;The priests|Jericho|The first battle in the land.|Jericho's walls fall.|Because the LORD gave the city into Israel's hand.|By marching, trumpets, and a shout.
joshua-achans-sin|Achan's Sin|Joshua 7:1-26|Israel is defeated at Ai because Achan secretly took things devoted to the LORD from Jericho. He confesses, and all Israel stones Achan and his household in the Valley of Achor and burns their bodies.|Hidden sin harms the whole community. God calls His people to honesty and wholehearted obedience.|Joshua;Achan|Ai;Jericho|Soon after Jericho.|Israel is defeated, and Achan's sin is exposed.|Achan's theft is exposed and he and his household are stoned.|By casting lots until the guilty man is found.
joshua-victory-at-ai|Victory at Ai|Joshua 8:1-29|The LORD tells Joshua not to be afraid. Israel sets an ambush, draws Ai's army out, and takes the city. All twelve thousand people of Ai, men and women, are killed, the city is burned, and the king of Ai is hung on a tree.|After failure is dealt with, God gives His people a fresh start.|Joshua|Ai|After Achan's sin is judged.|Israel captures Ai.|Because the LORD gave Ai into Joshua's hand.|By an ambush behind the city.
joshua-covenant-at-mount-ebal|The Covenant at Mount Ebal|Joshua 8:30-35|Joshua builds an altar on Mount Ebal and writes a copy of the law on stones. He reads every word of the law to all Israel, including women, children, and foreigners.|God's word is for everyone. Worship and listening to Scripture belong at the center of life in the land.|Joshua|Mount Ebal|After the victory at Ai.|The covenant is renewed at Ebal.|As Moses had commanded.|By an altar, offerings, and the public reading of the law.
joshua-the-gibeonite-deception|The Gibeonite Deception|Joshua 9:1-27|The Gibeonites pretend to come from far away and trick Israel into a peace treaty. Israel did not ask counsel from the LORD, but they keep their oath.|Decisions made without seeking God can lead us astray, yet keeping our word still matters.|Joshua;The Gibeonites|Gibeon|During the conquest.|Israel makes a treaty with Gibeon.|Because the Gibeonites feared Israel.|By worn-out clothes and dry bread.
joshua-the-sun-stands-still|The Sun Stands Still|Joshua 10:1-15|Five kings attack Gibeon, and Joshua comes to defend it. The LORD sends hailstones, and at Joshua's prayer the sun stands still until the battle is won.|The LORD fights for His people. Nothing in creation is beyond His command.|Joshua;The Gibeonites|Gibeon|During the southern campaign.|The LORD gives victory over five kings.|To keep Israel's oath to defend Gibeon.|By a night march, hailstones, and a long day.
joshua-the-land-is-taken|The Land Is Taken|Joshua 10:16-11:23|Joshua kills the five kings and hangs their bodies on trees. Through the southern and northern campaigns Israel devotes city after city to destruction, leaving no survivors, as the LORD commanded, and the land has rest from war.|God's promise is kept over time, and Scripture states plainly that the conquest was His judgment on Canaan's sin (Genesis 15:16), not a pattern for His people today.|Joshua|The land of Canaan|Over many years of conquest.|Israel takes the land of Canaan.|As the LORD had commanded Moses.|By campaign after campaign.
joshua-thirty-one-kings|Thirty-One Kings|Joshua 12:1-24|The book lists the kings Israel defeated: two east of the Jordan under Moses, and thirty-one west of the Jordan under Joshua.|The list is a record that the LORD did what He said, king by king and city by city.|Joshua|The land of Canaan|After the wars of conquest.|The defeated kings are listed.|To record the land given to Israel on both sides of the Jordan.|By naming each king and city, one by one.
joshua-the-land-that-remains|The Land That Remains|Joshua 13:1-33|Joshua is old, and the LORD tells him much land still remains to be possessed. Joshua is to divide the land anyway, and the eastern tribes' territories are described. Levi receives no land, because "The LORD, the God of Israel, is their inheritance".|God's people can trust Him with what is still unfinished. Some gifts are not land at all, but God Himself.|Joshua|The Jordan River;The land of Canaan|When Joshua was old and well along in years.|The LORD tells Joshua to divide the land.|Because the tribes needed their inheritance even before every enemy was gone.|By describing the borders east of the Jordan and naming Levi's portion.
joshua-calebs-inheritance|Caleb's Inheritance|Joshua 14:1-15|Caleb, now eighty-five, reminds Joshua of the LORD's promise. He asks for the hill country of Hebron, and Joshua blesses him.|Wholehearted faith does not retire. God honors those who follow Him fully.|Caleb;Joshua;Eleazar|Hebron|As the land is divided.|Caleb receives Hebron.|Because he followed the LORD wholeheartedly.|By claiming the promise Moses made forty-five years earlier.
joshua-judahs-inheritance|Judah's Inheritance and Acsah's Springs|Joshua 15:1-63|Judah's borders and towns are listed. Caleb takes Hebron and promises his daughter Acsah to the man who captures Debir; Othniel takes it. Acsah asks her father, "Give me a blessing", and receives the upper and lower springs. Judah cannot drive the Jebusites out of Jerusalem.|Bold, honest requests are welcome. Acsah asks for what she needs, and her father gives generously.|Judah;Caleb;Acsah;Othniel|Hebron;Debir;Jerusalem|As the land is divided.|Judah receives its land, and Acsah receives springs.|So that Judah's clans and Caleb's family would have a home and water.|By borders, a lot, and a daughter's request.
joshua-the-sons-of-joseph|The Sons of Joseph|Joshua 16:1-10|The allotment for Joseph's sons, Ephraim and Manasseh, runs from the Jordan at Jericho up into the hill country of Bethel. Ephraim does not drive the Canaanites out of Gezer, who stay and are put to forced labor.|Joseph's story in Genesis ends in Egypt; here his sons receive their home, as Jacob had blessed them.|Ephraim;Manasseh|Jericho;Bethel;Gezer|As the land is divided.|Ephraim receives its land.|To fulfill the blessing on Joseph's sons.|By borders drawn from the Jordan to the sea.
joshua-the-daughters-of-zelophehad|The Daughters of Zelophehad|Joshua 17:1-18|Zelophehad had no sons, only daughters. They remind Eleazar and Joshua of the LORD's command to Moses, and receive an inheritance. The house of Joseph asks for more land, and Joshua tells them to clear the forested hill country.|God's word protects those who could be overlooked. Joshua honors the promise Moses made to five sisters.|The daughters of Zelophehad;Eleazar;Joshua;Ephraim;Manasseh|Shechem;The land of Canaan|As the land is divided.|Five sisters receive their inheritance.|Because the LORD had commanded Moses to give them land.|By coming before Eleazar, Joshua, and the leaders.
joshua-the-tabernacle-at-shiloh|The Tabernacle at Shiloh|Joshua 18:1-10|Israel sets up the Tent of Meeting at Shiloh. Joshua sends men to survey the rest of the land and divides it by lot.|God's presence at the center steadies His people while they settle into His gifts.|Joshua|Shiloh|After much of the land was taken.|The tabernacle is set up and the land surveyed.|So the remaining tribes receive their inheritance.|By surveyors and lots cast before the LORD.
joshua-the-last-allotments|The Last Allotments|Joshua 18:11-19:51|Lots are cast for Benjamin, Simeon, Zebulun, Issachar, Asher, Naphtali, and Dan. Last of all, the Israelites give Joshua the town of Timnath-serah, as he requested, and the division of the land is finished at Shiloh.|The leader takes his share last. Joshua serves the people before himself.|Joshua;Eleazar|Shiloh;Timnath-serah|At the end of the dividing of the land.|The last tribes receive land, and then Joshua.|As the LORD had commanded.|By lot, before the LORD at the entrance to the Tent of Meeting.
joshua-cities-of-refuge|Cities of Refuge|Joshua 20:1-9|The LORD tells Joshua to set apart cities of refuge, where a person who kills someone by accident can flee and be safe.|God's justice protects the innocent, and He provides a place of refuge.|Joshua|Hebron;Shechem|As the land is divided.|Cities of refuge are named.|As the LORD had commanded through Moses.|By naming six cities on both sides of the Jordan.
joshua-not-one-promise-failed|Not One Promise Failed|Joshua 21:1-45|The Levites receive towns among the tribes. The book declares that not one of the LORD's good promises to Israel failed; all came to pass.|God is completely trustworthy. Every promise He makes, He keeps.|Joshua;Eleazar|The land of Canaan|After the land was divided.|The Levites receive towns, and God's faithfulness is declared.|Because the LORD gave Israel all the land He had sworn.|By towns throughout every tribe.
joshua-the-altar-by-the-jordan|The Altar by the Jordan|Joshua 22:1-34|The eastern tribes go home and build a large altar by the Jordan. The others fear rebellion, but it turns out to be a witness that they too belong to the LORD.|Listening before judging can preserve unity among God's people.|Joshua|The Jordan River;Shiloh|After the eastern tribes were released.|A misunderstanding over an altar is resolved.|To show that the eastern tribes also worship the LORD.|By sending leaders to ask before going to war.
joshua-joshuas-farewell|Joshua's Farewell|Joshua 23:1-16|Old Joshua gathers Israel's leaders. He reminds them the LORD fought for them and urges them to love the LORD and not turn to other gods.|Faithfulness is a lifelong choice, and loving God is the heart of it.|Joshua|Shiloh|Long after the conquest, when Joshua was old.|Joshua gives his farewell charge.|To keep Israel faithful after he is gone.|By remembering God's faithfulness and warning against idols.
joshua-choose-this-day|Choose This Day|Joshua 24:1-33|At Shechem, Joshua retells Israel's story and calls them to choose whom they will serve: "As for me and my house, we will serve the LORD!" The people renew the covenant, and Joshua dies.|Every generation must choose to serve the LORD for itself.|Joshua|Shechem|At the end of Joshua's life.|The covenant is renewed at Shechem.|Because Joshua wanted Israel to choose the LORD.|By retelling God's works and setting up a stone as a witness.
'''.strip()

CAST_ROLES = {
    "Joshua": "Moses' assistant who becomes Israel's leader and brings the people into the land.",
    "Rahab": "A woman of Jericho who hides the spies because she believes the LORD is God.",
    "Caleb": "One of the faithful spies, who receives Hebron at eighty-five.",
    "Achan": "An Israelite who takes forbidden things from Jericho and brings trouble on Israel.",
    "The Gibeonites": "Neighbors who trick Israel into a treaty and then serve among them.",
    "The commander of the LORD's army": "A heavenly figure who meets Joshua near Jericho.",
    "The priests": "Levites who carry the ark of the covenant.",
    "Eleazar": "The high priest who helps divide the land.",
    "The two spies": "Men Joshua sends secretly to look over Jericho.",
    "Judah": "The tribe of Judah, which receives the southern hill country.",
    "Acsah": "Caleb's daughter, who asks her father for springs of water.",
    "Othniel": "Caleb's nephew, who captures Debir and marries Acsah.",
    "Ephraim": "The tribe of Joseph's younger son, which receives land in the central hills.",
    "Manasseh": "The tribe of Joseph's older son, with land on both sides of the Jordan.",
    "The daughters of Zelophehad": "Mahlah, Noah, Hoglah, Milcah, and Tirzah, who receive land because their father had no sons.",
}

GLANCE_META = {
    "title": "Joshua, a Story of Promises Kept",
    "tagline": "Where the LORD brings His people home.",
    "why": "Joshua shows the LORD keeping His promise to give Israel the land, and calls His people to serve Him faithfully.",
    "who": ["Joshua", "Rahab", "Caleb", "Achan", "The Gibeonites", "The commander of the LORD's army"],
    "what": "After Moses dies, Joshua leads Israel across the Jordan. Jericho falls, the land is taken and divided among the tribes, and Joshua calls the people to choose to serve the LORD.",
    "where": ["The Jordan River", "Jericho", "Ai", "Gibeon", "Shiloh", "Shechem"],
    "when": "Right after the death of Moses, at the start of Israel's life in Canaan. Dates are approximate and debated.",
    "keyVerse": {"ref": "Joshua 1:9"},
    "journey": "The promise first given to Abraham comes true as Israel enters the land. The name Joshua is the Hebrew form of the name Jesus.",
}

INTRO = {
    "testament": "Old Testament",
    "author": "The author is not named; the book is traditionally associated with Joshua and later scribes.",
    "written": "Likely written after Israel entered the land; the exact date is debated.",
    "focus": "The LORD keeps His promise and brings Israel into the land. Joshua leads the people to trust Him, and they learn that victory comes from the LORD, not from their own strength.",
    "objectives": [
        "The LORD keeps every promise He makes.",
        "Courage comes from God's presence.",
        "Obedience and faithfulness matter in the land God gives.",
        "Even outsiders like Rahab are welcomed when they trust the LORD.",
    ],
    "color": "#c9a24a",
    "palette": "clay",
}


def kebab(s: str) -> str:
    if s.strip() == "The LORD":
        return "the_lord"
    return re.sub(r"[^a-z0-9]+", "-", s.lower().replace("\u2019", "").replace("'", "")).strip("-")


def load_bsb():
    chapters: dict[int, list[dict]] = defaultdict(list)
    official: dict[tuple[str, int, int], str] = {}
    with open(OFFICIAL, encoding="utf-8") as f:
        for line in f:
            m = re.match(r"^(.+?) (\d+):(\d+)\t(.*)$", line.rstrip("\n"))
            if not m:
                continue
            book, c, v, text = m.group(1), int(m.group(2)), int(m.group(3)), m.group(4)
            official[(book, c, v)] = text
            if book == "Joshua":
                chapters[c].append({"verse": v, "text": text})
    assert list(chapters) == list(range(1, 25)), list(chapters)
    for c, verses in chapters.items():
        assert [x["verse"] for x in verses] == list(range(1, len(verses) + 1))
    return chapters, official


def parse_ref(ref: str):
    m = re.match(r"^.+? (\d+):(\d+)(?:-(?:(\d+):)?(\d+))?$", ref)
    if not m:
        raise ValueError(ref)
    c1, v1 = int(m.group(1)), int(m.group(2))
    c2 = int(m.group(3)) if m.group(3) else c1
    v2 = int(m.group(4)) if m.group(4) else v1
    return c1, v1, c2, v2


def verse_text(official, c, v):
    return official[("Joshua", c, v)]


def range_text(official, c1, v1, c2, v2):
    out = []
    c, v = c1, v1
    while (c, v) <= (c2, v2):
        key = ("Joshua", c, v)
        if key in official:
            out.append(official[key])
            v += 1
        elif ("Joshua", c + 1, 1) in official and c < c2:
            c, v = c + 1, 1
        else:
            raise ValueError(f"missing Joshua {c}:{v} in {c1}:{v1}-{c2}:{v2}")
    return out


def quoted_phrases(text: str):
    # straight or curly double quotes
    return re.findall(r'["\u201c]([^"\u201c\u201d]+)["\u201d]', text)


def dump(path: Path, obj):
    path.write_text(json.dumps(obj, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"wrote {path.relative_to(ROOT)}")


def main():
    chapters, official = load_bsb()
    rows = []
    for n, line in enumerate(SCENES_TXT.splitlines(), 1):
        p = [x.strip() for x in line.split("|")]
        if len(p) != 11:
            raise SystemExit(f"scene line {n}: {len(p)} fields")
        rows.append(p)

    # Validate quotes against BSB and ranges
    for p in rows:
        sid, title, ref, syn, why_m, who, where, when, what, why, how = p
        c1, v1, c2, v2 = parse_ref(ref)
        texts = range_text(official, c1, v1, c2, v2)
        joined = " ".join(texts)
        commentary = " ".join([syn, why_m, what, why, how])
        for q in quoted_phrases(commentary):
            if q not in joined:
                # Allow NT cross-refs that are not in Joshua
                if "Hebrews" in why_m and q in why_m:
                    continue
                raise SystemExit(f"{sid}: quoted phrase not in BSB range: {q!r}")

    pack = {
        "_source": "https://bereanbible.com/bsb.txt",
        "_note": "Official Berean Standard Bible (BSB) text for Joshua, extracted verbatim from data/bsb-official.txt (https://bereanbible.com/bsb.txt, public domain). This is NOT ESV text. The wording must never be altered.",
        "book": "Joshua",
        "chapters": [{"chapter": c, "verses": chapters[c]} for c in sorted(chapters)],
        "notes": [],
    }
    dump(ROOT / "src/data/bsb-joshua.json", pack)

    people, order = {}, []
    for p in rows:
        for who in p[5].split(";"):
            who = who.strip()
            if not who:
                continue
            pid = kebab(who)
            if pid not in people:
                people[pid] = {
                    "id": pid,
                    "name": who,
                    "role": CAST_ROLES.get(who, f"Appears in Joshua."),
                    "firstAppearance": p[2],
                    "sceneIds": [],
                }
                order.append(pid)
            if p[0] not in people[pid]["sceneIds"]:
                people[pid]["sceneIds"].append(p[0])
    dump(
        ROOT / "src/data/cast/joshua.json",
        {
            "_note": "Joshua roster in our own words. References only; no Scripture text. Portraits and art are pending. Dormant until the book is enabled.",
            "people": [people[i] for i in order],
        },
    )

    entries = []
    playable = []
    teaching_scenes = {}
    for i, p in enumerate(rows, 1):
        sid, title, ref = p[0], p[1], p[2]
        c1, v1, c2, v2 = parse_ref(ref)
        entries.append({
            "id": sid,
            "title": title,
            "reference": ref,
            "canonicalRef": f"JOS.{c1}.{v1}-JOS.{c2}.{v2}",
            "order": i,
            "era": "Conquest and judges",
            "timelineId": "conquest-judges",
            "castIds": [kebab(w) for w in p[5].split(";") if w.strip()],
            "thumbnail": f"/art/joshua/{sid}.jpg" if (ROOT / f"public/art/joshua/{sid}.jpg").exists() else "",
            "status": "built" if (ROOT / f"public/art/joshua/{sid}.jpg").exists() else "coming-soon",
            "palette": "clay",
        })
        if (ROOT / f"public/art/joshua/{sid}.jpg").exists():
            playable.append({
                "id": sid,
                "book": "Joshua",
                "title": title,
                "passage": ref,
                "image": f"/art/joshua/{sid}.jpg",
                "duration": max(30, len(range_text(official, c1, v1, c2, v2)) * 8),
                "palette": "clay",
            })
        teaching_scenes[sid] = {
            "synopsis": p[3],
            "whyItMatters": p[4],
            "who": [w for w in p[5].split(";") if w.strip()],
            "where": [w for w in p[6].split(";") if w.strip()],
            "places": [],
            "when": p[7],
            "what": p[8],
            "why": p[9],
            "how": p[10],
        }

    dump(
        ROOT / "src/data/ot-scenes/joshua.json",
        {
            "_note": "Playable Joshua scene rows (scenes.json shape), one per scene with a still in public/art/joshua. No narration is recorded; duration is a reading estimate. Not merged while enabled=false.",
            "scenes": playable,
        },
    )

    kv_ref = GLANCE_META["keyVerse"]["ref"]
    kc1, kv1, kc2, kv2 = parse_ref(kv_ref)
    glance = dict(GLANCE_META)
    glance["keyVerse"] = {"ref": kv_ref, "text": " ".join(range_text(official, kc1, kv1, kc2, kv2))}
    why_words = glance["why"].split()
    assert 1 <= len(why_words) <= 30, len(why_words)
    assert 4 <= len(glance["who"]) <= 8
    assert 3 <= len(glance["where"]) <= 6

    idx_path = ROOT / "src/data/books/joshua.json"
    idx = json.loads(idx_path.read_text(encoding="utf-8"))
    idx.update({
        "_note": "Joshua book index. Data is filled (24 BSB chapters, 20 scenes, glance, teaching, cast) but enabled=false hides the book everywhere until Barry approves a preview. Scenes with a still are built; scenes without one stay coming-soon. No chapter narration has been recorded yet (no ElevenLabs until credits renew).",
        "enabled": False,
        "subtitle": "Into the Land",
        "featuredSceneId": rows[0][0],
        "glance": glance,
        "scenes": entries,
        "media": [],
        "discussions": [],
        "overviewMapIds": [],
        "overviewRouteIds": [],
        "intro": {**idx.get("intro", {}), **INTRO},
        "defaultPalette": "clay",
        "timelineIds": ["conquest-judges"],
    })
    idx.pop("mapId", None)
    dump(idx_path, idx)

    dump(
        ROOT / "src/data/scene-teaching/joshua.json",
        {
            "_note": "Our own words (commentary) for Joshua scenes, never Scripture. Quoted phrases are verbatim BSB. Art and maps are pending (places are empty).",
            "book": "joshua",
            "scenes": teaching_scenes,
        },
    )

    print(f"OK: {len(rows)} scenes, {len(order)} cast, {len(chapters)} chapters, {sum(len(v) for v in chapters.values())} verses, enabled={idx['enabled']}")


if __name__ == "__main__":
    main()
