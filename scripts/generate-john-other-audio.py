#!/usr/bin/env python3
"""Render John's NON-Jesus narration segments (narrator + every other speaker) with ElevenLabs.

Approved by Barry 2026-11-21 8:21 PM CT. HARD CAP: 56,000 characters sent. Jesus is never
re-rendered (see generate-john-jesus-audio.py). Voices resolve exactly like src/lib/speech/voices.ts:
env var, else the role's defaultVoiceId, then each fallback env, ending at the narrator (Roger).
Roles not in voices.json fall back to Roger. Model eleven_multilingual_v2 with default settings
(same as Genesis). Text is the segment text verbatim. Never prints the API key. Stops at the first
402/401/403/quota error. Resume-safe.

Files: public/audio/john/<sceneId>/<segmentIndex:02d>-<speaker>.m4a; manifest src/data/john-segment-audio.json.
"""
from __future__ import annotations
import json, os, subprocess, sys, threading, time, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCRIPTS = ROOT / "src/data/narration-scripts/john.json"
_VOICES_FILE = json.loads((ROOT / "src/data/voices.json").read_text())
VOICES = _VOICES_FILE["roles"]
ALIASES = {k: v for k, v in _VOICES_FILE.get("aliases", {}).items() if k != "_note"}
MANIFEST = ROOT / "src/data/john-segment-audio.json"
MODEL = "eleven_multilingual_v2"
CAP = 56_000
REJECTED = {"".join(["hfqsl1", "OMbiWsgPpht3el"]), "".join(["iP95p4", "xoKVk53GoZ742B"])}
KEY = os.environ.get("ELEVENLABS_API_KEY", "").strip()


sys.path.insert(0, str(Path(__file__).resolve().parent / "lib"))
from pronunciation_dictionary import tts_body  # shared biblical pronunciation dictionary (no network)

def env_chain(role: str) -> list[str]:
    chain: list[str] = []
    cfg = VOICES.get(role) or VOICES.get(ALIASES.get(role, ""))
    if cfg:
        chain.append(cfg["voiceEnv"])
        chain += [e for e in cfg["fallbackEnvs"] if e not in chain]
    if "ELEVENLABS_VOICE_NARRATOR" not in chain:
        chain.append("ELEVENLABS_VOICE_NARRATOR")
    return chain


def resolve(role: str) -> tuple[str, str, str]:
    for name in env_chain(role):
        v = os.environ.get(name, "").strip()
        if v:
            return v, name, "env"
        for cfg in VOICES.values():
            if cfg["voiceEnv"] == name and (cfg.get("defaultVoiceId") or "").strip():
                return cfg["defaultVoiceId"].strip(), name, "default"
    raise SystemExit(f"no voice for {role}")


class Stop(Exception):
    pass


stop_event = threading.Event()


def tts(voice: str, text: str, dest: Path) -> int:
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice}"
    body = json.dumps(tts_body(text, MODEL)).encode()  # adds pronunciation_dictionary_locators once the shared dictionary is uploaded
    for attempt in range(5):
        if stop_event.is_set():
            raise Stop("stopped")
        req = urllib.request.Request(url, data=body, method="POST", headers={
            "xi-api-key": KEY, "Accept": "audio/mpeg", "Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                data = r.read(); h = {k.lower(): v for k, v in r.headers.items()}
            if len(data) < 100:
                raise Stop(f"short audio payload ({len(data)} bytes)")
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(data)
            cost = h.get("character-cost") or h.get("x-character-count")
            try:
                return int(cost) if cost else len(text)
            except ValueError:
                return len(text)
        except urllib.error.HTTPError as e:
            detail = ""
            try:
                dj = json.loads(e.read().decode("utf-8", "replace")).get("detail", "")
                detail = dj.get("status", "") if isinstance(dj, dict) else str(dj)[:80]
            except Exception:
                pass
            if e.code == 429 and "quota" not in detail.lower() and attempt < 4:
                time.sleep(2 ** attempt + 1); continue
            if e.code in (500, 502, 503, 504) and attempt < 4:
                time.sleep(2 ** attempt + 1); continue
            raise Stop(f"HTTP {e.code} {detail}".strip())
        except (urllib.error.URLError, TimeoutError) as e:
            if attempt < 4:
                time.sleep(2 ** attempt + 1); continue
            raise Stop(type(e).__name__)
    raise Stop("tts failed")


def duration(p: Path) -> float:
    out = subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)])
    return round(float(out.strip()), 3)


def main() -> int:
    dry = "--dry-run" in sys.argv
    d = json.loads(SCRIPTS.read_text())
    old = json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {"clips": []}
    done = {(c["sceneId"], c["segmentIndex"]): c for c in old["clips"]}
    jobs, keep, fallbacks = [], [], {}
    for s in d["scenes"]:
        for i, g in enumerate(s["segments"]):
            if g["speaker"] == "jesus":
                continue
            voice, env_name, src = resolve(g["speaker"])
            assert voice not in REJECTED, g["speaker"]
            if g["speaker"] not in VOICES or env_name == "ELEVENLABS_VOICE_NARRATOR" and g["speaker"] != "narrator":
                fallbacks.setdefault(g["speaker"], 0); fallbacks[g["speaker"]] += len(g["text"])
            rel = f"/audio/john/{s['sceneId']}/{i:02d}-{g['speaker']}.m4a"
            dest = ROOT / "public" / rel.lstrip("/")
            prev = done.get((s["sceneId"], i))
            if prev and dest.exists() and prev["text"] == g["text"] and prev["voiceId"] == voice:
                keep.append(prev); continue
            jobs.append({"sceneId": s["sceneId"], "segmentIndex": i, "chapter": g.get("chapter"), "verses": g.get("verses"),
                         "speaker": g["speaker"], "voiceId": voice, "voiceEnv": env_name, "model": MODEL,
                         "text": g["text"], "characters": len(g["text"]), "file": rel})
    to_send = sum(j["characters"] for j in jobs)
    print(json.dumps({"segments_to_render": len(jobs), "characters_to_send": to_send, "already_done": len(keep),
                      "cap": CAP, "fallback_to_roger": fallbacks}), flush=True)
    if to_send > CAP:
        print("OVER CAP: not rendering", flush=True); return 3
    if dry:
        return 0
    if not KEY:
        print("ELEVENLABS_API_KEY is not set"); return 1
    lock = threading.Lock()
    state = {"sent": 0, "cost": 0, "stopped": None, "clips": list(keep)}

    def save():
        state["clips"].sort(key=lambda c: (c["sceneId"], c["segmentIndex"]))
        MANIFEST.write_text(json.dumps({
            "_note": "John non-Jesus segment clips (narrator and other speakers), approved 2026-11-21 8:21 PM CT. Jesus clips are in john-jesus-audio.json. segmentIndex points into src/data/narration-scripts/john.json.",
            "model": MODEL, "clips": state["clips"]}, indent=2, ensure_ascii=False) + "\n")

    def work(j):
        if stop_event.is_set():
            return
        with lock:
            if state["sent"] + j["characters"] > CAP:
                state["stopped"] = "cap reached"; stop_event.set(); return
            state["sent"] += j["characters"]
        dest = ROOT / "public" / j["file"].lstrip("/")
        try:
            c = tts(j["voiceId"], j["text"], dest)
        except Stop as e:
            with lock:
                if not state["stopped"]:
                    state["stopped"] = f"{j['sceneId']} #{j['segmentIndex']}: {e}"
                    print("STOP", state["stopped"], flush=True)
            stop_event.set(); return
        clip = {**j, "characterCost": c, "duration": duration(dest)}
        with lock:
            state["cost"] += c; state["clips"].append(clip)
            if len(state["clips"]) % 25 == 0:
                save()
        print(f"ok {j['sceneId']} #{j['segmentIndex']} {j['speaker']} chars={j['characters']} cost={c}", flush=True)

    with ThreadPoolExecutor(max_workers=3) as ex:
        list(ex.map(work, jobs))
    save()
    print(json.dumps({"clips_total": len(state["clips"]), "chars_sent_this_run": state["sent"],
                      "character_cost_this_run": state["cost"], "stopped": state["stopped"]}), flush=True)
    return 0 if not state["stopped"] else 2


if __name__ == "__main__":
    raise SystemExit(main())
