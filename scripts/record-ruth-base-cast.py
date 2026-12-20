#!/usr/bin/env python3
"""Ruth 1-4 base-cast re-record (Barry, Dec 12, 2026): women -> Bella (generic_female), men -> Will (generic_male).
Narrator clips are the ORIGINAL recorded takes from /workspace/ruth-joshua-audio-2026-12-11/clips/ruth (same takes as the
levelled chapter files, saved per segment by the Dec 11 recorder). Only the 52 character segments are re-recorded.
Stitch + mandatory per-voice levelling via scripts/level_chapter.py (0.25 s gaps, 0.6 s at character-to-character changes).
Never prints the API key. Resume-safe. Stops before balance < 5000 or if billing runs >25% over 0.44 credits/char."""
import json, os, sys, time, urllib.request, urllib.error, threading
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
WT = Path("/workspace/emmaus-voice-level-rj-wt")
OUT = Path("/workspace/ruth-base-cast-2026-12-12")
ORIG = Path("/workspace/ruth-joshua-audio-2026-12-11")
MODEL = "eleven_multilingual_v2"; FLOOR = 5000; RATE = 0.44; CONC = 3
KEY = os.environ.get("ELEVENLABS_API_KEY", "").strip()
sys.path.insert(0, str(WT / "scripts"))
from level_chapter import stitch_levelled, SR
OUT.mkdir(parents=True, exist_ok=True)
LOG = OUT / "record-ruth-base.log"; USAGE = OUT / "usage-ruth-base.json"
sys.path.insert(0, str(Path(__file__).resolve().parent / "lib"))
from pronunciation_dictionary import tts_body  # shared biblical pronunciation dictionary (no network)

def log(m):
    print(m, flush=True)
    with open(LOG, "a") as f: f.write(m + "\n")
class Stop(Exception): pass
def balance():
    s = json.load(urllib.request.urlopen(urllib.request.Request("https://api.elevenlabs.io/v1/user/subscription", headers={"xi-api-key": KEY}), timeout=60))
    return s["character_limit"] - s["character_count"]
voices = json.load(open(WT / "src/data/voices.json"))
def voice_for(sp):
    r = voices["roles"].get(sp) or voices["roles"][voices["aliases"].get(sp, "narrator")]
    return r["defaultVoiceId"]
BASE = {"bIHbv24MWmeRgasZH58o", "hpp4J3VqNfWAUOO0d1Us"}
orig = json.load(open(ORIG / "usage-ruth.json"))
ap = WT / "src/data/audio.json"; a = json.loads(ap.read_text())
# Speaker-check gate (Barry, Dec 12, 2026): every flag must be fixed before any recording.
sys.path.insert(0, str(Path(__file__).resolve().parent))
from speaker_gate import require_clean
if not require_clean("ruth", log=log, root=str(WT)):
    sys.exit(1)

entries = {e["id"]: e for e in a["chapters"] if e["id"].startswith("ruth-")}
usage = json.load(open(USAGE)) if USAGE.exists() else {"clips": {}, "chars_sent": 0, "cost_sum": 0, "chapters": {}}
def persist():
    t = USAGE.with_suffix(".tmp"); t.write_text(json.dumps(usage, indent=1)); t.replace(USAGE)
def tts(vid, text, dest):
    body = json.dumps(tts_body(text, MODEL)).encode()  # adds pronunciation_dictionary_locators once the shared dictionary is uploaded
    for attempt in range(8):
        req = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{vid}", data=body, method="POST", headers={"xi-api-key": KEY, "Accept": "audio/mpeg", "Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(req, timeout=180) as resp:
                data = resp.read(); h = {k.lower(): v for k, v in resp.headers.items()}
            if len(data) < 100: raise RuntimeError("short audio")
            dest.parent.mkdir(parents=True, exist_ok=True)
            tmp = dest.with_suffix(".part.mp3"); tmp.write_bytes(data); tmp.replace(dest)
            try: return int(h.get("character-cost") or len(text))
            except ValueError: return len(text)
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504) and attempt < 7:
                log(f"  retry {e.code}"); time.sleep(min(60, 3 * 2 ** attempt)); continue
            raise Stop(f"HTTP {e.code}")
        except (urllib.error.URLError, TimeoutError, RuntimeError) as e:
            if attempt < 7: time.sleep(min(60, 3 * 2 ** attempt)); continue
            raise Stop(type(e).__name__)
    raise Stop("tts failed")
lock = threading.Lock(); stop = None
sess0 = (usage["chars_sent"], usage["cost_sum"])
for ch in (1, 2, 3, 4):
    e = entries[f"ruth-{ch}"]; segs = e["segments"]
    mp3s = []; jobs = []
    for i, g in enumerate(segs):
        o = orig["clips"][f"{ch}:{i}"]
        assert o["text"] == g["text"] and o["speaker"] == g["speaker"], (ch, i)
        if g["speaker"] == "narrator":
            mp3s.append(Path(o["file"])); continue
        vid = voice_for(g["speaker"]); assert vid in BASE, (g["speaker"], vid)
        dest = OUT / "clips" / "ruth" / f"{ch:02d}" / f"{i:03d}-{g['speaker']}.mp3"
        mp3s.append(dest)
        c = usage["clips"].get(f"{ch}:{i}")
        if c and c["text"] == g["text"] and c["voiceId"] == vid and dest.exists(): continue
        jobs.append((i, g, vid, dest))
    need = sum(len(g["text"]) for _, g, _, _ in jobs)
    if jobs:
        bal = balance()
        if bal - need * RATE * 1.25 < FLOOR: stop = f"chapter {ch}: need ~{need} chars, balance {bal}"; break
        log(f"chapter {ch}: {len(jobs)} clips {need} chars, balance {bal}")
        def one(j):
            global stop
            i, g, vid, dest = j
            if stop: return
            try: cost = tts(vid, g["text"], dest)
            except Stop as ex:
                with lock: stop = stop or f"chapter {ch} clip {i}: {ex}"
                return
            with lock:
                usage["chars_sent"] += len(g["text"]); usage["cost_sum"] += cost
                usage["clips"][f"{ch}:{i}"] = {"chapter": ch, "index": i, "speaker": g["speaker"], "voiceId": vid, "model": MODEL, "characters": len(g["text"]), "characterCost": cost, "text": g["text"], "file": str(dest)}
        with ThreadPoolExecutor(max_workers=CONC) as ex:
            for f in as_completed([ex.submit(one, j) for j in jobs]): f.result()
        persist()
        sc = usage["chars_sent"] - sess0[0]; sb = usage["cost_sum"] - sess0[1]
        if sc > 1000 and sb > 1.25 * RATE * sc: stop = f"billing {sb} for {sc} chars is >25% over estimate"
    if stop: break
    out = WT / "public" / e["file"].lstrip("/")
    frames, sec, rep = stitch_levelled(mp3s, [g["speaker"] for g in segs], out, log)
    (OUT / "voice-levelling").mkdir(exist_ok=True)
    (OUT / "voice-levelling" / f"ruth-{ch:02d}.json").write_text(json.dumps(rep, indent=1))
    e["measuredTimings"] = {"sampleRate": SR, "frames": frames}
    usage["chapters"][str(ch)] = {"file": e["file"], "duration": round(sec, 3), "final_lufs": rep["final_lufs"], "final_peak": rep["final_peak"]}
    persist()
    ap.write_text(json.dumps(a, indent=2, ensure_ascii=False) + "\n")
    log(f"stitched ruth {ch} {sec:.1f}s")
try: end = balance()
except Exception: end = None
log(json.dumps({"chars_sent": usage["chars_sent"], "billed": usage["cost_sum"], "balance_end": end, "stopped": stop, "chapters": sorted(usage["chapters"])}))
sys.exit(2 if stop else 0)
