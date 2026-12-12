#!/usr/bin/env python3
"""Precise plate geometry: where solid alpha (>200) and soft alpha (17-200) actually sit,
in CANVAS coords (px/2), vs the declared box. Also per-frame content hashing to catch
frozen art, and alpha histogram to see whether the plate is opaque.
"""
import os, subprocess, json, hashlib
from PIL import Image

ROOT = "/Users/snudurupati/Projects/cutsheet/projects/2.6-first-act"
RENDERS = os.path.join(ROOT, "graphics-build", "renders")
CS = json.load(open(os.path.join(ROOT, "graphics-build", "cutsheet.json")))
parts = {p["id"]: p for p in CS["parts"]}
IDS = ["p01", "r01", "r02", "v01", "e01", "e02", "n01"]
A = "/tmp/rev/alpha"
S = 30

def alpha_img(pid, F):
    out = f"{A}/{pid}_F{F:04d}.png"
    if not os.path.exists(out):
        subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-ss", f"{F/S:.6f}",
                        "-i", f"{RENDERS}/{pid}.mov", "-vf", "alphaextract",
                        "-frames:v", "1", out], check=True)
    return Image.open(out).convert("L")

import numpy as np
for pid in IDS:
    p = parts[pid]
    nf = int(subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0",
                             "-count_frames", "-show_entries", "stream=nb_read_frames",
                             "-of", "csv=p=0", f"{RENDERS}/{pid}.mov"],
                            capture_output=True, text=True).stdout.strip())
    print(f"===== {pid} declared box (canvas) x{p['box'][0]}..{p['box'][0]+p['box'][2]} "
          f"y{p['box'][1]}..{p['box'][1]+p['box'][3]}  frames={nf}", flush=True)
    frames = sorted({int(f[len(pid)+2:-4]) for f in os.listdir("/tmp/rev") if f.startswith(pid + "_F")})
    frames += [nf - 1]
    seen = {}
    for F in sorted(set(frames)):
        im = np.asarray(alpha_img(pid, F), dtype=np.uint8)
        solid = im > 200
        soft = (im > 16) & (im <= 200)
        ys, xs = np.where(solid)
        sb = [int(xs.min()/2), int(ys.min()/2), int(xs.max()/2), int(ys.max()/2)] if len(xs) else None
        ys2, xs2 = np.where(soft)
        fb = [int(xs2.min()/2), int(ys2.min()/2), int(xs2.max()/2), int(ys2.max()/2)] if len(xs2) else None
        h = np.bincount(im.ravel(), minlength=256)
        frac_solid = solid.mean()
        # region violations using SOLID only
        def m(x0, y0, x1, y1, mask=solid):
            return float(mask[int(y0*2):int(y1*2), int(x0*2):int(x1*2)].mean())
        key = (tuple(sb) if sb else None, round(frac_solid, 5))
        seen.setdefault(key, []).append(F)
        print(f"  F{F:04d} solid={str(sb):26s} frac={frac_solid:.4f} soft_bbox={fb} "
              f"spkS={m(0,0,1300,1080):.4f} rightS(>1888)={m(1888,0,1920,1080):.4f} "
              f"aboveS(<136)={m(0,0,1920,136):.4f} belowS(>484)={m(0,484,1920,1080):.4f} "
              f"bulbS(>=504)={m(0,504,1920,1080):.4f}", flush=True)
    print("  distinct solid states:", {str(k): v[:6] for k, v in seen.items()}, flush=True)
