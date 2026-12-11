#!/usr/bin/env python3
"""Alpha geometry scan: bbox + violation-region alpha coverage for the reviewed frames.

Canvas is 1920x1080 (authoring); renders are 3840x2160, so canvas*2 = px.
Violations per brief: speaker canvas x<1300; outside plate box x1310-1888 y136-484;
bulb y>=504; shelf y>=804.
"""
import os, subprocess, json
from PIL import Image

ROOT = "/Users/snudurupati/Projects/cutsheet/projects/2.6-first-act"
RENDERS = os.path.join(ROOT, "graphics-build", "renders")
CS = json.load(open(os.path.join(ROOT, "graphics-build", "cutsheet.json")))
parts = {p["id"]: p for p in CS["parts"]}
IDS = ["p01", "r01", "r02", "v01", "e01", "e02", "n01"]
A_DIR = "/tmp/rev/alpha"
os.makedirs(A_DIR, exist_ok=True)
S = 30

def render_frames(pid):
    return int(subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0",
                               "-count_frames", "-show_entries", "stream=nb_read_frames",
                               "-of", "csv=p=0", f"{RENDERS}/{pid}.mov"],
                              capture_output=True, text=True).stdout.strip())

def alpha_png(pid, F):
    out = f"{A_DIR}/{pid}_F{F:04d}.png"
    if not os.path.exists(out):
        subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y",
                        "-ss", f"{F/S:.6f}", "-i", f"{RENDERS}/{pid}.mov",
                        "-vf", "alphaextract", "-frames:v", "1", out], check=True)
    return out

for pid in IDS:
    p = parts[pid]
    nf = render_frames(pid)
    print(f"== {pid} box={p['box']} frames={nf}", flush=True)
    frames = sorted({int(f[len(pid)+2:-4]) for f in os.listdir("/tmp/rev")
                     if f.startswith(pid + "_F")})
    frames.append(nf - 1)
    for F in sorted(set(frames)):
        im = Image.open(alpha_png(pid, F)).convert("L")
        W, H = im.size
        sc = 2
        def mass(x0, y0, x1, y1):
            box = (max(0, int(x0 * sc)), max(0, int(y0 * sc)),
                   min(W, int(x1 * sc)), min(H, int(y1 * sc)))
            if box[2] <= box[0] or box[3] <= box[1]:
                return 0.0
            c = im.crop(box)
            hist = c.histogram()
            tot = (box[2] - box[0]) * (box[3] - box[1])
            return sum(hist[17:256]) / tot
        bb = im.point(lambda v: 255 if v > 16 else 0).getbbox()
        bb_c = [round(v / 2) for v in bb] if bb else None
        print(f"  F{F:04d} bbox_c={str(bb_c):22s} tot={mass(0,0,1920,1080):.4f} "
              f"spk_x<1300={mass(0,0,1300,1080):.4f} "
              "left={:.4f} right={:.4f} above={:.4f} below484={:.4f} bulb_y>=504={:.4f}".format(
                  mass(0, 0, 1310, 1080), mass(1888, 0, 1920, 1080),
                  mass(0, 0, 1920, 136), mass(0, 484, 1920, 504),
                  mass(0, 504, 1920, 1080)), flush=True)
