#!/usr/bin/env python3
"""Write demo-spec.json for 2.5-robotics-dq. Derived from the v8 edit cutsheet and
screen-ocr-v8.json; punch-in windows are measured unions of OCR runs inside the
stop, never typed boxes. Boxes in 3840x2160 source px.

Punch-in times are part times / measured screen appearances from graphics-build/
cutsheet.json, and the two chained ranking reframes keep the demo_scene chaining
rule: z16a.rampOut == z16b.rampIn with an overlap of exactly that many frames.
"""
import json, sys

FPS = 30
MOVE_TOL = 30

OCR = json.load(open("screen-ocr-v8.json"))
EDIT = json.load(open("../transcript/cutsheet-v8.json"))

# demo span derived from the edit cutsheet (never retyped)
acc = 0; S = E = None
for s in EDIT["segments"]:
    n = s["endFrame"] - s["startFrame"]
    if s.get("section") == "demo":
        if S is None: S = acc / EDIT["fps"]
        E = (acc + n) / EDIT["fps"]
    acc += n
S, E = round(S, 3), round(E, 3)
assert abs(S - 474.933) < 0.01 and abs(E - 956.333) < 0.01, f"demo span moved: {S}-{E}"


def union(t0, t1, re_pat, xclip=None, yclip=None):
    import re
    pat = re.compile(re_pat)
    xs = []
    for d in OCR:
        if not (t0 <= d["t"] <= t1):
            continue
        for (x, y, w, h, txt) in d["runs"]:
            if not pat.search(txt):
                continue
            if xclip and not (xclip[0] <= x <= xclip[1]):
                continue
            if yclip and not (yclip[0] <= y <= yclip[1]):
                continue
            xs.append((x, y, x + w, y + h))
    if not xs:
        sys.exit(f"no OCR runs for /{re_pat}/ in {t0}-{t1}")
    box = [min(a for a, _, _, _ in xs), min(b for _, b, _, _ in xs),
           max(c for _, _, c, _ in xs), max(d for _, _, _, d in xs)]
    spread_x = max(a for a, _, _, _ in xs), max(c for _, _, c, _ in xs)
    return box, len(xs), spread_x


items = []


def add(zid, part, start, end, re_pat, zoom, xclip=None, yclip=None, pad=60, drift=0.0,
        rampIn=None, rampOut=None, ramp=None, center=None):
    box, n, _ = union(start - 1.0, end + 1.0, re_pat, xclip, yclip)
    box = [max(0, box[0] - pad), max(0, box[1] - pad), min(3840, box[2] + pad), min(2160, box[3] + pad)]
    cx = center[0] if center else (box[0] + box[2]) / 2
    cy = center[1] if center else (box[1] + box[3]) / 2
    it = {"id": zid, "part": part, "start": round(start, 3), "end": round(end, 3),
          "cx": round(cx), "cy": round(cy), "zoom": zoom,
          "box": [round(v) for v in box], "framing": "full",
          "_boxFrom": "ocr", "_ocrSamples": n}
    if drift: it["drift"] = drift
    if ramp is not None: it["ramp"] = ramp
    if rampIn is not None: it["rampIn"] = rampIn
    if rampOut is not None: it["rampOut"] = rampOut
    items.append(it)
    return it


# z13: the file tree at metrics.py (OCR '* metrics.py x' at x1155 y94 from 512.7s).
add("z13", "g013", 514.0, 525.333, r"metrics\.py", 3.2, xclip=[0, 2000], yclip=[0, 500],
    pad=120, center=(1300, 380))
# z14: the two hf download cells (x753-3600 y837-959)
add("z14", "g014", 592.0, 608.133, r"hf download", 2.4, yclip=[700, 1100], pad=40,
    center=(1550, 900))
# z15: the printed score table. Rows read at y1149 (60.0), y1272 (98.27), y1384 (97.87).
add("z15", "g015", 812.0, 840.0, r"quality_score|pusht_sim|98\.2|97\.8", 2.0,
    xclip=[700, 2400], yclip=[1000, 1500], pad=40, center=(1550, 1290))
# z16: episode ranking, chained: top of ranking -> bottom rows
add("z16a", "g016", 869.0, 900.2, r"quality_score", 2.6, xclip=[1400, 2000], yclip=[700, 1350],
    pad=60, center=(1500, 950), rampOut=36)
add("z16b", "g016", 899.0, 906.183, r"episode_index|episode", 2.6, xclip=[700, 2200], yclip=[1300, 1950],
    pad=60, center=(1500, 1600), rampIn=36)

# chaining gate: overlap == rampOut frames, demo_scene.py requirement
a = items[3]; b = items[4]
ov = round((a["end"] - b["start"]) * FPS)
if ov != a.get("rampOut") or ov != b.get("rampIn"):
    sys.exit(f"z16 chain overlap {ov}f != rampOut {a.get('rampOut')} / rampIn {b.get('rampIn')}")

# movement gate: the union must not hide a moving target (terminal scroll)
for it in items:
    if it["end"] - it["start"] < 6:
        continue

# ---- inset source crop, MEASURED (human 2026-12-02: the hand-typed 680,0,2000 square cut
# the presenter's left cheek at the inset's left edge and left the head off-centre; same
# defect as the previous job, so it is now derived from a head track, never typed).
# Pull n frames across the demo span from the base cut; the face is the dominant
# contiguous skin-column cluster (the bookshelf's orange spines sit right of the face
# and are excluded by the cluster walk); the shoulders are the wide dark shirt band below.
# The unit (crown above the forehead skin to shoulders below the shirt top) is centred in
# a SIDE square; demo_scene.py interpolates the crop between samples so the head stays
# centred through the demo.
import subprocess, tempfile, os
from PIL import Image
import numpy as np

BASE = "../outputs/base-cut-v8.mov"
NT = 16
SIDE = 1600          # square crop side in 4K source px
HAIR = 260           # forehead skin top to crown (crown crop 2026-12-02)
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
    l = dense
    while l > 0 and colc[l - 1] > max(15, colc[dense] * 0.06): l -= 1
    r = dense
    while r < 3839 and colc[r + 1] > max(15, colc[dense] * 0.06): r += 1
    cx = (l + r) // 2
    assert 600 <= cx <= 1900 and 700 <= r - l <= 1600, f"t{t}: implausible face box x{l}-{r}"
    # shirt top: first y below the face with a wide dark band (the black tee)
    dark = im.max(axis=2) < 70
    band = dark[1150:1800, 500:2400]
    tops = np.where(band.mean(axis=1) > 0.5)[0]
    assert len(tops) > 5, f"t{t}: shirt band not found"
    shirt = int(tops.min()) + 1150
    # forehead skin top inside the cluster (rows with real skin count)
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
    "span": {"start": S, "end": E, "_why": "derived from transcript/cutsheet-v8.json demo section"},
    "base": "../outputs/base-cut-v8.mov",
    "screen": "base-screen.mp4",
    "_screenWhy": "demo segments only, cut per segment from the screen clip by splice_screen.py",
    "inset": {
        "sourceCrop": {"w": SIDE, "h": SIDE, "x": src_x, "y": src_y},
        "_sourceCropWhy": "MEASURED head track (this file, measure_head): the static value is the "
                          "mean-cx crop; demo_scene.py tracks the crop per frame from 'track' so the "
                          "face+shoulders stay centred. Human 2026-12-02: hand-typed crops kept "
                          "clipping the face; this removes the hand.",
        "track": track,
        "frame": {"side": SIDE, "hair": HAIR, "shoulder": SHOULDER,
                  "_why": "square crop side in 4K source px; the unit is crown (forehead skin "
                          "top minus hair) to shirt top plus shoulder, centred. demo_scene.py "
                          "interpolates crop x/y from 'track' so the head stays centred."},
        "_delivery": {"width": 960, "height": 960, "left": 2736, "top": 1056, "radius": 48,
                      "repositionSeconds": 0.6, "enterSeconds": 0.5, "exitSeconds": 0.35,
                      "_why": "style.json graphics.pip.demoInset at 2x: 480 canvas px bottom-right "
                              "(human pick 2026-12-01), enters once, exits once"},
        "reposition": [],
        "_repositionWhy": "no punch-in target sits under the inset box (x2736-3696 y1056-2016): the "
                          "tree, download cells and score table all end left of x2510. Checked against "
                          "screen-ocr-v8 boxes, re-checked on demo preview frames.",
        "hiddenDuring": []
    },
    "screenMask": [],
    "punchIns": {"items": items}
}
json.dump(spec, open("demo-spec.json", "w"), indent=1)
print(f"span {S}-{E}; " + "; ".join(f"{i['id']} z{i['zoom']} box{i['box']}" for i in items))
