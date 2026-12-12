#!/usr/bin/env python3
"""Track the nose flake by nose template + face anchor; emit delogo spans + per-segment chains.

Per sampled frame (stride frames):
  1. nose template: eighth-res global MAD match, quarter-res refine +-16;
  2. face anchor: large face template, sixteenth-res global + eighth-res refine.
     The flake rides ON THE SKIN, verified rigid to the nose through the take,
     so the flake box can also come from the face anchor by rigid offset when
     the small nose template drifts (head turns).
  3. present = face locked AND (nose trusted and anchored, else rigid box)
     AND something bright in the chosen box (contrast gate). Over-coverage on
     nose skin is harmless (delogo blends skin); a leaked flake is not.

Spans: consecutive present samples in the same grid cell, merged across
<= gap-merge seconds. Per cutsheet segment the chains use segment-local time
(splice.py -ss restarts t at 0 per part).

--from-samples S.json skips decode+tracking and replays the gate/spans/chains
from stored per-sample fields, so gate thresholds sweep in seconds.

  python3 track_speck6.py --video V --cutsheet transcript/cutsheet-v5.json \
      --out-json transcript/speck-track.json --out-filters graphics-build/flake-filters.json
"""
import argparse, json, math, os, subprocess, sys
import numpy as np
from numpy.lib.stride_tricks import sliding_window_view

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--video", required=True)
    ap.add_argument("--cutsheet", required=True)
    ap.add_argument("--seed-t", type=float, default=300.0)
    ap.add_argument("--nose-c", default="1080,1080")
    ap.add_argument("--flake", default="1005,1042")
    ap.add_argument("--face-c", default="1080,1090")
    ap.add_argument("--face-size", default="336,336")
    ap.add_argument("--bw", type=int, default=46); ap.add_argument("--bh", type=int, default=52)
    ap.add_argument("--crop", default="700,800,800,704")
    ap.add_argument("--stride", type=int, default=2)
    ap.add_argument("--fps", type=float, default=30.0)
    ap.add_argument("--tsize", type=int, default=136)          # nose template /8 -> 17
    ap.add_argument("--lock4", type=float, default=9.0, help="nose mad4 below this = trusted")
    ap.add_argument("--flock", type=float, default=9.0, help="face mad below this = locked")
    ap.add_argument("--anchor", type=float, default=90.0, help="max nose-box vs rigid-box distance px")
    ap.add_argument("--present", type=float, default=26.0)
    ap.add_argument("--grid", type=int, default=12)
    ap.add_argument("--gap-merge", type=float, default=0.5)
    ap.add_argument("--min-span", type=float, default=0.1)
    ap.add_argument("--out-json", required=True)
    ap.add_argument("--out-filters", required=True)
    ap.add_argument("--review-dir", default="outputs/_speck-review6")
    ap.add_argument("--review-every", type=int, default=3000)
    ap.add_argument("--from-samples", default="", help="skip tracking; rebuild spans from this samples json")
    a = ap.parse_args()
    CX, CY, CW, CH = [int(v) for v in a.crop.split(",")]
    if CW % 16 or CH % 16 or a.tsize % 8:
        sys.exit("crop/tsize must be divisible by 16/8")
    NX, NY = [int(v) for v in a.nose_c.split(",")]
    FX, FY = [int(v) for v in a.flake.split(",")]
    MC, MR = [int(v) for v in a.face_c.split(",")]
    FW_, FH_ = [int(v) for v in a.face_size.split(",")]
    if FW_ % 16 or FH_ % 16:
        sys.exit("face-size must be divisible by 16")
    T = a.tsize
    # rigid vector face-center -> flake-center, from the seed frame
    RVX, RVY = FX - MC, FY - MR

    def decode(t):
        out = subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error",
                              "-ss", f"{t:.6f}", "-i", a.video, "-frames:v", "1",
                              "-vf", f"crop={CW}:{CH}:{CX}:{CY},format=gray",
                              "-f", "rawvideo", "-pix_fmt", "gray", "-"],
                             capture_output=True).stdout
        if len(out) != CW * CH:
            sys.exit("seed decode wrong size")
        return np.frombuffer(out, np.uint8).reshape(CH, CW).astype(np.float32)

    def madwin(img, templ, ys, xs, ye, xe, step):
        """mean-removed MAD over template windows with top-left in [ys..ye]x[xs..xe]
        in DOWN-SAMPLED (img[::step]) coords. Template must be square."""
        q = img[::step, ::step]
        t = templ[::step, ::step]
        if t.shape[0] != t.shape[1]:
            sys.exit("template not square at step " + str(step))
        m = t.shape[0]
        e = t.mean()
        sub = q[ys:ye + m, xs:xe + m]
        win = sliding_window_view(sub, (m, m))
        return np.abs(win - win.mean(axis=(2, 3), keepdims=True) - (t - e)).mean(axis=(2, 3)), m

    # ---- templates -------------------------------------------------------
    seedg = decode(a.seed_t)
    cx0, cy0 = NX - CX, NY - CY
    templ = seedg[cy0 - T // 2: cy0 + T // 2, cx0 - T // 2: cx0 + T // 2]
    if templ.shape != (T, T) or templ.std() < 10:
        sys.exit(f"nose template degenerate {templ.shape} std={templ.std():.1f}")
    mcx, mcy = MC - CX, MR - CY
    ftempl = seedg[mcy - FH_ // 2: mcy + FH_ // 2, mcx - FW_ // 2: mcx + FW_ // 2]
    if ftempl.shape != (FH_, FW_) or ftempl.std() < 10:
        sys.exit(f"face template degenerate {ftempl.shape} std={ftempl.std():.1f}")

    def match_nose(g):
        """returns crop coords of nose center + mad8, mad4 (mean-removed)."""
        m8 = T // 8
        ya, yb = m8 // 2, CH // 8 - m8 // 2 - 1
        xa, xb = m8 // 2, CW // 8 - m8 // 2 - 1
        s8, _ = madwin(g, templ, ya - m8 // 2, xa - m8 // 2,
                       yb + m8 // 2, xb + m8 // 2, 8)
        iy, ix = np.unravel_index(s8.argmin(), s8.shape)
        mad8 = float(s8[iy, ix])
        cy8, cx8 = ya + iy, xa + ix
        cyq, cxq = cy8 * 8, cx8 * 8
        m4 = T // 4
        ya4 = max(m4 // 2, (cyq - 16) // 4); yb4 = min(CH // 4 - m4 // 2 - 1, (cyq + 16) // 4)
        xa4 = max(m4 // 2, (cxq - 16) // 4); xb4 = min(CW // 4 - m4 // 2 - 1, (cxq + 16) // 4)
        s4, _ = madwin(g, templ, ya4 - m4 // 2, xa4 - m4 // 2,
                       yb4 + m4 // 2, xb4 + m4 // 2, 4)
        iy4, ix4 = np.unravel_index(s4.argmin(), s4.shape)
        return (ya4 + iy4) * 4 + m4 * 2, (xa4 + ix4) * 4 + m4 * 2, mad8, float(s4[iy4, ix4])

    def match_face(g):
        """returns crop coords of face center + mad (eighth coarse, quarter refine)."""
        m8 = FH_ // 8
        ya, yb = m8 // 2, CH // 8 - m8 // 2 - 1
        xa, xb = m8 // 2, CW // 8 - m8 // 2 - 1
        s8, _ = madwin(g, ftempl, ya - m8 // 2, xa - m8 // 2,
                       yb + m8 // 2, xb + m8 // 2, 8)
        iy, ix = np.unravel_index(s8.argmin(), s8.shape)
        cy8, cx8 = (ya + iy) * 8, (xa + ix) * 8
        m4 = FH_ // 4
        ya4 = max(m4 // 2, (cy8 - 24) // 4); yb4 = min(CH // 4 - m4 // 2 - 1, (cy8 + 24) // 4)
        xa4 = max(m4 // 2, (cx8 - 24) // 4); xb4 = min(CW // 4 - m4 // 2 - 1, (cx8 + 24) // 4)
        s4, _ = madwin(g, ftempl, ya4 - m4 // 2, xa4 - m4 // 2,
                       yb4 + m4 // 2, xb4 + m4 // 2, 4)
        iy4, ix4 = np.unravel_index(s4.argmin(), s4.shape)
        return (ya4 + iy4) * 4 + m4 * 2, (xa4 + ix4) * 4 + m4 * 2, float(s4[iy4, ix4])

    # ---- gate: fields -> chosen box + present (replayable from samples) ---
    def decide(r, a):
        if r["fmad"] >= a.flock:
            return (None, None), False
        nose_ok = r["mad4"] < a.lock4 and math.hypot(r["bx"] - r["fx"], r["by"] - r["fy"]) <= a.anchor
        if nose_ok:
            x, y, c, ins = r["bx"], r["by"], r["contrast"], r["in"]
        else:
            x, y, c, ins = r["fx"], r["fy"], r["contrastR"], r["inR"]
        inside = 0 <= x and x + a.bw <= CW and 0 <= y and y + a.bh <= CH and ins
        return (x, y), bool(inside and c >= a.present)

    # ---- spans + chains ----------------------------------------------------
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
            # pad one sample each side so a flake entering/leaving between
            # samples is still covered; chain gen clamps to the segment
            s["t0"] = round(max(0.0, s["t0"] - a.stride / a.fps), 4)
            s["t1"] = round(s["t1"] + a.stride / a.fps, 4)
            # crop coords for the grid/median; delogo needs full-frame coords
            s["x"] = int(np.median([p[0] for p in s["reps"]])) + CX
            s["y"] = int(np.median([p[1] for p in s["reps"]])) + CY
            del s["reps"], s["key"]
        if spans:
            cov = sum(s["t1"] - s["t0"] for s in spans)
            print(f"spans={len(spans)} longest={max((s['t1'] - s['t0'] for s in spans)):.1f}s "
                  f"total_on={cov:.0f}s ({cov / (results[-1]['t'] + a.stride / a.fps) * 100:.0f}% of video)")
        json.dump({"bw": a.bw, "bh": a.bh, "spans": spans}, open(a.out_filters + ".spans", "w"))

        cs = json.load(open(cs_path))
        fps = cs["fps"]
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
                           "positions from nose-template + face-anchor tracking off the raw camera",
                   "source": a.out_json, "cutsheet": cs_path,
                   "cutsheetTotalFrames": cs["totalFrames"], "fps": fps,
                   "bw": a.bw, "bh": a.bh,
                   "segments": chains}, open(a.out_filters, "w"), indent=1)
        print(f"wrote {a.out_filters} ({sum(1 for v in chains.values() if v)} segments touched of {len(chains)})")

    # ---- from-samples mode -------------------------------------------------
    if a.from_samples:
        d = json.load(open(a.from_samples))
        if d.get("stride") != a.stride or d.get("fps") != a.fps:
            sys.exit("samples stride/fps disagree with args")
        emit(d["samples"], a.cutsheet)
        return

    # ---- track ---------------------------------------------------------------
    p = subprocess.Popen(["ffmpeg", "-hide_banner", "-loglevel", "error", "-i", a.video,
                          "-vf", f"crop={CW}:{CH}:{CX}:{CY},format=gray,"
                                 f"select='not(mod(n\\,{a.stride}))',setpts=N/FRAME_RATE/TB",
                          "-f", "rawvideo", "-pix_fmt", "gray", "-"],
                         stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    os.makedirs(a.review_dir, exist_ok=True)
    fb = CW * CH
    last_dx, last_dy = 0, 0
    cand = None          # consensus candidate after a jump: (dx, dy, count)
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
        cyf, cxf, mad8, mad4 = match_nose(g)
        dx, dy = cxf - cx0, cyf - cy0
        jumped = abs(dx - last_dx) > 48 or abs(dy - last_dy) > 48
        if not jumped:
            # trusted position update (motion clamp already rejected latches)
            last_dx, last_dy = dx, dy
            cand = None
        elif jumped:
            # require the same candidate position twice before adopting (latch
            # rejection); otherwise hold the box, present gate still filters
            if cand and abs(dx - cand[0]) <= 12 and abs(dy - cand[1]) <= 12:
                last_dx, last_dy = dx, dy
                cand = None
            else:
                cand = (dx, dy, 1)
            dx, dy = last_dx, last_dy
        else:
            dx, dy = last_dx, last_dy
        bx, by = (FX - CX) + dx - a.bw // 2, (FY - CY) + dy - a.bh // 2
        fcy, fcx, fmad = match_face(g)
        fx, fy = fcx + RVX - a.bw // 2, fcy + RVY - a.bh // 2
        def contrast_at(x, y):
            if not (0 <= x and x + a.bw <= CW and 0 <= y and y + a.bh <= CH):
                return -1.0, False
            patch = g[y:y + a.bh, x:x + a.bw]
            return float(patch.max() - np.median(patch)), True
        contrast, inb = contrast_at(int(bx), int(by))
        contrastR, inR = contrast_at(int(fx), int(fy))
        results.append({"i": idx * a.stride, "t": round(idx * a.stride / a.fps, 4),
                        "bx": int(bx), "by": int(by),
                        "fx": int(fx), "fy": int(fy),
                        "mad8": round(mad8, 2), "mad4": round(mad4, 2), "fmad": round(fmad, 2),
                        "in": bool(inb), "inR": bool(inR),
                        "contrast": round(contrast, 1), "contrastR": round(contrastR, 1)})
        if idx % max(1, a.review_every // a.stride) == 0:
            from PIL import Image, ImageDraw
            im = Image.fromarray(g.astype(np.uint8)).convert("RGB")
            r = results[-1]
            (px, py), pres = decide(r, a)
            d = ImageDraw.Draw(im)
            col = (0, 255, 0) if pres else (255, 60, 0)
            if px is not None:
                d.rectangle([px, py, px + a.bw, py + a.bh], outline=col, width=2)
            d.rectangle([r["fx"], r["fy"], r["fx"] + a.bw, r["fy"] + a.bh],
                        outline=(0, 120, 255), width=1)
            x0c, y0c = max(0, (px if px is not None else r["fx"]) - 120), \
                       max(0, (py if px is not None else r["fy"]) - 120)
            c = im.crop((x0c, y0c, min(CW, x0c + 320), min(CH, y0c + 320)))
            c = c.resize((c.width * 2, c.height * 2), Image.LANCZOS)
            c.save(os.path.join(a.review_dir, f"r-{idx * a.stride:06d}-t{results[-1]['t']:.1f}.png"))
        if idx % (1800 // a.stride) == 0:
            print(f"t={results[-1]['t']:7.1f} dx={dx:+4d} dy={dy:+4d} mad4={mad4:5.1f} "
                  f"fmad={fmad:5.1f} c={contrast:5.1f} cR={contrastR:5.1f}", flush=True)
        idx += 1
    p.wait()
    json.dump({"seed": [a.seed_t, FX, FY, MC, MR], "bw": a.bw, "bh": a.bh,
               "stride": a.stride, "fps": a.fps, "samples": results}, open(a.out_json, "w"))
    print(f"DONE samples={len(results)}")
    emit(results, a.cutsheet)

if __name__ == "__main__":
    main()
