#!/usr/bin/env python3
"""Composition review frame pulls (read-only scratch driver; output to /tmp/rev).

Composite is done the way assemble.py does it: base at native 4K (delivery is
min(style.delivery, source) = 3840x2160 per hard rule 4), overlay .mov 1:1 at 0:0.
The recipe in the brief scaled the base to 1920x1080 but left the 4K overlay
unscaled, which would only paint the top-left quadrant of the artwork: rejected.
"""
import json, os, subprocess, sys

ROOT = "/Users/snudurupati/Projects/cutsheet/projects/2.6-first-act"
BASE = os.path.join(ROOT, "outputs", "base-cut-v5.mp4")
RENDERS = os.path.join(ROOT, "graphics-build", "renders")
OUT = "/tmp/rev"
FPS = 30
IDS = ["p01", "r01", "r02", "v01", "e01", "e02", "n01"]

cs = json.load(open(os.path.join(ROOT, "graphics-build", "cutsheet.json")))
parts = {p["id"]: p for p in cs["parts"]}

def frames_for(p, nb):
    """0, last, and both sides of every cue boundary (n-1, n) plus the end frame n_b."""
    start = p["start"]
    last = nb - 1
    s = {0, last}
    for a, b in p["cues"]:
        for t in (a, b):
            n = int(round(FPS * (t - start)))
            for k in (n - 1, n):
                if 0 <= k <= last:
                    s.add(k)
    return sorted(s)

jobs = []
for pid in IDS:
    p = parts[pid]
    nb = int(round((p["end"] - p["start"]) * FPS))
    # verify against render's own frame count
    probe = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0",
                            "-count_frames", "-show_entries", "stream=nb_read_frames",
                            "-of", "csv=p=0", os.path.join(RENDERS, f"{pid}.mov")],
                           capture_output=True, text=True)
    real = int(probe.stdout.strip() or 0)
    sel = frames_for(p, min(nb, real))
    print(f"{pid}: span_frames={nb} render_frames={real} pulls={len(sel)} -> {sel}")
    for F in sel:
        jobs.append((pid, F, p["startFrame"], real - 1))

os.makedirs(OUT, exist_ok=True)
cmds = []
for pid, F, startFrame, last in jobs:
    tag = "LAST" if F == last else f"F{F:04d}"
    out = f"{OUT}/{pid}_{tag}.png"
    if os.path.exists(out):
        continue
    tb = (startFrame + F) / FPS
    tm = F / FPS
    cmds.append(["ffmpeg", "-nostdin", "-v", "error", "-y",
                 "-ss", f"{tb:.6f}", "-i", BASE,
                 "-ss", f"{tm:.6f}", "-i", os.path.join(RENDERS, f"{pid}.mov"),
                 "-filter_complex",
                 "[0:v]scale=3840:2160,setsar=1,format=yuv420p[bg];"
                 "[1:v]setpts=PTS-STARTPTS[fg];"
                 "[bg][fg]overlay=0:0:eof_action=pass[out]",
                 "-map", "[out]", "-frames:v", "1", out])

print(f"pulling {len(cmds)} frames")
procs = []
BATCH = 6
for i in range(0, len(cmds), BATCH):
    batch = cmds[i:i + BATCH]
    procs = [subprocess.Popen(c, stderr=subprocess.PIPE) for c in batch]
    for k, pr in enumerate(procs):
        _, err = pr.communicate()
        if pr.returncode != 0:
            print("FAIL", " ".join(batch[k][-1:]), err.decode()[-400:])
            sys.exit(1)
print("done")
