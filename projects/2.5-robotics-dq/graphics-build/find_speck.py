#!/usr/bin/env python3
"""Locate a small white speck near the speaker's nostril across the raw camera.

Pulls frames (arg --times), crops the nose region, and finds isolated bright
blobs: luma > bright_min with a local neighborhood median below dark_max, so
broad skin highlights (nose tip sheen) are excluded by their own local median.
Prints per-frame centroids and a global bounding box. Pure PIL + numpy.
"""
import argparse, json, subprocess, sys, tempfile, os
import numpy as np
from PIL import Image

def grab(video, t, tmp):
    p = os.path.join(tmp, f"f-{t}.png")
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error",
                    "-ss", str(t), "-i", video, "-frames:v", "1", p, "-y"], check=True)
    return np.asarray(Image.open(p).convert("L"), dtype=np.int16)

def blobs(gray, x0, y0, x1, y1, bright_min, dark_max, win, min_area):
    crop = gray[y0:y1, x0:x1]
    H, W = crop.shape
    # local median approximated by sliding min-of-blocks: use percentile filter via sorting blocks is heavy;
    # instead use box means at two scales plus min-filter approximation via numpy stride tricks.
    from numpy.lib.stride_tricks import sliding_window_view
    sw = sliding_window_view(crop, (win, win))
    local_med = np.median(sw, axis=(2, 3))  # (H-win+1, W-win+1)
    pad = win // 2
    pad_full = np.full((H, W), 255, dtype=np.float64)
    pad_full[pad:pad + local_med.shape[0], pad:pad + local_med.shape[1]] = local_med
    mask = (crop > bright_min) & (pad_full < dark_max)
    ys, xs = np.nonzero(mask)
    if len(xs) < min_area:
        return []
    # simple clustering by distance
    pts = np.stack([xs, ys], 1)
    clusters = []
    used = np.zeros(len(pts), bool)
    order = np.argsort(-crop[ys, xs])
    for i in order:
        if used[i]:
            continue
        d = np.abs(pts - pts[i]).max(1)
        m = (d <= 8) & ~used
        used |= m
        if m.sum() >= min_area:
            clusters.append(pts[m])
    out = []
    for c in clusters:
        out.append({
            "cx": int(c[:, 0].mean() + x0), "cy": int(c[:, 1].mean() + y0),
            "x0": int(c[:, 0].min() + x0), "x1": int(c[:, 0].max() + x0),
            "y0": int(c[:, 1].min() + y0), "y1": int(c[:, 1].max() + y0),
            "area": int(len(c)),
            "peak": int(crop[c[:, 1], c[:, 0]].max()),
        })
    return out

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--video", required=True)
    ap.add_argument("--times", required=True, help="comma list of seconds")
    ap.add_argument("--region", required=True, help="x0,y0,x1,y1 full-frame coords")
    ap.add_argument("--bright-min", type=int, default=200)
    ap.add_argument("--dark-max", type=float, default=130)
    ap.add_argument("--win", type=int, default=15)
    ap.add_argument("--min-area", type=int, default=3)
    ap.add_argument("--out", help="json out")
    a = ap.parse_args()
    x0, y0, x1, y1 = [int(v) for v in a.region.split(",")]
    times = [float(v) for v in a.times.split(",")]
    res = []
    with tempfile.TemporaryDirectory() as tmp:
        for t in times:
            g = grab(a.video, t, tmp)
            bl = blobs(g, x0, y0, x1, y1, a.bright_min, a.dark_max, a.win, a.min_area)
            res.append({"t": t, "blobs": bl})
            print(f"t={t:7.2f} " + ("; ".join(f"({b['cx']},{b['cy']}) a{b['area']} pk{b['peak']}" for b in bl) if bl else "none"))
    allb = [b for r in res for b in r["blobs"]]
    if allb:
        print("GLOBAL BOX:", min(b["x0"] for b in allb), min(b["y0"] for b in allb),
              max(b["x1"] for b in allb), max(b["y1"] for b in allb), f"n={len(allb)}")
    if a.out:
        json.dump(res, open(a.out, "w"), indent=1)

if __name__ == "__main__":
    main()
