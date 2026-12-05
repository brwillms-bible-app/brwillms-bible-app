#!/usr/bin/env python3
"""Builds bundled public-domain text for the whole Gospel of John (chapters 1–21).

- src/data/bsb-john.json from https://bereanbible.com/bsb.txt (public domain BSB).
- src/data/translations/{kjv,web,asv}-john.json from bible-api.com (public domain).
Source files are cached in /workspace/john-src. This is NOT ESV text; ESV is never stored.
"""
import json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
SRC = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "/workspace/john-src")
FIRST, LAST = 1, 21
COUNTS = {1: 51, 2: 25, 3: 36, 4: 54, 5: 47, 6: 71, 7: 53, 8: 59, 9: 41, 10: 42, 11: 57, 12: 50, 13: 38, 14: 31, 15: 27, 16: 33, 17: 26, 18: 40, 19: 42, 20: 31, 21: 25}

chapters = {c: [] for c in range(FIRST, LAST + 1)}
for line in (SRC / "bsb.txt").read_text(encoding="utf-8").splitlines():
    m = re.match(r"^John (\d+):(\d+)\t(.*)$", line)
    if not m:
        continue
    c, v, t = int(m[1]), int(m[2]), m[3].strip()
    if FIRST <= c <= LAST:
        chapters[c].append({"verse": v, "text": re.sub(r"\s+", " ", t)})
for c, vs in chapters.items():
    assert len(vs) == COUNTS[c], (c, len(vs))
bsb = {
    "_source": "https://bereanbible.com/bsb.txt",
    "_note": "Official Berean Standard Bible (BSB) text for John 1:1–21:25, extracted from https://bereanbible.com/bsb.txt, which is dedicated to the public domain. This is NOT ESV text.",
    "book": "John",
    "chapters": [{"chapter": c, "verses": chapters[c]} for c in chapters],
    # The translation's own footnote, shown beside the passage (never inserted into verse text).
    "notes": [
        {"start": [7, 53], "end": [8, 11], "text": "Some early manuscripts do not include John 7:53 through John 8:11.",
         "source": "BSB footnote (https://biblehub.com/bsb/john/7.htm)"},
    ],
}
(ROOT / "src/data/bsb-john.json").write_text(json.dumps(bsb, ensure_ascii=False, indent=2) + "\n")

for t in ("kjv", "web", "asv"):
    out = []
    for c in range(FIRST, LAST + 1):
        raw = json.loads((SRC / f"{t}-{c}.json").read_text())
        vs = [{"verse": v["verse"], "text": re.sub(r"\s+", " ", v["text"]).strip()} for v in raw["verses"]]
        assert len(vs) == COUNTS[c], (t, c, len(vs))
        out.append({"chapter": c, "verses": vs})
    doc = {
        "translation": t,
        "book": "John",
        "source": f"https://bible-api.com/John+1?translation={t}",
        "note": "Public domain. Fetched from bible-api.com for John 1–21 (one request per chapter), whitespace normalized. This is NOT ESV text.",
        "chapters": out,
    }
    (ROOT / f"src/data/translations/{t}-john.json").write_text(json.dumps(doc, ensure_ascii=False, indent=2) + "\n")
print("ok")
