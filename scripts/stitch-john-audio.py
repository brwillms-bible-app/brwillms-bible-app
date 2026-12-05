#!/usr/bin/env python3
"""Stitch John's per-segment clips (Bradley Jesus + narrator/other voices) into one file per scene
and one per chapter, in script order, with short gaps. No ElevenLabs calls.

Writes public/audio/john-scene-<sceneId>.m4a and public/audio/john-<n>-1-<last>.m4a (AAC 64k mono
44.1 kHz, like Genesis), and wires tts-segments entries (segments + measuredTimings frames, 1152-sample
units) into src/data/audio.json `entries` (scenes) and `chapters`.
"""
from __future__ import annotations
import json, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SR = 44100
GAP = 0.25  # seconds of silence between segments
FRAME = 1152
d = json.loads((ROOT / "src/data/narration-scripts/john.json").read_text())
clips = {}
for man in ("src/data/john-jesus-audio.json", "src/data/john-segment-audio.json"):
    for c in json.loads((ROOT / man).read_text())["clips"]:
        clips[(c["sceneId"], c["segmentIndex"])] = c
bsb = json.loads((ROOT / "src/data/bsb-john.json").read_text())
counts = {}
for ch in bsb["chapters"]:
    counts[ch["chapter"]] = max(v["verse"] if "verse" in v else v["number"] for v in ch["verses"])


def pcm(path: Path) -> bytes:
    return subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(path), "-f", "s16le", "-ac", "1", "-ar", str(SR), "-"])


_cache: dict[str, bytes] = {}


def get_pcm(rel: str) -> bytes:
    if rel not in _cache:
        _cache[rel] = pcm(ROOT / "public" / rel.lstrip("/"))
    return _cache[rel]


def stitch(items: list[tuple[dict, dict]], out_rel: str) -> tuple[list[int], float]:
    gap = b"\x00\x00" * int(GAP * SR)
    buf = bytearray(); bounds = []
    for k, (_seg, clip) in enumerate(items):
        start = len(buf) // 2
        buf += get_pcm(clip["file"])
        if k < len(items) - 1:
            buf += gap
        bounds.append((start, len(buf) // 2))
    frames = [round(e / FRAME) - round(s / FRAME) for s, e in bounds]
    out = ROOT / "public" / out_rel.lstrip("/")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ac", "1", "-ar", str(SR), "-i", "-",
                    "-c:a", "aac", "-b:a", "64k", "-ac", "1", "-ar", str(SR), "-movflags", "+faststart", str(out)],
                   input=bytes(buf), check=True)
    return frames, len(buf) / 2 / SR


def seg_out(g: dict) -> dict:
    return {k: g[k] for k in ("speaker", "chapter", "verses", "quoted", "unclosed", "text") if k in g}


missing = [(s["sceneId"], i) for s in d["scenes"] for i, _ in enumerate(s["segments"]) if (s["sceneId"], i) not in clips]
if missing:
    print("MISSING CLIPS", len(missing), missing[:5]); sys.exit(2)
for (sid, i), c in clips.items():
    seg = next(s for s in d["scenes"] if s["sceneId"] == sid)["segments"][i]
    assert c["text"] == seg["text"] and c["speaker"] == seg["speaker"], (sid, i)

audio = json.loads((ROOT / "src/data/audio.json").read_text())
audio["entries"] = [e for e in audio["entries"] if not e["id"].startswith("john-scene-")]
audio["chapters"] = [e for e in audio["chapters"] if not e["id"].startswith("john-")]
total_scene_sec = 0.0
by_chapter: dict[int, list[tuple[dict, dict]]] = {}
for s in d["scenes"]:
    items = [(g, clips[(s["sceneId"], i)]) for i, g in enumerate(s["segments"])]
    rel = f"/audio/john-scene-{s['sceneId']}.m4a"
    frames, sec = stitch(items, rel)
    total_scene_sec += sec
    audio["entries"].append({"id": f"john-scene-{s['sceneId']}", "passage": s["passage"], "kind": "tts-segments",
                             "translation": "bsb", "segments": [seg_out(g) for g, _ in items],
                             "measuredTimings": {"sampleRate": SR, "frames": frames}, "file": rel})
    for g, c in items:
        by_chapter.setdefault(g["chapter"], []).append((g, c))
    print(f"scene {s['sceneId']} {sec/60:.2f} min", flush=True)
total_ch_sec = 0.0
for n in sorted(by_chapter):
    items = by_chapter[n]
    rel = f"/audio/john-{n}-1-{counts[n]}.m4a"
    frames, sec = stitch(items, rel)
    total_ch_sec += sec
    audio["chapters"].append({"id": f"john-{n}", "passage": f"John {n}:1-{counts[n]}", "kind": "tts-segments",
                              "translation": "bsb", "segments": [seg_out(g) for g, _ in items],
                              "measuredTimings": {"sampleRate": SR, "frames": frames}, "file": rel})
    print(f"chapter {n} {sec/60:.2f} min", flush=True)
# A scene that is a whole chapter shares the chapter file (like Genesis 2), so "John 15" and the scene agree.
chapter_by_passage = {c["passage"]: c for c in audio["chapters"] if c["id"].startswith("john-")}
for e in audio["entries"]:
    c = chapter_by_passage.get(e["passage"]) if e["id"].startswith("john-scene-") else None
    if c and c["segments"] == e["segments"]:
        (ROOT / "public" / e["file"].lstrip("/")).unlink(missing_ok=True)
        e["file"], e["measuredTimings"] = c["file"], c["measuredTimings"]
(ROOT / "src/data/audio.json").write_text(json.dumps(audio, indent=2, ensure_ascii=False) + "\n")
print(json.dumps({"scenes": len(d["scenes"]), "scene_minutes": round(total_scene_sec / 60, 1),
                  "chapters": len(by_chapter), "chapter_minutes": round(total_ch_sec / 60, 1)}))
