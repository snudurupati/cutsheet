#!/usr/bin/env python3
"""Scope the v3 judging round to what actually changed (rule 14: a fix costs what it touches).

The v3 render differs from v2 only in the source regions where segments or edges
moved. Everywhere else the played audio is the same source content, so the v2
judge verdicts carry. Inside changed regions, items need fresh verdicts.

Play times shifted between v2 and v3 (whole blocks deleted), so carry-matching is
by SOURCE time: each item's play time is mapped back to source time through its
own cutsheet, then matched to a v2 verdict of the same kind within a tolerance.

  python3 scope_judge.py --pack judge-pack-v3.json \
      --v2-verdicts judge-verdicts-v2.json --v2-cutsheet cutsheet-v2-fixed.json \
      --cutsheet cutsheet-v3-patched.json --changed changed-regions-v3.json \
      --out judge-pack-v3-scoped.json --verdicts-out judge-verdicts-v3-carried.json
"""
import argparse, json


def segs_of(cs):
    fps = cs["fps"]
    return [(s["startFrame"] / fps, s["endFrame"] / fps)
            for s in cs["segments"] if s.get("keep", 1)]


def make_play_to_src(segs):
    def play_to_src(t):
        acc = 0.0
        for s0, s1 in segs:
            d = s1 - s0
            if t < acc + d:
                return s0 + (t - acc)
            acc += d
        return None
    return play_to_src


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--pack", required=True)
    ap.add_argument("--v2-verdicts", required=True)
    ap.add_argument("--v2-cutsheet", required=True)
    ap.add_argument("--cutsheet", required=True)
    ap.add_argument("--changed", required=True, help="[[srcStart,srcEnd],...] source ranges that changed")
    ap.add_argument("--out", required=True)
    ap.add_argument("--verdicts-out", required=True)
    ap.add_argument("--tol", type=float, default=1.5, help="carry match tolerance in source seconds")
    a = ap.parse_args()

    pack = json.load(open(a.pack))
    v2v = json.load(open(a.v2_verdicts))["items"]
    cs3 = json.load(open(a.cutsheet))
    cs2 = json.load(open(a.v2_cutsheet))
    changed = json.load(open(a.changed))

    p3 = make_play_to_src(segs_of(cs3))
    p2 = make_play_to_src(segs_of(cs2))

    def in_changed(src):
        return any(lo - 1.0 <= src <= hi + 1.0 for lo, hi in changed)

    v2src = []
    for it in v2v:
        s = p2(it["t"])
        if s is not None:
            v2src.append((it["kind"], s, it))

    carried, fresh = [], []
    for it in pack:
        src = p3(it["t"])
        if src is not None and not in_changed(src):
            best, bd = None, 1e9
            for k, s, v in v2src:
                if k != it["kind"]:
                    continue
                d = abs(s - src)
                if d < bd:
                    best, bd = v, d
            if best and bd <= a.tol:
                it["verdict"] = best["verdict"]
                it["carriedEvidence"] = best.get("evidence", "")
                it["carriedFrom"] = best["id"]
                it["scope"] = "carried"
                carried.append(it)
                continue
        it["scope"] = "fresh"
        fresh.append(it)

    json.dump(pack, open(a.out, "w"), indent=1)
    json.dump({"_doc": "carried v2 verdicts for unchanged source regions; fresh items await the judge",
               "counts": {"carried": len(carried), "fresh": len(fresh)},
               "items": [{"id": c["id"], "kind": c["kind"], "t": c["t"],
                          "src": round(p3(c["t"]), 2) if p3(c["t"]) is not None else None,
                          "verdict": c["verdict"], "carriedFrom": c["carriedFrom"],
                          "evidence": c["carriedEvidence"]} for c in carried]},
              open(a.verdicts_out, "w"), indent=1)
    print(f"carried {len(carried)}, fresh {len(fresh)}")
    import collections
    print("fresh kinds:", dict(collections.Counter(i["kind"] for i in fresh)))
    for it in fresh:
        src = p3(it["t"])
        print(f"  fresh {it['id']} {it['kind']:9} t={it['t']:7.2f} src={src if src is None else round(src,2)}")


if __name__ == "__main__":
    main()
