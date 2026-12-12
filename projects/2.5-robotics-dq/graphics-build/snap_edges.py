#!/usr/bin/env python3
"""Snap cutsheet boundaries that slice spoken audio out to the burst edge.

Root cause of the chopped words: WhisperX word times (both the durable pass
and the raw re-listen) end words 100-1000ms EARLY on sustained sounds; the
builder placed joins at word_end + small pad, which lands inside the still
sounding word ("SO101 arm." -> "the s, uh"). Energy is the truth.

Rule: a boundary that sits inside a voiced burst (any 10ms RMS > floor +
--voice-db within --cap-ms of the edge) is moved to the edge of that burst,
i.e. the first frame from which the next --low-ms ms are all below the voiced
bar. This restores the audio the cut sliced off. It walks no further, so it
does not resurrect deleted breaths/false starts beyond the sliced sound.

Fences (rule 12 style, all from the cutsheet + overrides):
  - never cross into another kept segment's SOURCE span (source order is not
    cut order: the hook is front-placed);
  - never cross a judged kill range (that would resurrect a removed stutter);
  - a section-beat gap may keep at least --beat-keep seconds of its pause;
  - never pass --max-frame (tailHold);
  - an edge that cannot reach a burst edge within its fence is left alone and
    listed UNRESOLVED for a human decision.

Word lists (durable + independent raw aligned whisperx) are used only to
REPORT which words sit in the restored slice, and to sanity-flag restores that
would complete a word the durable transcript deleted (listed, not blocked:
energy wins, the judge and the human re-check).

  python3 snap_edges.py --cutsheet cutsheet-v6.json --audio voice-a-16k.wav \
      --words transcript.json --words2 whisperx-raw-aligned/voice-a-16k.json \
      --overrides cut-overrides.json --out cutsheet-v7.json --report edge-snaps.json
"""
import argparse, json, sys, wave
import numpy as np


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--cutsheet", required=True)
    ap.add_argument("--audio", required=True, help="16k mono pcm wav of session a")
    ap.add_argument("--words", required=True)
    ap.add_argument("--words2", default="")
    ap.add_argument("--overrides", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--report", required=True)
    ap.add_argument("--voice-db", type=float, default=20.0)
    ap.add_argument("--cap-ms", type=int, default=80)
    ap.add_argument("--low-ms", type=int, default=30)
    ap.add_argument("--beat-keep", type=float, default=1.0)
    a = ap.parse_args()

    cs = json.load(open(a.cutsheet))
    fps = cs["fps"]
    segs = [s for s in cs["segments"] if s.get("keep", True)]
    tot = sum(s.get("outFrames", s["endFrame"] - s["startFrame"]) for s in segs)
    if tot != cs["totalFrames"]:
        sys.exit(f"cutsheet self-check: sum outFrames {tot} != totalFrames {cs['totalFrames']}")

    w = wave.open(a.audio); n = w.getnframes(); sr = w.getframerate()
    if sr != 16000:
        sys.exit("audio must be 16k")
    audio = np.frombuffer(w.readframes(n), np.int16).astype(np.float64) / 32768.0
    w.close()
    src_end = max(s["end"] for s in segs)
    if abs(n / sr - src_end) > 1.0:
        sys.exit(f"audio {n/sr:.1f}s disagrees with cutsheet source end {src_end:.1f}s (rule 12)")
    hop = sr // 100
    db = np.array([10 * np.log10(np.mean(audio[i:i + hop] ** 2) + 1e-12)
                   for i in range(0, n - hop, hop)])
    floor = float(np.percentile(db, 10))
    voiced = db > floor + a.voice_db
    NEEDLOW = max(1, int(round(a.low_ms / 10)))

    def in_speech(t, forward):
        i = int(round(t * 100))
        if forward:  # edge END sits in speech if voiced within cap before/at t
            i0 = max(0, i - int(a.cap_ms / 10)); i1 = min(len(db), i + 2)
        else:        # edge START sits in speech if voiced within cap after t
            i0 = max(0, i - 1); i1 = min(len(db), i + int(a.cap_ms / 10))
        return bool(voiced[i0:i1].any()) if i1 > i0 else False

    def burst_edge(t, forward):
        """from frame time t (inside a burst) walk to the first frame from
        which the next NEEDLOW buckets are all low. forward=True walks later."""
        step = 1 if forward else -1
        f = int(round(t * fps))
        while 0 <= f < int((len(db) + 1) * (fps / 100.0)):
            i = int(round(f / fps * 100))
            if forward:
                if not voiced[i:min(len(db), i + NEEDLOW)].any():
                    return f / fps
            else:
                i0 = max(0, i - NEEDLOW + 1)
                if not voiced[i0:max(0, i + 1)].any():
                    return f / fps
            f += step
            if abs(f - int(round(t * fps))) > int(3.0 * fps):
                return None      # pathological continuous speech, bail
        return None

    def load_words(path, key):
        d = json.load(open(path))
        ws = d[key] if key in d else [x for s in d["segments"] for x in s["words"]]
        return sorted((float(x["start"]), float(x["end"]), x.get("word", ""))
                      for x in ws if "start" in x and "end" in x)

    W1 = load_words(a.words, "words")
    W2 = load_words(a.words2, "word_segments") if a.words2 else []

    def words_in(t0, t1):
        out = []
        for W, src in ((W1, "dur"), (W2, "raw")):
            for s0, e0, wd in W:
                if e0 > t0 and s0 < t1:
                    out.append(f"{src}:{wd.strip()}")
        return sorted(set(out))[:10]

    ov = json.load(open(a.overrides))
    kills = sorted((int(k["range"][0] * fps), int(k["range"][1] * fps))
                   for k in ov.get("kills", []) if k.get("session", "a") == "a")
    th = ov.get("tailHold")
    max_frame = int(th["frame"]) if isinstance(th, dict) else 10 ** 9
    beats = [(float(b["prev"][1]), float(b["next"][1])) for b in ov.get("beats", [])]
    occ = sorted((s["startFrame"], s["endFrame"]) for s in segs)

    def tail_ceiling(s):
        ceil = min(max_frame, int((len(db) / 100.0) * fps) - 1)
        for os_, oe in occ:                       # next kept span in source
            if os_ >= s["endFrame"] and os_ != s["startFrame"]:
                ceil = min(ceil, os_ - 1)
                break
        for ks, ke in kills:
            if ks >= s["endFrame"]:
                ceil = min(ceil, ks - 1)
                break
        for pe, ns in beats:
            if (ns - pe) <= 1.0:
                continue
            if pe - 0.35 <= s["end"] <= ns:
                ceil = min(ceil, max(int(s["endFrame"]), int((pe + 0.5) * fps)))
        return ceil

    def head_floor(s):
        fl = 0
        for os_, oe in reversed(occ):             # prev kept span in source
            if oe <= s["startFrame"] and oe != s["endFrame"]:
                fl = max(fl, oe + 1)
                break
        for ks, ke in kills:
            if ke <= s["startFrame"]:
                fl = max(fl, ke + 1)
                break
        for pe, ns in beats:
            if (ns - pe) <= 1.0:
                continue
            if pe <= s["start"] <= ns + 0.35:
                fl = max(fl, min(int(s["startFrame"]), int((ns - 0.5) * fps)))
        return fl

    report = {"floor_db": round(floor, 1), "voice_db": a.voice_db,
              "cap_ms": a.cap_ms, "low_ms": a.low_ms, "moves": [], "unresolved": []}
    touched = 0
    for s in segs:
        moves = {}
        if in_speech(s["end"], forward=True):
            ceil = tail_ceiling(s)
            f = int(round(s["endFrame"]))
            got = None
            while f <= ceil:
                t = f / fps
                i = int(round(t * 100))
                if not voiced[i:min(len(db), i + NEEDLOW)].any():
                    got = t
                    break
                f += 1
            if got is not None and got > s["end"] + 0.5 / fps:
                restore = words_in(s["end"], got)
                old = s["endFrame"]
                s["end"] = round(got, 4)
                s["endFrame"] = int(round(got * fps))
                s["outFrames"] = s["endFrame"] - s["startFrame"]
                if s.get("screen") and s.get("screenEndFrame") is not None:
                    s["screenEndFrame"] = s["screenEndFrame"] + (s["endFrame"] - old)
                moves["tail"] = {"to": s["end"], "restored_words": restore}
            elif got is None:
                report["unresolved"].append({"id": s["id"], "edge": "tail", "end": s["end"]})
        if in_speech(s["start"], forward=False):
            fl = head_floor(s)
            f = int(round(s["startFrame"]))
            got = None
            while f >= fl:
                t = f / fps
                i0 = max(0, int(round(t * 100)) - NEEDLOW + 1)
                if not voiced[i0:max(0, int(round(t * 100)) + 1)].any():
                    got = t
                    break
                f -= 1
            if got is not None and got < s["start"] - 0.5 / fps:
                restore = words_in(got, s["start"])
                old = s["startFrame"]
                s["start"] = round(got, 4)
                s["startFrame"] = int(round(got * fps))
                s["outFrames"] = s["endFrame"] - s["startFrame"]
                if s.get("screen") and s.get("screenStartFrame") is not None:
                    s["screenStartFrame"] = s["screenStartFrame"] - (old - s["startFrame"])
                moves["head"] = {"to": s["start"], "restored_words": restore}
            elif got is None:
                report["unresolved"].append({"id": s["id"], "edge": "head", "start": s["start"]})
        if moves:
            touched += 1
            report["moves"].append({"id": s["id"], **moves})

    ss = sorted(segs, key=lambda x: x["startFrame"])
    for x, y in zip(ss, ss[1:]):
        if y["startFrame"] < x["endFrame"]:
            sys.exit(f"overlap after snap: {x['id']} end {x['endFrame']} > {y['id']} start {y['startFrame']}")

    cs["totalFrames"] = sum(s.get("outFrames", s["endFrame"] - s["startFrame"]) for s in segs)
    report["touched"] = touched
    report["new_total_frames"] = cs["totalFrames"]
    report["new_duration_min"] = round(cs["totalFrames"] / fps / 60, 2)
    json.dump(cs, open(a.out, "w"), indent=1)
    json.dump(report, open(a.report, "w"), indent=1)
    print(f"snapped {touched} segments -> {a.out}  ({cs['totalFrames']} frames, {cs['totalFrames']/fps/60:.2f} min)")
    if report["unresolved"]:
        print("UNRESOLVED (left as-is, human decision):")
        for u in report["unresolved"]:
            print("  ", u)


main()
