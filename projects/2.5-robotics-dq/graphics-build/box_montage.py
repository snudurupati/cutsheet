#!/usr/bin/env python3
"""Draw nose-box (green) + rigid face box (blue) on decoded frames from speck-track samples.

Picks N samples across the video (or an explicit t list), decodes each full-res
frame once (crop region), draws boxes, tiles into montages of 8. Rule 6: the
human/agent judges positions from these, not from numbers.

  python3 box_montage.py --video V --samples transcript/speck-track.json --n 24 --out-dir outputs/_box-montage
"""
import argparse, json, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--video", required=True)
    ap.add_argument("--samples", required=True)
    ap.add_argument("--crop", default="700,800,800,704")
    ap.add_argument("--bw", type=int, default=46); ap.add_argument("--bh", type=int, default=52)
    ap.add_argument("--n", type=int, default=24)
    ap.add_argument("--times", default="", help="comma list of exact t to sample instead of --n")
    ap.add_argument("--mad4-max", type=float, default=99.0)
    ap.add_argument("--lock4", type=float, default=11.0)
    ap.add_argument("--present", type=float, default=26.0)
    ap.add_argument("--present-locked", type=float, default=16.0)
    ap.add_argument("--maxhold", type=float, default=1.0)
    ap.add_argument("--out-dir", required=True)
    a = ap.parse_args()
    CX, CY, CW, CH = [int(v) for v in a.crop.split(",")]
    d = json.load(open(a.samples))
    S = d["samples"]
    d["bw"], d["bh"] = a.bw, a.bh

    if a.times:
        want = [float(x) for x in a.times.split(",")]
        picks = []
        for t in want:
            r = min(S, key=lambda r: abs(r["t"] - t))
            picks.append(r)
    else:
        cand = [r for r in S if r["mad4"] <= a.mad4_max]
        step = max(1, len(cand) // a.n)
        picks = cand[::step][:a.n]
    os.makedirs(a.out_dir, exist_ok=True)
    tiles = []
    for r in picks:
        out = subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error",
                              "-ss", f"{r['t']:.6f}", "-i", a.video, "-frames:v", "1",
                              "-vf", f"crop={CW}:{CH}:{CX}:{CY},format=gray",
                              "-f", "rawvideo", "-pix_fmt", "gray", "-"],
                             capture_output=True).stdout
        if len(out) != CW * CH:
            sys.exit(f"decode wrong size at t={r['t']}")
        im = Image.fromarray(np.frombuffer(out, np.uint8).reshape(CH, CW)).convert("RGB")
        dr = ImageDraw.Draw(im)
        # mirror track_speck7.decide(): stored boxes were centered for the seed
        # 46x52; recenter for this run's bw/bh and recompute present with the gate
        cxo, cyo = r["bx"] + r.get("sw", 46) // 2, r["by"] + r.get("sh", 52) // 2
        px, py = cxo - a.bw // 2, cyo - a.bh // 2
        inside = r["in"] and 0 <= px and px + a.bw <= CW and 0 <= py and py + a.bh <= CH
        locked = r.get("locked", r["mad4"] < a.lock4)
        held_age = r.get("held", 9.9)
        pres = inside and (r["contrast"] >= a.present_locked if locked
                           else (held_age <= a.maxhold and r["contrast"] >= a.present))
        gcol = (0, 255, 0) if pres else ((255, 170, 0) if locked else (255, 60, 0))
        dr.rectangle([px, py, px + a.bw, py + a.bh], outline=gcol, width=2)
        if "fx" in r:
            dr.rectangle([r["fx"], r["fy"], r["fx"] + a.bw, r["fy"] + a.bh], outline=(0, 120, 255), width=2)
        # zoom 2x around the nose box for the tile
        x0, y0 = max(0, r["bx"] - 110), max(0, r["by"] - 110)
        c = im.crop((x0, y0, min(CW, x0 + 300), min(CH, y0 + 300)))
        c = c.resize((c.width * 2, c.height * 2), Image.LANCZOS)
        dd = ImageDraw.Draw(c)
        dd.text((4, 2), f"t{r['t']:.1f} m4={r['mad4']} c={r['contrast']} lk={int(r.get('locked', r['mad4'] <= 11))}", fill=(255, 255, 0))
        tiles.append(c)
    per = 8
    W, H = tiles[0].size
    sheets = (len(tiles) + per - 1) // per
    for sh_i in range(sheets):
        grp = tiles[sh_i * per:(sh_i + 1) * per]
        rows = (len(grp) + 3) // 4
        sheet = Image.new("RGB", (W * 4, H * rows), (10, 10, 10))
        for j, t in enumerate(grp):
            sheet.paste(t, ((j % 4) * W, (j // 4) * H))
        p = os.path.join(a.out_dir, f"boxes-{sh_i + 1}.png")
        sheet.save(p)
        print(p)

main()
