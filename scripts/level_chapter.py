#!/usr/bin/env python3
"""Per-voice level normalization + chapter levelling for Emmaus chapter audio. MANDATORY (Barry, Dec 12, 2026).

Every chapter of every book goes through this before it counts as done, whether or not anything is flagged.
Gain only, same takes: no re-recording, no credits.
  1. Each speaker's clips are measured (integrated LUFS; mean volume for clips too short for LUFS).
     Each speaker's median level is compared with the narrator's median level in the same chapter.
     If a speaker is more than DEADBAND dB away, every clip of that speaker gets the same gain that brings
     the speaker's median to the narrator's median (so the speaker's own dynamics are kept).
     Boosts are limited so the clip's true peak stays at or under -1 dBFS. The narrator is never changed.
  2. The stitched chapter is then levelled as a whole to TARGET_LUFS (-22.8, median of existing chapters).
Usage as a library: from level_chapter import stitch_levelled
"""
import array, math, re, statistics, subprocess
from pathlib import Path

SR = 44100
GAP = 0.25
FRAME = 1152
TARGET_LUFS = -22.8
TOL = 0.7
DEADBAND = 1.0   # each voice within ~1 dB of the narrator (Barry, Dec 12, 2026)
PEAK_CEILING = -1.0
MAX_BOOST = 18.0

def pcm(path):
    return subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(path), "-f", "s16le", "-ac", "1", "-ar", str(SR), "-"])

def stats(path):
    o = subprocess.run(["ffmpeg", "-nostats", "-i", str(path), "-af", "ebur128=peak=true,volumedetect", "-f", "null", "-"], capture_output=True, text=True).stderr
    i = re.findall(r"I:\s+(-?[\d.inf]+) LUFS", o)
    tp = re.findall(r"Peak:\s+(-?[\d.inf]+) dBFS", o)
    mv = re.findall(r"mean_volume:\s+(-?[\d.inf]+) dB", o)
    def f(x):
        try: return float(x[-1])
        except Exception: return None
    lufs, peak, mean = f(i), f(tp), f(mv)
    if lufs is not None and (lufs <= -70 or math.isinf(lufs)): lufs = None
    return {"lufs": lufs, "peak": peak if peak is not None else 0.0, "mean": mean, "dur": len(pcm(path)) / 2 / SR}

def level_of(st):
    # LUFS when measurable, otherwise mean volume (short clips); both are dB scales, compared within the chapter
    return st["lufs"] if st["lufs"] is not None else st["mean"]

def apply_gain(buf, gain_db):
    if abs(gain_db) < 0.005: return bytes(buf)
    import numpy as np
    a = np.frombuffer(bytes(buf), dtype="<i2").astype(np.float64) * (10 ** (gain_db / 20))
    return np.clip(np.rint(a), -32768, 32767).astype("<i2").tobytes()

def plan_voice_gains(mp3s, speakers):
    sts = [stats(p) for p in mp3s]
    by = {}
    for st, sp in zip(sts, speakers):
        lv = level_of(st)
        if lv is not None: by.setdefault(sp, []).append(lv)
    if "narrator" in by:
        ref = statistics.median(by["narrator"])
    else:
        ref = statistics.median([x for v in by.values() for x in v])
    spk_gain = {}
    for sp, vals in by.items():
        if sp == "narrator": spk_gain[sp] = 0.0; continue
        med = statistics.median(vals)
        spk_gain[sp] = 0.0 if abs(med - ref) <= DEADBAND else ref - med
    gains = []
    for st, sp in zip(sts, speakers):
        g = spk_gain.get(sp, 0.0)
        if g > 0:
            g = min(g, PEAK_CEILING - st["peak"], MAX_BOOST)
            g = max(g, 0.0)
        gains.append(round(g, 2))
    return sts, ref, spk_gain, gains

def encode(buf, tmp, gain_db):
    af = ["-af", f"volume={gain_db:.2f}dB"] if abs(gain_db) > 0.01 else []
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ac", "1", "-ar", str(SR), "-i", "-", *af, "-c:a", "aac", "-b:a", "64k", "-ac", "1", "-ar", str(SR), "-movflags", "+faststart", str(tmp)], input=bytes(buf), check=True)

def measure_file(path):
    o = subprocess.run(["ffmpeg", "-nostats", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    i = re.findall(r"I:\s+(-?[\d.]+) LUFS", o); tp = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", o)
    return float(i[-1]), float(tp[-1])

SPEAKER_CHANGE_GAP = 0.6   # pause where the speaker changes between two non-narrator characters (Barry, Dec 12, 2026)

def stitch_levelled(mp3s, speakers, out, log=print, speaker_change_gap=SPEAKER_CHANGE_GAP):
    """Always applies per-voice levelling, then chapter levelling. Returns (frames, seconds, report)."""
    assert len(mp3s) == len(speakers)
    sts, ref, spk_gain, gains = plan_voice_gains(mp3s, speakers)
    gap = b"\x00\x00" * int(GAP * SR); long_gap = b"\x00\x00" * int(speaker_change_gap * SR)
    long_gaps = []   # indexes i where the pause after clip i is the longer speaker-change pause
    buf = bytearray(); bounds = []
    for i, p in enumerate(mp3s):
        s = len(buf) // 2
        buf += apply_gain(pcm(p), gains[i])
        if i < len(mp3s) - 1:
            a_, b_ = speakers[i], speakers[i + 1]
            longer = a_ != b_ and a_ != "narrator" and b_ != "narrator"
            buf += long_gap if longer else gap
            if longer: long_gaps.append(i)
        bounds.append((s, len(buf) // 2))
    frames = [round(e / FRAME) - round(s / FRAME) for s, e in bounds]
    out = Path(out); out.parent.mkdir(parents=True, exist_ok=True)
    tmp = out.with_suffix(".tmp.m4a")
    encode(buf, tmp, 0.0)
    lufs, peak = measure_file(tmp); cgain = 0.0
    if abs(lufs - TARGET_LUFS) > TOL:
        cgain = TARGET_LUFS - lufs
        if cgain > 0: cgain = min(cgain, PEAK_CEILING - peak)
        encode(buf, tmp, cgain)
    final_lufs, final_peak = measure_file(tmp)
    for _ in range(4):   # AAC encoding can overshoot the sample peak; trim gain until the encoded peak is under the ceiling
        if final_peak <= PEAK_CEILING: break
        cgain -= (final_peak - PEAK_CEILING) + 0.2
        encode(buf, tmp, cgain)
        final_lufs, final_peak = measure_file(tmp)
    tmp.replace(out)
    lines = []
    for i, (st, sp, g) in enumerate(zip(sts, speakers, gains)):
        before = level_of(st)
        lines.append({"index": i, "speaker": sp, "level_before": None if before is None else round(before, 1), "metric": "lufs" if st["lufs"] is not None else "mean", "gain_db": g, "level_after": None if before is None else round(before + g, 1)})
    report = {"narrator_ref": round(ref, 1), "speaker_gains": {k: round(v, 2) for k, v in spk_gain.items()}, "chapter_lufs_before_chapter_gain": lufs, "chapter_gain_db": round(cgain, 2), "final_lufs": final_lufs, "final_peak": final_peak, "clips": lines, "per_voice_levelling": "applied (mandatory)", "speaker_change_gap_s": speaker_change_gap, "speaker_change_pauses_after_clip": long_gaps}
    log(f"  per-voice levelling: narrator ref {ref:.1f}; " + ", ".join(f"{k} {v:+.1f} dB" for k, v in spk_gain.items() if abs(v) > 0.01) + f"; chapter {lufs:.1f} -> {final_lufs:.1f} LUFS (chapter gain {cgain:+.2f} dB, peak {final_peak:.1f})")
    return frames, len(buf) / 2 / SR, report
