#!/usr/bin/env python3
"""Before/after flake sheet: raw frame vs RENDERED frame at the same content moment.

Maps render time -> segment -> source time through the cutsheet (rule 11 video
half, incidental), decodes both at full res, crops a window around the delogo
box from flake-filters JSON, tiles RAW (before) | RENDER (after) per row.

  python3 flake_compare.py --raw RAW --render RENDER --cutsheet CS \
      --filters FILTERS --times t1,t2,... --out-dir DIR
"""
import argparse, json, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw

def decode(video, t, w, h, x, y):
    out = subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error",
                          "-ss", f"{t:.6f}", "-i", video, "-frames:v", "1",
                          "-vf", f"crop={w}:{h}:{x}:{y},format=gray",
                          "-f", "rawvideo", "-pix_fmt", "gray", "-"],
                         capture_output=True).stdout
    if len(out) != w * h:
        sys.exit(f"decode wrong size at {video} t={t}")
    return Image.fromarray(np.frombuffer(out, np.uint8).reshape(h, w)).convert("RGB")

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--raw", required=True)
    ap.add_argument("--render", required=True)
    ap.add_argument("--cutsheet", required=True)
    ap.add_argument("--filters", required=True)
    ap.add_argument("--times", required=True, help="render/cut times, comma list")
    ap.add_argument("--margin", type=int, default=120)
    ap.add_argument("--out-dir", required=True)
    a = ap.parse_args()

    cs = json.load(open(a.cutsheet)); fps = cs["fps"]
    segs = [s for s in cs["segments"] if s.get("keep", True)]
    # cumulative render time per segment
    acc = 0.0
    table = []
    for s in segs:
        dur = (s["endFrame"] - s["startFrame"]) / fps
        table.append((acc, acc + dur, s))
        acc += dur
    total = acc

    ff = json.load(open(a.filters))
    if ff["cutsheetTotalFrames"] != cs["totalFrames"] or ff["fps"] != fps:
        sys.exit("filters file disagrees with cutsheet (rule 12 gate)")
    spans = json.load(open(a.filters + ".spans"))["spans"]

    # raw source frame coords of the nose crop: find box near source time
    os.makedirs(a.out_dir, exist_ok=True)
    rows = []
    for t in [float(x) for x in a.times.split(",")]:
        if not 0 <= t < total:
            sys.exit(f"render time {t} outside cut (0..{total:.1f})")
        rt0, rt1, seg = next((e for e in table if e[0] <= t < e[1]))
        t_src = seg["start"] + (t - rt0)
        # delogo box active at this source time (spans are full-video seconds)
        act = [sp for sp in spans if sp["t0"] - 1.0 / fps <= t_src <= sp["t1"]]
        if act:
            sp = min(act, key=lambda s: abs((s["t0"] + s["t1"]) / 2 - t_src))
            bx, by = sp["x"], sp["y"]
            tag = "ON"
        else:
            # no box active: crop around nearest span center for a stable window
            tag = "OFF"
            sp = min(spans, key=lambda s: abs((s["t0"] + s["t1"]) / 2 - t_src))
            bx, by = sp["x"], sp["y"]
        m = a.margin
        x, y = max(0, bx - m), max(0, by - m)
        w = min(3840 - x, 60 + 2 * m); h = min(2160 - y, 66 + 2 * m)
        before = decode(a.raw, t_src, w, h, x, y)
        after = decode(a.render, t, w, h, x, y)
        scale = 3
        before = before.resize((w * scale, h * scale), Image.LANCZOS)
        after = after.resize((w * scale, h * scale), Image.LANCZOS)
        sep = 8
        row = Image.new("RGB", (w * scale * 2 + sep, h * scale), (20, 20, 20))
        row.paste(before, (0, 0)); row.paste(after, (w * scale + sep, 0))
        dd = ImageDraw.Draw(row)
        dd.text((4, 2), f"t{t:.1f} RAW t{t_src:.1f} [{tag}]", fill=(255, 255, 0))
        dd.text((w * scale + sep + 4, 2), f"RENDER t{t:.1f}", fill=(0, 255, 255))
        # draw the delogo box rect on the AFTER side
        bxr = (bx - x) * scale; byr = (by - y) * scale
        dd.rectangle([w * scale + sep + bxr, byr,
                      w * scale + sep + bxr + 60 * scale, byr + 66 * scale],
                     outline=(0, 255, 0), width=2)
        rows.append((t, row))

    W = max(r.size[0] for _, r in rows)
    Htot = sum(r.size[1] for _, r in rows) + 8 * (len(rows) - 1)
    sheet = Image.new("RGB", (W, Htot), (10, 10, 10))
    yy = 0
    for _, r in rows:
        sheet.paste(r, (0, yy)); yy += r.size[1] + 8
    p = os.path.join(a.out_dir, "flake-compare.png")
    sheet.save(p)
    print(p)

main()
