#!/usr/bin/env python3
"""Contact sheets for a tap-through run: one PNG per profile/theme, every step's after-shot, flagged steps outlined in rust.

    python3 scripts/qa/contact-sheet.py /workspace/emmaus-qa/run1 [--cols 6] [--thumb 300]

Covers every profile in report.json, including portrait phones, portrait monitors,
landscape 1920×1080 / 2560×1440, ultrawide 3440×1440, and phone landscape 844×390.
"""
import json, sys, os, argparse
from PIL import Image, ImageDraw, ImageFont

ap = argparse.ArgumentParser()
ap.add_argument("run")
ap.add_argument("--cols", type=int, default=6)
ap.add_argument("--thumb", type=int, default=300)
ap.add_argument("--steps", default="", help="comma list of step names to include (default all)")
ap.add_argument("--name", default="")
a = ap.parse_args()
rep = json.load(open(os.path.join(a.run, "report.json")))
try:
    font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 15)
    big = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 22)
except Exception:
    font = big = ImageFont.load_default()
want = set(filter(None, a.steps.split(",")))
out = []
for run in rep["runs"]:
    steps = [s for s in run["steps"] if s.get("file") and not s.get("setup") and (not want or s["step"] in want)]
    if not steps:
        continue
    first = Image.open(os.path.join(a.run, steps[0]["file"]))
    ratio = first.height / first.width
    tw = a.thumb
    th = int(tw * ratio)
    if th > tw * 2.2:  # very tall portrait shots: keep them readable but bounded
        th = int(tw * 2.2)
    if th < 90:  # very wide landscape / ultrawide: keep a usable thumb height
        th = 90
        tw = max(a.thumb, int(th / max(ratio, 0.2)))
    # Wider frames get more columns so a landscape sheet is not a tall stack of short strips.
    auto_cols = a.cols if ratio >= 0.7 else max(a.cols, 8)
    cols = min(auto_cols, len(steps))
    rows = (len(steps) + cols - 1) // cols
    pad, lab = 12, 40
    sheet = Image.new("RGB", (cols * (tw + pad) + pad, 50 + rows * (th + lab + pad) + pad), (246, 239, 224))
    d = ImageDraw.Draw(sheet)
    d.text((pad, 12), f"{run['label']} · {run['theme']}", fill=(40, 30, 20), font=big)
    for i, s in enumerate(steps):
        x = pad + (i % cols) * (tw + pad)
        y = 50 + (i // cols) * (th + lab + pad)
        try:
            im = Image.open(os.path.join(a.run, s["file"])).convert("RGB")
            im.thumbnail((tw, th * 4))
            im = im.crop((0, 0, tw, min(th, im.height)))
            sheet.paste(im, (x, y + lab))
        except Exception:
            pass
        color = (169, 76, 47) if s["flags"] else (47, 111, 106)
        d.rectangle([x - 2, y + lab - 2, x + tw + 1, y + lab + th + 1], outline=color, width=3 if s["flags"] else 1)
        d.text((x, y + 2), s["step"][:34], fill=(40, 30, 20), font=font)
        if s["flags"]:
            d.text((x, y + 20), f"⚑ {len(s['flags'])} flag(s)", fill=color, font=font)
    name = f"contact-{a.name + '-' if a.name else ''}{run['profile']}-{run['theme']}.png"
    path = os.path.join(a.run, name)
    sheet.save(path, optimize=True)
    out.append(path)
print("\n".join(out))
