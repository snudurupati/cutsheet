#!/usr/bin/env python3
"""Track the nostril flake by nose-region alignment (face-relative, not image-fixed).

The flake rides on the skin: it sits at a face-fixed position while the head
moves a couple hundred px through the take. So: match a large structured
template of the nose region (nostril voids and tip edges = strong signal)
against each frame; the flake box is the seed position + measured alignment
offset. Coarse pass at quarter res over the whole search crop, refine at full
res +-24 px. Score = mean absolute difference after per-patch mean removal
(no std division: skin std is small and it detonates normalized scores).

  python3 track_speck4.py --video V --seed-t 300 --nose-c 1080,1080 --tside 240 \
      --flake 1005,1040 --fbox 40,46 --crop 700,800,800,700 --stride 3 \
      --out transcript/speck-track.json --review-dir outputs/_speck-review4
"""
import argparse, json, os, subprocess, sys
import numpy as np
from numpy.lib.stride_tricks import sliding_window_view

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--video", required=True)
    ap.add_argument("--seed-t", type=float, required=True)
    ap.add_argument("--nose-c", required=True, help="nose template center X,Y at seed time")
    ap.add_argument("--tside", type=int, default=240)
    ap.add_argument("--flake", required=True, help="flake center X,Y at seed time")
    ap.add_argument("--fbox", default="40,46", help="delogo box w,h around flake center")
    ap.add_argument("--crop", required=True, help="search crop X,Y,W,H (must contain all head positions)")
    ap.add_argument("--stride", type=int, default=3)
    ap.add_argument("--fps", type=float, default=30.0)
    ap.add_argument("--match-max", type=float, default=14.0, help="mean-abs-diff above this = not visible/reliable")
    ap.add_argument("--out", required=True)
    ap.add_argument("--review-dir", default="")
    ap.add_argument("--review-every", type=int, default=1500)
    a = ap.parse_args()
    CX, CY, CW, CH = [int(v) for v in a.crop.split(",")]
    NX, NY = [int(v) for v in a.nose_c.split(",")]
    FX, FY = [int(v) for v in a.flake.split(",")]
    BW, BH = [int(v) for v in a.fbox.split(",")]
    T = a.tside
    if T % 4:
        sys.exit("tside must be divisible by 4")
    tx0, ty0 = NX - CX - T // 2, NY - CY - T // 2   # template within crop coords at seed
    fox, foy = FX - CX, FY - CY                     # flake center within crop coords

    out = subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error",
                          "-ss", f"{a.seed_t:.6f}", "-i", a.video, "-frames:v", "1",
                          "-vf", f"crop={CW}:{CH}:{CX}:{CY},format=gray",
                          "-f", "rawvideo", "-pix_fmt", "gray", "-"],
                         capture_output=True).stdout
    if len(out) != CW * CH:
        sys.exit("seed decode wrong size")
    seedg = np.frombuffer(out, np.uint8).reshape(CH, CW).astype(np.float32)
    templ = seedg[ty0:ty0 + T, tx0:tx0 + T]
    if templ.shape != (T, T) or templ.std() < 12:
        sys.exit(f"template degenerate shape={templ.shape} std={templ.std():.1f}: re-pick --nose-c")
    tm = templ.mean()

    def match(g, cx, cy):
        # coarse at quarter res
        h, t4 = g[::4, ::4], templ[::4, ::4]
        t4h = t4.shape[0]
        tside_h = T // 4
        ya = max(tside_h // 2, (cy // 4) - 70); yb = min(h.shape[0] - tside_h // 2 - 1, (cy // 4) + 70)
        xa = max(tside_h // 2, (cx // 4) - 70); xb = min(h.shape[1] - tside_h // 2 - 1, (cx // 4) + 70)
        win = sliding_window_view(h[ya - tside_h // 2: yb + tside_h // 2 + 1, xa - tside_h // 2: xb + tside_h // 2 + 1], (tside_h, tside_h))
        s = np.abs(win - win.mean(axis=(2, 3), keepdims=True) - (t4 - tm)).mean(axis=(2, 3))
        iy, ix = np.unravel_index(s.argmin(), s.shape)
        fy, fx = (ya + iy) * 4, (xa + ix) * 4
        # refine full res +-24
        R = 24
        ya = max(T // 2, fy - R); yb = min(CH - T // 2 - 1, fy + R)
        xa = max(T // 2, fx - R); xb = min(CW - T // 2 - 1, fx + R)
        win = sliding_window_view(g[ya - T // 2: yb + T // 2 + 1, xa - T // 2: xb + T // 2 + 1], (T, T))
        s = np.abs(win - win.mean(axis=(2, 3), keepdims=True) - (templ - tm)).mean(axis=(2, 3))
        iy, ix = np.unravel_index(s.argmin(), s.shape)
        fy, fx = ya + iy, xa + ix
        return fx, fy, float(s[iy, ix])

    p = subprocess.Popen(["ffmpeg", "-hide_banner", "-loglevel", "error", "-i", a.video,
                          "-vf", f"crop={CW}:{CH}:{CX}:{CY},format=gray,"
                                 f"select='not(mod(n\\,{a.stride}))',setpts=N/FRAME_RATE/TB",
                          "-f", "rawvideo", "-pix_fmt", "gray", "-"],
                         stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    if a.review_dir:
        os.makedirs(a.review_dir, exist_ok=True)
    fb = CW * CH
    pos = (tx0, ty0)
    results, buf, idx = [], b"", 0
    while True:
        while len(buf) < fb:
            chunk = p.stdout.read(fb - len(buf))
            if not chunk:
                break
            buf += chunk
        if len(buf) < fb:
            break
        g = np.frombuffer(buf[:fb], np.uint8).reshape(CH, CW).astype(np.float32)
        buf = buf[fb:]
        t = idx * a.stride / a.fps
        fx, fy, mad = match(g, *pos)
        ok = mad < a.match_max
        if ok:
            pos = (fx, fy)
        bx, by = FX + (pos[0] - tx0) - BW // 2, FY + (pos[1] - ty0) - BH // 2
        inside = 0 <= bx and bx + BW <= CW and 0 <= by and by + BH <= CH
        contrast = -1.0
        if inside:
            patch = g[by:by + BH, bx:bx + BW]
            contrast = float(patch.max() - np.median(patch))
        results.append({"i": idx * a.stride, "t": round(t, 3),
                        "dx": int(pos[0] - tx0), "dy": int(pos[1] - ty0),
                        "mad": round(mad, 2), "ok": bool(ok), "in": bool(inside),
                        "contrast": round(contrast, 1),
                        "bx": int(bx), "by": int(by)})
        if a.review_dir and idx % max(1, a.review_every // a.stride) == 0:
            from PIL import Image, ImageDraw
            im = Image.fromarray((g * 1.0).astype(np.uint8)).convert("RGB")
            bx, by = results[-1]["bx"], results[-1]["by"]
            cx0, cy0 = max(0, bx - 90), max(0, by - 90)
            cx1, cy1 = min(CW, max(cx0 + 10, bx + BW + 90)), min(CH, max(cy0 + 10, by + BH + 90))
            if cx1 <= cx0 or cy1 <= cy0:
                idx += 1
                continue
            c = im.crop((cx0, cy0, cx1, cy1))
            c = c.resize((c.width * 3, c.height * 3), Image.LANCZOS)
            d = ImageDraw.Draw(c)
            d.rectangle([3 * (bx - cx0), 3 * (by - cy0), 3 * (bx + BW - cx0), 3 * (by + BH - cy0)],
                        outline=(0, 255, 0) if ok else (255, 0, 0), width=2)
            c.save(os.path.join(a.review_dir, f"n-{idx * a.stride:06d}-t{t:.1f}-mad{mad:.0f}.png"))
        if idx % (900 // a.stride) == 0:
            print(f"t={t:7.1f} dx={pos[0] - tx0:+4d} dy={pos[1] - ty0:+4d} mad={mad:5.1f} ok={ok}", flush=True)
        idx += 1
    p.wait()
    json.dump({"seed": [a.seed_t, FX, FY, NX, NY], "crop": [CX, CY, CW, CH],
               "bw": BW, "bh": BH, "stride": a.stride, "fps": a.fps, "matchMax": a.match_max,
               "samples": results}, open(a.out, "w"))
    n = len(results); ok = sum(1 for r in results if r["ok"])
    print(f"DONE samples={n} ok={ok} ({100 * ok / max(n, 1):.0f}%)")

if __name__ == "__main__":
    main()
