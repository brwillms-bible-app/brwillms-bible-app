#!/usr/bin/env python3
"""install_still.py <scene-id> <generated-path>: 16:9 center-crop, 1280x720 JPEG into public/art/joshua; keep raw."""
import sys, shutil
from pathlib import Path
from PIL import Image
sid, src = sys.argv[1], Path(sys.argv[2])
shutil.copy2(src, Path("/workspace/emmaus-joshua-review/raw") / f"{sid}{src.suffix}")
im = Image.open(src).convert("RGB")
w, h = im.size; tr = 16 / 9
if abs(w / h - tr) > 0.01:
    if w / h > tr:
        nw = int(h * tr); l = (w - nw) // 2; im = im.crop((l, 0, l + nw, h))
    else:
        nh = int(w / tr); t = (h - nh) // 2; im = im.crop((0, t, w, t + nh))
im = im.resize((1280, 720), Image.Resampling.LANCZOS)
out = Path("/workspace/emmaus-joshua/public/art/joshua") / f"{sid}.jpg"
im.save(out, "JPEG", quality=88, optimize=True)
print(sid, "->", out, out.stat().st_size)
