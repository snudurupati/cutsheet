#!/usr/bin/env python3
"""Content gate for the COMPOSITE pass, as distinct from the cut.

verify_cut.py answers "is this the right footage in the right order" by comparing
the base cut against the raw camera. It cannot answer anything about the graphics
pass, because from about 13% to 86% of this video the picture is deliberately NOT
the camera: it is the screen recording, and every mark in that range would read as
misplaced.

So this gate asks the composite's own question instead: is each layer actually
present, in its own span?

  PLAIN    no part, outside the demo window  -> render must MATCH the base cut
  DEMO     inside the demo window, no card   -> render must MATCH demo-scene.mp4
                                                and must DIFFER from the base
  SEGMENT  a full-frame takeover             -> render must MATCH that part's render
                                                and must DIFFER from the base
  OVERLAY  a card                            -> render must DIFFER from what is under it

The "must DIFFER from the base" half is the one that matters, and it exists because
on 2026-09-09 a composite was pointed at a demo scene path that did not exist. The
layer was skipped silently, the raw talking head played for 19 minutes, and the file
still had exactly the right frame count, the right sample count, zero drift and a
size within 0.002% of correct. Nothing that counts could see it. Comparing each span
against the layer that is supposed to be there can.

Matching is a mean absolute pixel difference. A faithful re-encode of the same
picture lands near 0.1; genuinely different footage lands in the single digits.
"""
import argparse, json, os, subprocess, sys, tempfile
from PIL import Image, ImageChops, ImageStat

MATCH, DIFFER = 1.2, 2.0     # <=MATCH is the same picture, >=DIFFER is another one


def frame(src, t, out, w=480, pre=None):
    vf = f"{pre},scale={w}:-2" if pre else f"scale={w}:-2"
    # Seek on the FRAME GRID. An input -ss hands back the first frame whose pts is
    # >= t, and a t that is not on the grid (475.50 - 474.933 = 0.567, frame 17 sits
    # at 0.5667) silently grabs the NEXT frame. On this composite it read 1.560 at
    # the demo entry, one frame off, while the frame-number comparison read 0.158.
    # Snapping both sides of every comparison to the same grid frame makes the
    # sample mean what its cut time names.
    fps = frame.fps
    tn = round(t * fps)
    # land 1/4 frame BEFORE the grid instant: input -ss grabs the first frame whose
    # pts is >= the seek time, and a seek time written as a decimal that rounds
    # above the frame's pts (0.566667 > 17/30) silently grabs frame n+1.
    t = (tn - 0.25) / fps
    subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-ss", f"{t:.6f}",
                    "-i", src, "-frames:v", "1", "-vf", vf, out],
                   check=True)
    return out
frame.fps = 30.0


def diff(p, q):
    a, b = Image.open(p).convert("RGB"), Image.open(q).convert("RGB")
    if a.size != b.size:
        b = b.resize(a.size)
    return ImageStat.Stat(ImageChops.difference(a, b)).mean[0]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--render", required=True)
    ap.add_argument("--base", required=True)
    ap.add_argument("--cutsheet", required=True, help="graphics-build/cutsheet.json")
    ap.add_argument("--renders", required=True)
    ap.add_argument("--demo-scene", default="")
    ap.add_argument("--demo-spec", default="")
    ap.add_argument("--per-class", type=int, default=4)
    ap.add_argument("--windows", default="", help="lo:hi,lo:hi cut seconds: sample only inside these "
                    "(the incremental chain re-gates only the windows it re-composited; rule 14)")
    a = ap.parse_args()

    cs = json.load(open(a.cutsheet))
    parts = cs["parts"]
    total = cs["totalSeconds"]
    frame.fps = float(cs.get("fps", 30))

    rf = int(subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0",
                             "-show_entries", "stream=nb_frames", "-of",
                             "default=nw=1:nk=1", a.render],
                            capture_output=True, text=True).stdout.strip())
    want = round(total * cs["fps"])
    print(f"render frames {rf}  cutsheet {want}  "
          f"{'OK' if rf == want else 'MISMATCH'}\n")
    if rf != want:
        sys.exit("frame count disagrees with the cut sheet; stop here")

    D0 = D1 = None
    if a.demo_spec and os.path.exists(a.demo_spec):
        sp = json.load(open(a.demo_spec))["span"]
        D0, D1 = sp["start"], sp["end"]

    # Two different margins, deliberately. Deciding a time is COVERED is generous
    # (0.5s either side) so that "plain" really is plain. Deciding to TEST a card
    # is strict (1.0s inside), because the overlay's enable window is exact and the
    # card animates in: a sample at 1299.98 against a part starting at 1300.0 read
    # as "no card over the footage here" and was a false alarm, not a finding.
    def covering(t):
        return [p for p in parts if p["start"] - 0.5 <= t <= p["end"] + 0.5]

    def inside(t, p):
        return p["start"] + 1.0 <= t <= p["end"] - 1.0

    def in_demo(t):
        return D0 is not None and D0 <= t <= D1

    # build sample points per class, spread across the video
    cand = [round(total * i / 400.0, 2) for i in range(1, 400)]
    if a.windows:
        W = [tuple(map(float, w.split(":"))) for w in a.windows.split(",")]
        cand = [round(lo + k * 0.25, 2) for lo, hi in W for k in range(int((hi - lo) / 0.25) + 1)]
        print(f"windowed gate: {len(W)} window(s), {len(cand)} candidate times")
    buckets = {"PLAIN": [], "DEMO": [], "SEGMENT": [], "OVERLAY": []}
    for t in cand:
        cov = covering(t)
        if not cov:
            buckets["DEMO" if in_demo(t) else "PLAIN"].append(t)
        elif any(p["class"] == "segment" and p["kind"] != "zoom" for p in cov):
            seg = [p for p in cov if p["class"] == "segment"][0]
            if inside(t, seg):
                buckets["SEGMENT"].append((t, seg))
        elif all(p["class"] == "overlay" for p in cov):
            if inside(t, cov[0]):
                buckets["OVERLAY"].append((t, cov[0]))

    def spread(xs, n):
        if len(xs) <= n:
            return xs
        step = len(xs) / n
        return [xs[int(i * step)] for i in range(n)]

    tmp = tempfile.mkdtemp()
    ok = True
    print(f"{'class':8} {'cut t':>8} {'layer':>10} {'vs layer':>9} {'vs base':>8}  verdict")

    for t in spread(buckets["PLAIN"], a.per_class):
        R = frame(a.render, t, f"{tmp}/r.png")
        B = frame(a.base, t, f"{tmp}/b.png")
        d = diff(R, B)
        good = d <= MATCH
        ok &= good
        print(f"{'PLAIN':8} {t:8.2f} {'base':>10} {d:9.3f} {d:8.3f}  "
              f"{'ok' if good else 'MISMATCH: the base footage is not what is on screen'}")

    for t in spread(buckets["DEMO"], a.per_class):
        R = frame(a.render, t, f"{tmp}/r.png")
        L = frame(a.demo_scene, t - D0, f"{tmp}/l.png")
        B = frame(a.base, t, f"{tmp}/b.png")
        dl, db = diff(R, L), diff(R, B)
        good = dl <= MATCH and db >= DIFFER
        ok &= good
        why = "ok" if good else ("MISSING: this is the base footage, the demo scene is absent"
                                 if db < DIFFER else "does not match demo-scene.mp4")
        print(f"{'DEMO':8} {t:8.2f} {'demo':>10} {dl:9.3f} {db:8.3f}  {why}")

    # a segment can sit UNDER an overlay (01's hook push under the Wi-Fi card): compare only where no
    # overlay draws, using the overlays' own alpha at that moment as the mask
    def free_mask(t, size):
        m = Image.new("L", size, 255)
        for q in parts:
            if q["class"] != "overlay" or not (q["start"] <= t < q["end"]):
                continue
            qf = os.path.join(a.renders, f"{q['id']}.mov")
            if not os.path.exists(qf):
                continue
            subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-ss", f"{t - q['start']:.3f}", "-i", qf,
                            "-frames:v", "1", "-vf", f"format=rgba,scale={size[0]}:{size[1]}", f"{tmp}/qa.png"], check=True)
            al = Image.open(f"{tmp}/qa.png").split()[3].point(lambda v: 0 if v > 8 else 255)
            m = ImageChops.multiply(m, al)
        return m
    def mdiff(p_, q_, mask):
        A_, B_ = Image.open(p_).convert("RGB"), Image.open(q_).convert("RGB").resize(Image.open(p_).size)
        return ImageStat.Stat(ImageChops.difference(A_, B_).convert("L"), mask).mean[0]
    for t, p in spread(buckets["SEGMENT"], a.per_class):
        f = os.path.join(a.renders, f"{p['id']}.mp4")
        if not os.path.exists(f):
            continue
        R = frame(a.render, t, f"{tmp}/r.png")
        L = frame(f, t - p["start"], f"{tmp}/l.png")
        B = frame(a.base, t, f"{tmp}/b.png")
        mk = free_mask(t, Image.open(R).size)
        dl, db = mdiff(R, L, mk), mdiff(R, B, mk)
        good = dl <= MATCH and db >= DIFFER
        ok &= good
        why = "ok" if good else ("MISSING: the takeover is absent" if db < DIFFER
                                 else f"does not match {p['id']}")
        print(f"{'SEGMENT':8} {t:8.2f} {p['id']:>10} {dl:9.3f} {db:8.3f}  {why}")

    # OVERLAY: sample where the part's OWN render has ink, and compare only inside
    # that ink's bounding box. 2026-09-22: a punch-in mark that lands on its spoken
    # cue was sampled 2s before the cue and reported MISSING, and a thin 4K box
    # outline moved the whole-frame mean by only 0.38 against a 0.35 threshold, so a
    # present mark was a near-miss and a missing one would have looked similar.
    def ink(part_file, t_rel):
        pth = f"{tmp}/ink.png"
        subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-ss", f"{max(0, t_rel):.3f}", "-i", part_file,
                        "-frames:v", "1", "-vf", "format=rgba", pth], check=True)
        m = Image.open(pth).split()[3].point(lambda v: 255 if v > 128 else 0)
        box = m.getbbox()
        return (box, m.crop(box)) if box else None
    for t, p in spread(buckets["OVERLAY"], a.per_class):
        pf = os.path.join(a.renders, f"{p['id']}.mov")
        tt, got = t, None
        if os.path.exists(pf):
            span_s = p["end"] - p["start"]
            for k in range(0, 40):                     # walk forward to a moment with ink
                tt = p["start"] + min(span_s - 0.3, (t - p["start"]) + k * 0.5)
                got = ink(pf, tt - p["start"])
                if got: break
        if got is None:
            print(f"{'OVERLAY':8} {t:8.2f} {p['id']:>10} {'-':>9} {'-':>8}  MISSING: the part's own render is empty"); ok = False
            continue
        box, mask = got
        crop = f"crop={box[2]-box[0]}:{box[3]-box[1]}:{box[0]}:{box[1]}"
        full = box[2] - box[0]           # no scaling: a 4px stroke must survive
        R = frame(a.render, tt, f"{tmp}/r.png", w=full, pre=crop)
        under = (frame(a.demo_scene, tt - D0, f"{tmp}/u.png", w=full, pre=crop) if in_demo(tt)
                 else frame(a.base, tt, f"{tmp}/u.png", w=full, pre=crop))
        # mean difference over the pixels the layer actually draws, not its bounding box
        dimg = ImageChops.difference(Image.open(R).convert("L").resize(mask.size), Image.open(under).convert("L").resize(mask.size))
        d = ImageStat.Stat(dimg, mask).mean[0]
        good = d >= 2.0          # on its own ink a present layer differs by tens; a missing one by ~1
        ok &= good
        print(f"{'OVERLAY':8} {tt:8.2f} {p['id']:>10} {'-':>9} {d:8.3f}  "
              f"{'ok (on its own ink)' if good else 'MISSING: nothing over the footage on its own ink'}")

    print("\n" + ("PASS" if ok else "FAIL"))
    sys.exit(0 if ok else 1)


main()
