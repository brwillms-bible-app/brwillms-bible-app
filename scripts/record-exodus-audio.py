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
THROUGH = int(sys.argv[2]) if len(sys.argv) > 2 and sys.argv[2].isdigit() else 999
REBUILD = "--rebuild" in sys.argv
FROM = int(sys.argv[sys.argv.index("--from") + 1]) if "--from" in sys.argv else 1   # first chapter to touch (earlier chapters are left alone)
LINE_LEVEL = "--chapter-level" not in sys.argv   # line-by-line levelling is the default (Barry, Dec 12, 2026)   # restitch finished chapters from saved clips only (never calls TTS)
# MINIMAL BASE CAST (Barry, Dec 12, 2026, 5:15 AM CT), Exodus only. Narrator = Roger, the LORD = Bill.
# Every other male role -> generic_male (Will); every female role -> generic_female (Bella).
# Other books' roles in voices.json are untouched. See docs/cast-audit-exodus-2026-12-12.md.
EXODUS_FEMALE = {"midwives", "pharaohs_daughter", "miriam", "zipporah", "jethros_daughters"}
EXODUS_KEEP = {"narrator": "narrator", "the_lord": "the_lord"}
# Previous per-character cast (Dec 12 audit, superseded): kept for the record only, not used.
SUPERSEDED_OVERRIDES = {"pharaoh": "exodus_pharaoh", "joseph": "governor_joseph", "the_people": "crowd", "heralds": "exodus_heralds"}
sys.path.insert(0, str(Path(__file__).resolve().parent / "lib"))
from pronunciation_dictionary import tts_body  # shared biblical pronunciation dictionary (no network)

def base_role(speaker):
    if speaker in EXODUS_KEEP: return EXODUS_KEEP[speaker]
    return "generic_female" if speaker in EXODUS_FEMALE else "generic_male"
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
    speaker = base_role(speaker)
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
    body = json.dumps(tts_body(tts_text(text), MODEL)).encode()  # adds pronunciation_dictionary_locators once the shared dictionary is uploaded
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

# MANDATORY (Barry, Dec 12, 2026): per-voice level normalization, then chapter levelling to -22.8 LUFS.
# Always on; there is no flag to skip it. See scripts/level_chapter.py and public/audio/README.md.
sys.path.insert(0, str(Path(__file__).resolve().parent))
from level_chapter import stitch_levelled
from level_lines import stitch_lines
import re as _re
def tts_text(text):
    # Job is pronounced with a long O (rhymes with "robe"): respell for ElevenLabs only; stored BSB text is unchanged.
    return _re.sub(r"\bJob\b", "Jobe", text)

LEVELS = {}
VOICE_REPORTS = OUT / "voice-levelling"
def stitch(mp3s, speakers, out, ch):
    if LINE_LEVEL:
        frames, sec, report = stitch_lines(mp3s, speakers, out, log)
        VOICE_REPORTS.mkdir(parents=True, exist_ok=True)
        (VOICE_REPORTS / f"{book}-{ch:02d}.json").write_text(json.dumps(report, indent=1))
        LEVELS[out.name] = {"method": "line", **report["file"]}
        return frames, sec
    frames, sec, report = stitch_levelled(mp3s, speakers, out, log)
    VOICE_REPORTS.mkdir(parents=True, exist_ok=True)
    (VOICE_REPORTS / f"{book}-{ch:02d}.json").write_text(json.dumps(report, indent=1))
    LEVELS[out.name] = {"lufs_before_chapter_gain": report["chapter_lufs_before_chapter_gain"], "gain_db": report["chapter_gain_db"], "final_lufs": report["final_lufs"], "final_peak": report["final_peak"], "per_voice": report["speaker_gains"]}
    return frames, sec

# Speaker-check gate (Barry, Dec 12, 2026): every flag must be fixed before any recording.
sys.path.insert(0, str(Path(__file__).resolve().parent))
from speaker_gate import require_clean
if not require_clean("exodus", log=log, root=str(WT)):
    sys.exit(1)

usage = json.load(open(USAGE)) if USAGE.exists() else {"book": book, "chars_sent": 0, "cost_sum": 0, "clips": {}, "chapters": {}, "balance_start": None, "stopped": None}
if usage["balance_start"] is None and not REBUILD:
    usage["balance_start"] = balance()
def persist():
    usage["stopped"] = stop_reason
    t = USAGE.with_suffix(".tmp"); t.write_text(json.dumps(usage, indent=1)); t.replace(USAGE)

SESSION0 = (usage["chars_sent"], usage["cost_sum"])
RATE_EST = 0.44
log(f"start {book}: balance_start={usage['balance_start']} planned_chars={sum(len(g['text']) for c in chapters.values() for g in c)}")

for ch in sorted(chapters):
    if stop_reason or ch > THROUGH: break
    if ch < FROM: continue
    segs = chapters[ch]
    rel = f"/audio/{book}-{ch}-1-{last_verse[ch]}.m4a"
    pending = []
    for i, g in enumerate(segs):
        key = f"{ch}:{i}"
        dest = OUT / "clips" / book / f"{ch:02d}" / f"{i:03d}-{g['speaker']}.mp3"
        c = usage["clips"].get(key)
        if c and c["text"] == g["text"] and c.get("voiceId") == voice_for(g["speaker"]) and dest.exists() and dest.stat().st_size > 100: continue
        pending.append((key, i, g, dest))
    need = sum(len(g["text"]) for _, _, g, _ in pending)
    if pending and REBUILD:
        stop_reason = f"rebuild: chapter {ch} has {len(pending)} missing clips; rebuild never calls TTS"; break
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
        sess_chars = usage["chars_sent"] - SESSION0[0]; sess_cost = usage["cost_sum"] - SESSION0[1]
        if sess_chars > 1000 and sess_cost > 1.25 * RATE_EST * sess_chars:
            stop_reason = f"billed {sess_cost} credits for {sess_chars} chars this run, more than 25% over the {RATE_EST}/char estimate"
    if stop_reason: break
    if REBUILD and str(ch) not in usage["chapters"]: continue
    mp3s = [OUT / "clips" / book / f"{ch:02d}" / f"{i:03d}-{g['speaker']}.mp3" for i, g in enumerate(segs)]
    out = WT / "public" / rel.lstrip("/")
    frames, sec = stitch(mp3s, [g['speaker'] for g in segs], out, ch)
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
    if not rec: continue
    segs = [{k: g[k] for k in ("chapter", "verses", "quoted", "text") if k in g} | {"speaker": g["speaker"]} for g in chapters[ch]]
    entry = {"id": f"{book}-{ch}", "passage": f"{TITLE} {ch}:1-{last_verse[ch]}", "kind": "tts-segments", "translation": "bsb", "segments": segs, "measuredTimings": {"sampleRate": SR, "frames": rec["frames"]}, "file": rec["file"]}
    if f"{book}-{ch}" in have:
        for k, e in enumerate(a["chapters"]):
            if e["id"] == entry["id"] and e.get("measuredTimings", {}).get("frames") != rec["frames"]:
                a["chapters"][k]["measuredTimings"] = entry["measuredTimings"]; added.append(f"{ch} (timings updated)")
        continue
    a["chapters"].append(entry)
    added.append(ch)
ap.write_text(json.dumps(a, indent=2, ensure_ascii=False) + "\n")
try: end_bal = None if REBUILD else balance()
except Exception: end_bal = None
usage["balance_end"] = end_bal; persist()
done = sorted(int(k) for k in usage["chapters"])
log(json.dumps({"book": book, "chapters_done": done, "of": len(chapters), "chars_sent": usage["chars_sent"], "billed": usage["cost_sum"], "balance_start": usage["balance_start"], "balance_end": end_bal, "stopped": stop_reason, "audio_json_added": added}))
sys.exit(2 if stop_reason else 0)
