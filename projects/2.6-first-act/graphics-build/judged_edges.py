#!/usr/bin/env python3
"""Apply judged edge fixes AFTER snap_edges + join_fix, exactly where the judge pinned them.

snap_edges and join_fix move edges by energy and word ownership. Sometimes the
right cut is somewhere else (a consonant release the energy bar cannot see, a
filler the transcript misplaced, a retake copy the ASR merged into one word).
Those fixes come from the judging agent, are re-verified by the lead against
raw word times and voiced-run probes, and land here as overrides.judgedEdges:
a segment id, which edge, the exact frame, and the edge's CURRENT time
("near") as the rule-12 guard.

The guard is the point. The patcher runs after the movers, so a stale pin has
to be refused, not applied: if the edge is not within --max-drift seconds of
its "near" time, the segment moved (or was deleted) and the patch stops with a
non-zero exit and a report of what it found instead. Nothing is applied
partially.

Frames are the truth: seconds are recomputed as frame / fps (exact, n/30),
outFrames as endFrame - startFrame, and the screen lead delta carried from the
segment's own recorded screenStartFrame - startFrame. Adjacency fences: the
new span never overlaps another kept span, never passes the tailHold frame,
never lands inside a judged kill interior (overrides.kills). A pin inside a
builder drop (filler/retake range) is allowed with a WARNING when the why
carries probe evidence: those ranges are ASR-assisted to +/-40ms and silence
inside them is not content (energy is the truth; the judge and human re-check).

  python3 judged_edges.py --cutsheet cutsheet-v3-fixed.json \
      --overrides cut-overrides.json --audio ../audio/work/voice-a.wav \
      --out cutsheet-v3-patched.json --report judged-edges-v3.md [--max-drift 0.05]
"""
import argparse, json, sys, wave


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--cutsheet", required=True)
    ap.add_argument("--overrides", required=True)
    ap.add_argument("--audio", required=True, help="session a 16k wav (length assert only)")
    ap.add_argument("--out", required=True)
    ap.add_argument("--report", required=True)
    ap.add_argument("--max-drift", type=float, default=0.05)
    a = ap.parse_args()

    cs = json.load(open(a.cutsheet))
    ov = json.load(open(a.overrides))
    pins = ov.get("judgedEdges", [])
    if not pins:
        sys.exit("overrides has no judgedEdges; nothing to do")
    fps = cs["fps"]
    if not fps.is_integer():
        sys.exit(f"fps {fps} not integer; frame-second pins assume whole fps")
    segs = cs["segments"]
    kept = [s for s in segs if s.get("keep", 1)]
    by_id = {s["id"]: s for s in kept}

    # rule 12: the audio the judge listened to must be this cutsheet's render
    w = wave.open(a.audio); nsamp, sr = w.getnframes(), w.getframerate(); w.close()
    audio_s = nsamp / sr
    src_end = max(s["end"] for s in kept)
    if abs(audio_s - src_end) > 0.25 and audio_s < src_end - 0.25:
        sys.exit(f"audio {audio_s:.3f}s ends before cutsheet source end {src_end:.3f}s")

    judged_kills = [(k["session"], k["range"][0], k["range"][1]) for k in ov.get("kills", [])]
    drops = [(d.get("session", "a"), d["start"], d["end"]) for d in cs.get("drops", [])
             if isinstance(d, dict) and "start" in d and "end" in d]
    tail_hold = cs.get("tailHold") or {}
    hold_frame = tail_hold.get("frame")

    report, touched = [], set()
    for e in pins:
        sid, edge, frame, near, why = e["seg"], e["edge"], e["frame"], e["near"], e.get("why", "")
        if edge not in ("head", "tail"):
            sys.exit(f"pin {e}: edge must be head or tail")
        if not isinstance(frame, int) or frame < 0:
            sys.exit(f"pin {e}: frame must be a non-negative int")
        side = "startFrame" if edge == "head" else "endFrame"
        tsec = frame / fps
        # locate: prefer id, but the builder renumbers when segments are deleted;
        # the guard is the edge time. Ambiguity stops the patch.
        cand = [s for s in kept if abs(s[side] / fps - near) <= a.max_drift]
        s = by_id.get(sid)
        if s in cand:
            cand = [s]
        if len(cand) != 1:
            found = ", ".join(f"{x['id']} {side}={x[side]:.4f}" for x in cand) or "none"
            sys.exit(f"pin {sid} {edge} near {near}: expected exactly one edge within "
                     f"{a.max_drift}s, found {found}. The edge moved; re-derive the pin "
                     f"against the post-join_fix cutsheet (rule 12).")
        s = cand[0]
        if s["id"] != sid:
            report.append(f"NOTE {sid} {edge}: id renumbered by the build, matched by time "
                          f"{near} to {s['id']} (edge was {s[side]/fps:.4f})")
        # fences from the cutsheet itself
        if (s["id"], edge) in touched:
            sys.exit(f"pin {e}: two pins on {s['id']} {edge}")
        touched.add((s["id"], edge))
        other = s["endFrame"] if edge == "head" else s["startFrame"]
        lo, hi = min(frame, other), max(frame, other)
        if hi - lo < 3:
            sys.exit(f"pin {e}: new span {lo}..{hi} shorter than 3 frames on {s['id']}")
        for o in kept:
            if o is s:
                continue
            if o["session"] == s["session"] and o["startFrame"] < hi and lo < o["endFrame"]:
                sys.exit(f"pin {e}: new span {lo}..{hi} on {s['id']} overlaps kept {o['id']} "
                         f"{o['startFrame']}..{o['endFrame']}")
        for ks, klo, khi in judged_kills:
            if ks == s["session"] and klo < tsec < khi:
                sys.exit(f"pin {e}: edge {tsec:.4f} lands inside judged kill {klo}..{khi} "
                         f"(would resurrect deleted content)")
        if hold_frame is not None and frame > hold_frame:
            sys.exit(f"pin {e}: frame {frame} past tailHold {hold_frame}")
        in_drop = [d for d in drops if d[0] == s["session"] and d[1] < tsec < d[2]]
        if in_drop and not why.strip():
            sys.exit(f"pin {e}: edge inside builder drop {in_drop[0]} with no 'why' evidence")
        if in_drop:
            report.append(f"WARN {s['id']} {edge} {tsec:.4f} sits inside drop "
                          f"{in_drop[0][1]}..{in_drop[0][2]} (allowed: judged with probe evidence)")
        # apply
        d0 = s[side]
        s[side] = frame
        s["start"] = round(s["startFrame"] / fps, 4)
        s["end"] = round(s["endFrame"] / fps, 4)
        s["outFrames"] = s["endFrame"] - s["startFrame"]
        if edge == "tail":
            s["screenEndFrame"] = s["screenEndFrame"] + (frame - d0)
        else:
            s["screenStartFrame"] = s["screenStartFrame"] + (frame - d0)
        lead2 = s["screenStartFrame"] - s["startFrame"]
        lead3 = s["screenEndFrame"] - s["endFrame"]
        if lead2 != lead3:
            sys.exit(f"pin {e}: screen lead broken after patch on {s['id']} "
                     f"({lead2} vs {lead3})")
        report.append(f"APPLIED {s['id']} {edge} {d0} -> {frame} "
                      f"({d0/fps:.4f} -> {tsec:.4f}s) text={s['text'][:60]!r}")

    cs["totalFrames"] = sum(s["outFrames"] for s in kept)
    cs["totalSeconds"] = round(cs["totalFrames"] / fps, 4)
    json.dump(cs, open(a.out, "w"), indent=1)
    open(a.report, "w").write("# judged edges\n\n" + "\n".join(report) + "\n")
    print(f"applied {len(pins)} judged edges -> {a.out}")
    print("\n".join(report))


if __name__ == "__main__":
    main()
