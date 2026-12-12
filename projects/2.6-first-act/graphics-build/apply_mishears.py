#!/usr/bin/env python3
"""Merge the WhisperX transcript, apply the mishear passes, and write the durable
transcript/transcript.json wrapper the builder reads.

2.6-first-act is ONE session "a": face camera (the only audio) plus a silent
screen recording. Every word keeps session "a" and its time LOCAL to the camera
clip. Same shape as 2.5-robotics-dq's wrapper.

Mishear layers, in order (rough-cut skill):
  1. brand.md's fixed list, mode:auto, single-word only, applied everywhere.
  2. this job's reviewed swaps, applied BY POSITION (session, start time), each
     read in context and verified against the screen (LeRobot repo names,
     SO-101, Push-T, MuJoCo) or the sentence in front of them.

Only single-word, whole-word swaps are ever applied, so the word count and every
timestamp stay intact. Anything else is FLAGGED and left alone.
"""
import argparse, json, re, sys

# (session, word start seconds, heard core, correct) -- each read in context.
REVIEWED_AT = [
    ("a",  160.827, "spear",  "sphere"),    # Flatland: "the narrator meets a sphere" (the book's narrator is a Square)
    ("a",  165.408, "spear",  "sphere"),    # "the sphere tries his best to explain the third dimension"
    ("a",  177.252, "spear",  "sphere"),    # same story
    ("a", 1067.164, "spear",  "sphere"),    # "the narrator in Flatland who's trying to make sense of a sphere"
    ("a",  214.756, "LeeRobot",  "LeRobot"),   # huggingface/lerobot, verbatim on screen
    ("a",  227.083, "LeeRobot",  "LeRobot"),
    ("a",  707.811, "LeeRobot",  "LeRobot"),
    ("a", 1174.107, "LiraBot",   "LeRobot"),
    ("a", 1352.016, "Lerobar",   "LeRobot"),
    ("a",  282.892, "Pusty",   "Push-T"),   # "Push-T is your hello world for robotics"; on screen as push_t
    ("a",  908.700, "SORM",   "SO-101"),    # "in case of an SO-101 it's ... attention encoder vectors"
    ("a",  659.179, "commuted", "convolutional"),  # "CNNs, convolutional neural networks"
    ("a", 1809.710, "Mojoco",  "MuJoCo"),   # "MuJoCo" simulator, on screen in the scorecard
]

# WhisperX sometimes stretches a word across the silence after it. None measured
# on this job yet; the mechanism is kept so a fix lands in the durable transcript.
WORD_END_FIX = []

# never applied: changes the word count, or genuinely ambiguous
FLAGGED = [
    ("a",  300.656, "SORM 101", "SO-101", "two heard words for one token (community dataset 'record-pick-and-place-so101' context). Any graphic spells it SO-101"),
    ("a", 1335.813, "fight well", "512", "'they're all fight well numbers of size' = 'they're all 512 numbers'; two tokens for one, and the digit reading is inferred. Any graphic says 512"),
    ("a",  713.000, "cut", "cut?", "'the CNN tries to translate this into cut' at 712.17; likely self-talk or a mangled word, inside a stretch the cut kills anyway (712-745)"),
    ("a",  908.700, "99 attention encoder vectors", "49 attention encoder vectors", "SO-101 yields 49 patch vectors per camera frame (he says 49 elsewhere, and the screen cell prints 49); the '99' reading is not a misheard word count fix"),
]


def load_brand_auto(brand_path):
    txt = open(brand_path).read()
    block = re.search(r"```json\s*(\{.*\})\s*```", txt, re.S)
    if not block:
        sys.exit("no machine-readable block in brand.md")
    auto = {}
    for row in json.loads(block.group(1)).get("misheard", []):
        if row.get("mode") == "auto":
            for h in row["heard"]:
                if " " not in h:
                    auto[h.lower()] = row["correct"]
    return auto


def split(tok):
    m = re.match(r"^(\W*)(.+?)(\W*)$", tok)
    return m.groups() if m else ("", tok, "")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--session", action="append", required=True,
                    help="id=whisperx.json=cam.mov=screen.mov, in PLAY order")
    ap.add_argument("--brand", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--flags-out", required=True)
    a = ap.parse_args()

    auto = load_brand_auto(a.brand)
    sessions, words, segments = [], [], []
    for spec in a.session:
        sid, js, cam, scr = spec.split("=")
        tr = json.load(open(js))
        sessions.append({"id": sid, "whisperx": js, "cam": cam, "screen": scr})
        for seg in tr["segments"]:
            seg["session"] = sid
            segments.append(seg)
        for w in tr["word_segments"]:
            w["session"] = sid
            words.append(w)

    applied, missing = {}, []
    # layer 2 first, by position, and assert each target is exactly where we said
    for sid, t, heard, correct in REVIEWED_AT:
        hit = [w for w in words if w["session"] == sid and "start" in w
               and abs(w["start"] - t) < 0.002]
        if len(hit) != 1 or split(hit[0]["word"])[1] != heard:
            missing.append((sid, t, heard, [h["word"] for h in hit]))
            continue
        pre, _, post = split(hit[0]["word"])
        hit[0]["word"] = pre + correct + post
        hit[0]["_was"] = heard
        applied[f"{heard} -> {correct}"] = applied.get(f"{heard} -> {correct}", 0) + 1
    if missing:
        sys.exit("reviewed swaps did not find their word (wrong transcript?):\n" +
                 "\n".join(map(str, missing)))

    for sid, t, word, end in WORD_END_FIX:
        hit = [w for w in words if w["session"] == sid and "start" in w
               and abs(w["start"] - t) < 0.002 and w["word"] == word]
        if len(hit) != 1:
            sys.exit(f"word-end fix did not find {word!r} at {sid} {t}")
        hit[0]["_endWas"] = hit[0]["end"]
        hit[0]["end"] = end

    # layer 1, brand auto list, everywhere
    for w in words:
        pre, core, post = split(w["word"])
        if core.lower() in auto and core.lower() != auto[core.lower()].lower():
            w["_was"] = core
            w["word"] = pre + auto[core.lower()] + post
            k = f"{core} -> {auto[core.lower()]} (brand)"
            applied[k] = applied.get(k, 0) + 1

    doc = {"language": tr.get("language", "en"), "sessions": sessions,
           "_note": "durable transcript for 2.6-first-act; word times are LOCAL to each session's camera clip",
           "segments": segments, "word_segments": words}
    json.dump(doc, open(a.out, "w"), indent=1)
    json.dump({"applied": applied, "flagged": FLAGGED}, open(a.flags_out, "w"), indent=1)
    print(f"applied {sum(applied.values())} swaps; {len(FLAGGED)} flagged")
    for k, n in sorted(applied.items()):
        print(f"  {n}x  {k}")


if __name__ == "__main__":
    main()
