#!/usr/bin/env python3
"""Track the nose tip flake by nose-region alignment and emit delogo spans.

The flake rides on the skin at a face-fixed position. Per frame (stride
frames): quarter-res mean-removed MAD match of a 140px nose template, +-64 px
around the last center (head motion between stride-3 frames is small); on
lock, the flake box = seed box + measured offset; presence gate = max minus
median inside the box. On unlock, hold the last position and mark unknown.

Then quantize box positions to a grid, merge runs, and emit per-segment
delogo chains keyed by cutsheet segment id, with enable=between(t,a,b) in
SEGMENT time (splice.py -ss makes segment t start at 0).

  python3 track_speck5.py --video V --cutsheet ../transcript/cutsheet-v5.json \
      --seed-t 300 --nose-c 1080,1080 --flake 1005,1042 \
      --out-json transcript/speck-track.json --out-filters graphics-build/flake-filters.json
"""
import argparse, json, os, subprocess, sys
import numpy as np
from numpy.lib.stride_tricks import sliding_window_view

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--video", required=True)
    ap.add_argument("--cutsheet", required=True)
    ap.add_argument("--seed-t", type=float, default=300.0)
    ap.add_argument("--nose-c", default="1080,1080")
    ap.add_argument("--flake", default="1005,1042")
    ap.add_argument("--bw", type=int, default=46); ap.add_argument("--bh", type=int, default=52)
    ap.add_argument("--crop", default="760,820,700,700")
    ap.add_argument("--stride", type=int, default=3)
    ap.add_argument("--fps", type=float, default=30.0)
    ap.add_argument("--tsize", type=int, default=140)
    ap.add_argument("--coarse", type=int, default=64)
    ap.add_argument("--lock", type=float, default=6.0)
    ap.add_argument("--present", type=float, default=30.0)
    ap.add_argument("--grid", type=int, default=12)
    ap.add_argument("--gap-merge", type=float, default=0.7)
    ap.add_argument("--min-span", type=float, default=0.1)
    ap.add_argument("--out-json", required=True)
    ap.add_argument("--out-filters", required=True)
    ap.add_argument("--review-dir", default="outputs/_speck-review5")
    ap.add_argument("--review-every", type=int, default=3000)
    a = ap.parse_args()
    CX, CY, CW, CH = [int(v) for v in a.crop.split(",")]
    NX, NY = [int(v) for v in a.nose_c.split(",")]
    FX, FY = [int(v) for v in a.flake.split(",")]
    T = a.tsize
    if T % 4 or CW % 4 or CH % 4:
        sys.exit("tsize/crop must be divisible by 4")

    def decode(t):
        out = subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error",
                              "-ss", f"{t:.6f}", "-i", a.video, "-frames:v", "1",
                              "-vf", f"crop={CW}:{CH}:{CX}:{CY},format=gray",
                              "-f", "rawvideo", "-pix_fmt", "gray", "-"],
                             capture_output=True).stdout
        if len(out) != CW * CH:
            sys.exit("seed decode wrong size")
        return np.frombuffer(out, np.uint8).reshape(CH, CW).astype(np.float32)

    seedg = decode(a.seed_t)
    cx0, cy0 = NX - CX, NY - CY            # nose center in crop coords
    templ = seedg[cy0 - T // 2: cy0 + T // 2, cx0 - T // 2: cx0 + T // 2]
    if templ.shape != (T, T) or templ.std() < 10:
        sys.exit(f"template degenerate {templ.shape} std={templ.std():.1f}")
    t4 = templ[::4, ::4]; th = t4.shape[0]; tm = t4.mean()

    def match(q, qcx, qcy):
        ya = max(th // 2, qcy - a.coarse // 4); yb = min(q.shape[0] - th // 2 - 1, qcy + a.coarse // 4)
        xa = max(th // 2, qcx - a.coarse // 4); xb = min(q.shape[1] - th // 2 - 1, qcx + a.coarse // 4)
        win = sliding_window_view(q[ya - th // 2: yb + th // 2 + 1, xa - th // 2: xb + th // 2 + 1], (th, th))
        s = np.abs(win - win.mean(axis=(2, 3), keepdims=True) - (t4 - tm)).mean(axis=(2, 3))
        iy, ix = np.unravel_index(s.argmin(), s.shape)
        return (ya + iy), (xa + ix), float(s[iy, ix])

    p = subprocess.Popen(["ffmpeg", "-hide_banner", "-loglevel", "error", "-i", a.video,
                          "-vf", f"crop={CW}:{CH}:{CX}:{CY},format=gray,"
                                 f"select='not(mod(n\\,{a.stride}))',setpts=N/FRAME_RATE/TB",
                          "-f", "rawvideo", "-pix_fmt", "gray", "-"],
                         stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    os.makedirs(a.review_dir, exist_ok=True)
    fb = CW * CH
    qcx, qcy = (cx0) // 4, (cy0) // 4     # last center in quarter coords (window-arg space)
    last_dx, last_dy = 0, 0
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
        q = g[::4, ::4]
        qc_x, qc_y, mad = match(q, qcx, qcy)
        ok = mad < a.lock
        if ok:
            qcx, qcy = qc_x, qc_y
        dx, dy = (qcx * 4) - cx0, (qcy * 4) - cy0
        if ok:
            last_dx, last_dy = dx, dy
        else:
            dx, dy = last_dx, last_dy
        bx = FX + dx - a.bw // 2
        by = FY + dy - a.bh // 2
        inside = 0 <= bx and bx + a.bw <= CW and 0 <= by and by + a.bh <= CH
        contrast = -1.0
        if inside:
            patch = g[by:by + a.bh, bx:bx + a.bw]
            contrast = float(patch.max() - np.median(patch))
        present = bool(ok and inside and contrast >= a.present)
        results.append({"i": idx * a.stride, "t": round(idx * a.stride / a.fps, 4),
                        "bx": int(bx + CX), "by": int(by + CY),
                        "mad": round(mad, 2), "ok": bool(ok), "in": bool(inside),
                        "contrast": round(contrast, 1), "present": present})
        if idx % max(1, a.review_every // a.stride) == 0:
            from PIL import Image, ImageDraw
            im = Image.fromarray(g.astype(np.uint8)).convert("RGB")
            x0c, y0c = max(0, bx - 80), max(0, by - 80)
            x1c, y1c = min(CW, bx + a.bw + 80), min(CH, by + a.bh + 80)
            if x1c > x0c and y1c > y0c:
                c = im.crop((x0c, y0c, x1c, y1c))
                c = c.resize((c.width * 3, c.height * 3), Image.LANCZOS)
                d = ImageDraw.Draw(c)
                d.rectangle([3 * (bx - x0c), 3 * (by - y0c), 3 * (bx + a.bw - x0c), 3 * (by + a.bh - y0c)],
                            outline=(0, 255, 0) if present else (255, 60, 0), width=2)
                c.save(os.path.join(a.review_dir, f"r-{idx * a.stride:06d}-t{results[-1]['t']:.1f}-c{int(contrast)}.png"))
        if idx % (1200 // a.stride) == 0:
            print(f"t={results[-1]['t']:7.1f} dx={dx:+4d} dy={dy:+4d} mad={mad:5.1f} c={contrast:5.1f} present={present}", flush=True)
        idx += 1
    p.wait()
    json.dump({"seed": [a.seed_t, FX, FY, NX, NY], "bw": a.bw, "bh": a.bh,
               "stride": a.stride, "fps": a.fps, "samples": results}, open(a.out_json, "w"))
    n = len(results)
    print(f"DONE samples={n} ok={sum(r['ok'] for r in results)} present={sum(r['present'] for r in results)}")

    # ------------------------------------------------------------- spans ---
    present = [r for r in results if r["present"]]
    if not present:
        sys.exit("no present samples; nothing to build")
    spans = []
    cur = None
    for r in present:
        key = (r["bx"] // a.grid, r["by"] // a.grid)
        if cur and key == cur["key"] and r["t"] - cur["t1"] <= a.gap_merge + a.stride / a.fps:
            cur["t1"] = r["t"]
            cur["reps"].append(r)
        else:
            if cur:
                spans.append(cur)
            cur = {"key": key, "t0": r["t"], "t1": r["t"], "reps": [r]}
    if cur:
        spans.append(cur)
    spans = [s for s in spans if s["t1"] - s["t0"] + a.stride / a.fps >= a.min_span]
    # position for each span: median of sample boxes inside the grid cell
    for s in spans:
        xs = [r["bx"] for r in s["reps"]]
        ys = [r["by"] for r in s["reps"]]
        s["x"] = int(np.median(xs)); s["y"] = int(np.median(ys))
        del s["reps"]
    print(f"spans={len(spans)}; longest={max((s['t1'] - s['t0'] for s in spans)):.1f}s total_on={sum(s['t1'] - s['t0'] for s in spans):.0f}s")
    json.dump({"bw": a.bw, "bh": a.bh, "spans": spans}, open(a.out_filters + ".spans", "w"))

    # ------------------------------------------------ per-segment chains ---
    cs = json.load(open(a.cutsheet))
    fps = cs["fps"]
    segs = {s["id"]: (s["startFrame"] / fps, s["endFrame"] / fps)
            for s in cs["segments"] if s.get("keep", True)}
    chains = {}
    for sid, (s0, s1) in segs.items():
        parts = []
        for sp in spans:
            a0, a1 = max(sp["t0"], s0), min(sp["t1"], s1)
            if a1 <= a0:
                continue
            parts.append(f"delogo=x={sp['x']}:y={sp['y']}:w={a.bw}:h={a.bh}:"
                         f"enable='between(t,{a0 - s0:.4f},{a1 - s0:.4f})'")
        chains[sid] = ",".join(parts)
    json.dump({"_doc": "per-segment delogo chains in segment-local time for the nostril flake; "
                       "positions from nose-region tracking off the raw camera",
               "source": a.out_json, "cutsheet": a.cutsheet, "bw": a.bw, "bh": a.bh,
               "segments": chains}, open(a.out_filters, "w"), indent=1)
    nz = sum(1 for v in chains.values() if v)
    print(f"wrote {a.out_filters} ({nz} segments touched of {len(chains)})")

if __name__ == "__main__":
    main()
