#!/usr/bin/env python3
"""Write demo-spec.json for 2.6-first-act, derived from the v4 edit cutsheet.

The span comes from the cutsheet's demo section (never retyped). The inset crop is
a MEASURED head track (2.5-robotics-dq lesson, human 2026-12-02: hand-typed crops
kept clipping the face on two consecutive jobs): 16 samples across the span, the
face is the dominant contiguous skin-column cluster, the unit is crown above the
forehead skin to shirt below, centred in a SIDE square; demo_scene.py interpolates
between samples per frame.

No punch-ins this job: the demo carries stat chips (g010-g013), not zooms (the
human plan sign-off accepted chips-only). screenMask stays empty; the SSH host
label in the VS Code sidebar is blur-flagged in leak.json instead.
"""
import json, subprocess, tempfile, os, sys
from PIL import Image
import numpy as np

FPS = 30
EDIT = json.load(open("../transcript/cutsheet-v4-final.json"))
BASE = "../outputs/base-cut-v4.mp4"

acc = 0; S = E = None
for s in EDIT["segments"]:
    if not s.get("keep", True):
        acc += s["outFrames"]; continue
    n = s["outFrames"]
    if s["section"] == "demo":
        if S is None: S = acc / EDIT["fps"]
        E = (acc + n) / EDIT["fps"]
    acc += n
S, E = round(S, 3), round(E, 3)
# gate against the plan (rule 12: derive, then assert what was derived)
assert abs(S - 845.133) < 0.02 and abs(E - 1512.0) < 0.02, f"demo span moved: {S}-{E}"

NT = 16
SIDE = 1600          # square crop side in 4K source px
HAIR = 260           # forehead skin top to crown
SHOULDER = 140       # shirt top to bottom of the unit


def measure_head(t):
    with tempfile.NamedTemporaryFile(suffix=".png", delete=False) as tf:
        p = tf.name
    subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-ss", f"{t:.3f}", "-i", BASE,
                    "-frames:v", "1", "-y", p], check=True)
    im = np.array(Image.open(p).convert("RGB")).astype(int)
    os.unlink(p)
    R, G, B = im[:, :, 0], im[:, :, 1], im[:, :, 2]
    skin = (R > 120) & (R - G > 30) & (R - B > 40) & (G - B < 60) & (G > 55)
    skin[:250, :] = False; skin[1150:, :] = False
    skin[:, :400] = False; skin[:, 3000:] = False
    colc = skin.sum(axis=0)
    dense = colc.argmax()
    assert colc[dense] > 300, f"t{t}: no face-like column cluster ({colc[dense]})"
    # 30% of peak (2.5 used 6%; this presenter's forearms and hands read 15-30%
    # of the face peak and dragged the walk to x2999 at t1289: the head is the
    # only contiguous region that dense. Same lesson as the walk itself: measure,
    # never type a boundary that holds for exactly one room.)
    thr = colc[dense] * 0.30
    l = dense
    while l > 0 and colc[l - 1] > thr: l -= 1
    r = dense
    while r < 3839 and colc[r + 1] > thr: r += 1
    cx = (l + r) // 2
    # this job is a centred single-camera talking head, not 2.5's off-centre desk
    # shot; the cluster walk already localises, keep a loose sanity window only
    assert 600 <= cx <= 3300 and 500 <= r - l <= 2200, f"t{t}: implausible face box x{l}-{r}"
    dark = im.max(axis=2) < 70
    band = dark[1150:1800, 500:3400]
    tops = np.where(band.mean(axis=1) > 0.5)[0]
    assert len(tops) > 5, f"t{t}: shirt band not found"
    shirt = int(tops.min()) + 1150
    srows = np.where(skin[:, l:r + 1].sum(axis=1) > 15)[0]
    assert len(srows) > 30, f"t{t}: skin rows not found"
    unit_top = max(0, int(srows.min()) - HAIR)
    unit_bot = min(2160, shirt + SHOULDER)
    if unit_bot - unit_top > SIDE:
        unit_top = unit_bot - SIDE
    top = int(max(0, min(2160 - SIDE, unit_top - (SIDE - (unit_bot - unit_top)) / 2)))
    return {"t": round(t, 3), "cx": int(cx), "top": top}


track = [measure_head(S + 1.5 + i * (E - 3.0 - S) / (NT - 1)) for i in range(NT)]
_cx = sum(p["cx"] for p in track) // len(track)
src_x = max(0, min(3840 - SIDE, _cx - SIDE // 2))
src_y = track[0]["top"]
print(f"inset track: {NT} samples, mean cx {_cx}, cx {min(p['cx'] for p in track)}-"
      f"{max(p['cx'] for p in track)}, top {min(p['top'] for p in track)}-"
      f"{max(p['top'] for p in track)}, static crop x{src_x} y{src_y} side {SIDE}")

spec = {
    "span": {"start": S, "end": E, "_why": "derived from transcript/cutsheet-v4-final.json demo section"},
    "base": "../outputs/base-cut-v4.mp4",
    "screen": "base-screen.mp4",
    "_screenWhy": "demo segments only, cut per segment from the screen clip by splice_screen.py",
    "inset": {
        "sourceCrop": {"w": SIDE, "h": SIDE, "x": src_x, "y": src_y},
        "_sourceCropWhy": "MEASURED head track (this file, measure_head): the static value is the "
                          "mean-cx crop; demo_scene.py tracks the crop per frame from 'track' so the "
                          "face+shoulders stay centred.",
        "track": track,
        "frame": {"side": SIDE, "hair": HAIR, "shoulder": SHOULDER,
                  "_why": "square crop side in 4K source px; the unit is crown (forehead skin "
                          "top minus hair) to shirt top plus shoulder, centred."},
        "_delivery": {"width": 960, "height": 960, "left": 2736, "top": 1056, "radius": 48,
                      "repositionSeconds": 0.6, "enterSeconds": 0.5, "exitSeconds": 0.35,
                      "_why": "style.json graphics.pip.demoInset at 2x: 480 canvas px bottom-right, "
                              "enters once (0.5s after the demo cut), exits once"},
        "reposition": [],
        "_repositionWhy": "chips sit top-left x96-776 y100-460 canvas (x192-1552 y200-920 source), "
                          "the inset bottom-right; no overlap. Verified against screen-ocr boxes: "
                          "the read targets (terminal output, plots) sit mid-frame and the chips "
                          "avoid them. Re-check at demo preview time.",
        "hiddenDuring": []
    },
    "screenMask": [],
    "punchIns": {"items": []}
}
json.dump(spec, open("demo-spec.json", "w"), indent=1)
print(f"span {S}-{E}; wrote demo-spec.json")
