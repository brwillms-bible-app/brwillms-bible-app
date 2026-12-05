#!/usr/bin/env python3
"""Add Luke's 83 scene pages (John's coexist model) without touching the chapter reader or audio.

Reads src/data/narration-scripts/luke.json (scene ids and passages) and /workspace/luke/luke-scenes.md titles
(copied into scripts/books/luke-scene-titles.tsv). Writes Luke rows into src/data/scenes.json (no image: the
scene page shows the coded "Art coming" slot) and the scene list in src/data/books/luke.json.
The hidden shepherds-angels row stays as is. No audio is created, split, or re-timed.
"""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
J = lambda p: json.load(open(os.path.join(ROOT, p), encoding="utf-8"))
def W(p, d): open(os.path.join(ROOT, p), "w", encoding="utf-8").write(json.dumps(d, indent=2, ensure_ascii=False) + "\n")
titles = dict(l.rstrip("\n").split("\t")[:2] for l in open(os.path.join(ROOT, "scripts/books/luke-scene-titles.tsv"), encoding="utf-8") if l.strip())
scripts = J("src/data/narration-scripts/luke.json")["scenes"]
scenes_file = J("src/data/scenes.json")
rows = [s for s in scenes_file["scenes"] if not (s.get("book") == "Luke" and s["id"].startswith("luke-"))]
entries = []
for i, sc in enumerate(scripts, 1):
    sid, ref = sc["sceneId"], sc["passage"]
    m = re.match(r"^Luke (\d+):(\d+)(?:-(?:(\d+):)?(\d+))?$", ref)
    c1, v1 = int(m.group(1)), int(m.group(2)); c2 = int(m.group(3) or c1); v2 = int(m.group(4) or v1)
    chars = sum(len(seg["text"]) for seg in sc["segments"])
    rows.append({"id": sid, "book": "Luke", "title": titles[sid], "passage": ref, "duration": max(20, round(chars / 15)), "palette": "gospels"})
    entries.append({"id": sid, "title": titles[sid], "reference": ref, "canonicalRef": f"LUK.{c1}.{v1}-LUK.{c2}.{v2}", "order": i,
                    "era": "Life of Jesus", "timelineId": "life-of-jesus", "castIds": [], "thumbnail": "", "status": "built", "palette": "gospels"})
scenes_file["scenes"] = rows
W("src/data/scenes.json", scenes_file)
idx = J("src/data/books/luke.json")
idx["scenes"] = entries
W("src/data/books/luke.json", idx)
print(len(entries), "Luke scenes")
