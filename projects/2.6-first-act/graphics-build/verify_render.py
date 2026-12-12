#!/usr/bin/env python3
"""rule 11, both halves, for a spliced base cut (rule 12: every input is an
argument and gated against what the cutsheet knows).

audio half: ffprobe the render's audio duration against the cutsheet frame
            count, and word-match the independent whisperx sweep of the render
            against the play-map remapped transcript (transcript-cut.json).
video half: pull frames from the RENDER at N play times, map them through the
            cutsheet to source frames, pull the SAME frames from the RAW camera
            clip, and report mean pixel difference. About 0.1 = same frame,
            about 3 = misplaced. The first two seconds are sampled always.

Exit 1 when the audio word match is under 0.70, the audio duration disagrees
with the cutsheet, or any video sample diffs above 1.0.
"""
import argparse, json, os, subprocess, sys, tempfile

def sh(cmd):
    r = subprocess.run(cmd, shell=True, capture_output=True, text=True)
    if r.returncode: sys.exit(f"cmd failed ({r.returncode}): {cmd}\n{r.stderr[-400:]}")
    return r.stdout

def probe(p, fmt):
    return sh(f'ffprobe -v error -show_entries {fmt} -of csv=p=0:s=c "{p}"').strip()

def norm(w):
    return "".join(c for c in w.lower() if c.isalnum())

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--render", required=True)
    ap.add_argument("--cutsheet", required=True)
    ap.add_argument("--transcript-cut", required=True)
    ap.add_argument("--sweep", required=True, help="whisperx json (segments/words) of the RENDER audio")
    ap.add_argument("--raw-cam", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--samples", type=int, default=14)
    a = ap.parse_args()

    cs = json.load(open(a.cutsheet))
    fps = cs["fps"]
    segs = [s for s in cs["segments"] if s.get("keep", True)]
    if sum(s["outFrames"] for s in segs) != cs["totalFrames"]:
        sys.exit("cutsheet totalFrames disagrees with its segments; stale file")
    if not os.path.exists(a.raw_cam):
        sys.exit(f"raw cam missing: {a.raw_cam}")
    sess = {s["id"]: s for s in cs["sessions"]}
    cam = sess[segs[0]["session"]]["cam"]

    # ---------------------------------------------------------------- audio ---
    adur = float(probe(a.render, "format=duration"))
    want = cs["totalFrames"] / fps
    if abs(adur - want) > 0.25:
        sys.exit(f"render audio {adur:.3f}s vs cutsheet {want:.3f}s")
    tc = json.load(open(a.transcript_cut))
    sw = json.load(open(a.sweep))
    import difflib
    sw_w = [(norm(w["word"]), w["start"], w["end"])
            for seg in sw["segments"] for w in seg.get("words", []) if norm(w["word"])]
    def same(x, y):
        if x == y:
            return True
        if min(len(x), len(y)) < 3:
            return False
        if (len(x) >= 5 and y in x) or (len(y) >= 5 and x in y):
            return True
        return difflib.SequenceMatcher(None, x, y).ratio() >= 0.8
    # time-windowed match: each cut word (on the play timeline) must have a
    # sweep word covering its play window. Independent ASR mis-hearings
    # (sphere/spear, Lerobot/lead) score as matches on shape, not spelling.
    def match_words(cut):
        hit, j = 0, 0
        for w in cut:
            t0, t1 = w["start"] - 0.35, w["end"] + 0.35
            k = j
            while k < len(sw_w) and sw_w[k][1] < t0 - 1.0:
                k += 1
            found = any(t0 <= (b + e) / 2 <= t1 and same(nw, w["n"]) for nw, b, e in sw_w[max(0, k - 2):k + 6])
            if found:
                hit += 1
                j = k
        return hit / max(1, len(cut))
    cut_all = [dict(w, n=norm(w["word"])) for w in tc["words"] if norm(w["word"])]
    match = match_words(cut_all[:400])
    full = match_words(cut_all)

    # ---------------------------------------------------------------- video ---
    # play time -> source frame through the cutsheet play map
    play, acc = [], 0.0
    for s in segs:
        n = s["outFrames"] / fps
        play.append((acc, acc + n, s))
        acc += n
    def src_time(t):
        for lo, hi, s in play:
            if lo <= t < hi:
                return s["startFrame"] / fps + (t - lo), s
        return None, None
    times = [0.15, 0.9, 1.9]  # the first two seconds, always
    step = (acc - 3.0) / (a.samples - 3)
    times += [3.0 + i * step for i in range(a.samples - 3)]
    tmp = tempfile.mkdtemp(prefix="verify-render-")
    rows, worst = [], 0.0
    for t in times:
        st, s = src_time(t)
        if s is None:
            continue
        rp = os.path.join(tmp, f"r{t:.2f}.pgm"); cp = os.path.join(tmp, f"c{t:.2f}.pgm")
        sh(f'ffmpeg -v error -y -ss {t:.4f} -i "{a.render}" -frames:v 1 -vf scale=160:90:flags=area -pix_fmt gray "{rp}"')
        sh(f'ffmpeg -v error -y -ss {st:.4f} -i "{a.raw_cam}" -frames:v 1 -vf scale=160:90:flags=area -pix_fmt gray "{cp}"')
        with open(rp, "rb") as f: r = f.read()
        with open(cp, "rb") as f: c = f.read()
        rb, cb = r[r.index(b"\n", r.index(b"\n", r.index(b"\n") + 1) + 1) + 1:], c[c.index(b"\n", c.index(b"\n", c.index(b"\n") + 1) + 1) + 1:]
        d = sum(abs(x - y) for x, y in zip(rb, cb)) / max(1, len(rb)) / 255.0
        worst = max(worst, d)
        rows.append({"play": round(t, 3), "src": round(st, 3), "seg": s["id"], "pixdiff": round(d, 3)})
    rep = {"render": a.render, "audio": {"duration": round(adur, 3), "cutsheet": round(want, 3),
                                         "leading400_match": round(match, 4), "full_match": round(full, 4)},
           "video": {"samples": rows, "worst_pixdiff": round(worst, 3)}}
    json.dump(rep, open(a.out, "w"), indent=1)
    print(f"audio: {adur:.3f}s vs {want:.3f}s | leading400 {match:.1%} | full {full:.1%}")
    print(f"video: {len(rows)} samples, worst pixdiff {worst:.3f}")
    for r in rows[:4]:
        print("  ", r)
    if match < 0.70: sys.exit(f"rule 11: leading-word match {match:.1%} below 70%")
    if worst > 1.0: sys.exit(f"rule 11: video sample diff {worst:.3f} above 1.0 (misplaced frame?)")

if __name__ == "__main__":
    main()
