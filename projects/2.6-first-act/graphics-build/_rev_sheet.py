#!/usr/bin/env python3
"""Build labelled contact sheets of the card region for every pulled frame."""
import os, subprocess
from PIL import Image, ImageDraw, ImageFont

ROOT = "/Users/snudurupati/Projects/cutsheet/projects/2.6-first-act"
RENDERS = os.path.join(ROOT, "graphics-build", "renders")
OUT = "/tmp/rev/sheets"
os.makedirs(OUT, exist_ok=True)
IDS = ["p01", "r01", "r02", "v01", "e01", "e02", "n01"]
S = 30
# card region in canvas coords -> crop the 4K composite
CROP = (1230, 70, 1920, 590)          # canvas, includes card + 12px margin
SCALE = 0.62                            # tile scale vs canvas px
COLS = 4
FONT = ImageFont.load_default(size=26)

def frames(pid):
    fs = []
    for f in sorted(os.listdir("/tmp/rev")):
        if f.startswith(pid + "_"):
            tag = f[len(pid)+1:-4]
            fs.append((tag, os.path.join("/tmp/rev", f)))
    return fs

for pid in IDS:
    items = frames(pid)
    tiles = []
    for tag, path in items:
        im = Image.open(path).convert("RGB")
        box = tuple(int(v * 2) for v in CROP)          # composite is 4K = canvas*2
        c = im.crop(box)
        c = c.resize((int(c.width * SCALE / 2), int(c.height * SCALE / 2)), Image.LANCZOS)
        tiles.append((tag, c))
    if not tiles:
        continue
    tw, th = tiles[0][1].size
    lab = 34
    rows = (len(tiles) + COLS - 1) // COLS
    sheet = Image.new("RGB", (COLS * (tw + 8) + 8, rows * (th + lab + 8) + 8), (18, 18, 22))
    d = ImageDraw.Draw(sheet)
    for i, (tag, c) in enumerate(tiles):
        r, col = divmod(i, COLS)
        x = 8 + col * (tw + 8)
        y = 8 + r * (th + lab + 8)
        sheet.paste(c, (x, y))
        t = int(tag[1:]) / S if tag.startswith("F") else -1
        d.text((x + 2, y + th + 4), f"{pid} {tag}" + (f"  t={t:.2f}s" if t >= 0 else "  LAST"),
               fill=(255, 255, 255), font=FONT)
    out = f"{OUT}/{pid}_sheet.png"
    sheet.save(out)
    print(out, sheet.size, len(tiles), "tiles", flush=True)
