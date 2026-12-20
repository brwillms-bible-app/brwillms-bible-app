#!/usr/bin/env python3
"""Render Genesis 4-10 narration scripts with ElevenLabs and stitch scene AAC files.

Text is the narration-script segment text verbatim (official BSB words; quote marks
already stripped in the scripts). Voices come from voices.json defaults: Roger narrator,
Bill the LORD, Bella Eve; uncast speakers fall back to Roger. Never uses Kai.
Never prints the API key. Stops immediately on 401/402/403 or quota errors.
Hard cap: 30,000 characters sent this pass. Resume-safe on existing segment MP3s.
"""
from __future__ import annotations

import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.request
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCRIPTS = ROOT / "src/data/narration-scripts/genesis-4-10.json"
VOICES = ROOT / "src/data/voices.json"
AUDIO_JSON = ROOT / "src/data/audio.json"
OUT_DIR = ROOT / "public/audio"
WORK = Path("/tmp/gen-410-tts")
USAGE_PATH = Path("/tmp/gen-410-audio-usage.json")
MODEL = "eleven_multilingual_v2"
HARD_CAP = 30_000
KAI_ID = "hfqsl1OMbiWsgPpht3el"
KEY = os.environ.get("ELEVENLABS_API_KEY", "").strip()


class Stop(Exception):
    pass


sys.path.insert(0, str(Path(__file__).resolve().parent / "lib"))
from pronunciation_dictionary import tts_body  # shared biblical pronunciation dictionary (no network)

def load_voice_map() -> dict[str, str]:
    roles = json.loads(VOICES.read_text())["roles"]
    narrator = (roles["narrator"].get("defaultVoiceId") or "").strip()
    if not narrator:
        raise Stop("narrator defaultVoiceId is missing")
    mapping = {"narrator": narrator}
    for role, cfg in roles.items():
        vid = (cfg.get("defaultVoiceId") or "").strip()
        if vid:
            mapping[role] = vid
        else:
            mapping[role] = narrator
    return mapping


def resolve_voice(speaker: str, mapping: dict[str, str]) -> str:
    vid = mapping.get(speaker) or mapping["narrator"]
    if vid == KAI_ID:
        raise Stop(f"refusing to use Kai for speaker {speaker}")
    return vid


def eleven_tts(text: str, voice_id: str, dest: Path) -> tuple[int, str | None]:
    if voice_id == KAI_ID:
        raise Stop("refusing to use Kai")
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}"
    body = json.dumps(tts_body(text, MODEL)).encode("utf-8")  # adds pronunciation_dictionary_locators once the shared dictionary is uploaded
    last = None
    for attempt in range(4):
        req = urllib.request.Request(
            url,
            data=body,
            method="POST",
            headers={
                "xi-api-key": KEY,
                "Accept": "audio/mpeg",
                "Content-Type": "application/json",
            },
        )
        try:
            with urllib.request.urlopen(req, timeout=180) as resp:
                data = resp.read()
                headers = {k.lower(): v for k, v in resp.headers.items()}
            if not data or len(data) < 100:
                raise RuntimeError(f"short audio payload ({len(data)} bytes)")
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(data)
            cost = headers.get("character-cost") or headers.get("x-character-count")
            try:
                cost_n = int(cost) if cost else len(text)
            except ValueError:
                cost_n = len(text)
            remaining = headers.get("x-character-quota-remaining") or headers.get(
                "character-quota-remaining"
            )
            return cost_n, remaining
        except urllib.error.HTTPError as e:
            detail = ""
            try:
                raw = e.read().decode("utf-8", "replace")
                parsed = json.loads(raw)
                detail = parsed.get("detail", "")
                if isinstance(detail, dict):
                    detail = str(detail.get("status") or detail.get("message") or detail)[:120]
                else:
                    detail = str(detail)[:120]
            except Exception:
                detail = ""
            # Auth, payment, or quota: stop immediately, no retry.
            blob = f"{e.code} {detail}".lower()
            if e.code in (401, 402, 403) or "quota" in blob or "payment" in blob or "unauthorized" in blob:
                raise Stop(f"HTTP {e.code} {detail}".strip())
            if e.code in (429, 500, 502, 503) and attempt < 3:
                time.sleep(2 ** attempt + 1)
                last = f"HTTP {e.code}"
                continue
            raise Stop(f"HTTP {e.code} {detail}".strip())
        except (urllib.error.URLError, TimeoutError) as e:
            last = type(e).__name__
            if attempt < 3:
                time.sleep(2 ** attempt + 1)
                continue
            raise Stop(last)
    raise Stop(last or "tts failed")


def mp3_to_wav(mp3: Path, wav: Path) -> int:
    subprocess.check_call(
        ["ffmpeg", "-y", "-i", str(mp3), "-ac", "1", "-ar", "44100", "-c:a", "pcm_s16le", str(wav)],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    with wave.open(str(wav), "rb") as w:
        return w.getnframes()


def encode_m4a_from_wavs(wavs: list[Path], m4a: Path) -> list[int]:
    frame_counts: list[int] = []
    concat_list = m4a.with_suffix(".concat.txt")
    lines = []
    for wav in wavs:
        with wave.open(str(wav), "rb") as w:
            nframes = w.getnframes()
        frame_counts.append(int(round(nframes / 1152)))
        lines.append(f"file '{wav}'")
    concat_list.write_text("\n".join(lines) + "\n")
    stitched = m4a.with_suffix(".wav")
    subprocess.check_call(
        ["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(concat_list), "-c", "copy", str(stitched)],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    subprocess.check_call(
        [
            "ffmpeg", "-y", "-i", str(stitched),
            "-c:a", "aac", "-b:a", "64k", "-ac", "1", "-ar", "44100",
            "-movflags", "+faststart", str(m4a),
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    stitched.unlink(missing_ok=True)
    concat_list.unlink(missing_ok=True)
    return frame_counts


def passage_file_name(passage: str) -> str:
    # "Genesis 4:1-26" -> genesis-4-1-26.m4a
    rest = passage.split(" ", 1)[1].replace(":", "-")
    return f"genesis-{rest}.m4a"


def segment_clip_path(scene_id: str, index: int) -> Path:
    return WORK / scene_id / f"{index:02d}.mp3"


def main() -> int:
    if not KEY:
        print("ELEVENLABS_API_KEY is not set")
        return 1
    mapping = load_voice_map()
    data = json.loads(SCRIPTS.read_text())
    scenes = data["scenes"]
    totals = [sum(len(g["text"]) for g in s["segments"]) for s in scenes]
    grand = sum(totals)
    print(f"Genesis 4-10 script chars={grand} scenes={len(scenes)} cap={HARD_CAP}", flush=True)
    if grand > HARD_CAP:
        print("total exceeds cap; will stop before crossing it", flush=True)

    WORK.mkdir(parents=True, exist_ok=True)
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    usage = {
        "chars_planned": grand,
        "chars_sent": 0,
        "character_cost_sum": 0,
        "remaining": "not visible",
        "scenes": [],
        "stopped": None,
        "voice_ids_used": {},
    }
    voice_ids_used: dict[str, str] = {}
    results = []  # per-scene stitch info

    sent = 0
    try:
        for scene, scene_chars in zip(scenes, totals):
            scene_id = scene["sceneId"]
            passage = scene["passage"]
            if sent + scene_chars > HARD_CAP:
                usage["stopped"] = f"hard cap {HARD_CAP}; skipped {scene_id} ({scene_chars} chars)"
                print(usage["stopped"], flush=True)
                break

            speakers = {}
            clips_meta = []
            wavs = []
            scene_sent = 0
            scene_cost = 0
            for i, seg in enumerate(scene["segments"]):
                text = seg["text"]
                speaker = seg["speaker"]
                voice_id = resolve_voice(speaker, mapping)
                voice_ids_used[speaker] = voice_id
                mp3 = segment_clip_path(scene_id, i)
                wav = mp3.with_suffix(".wav")
                if mp3.exists() and mp3.stat().st_size > 100:
                    cost = 0
                    remaining = usage["remaining"]
                    skipped = True
                else:
                    cost, remaining = eleven_tts(text, voice_id, mp3)
                    skipped = False
                    sent += len(text)
                    scene_sent += len(text)
                    scene_cost += cost
                    usage["chars_sent"] += len(text)
                    usage["character_cost_sum"] += cost
                    if remaining:
                        usage["remaining"] = remaining
                    time.sleep(0.25)
                nframes = mp3_to_wav(mp3, wav)
                wavs.append(wav)
                clips_meta.append({
                    "index": i,
                    "speaker": speaker,
                    "chars": len(text),
                    "cost": cost,
                    "skipped": skipped,
                    "samples": nframes,
                    "frames": int(round(nframes / 1152)),
                })
                speakers[speaker] = speakers.get(speaker, 0) + len(text)

            fname = passage_file_name(passage)
            m4a = OUT_DIR / fname
            frames = encode_m4a_from_wavs(wavs, m4a)
            for wav in wavs:
                wav.unlink(missing_ok=True)
            rec = {
                "sceneId": scene_id,
                "passage": passage,
                "file": f"/audio/{fname}",
                "chars": scene_chars,
                "chars_sent": scene_sent,
                "character_cost": scene_cost,
                "segments": len(scene["segments"]),
                "frames": frames,
                "speakers": speakers,
            }
            results.append(rec)
            usage["scenes"].append(rec)
            print(
                f"ok {scene_id} {passage} sent={scene_sent} cost={scene_cost} segs={len(frames)} file={fname}",
                flush=True,
            )
    except Stop as e:
        usage["stopped"] = str(e)
        print(f"STOPPED {e}", flush=True)

    usage["voice_ids_used"] = voice_ids_used
    if KAI_ID in voice_ids_used.values():
        usage["stopped"] = "Kai voice id appeared in used voices; abort wiring"
        print(usage["stopped"], flush=True)
        USAGE_PATH.write_text(json.dumps(usage, indent=2) + "\n")
        return 1

    USAGE_PATH.write_text(json.dumps(usage, indent=2) + "\n")

    if not results:
        print("no scenes rendered; audio.json not changed", flush=True)
        return 1 if usage["stopped"] else 0

    # Build chapter 9 combined file if both halves exist.
    by_id = {r["sceneId"]: r for r in results}
    chapter9 = None
    if "rainbow-covenant" in by_id and "noahs-drunkenness" in by_id:
        a = OUT_DIR / "genesis-9-1-17.m4a"
        b = OUT_DIR / "genesis-9-18-29.m4a"
        dest = OUT_DIR / "genesis-9-1-29.m4a"
        listf = Path("/tmp/gen-410-tts/chapter9.concat.txt")
        listf.write_text(f"file '{a}'\nfile '{b}'\n")
        subprocess.check_call(
            [
                "ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(listf),
                "-c:a", "aac", "-b:a", "64k", "-ac", "1", "-ar", "44100",
                "-movflags", "+faststart", str(dest),
            ],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        rainbow = next(s for s in scenes if s["sceneId"] == "rainbow-covenant")
        drunk = next(s for s in scenes if s["sceneId"] == "noahs-drunkenness")
        chapter9 = {
            "segments": rainbow["segments"] + drunk["segments"],
            "frames": by_id["rainbow-covenant"]["frames"] + by_id["noahs-drunkenness"]["frames"],
            "file": "/audio/genesis-9-1-29.m4a",
        }
        print("ok chapter genesis-9-1-29.m4a", flush=True)

    # Wire audio.json
    audio = json.loads(AUDIO_JSON.read_text())
    scene_ids_this_pass = {r["sceneId"] for r in results}

    def scene_entry(scene, rec):
        return {
            "id": scene["sceneId"],
            "passage": scene["passage"],
            "kind": "tts-segments",
            "translation": "bsb",
            "segments": [
                {"speaker": g["speaker"], "verses": g["verses"], "quoted": g["quoted"], "text": g["text"]}
                for g in scene["segments"]
            ],
            "measuredTimings": {
                "_note": "Relative segment lengths, measured from the source recordings as 1152-sample frames at 44100 Hz. The shipped file is AAC 64 kb/s mono. The client scales start/duration to the audio element’s actual duration.",
                "sampleRate": 44100,
                "frames": rec["frames"],
            },
            "file": rec["file"],
        }

    # Replace any previous 4-10 scene entries with the same ids, then append new ones.
    audio["entries"] = [e for e in audio["entries"] if e.get("id") not in scene_ids_this_pass]
    for rec in results:
        scene = next(s for s in scenes if s["sceneId"] == rec["sceneId"])
        audio["entries"].append(scene_entry(scene, rec))

    chapter_ids = set()
    new_chapters = []
    whole = {
        "cain-and-abel": ("genesis-4", "Genesis 4:1-26"),
        "adam-to-noah": ("genesis-5", "Genesis 5:1-32"),
        "building-the-ark": ("genesis-6", "Genesis 6:1-22"),
        "the-flood": ("genesis-7", "Genesis 7:1-24"),
        "dove-and-altar": ("genesis-8", "Genesis 8:1-22"),
        "table-of-nations": ("genesis-10", "Genesis 10:1-32"),
    }
    for scene_id, (cid, passage) in whole.items():
        if scene_id not in by_id:
            continue
        rec = by_id[scene_id]
        scene = next(s for s in scenes if s["sceneId"] == scene_id)
        entry = scene_entry(scene, rec)
        entry["id"] = cid
        entry["passage"] = passage
        new_chapters.append(entry)
        chapter_ids.add(cid)

    if chapter9:
        rainbow = next(s for s in scenes if s["sceneId"] == "rainbow-covenant")
        drunk = next(s for s in scenes if s["sceneId"] == "noahs-drunkenness")
        new_chapters.append({
            "id": "genesis-9",
            "passage": "Genesis 9:1-29",
            "kind": "tts-segments",
            "translation": "bsb",
            "segments": [
                {"speaker": g["speaker"], "verses": g["verses"], "quoted": g["quoted"], "text": g["text"]}
                for g in (rainbow["segments"] + drunk["segments"])
            ],
            "measuredTimings": {
                "_note": "Relative segment lengths, measured from the source recordings as 1152-sample frames at 44100 Hz. The shipped file is AAC 64 kb/s mono. The client scales start/duration to the audio element’s actual duration.",
                "sampleRate": 44100,
                "frames": chapter9["frames"],
            },
            "file": chapter9["file"],
        })
        chapter_ids.add("genesis-9")

    audio["chapters"] = [c for c in audio.get("chapters", []) if c.get("id") not in chapter_ids] + new_chapters
    AUDIO_JSON.write_text(json.dumps(audio, indent=2, ensure_ascii=False) + "\n")
    print(
        json.dumps({
            "chars_sent": usage["chars_sent"],
            "character_cost_sum": usage["character_cost_sum"],
            "remaining": usage["remaining"],
            "scenes_done": [r["sceneId"] for r in results],
            "stopped": usage["stopped"],
            "files": [r["file"] for r in results] + (["/audio/genesis-9-1-29.m4a"] if chapter9 else []),
        }),
        flush=True,
    )
    return 1 if usage["stopped"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
