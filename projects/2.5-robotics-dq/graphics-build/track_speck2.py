#!/usr/bin/env python3
"""Track the nostril speck across the raw camera by template matching.

Decodes a gray crop around the nose once through an ffmpeg pipe, matches a
48x48 template taken at a verified seed frame with SAD search +-44 px,
propagating the previous position as the search center. Reports per-second
position + presence (peak minus local ring median) and writes review crops.

Usage:
  python3 track_speck2.py --video V --seed-t 1080 --seed-x 1046 --seed-y 1109 \
      --crop 840,960,420,320 --out ../transcript/speck-track.json \
      --review-dir ../outputs/_speck-review
"""
import argparse, json, os, subprocess, sys
import numpy as np
from PIL import Image

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--video", required=True)
    ap.add_argument("--seed-t", type=float, required=True)
    ap.add_argument("--seed-x", type=int, required=True)
    ap.add_argument("--seed-y", type=int, required=True)
    ap.add_argument("--crop", required=True, help="X,Y,W,H full-frame coords")
    ap.add_argument("--fps", type=float, default=30.0)
    ap.add_argument("--stride", type=int, default=30, help="track every N frames")
    ap.add_argument("--search", type=int, default=44)
    ap.add_argument("--out", required=True)
    ap.add_argument("--review-dir", default="")
    a = ap.parse_args()
    CX, CY, CW, CH = [int(v) for v in a.crop.split(",")]
    TW = TH = 48
    sx, sy = a.seed_x - CX, a.seed_y - CY
    if not (TW // 2 <= sx < CW - TW // 2 and TH // 2 <= sy < CH - TH // 2):
        sys.exit("seed outside crop")

    total = None
    # probe frame count
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0",
                        "-count_frames", "-show_entries", "stream=nb_read_frames",
                        "-of", "default=nw=1:nk=1", a.video], capture_output=True, text=True)
    total = int(r.stdout.strip())
    want = (total // a.stride) + 2
    cmd = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-i", a.video,
           "-vf", f"crop={CW}:{CH}:{CX}:{CY},format=gray,"
                  f"select='not(mod(n\\,{a.stride}))',setpts=N/FRAME_RATE/TB",
           "-f", "rawvideo", "-pix_fmt", "gray", "-"]
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    frame_bytes = CW * CH

    # read seed frame
    seed_idx = int(round(a.seed_t * a.fps / a.stride))
    # decode separately at exact seed time for the template
    seed = subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error",
                           "-ss", f"{a.seed_t:.6f}", "-i", a.video, "-frames:v", "1",
                           "-vf", f"crop={CW}:{CH}:{CX}:{CY},format=gray",
                           "-f", "rawvideo", "-pix_fmt", "gray", "-"],
                          capture_output=True).stdout
    if len(seed) != frame_bytes:
        sys.exit(f"seed frame decode wrong size {len(seed)}")
    seedg = np.frombuffer(seed, np.uint8).reshape(CH, CW).astype(np.float32)
    templ = seedg[sy - TH // 2: sy + TH // 2, sx - TW // 2: sx + TW // 2]

    from numpy.lib.stride_tricks import sliding_window_view
    def match(g, cx, cy):
        x0 = max(TW // 2, min(CW - TW // 2 - 1, cx)); y0 = max(TH // 2, min(CH - TH // 2 - 1, cy))
        xa = max(TW // 2, x0 - a.search); xb = min(CW - TW // 2 - 1, x0 + a.search)
        ya = max(TH // 2, y0 - a.search); yb = min(CH - TH // 2 - 1, y0 + a.search)
        win = sliding_window_view(g[ya - TH // 2: yb + TH // 2 + 1, xa - TW // 2: xb + TW // 2 + 1], (TH, TW))
        sad = np.abs(win - templ).mean(axis=(2, 3))
        iy, ix = np.unravel_index(sad.argmin(), sad.shape)
        fy, fx = ya + iy, xa + ix
        best = sad[iy, ix]
        med = np.median(win[iy, ix])
        peak = g[fy - TH // 2: fy + TH // 2, fx - TW // 2: fx + TW // 2].max()
        return fx, fy, float(best), float(peak - med)

    results = []
    pos = (sx, sy)
    buf = b""
    idx = 0
    if a.review_dir:
        os.makedirs(a.review_dir, exist_ok=True)
    while True:
        need = frame_bytes
        while len(buf) < need:
            chunk = p.stdout.read(need - len(buf))
            if not chunk:
                break
            buf += chunk
        if len(buf) < need:
            break
        g = np.frombuffer(buf[:need], np.uint8).reshape(CH, CW).astype(np.float32)
        buf = buf[need:]
        t = idx * a.stride / a.fps
        fx, fy, sad, contrast = match(g, *pos)
        good = sad < 14.0
        if good:
            pos = (fx, fy)
        results.append({"i": idx * a.stride, "t": round(t, 3),
                        "x": CX + pos[0], "y": CY + pos[1],
                        "sad": round(sad, 2), "contrast": round(contrast, 1),
                        "locked": bool(good)})
        if a.review_dir and idx % 60 == 0:
            rgb = subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error",
                                  "-ss", f"{t:.6f}", "-i", a.video, "-frames:v", "1",
                                  "-vf", f"crop=160:130:{CX + pos[0] - 80}:{CY + pos[1] - 50},scale=640:520:flags=neighbor",
                                  "-y", os.path.join(a.review_dir, f"trk-{idx * a.stride:06d}.png")],
                                 capture_output=True)
        if idx % 200 == 0:
            print(f"t={t:7.1f} ({CX + fx},{CY + fy}) sad={sad:.1f} contrast={contrast:.0f} locked={good}", flush=True)
        idx += 1
    p.wait()
    json.dump({"seed": [a.seed_x, a.seed_y, a.seed_t], "crop": [CX, CY, CW, CH],
               "stride": a.stride, "fps": a.fps, "frames": total, "track": results},
              open(a.out, "w"))
    locked = sum(1 for r in results if r["locked"])
    present = sum(1 for r in results if r["locked"] and r["contrast"] > 30)
    print(f"DONE samples={len(results)} locked={locked} present={present}")

if __name__ == "__main__":
    main()
