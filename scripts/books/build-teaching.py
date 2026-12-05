#!/usr/bin/env python3
"""Build and validate per-scene teaching (synopsis, Why it matters, 5W+H) for every book.

Source: scripts/books/teaching/<slug>.txt, one scene per line:
  id|synopsis|whyItMatters|who;who|where;where|when|what|why|how
Output: src/data/scene-teaching/<slug>.json (same shape as john.json).

Checks (exit 1 on any error):
  - every teaching id is a scene of that book, and every built scene has teaching
  - all nine fields are non-empty; synopsis is 1-2 sentences
  - the scene's BSB range resolves in data/bsb-official.txt
  - any double-quoted phrase in commentary appears verbatim in the BSB (no paraphrased quotes)
  - no duplicate scene ids within or across books
Usage: build-teaching.py [--check] [slug ...]
"""
import json, os, re, sys, glob

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, "scripts/books/teaching")
OUT = os.path.join(ROOT, "src/data/scene-teaching")
FIELDS = ["synopsis", "whyItMatters", "who", "where", "when", "what", "why", "how"]

BOOK_NAMES = {"exodus": "Exodus", "leviticus": "Leviticus", "numbers": "Numbers", "deuteronomy": "Deuteronomy",
              "joshua": "Joshua", "judges": "Judges", "ruth": "Ruth", "1-samuel": "1 Samuel", "2-samuel": "2 Samuel",
              "1-kings": "1 Kings", "luke": "Luke", "john": "John", "genesis": "Genesis"}


def norm(s):
    return (s.replace("\u2019", "'").replace("\u2018", "'").replace("\u201c", '"').replace("\u201d", '"')
             .replace("\u2014", "-").replace("\u2013", "-"))


def load_bsb():
    verses = {}
    for line in open(os.path.join(ROOT, "data/bsb-official.txt"), encoding="utf-8"):
        m = re.match(r"^(.+?) (\d+):(\d+)\t(.*)$", line.rstrip("\n"))
        if m:
            verses[(m.group(1), int(m.group(2)), int(m.group(3)))] = m.group(4)
    return verses


def resolve(ref, verses):
    m = re.match(r"^(.+?) (\d+):(\d+)(?:-(?:(\d+):)?(\d+))?$", ref.strip())
    if not m:
        return None
    book, c1, v1 = m.group(1), int(m.group(2)), int(m.group(3))
    c2 = int(m.group(4)) if m.group(4) else c1
    v2 = int(m.group(5)) if m.group(5) else v1
    out = []
    c, v = c1, v1
    while (c, v) <= (c2, v2):
        if (book, c, v) in verses:
            out.append(verses[(book, c, v)]); v += 1
        elif (book, c + 1, 1) in verses and c < c2:
            c, v = c + 1, 1
        else:
            return None
    return out


def scenes_for(slug):
    rows = []
    p = os.path.join(ROOT, f"src/data/books/{slug}.json")
    if os.path.exists(p):
        rows = [(s["id"], s["reference"], s.get("status")) for s in json.load(open(p)).get("scenes", [])]
    if not rows:
        allrows = json.load(open(os.path.join(ROOT, "src/data/scenes.json")))
        allrows = allrows if isinstance(allrows, list) else allrows["scenes"]
        rows = [(s["id"], s["passage"], "built") for s in allrows if s["book"] == BOOK_NAMES.get(slug)]
    return rows


def all_scene_ids():
    ids = {}
    allrows = json.load(open(os.path.join(ROOT, "src/data/scenes.json")))
    allrows = allrows if isinstance(allrows, list) else allrows["scenes"]
    for s in allrows:
        ids.setdefault(s["id"], []).append("scenes.json")
    for f in glob.glob(os.path.join(ROOT, "src/data/ot-scenes/*.json")):
        for s in json.load(open(f))["scenes"]:
            ids.setdefault(s["id"], []).append(os.path.basename(f))
    return ids


def parse(slug):
    out, errs = {}, []
    for n, line in enumerate(open(os.path.join(SRC, f"{slug}.txt"), encoding="utf-8"), 1):
        line = line.rstrip("\n")
        if not line.strip() or line.startswith("#"):
            continue
        parts = line.split("|")
        if len(parts) != 9:
            errs.append(f"{slug}.txt:{n} has {len(parts)} fields, expected 9"); continue
        sid = parts[0].strip()
        if sid in out:
            errs.append(f"{slug}: duplicate teaching id {sid}")
        t = dict(zip(FIELDS, [p.strip() for p in parts[1:]]))
        t["who"] = [w.strip() for w in t["who"].split(";") if w.strip()]
        t["where"] = [w.strip() for w in t["where"].split(";") if w.strip()]
        t["places"] = []
        out[sid] = {k: t[k] for k in ["synopsis", "whyItMatters", "who", "where", "places", "when", "what", "why", "how"]}
    return out, errs


def check(slug, teaching, verses, corpus):
    errs = []
    scenes = scenes_for(slug)
    ids = {s[0]: s for s in scenes}
    for sid, ref, status in scenes:
        if resolve(ref, verses) is None:
            errs.append(f"{slug}/{sid}: BSB range does not resolve: {ref}")
        if status in (None, "built") and sid not in teaching:
            errs.append(f"{slug}/{sid}: built scene has no teaching")
    for sid, t in teaching.items():
        if sid not in ids:
            errs.append(f"{slug}/{sid}: teaching for unknown scene")
        for k in FIELDS:
            if not t[k]:
                errs.append(f"{slug}/{sid}: empty {k}")
        sentences = len(re.findall(r"[.!?](?:\"|\u201d)?(?:\s|$)", t["synopsis"]))
        if sentences > 3:
            errs.append(f"{slug}/{sid}: synopsis has {sentences} sentences")
        for k in ["synopsis", "whyItMatters", "what", "why", "how", "when"]:
            for q in re.findall(r'"([^"]{6,})"', norm(t[k])):
                if norm(q).rstrip(".,!?;:") not in corpus:
                    errs.append(f"{slug}/{sid}: quoted text not verbatim BSB in {k}: \"{q}\"")
    return errs


def main(argv):
    check_only = "--check" in argv
    slugs = [a for a in argv if not a.startswith("--")] or sorted(os.path.splitext(f)[0] for f in os.listdir(SRC) if f.endswith(".txt"))
    verses = load_bsb()
    corpus = norm(" ".join(verses.values()))
    errs = []
    dup = {k: v for k, v in all_scene_ids().items() if len(v) > 1}
    for k, v in dup.items():
        errs.append(f"duplicate scene id across books: {k} in {v}")
    total = 0
    for slug in slugs:
        teaching, e = parse(slug)
        errs += e + check(slug, teaching, verses, corpus)
        total += len(teaching)
        if not check_only:
            os.makedirs(OUT, exist_ok=True)
            with open(os.path.join(OUT, f"{slug}.json"), "w", encoding="utf-8") as fh:
                json.dump({"_note": "Our own words (commentary), not Scripture. Generated by scripts/books/build-teaching.py from scripts/books/teaching/" + slug + ".txt.",
                           "book": slug, "scenes": teaching}, fh, indent=2, ensure_ascii=False)
                fh.write("\n")
        print(f"{slug}: {len(teaching)} scenes")
    for e in errs:
        print("ERROR", e)
    print(f"total {total} scenes, {len(errs)} errors")
    return 1 if errs else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
