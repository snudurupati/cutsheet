#!/usr/bin/env python3
"""Emit the publish sidecars from the CUT transcript: SRT, description, tags.

Ported from 2.2-learning-chaos. The constraint is the same and it is asserted
below, not promised: every chapter title is a VERBATIM contiguous substring of
what he said within a window of its own timestamp, and every tag is a term that
appears in the video. A chapter title not found is a hard failure. The one
widening over 2.2: a tag may also be grounded in the on-screen text
(screen-ocr-v8.json) instead of the audio, which is how LeRobot passes here:
it is what the profiler reads and prints, not a word he says.

The only text changed is mishears and filler. Restoring what he actually said
is the opposite of generating text. House style: no em-dashes anywhere.

  python3 make_publish.py --transcript ../outputs/transcript-cut.json \
      --ocr ../graphics-build/screen-ocr-v8.json --outdir ../publish \
      --slug 2.5-robotics-dq
"""
import argparse, json, os, re, sys

# heard -> what he actually said (this job's mishears, audio + screen OCR grounded)
FIX = [
    (r"\bhb xiong\b", "hbseong"), (r"\bjack while\b", "jackvial"),
    (r"\baction nimsus\b", "action dims"),
    (r"\bpush t\b", "Push-T"), (r"\bpusht\b", "Push-T"),
    (r"\bpyspark\b", "PySpark"), (r"\bspark process\b", "Spark process"),
    (r"\brerun\b", "Rerun"), (r"\bvs code\b", "VS Code"),
    (r"\bmacbook\b", "MacBook"), (r"\bhugging face\b", "Hugging Face"),
    (r"\bso101\b", "SO-101"), (r"\bdijkstra\b", "Dijkstra"),
    (r"\bturing\b", "Turing"), (r"\bwhisper x\b", "WhisperX"),
    (r"\bai\b", "AI"), (r"\bllms\b", "LLMs"), (r"\bllm\b", "LLM"),
    (r"\bpandas\b", "pandas"), (r"\bparquet\b", "parquet"),
    # brand voice: numbers as digits, in the fixed week references only
    (r"\bweek two\b", "week 2"), (r"\bweek three\b", "week 3"),
    (r"\bweek four\b", "week 4"), (r"\bweek five\b", "week 5"),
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


# (start seconds, verbatim contiguous fragment he speaks at that point)
CHAPTERS = [
    (0.145,    "Program testing can be an effective way of showing bugs"),
    (18.159,   "You can run every test imaginable"),
    (47.353,   "So I built a profiler"),
    (74.341,   "So this week, I spent some time building some quality metrics"),
    (244.14,   "The six metrics are idle fraction"),
    (352.506,  "So I take these six metrics"),
    (469.06,   "So with that said, let me open up the code"),
    (582.8,    "So let me start the Spark process"),
    (661.58,   "The Push-T has 1050 episodes"),
    (791.52,   "So I get the final score for the entire data set"),
    (871.58,   "So 36 of the episodes come in the top 50"),
    (989.894,  "So these are the three things I took"),
    (1041.477, "So the weights are constant"),
    (1132.95,  "I'll see you next week"),
]

# Description body: verbatim spoken sentences, quoted by their start time (an
# optional second value stops before the next clause when WhisperX left the
# sentence open with a comma). The Dijkstra hook, the week's intent, the
# recipe, the payoff.
BODY = [(0.145,), (74.341,), (352.506,), (1102.592, 1111.756)]

# Tags: every one must be spoken in the video, or shown on screen (LeRobot, via
# the profiler source he runs). Counts were measured against both sources.
TAGS = [
    "robotics", "robot policy", "diffusion policy", "LeRobot", "SO-101",
    "PySpark", "Hugging Face", "profiler", "quality score", "six metrics",
    "idle fraction", "jerk", "path length", "timestamp mismatch",
    "dropped frames", "Push-T", "Dijkstra", "episodes",
]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--transcript", required=True)
    ap.add_argument("--ocr", required=True)
    ap.add_argument("--outdir", required=True)
    ap.add_argument("--slug", required=True)
    a = ap.parse_args()

    d = json.load(open(a.transcript))
    W, total = d["words"], d["totalSeconds"]
    # Two-word mishears can straddle a cue boundary, so they are merged in the
    # word list BEFORE cues are built (2.2 lesson: a split phrase prints as
    # "push ... Push-T"). Single-word fixes are safe in clean() alone.
    for heard, second, repl in [("push", "t", "Push-T"), ("hb", "xiong", "hbseong"),
                                ("jack", "while", "jackvial")]:
        for i in range(len(W) - 1):
            pair = [W[i]["word"].lower().strip(",.!?"), W[i + 1]["word"].lower().strip(",.!?")]
            if pair == [heard, second]:
                W[i]["word"] = repl
                W[i]["end"] = W[i + 1]["end"]
                del W[i + 1]
                break
    full = clean(" ".join(w["word"] for w in W))
    lowfull = full.lower()

    # on-screen text, for the tag gate only (LeRobot is code he runs, not a word he says)
    ocr_low = ""
    for it in json.load(open(a.ocr)):
        for x, y, w, h, t in it["runs"]:
            ocr_low += " " + t.lower()

    # ---- GATE: chapters verbatim at their time; tags in the video ---------------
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
        if tl not in lowfull and tl not in ocr_low and tl.replace("-", "") not in lowfull.replace("-", ""):
            err.append(f"tag neither spoken nor shown in the video: {tag!r}")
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
        s = clean(" ".join(out))
        # an early stop can leave a dangling comma; a period keeps the voice
        # verbatim and the line clean
        return s.rstrip(",").rstrip() + ("." if s.endswith(",") else "")

    body = " ".join(sentence_at(t) for t in BODY)
    desc = os.path.join(a.outdir, "youtube-description.txt")
    with open(desc, "w") as f:
        f.write(body + "\n\n")
        f.write("Chapters\n")
        for t, title in CHAPTERS:
            f.write(f"{mmss(t)} {title[0].upper() + title[1:]}\n")
        f.write("\nCode and datasets: https://github.com/snudurupati (physical-ai-data-architect, week-05)\n")
        f.write("Quality scoring: weeks/week-05/notebooks/01_quality_scores.ipynb\n")
        f.write("The profiler runs on any LeRobot dataset: weeks/week-05/notebooks/01_profiler.ipynb\n")

    # ---- tags -------------------------------------------------------------------
    tagf = os.path.join(a.outdir, "youtube-tags.txt")
    joined = ", ".join(TAGS)
    with open(tagf, "w") as f:
        f.write(joined + "\n")

    print(f"  {srt}   {len(final)} cues, last ends {final[-1][1]:.2f}s of {total}s")
    print(f"  {desc}   {len(CHAPTERS)} chapters, all verbatim")
    print(f"  {tagf}   {len(TAGS)} tags, {len(joined)} chars"
          f" {'(over YouTube 500 limit)' if len(joined) > 500 else ''}")


main()
