#!/usr/bin/env python3
"""Scaffold a TEXT-ONLY book (no art files, no audio) from a compact spec.

Inputs:  scripts/books/scaffold/<slug>.json  (book meta: intro, glance, cast roles)
         scripts/books/scaffold/<slug>.txt   (one scene per line:
           id|title|ref|synopsis|whyItMatters|who;who|where;where|when|what|why|how)
Outputs: src/data/bsb-<slug>.json (whole book, verbatim BSB), src/data/ot-scenes/<slug>.json,
         src/data/books/<slug>.json (enabled, textOnly), src/data/cast/<slug>.json,
         scripts/books/teaching/<slug>.txt (then run build-teaching.py).
Scenes carry no `image`: the scene page shows the coded "Art coming" slot. A later art pass adds
/art/<slug>/<scene-id>.jpg (1280x720) and sets `image` / `thumbnail`.
Never sends anything to ElevenLabs; narration scripts stay empty.
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# Same heading rule as src/lib/bookTimeline.ts (timelineHeading): books named for a person
# take an apostrophe s ("Ruth's timeline", "Titus's timeline"); every other book has none
# ("Genesis timeline", "Judges timeline"). Keyed by slug or display name.
PERSON_NAMED_BOOK_SLUGS = {
    "joshua", "ruth", "1-samuel", "2-samuel", "ezra", "nehemiah", "esther", "job",
    "isaiah", "jeremiah", "ezekiel", "daniel", "hosea", "joel", "amos", "obadiah",
    "jonah", "micah", "nahum", "habakkuk", "zephaniah", "haggai", "zechariah", "malachi",
    "matthew", "mark", "luke", "john", "1-timothy", "2-timothy", "titus", "philemon",
    "james", "1-peter", "2-peter", "1-john", "2-john", "3-john", "jude",
}
PERSON_NAMED_BOOK_NAMES = {
    "Joshua", "Ruth", "1 Samuel", "2 Samuel", "Ezra", "Nehemiah", "Esther", "Job",
    "Isaiah", "Jeremiah", "Ezekiel", "Daniel", "Hosea", "Joel", "Amos", "Obadiah",
    "Jonah", "Micah", "Nahum", "Habakkuk", "Zephaniah", "Haggai", "Zechariah", "Malachi",
    "Matthew", "Mark", "Luke", "John", "1 Timothy", "2 Timothy", "Titus", "Philemon",
    "James", "1 Peter", "2 Peter", "1 John", "2 John", "3 John", "Jude",
}

def timeline_heading(slug, name):
    if slug in PERSON_NAMED_BOOK_SLUGS or name in PERSON_NAMED_BOOK_NAMES:
        return f"{name}'s timeline"
    return f"{name} timeline"

CODES = {"deuteronomy": "DEU", "joshua": "JOS", "judges": "JDG", "1-samuel": "1SA", "2-samuel": "2SA", "1-kings": "1KI"}
ERAS = {"exodus": "Egypt", "conquest-judges": "Conquest and judges", "united-kingdom": "United kingdom", "divided-kingdom": "Divided kingdom"}


def kebab(s):
    if s.strip() == "The LORD":
        return "the_lord"  # same cast id as Exodus/Numbers, which is the voice role
    return re.sub(r"[^a-z0-9]+", "-", s.lower().replace("\u2019", "").replace("'", "")).strip("-")


def load_bsb(book):
    chapters = {}
    for line in open(os.path.join(ROOT, "data/bsb-official.txt"), encoding="utf-8"):
        m = re.match(r"^(.+?) (\d+):(\d+)\t(.*)$", line.rstrip("\n"))
        if m and m.group(1) == book:
            chapters.setdefault(int(m.group(2)), []).append({"verse": int(m.group(3)), "text": m.group(4).strip()})
    return chapters


def verses_in(ref, chapters):
    m = re.match(r"^.+? (\d+):(\d+)(?:-(?:(\d+):)?(\d+))?$", ref)
    c1, v1 = int(m.group(1)), int(m.group(2))
    c2 = int(m.group(3)) if m.group(3) else c1
    v2 = int(m.group(4)) if m.group(4) else v1
    out = []
    for c in range(c1, c2 + 1):
        for v in chapters[c]:
            if (c, v["verse"]) >= (c1, v1) and (c, v["verse"]) <= (c2, v2):
                out.append(v)
    return c1, v1, c2, v2, out


def main(slug):
    meta = json.load(open(os.path.join(ROOT, f"scripts/books/scaffold/{slug}.json")))
    name = meta["name"]
    chapters = load_bsb(name)
    rows = []
    for n, line in enumerate(open(os.path.join(ROOT, f"scripts/books/scaffold/{slug}.txt"), encoding="utf-8"), 1):
        line = line.rstrip("\n")
        if not line.strip() or line.startswith("#"):
            continue
        p = [x.strip() for x in line.split("|")]
        if len(p) != 11:
            sys.exit(f"{slug}.txt:{n}: {len(p)} fields, expected 11")
        rows.append(p)

    # 1) Verbatim BSB pack for the whole book.
    pack = {
        "_source": "https://bereanbible.com/bsb.txt",
        "_note": f"Official Berean Standard Bible (BSB) text for {name}, extracted verbatim from data/bsb-official.txt (https://bereanbible.com/bsb.txt, public domain) by scripts/books/scaffold-book.py. This is NOT ESV text.",
        "book": name,
        "chapters": [{"chapter": c, "verses": chapters[c]} for c in sorted(chapters)],
        "notes": [],
    }
    json.dump(pack, open(os.path.join(ROOT, f"src/data/bsb-{slug}.json"), "w", encoding="utf-8"), indent=2, ensure_ascii=False)

    # 2) Cast from every Who name.
    roles = meta.get("cast", {})
    people, order = {}, []
    for p in rows:
        for who in p[5].split(";"):
            who = who.strip()
            if not who:
                continue
            pid = kebab(who)
            if pid not in people:
                people[pid] = {"id": pid, "name": who, "role": roles.get(who, f"Appears in {name}."), "firstAppearance": p[2], "sceneIds": []}
                order.append(pid)
            if p[0] not in people[pid]["sceneIds"]:
                people[pid]["sceneIds"].append(p[0])
    cast = {"_note": f"{name} roster for the text-only scaffold (no portraits yet). Generated by scripts/books/scaffold-book.py.", "people": [people[i] for i in order]}
    json.dump(cast, open(os.path.join(ROOT, f"src/data/cast/{slug}.json"), "w", encoding="utf-8"), indent=2, ensure_ascii=False)

    # 3) Scene rows and book index.
    timeline = meta["timelineId"]
    code = CODES[slug]
    ot_rows, entries, teaching = [], [], []
    for i, p in enumerate(rows, 1):
        sid, title, ref = p[0], p[1], p[2]
        c1, v1, c2, v2, vs = verses_in(ref, chapters)
        ot_rows.append({"id": sid, "book": name, "title": title, "passage": ref, "duration": max(30, len(vs) * 8), "palette": meta.get("palette", "clay")})
        entries.append({
            "id": sid, "title": title, "reference": ref, "canonicalRef": f"{code}.{c1}.{v1}-{code}.{c2}.{v2}",
            "order": i, "era": ERAS[timeline], "timelineId": timeline,
            "castIds": [kebab(w) for w in p[5].split(";") if w.strip()],
            "thumbnail": "", "status": "built", "palette": meta.get("palette", "clay"),
        })
        teaching.append("|".join([sid] + p[3:]))
    json.dump({"_note": f"Playable {name} scene rows (scenes.json shape), text-only: no image until the art pass.", "scenes": ot_rows},
              open(os.path.join(ROOT, f"src/data/ot-scenes/{slug}.json"), "w", encoding="utf-8"), indent=2, ensure_ascii=False)

    idx_path = os.path.join(ROOT, f"src/data/books/{slug}.json")
    idx = json.load(open(idx_path))
    periods = {p["id"] for p in json.load(open(os.path.join(ROOT, "src/data/timeline/periods.json")))["periods"]}
    timeline_ids = list(idx.get("timelineIds") or [timeline])
    if timeline not in timeline_ids:
        timeline_ids.append(timeline)
    unknown = [t for t in timeline_ids if t not in periods]
    if unknown:
        sys.exit(f"{slug}: timelineId(s) {unknown} are not in src/data/timeline/periods.json")
    glance = dict(meta["glance"])
    kref = glance["keyVerse"]["ref"]
    _, _, _, _, kv = verses_in(kref, chapters)
    glance["keyVerse"] = {"ref": kref, "text": " ".join(v["text"] for v in kv)}
    # Optional timeline card fields from the scaffold spec (see docs/book-template-timeline.md).
    scene_ids = [e["id"] for e in entries]
    timeline_card = {}
    if meta.get("timelinePhrase"):
        timeline_card["timelinePhrase"] = meta["timelinePhrase"]
    elif not any(p.get("phrase") for p in json.load(open(os.path.join(ROOT, "src/data/timeline/periods.json")))["periods"] if p["id"] == timeline):
        sys.exit(f"{slug}: add timelinePhrase to the scaffold json (the era has no default phrase)")
    if meta.get("timelineEvents"):
        if len(meta["timelineEvents"]) > 12:
            sys.exit(f"{slug}: timelineEvents has more than 12 events; use timelineSections for a long book")
        for ev in meta["timelineEvents"]:
            if ev.get("sceneId") and ev["sceneId"] not in scene_ids:
                sys.exit(f"{slug}: timelineEvents sceneId {ev['sceneId']} is not a scene in {slug}")
        timeline_card["timelineEvents"] = meta["timelineEvents"]
    if meta.get("timelineSections"):
        secs = meta["timelineSections"]
        starts = [scene_ids.index(x["fromSceneId"]) if x["fromSceneId"] in scene_ids else -1 for x in secs]
        if not (5 <= len(secs) <= 10) or starts[0] != 0 or any(b <= a for a, b in zip(starts, starts[1:])) or -1 in starts:
            sys.exit(f"{slug}: timelineSections needs 5 to 10 sections, the first at the first scene, in scene order")
        timeline_card["timelineSections"] = secs
    idx.update({
        "_note": f"{name} book index. TEXT-ONLY scaffold (no art, no narration) generated by scripts/books/scaffold-book.py.",
        "enabled": True, "textOnly": True, "subtitle": meta.get("subtitle", name),
        "featuredSceneId": rows[0][0], "glance": glance, "scenes": entries, "discussions": [],
        # Book timeline standard (docs/book-template-timeline.md): the era id(s) this book's scenes use, the
        # optional card fields, and a default Media timeline item. The heading comes from timeline_heading()
        # (same rule as the app; checked by the conformance test), so the title is never hand-written.
        # No year or date fields; dates stay approximate prose.
        "timelineIds": timeline_ids,
        **timeline_card,
        "media": [{"id": f"{slug}-timeline", "kind": "timeline", "title": timeline_heading(slug, name), "blurb": glance["when"]}],
        "overviewMapIds": [], "overviewRouteIds": [],
    })
    idx.pop("mapId", None)
    idx["intro"] = {**idx.get("intro", {}), **meta["intro"]}
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), indent=2, ensure_ascii=False)

    with open(os.path.join(ROOT, f"scripts/books/teaching/{slug}.txt"), "w", encoding="utf-8") as fh:
        fh.write(f"# Generated from scripts/books/scaffold/{slug}.txt by scaffold-book.py; edit the scaffold, not this file.\n")
        fh.write("\n".join(teaching) + "\n")
    print(f"{slug}: {len(rows)} scenes, {len(order)} cast, {len(chapters)} chapters")


if __name__ == "__main__":
    for s in sys.argv[1:]:
        main(s)
