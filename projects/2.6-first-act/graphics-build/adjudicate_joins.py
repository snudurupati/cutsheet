#!/usr/bin/env python3
"""Adjudicate joins_check near-boundary misses with the source waveform (rough-cut skill,
gate half 3). A missing word at a join is an ASR mis-hearing when 0ms of its voiced energy
was deleted by the splice; any deleted voiced energy is a real clip and moves the boundary.

    python3 adjudicate_joins.py --joins-check joins-check-v2.json --cutsheet cutsheet.json \
        --transcript-cut transcript-cut.json --audio voice-a.wav --out joins-adjudicated.json
"""
import argparse, json, sys, wave
import numpy as np

FLOOR_PLUS = 20.0

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--joins-check", required=True)
    ap.add_argument("--cutsheet", required=True)
    ap.add_argument("--transcript-cut", required=True)
    ap.add_argument("--audio", required=True)
    ap.add_argument("--out", required=True)
    a = ap.parse_args()

    w = wave.open(a.audio); n = w.getnframes(); sr = w.getframerate()
    audio = np.frombuffer(w.readframes(n), np.int16).astype(np.float64) / 32768.0
    w.close()
    hop = sr // 100
    db = np.array([10 * np.log10(np.mean(audio[i:i + hop] ** 2) + 1e-12)
                   for i in range(0, n - hop, hop)])
    floor = float(np.percentile(db, 10))
    voiced = db > floor + FLOOR_PLUS

    cs = json.load(open(a.cutsheet))
    fps = cs["fps"]
    segs = {s["id"]: s for s in cs["segments"] if s.get("keep", True)}
    tc = json.load(open(a.transcript_cut))
    words = tc.get("words") or tc.get("word_segments")

    jc = json.load(open(a.joins_check))
    out = []
    for r in jc["bad"]:
        xb, ya = r["seg_before"], r["seg_after"]
        if xb not in segs or ya not in segs:
            continue
        del0, del1 = segs[xb]["endFrame"] / fps, segs[ya]["startFrame"] / fps
        # map the deleted SOURCE span; a join may delete source between the two segments
        rows = []
        for m in r["missing"]:
            cand = [x for x in words if x["word"].rstrip(",.?!") == m["word"].rstrip(",.?!")
                    and abs(x["start"] - m["at"]) < 0.35]
            if not cand:
                rows.append({"word": m["word"], "at": m["at"], "deleted_ms": None,
                             "verdict": "NOT-IN-CUT-TRANSCRIPT"})
                continue
            x = min(cand, key=lambda x: abs(x["start"] - m["at"]))
            s0, s1 = x.get("sourceStart", 0), x.get("sourceStart", 0) + (x["end"] - x["start"])
            # energy the splice deleted from this word's own source span
            i0, i1 = int(max(s0, del0) * 100), int(min(s1, del1) * 100)
            dm = int(voiced[i0:i1].sum() * 10) if i1 > i0 else 0
            rows.append({"word": m["word"], "at": m["at"], "deleted_ms": dm,
                         "verdict": "PASS-ASR" if dm == 0 else "REAL-CLIP"})
        out.append({"join": r["join"], "pair": f"{xb}->{ya}", "rows": rows})

    nclip = sum(1 for o in out for x in o["rows"] if x["verdict"] == "REAL-CLIP")
    json.dump({"joins": out, "real_clips": nclip}, open(a.out, "w"), indent=1)
    print(f"{len(out)} bad joins, {nclip} REAL-CLIP rows")
    for o in out:
        for x in o["rows"]:
            if x["verdict"] != "PASS-ASR":
                print(f"  {o['join']:8.2f} {o['pair']} {x['word']} {x['deleted_ms']} {x['verdict']}")

if __name__ == "__main__":
    main()
