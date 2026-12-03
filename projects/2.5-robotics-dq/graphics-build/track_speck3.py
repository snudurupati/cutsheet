#!/usr/bin/env python3
"""Track the nostril flake through the whole take and emit a per-frame box.

Seed template at a verified time; per frame: coarse match on a half-res crop
(+/- COARSE px around last position), refine at full res (+/- 20), score with
zero-mean normalized SAD; EMA template refresh every REFRESH frames while
locked. Presence = current template peak minus its local median, used to gate
delogo to frames where the flake is actually visible.

  python3 track_speck3.py --video V --seed-t 300 --seed-x 1005 --seed-y 1042 \
      --crop 760,880,640,440 --stride 2 --out transcript/speck-track.json \
      --review-dir outputs/_speck-review --review-every 600
"""
import argparse, json, os, subprocess, sys
import numpy as np
from numpy.lib.stride_tricks import sliding_window_view

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--video", required=True)
    ap.add_argument("--seed-t", type=float, required=True)
    ap.add_argument("--seed-x", type=int, required=True)
    ap.add_argument("--seed-y", type=int, required=True)
    ap.add_argument("--crop", required=True, help="X,Y,W,H full-frame coords")
    ap.add_argument("--tw", type=int, default=30); ap.add_argument("--th", type=int, default=36)
    ap.add_argument("--stride", type=int, default=2)
    ap.add_argument("--coarse", type=int, default=120)
    ap.add_argument("--fine", type=int, default=20)
    ap.add_argument("--fps", type=float, default=30.0)
    ap.add_argument("--out", required=True)
    ap.add_argument("--review-dir", default="")
    ap.add_argument("--review-every", type=int, default=600)
    ap.add_argument("--lock-th", type=float, default=0.28, help="znsad below this = locked")
    a = ap.parse_args()
    CX, CY, CW, CH = [int(v) for v in a.crop.split(",")]
    TW, TH = a.tw, a.th
    sx, sy = a.seed_x - CX, a.seed_y - CY

    def decode_at(t):
        out = subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error",
                              "-ss", f"{t:.6f}", "-i", a.video, "-frames:v", "1",
                              "-vf", f"crop={CW}:{CH}:{CX}:{CY},format=gray",
                              "-f", "rawvideo", "-pix_fmt", "gray", "-"],
                             capture_output=True).stdout
        if len(out) != CW * CH:
            sys.exit("seed decode wrong size")
        return np.frombuffer(out, np.uint8).reshape(CH, CW).astype(np.float32)

    seedg = decode_at(a.seed_t)
    templ = seedg[sy - TH // 2: sy + TH // 2, sx - TW // 2: sx + TW // 2]

    def znsad_planes(win, tp):
        wm = win.mean(axis=(2, 3), keepdims=True)
        ws = win.std(axis=(2, 3), keepdims=True) + 1e-3
        tm = tp.mean(); ts = tp.std() + 1e-3
        return np.abs((win - wm) / ws - (tp - tm) / ts).mean(axis=(2, 3))

    def match(g, cx, cy, templ):
        # coarse at half res
        h = g[::2, ::2]
        t2 = templ[::2, ::2]
        th2, tw2 = t2.shape
        hcy, hcx = cy // 2, cx // 2
        ya = max(th2 // 2, hcy - a.coarse // 2); yb = min(h.shape[0] - th2 // 2 - 1, hcy + a.coarse // 2)
        xa = max(tw2 // 2, hcx - a.coarse // 2); xb = min(h.shape[1] - tw2 // 2 - 1, hcx + a.coarse // 2)
        win = sliding_window_view(h[ya - th2 // 2: yb + th2 // 2 + 1, xa - tw2 // 2: xb + tw2 // 2 + 1], (th2, tw2))
        s = znsad_planes(win, t2)
        iy, ix = np.unravel_index(s.argmin(), s.shape)
        fy, fx = (ya + iy) * 2, (xa + ix) * 2
        # refine full res
        ya = max(TH // 2, fy - a.fine); yb = min(CH - TH // 2 - 1, fy + a.fine)
        xa = max(TW // 2, fx - a.fine); xb = min(CW - TW // 2 - 1, fx + a.fine)
        win = sliding_window_view(g[ya - TH // 2: yb + TH // 2 + 1, xa - TW // 2: xb + TW // 2 + 1], (TH, TW))
        s = znsad_planes(win, templ)
        iy, ix = np.unravel_index(s.argmin(), s.shape)
        fy, fx = ya + iy, xa + ix
        patch = win[iy, ix]
        score = float(s[iy, ix])
        contrast = float(patch.max() - np.median(patch))
        return fx, fy, score, contrast

    p = subprocess.Popen(["ffmpeg", "-hide_banner", "-loglevel", "error", "-i", a.video,
                          "-vf", f"crop={CW}:{CH}:{CX}:{CY},format=gray,"
                                 f"select='not(mod(n\\,{a.stride}))',setpts=N/FRAME_RATE/TB",
                          "-f", "rawvideo", "-pix_fmt", "gray", "-"],
                         stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    if a.review_dir:
        os.makedirs(a.review_dir, exist_ok=True)
    frame_bytes = CW * CH
    results, buf, idx = [], b"", 0
    pos = (sx, sy)
    ema, ema_n = templ.copy(), 1
    while True:
        while len(buf) < frame_bytes:
            chunk = p.stdout.read(frame_bytes - len(buf))
            if not chunk:
                break
            buf += chunk
        if len(buf) < frame_bytes:
            break
        g = np.frombuffer(buf[:frame_bytes], np.uint8).reshape(CH, CW).astype(np.float32)
        buf = buf[frame_bytes:]
        t = idx * a.stride / a.fps
        fx, fy, score, contrast = match(g, *pos, ema)
        locked = score < a.lock_th
        if locked:
            pos = (fx, fy)
            if idx % 30 == 0:
                cur = g[fy - TH // 2: fy + TH // 2, fx - TW // 2: fx + TW // 2]
                ema = (ema * ema_n + cur) / (ema_n + 1); ema_n += 1
        results.append({"i": idx * a.stride, "t": round(t, 3),
                        "x": CX + int(round(pos[0] - TW / 2)), "y": CY + int(round(pos[1] - TH / 2)),
                        "score": round(score, 3), "contrast": round(contrast, 1), "locked": bool(locked)})
        if a.review_dir and idx % (a.review_every // a.stride) == 0:
            from PIL import Image, ImageDraw
            base = Image.fromarray(g.astype(np.uint8)).convert("RGB")
            x0, y0 = pos[0] - TW // 2, pos[1] - TH // 2
            c = base.crop((max(0, x0 - 40), max(0, y0 - 40), min(CW, x0 + TW + 40), min(CH, y0 + TH + 40)))
            c = c.resize((c.width * 4, c.height * 4), Image.LANCZOS)
            d = ImageDraw.Draw(c)
            ox, oy = max(0, x0 - 40), max(0, y0 - 40)
            d.rectangle([4 * (x0 - ox), 4 * (y0 - oy), 4 * (x0 + TW - ox), 4 * (y0 + TH - oy)],
                        outline=(0, 255, 0) if locked else (255, 0, 0), width=2)
            c.save(os.path.join(a.review_dir, f"s-{idx * a.stride:06d}-t{t:.2f}.png"))
        if idx % (600 // a.stride) == 0:
            print(f"t={t:7.1f} ({CX + fx},{CY + fy}) znsad={score:.2f} contrast={contrast:.0f} locked={locked}", flush=True)
        idx += 1
    p.wait()
    json.dump({"seed": [a.seed_x, a.seed_y, a.seed_t], "crop": [CX, CY, CW, CH],
               "tw": TW, "th": TH, "stride": a.stride, "fps": a.fps, "samples": results},
              open(a.out, "w"))
    n = len(results); lk = sum(1 for r in results if r["locked"])
    pr = sum(1 for r in results if r["locked"] and r["contrast"] > 35)
    print(f"DONE samples={n} locked={lk} ({100 * lk / max(n,1):.0f}%) present={pr} ({100 * pr / max(n,1):.0f}%)")

if __name__ == "__main__":
    main()
