#!/usr/bin/env python3
"""Pair-level join resolver: fixes CHOPPED WORDS at cutsheet joins.

Runs on top of the energy snapper (snap_edges.py). For each source-adjacent
kept pair X->Y the deleted span is (X.endFrame, Y.startFrame). A join is BAD
when the deleted span partially deletes a sounding raw word (>=40ms of its
voiced energy deleted) or the kept edges slice a word the kept text owns.

Raw word w vs span (t0,t1), by where it sits:
  A straddles t0 (word started before X's end, still sounding):
      owned by X      -> EXTEND X past w.end            (release completion)
      owned by Y only -> RETRACT X before w.start AND PULL Y to the same
                         frame (merge: word whole on Y's side, gap absorbed)
      owned by neither-> RETRACT X before w.start        (whole word deleted)
  B straddles t1 (word starts inside the gap, sounding at Y's head):
      owned by Y only -> PULL Y back before w.start
      owned by X only -> EXTEND X past w.end             (word belongs to X)
      owned by neither-> PUSH Y past w.end (kept X audio never contained the
                         word; only Y's fragment at t1 goes)
  C fully inside span: judged deletion, stays deleted UNLESS the segment text
      keeps the word (builder slip) and the gap is <= --close-max: restore by
      extending/pulling on the owning side.

Ownership: LCS-align a segment's kept TEXT tokens to durable word tokens in
its window (+-0.6s); unmatched durable words (deleted retakes, stutters,
neighbour bleed) own nothing. Raw word belongs to the segment when its centre
is within 0.45s of an owned durable word and the token matches.

Fences (rule 12, all from cutsheet + overrides): kill interiors (never land
inside a judged kill; whole-kill absorption allowed), section beats (keep
--beat-keep of the pause each side, never cross the gap), source adjacency
(X never passes Y's start except merging; never overlap any kept span),
--max-walk, min 0.3s kept span, tailHold frame. Edges that cannot resolve are
UNRESOLVED, never guessed. After all moves the defect scan re-lists any join
still partially deleting a sounding word; those go to human review.

    python3 join_fix.py --cutsheet cutsheet-v7.json --audio voice-a-16k.wav \
        --words transcript.json --words2 whisperx-raw-aligned/voice-a-16k.json \
        --overrides cut-overrides.json --out cutsheet-v7.json \
        --report join-fixes.json [--backup X] [--dry]

Rule 12: self-checks sum(outFrames)==totalFrames and audio length vs cutsheet
source end before working; post-checks no source overlap; rewrites
totalFrames from outFrames; screen frames carried by recorded lead delta.
"""
import argparse, bisect, json, re, sys, wave, difflib
import numpy as np

norm = lambda w: re.sub(r"[^a-z0-9']", "", (w or "").lower())
PREF_ONSET = 0.03   # margin before a word start
PREF_TAIL = 0.05    # margin after a word end


def tok_match(t, r):
    if not t or not r:
        return False
    if t == r:
        return True
    if len(t) >= 3 and (r.startswith(t) or t.startswith(r)):
        return True
    if len(t) >= 4 and len(r) >= 4 and difflib.SequenceMatcher(None, t, r).ratio() >= 0.72:
        return True
    return False


def lcs_owned(text_tokens, dw):
    n, m = len(text_tokens), len(dw)
    if n * m > 400000 or m == 0:
        return dw
    dp = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(1, n + 1):
        t = text_tokens[i - 1]
        for j in range(1, m + 1):
            dp[i][j] = dp[i - 1][j - 1] + 1 if tok_match(t, dw[j - 1][2]) else max(dp[i - 1][j], dp[i][j - 1])
    own = []
    i, j = n, m
    while i > 0 and j > 0:
        if tok_match(text_tokens[i - 1], dw[j - 1][2]) and dp[i][j] == dp[i - 1][j - 1] + 1:
            own.append(dw[j - 1]); i -= 1; j -= 1
        elif dp[i - 1][j] >= dp[i][j - 1]:
            i -= 1
        else:
            j -= 1
    return own[::-1]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--cutsheet", required=True)
    ap.add_argument("--audio", required=True)
    ap.add_argument("--words", required=True)
    ap.add_argument("--words2", required=True)
    ap.add_argument("--overrides", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--report", required=True)
    ap.add_argument("--backup", default="")
    ap.add_argument("--dry", action="store_true")
    ap.add_argument("--voice-db", type=float, default=20.0)
    ap.add_argument("--low-ms", type=int, default=30)
    ap.add_argument("--beat-keep", type=float, default=1.0)
    ap.add_argument("--close-max", type=float, default=1.3)
    ap.add_argument("--max-walk", type=float, default=1.5)
    a = ap.parse_args()

    cs = json.load(open(a.cutsheet))
    fps = cs["fps"]
    segs = [s for s in cs["segments"] if s.get("keep", True)]
    tot = sum(s.get("outFrames", s["endFrame"] - s["startFrame"]) for s in segs)
    if tot != cs["totalFrames"]:
        sys.exit(f"self-check: sum outFrames {tot} != totalFrames {cs['totalFrames']}")
    sdelta = {s["id"]: (
        s["screenStartFrame"] - s["startFrame"] if (s.get("screen") and s.get("screenStartFrame") is not None) else None,
        s["screenEndFrame"] - s["endFrame"] if (s.get("screen") and s.get("screenEndFrame") is not None) else None)
        for s in segs}
    if a.backup and not a.dry:
        json.dump(cs, open(a.backup, "w"), indent=1)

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
    NL = max(1, int(round(a.low_ms / 10)))
    nmax = len(db)

    ov_pre = json.load(open(a.overrides))
    kills = sorted((float(k["range"][0]), float(k["range"][1]))
                   for k in ov_pre.get("kills", []) if k.get("session", "a") == "a")
    # Rule 12 (2026-12-09, 2.6-first-act): the builder's own drop record (filler, repeat,
    # retake-first-copy and judged drops, each decided on the AUDIO) is the authoritative
    # log of deleted speech. Without it in the mask, a duplicate ("eventually eventually")
    # whose first copy is judged-deleted scored as a missing-owned word and got restored,
    # playing the word twice. Mask every logged deletion, not just overrides kills.
    drops_logged = [(float(d["start"]), float(d["end"])) for d in cs.get("drops", [])]
    drops_logged += [(float(k["start"]), float(k["end"])) for k in cs.get("kills", [])]
    kills = kills + drops_logged

    def low_after(f):
        i = int(round(f / fps * 100))
        return 0 <= i and i + NL <= nmax and not voiced[i:i + NL].any()

    def low_before(f):
        i = int(round(f / fps * 100))
        return i >= 0 and not voiced[max(0, i - NL + 1):i + 1].any()

    kill_mask = np.zeros(nmax, bool)
    for ks, ke in kills:
        kill_mask[max(0, int(ks * 100)):min(nmax, int(ke * 100))] = True

    def voiced_ms(t0, t1):
        i0 = max(0, int(round(t0 * 100))); i1 = min(nmax, int(round(t1 * 100)))
        return 10.0 * int(voiced[i0:i1].sum()) if i1 > i0 else 0.0

    def voiced_excl(t0, t1):
        """voiced ms excluding judged-kill interiors (deleted by verdict, not by us)"""
        i0 = max(0, int(round(t0 * 100))); i1 = min(nmax, int(round(t1 * 100)))
        if i1 <= i0:
            return 0.0
        v = voiced[i0:i1] & ~kill_mask[i0:i1]
        return 10.0 * int(v.sum())

    raw = json.load(open(a.words2))
    rw = sorted((float(x["start"]), float(x["end"]), x.get("word", ""))
                for s in raw["segments"] for x in s.get("words", [])
                if "start" in x and "end" in x)
    rw_starts = [w[0] for w in rw]

    def rw_window(t0, t1):
        i = bisect.bisect_left(rw_starts, t0 - 2.0)
        out = []
        while i < len(rw) and rw[i][0] <= t1:
            if rw[i][1] >= t0:
                out.append(rw[i])
            i += 1
        return out

    dur = json.load(open(a.words))
    # Rule 12 (2026-12-09, 2.6-first-act): the ownership model was silently STARVED when --words
    # was pointed at a cutsheet (words live top-level there, not in segments[].words). Zero durable
    # words meant every real word read as "owned by nobody", the LCS guard never fired, and clean-seam
    # moves deleted voiced words ("the third dimension," vanished from the render). Accept both
    # shapes and fail loud if the model would be blind.
    _dw = ([x for x in dur.get("words", []) if "start" in x and "end" in x]
           or [x for sd in dur.get("segments", []) for x in sd.get("words", [])
               if "start" in x and "end" in x])
    dw_all = sorted((float(x["start"]), float(x["end"]), norm(x.get("word", ""))) for x in _dw)
    if len(dw_all) < 500:
        sys.exit(f"rule 12: --words {a.words} yields only {len(dw_all)} timed words; the ownership "
                 "model would be blind and delete real words. Pass transcript.json (segments[].words) "
                 "or a cutsheet carrying top-level words.")
    dw_starts = [w[0] for w in dw_all]

    def dw_window(t0, t1):
        i = bisect.bisect_left(dw_starts, t0 - 2.0)
        out = []
        while i < len(dw_all) and dw_all[i][0] <= t1:
            if dw_all[i][1] >= t0:
                out.append(dw_all[i])
            i += 1
        return out


    own_cache = {}

    def owned_set(s):
        sid = s["id"]
        if sid not in own_cache:
            # 1.2 s each side, not 0.6: WhisperX segment heads start late (the builder's own
            # comment: "its starts run late"), so the first real words of a segment sat outside
            # a 0.6 s window and read as unowned, vetoing the correct head pull ("create an"
            # at 871.0 against a segment starting 872.067). The shadow guard in owned_by keeps
            # the wider net from claiming a neighbour's or a deleted retake's copy.
            t0, t1 = s["start"] - 1.2, s["end"] + 1.2
            dw = [x for x in dw_all if t0 <= (x[0] + x[1]) / 2 <= t1]
            toks = [norm(t) for t in s["text"].split() if norm(t)]
            own = lcs_owned(toks, dw)
            if len(own) < 0.5 * max(1, len(toks)):
                ts = set(toks)
                own = [x for x in dw if any(tok_match(t, x[2]) for t in ts)]
            own_cache[sid] = own
        return own_cache[sid]

    def _dist_to_span(s, c):
        if c < s["start"]:
            return s["start"] - c
        if c > s["end"]:
            return c - s["end"]
        return 0.0

    def owned_by(s, w):
        """Raw word w belongs to kept segment s when its token matches an LCS-owned durable
        word near it. Two guards added 2026-12-09 (2.6-first-act) after v3 shipped words
        deleted and words doubled:
          * centre slop 0.7 s -> 0.45 s, the value the module docstring always claimed;
          * a word lying wholly OUTSIDE the kept span is owned only when no same-token
            durable word sits closer to that span. Stutter/retake pairs ("you, you",
            "eventually eventually") otherwise made the resolver claim the deleted first
            copy, restore it, and play the word twice, while vetoing the correct deletion
            of a duplicate elsewhere in the cut."""
        if s is None:
            return False
        c = (w[0] + w[1]) / 2.0
        own = owned_set(s)
        if not own:
            return False
        lo, hi = c - 2.0, c + 2.0
        for ds, de, dn in own:
            if abs((ds + de) / 2.0 - c) > 0.45 or not tok_match(dn, norm(w[2])):
                continue
            if _dist_to_span(s, c) > 0.02:
                shadowed = False
                for o in dw_all:
                    oc = (o[0] + o[1]) / 2.0
                    if oc < lo or oc > hi or o is (ds, de, dn):
                        continue
                    if not tok_match(dn, o[2]):
                        continue
                    if abs(oc - c) > 0.9:
                        continue
                    if _dist_to_span(s, oc) < _dist_to_span(s, c):
                        shadowed = True
                        break
                if shadowed:
                    continue
            return True
        return False

    ov = ov_pre
    th = ov.get("tailHold")
    max_frame = int(th["frame"]) if isinstance(th, dict) else 10 ** 9
    beats = [(float(b["prev"][1]), float(b["next"][1])) for b in ov.get("beats", [])]

    def inside_kill(t):
        return any(ks + 0.01 < t < ke - 0.01 for ks, ke in kills)

    def beat_clamp(t_ref):
        """(min_t, max_t) allowed for a boundary near the beat gaps."""
        lo, hi = -10.0, 10.0 ** 9
        for pe, ns in beats:
            if pe - 0.35 <= t_ref <= ns + 0.35:
                keep = a.beat_keep if (ns - pe) <= 3.0 else a.beat_keep
                lo = max(lo, pe + keep - 0.02)
                hi = min(hi, ns - keep + 0.02)
        return lo, hi

    log, unresolved = [], []

    def push(s, side, frame, why, tag):
        frame = int(frame)
        min_span = int(0.3 * fps)
        if side == "tail":
            if frame <= s["startFrame"] + min_span or frame == s["endFrame"]:
                return False
            s["endFrame"] = frame; s["end"] = round(frame / fps, 4)
        else:
            if frame >= s["endFrame"] - min_span or frame == s["startFrame"]:
                return False
            s["startFrame"] = frame; s["start"] = round(frame / fps, 4)
        s["outFrames"] = s["endFrame"] - s["startFrame"]
        log.append({"pair": tag, "id": s["id"], "edge": side, "to": frame, "why": why})
        return True

    src = sorted(segs, key=lambda s: s["startFrame"])
    TOL = 60.0          # ms of fragment accepted as clean

    def frag_ms(fx, fy, X, Y):
        """worst audible fragment for join (fx,fy): kept-side straddles at the
        two boundaries and deleted-side partials."""
        t0, t1 = fx / fps, fy / fps
        merged = (fx == fy)
        worst = 0.0
        detail = []
        for w in rw_window(t0 - 0.35, t1 + 0.35):
            if merged:
                return 0.0, ["merge-continuous"] if fx != f or fy != g else []
            # X tail cuts a word mid-sound: audible portion lost past fx. The slice kept
            # by Y's head (fy..w1) plays anyway, so only the gap-side slice counts (2026-12-09:
            # the unclamped measure hallucinated a 840 ms loss at s101/s102 whose onset sat
            # in X's own kept span, and the resolver opened a 2.6 s merge that ate the builder's
            # "an attention, ... encoded" to escape a fragment that was never lost).
            if w[0] < fx / fps - 0.02 and w[1] > fx / fps + 0.02:
                m = voiced_excl(fx / fps, min(w[1], fy / fps))
                if m > worst:
                    worst = m; detail = [f"Xtail-frag:{w[2]}@{round(m)}"]
            # Y head starts inside a word: portion lost before fy. The slice kept by X's
            # tail (w0..fx) plays anyway.
            if w[0] < fy / fps - 0.02 and w[1] > fy / fps + 0.02:
                m = voiced_excl(max(w[0], fx / fps), fy / fps)
                if m > worst:
                    worst = m; detail = [f"Yhead-frag:{w[2]}@{round(m)}"]
            # deleted span removes part of a sounding word
            dm = voiced_excl(max(w[0], t0), min(w[1], t1))
            if dm >= 40 and (w[0] < t0 - 0.02 or w[1] > t1 + 0.02):
                if dm > worst:
                    worst = dm; detail = [f"del-partial:{w[2]}@{round(dm)}"]
            elif dm >= TOL and (t1 - t0) <= a.close_max:
                # fully deleted word the kept text owns: a builder slip, restore.
                # Words inside a logged drop/kills (filler, judged retake copy) are
                # judged deletions; restoring them would reanimate what was heard dead.
                if (not inside_kill((w[0] + w[1]) / 2.0)) and (owned_by(X, w) or owned_by(Y, w)):
                    if dm > worst:
                        worst = dm; detail = [f"missing-owned:{w[2]}@{round(dm)}"]
        return worst, detail

    def ok_boundaries(fx, fy, X, Y, f, g, gap):
        min_x = min(int(0.3 * fps), g - 1 - X["startFrame"] if X["id"] == Y["id"] else X["endFrame"] - X["startFrame"])
        if fx < X["startFrame"] + min(min_x, 1):
            return False
        if fy > Y["endFrame"] - min(min(int(0.3 * fps), Y["endFrame"] - Y["startFrame"]), 1):
            return False
        if fx < (X["endFrame"] - int(a.max_walk * fps)) or fx > (X["endFrame"] + int(a.max_walk * fps)):
            return False
        if fy < (Y["startFrame"] - int(a.max_walk * fps)) or fy > (Y["startFrame"] + int(a.max_walk * fps)):
            return False
        if fy < fx:
            return False
        if fx > g and gap > a.close_max:
            return False                      # extension into a judged big gap
        if fx > g and fy != fx:
            return False                      # only merges may cross Y start
        if (g - fy) > int(a.close_max * fps) and fy >= fx and (g - fy) > 1:
            return False                      # pulling Y head absorbs > close_max of gap
        # judged pauses: movement may not deepen a pause intrusion beyond 0.5s
        for pe, ns in beats:
            if (ns - pe) <= 1.0:
                continue
            if not (pe - 0.35 <= f / fps <= ns + 0.35 or pe - 0.35 <= g / fps <= ns + 0.35):
                continue
            xt, yt = fx / fps, fy / fps
            if fx > f and xt > max(f / fps, pe + 0.5):
                return False
            if fy < g and yt < min(g / fps, ns - 0.5):
                return False
            if xt >= ns or yt <= pe:
                return False                    # never cross the far edge
        # reanimation guard: audio newly kept by a boundary move must be
        # owned by X/Y text (a judged retake or stutter stays deleted)
        spans = []
        if fx > f:
            spans.append((f / fps, fx / fps))
        if fy < g:
            spans.append((fy / fps, g / fps))
        for a_t, b_t in spans:
            if b_t <= a_t:
                continue
            seen = set()
            for w in rw_window(a_t - 0.05, b_t + 0.05) + dw_window(a_t - 0.05, b_t + 0.05):
                if w in seen or w[1] <= a_t + 0.02 or w[0] >= b_t - 0.02:
                    continue
                seen.add(w)
                if voiced_excl(w[0], w[1]) < TOL:
                    continue
                # never reanimate a judged deletion: LCS ownership can match the killed
                # first copy of a retake (durable keeps both copies), which would play
                # the word twice
                if inside_kill((w[0] + w[1]) / 2.0):
                    return False
                if not (owned_by(X, w) or owned_by(Y, w)):
                    return False
        # newly-deleted guard (2026-12-09, 2.6-first-act): a move that SHRINKS a kept
        # side must not delete a whole voiced word the kept text owns. frag_ms scored only
        # straddlers, so v3 deleted 31 owned words ("the third dimension,") via "clean seam"
        # moves that this guard vetoes: the edge stays put and the join is reported
        # UNRESOLVED for a judged edge instead of being silently eaten.
        dels = []
        if fx < f:
            dels.append((fx / fps, f / fps))
        if fy > g:
            dels.append((g / fps, fy / fps))
        for a_t, b_t in dels:
            if b_t <= a_t:
                continue
            for w in rw_window(a_t - 0.05, b_t + 0.05):
                if w[0] < a_t - 0.02 or w[1] > b_t + 0.02:
                    continue                 # straddlers are frag_ms' business
                if voiced_excl(w[0], w[1]) < 80:
                    continue
                if inside_kill((w[0] + w[1]) / 2.0):
                    continue                 # already a judged deletion (filler/retake copy)
                if owned_by(X, w) or owned_by(Y, w):
                    return False
        if fx > max_frame or fy > max_frame:
            return False
        return True

    def cands(fr, lo, hi):
        t = fr / fps
        c = {fr}
        for w in rw_window(t - 0.8, t + 0.8):
            if w[1] > t - 0.8 and w[0] < t + 0.8:
                for x in (w[0] - PREF_ONSET, w[1] + PREF_TAIL):
                    v = int(round(x * fps))
                    if lo <= v <= hi:
                        c.add(v)
        return sorted(c)

    for X, Y in zip(src, src[1:]):
        tag = f"{X['id']}->{Y['id']}"
        for _pass in range(4):
            f, g = X["endFrame"], Y["startFrame"]
            if g < f:
                sys.exit(f"inverted join {tag}")
            gap = (g - f) / fps
            worst0, det0 = frag_ms(f, g, X, Y)
            fence_ok = ok_boundaries(f, g, X, Y, f, g, gap)
            if worst0 <= TOL and fence_ok:
                break
            lo_f = max(X["startFrame"] + int(0.3 * fps), f - int(a.max_walk * fps))
            # tail may pass Y start only via a merge (fy == fx); ok_boundaries
            # enforces adjacency, so the candidate range can be generous
            hi_f = min(f + int(a.max_walk * fps), max_frame)
            lo_g = max(0, Y["startFrame"] - int(a.max_walk * fps))
            hi_g = min(Y["endFrame"] - int(0.3 * fps), g + int(a.max_walk * fps), max_frame)
            best = (worst0, 0.0, f, g, det0)
            for fx in cands(f, lo_f, hi_f):
                for fy in cands(g, max(lo_g, fx), hi_g):
                    if (fx, fy) == (f, g):
                        continue
                    if not ok_boundaries(fx, fy, X, Y, f, g, gap):
                        continue
                    wst, det = frag_ms(fx, fy, X, Y)
                    if wst > best[0]:
                        continue
                    extra_del = 0.0
                    extra_del += max(0.0, (fx - f) / fps) * -1 if fx < f else 0.0
                    extra_del = max(0.0, (f - fx) / fps) + max(0.0, (fy - g) / fps)
                    tie = 0.05 * extra_del + 0.01 * (abs(fx - f) + abs(fy - g)) / fps
                    if (wst, tie) < (best[0], best[1]):
                        best = (wst, tie, fx, fy, det)
            _, _, fx, fy, det = best
            if (fx, fy) == (f, g):
                unresolved.append({"pair": tag, "frag_ms": round(worst0), "detail": det0,
                                   "span": [round(f / fps, 3), round(g / fps, 3)]})
                break
            if fx != f:
                push(X, "tail", fx, f"clean seam ({'+'.join(det0[:2])})", tag)
            if fy != g:
                push(Y, "head", fy, f"clean seam ({'+'.join(det0[:2])})", tag)
            if fx == fy and fx != f and fx != g:
                pass  # merged

    # ---------- post: order, screen deltas, total ----------
    for s in segs:
        d0, d1 = sdelta[s["id"]]
        if d0 is not None:
            s["screenStartFrame"] = s["startFrame"] + d0
        if d1 is not None:
            s["screenEndFrame"] = s["endFrame"] + d1
    src2 = sorted(segs, key=lambda s: s["startFrame"])
    for x, y in zip(src2, src2[1:]):
        if y["startFrame"] < x["endFrame"]:
            sys.exit(f"overlap after resolve: {x['id']}->{y['id']} ({x['endFrame']}>{y['startFrame']})")

    defects = []
    for X, Y in zip(src2, src2[1:]):
        f2, g2 = X["endFrame"], Y["startFrame"]
        if g2 <= f2:
            continue
        t0, t1 = f2 / fps, g2 / fps
        for w in rw_window(t0 - 0.1, t1 + 0.1):
            if w[1] <= t0 + 0.005 or w[0] >= t1 - 0.005:
                continue
            dm = voiced_excl(max(w[0], t0), min(w[1], t1))
            if dm < TOL:
                continue
            if w[0] < t0 - 0.02 or w[1] > t1 + 0.02:
                defects.append({"pair": f"{X['id']}->{Y['id']}",
                                "span": [round(t0, 3), round(t1, 3)],
                                "word": w[2], "wspan": [round(w[0], 3), round(w[1], 3)],
                                "deleted_ms": round(dm),
                                "ownedX": owned_by(X, w), "ownedY": owned_by(Y, w)})
    cs["totalFrames"] = sum(s.get("outFrames", s["endFrame"] - s["startFrame"]) for s in segs)
    print(f"{len(log)} moves; defects remaining: {len(defects)}; unresolved: {len(unresolved)}")
    print(f"total {cs['totalFrames']} frames, {cs['totalFrames']/fps/60:.2f} min")
    for e in log:
        print("  MOVE", e["pair"], e["id"], e["edge"], "->", e["to"] / fps, "|", e["why"])
    for d in defects:
        print("  DEFECT", d)
    for u in unresolved:
        print("  UNRESOLVED", u)
    if not a.dry:
        json.dump(cs, open(a.out, "w"), indent=1)
        json.dump({"floor_db": round(floor, 1), "moves": log, "unresolved": unresolved,
                   "defects": defects, "new_total_frames": cs["totalFrames"]}, open(a.report, "w"), indent=1)


main()
