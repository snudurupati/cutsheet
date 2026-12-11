#!/usr/bin/env python3
"""Emit the publish sidecars from the CUT transcript: SRT, description, tags.

Ported from 2.5-robotics-dq (which ports 2.2). The constraint is asserted, not
promised: every chapter title is a VERBATIM contiguous substring of what he
said within a window of its own timestamp AFTER the mishear fixes, and every
tag appears in the video. A chapter title not found is a hard failure.
House style: no em-dashes anywhere.

  python3 make_publish.py --transcript ../outputs/transcript-cut-v5.json \
      --outdir ../publish --slug 2.6-first-act
"""
import argparse, json, os, re, sys

# heard -> what he actually said (this job's mishears, audio + demo-screen grounded)
FIX = [
    (r"\bsorm 101\b", "SO-101"), (r"\bso101\b", "SO-101"), (r"\bso 101\b", "SO-101"),
    (r"\bverinci\b", "Verinci"),                   # his own name for the box, kept as transcribed
    (r"\bpush t\b", "Push-T"), (r"\bpusht\b", "Push-T"),
    (r"\bact policy\b", "ACT policy"), (r"\bact\b(?= training)", "ACT"),
    (r"\blerobot\b", "LeRobot"), (r"\bhugging face\b", "Hugging Face"),
    (r"\bdgx spark\b", "DGX Spark"), (r"\bcuda\b", "CUDA"),
    (r"\bllms\b", "LLMs"), (r"\bllm\b", "LLM"), (r"\bcnn\b", "CNN"),
    (r"\bwhisper x\b", "WhisperX"), (r"\bai\b", "AI"),
]
FILLER = re.compile(r"\b(uh|um)\b[ ,]*", re.I)


def clean(s):
    for pat, rep in FIX:
        s = re.sub(pat, rep, s, flags=re.I)
    s = FILLER.sub("", s)
    s = re.sub(r"\s+", " ", s).strip()
    return re.sub(r"\s+([,.?!])", r"\1", s)


def ts(t, comma=True):
    h, m = int(t // 3600), int(t % 3600 // 60)
    s, ms = int(t % 60), int(round((t - int(t)) * 1000))
    if ms == 1000:
        s, ms = s + 1, 0
    return f"{h:02d}:{m:02d}:{s:02d}," + f"{ms:03d}" if comma else f"{h:02d}:{m:02d}:{s:02d}"


def mmss(t):
    return f"{int(t)//60:02d}:{int(t)%60:02d}"


# (start seconds, verbatim contiguous fragment he speaks at that point, post-fix)
CHAPTERS = [
    (0.16,     "I just trained my first transformer"),
    (15.56,    "you ever read the book called Flatland"),
    (158.99,   "one community source data set for SO-101 which is curated and pretty good"),
    (307.52,   "We have an artificial neural network"),
    (528.00,   "this is all taken care of by the LeRobot"),
    (683.47,   "the decoder has 100 slots"),
    (843.40,   "here's the notebook"),
    (1002.99,  "The chunk size is 100, so I'm predicting the 100 next actions"),
    (1127.11,  "the SO-101 has six dimensions, about 80K samples"),
    (1286.54,  "this kind of disproves Robert Sutton"),
    (1353.28,  "after the 21,000 step training went down all the way to 0.144"),
    (1425.36,  "No matter how much compute you throw at your training"),
    (1487.48,  "the eval came back beautiful"),
    (1513.48,  "garbage in, garbage out, ACT policy"),
    (1588.20,  "I'll see you next week"),
]

# Description body: verbatim spoken sentences quoted by start time.
BODY = [(0.16,), (1425.36,), (1513.48,)]

# Tags: every one must be spoken in the video (grounded below or by the gate).
TAGS = [
    "robotics", "ACT policy", "transformer", "robot policy", "action chunking",
    "joint trajectories", "LeRobot", "SO-101", "Push-T", "DGX Spark",
    "Hugging Face", "diffusion policy", "data quality", "artificial neural network",
    "loss curve", "episodes",
]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--transcript", required=True)
    ap.add_argument("--outdir", required=True)
    ap.add_argument("--slug", required=True)
    a = ap.parse_args()

    d = json.load(open(a.transcript))
    W, total = d["words"], d["totalSeconds"]
    # two-word mishears merged in the word list BEFORE cues (2.2 lesson)
    for heard, second, repl in [("push", "t", "Push-T"), ("sorm", "101", "SO-101"),
                                ("so", "101", "SO-101")]:
        i = 0
        while i < len(W) - 1:
            pair = [W[i]["word"].lower().strip(",.!?"), W[i + 1]["word"].lower().strip(",.!?")]
            if pair == [heard, second]:
                W[i]["word"] = repl
                W[i]["end"] = W[i + 1]["end"]
                del W[i + 1]
            else:
                i += 1
    full = clean(" ".join(w["word"] for w in W))
    lowfull = full.lower()

    # ---- GATE -------------------------------------------------------------------
    err = []
    for t, title in CHAPTERS:
        near = clean(" ".join(w["word"] for w in W if t - 25 <= w["start"] <= t + 45))
        if title.lower() not in near.lower():
            err.append(f"{mmss(t)} title is not verbatim in the transcript there: {title!r}")
    if CHAPTERS[0][0] > 1.0:
        err.append("YouTube requires the first chapter at 00:00")
    for (t1, _), (t2, _) in zip(CHAPTERS, CHAPTERS[1:]):
        if t2 - t1 < 10:
            err.append(f"chapters {mmss(t1)} and {mmss(t2)} are less than 10s apart")
    for tag in TAGS:
        tl = tag.lower()
        if tl not in lowfull and tl.replace("-", "") not in lowfull.replace("-", ""):
            err.append(f"tag not spoken in the video: {tag!r}")
    if any("\u2014" in x for _, x in CHAPTERS) or any("\u2014" in t for t in TAGS):
        err.append("em-dash in publish text (house style: none)")
    if err:
        print("FAIL: these would be text the video does not contain\n")
        for e in err:
            print("  " + e)
        sys.exit(1)

    os.makedirs(a.outdir, exist_ok=True)

    # ---- SRT --------------------------------------------------------------------
    MAXCHARS, MAXLINES, MAXDUR, MINGAP, MINDUR = 42, 2, 6.0, 0.55, 0.70
    cues, cur = [], []
    for i, w in enumerate(W):
        cur.append(w)
        nxt = W[i + 1] if i + 1 < len(W) else None
        gap = (nxt["start"] - w["end"]) if nxt else 99
        if (w["word"].strip().endswith((".", "?", "!")) or gap > MINGAP
                or (w["end"] - cur[0]["start"]) > MAXDUR or nxt is None):
            cues.append(cur); cur = []

    def wrap(s):
        out, line = [], ""
        for word in s.split():
            if line and len(line) + 1 + len(word) > MAXCHARS:
                out.append(line); line = word
            else:
                line = f"{line} {word}".strip()
        if line:
            out.append(line)
        return out

    final = []
    for c in cues:
        if not clean(" ".join(w["word"] for w in c)):
            continue
        part = []
        for w in c:
            trial = part + [w]
            if part and len(wrap(clean(" ".join(x["word"] for x in trial)))) > MAXLINES:
                final.append([part[0]["start"], part[-1]["end"],
                              clean(" ".join(x["word"] for x in part))])
                part = [w]
            else:
                part = trial
        if part:
            final.append([part[0]["start"], part[-1]["end"],
                          clean(" ".join(x["word"] for x in part))])
    for i, cue in enumerate(final):
        if cue[1] - cue[0] < MINDUR:
            room = (final[i + 1][0] - 0.05) if i + 1 < len(final) else total
            cue[1] = min(max(cue[1], cue[0] + MINDUR), room)

    srt = os.path.join(a.outdir, f"{a.slug}.srt")
    with open(srt, "w") as f:
        for i, (s, e, t) in enumerate(final, 1):
            f.write(f"{i}\n{ts(s)} --> {ts(e)}\n" + "\n".join(wrap(t)) + "\n\n")

    # ---- description ------------------------------------------------------------
    def sentence_at(entry):
        t, stop = (entry + (None,))[:2]
        out, started = [], False
        for w in W:
            if stop is not None and w["start"] >= stop:
                break
            if not started and abs(w["start"] - t) < 0.35:
                started = True
            if started:
                out.append(w["word"])
                if w["word"].strip().endswith((".", "?", "!")):
                    break
        return clean(" ".join(out))

    body = "\n\n".join(sentence_at(e) for e in BODY)
    chapters = "\n".join(f"{mmss(t)} {title}" for t, title in CHAPTERS)
    desc = f"""{body}

Chapters
{chapters}
"""
    with open(os.path.join(a.outdir, "youtube-description.txt"), "w") as f:
        f.write(desc)

    with open(os.path.join(a.outdir, "youtube-tags.txt"), "w") as f:
        f.write(", ".join(TAGS) + "\n")
    print(f"wrote {a.slug}.srt ({len(final)} cues), youtube-description.txt, youtube-tags.txt")
    print("gate: all chapters verbatim, all tags grounded, no em-dash")


if __name__ == "__main__":
    main()
