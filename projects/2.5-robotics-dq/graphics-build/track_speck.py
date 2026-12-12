#!/usr/bin/env python3
"""Track a white speck near the speaker's nostrils across the raw camera.

Per frame: locate the eye row (darkest band in the upper-face window), anchor a
search box below the eye centroid (nostrils + philtrum band, above the teeth),
then find small bright blobs by local contrast: pixel luma > bright_min AND
luma - ring_median >= ring_delta (so broad skin sheen is not a hit; a compact
speck is). Head translation is handled by the per-frame eye anchor.

Emits JSON per frame: eye row y, blob list with 4K-frame centroids.
Usage:
  python3 track_speck.py --video V --fps 30 --start 0 --end 1351 --step 15 \
      --hits-png-dir DIR --max-pngs 40
"""
import argparse, json, os, subprocess, sys, tempfile
import numpy as np
from PIL import Image

def grab_frame(video, t):
    with tempfile.NamedTemporaryFile(suffix=".png") as f:
        subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error",
                        "-ss", f"{t:.6f}", "-i", video, "-frames:v", "1",
                        f.name, "-y"], check=True)
        return np.asarray(Image.open(f.name).convert("L"), dtype=np.float32)

def eye_anchor(g, x0, x1, ya, yb):
    """darkest band row in [ya,yb) x [x0,x1); returns (y_centroid, x_centroid)."""
    sub = g[ya:yb, x0:x1]
    dark = (sub < 70)
    rows = dark.sum(1)
    thr = max(20, rows.max() * 0.6)
    idx = np.nonzero(rows >= thr)[0]
    if len(idx) == 0:
        idx = np.argsort(rows)[-8:]
    y = idx.mean() + ya
    colsum = dark[idx].sum(0)
    cx = colsum.argmax() + x0
    # refine x: mean of the two darkest column clusters is the nose bridge
    thr_c = colsum.max() * 0.5
    ci = np.nonzero(colsum >= thr_c)[0]
    cx = ci.mean() + x0
    return y, cx

def ring_median(crop, win=15, ring=25):
    from numpy.lib.stride_tricks import sliding_window_view
    pad = ring
    big = np.pad(crop, pad, mode="reflect")
    sw = sliding_window_view(big, (2 * ring + 1, 2 * ring + 1))
    med = np.median(sw, axis=(2, 3))
    return med  # same shape as crop

def detect(g, anchor_y, anchor_x, dy=(55, 195), dx=300,
           bright_min=170, ring_delta=28, win=9, min_area=2, max_area=90):
    y0, y1 = int(anchor_y + dy[0]), int(anchor_y + dy[1])
    x0, x1 = int(anchor_x - dx), int(anchor_x + dx)
    y0, x0 = max(0, y0), max(0, x0)
    y1, x1 = min(g.shape[0], y1), min(g.shape[1], x1)
    crop = g[y0:y1, x0:x1]
    med = ring_median(crop)
    mask = (crop > bright_min) & (crop - med >= ring_delta)
    ys, xs = np.nonzero(mask)
    if len(xs) < min_area:
        return []
    pts = np.stack([xs, ys], 1)
    out = []
    used = np.zeros(len(pts), bool)
    order = np.argsort(-crop[ys, xs])
    for i in order:
        if used[i]:
            continue
        d = np.abs(pts - pts[i]).max(1)
        m = (d <= 6) & ~used
        used |= m
        n = int(m.sum())
        if min_area <= n <= max_area:
            c = pts[m]
            out.append({
                "x": int(c[:, 0].mean() + x0), "y": int(c[:, 1].mean() + y0),
                "x0": int(c[:, 0].min() + x0), "x1": int(c[:, 0].max() + x0),
                "y0": int(c[:, 1].min() + y0), "y1": int(c[:, 1].max() + y0),
                "area": n, "peak": int(crop[c[:, 1], c[:, 0]].max()),
                "delta": float((crop[c[:, 1], c[:, 0]] - med[c[:, 1], c[:, 0]]).mean()),
            })
    return out

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--video", required=True)
    ap.add_argument("--fps", type=float, default=30.0)
    ap.add_argument("--start", type=float, default=0.0)
    ap.add_argument("--end", type=float, default=1e9)
    ap.add_argument("--step", type=int, default=15, help="frame stride")
    ap.add_argument("--out", required=True)
    ap.add_argument("--hits-png-dir", default=None)
    ap.add_argument("--max-pngs", type=int, default=40)
    ap.add_argument("--bright-min", type=int, default=170)
    ap.add_argument("--ring-delta", type=float, default=28.0)
    a = ap.parse_args()
    if a.hits_png_dir:
        os.makedirs(a.hits_png_dir, exist_ok=True)
    results, pngs = [], 0
    f0, f1 = int(a.start * a.fps), int(min(a.end, 1e8) * a.fps)
    for fi in range(f0, f1 + 1, a.step):
        t = fi / a.fps
        g = grab_frame(a.video, t)
        ay, ax = eye_anchor(g, 300, 1900, 900, 1200)
        bl = detect(g, ay, ax, bright_min=a.bright_min, ring_delta=a.ring_delta)
        results.append({"frame": fi, "t": round(t, 4), "eyeY": round(float(ay), 1),
                        "eyeX": int(ax), "blobs": bl})
        if bl and a.hits_png_dir and pngs < a.max_pngs:
            im = Image.fromarray(g.astype(np.uint8)).convert("RGB").crop(
                (max(0, ax - 320), int(ay) - 40, min(g.shape[1], ax + 320), int(ay) + 240))
            im = im.resize((im.width * 2, im.height * 2), Image.NEAREST)
            from PIL import ImageDraw
            d = ImageDraw.Draw(im)
            for b in bl:
                d.rectangle([2 * (b["x0"] - max(0, ax - 320) - 4), 2 * (b["y0"] - (int(ay) - 40)) - 4,
                             2 * (b["x1"] - max(0, ax - 320) + 4), 2 * (b["y1"] - (int(ay) - 40)) + 4],
                            outline=(0, 255, 0), width=2)
            im.save(os.path.join(a.hits_png_dir, f"hit-{fi:06d}-t{t:.2f}.png"))
            pngs += 1
        if fi % (a.step * 60) == 0:
            print(f"frame {fi} t={t:.1f}s blobs={len(bl)}", flush=True)
    json.dump(results, open(a.out, "w"))
    n = sum(1 for r in results if r["blobs"])
    print(f"DONE frames={len(results)} withblobs={n} pngs={pngs}")

if __name__ == "__main__":
    main()
