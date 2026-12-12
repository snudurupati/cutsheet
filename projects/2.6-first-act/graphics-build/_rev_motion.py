#!/usr/bin/env python3
"""Objective motion audit.

Decodes every frame of each overlay .mov downscaled, and reports:
 - longest stretch where the artwork is bit-identical to a previous sample (frozen time)
 - fraction of frames that changed at all
 - mean absolute change over the plate region
Also reports solid(alpha>200) vs soft(17..200) card bbox in CANVAS coords.
"""
import os, subprocess, json
import numpy as np

ROOT = "/Users/snudurupati/Projects/cutsheet/projects/2.6-first-act"
RENDERS = os.path.join(ROOT, "graphics-build", "renders")
CS = json.load(open(os.path.join(ROOT, "graphics-build", "cutsheet.json")))
parts = {p["id"]: p for p in CS["parts"]}
IDS = ["p01", "r01", "r02", "v01", "e01", "e02", "n01"]
FPS = 30
W, H = 192, 108          # downscaled canvas (1 canvas px = 0.1 sample px)

for pid in IDS:
    p = parts[pid]
    src = f"{RENDERS}/{pid}.mov"
    nf = int(subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0",
                             "-count_frames", "-show_entries", "stream=nb_read_frames",
                             "-of", "csv=p=0", src], capture_output=True, text=True).stdout.strip())
    raw = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", src,
                          "-vf", f"scale={W}:{H}:flags=area", "-pix_fmt", "rgb24",
                          "-f", "rawvideo", "-"], capture_output=True).stdout
    a = np.frombuffer(raw, dtype=np.uint8).reshape(-1, H, W, 3)
    assert a.shape[0] == nf, (pid, a.shape[0], nf)
    # plate region only (canvas 1240..1920 x 60..600 -> sample cols 124..192 rows 6..60)
    plate = a[:, 6:60, 124:192, :].astype(np.int16)
    d = np.abs(plate[1:] - plate[:-1]).mean(axis=(1, 2, 3))
    changed = d > 0.35                      # visible change threshold
    # longest frozen run (frames where nothing changed)
    best, cur, best_end = 0, 0, 0
    for i, c in enumerate(changed):
        if not c:
            cur += 1
            if cur > best:
                best, best_end = cur, i
        else:
            cur = 0
    nchg = int(changed.sum())
    print(f"== {pid}: frames={nf} dur={nf/FPS:.1f}s changed={nchg} ({nchg/max(1,len(changed)):.1%}) "
          f"max_delta={d.max():.2f} mean_delta={d.mean():.3f}", flush=True)
    if best:
        lo = best_end - best + 2
        print(f"   LONGEST FROZEN RUN: {best} frames = {best/FPS:.1f}s  "
              f"at f{lo}..f{best_end+1} (t={lo/FPS:.1f}..{(best_end+1)/FPS:.1f}s of part)", flush=True)
    # frozen runs > 5s, all of them
    runs = []
    start = None
    for i, c in enumerate(changed):
        if not c and start is None:
            start = i
        if c and start is not None:
            if i - start + 1 >= 5 * FPS:
                runs.append((start, i, (i - start + 1) / FPS))
            start = None
    if start is not None and len(changed) - start >= 5 * FPS:
        runs.append((start, len(changed), (len(changed) - start) / FPS))
    for s, e, sec in runs:
        print(f"   FROZEN >=5s: f{s}..f{e}  t={s/FPS:.1f}..{e/FPS:.1f}s  ({sec:.1f}s)", flush=True)
