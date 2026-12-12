#!/usr/bin/env python3
"""Montage of flake-box crops at sampled timestamps with the tracker's present flag.

Every stride-second sample (default every 12s), pull a 140x150 crop around the
tracked flake box from the RAW source at that time, tile into a grid labeled
with t / contrast / present. One image to eyeball when the flake is real.
"""
import argparse, json, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--video", required=True)
    ap.add_argument("--samples", required=True)
    ap.add_argument("--bw", type=int, default=46); ap.add_argument("--bh", type=int, default=52)
    ap.add_argument("--every", type=float, default=12.0)
    ap.add_argument("--out", required=True)
    ap.add_argument("--cols", type=int, default=6)
    a = ap.parse_args()
    d = json.load(open(a.samples))
    S = d["samples"]; bw, bh = d.get("bw", a.bw), d.get("bh", a.bh)
    picks = []
    nxt = 0.0
    for r in S:
        if r["t"] >= nxt:
            picks.append(r); nxt = r["t"] + a.every
    cropW, cropH = bw + 90, bh + 90
    scale = 3
    tileW, tileH = cropW * scale, (cropH + 14) * scale
    rows = (len(picks) + a.cols - 1) // a.cols
    sheet = Image.new("RGB", (a.cols * tileW, rows * tileH), (20, 20, 20))
    d0 = ImageDraw.Draw(sheet)
    for k, r in enumerate(picks):
        out = subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error",
                              "-ss", f"{r['t']:.4f}", "-i", a.video, "-frames:v", "1",
                              "-vf", f"crop={cropW}:{cropH}:{r['bx'] - 45}:{r['by'] - 45},format=rgb24",
                              "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                             capture_output=True).stdout
        if len(out) != cropW * cropH * 3:
            continue
        arr = np.frombuffer(out, np.uint8).reshape(cropH, cropW, 3)
        im = Image.fromarray(arr)
        im = im.resize((tileW, cropH * scale), Image.LANCZOS)
        col, row = k % a.cols, k // a.cols
        sheet.paste(im, (col * tileW, row * tileH))
        dd = ImageDraw.Draw(sheet)
        dd.rectangle([col * tileW + 45 * scale, row * tileH + 45 * scale,
                      col * tileW + (45 + bw) * scale, row * tileH + (45 + bh) * scale],
                     outline=(0, 255, 0) if r["present"] else (255, 40, 40), width=2)
        dd.text((col * tileW + 3, row * tileH + cropH * scale + 2),
                f"t={r['t']:.0f} c={r['contrast']:.0f} {'P' if r['present'] else '-'}",
                fill=(255, 255, 0))
    sheet.save(a.out)
    print(f"wrote {a.out}: {len(picks)} tiles every ~{a.every}s")

if __name__ == "__main__":
    main()
