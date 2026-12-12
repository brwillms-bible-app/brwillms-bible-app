#!/usr/bin/env python3
"""Line-by-line levelling (Barry-approved method, Dec 12, 2026), MANDATORY for every chapter.
Gain only, same takes: every line is brought to about the same loudness as the narrator (within ~1 LU), with slow
in-line riding for phrase swings, gain changes ramped inside the silent gaps; then the whole file goes to -23 LUFS
(+/-0.25 target, spec +/-0.5) through a soft true-peak limiter so the encoded true peak is <= -1 dBFS.
Engine: scripts/vl2/engine.py + lib.py, a snapshot of the shared tool in /workspace/voice-levelling-2026-12-12/v2.
"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "vl2"))
import numpy as np
from engine import level_file, finalize, decode, T_FILE, SR

FRAME = 1152
GAP = 0.25
SPEAKER_CHANGE_GAP = 0.6

def stitch_lines(mp3s, speakers, out, log=print, speaker_change_gap=SPEAKER_CHANGE_GAP, T=T_FILE):
    assert len(mp3s) == len(speakers)
    parts = []; st = []; en = []; nx = []; bounds = []; pos = 0; long_gaps = []
    for i, p in enumerate(mp3s):
        c = decode(p); st.append(pos); parts.append(c); pos += len(c); en.append(pos)
        if i < len(mp3s) - 1:
            a_, b_ = speakers[i], speakers[i + 1]
            longer = a_ != b_ and a_ != "narrator" and b_ != "narrator"
            g = int((speaker_change_gap if longer else GAP) * SR); parts.append(np.zeros(g)); pos += g
            if longer: long_gaps.append(i)
        nx.append(pos); bounds.append((st[-1], pos))
    x = np.concatenate(parts)
    frames = [round(e / FRAME) - round(s / FRAME) for s, e in bounds]
    y, rows, c = level_file(x, st, en, nx, speakers, T=T, ride=True)
    out = str(out); tmp = out[:-4] + ".tmp.m4a"
    info = finalize(y, tmp, T=T)
    os.replace(tmp, out)
    # line offsets vs narrator after levelling (pre-file-gain; the file gain is the same for every line)
    nar = [r["gain_db"] + (r["Lp_after_ride"] or 0) for r in rows if r["sp"] == "narrator" and r["Lp_after_ride"] is not None and r["dur"] >= 1.0]
    import statistics
    ref = statistics.median(nar) if nar else T
    for r in rows:
        r["after"] = None if r["Lp_after_ride"] is None else round(r["Lp_after_ride"] + r["gain_db"], 2)
        r["offset_vs_narrator"] = None if r["after"] is None else round(r["after"] - ref, 2)
    report = {"method": "line-by-line (vl2 engine)", "file": info, "meter_offset": round(c, 2), "narrator_ref": round(ref, 2), "speaker_change_gap_s": speaker_change_gap, "speaker_change_pauses_after_clip": long_gaps, "rows": rows}
    log(f"  line levelling: I={info['I']} LUFS TP={info['TP']} LRA={info['LRA']} limiter max GR {info['limiter_max_gr_db']} dB")
    return frames, len(x) / SR, report
