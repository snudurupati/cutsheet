#!/usr/bin/env python3
"""Geometry gate on the RENDERED parts, before anything is composited.

Every gate in this pipeline counts frames, samples and pixels-versus-a-reference.
None of them can see that a label was nudged on top of the artwork, or that a card
moved up and now runs off the top of the frame. Those are geometry facts, and they
are only visible in the part's own render.

This exists because on 2026-09-09 two positional edits shipped that no gate caught:
the hook's "?" landed on two of the questions, and g028's side labels were lifted
56px to clear the accent ticks and landed inside the skyline instead. Both rendered
perfectly, at the right length, and passed the composite check.

For every part render it measures the ink bounding box at several points across the
part and reports:
  * ink touching a frame edge      -> content is being clipped
  * ink outside the safe area      -> content in the title-unsafe band
  * an empty frame mid-part        -> the part renders nothing when it should

It cannot judge taste. It catches the mechanical mistakes that taste review keeps
having to catch by eye.
"""
import argparse, json, os, subprocess, sys, tempfile
from PIL import Image, ImageChops, ImageStat


def ink_bbox(path, thr=170, alpha=False, bg=None, bg_thr=60):
    """path is an RGBA still of the part; flatten it onto the page colour here.

    --bg (2026-12-30, sovereign-ai-desk-edition, human-approved write-back): jobs
    on a DARK plate (style palette job-localised to dark mode) invert the test.
    The paper colour is then the background and the ink is light, so the light-mode
    rule "luma < 170 is ink" reads the entire plate as ink: 142 false CLIPPED rows
    on a job whose cards were verified unclipped from frames. With bg set, flatten
    onto that colour and call a pixel ink by its DISTANCE from the bg luma, so the
    page itself never counts. Default (no --bg) keeps the light-job behaviour
    exactly as it was: same cream flatten, same absolute threshold.

    Do NOT flatten with ffmpeg by overlaying onto a lavfi colour source. That was
    the first implementation and it silently returned BLANK frames: seeking a
    ProRes 4444 overlay against an infinite colour source lands on frames where the
    overlay has produced nothing yet, and the gate then reports a perfectly good
    part as empty. Measured on g030 at t=7.64: the lavfi method read 0 ink while a
    direct extract of the same frame read 1910. Extract, then composite in PIL.
    """
    src = Image.open(path).convert("RGBA")
    if alpha:
        # overlays: a frame with no INK may still carry paper-coloured marks (style
        # 2026-09-29: marks over dark screens are $bg), which flattening onto the page
        # colour cannot see. 05-agent-swarm: g05, g08, g14, g17, g17b read EMPTY with full
        # alpha in the render. Ink still sets the box, for the clipping test; opaque alpha
        # only decides whether the frame is empty.
        b = ink_bbox(path, thr, bg=bg, bg_thr=bg_thr)
        if b is not None:
            return b
        ab = src.getchannel("A").point(lambda v: 255 if v > 128 else 0).getbbox()
        return None if ab is None else "alpha-only"
    paper = (247, 245, 241) if bg is None else tuple(
        int(bg.lstrip("#")[i:i + 2], 16) for i in (0, 2, 4))
    im = Image.new("RGB", src.size, paper)
    im.paste(src, (0, 0), src)
    im = im.convert("L")
    W, H = im.size
    px = im.load()
    if bg is None:
        is_ink = lambda v: v < thr
    else:
        bgl = 0.299 * paper[0] + 0.587 * paper[1] + 0.114 * paper[2]
        is_ink = lambda v: abs(v - bgl) > bg_thr
    x0, y0, x1, y1 = W, H, -1, -1
    for y in range(0, H, 3):
        for x in range(0, W, 3):
            if is_ink(px[x, y]):
                if x < x0: x0 = x
                if x > x1: x1 = x
                if y < y0: y0 = y
                if y > y1: y1 = y
    return None if x1 < 0 else (x0, y0, x1, y1, W, H)


def subject_cols(video, t0, t1, n=5, thresh=40.0, tthresh=6.0, scale=5.0):
    """Subject columns (canvas px) over a footage window: the columns where the
    picture actually MOVES. Spatial stdev alone (the face_position.py method) calls
    a wall shelf a person: 2026-12-10 measured the shelf/bulb column at spatial
    47 mean / 88 max, above the threshold 40, while the speaker reads 19-30 per
    frame of temporal change against the furniture's 0.5-2.5. So a column is the
    subject only when it is BOTH textured (spatial > thresh) and changing
    (temporal > tthresh), and the span is the single busiest run of such columns,
    not the min..max of every spike: one flickering corner must not stretch the
    span across the frame. Wall furniture has its own gate (furniture.json);
    requiring motion here loses nothing and kills a wall of false positives."""
    import statistics
    W, H = 384, 216
    with tempfile.TemporaryDirectory() as tmp:
        imgs = []
        for i in range(n):
            t = t0 + (t1 - t0) * (i + 1) / (n + 1)
            p = os.path.join(tmp, f"s{t:.2f}.png")
            subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-ss", f"{t:.2f}",
                            "-i", video, "-frames:v", "1", "-vf", f"scale={W}:{H}", p], check=True)
            imgs.append(Image.open(p).convert("L").load())
    sp = [statistics.mean([statistics.pstdev([im[x, y] for y in range(20, H - 20)]) for im in imgs])
          for x in range(W)]
    td = [statistics.mean([abs(imgs[i][x, y] - imgs[i + 1][x, y])
                           for i in range(n - 1) for y in range(20, H - 20)])
          for x in range(W)]
    hit = [sp[x] > thresh and td[x] > tthresh for x in range(W)]
    runs, x = [], 0
    while x < W:
        if not hit[x]: x += 1; continue
        x0 = x; score = 0.0
        while x < W and (hit[x] or (x + 1 < W and hit[x + 1]) or (x + 2 < W and hit[x + 2])):
            if hit[x]: score += td[x]
            x += 1
        runs.append((score, x0, x - 1))
    if not runs: return None
    _, a, b = max(runs)
    return (int(a * scale), int(b * scale))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--cutsheet", required=True)
    ap.add_argument("--renders", required=True)
    ap.add_argument("--only", default="", help="comma-separated part ids")
    ap.add_argument("--samples", type=int, default=5)
    ap.add_argument("--edge", type=int, default=4, help="px from the frame edge that counts as clipped")
    ap.add_argument("--bg", default="",
                    help="#RRGGBB page colour of a DARK-mode plate (job-localised palette). "
                         "Flattens onto it and reads ink by distance from its luma instead of "
                         "luma < 170, so the dark paper is not counted as ink. Omit for light jobs.")
    ap.add_argument("--bg-threshold", type=int, default=60,
                    help="min |luma distance| from --bg for a pixel to count as ink")
    ap.add_argument("--still-seconds", type=float, default=5.0,
                    help="flag a FULL-FRAME takeover that holds a still picture this long. "
                         "0 disables the check.")
    ap.add_argument("--still-min-beat", type=float, default=20.0,
                    help="only takeovers at least this long are checked (style.md's 20s rule)")
    ap.add_argument("--base", default="",
                    help="base render for the occlusion gate (face-time overlays). "
                         "2026-12-10, 2.6-first-act: two review passes checked card internals "
                         "and never asked what the card was covering; every face card covered "
                         "the narrator's face. This makes it a measured gate.")
    ap.add_argument("--occlusion-margin", type=int, default=4,
                    help="canvas px of clearance an overlay's ink must keep from the subject columns")
    ap.add_argument("--furniture", default="",
                    help="JSON file with furniture exclusion boxes, [{name,x:[x0,x1],y:[y0,y1]}] "
                         "in canvas px (measured from base-cut frames, e.g. wall picture, lit bulb, "
                         "shelf). 2026-12-10, 2.6-first-act: the subject gate cannot see furniture; "
                         "a plan anchor (x1240-1880) sat on the bulb halo and no gate noticed.")
    a = ap.parse_args()

    furn = []
    if a.furniture:
        for f in json.load(open(a.furniture)):
            furn.append((f["name"], f["x"][0], f["y"][0], f["x"][1], f["y"][1]))

    parts = json.load(open(a.cutsheet))["parts"]
    if a.only:
        keep = set(a.only.split(","))
        parts = [p for p in parts if p["id"] in keep]
    tmp = tempfile.mkdtemp()
    bad = []
    subj_cache = {}
    print(f"{'part':6} {'class':8} {'ink bbox (canvas)':28} verdict")
    for p in parts:
        ext = "mp4" if p["class"] == "segment" else "mov"
        f = os.path.join(a.renders, f"{p['id']}.{ext}")
        if not os.path.exists(f):
            continue
        D = p["end"] - p["start"]
        worst, empty, alpha_seen = None, 0, False
        for i in range(a.samples):
            t = D * (i + 1) / (a.samples + 1)
            png = os.path.join(tmp, "f.png")
            # overlays carry alpha; flatten onto the page colour so ink is ink
            subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y",
                            "-ss", f"{t:.2f}", "-i", f, "-frames:v", "1",
                            "-pix_fmt", "rgba", png], check=True)
            b = ink_bbox(png, alpha=p["class"] == "overlay",
                         bg=a.bg or None, bg_thr=a.bg_threshold)
            if b is None:
                empty += 1
                continue
            if b == "alpha-only":
                alpha_seen = True
                continue
            if worst is None:
                worst = list(b)
            else:
                worst[0] = min(worst[0], b[0]); worst[1] = min(worst[1], b[1])
                worst[2] = max(worst[2], b[2]); worst[3] = max(worst[3], b[3])
        if worst is None and alpha_seen:
            print(f"{p['id']:6} {p['class']:8} {'(paper marks only)':28} ok")
            continue
        if worst is None:
            print(f"{p['id']:6} {p['class']:8} {'(nothing rendered)':28} EMPTY")
            bad.append(f"{p['id']}: renders nothing at any sample point")
            continue
        x0, y0, x1, y1, W, H = worst
        c = lambda v: round(v / 2)          # 4K -> 1920 canvas
        box = f"{c(x0):4},{c(y0):4} -> {c(x1):4},{c(y1):4}"
        notes = []
        # ---- occlusion gate (2026-12-10, 2.6-first-act) -------------------------
        # An overlay's ink must not cross the subject columns of the footage it
        # sits on. Measured, not judged: subject columns come from the base render
        # over the part's own window (the same detail method as face_position.py);
        # the ink bbox comes from this part's render. Face-time cards covered the
        # narrator's face on 2.6-first-act with two review passes none the wiser.
        # Demo-scene parts (builtBy demo_scene*) place their own face inset and
        # screen, so the base-window subject test does not apply to them.
        if a.base and p["class"] == "overlay" and not (p.get("builtBy") or "").startswith("demo_scene"):
            key = (round(p["start"], 1), round(p["end"], 1))
            if key not in subj_cache:
                subj_cache[key] = subject_cols(a.base, p["start"], p["end"])
            subj = subj_cache[key]
            if subj and not (c(x1) < subj[0] - a.occlusion_margin or c(x0) > subj[1] + a.occlusion_margin):
                ix = (max(c(x0), subj[0]), min(c(x1), subj[1]))
                notes.append(f"COVERS SUBJECT: ink x{c(x0)}-{c(x1)} vs subject x{subj[0]}-{subj[1]} "
                             f"({ix[1] - ix[0]}px overlap)")
        # ---- furniture gate (2026-12-10, 2.6-first-act) ---------------------------
        # The subject gate sees moving columns, not wall furniture. Overlays must
        # not cross the measured furniture exclusion boxes either (picture, lit bulb,
        # shelf): an anchor that reads clear of the face can still sit on the bulb.
        if furn and p["class"] == "overlay" and not (p.get("builtBy") or "").startswith("demo_scene"):
            for name, fx0, fy0, fx1, fy1 in furn:
                if not (c(x1) < fx0 - a.occlusion_margin or c(x0) > fx1 + a.occlusion_margin
                        or c(y1) < fy0 - a.occlusion_margin or c(y0) > fy1 + a.occlusion_margin):
                    notes.append(f"COVERS FURNITURE [{name}]: ink x{c(x0)}-{c(x1)} y{c(y0)}-{c(y1)} vs {name} x{fx0}-{fx1} y{fy0}-{fy1}")
        # a push is the face footage itself, reframed: it fills the frame by design
        if p.get("builtBy") != "push" and (x0 <= a.edge or y0 <= a.edge or x1 >= W - a.edge or y1 >= H - a.edge):
            notes.append("CLIPPED at the frame edge")
        # marks on a punch-in (builtBy demo_scene+hyperframes) come and go on their cue
        # words while the zoom, rendered by demo_scene and checked by verify_composite,
        # carries the frame between them: a gap between marks is not an empty part
        marks_only = p.get("builtBy") == "demo_scene+hyperframes"
        if empty and not marks_only:
            notes.append(f"{empty}/{a.samples} sample frames empty")
        elif empty:
            print(f"{'':6} note: {empty}/{a.samples} samples fall between marks (zoom carries the frame)")
        verdict = "; ".join(notes) if notes else "ok"
        print(f"{p['id']:6} {p['class']:8} {box:28} {verdict}")
        if notes:
            bad.append(f"{p['id']}: {verdict}")

    # ---- still-frame check, FULL-FRAME PARTS ONLY -------------------------------
    # style.json graphics.takeoverDrift. Deliberately restricted to class=segment.
    # A card over the demo that stops animating is NOT a frozen frame: the screen
    # recording and the face inset are live behind it, measured 0.418 mean pixel
    # change against the card's own 0.004. Measuring each element's own box instead
    # of the frame is how a review reported ten frozen beats when only two were.
    if a.still_seconds > 0:
        print()
        for p in parts:
            if p["class"] != "segment" or p["kind"] == "zoom":
                continue
            D = p["end"] - p["start"]
            if D < a.still_min_beat:
                continue
            ext = "mp4"
            f = os.path.join(a.renders, f"{p['id']}.{ext}")
            if not os.path.exists(f):
                continue
            prev, runs, start, t = None, [], None, 1.0
            while t <= D - 1.0:
                png = os.path.join(tmp, "s.png")
                subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-ss", f"{t:.2f}",
                                "-i", f, "-frames:v", "1", "-vf", "scale=640:-1", png], check=True)
                im = Image.open(png).convert("RGB").copy()
                if prev is not None:
                    d = ImageStat.Stat(ImageChops.difference(prev, im)).mean[0]
                    if d < 0.02:
                        if start is None:
                            start = t - 1.0
                    elif start is not None:
                        runs.append((start, t - 1.0)); start = None
                prev = im; t = round(t + 1.0, 2)
            if start is not None:
                runs.append((start, D))
            longest = max((e - s for s, e in runs), default=0.0)
            total = sum(e - s for s, e in runs)
            ok = longest < a.still_seconds
            print(f"{p['id']:6} takeover {D:5.1f}s   longest still {longest:5.1f}s   "
                  f"total still {total:5.1f}s   {'ok' if ok else 'NEEDS DRIFT'}")
            if not ok:
                bad.append(f"{p['id']}: full-frame takeover holds a still picture for "
                           f"{longest:.1f}s ({total:.1f}s total). style.json "
                           f"graphics.takeoverDrift: carry a 1.00 -> 1.03 drift over the beat")

    if bad:
        print("\nFAIL")
        for b in bad:
            print("  " + b)
        sys.exit(1)
    print("\nOK")


main()
