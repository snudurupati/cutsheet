#!/usr/bin/env python3
"""Track the nose flake (nose template, local-then-global MAD search); emit delogo spans + chains.

Per sampled frame (stride frames), a hybrid search keeps lock through head turns:
  1. local quarter-res MAD search +-56 crop px around the held position (the
     head moves <= ~10 px/frame, so the nose never leaves this window between
     stride-2 samples); accept at mad4 < 11;
  2. else global eighth-res + quarter refine; accept only within 64 px of the
     held position (motion gate) at mad4 < 11; a soft local accept up to mad4
     14 inside the gate covers fast turns where the nose shape deforms;
  3. else hold the box (present can still ride the hold for maxhold seconds).
Present: the box must be inside, recently locked (or inside a short hold) and
carry a bright blob (contrast gate). Locked frames use a low contrast bar (a
shadowed flake must never leak); held frames a high one (a stale box must not
smear). A flake-template classifier was tried and dropped: it cannot separate
the crystalline flake from codec-blurred sheen.

Spans: consecutive present samples in the same grid cell, merged across
<= gap-merge seconds. Chains are per cutsheet segment in segment-local time
(splice.py -ss restarts t at 0 per part). --from-samples replays the gate and
span build from stored sample fields, so thresholds sweep in seconds.

  python3 track_speck7.py --video V --cutsheet transcript/cutsheet-v6.json \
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
    ap.add_argument("--crop", default="700,800,800,704")
    ap.add_argument("--stride", type=int, default=2)
    ap.add_argument("--fps", type=float, default=30.0)
    ap.add_argument("--tsize", type=int, default=136)
    ap.add_argument("--lock4", type=float, default=11.0, help="mad4 below this = locked")
    ap.add_argument("--soft4", type=float, default=14.0, help="soft local accept ceiling")
    ap.add_argument("--gate", type=float, default=64.0, help="motion gate, crop px per sample")
    ap.add_argument("--local", type=float, default=56.0, help="local search radius, crop px")
    ap.add_argument("--present", type=float, default=26.0, help="contrast bar on held frames")
    ap.add_argument("--present-locked", type=float, default=16.0, help="contrast bar on locked frames")
    ap.add_argument("--maxhold", type=float, default=0.6, help="seconds a held box may still present")
    ap.add_argument("--grid", type=int, default=12)
    ap.add_argument("--gap-merge", type=float, default=0.5)
    ap.add_argument("--min-span", type=float, default=0.1)
    ap.add_argument("--out-json", required=True)
    ap.add_argument("--out-filters", required=True)
    ap.add_argument("--review-dir", default="outputs/_speck-review7")
    ap.add_argument("--review-every", type=int, default=3000)
    ap.add_argument("--from-samples", default="", help="skip tracking; rebuild spans from this samples json")
    a = ap.parse_args()
    CX, CY, CW, CH = [int(v) for v in a.crop.split(",")]
    if CW % 8 or CH % 8 or a.tsize % 8:
        sys.exit("crop/tsize must be divisible by 8")
    NX, NY = [int(v) for v in a.nose_c.split(",")]
    FX, FY = [int(v) for v in a.flake.split(",")]
    T = a.tsize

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
    cx0, cy0 = NX - CX, NY - CY
    templ = seedg[cy0 - T // 2: cy0 + T // 2, cx0 - T // 2: cx0 + T // 2]
    if templ.shape != (T, T) or templ.std() < 10:
        sys.exit(f"nose template degenerate {templ.shape} std={templ.std():.1f}")
    t8 = templ[::8, ::8]; m8 = t8.shape[0]; e8 = t8.mean()
    t4 = templ[::4, ::4]; m4 = t4.shape[0]; e4 = t4.mean()

    def refine2(g, cyq, cxq):
        q4 = g[::4, ::4]
        ya4 = max(m4 // 2, (cyq - 16) // 4); yb4 = min(q4.shape[0] - m4 // 2 - 1, (cyq + 16) // 4)
        xa4 = max(m4 // 2, (cxq - 16) // 4); xb4 = min(q4.shape[1] - m4 // 2 - 1, (cxq + 16) // 4)
        win = sliding_window_view(q4[ya4 - m4 // 2: yb4 + m4 // 2 + 1, xa4 - m4 // 2: xb4 + m4 // 2 + 1], (m4, m4))
        s4 = np.abs(win - win.mean(axis=(2, 3), keepdims=True) - (t4 - e4)).mean(axis=(2, 3))
        iy4, ix4 = np.unravel_index(s4.argmin(), s4.shape)
        return (ya4 + iy4) * 4 + m4 * 2, (xa4 + ix4) * 4 + m4 * 2, float(s4[iy4, ix4])

    # match() calls refine2; keep one path
    def match2(g):
        q8 = g[::8, ::8]
        ya, yb = m8 // 2, q8.shape[0] - m8 // 2 - 1
        xa, xb = m8 // 2, q8.shape[1] - m8 // 2 - 1
        win8 = sliding_window_view(q8[ya - m8 // 2: yb + m8 // 2 + 1, xa - m8 // 2: xb + m8 // 2 + 1], (m8, m8))
        s8 = np.abs(win8 - win8.mean(axis=(2, 3), keepdims=True) - (t8 - e8)).mean(axis=(2, 3))
        iy, ix = np.unravel_index(s8.argmin(), s8.shape)
        mad8 = float(s8[iy, ix])
        cyf, cxf, mad4 = refine2(g, (ya + iy) * 8, (xa + ix) * 8)
        return cyf, cxf, mad8, mad4

    def match_local(g, hdx, hdy):
        """quarter-res local search +-a.local around the held nose center."""
        q4 = g[::4, ::4]
        hx, hy = cx0 + hdx, cy0 + hdy          # crop px
        # clamp so the m4 window always fits, even after a wild hold
        hx = min(max(hx, m4 * 2), (q4.shape[1] - m4 - 1) * 4)
        hy = min(max(hy, m4 * 2), (q4.shape[0] - m4 - 1) * 4)
        R = int(a.local)
        ya = max(m4 // 2, int(hy - R) // 4); yb = min(q4.shape[0] - m4 // 2 - 1, int(hy + R) // 4)
        xa = max(m4 // 2, int(hx - R) // 4); xb = min(q4.shape[1] - m4 // 2 - 1, int(hx + R) // 4)
        win = sliding_window_view(q4[ya - m4 // 2: yb + m4 // 2 + 1, xa - m4 // 2: xb + m4 // 2 + 1], (m4, m4))
        s4 = np.abs(win - win.mean(axis=(2, 3), keepdims=True) - (t4 - e4)).mean(axis=(2, 3))
        iy4, ix4 = np.unravel_index(s4.argmin(), s4.shape)
        return (ya + iy4) * 4 + m4 * 2, (xa + ix4) * 4 + m4 * 2, float(s4[iy4, ix4])

    # ---- gate: sample fields -> chosen box + present (replayable) ----------
    def decide(r, a):
        locked = r.get("locked", r["mad4"] < a.lock4)
        held_age = r.get("held", 9.9)
        # stored boxes were centered for the seed bw/bh; recenter for the run's
        cxo, cyo = r["bx"] + r.get("sw", 46) // 2, r["by"] + r.get("sh", 52) // 2
        x, y = cxo - a.bw // 2, cyo - a.bh // 2
        inside = r["in"] and 0 <= x and x + a.bw <= CW and 0 <= y and y + a.bh <= CH
        if not inside:
            return (x, y), False
        if locked:
            return (x, y), r["contrast"] >= a.present_locked
        if held_age <= a.maxhold:
            return (x, y), r["contrast"] >= a.present
        return (x, y), False

    def emit(results, cs_path):
        present_list = []
        for r in results:
            box, pres = decide(r, a)
            r["present"] = pres
            r["px"], r["py"] = box
            if pres:
                present_list.append((r["t"], box))
        if not present_list:
            sys.exit("no present samples; nothing to build")
        spans, cur = [], None
        for t, (bx, by) in present_list:
            key = (bx // a.grid, by // a.grid)
            if cur and key == cur["key"] and t - cur["t1"] <= a.gap_merge + a.stride / a.fps:
                cur["t1"] = t; cur["reps"].append((bx, by))
            else:
                if cur:
                    spans.append(cur)
                cur = {"key": key, "t0": t, "t1": t, "reps": [(bx, by)]}
        if cur:
            spans.append(cur)
        spans = [s for s in spans if s["t1"] - s["t0"] + a.stride / a.fps >= a.min_span]
        for s in spans:
            s["t0"] = round(max(0.0, s["t0"] - a.stride / a.fps), 4)   # pad: a flake entering
            s["t1"] = round(s["t1"] + a.stride / a.fps, 4)              # between samples is covered
            s["x"] = int(np.median([p[0] for p in s["reps"]])) + CX     # delogo wants full-frame
            s["y"] = int(np.median([p[1] for p in s["reps"]])) + CY
            del s["reps"], s["key"]
        cov = sum(s["t1"] - s["t0"] for s in spans)
        print(f"spans={len(spans)} longest={max((s['t1'] - s['t0'] for s in spans)):.1f}s "
              f"total_on={cov:.0f}s ({cov / (results[-1]['t'] + a.stride / a.fps) * 100:.0f}% of video)")
        json.dump({"bw": a.bw, "bh": a.bh, "spans": spans}, open(a.out_filters + ".spans", "w"))

        cs = json.load(open(cs_path))
        fps = cs["fps"]
        if sum(1 for s in cs["segments"] if s.get("keep", True)) == 0:
            sys.exit("cutsheet has no kept segments")
        segs = {s["id"]: (s["startFrame"] / fps, s["endFrame"] / fps)
                for s in cs["segments"] if s.get("keep", True)}
        chains = {}
        for sid, (s0, s1) in segs.items():
            parts = []
            for sp in spans:
                a0, a1 = max(sp["t0"], s0), min(sp["t1"], s1)
                if a1 - a0 >= 1.0 / fps:
                    parts.append(f"delogo=x={sp['x']}:y={sp['y']}:w={a.bw}:h={a.bh}:"
                                 f"enable='between(t,{a0 - s0:.4f},{a1 - s0:.4f})'")
            chains[sid] = ",".join(parts)
        json.dump({"_doc": "per-segment delogo chains in segment-local time for the nose flake; "
                           "positions from the hybrid nose tracker (track_speck7.py)",
                   "source": a.out_json, "cutsheet": cs_path,
                   "cutsheetTotalFrames": cs["totalFrames"], "fps": fps,
                   "bw": a.bw, "bh": a.bh,
                   "segments": chains}, open(a.out_filters, "w"), indent=1)
        print(f"wrote {a.out_filters} ({sum(1 for v in chains.values() if v)} segments touched of {len(chains)})")

    if a.from_samples:
        d = json.load(open(a.from_samples))
        if d.get("stride") != a.stride or d.get("fps") != a.fps:
            sys.exit("samples stride/fps disagree with args")
        emit(d["samples"], a.cutsheet)
        return

    p = subprocess.Popen(["ffmpeg", "-hide_banner", "-loglevel", "error", "-i", a.video,
                          "-vf", f"crop={CW}:{CH}:{CX}:{CY},format=gray,"
                                 f"select='not(mod(n\\,{a.stride}))',setpts=N/FRAME_RATE/TB",
                          "-f", "rawvideo", "-pix_fmt", "gray", "-"],
                         stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    os.makedirs(a.review_dir, exist_ok=True)
    fb = CW * CH
    hdx, hdy = 0, 0
    last_ok_i = -10 ** 9
    prev_g = None        # last global candidate (dx, dy) for the repeat gate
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
        ly, lx, mad4L = match_local(g, hdx, hdy)
        locked, mad8, mad4 = False, 999.0, mad4L
        dxl, dyl = lx - cx0, ly - cy0
        if mad4L < a.lock4 and max(abs(dxl - hdx), abs(dyl - hdy)) <= a.gate:
            locked, hdx, hdy = True, dxl, dyl
        else:
            cyf, cxf, mad8, mad4 = match2(g)
            dxG, dyG = cxf - cx0, cyf - cy0
            moved = max(abs(dxG - hdx), abs(dyG - hdy))
            if mad4 < a.lock4 and moved <= a.gate:
                locked, hdx, hdy = True, dxG, dyG
            elif mad4L < a.soft4 and max(abs(dxl - hdx), abs(dyl - hdy)) <= a.gate:
                locked, hdx, hdy = True, dxl, dyl
            elif mad4 < a.lock4 and moved <= 1.5 * a.gate:
                # fast turn: accept a real nose jump only after it repeats next
                # sample (a single-frame latch to cheek or beard is rejected)
                if prev_g is not None and abs(dxG - prev_g[0]) <= 12 and abs(dyG - prev_g[1]) <= 12:
                    locked, hdx, hdy = True, dxG, dyG
            prev_g = (dxG, dyG)
            if not locked:
                mad4 = min(mad4, mad4L)
        if locked:
            last_ok_i = idx
        bx, by = (FX - CX) + hdx - a.bw // 2, (FY - CY) + hdy - a.bh // 2
        inside = 0 <= bx and bx + a.bw <= CW and 0 <= by and by + a.bh <= CH
        contrast = float(g[int(by):int(by) + a.bh, int(bx):int(bx) + a.bw].max()
                         - np.median(g[int(by):int(by) + a.bh, int(bx):int(bx) + a.bw])) if inside else -1.0
        held_age = (idx - last_ok_i) * a.stride / a.fps
        results.append({"i": idx * a.stride, "t": round(idx * a.stride / a.fps, 4),
                        "bx": int(bx), "by": int(by),
                        "mad8": round(mad8, 2), "mad4": round(mad4, 2),
                        "locked": bool(locked), "held": round(held_age, 3),
                        "in": bool(inside), "contrast": round(contrast, 1)})
        if idx % max(1, a.review_every // a.stride) == 0:
            from PIL import Image, ImageDraw
            im = Image.fromarray(g.astype(np.uint8)).convert("RGB")
            d = ImageDraw.Draw(im)
            (px, py), pres = decide(results[-1], a)
            d.rectangle([px, py, px + a.bw, py + a.bh],
                        outline=(0, 255, 0) if pres else (255, 60, 0), width=2)
            x0c, y0c = max(0, px - 110), max(0, py - 110)
            c = im.crop((x0c, y0c, min(CW, x0c + 300), min(CH, y0c + 300)))
            c = c.resize((c.width * 2, c.height * 2), Image.LANCZOS)
            c.save(os.path.join(a.review_dir, f"r-{idx * a.stride:06d}-t{results[-1]['t']:.1f}.png"))
        if idx % (1800 // a.stride) == 0:
            print(f"t={results[-1]['t']:7.1f} dx={hdx:+4d} dy={hdy:+4d} mad4={mad4:5.1f} "
                  f"L={mad4L:5.1f} c={contrast:5.1f} lock={locked}", flush=True)
        idx += 1
    p.wait()
    json.dump({"seed": [a.seed_t, FX, FY], "bw": a.bw, "bh": a.bh,
               "stride": a.stride, "fps": a.fps, "samples": results}, open(a.out_json, "w"))
    print(f"DONE samples={len(results)} locked={sum(r['locked'] for r in results)}")
    emit(results, a.cutsheet)

if __name__ == "__main__":
    main()
