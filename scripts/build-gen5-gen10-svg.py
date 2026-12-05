#!/usr/bin/env python3
"""Builds the two non-painted Genesis 4–10 scene images in the Emmaus palette.

- public/art/adam-to-noah.svg     Genesis 5 family tree (ages from the bundled BSB text)
- public/art/table-of-nations.svg Genesis 10 regions of Shem, Ham, and Japheth

Coastlines come from Natural Earth 1:50m land and lakes (public domain,
https://www.naturalearthdata.com). Pass the folder holding ne_50m_land.geojson
and ne_50m_lakes.geojson as the first argument.
"""
import json, math, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1]
ART = ROOT / "public" / "art"
TREE = json.loads((ROOT / "src/data/genesis-5-family-tree.json").read_text())
NATIONS = json.loads((ROOT / "src/data/genesis-10-nations.json").read_text())

PARCH = "#f3e6cc"; WASH = "#e6d5b0"; INK = "#3b2f25"; RUST = "#a5502e"; TEAL = "#2f6f6a"
SAGE = "#8c9a6b"; GOLD = "#c9a24a"; CARD = "#fbf4e1"; MUTED = "#6e5e4c"
SERIF = "Georgia, 'Palatino Linotype', Palatino, serif"

def esc(s):
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")

def dusk_defs():
    return f'''<defs>
  <linearGradient id="dusk" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#e9c27a"/><stop offset="0.45" stop-color="#d9c9a0"/><stop offset="1" stop-color="#7fa6a0"/>
  </linearGradient>
  <linearGradient id="parch" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="{PARCH}"/><stop offset="1" stop-color="{WASH}"/>
  </linearGradient>
  <radialGradient id="vig" cx="0.5" cy="0.5" r="0.75">
    <stop offset="0.6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#3b2f25" stop-opacity="0.28"/>
  </radialGradient>
  <radialGradient id="glow" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#fff3c4" stop-opacity="0.95"/><stop offset="1" stop-color="#fff3c4" stop-opacity="0"/>
  </radialGradient>
</defs>'''

def family_tree():
    people = TREE["line"]
    W, H = 1280, 720
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img" aria-label="Family tree from Adam to Noah, Genesis 5">', dusk_defs()]
    out.append(f'<rect width="{W}" height="{H}" fill="url(#parch)"/>')
    # Dusk band with receding hills (warm to cool), echoing the painted stills.
    out.append(f'<rect width="{W}" height="150" fill="url(#dusk)" opacity="0.85"/>')
    out.append(f'<path d="M0 130 C 180 95, 330 120, 470 104 S 800 80, 960 110 S 1180 96, 1280 112 L1280 170 L0 170 Z" fill="{SAGE}" opacity="0.55"/>')
    out.append(f'<path d="M0 150 C 220 126, 420 150, 640 134 S 1040 128, 1280 146 L1280 186 L0 186 Z" fill="#6f7f56" opacity="0.5"/>')
    out.append(f'<text x="64" y="76" font-family="{SERIF}" font-size="46" font-weight="700" fill="{INK}">Adam to Noah</text>')
    out.append(f'<text x="66" y="112" font-family="{SERIF}" font-size="24" fill="{INK}" opacity="0.8">Genesis 5 · ten generations · years lived</text>')
    # Serpentine layout: row 1 left→right, row 2 right→left, sons below Noah.
    xs = [150, 395, 640, 885, 1130]
    pos = [(x, 300) for x in xs] + [(x, 500) for x in reversed(xs)]
    # Vine connector
    d = f"M{pos[0][0]} {pos[0][1]} L{pos[4][0]} {pos[4][1]} C {pos[4][0]+120} {pos[4][1]}, {pos[5][0]+120} {pos[5][1]}, {pos[5][0]} {pos[5][1]} L{pos[9][0]} {pos[9][1]}"
    out.append(f'<path d="{d}" fill="none" stroke="{SAGE}" stroke-width="14" stroke-linecap="round" opacity="0.9"/>')
    out.append(f'<path d="{d}" fill="none" stroke="#6f7f56" stroke-width="3" stroke-dasharray="2 22" stroke-linecap="round"/>')
    for (x, y), p in zip(pos, people):
        ring = GOLD; fill = CARD
        if p.get("walkedWithGod"):
            out.append(f'<circle cx="{x}" cy="{y}" r="108" fill="url(#glow)"/>')
            ring = TEAL
        if p["name"] == "Noah":
            ring = RUST
        out.append(f'<circle cx="{x}" cy="{y}" r="70" fill="{fill}" stroke="{ring}" stroke-width="7"/>')
        out.append(f'<circle cx="{x}" cy="{y}" r="60" fill="none" stroke="{ring}" stroke-width="1.5" opacity="0.6"/>')
        fs = 30 if len(p["name"]) <= 7 else 24
        out.append(f'<text x="{x}" y="{y-4}" text-anchor="middle" font-family="{SERIF}" font-size="{fs}" font-weight="700" fill="{INK}">{esc(p["name"])}</text>')
        life = f'{p["lifespan"]} yrs' if p.get("lifespan") else f'sons at {p["fatherAt"]}'
        out.append(f'<text x="{x}" y="{y+30}" text-anchor="middle" font-family="{SERIF}" font-size="22" fill="{MUTED}">{life}</text>')
        if p.get("walkedWithGod"):
            out.append(f'<text x="{x}" y="{y+96}" text-anchor="middle" font-family="{SERIF}" font-size="20" font-style="italic" fill="{TEAL}">walked with God</text>')
    # Sons of Noah
    nx, ny = pos[9]
    sons = TREE["sons"]
    sx = [nx - 40 + i * 175 for i in range(3)]
    for i, s in enumerate(sons):
        out.append(f'<path d="M{nx} {ny+70} C {nx} {ny+105}, {sx[i]} {ny+100}, {sx[i]} {ny+128}" fill="none" stroke="{SAGE}" stroke-width="6" stroke-linecap="round"/>')
        out.append(f'<rect x="{sx[i]-74}" y="{ny+128}" width="148" height="52" rx="26" fill="{CARD}" stroke="{GOLD}" stroke-width="4"/>')
        out.append(f'<text x="{sx[i]}" y="{ny+163}" text-anchor="middle" font-family="{SERIF}" font-size="25" font-weight="700" fill="{INK}">{esc(s)}</text>')
    out.append(f'<text x="1216" y="700" text-anchor="end" font-family="{SERIF}" font-size="18" fill="{MUTED}">Ages from the Berean Standard Bible, Genesis 5</text>')
    out.append(f'<rect width="{W}" height="{H}" fill="url(#vig)"/>')
    out.append("</svg>")
    return "\n".join(out)

# ---- Table of Nations map ----
LNG0, LNG1, LAT0, LAT1 = 10.0, 63.0, 15.5, 45.5
W, H = 1280, 720
KX = math.cos(math.radians(31))
def proj(lng, lat):
    sx = W / ((LNG1 - LNG0) * KX)
    sy = H / (LAT1 - LAT0)
    s = min(sx, sy)
    ox = (W - (LNG1 - LNG0) * KX * s) / 2
    oy = (H - (LAT1 - LAT0) * s) / 2
    return ox + (lng - LNG0) * KX * s, oy + (LAT1 - lat) * s

def ring_path(ring):
    pts = [proj(x, y) for x, y in ring]
    # skip rings fully outside
    if all(px < -200 or px > W + 200 for px, _ in pts) or all(py < -200 or py > H + 200 for _, py in pts):
        return ""
    # Clamp to a margin box: the visible fill is unchanged and far-away coastline collapses.
    out = []
    for px, py in pts:
        q = (round(min(max(px, -20), W + 20)), round(min(max(py, -20), H + 20)))
        if not out or out[-1] != q:
            out.append(q)
    if len(out) < 3:
        return ""
    return "M" + " L".join(f"{x} {y}" for x, y in out) + " Z"

def geo_paths(geo):
    ds = []
    for f in geo["features"]:
        g = f["geometry"]
        polys = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
        for poly in polys:
            for ring in poly:
                xs = [p[0] for p in ring]; ys = [p[1] for p in ring]
                if max(xs) < LNG0 - 5 or min(xs) > LNG1 + 5 or max(ys) < LAT0 - 5 or min(ys) > LAT1 + 5:
                    continue
                d = ring_path(ring)
                if d:
                    ds.append(d)
    return " ".join(ds)

def blob(points):
    pts = [proj(*p) for p in points]
    n = len(pts)
    d = f"M{(pts[0][0]+pts[1][0])/2:.1f} {(pts[0][1]+pts[1][1])/2:.1f}"
    for i in range(1, n + 1):
        p = pts[i % n]; q = pts[(i + 1) % n]
        d += f" Q{p[0]:.1f} {p[1]:.1f} {(p[0]+q[0])/2:.1f} {(p[1]+q[1])/2:.1f}"
    return d + " Z"

def nations_map(ne_dir):
    land = json.loads((ne_dir / "ne_50m_land.geojson").read_text())
    lakes = json.loads((ne_dir / "ne_50m_lakes.geojson").read_text())
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img" aria-label="Map of the Table of Nations, Genesis 10: the lands of Japheth, Ham, and Shem">']
    out.append(dusk_defs().replace("</defs>", f'''  <linearGradient id="sea" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#9cc3c0"/><stop offset="1" stop-color="#77a7a3"/>
  </linearGradient>
  <clipPath id="landclip"><path d="{geo_paths(land)}"/></clipPath>
  <filter id="soft"><feGaussianBlur stdDeviation="10"/></filter>
</defs>'''))
    out.append(f'<rect width="{W}" height="{H}" fill="url(#sea)"/>')
    out.append(f'<rect width="{W}" height="{H}" fill="url(#dusk)" opacity="0.18"/>')
    out.append(f'<path d="{geo_paths(land)}" fill="{PARCH}" stroke="#7a6243" stroke-width="2"/>')
    out.append(f'<g clip-path="url(#landclip)">')
    for r in NATIONS["regions"]:
        out.append(f'<path d="{blob(r["outline"])}" fill="{r["color"]}" opacity="0.5" filter="url(#soft)"/>')
    out.append("</g>")
    out.append(f'<path d="{geo_paths(land)}" fill="none" stroke="#7a6243" stroke-width="2"/>')
    out.append(f'<path d="{geo_paths(lakes)}" fill="#8fb3ac" stroke="#6f8f88" stroke-width="0.8"/>')
    # Sea names
    for name, lng, lat in [("Great Sea", 19.5, 34.2), ("Black Sea", 34.5, 43.3), ("Caspian Sea", 51.0, 41.6), ("Red Sea", 38.6, 20.3), ("Persian Gulf", 51.6, 26.8)]:
        x, y = proj(lng, lat)
        out.append(f'<text x="{x:.0f}" y="{y:.0f}" text-anchor="middle" font-family="{SERIF}" font-size="20" font-style="italic" fill="#36605b" opacity="0.85">{name}</text>')
    # Peoples
    for r in NATIONS["regions"]:
        for p in r["peoples"]:
            x, y = proj(p["lng"], p["lat"])
            out.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="6.5" fill="{r["color"]}" stroke="{CARD}" stroke-width="2.5"/>')
            anchor = p.get("anchor", "start"); dx = {"start": 11, "end": -11, "middle": 0}[anchor]; dy = 6 if anchor != "middle" else -12
            out.append(f'<text x="{x+dx:.1f}" y="{y+dy:.1f}" text-anchor="{anchor}" font-family="{SERIF}" font-size="20" font-weight="700" fill="{INK}" stroke="{CARD}" stroke-width="4" paint-order="stroke">{esc(p["name"])}</text>')
    # Region titles
    for r in NATIONS["regions"]:
        x, y = proj(*r["labelAt"])
        out.append(f'<text x="{x:.0f}" y="{y:.0f}" text-anchor="middle" font-family="{SERIF}" font-size="40" font-weight="700" letter-spacing="3" fill="{r["color"]}" stroke="{CARD}" stroke-width="6" paint-order="stroke">{esc(r["son"].upper())}</text>')
    # Cartouche
    out.append(f'<rect x="28" y="610" width="430" height="84" rx="16" fill="{CARD}" fill-opacity="0.92" stroke="{GOLD}" stroke-width="3"/>')
    out.append(f'<text x="50" y="648" font-family="{SERIF}" font-size="30" font-weight="700" fill="{INK}">The Table of Nations</text>')
    out.append(f'<text x="50" y="678" font-family="{SERIF}" font-size="19" fill="{MUTED}">Genesis 10 · regions are approximate</text>')
    out.append(f'<rect width="{W}" height="{H}" fill="url(#vig)"/>')
    out.append("</svg>")
    return "\n".join(out)

if __name__ == "__main__":
    (ART / "adam-to-noah.svg").write_text(family_tree())
    ne = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
    (ART / "table-of-nations.svg").write_text(nations_map(ne))
    print("wrote", ART / "adam-to-noah.svg", ART / "table-of-nations.svg")
