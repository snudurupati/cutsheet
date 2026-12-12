#!/usr/bin/env python3
"""Word ownership gate: no durable word disappears from the render without a logged reason.

The base-cut quality failure on 2.6-first-act (2026-12-09): join_fix was run with --words pointed
at the cutsheet, whose segments carry no per-segment word arrays, so its ownership model saw zero
words, called real words "owned by nobody", and cut clean-seam moves straight through a fully
voiced word ("the third dimension," vanished; the independent sweep heard "the thought."). Every
downstream gate was circular (the remapped transcript is generated from the same mutated cutsheet),
so only the human caught it. This gate is not circular: --pre compares the BUILDER's intended word
set against the FINAL cutsheet plus the judged kill/mute log; --post checks the rendered audio with
an independent WhisperX sweep of the render.

PRE (cheap, run before the splice, hard gate):
  every refined word inside a BUILDER kept span must still be inside a FINAL kept span,
  unless >=50% of it sits inside a logged kill/mute (judged deletion). Anything else = SILENT-DELETE.

POST (run on the render's sweep json):
  every word the FINAL cutsheet keeps must be heard by the sweep near its play time (token match),
  unless filler/short: else NOT-HEARD. Sweep words that map to no kept durable word at that play
  time = EXTRA (doubling / untranscribed audio).

  python3 word_ownership.py --pre --builder cutsheet-v3.json --final cutsheet-v3-patched.json \
      --overrides cut-overrides.json --out ownership-pre.json
  python3 word_ownership.py --post --final cutsheet-v3-patched.json --overrides cut-overrides.json \
      --sweep base-cut-a-v3-16k.json --out ownership-post.json
"""
import argparse, json, re, sys, difflib

FILLER = re.compile(r"^(uh|um|ah|er|uhh|umm|hmm|mm|uhm|yeah|so)$", re.I)


def norm(w):
    return re.sub(r"[^a-z0-9']", "", (w or "").lower())


def tok_match(a, b):
    if not a or not b:
        return False
    if a == b:
        return True
    if len(a) >= 3 and (a.startswith(b) or b.startswith(a)):
        return True
    return len(a) >= 4 and len(b) >= 4 and difflib.SequenceMatcher(None, a, b).ratio() >= 0.72


def kept_spans(cs):
    fps = cs["fps"]
    return [(s["startFrame"] / fps, s["endFrame"] / fps, s["id"])
            for s in cs["segments"] if s.get("keep", 1)]


def kill_spans(overrides):
    out = []
    for k in overrides.get("kills", []):
        r = k.get("range") or [k.get("start"), k.get("end")]
        out.append((float(r[0]), float(r[1])))
    for m in overrides.get("mutes", []):
        r = m.get("range") or m.get("muteRange")
        if r:
            out.append((float(r[0]), float(r[1])))
    return sorted(out)


def mid_in(spans, t):
    for a, b, _ in spans:
        if a <= t < b:
            return (a, b)
    return None


def kill_cover(t0, t1, kills):
    dur = max(1e-9, t1 - t0)
    cov = sum(max(0.0, min(t1, b) - max(t0, a)) for a, b in kills)
    return cov / dur


def play_map(cs):
    spans = kept_spans(cs)
    fps = cs["fps"]
    starts, accs, durs = [], [], []
    acc = 0.0
    for a, b, _ in spans:
        starts.append(a); accs.append(acc); durs.append(b - a); acc += b - a
    def to_play(src):
        for i, a in enumerate(starts):
            if a <= src < a + durs[i]:
                return accs[i] + (src - a)
        return None
    return to_play, spans


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--pre", action="store_true"); ap.add_argument("--post", action="store_true")
    ap.add_argument("--builder", help="builder cutsheet (has top-level refined words)")
    ap.add_argument("--final", required=True)
    ap.add_argument("--overrides", required=True)
    ap.add_argument("--sweep", help="whisperx sweep json of the RENDER (post)")
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    if not (a.pre or a.post):
        sys.exit("pick --pre or --post")

    fin = json.load(open(a.final))
    ov = json.load(open(a.overrides))
    kills = kill_spans(ov)
    fspans = kept_spans(fin)
    report = {"silent_delete": [], "not_heard": [], "extra": []}

    if a.pre:
        b = json.load(open(a.builder))
        bws = b.get("words") or []
        if not bws:
            sys.exit("builder cutsheet carries no refined words (rule 12)")
        bspans = kept_spans(b)
        n_kept = 0
        for w in bws:
            t0, t1 = float(w["start"]), float(w["end"])
            if mid_in(bspans, (t0 + t1) / 2) is None:
                continue                       # builder already excluded it
            n_kept += 1
            if mid_in(fspans, (t0 + t1) / 2) is not None:
                continue                       # final keeps it
            if kill_cover(t0, t1, kills) >= 0.5:
                continue                       # judged deletion with a logged reason
            who = None
            for _, _, sid in fspans:
                pass
            report["silent_delete"].append({"word": w["word"], "src": [round(t0, 3), round(t1, 3)],
                                            "dur": round(t1 - t0, 3),
                                            "why": "inside a builder kept span, absent from every final kept span, not inside any logged kill/mute"})
        report["pre_summary"] = {"builder_words_in_kept": n_kept,
                                 "silent_deletes": len(report["silent_delete"])}
        json.dump(report, open(a.out, "w"), indent=1)
        print(f"PRE: {n_kept} intended words, {len(report['silent_delete'])} SILENT-DELETE")
        for x in report["silent_delete"]:
            print(f"  SILENT-DELETE '{x['word']}' src {x['src']} {x['dur']}s")
        if report["silent_delete"]:
            sys.exit(1)
        return

    # POST: independent sweep vs final cutsheet
    sw = json.load(open(a.sweep))
    words = [x for s in sw.get("segments", []) for x in s.get("words", []) if "start" in x]
    if len(words) < 1000:
        sys.exit(f"sweep has only {len(words)} words, wrong file? (rule 12)")
    to_play, _ = play_map(fin)
    bws = json.load(open(a.builder)).get("words") if a.builder else fin.get("words")
    if not bws:
        sys.exit("need --builder (or final carries words) for the intended word set")
    bspans = kept_spans(json.load(open(a.builder))) if a.builder else fspans
    heard_ok, sweep_used = 0, set()
    for w in bws:
        t0, t1 = float(w["start"]), float(w["end"])
        if mid_in(fspans, (t0 + t1) / 2) is None:
            continue
        p0, p1 = to_play(t0), to_play(t1 - 0.01)
        if p0 is None or p1 is None:
            continue
        wn = norm(w["word"])
        if not wn:
            continue
        win = [x for x in words if p0 - 0.8 <= x["start"] <= p1 + 1.0]
        hit = next((x for x in win if tok_match(norm(x.get("word", "")), wn)), None)
        if hit is not None:
            heard_ok += 1
            sweep_used.add(id(hit))
            continue
        content = len(wn) >= 3 and not FILLER.match(wn)
        report["not_heard"].append({"word": w["word"], "src": [round(t0, 3), round(t1, 3)],
                                    "play": [round(p0, 2), round(p1, 2)], "content": content})
    # EXTRA: sweep words mapping back to source where no kept durable word sits
    fin_words = bws
    for x in words:
        if id(x) in sweep_used:
            continue
        wn = norm(x.get("word", ""))
        if not wn or FILLER.match(wn):
            continue
        # sweep play time -> source through final segments (invert play_map)
        src = None
        acc = 0.0
        for sa, sb, _sid in fspans:
            d = sb - sa
            if x["start"] < acc + d + 0.6:
                src = sa + max(0.0, x["start"] - acc)
                break
            acc += d
        if src is None:
            continue
        near = [w for w in fin_words if abs((float(w["start"]) + float(w["end"])) / 2 - src) < 0.8]
        if any(tok_match(wn, norm(w["word"])) for w in near):
            continue
        report["extra"].append({"word": x.get("word"), "play": [round(x["start"], 2), round(x["end"], 2)],
                                "src_est": round(src, 2)})
    total = sum(1 for w in bws if mid_in(fspans, (float(w["start"]) + float(w["end"])) / 2) is not None)
    report["post_summary"] = {"kept_durable_words": total, "heard": heard_ok,
                              "not_heard_content": sum(1 for i in report["not_heard"] if i["content"]),
                              "extra": len(report["extra"])}
    json.dump(report, open(a.out, "w"), indent=1)
    print(f"POST: {heard_ok}/{total} durable words heard independently, "
          f"{report['post_summary']['not_heard_content']} content NOT-HEARD, {len(report['extra'])} EXTRA")
    for i in report["not_heard"]:
        if i["content"]:
            print(f"  NOT-HEARD '{i['word']}' src {i['src']} play {i['play']}")


if __name__ == "__main__":
    main()
