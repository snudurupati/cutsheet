#!/usr/bin/env python3
"""Per-join intelligibility check on the RENDER (the gate the coarse windows missed).

For every join in the cutsheet: decode join-1.2s .. join+1.2s of the render,
whisperx it WITH alignment, and compare the heard words around the join
against the cut transcript's words for that window. A word the cut transcript
has that whisper cannot hear whole (heard only as a fragment, or missing) is
CLIPPED. This is the gate that would have caught "SO101 arm." -> "the s, uh".

    python3 joins_check.py --render base-cut.mov --cutsheet cutsheet.json \
        --cut-transcript transcript-cut.json --out joins-check.json [--only 578.7,...]

Rule 12 gates: render frame count vs cutsheet totalFrames; every expected word
window is inside the render duration.
"""
import argparse, json, os, re, subprocess, sys

W = 1.2
FRAG = 0.55   # a heard token is a fragment of an expected word if prefix-overlap


def norm(s):
    return re.sub(r"[^a-z0-9']", "", s.lower())


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--render", required=True)
    ap.add_argument("--cutsheet", required=True)
    ap.add_argument("--cut-transcript", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--tmp", default="/tmp/joinscheck")
    ap.add_argument("--only", default="", help="comma list of join times to check only")
    a = ap.parse_args()
    os.makedirs(a.tmp, exist_ok=True)

    cs = json.load(open(a.cutsheet))
    fps = cs["fps"]
    segs = [s for s in cs["segments"] if s.get("keep", True)]
    n = int(subprocess.run(["ffprobe", "-v", "error", "-count_frames", "-select_streams", "v",
                            "-show_entries", "stream=nb_read_frames", "-of", "default=nw=1:nk=1",
                            a.render], capture_output=True, text=True).stdout.strip())
    if n != cs["totalFrames"]:
        sys.exit(f"render has {n} frames, cutsheet says {cs['totalFrames']} (rule 12)")
    total = n / fps
    words = json.load(open(a.cut_transcript))["words"]

    acc = 0.0
    joins = []
    for s in segs:
        dur = s.get("outFrames", s["endFrame"] - s["startFrame"]) / fps
        acc += dur
        joins.append(acc)
    joins = joins[:-1]
    if a.only:
        want = [float(x) for x in a.only.split(",")]
        joins = [j for j in joins if any(abs(j - t) < 0.2 for t in want)]

    bad = []
    for k, j in enumerate(joins, 1):
        t0, t1 = max(0.0, j - W), min(total, j + W)
        wav = os.path.join(a.tmp, f"j{k:03d}.wav")
        subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-ss", f"{t0:.4f}",
                        "-t", f"{t1 - t0:.4f}", "-i", a.render, "-vn", "-ac", "1",
                        "-ar", "16000", "-c:a", "pcm_s16le", wav], check=True)
        outdir = os.path.join(a.tmp, "asr")
        os.makedirs(outdir, exist_ok=True)
        subprocess.run(["whisperx", wav, "--model", "large-v3", "--language", "en",
                        "--device", "cpu", "--compute_type", "int8",
                        "--output_format", "json", "--output_dir", outdir],
                       capture_output=True)
        jf = os.path.join(outdir, f"j{k:03d}.json")
        if not os.path.exists(jf):
            bad.append({"join": round(j, 2), "problem": "asr failed"})
            continue
        d = json.load(open(jf))
        heard = [x for seg in d["segments"] for x in seg.get("words", [])]
        hw = [norm(x["word"]) for x in heard if norm(x.get("word", ""))]
        exp = [w for w in words if t0 <= w["start"] < t1]
        # window-relative positions of heard words near the join
        misses = []
        for w in exp:
            e = norm(w["word"])
            if not e:
                continue
            if e in hw:
                continue
            frag = next((h for h in hw if (h and e.startswith(h) and len(h) / len(e) >= FRAG)
                         or (h and h.startswith(e) and len(e) / len(h) >= FRAG)), None)
            misses.append({"word": w["word"], "at": round(w["start"], 2),
                           "frag": frag})
        if misses:
            bad.append({"join": round(j, 2), "seg_before": segs[k - 1]["id"],
                        "seg_after": segs[k]["id"], "missing": misses,
                        "heard": " ".join(hw)})
        os.remove(wav)
    json.dump({"joins": len(joins), "bad": bad}, open(a.out, "w"), indent=1)
    print(f"{len(joins)} joins checked, {len(bad)} suspect")
    for b in bad:
        print(json.dumps(b)[:220])


main()
