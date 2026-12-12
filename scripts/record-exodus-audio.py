#!/usr/bin/env python3
"""Record Exodus chapter audio (copy of the Ruth/Joshua record.py). Same pipeline as Luke/Genesis.
Model eleven_multilingual_v2, body {text, model_id}, AAC 64k mono 44.1k m4a, 0.25s gaps, 1152-sample frames.
Usage: record-exodus.py exodus [through_chapter]. Exodus-only speaker overrides below (shared ids). Never prints the API key. Resume-safe. Floor: stop before balance < 5000."""
import json, os, subprocess, sys, threading, time, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

WT = Path("/workspace/emmaus-exodus-audio-wt")
OUT = Path("/workspace/exodus-audio-2026-12-12")
MODEL = "eleven_multilingual_v2"
FLOOR = 5000
SR = 44100; GAP = 0.25; FRAME = 1152; CONC = 3
KEY = os.environ.get("ELEVENLABS_API_KEY", "").strip()
book = sys.argv[1]
assert book == "exodus"
THROUGH = int(sys.argv[2]) if len(sys.argv) > 2 else 999
# Speaker ids shared with other books: map to the Exodus role only for this recording (see cast audit).
OVERRIDES = {"pharaoh": "exodus_pharaoh", "joseph": "governor_joseph", "the_people": "crowd", "heralds": "exodus_heralds"}
TITLE = book.capitalize()
LOG = OUT / f"record-{book}.log"
USAGE = OUT / f"usage-{book}.json"
lock = threading.Lock()
stop_reason = None

def log(m):
    print(m, flush=True)
    with open(LOG, "a") as f: f.write(m + "\n")

class Stop(Exception): pass

def balance():
    req = urllib.request.Request("https://api.elevenlabs.io/v1/user/subscription", headers={"xi-api-key": KEY})
    s = json.load(urllib.request.urlopen(req, timeout=60))
    return s["character_limit"] - s["character_count"]

voices = json.load(open(WT / "src/data/voices.json"))
def voice_for(speaker):
    speaker = OVERRIDES.get(speaker, speaker)
    role = voices["roles"].get(speaker) or voices["roles"][voices["aliases"].get(speaker, "narrator")]
    vid = role["defaultVoiceId"]
    assert vid, speaker
    return vid

script = json.load(open(WT / f"src/data/narration-scripts/{book}.json"))
bsb = json.load(open(WT / f"src/data/bsb-{book}.json"))
last_verse = {c["chapter"]: max(v["verse"] for v in c["verses"]) for c in bsb["chapters"]}
chapters = {}
for sc in script["scenes"]:
    for g in sc["segments"]:
        chapters.setdefault(g["chapter"], []).append(g)

def tts(voice_id, text, dest):
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}"
    body = json.dumps({"text": text, "model_id": MODEL}).encode()
    last = ""
    for attempt in range(10):
        req = urllib.request.Request(url, data=body, method="POST", headers={"xi-api-key": KEY, "Accept": "audio/mpeg", "Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(req, timeout=180) as resp:
                data = resp.read(); h = {k.lower(): v for k, v in resp.headers.items()}
            if len(data) < 100: raise RuntimeError("short audio")
            dest.parent.mkdir(parents=True, exist_ok=True)
            tmp = dest.with_suffix(".part.mp3"); tmp.write_bytes(data); tmp.replace(dest)
            try: cost = int(h.get("character-cost") or len(text))
            except ValueError: cost = len(text)
            return cost
        except urllib.error.HTTPError as e:
            detail = ""
            try: detail = str(json.loads(e.read().decode()).get("detail", ""))[:120]
            except Exception: pass
            blob = f"{e.code} {detail}".lower()
            if e.code in (401, 402, 403) or "quota" in blob or "payment" in blob:
                raise Stop(f"HTTP {e.code} {detail}")
            if e.code in (429, 500, 502, 503, 504) and attempt < 9:
                wait = min(90, 3 * 2 ** attempt)
                log(f"  retry {e.code} wait {wait}s")
                time.sleep(wait); last = f"HTTP {e.code}"; continue
            raise Stop(f"HTTP {e.code} {detail}")
        except (urllib.error.URLError, TimeoutError, RuntimeError) as e:
            last = type(e).__name__
            if attempt < 9: time.sleep(min(60, 3 * 2 ** attempt)); continue
            raise Stop(last)
    raise Stop(last or "tts failed")

def pcm(path):
    return subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(path), "-f", "s16le", "-ac", "1", "-ar", str(SR), "-"])

TARGET_LUFS = -22.8   # median of the existing chapters (Genesis, Luke, John, Ruth, Joshua: -21.3 to -24.3)
TOL = 0.7
def measure(path):
    import re
    o = subprocess.run(["ffmpeg", "-nostats", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    i = re.findall(r"I:\s+(-?[\d.]+) LUFS", o); tp = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", o)
    return float(i[-1]), float(tp[-1])

def encode(buf, tmp, gain_db):
    af = ["-af", f"volume={gain_db:.2f}dB"] if abs(gain_db) > 0.01 else []
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ac", "1", "-ar", str(SR), "-i", "-", *af, "-c:a", "aac", "-b:a", "64k", "-ac", "1", "-ar", str(SR), "-movflags", "+faststart", str(tmp)], input=bytes(buf), check=True)

def stitch(mp3s, out):
    gap = b"\x00\x00" * int(GAP * SR); buf = bytearray(); bounds = []
    for i, p in enumerate(mp3s):
        s = len(buf) // 2; buf += pcm(p)
        if i < len(mp3s) - 1: buf += gap
        bounds.append((s, len(buf) // 2))
    frames = [round(e / FRAME) - round(s / FRAME) for s, e in bounds]
    out.parent.mkdir(parents=True, exist_ok=True)
    tmp = out.with_suffix(".tmp.m4a")
    encode(buf, tmp, 0.0)
    lufs, peak = measure(tmp); gain = 0.0
    if abs(lufs - TARGET_LUFS) > TOL:
        gain = TARGET_LUFS - lufs
        gain = min(gain, -0.0 - peak - 1.0) if gain > 0 else gain   # never push peaks above -1 dBFS
        encode(buf, tmp, gain)
        lufs2, peak2 = measure(tmp)
        log(f"  leveled {out.name}: {lufs:.1f} -> {lufs2:.1f} LUFS (gain {gain:+.2f} dB, peak {peak2:.1f})")
    tmp.replace(out)
    LEVELS[out.name] = {"lufs_raw": lufs, "gain_db": round(gain, 2)}
    return frames, len(buf) / 2 / SR

LEVELS = {}
usage = json.load(open(USAGE)) if USAGE.exists() else {"book": book, "chars_sent": 0, "cost_sum": 0, "clips": {}, "chapters": {}, "balance_start": None, "stopped": None}
if usage["balance_start"] is None:
    usage["balance_start"] = balance()
def persist():
    usage["stopped"] = stop_reason
    t = USAGE.with_suffix(".tmp"); t.write_text(json.dumps(usage, indent=1)); t.replace(USAGE)

log(f"start {book}: balance_start={usage['balance_start']} planned_chars={sum(len(g['text']) for c in chapters.values() for g in c)}")

for ch in sorted(chapters):
    if stop_reason or ch > THROUGH: break
    segs = chapters[ch]
    rel = f"/audio/{book}-{ch}-1-{last_verse[ch]}.m4a"
    pending = []
    for i, g in enumerate(segs):
        key = f"{ch}:{i}"
        dest = OUT / "clips" / book / f"{ch:02d}" / f"{i:03d}-{g['speaker']}.mp3"
        c = usage["clips"].get(key)
        if c and c["text"] == g["text"] and dest.exists() and dest.stat().st_size > 100: continue
        pending.append((key, i, g, dest))
    need = sum(len(g["text"]) for _, _, g, _ in pending)
    if pending:
        bal = balance()
        if bal - need < FLOOR:
            stop_reason = f"chapter {ch} needs {need} chars, balance {bal}, would fall below floor {FLOOR}"
            break
        log(f"chapter {ch}: {len(pending)} clips {need} chars, balance {bal}")
    def one(job):
        global stop_reason
        key, i, g, dest = job
        if stop_reason: return
        vid = voice_for(g["speaker"])
        try: cost = tts(vid, g["text"], dest)
        except Stop as e:
            with lock:
                if not stop_reason: stop_reason = f"chapter {ch} clip {i}: {e}"
            return
        with lock:
            usage["chars_sent"] += len(g["text"]); usage["cost_sum"] += cost
            usage["clips"][key] = {"chapter": ch, "index": i, "speaker": g["speaker"], "voiceId": vid, "model": MODEL, "characters": len(g["text"]), "characterCost": cost, "text": g["text"], "file": str(dest)}
    if pending:
        with ThreadPoolExecutor(max_workers=CONC) as ex:
            for f in as_completed([ex.submit(one, j) for j in pending]): f.result()
        persist()
    if stop_reason: break
    mp3s = [OUT / "clips" / book / f"{ch:02d}" / f"{i:03d}-{g['speaker']}.mp3" for i, g in enumerate(segs)]
    out = WT / "public" / rel.lstrip("/")
    frames, sec = stitch(mp3s, out)
    usage["chapters"][str(ch)] = {"chapter": ch, "file": rel, "frames": frames, "duration": round(sec, 3), "level": LEVELS.get(Path(rel).name), "clips": len(mp3s), "chars": sum(len(g["text"]) for g in segs)}
    persist()
    log(f"stitched {book} {ch} {sec:.1f}s -> {rel} (sent so far {usage['chars_sent']}, billed {usage['cost_sum']})")

# write audio.json entries for completed chapters
ap = WT / "src/data/audio.json"
a = json.loads(ap.read_text())
have = {c["id"] for c in a["chapters"]}
added = []
for ch in sorted(chapters):
    rec = usage["chapters"].get(str(ch))
    if not rec or f"{book}-{ch}" in have: continue
    segs = [{k: g[k] for k in ("chapter", "verses", "quoted", "text") if k in g} | {"speaker": g["speaker"]} for g in chapters[ch]]
    a["chapters"].append({"id": f"{book}-{ch}", "passage": f"{TITLE} {ch}:1-{last_verse[ch]}", "kind": "tts-segments", "translation": "bsb", "segments": segs, "measuredTimings": {"sampleRate": SR, "frames": rec["frames"]}, "file": rec["file"]})
    added.append(ch)
ap.write_text(json.dumps(a, indent=2, ensure_ascii=False) + "\n")
try: end_bal = balance()
except Exception: end_bal = None
usage["balance_end"] = end_bal; persist()
done = sorted(int(k) for k in usage["chapters"])
log(json.dumps({"book": book, "chapters_done": done, "of": len(chapters), "chars_sent": usage["chars_sent"], "billed": usage["cost_sum"], "balance_start": usage["balance_start"], "balance_end": end_bal, "stopped": stop_reason, "audio_json_added": added}))
sys.exit(2 if stop_reason else 0)
