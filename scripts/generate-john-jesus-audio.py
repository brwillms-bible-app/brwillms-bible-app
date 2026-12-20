#!/usr/bin/env python3
"""Render ONLY Jesus' segments of the John narration scripts with ElevenLabs (Bradley).

Approved by Barry 2026-11-21 7:59 PM CT for Jesus' lines only. Narrator/other voices are NOT
generated here. Same model/settings as the Genesis narration (eleven_multilingual_v2, default
voice settings). Text is the narration-script segment text verbatim (BSB words, quote marks
stripped only). Never prints the API key. Stops at the first quota/credit/permission error.
Resume-safe: existing files are skipped.

Files: public/audio/john/<sceneId>/<segmentIndex:02d>-jesus.m4a, where segmentIndex is the
segment's index in src/data/narration-scripts/john.json, so narrator/other segments can be
slotted in later without re-rendering Jesus. Manifest: src/data/john-jesus-audio.json.
"""
from __future__ import annotations
import json, os, subprocess, sys, time, urllib.error, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCRIPTS = ROOT / "src/data/narration-scripts/john.json"
OUT = ROOT / "public/audio/john"
MANIFEST = ROOT / "src/data/john-jesus-audio.json"
MODEL = "eleven_multilingual_v2"
VOICE_ID = "RexqLjNzkCjWogguKyff"  # Bradley - Earnest Narrator (community library)
KEY = os.environ.get("ELEVENLABS_API_KEY", "").strip()

class Stop(Exception):
    pass

sys.path.insert(0, str(Path(__file__).resolve().parent / "lib"))
from pronunciation_dictionary import tts_body  # shared biblical pronunciation dictionary (no network)

def tts(text: str, dest: Path) -> tuple[int, str | None]:
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE_ID}"
    body = json.dumps(tts_body(text, MODEL)).encode()  # adds pronunciation_dictionary_locators once the shared dictionary is uploaded
    for attempt in range(4):
        req = urllib.request.Request(url, data=body, method="POST", headers={
            "xi-api-key": KEY, "Accept": "audio/mpeg", "Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                data = r.read(); h = {k.lower(): v for k, v in r.headers.items()}
            if len(data) < 100:
                raise RuntimeError(f"short audio payload ({len(data)} bytes)")
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(data)
            cost = h.get("character-cost") or h.get("x-character-count")
            try:
                cost_n = int(cost) if cost else len(text)
            except ValueError:
                cost_n = len(text)
            return cost_n, h.get("x-character-quota-remaining") or h.get("character-quota-remaining")
        except urllib.error.HTTPError as e:
            detail = ""
            try:
                detail = json.loads(e.read().decode("utf-8", "replace")).get("detail", "")
                detail = detail.get("status", "") if isinstance(detail, dict) else str(detail)[:80]
            except Exception:
                pass
            if e.code == 429 and "quota" not in detail.lower() and attempt < 3:
                time.sleep(2 ** attempt + 1); continue
            if e.code in (500, 502, 503) and attempt < 3:
                time.sleep(2 ** attempt + 1); continue
            raise Stop(f"HTTP {e.code} {detail}".strip())
        except (urllib.error.URLError, TimeoutError) as e:
            if attempt < 3:
                time.sleep(2 ** attempt + 1); continue
            raise Stop(type(e).__name__)
    raise Stop("tts failed")

def duration(p: Path) -> float:
    out = subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)])
    return round(float(out.strip()), 3)

def main() -> int:
    if not KEY:
        print("ELEVENLABS_API_KEY is not set"); return 1
    d = json.loads(SCRIPTS.read_text())
    man = json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {}
    done = {(c["sceneId"], c["segmentIndex"]): c for c in man.get("clips", [])}
    clips, sent, cost_sum, remaining, stopped = [], 0, 0, None, None
    for s in d["scenes"]:
        for i, g in enumerate(s["segments"]):
            if g["speaker"] != "jesus":
                continue
            rel = f"/audio/john/{s['sceneId']}/{i:02d}-jesus.m4a"
            dest = ROOT / "public" / rel.lstrip("/")
            key = (s["sceneId"], i)
            if key in done and dest.exists() and done[key]["text"] == g["text"]:
                clips.append(done[key]); continue
            if stopped:
                continue
            try:
                c, rem = tts(g["text"], dest)
            except Stop as e:
                stopped = f"{s['sceneId']} #{i}: {e}"
                print("STOP", stopped, flush=True); continue
            sent += len(g["text"]); cost_sum += c; remaining = rem or remaining
            clip = {"sceneId": s["sceneId"], "segmentIndex": i, "chapter": g.get("chapter"), "verses": g.get("verses"),
                    "speaker": "jesus", "voiceId": VOICE_ID, "model": MODEL, "text": g["text"],
                    "characters": len(g["text"]), "characterCost": c, "file": rel, "duration": duration(dest)}
            clips.append(clip)
            print(f"ok {s['sceneId']} #{i} chars={len(g['text'])} cost={c}", flush=True)
            MANIFEST.write_text(json.dumps({**man, "clips": clips}, indent=2, ensure_ascii=False) + "\n")
    man = {"_note": "Jesus-only segment clips for John (Bradley, eleven_multilingual_v2). Approved 2026-11-21 7:59 PM CT for Jesus' lines only. NOT wired into playback: scenes still play without these until narrator and other voices are approved and stitched. segmentIndex points into src/data/narration-scripts/john.json.",
           "voice": {"name": "Bradley - Earnest Narrator", "voiceId": VOICE_ID}, "model": MODEL, "clips": clips}
    MANIFEST.write_text(json.dumps(man, indent=2, ensure_ascii=False) + "\n")
    total = sum(c["characters"] for c in clips)
    print(json.dumps({"clips": len(clips), "chars_in_clips": total, "chars_sent_this_run": sent,
                      "character_cost_this_run": cost_sum, "remaining": remaining, "stopped": stopped}), flush=True)
    return 0 if not stopped else 2

if __name__ == "__main__":
    raise SystemExit(main())
