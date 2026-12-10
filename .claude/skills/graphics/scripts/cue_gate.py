#!/usr/bin/env python3
"""Plan-time cue gate: every part's spoken cues must fall inside its window.

Style rule: "a cue that falls outside its own part renders nothing and errors
nowhere." This runs on the PLAN, before the human sees it, so a part whose cue
windows are wrong never reaches sign-off. Rule 12: every input is an argument.

Each part carries "cues": [[t0, t1], ...] as measured from transcript-cut.json.
The gate re-checks each cue against the transcript (a cue whose midpoint has no
word is a hallucinated cue) and fails when a cue is not contained by
[start - lead, end - hold].
"""
import argparse, json, sys

LEAD = 0.5   # part starts this far before its first cue
HOLD = 1.2   # part holds this far after its last cue


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("cutsheet")
    ap.add_argument("--transcript", required=True)
    a = ap.parse_args()

    parts = json.load(open(a.cutsheet))["parts"]
    words = json.load(open(a.transcript))["words"]

    errs = []
    for p in parts:
        cues = p.get("cues")
        if cues is None:
            errs.append(f"{p['id']}: no cues declared (every part is cue-locked)")
            continue
        if not cues:
            errs.append(f"{p['id']}: empty cue list")
            continue
        # 1. cue is real: a word midpoint exists inside it
        for c in cues:
            t0, t1 = c
            if not any(t0 <= (w["start"] + w["end"]) / 2 <= t1 for w in words):
                errs.append(f"{p['id']}: cue {t0}-{t1} contains no spoken word")
        # 2. cue is inside the part's live window. A part starting at 0 has its
        # head pad clamped by the footage start (same semantics as the preview
        # seek), so the lead budget cannot apply there.
        live0, live1 = (0.0 if p["start"] <= 0 else p["start"] + LEAD), p["end"] - HOLD
        # Documented hold waiver: a demo-scene part whose end is clamped by the
        # demo exit (marks clip there; the zoom carries the frame) cannot keep the
        # 1.2s hold. The exemption must be declared, never implied (rule 12).
        if p.get("endClampedBy") == "demo-exit" and (p.get("builtBy") or "").startswith("demo_scene"):
            live1 = p["end"] + 0.05
        for c in cues:
            if c[0] < live0 - 0.05 or c[1] > live1 + 0.05:
                errs.append(
                    f"{p['id']}: cue {c[0]}-{c[1]} outside live window "
                    f"{live0:.2f}-{live1:.2f} (start+{LEAD}, end-{HOLD})")
        first = min(c[0] for c in cues)
        last = max(c[1] for c in cues)
        if first - p["start"] > LEAD + 0.6:
            errs.append(f"{p['id']}: starts {first - p['start']:.2f}s before its first cue "
                        f"(lead budget {LEAD}+0.6). Dead air with a graphic on screen.")

    ids = {p["id"] for p in parts}
    if len(ids) != len(parts):
        errs.append("duplicate part ids")

    print(f"{len(parts)} parts cue-checked against {a.transcript}")
    if errs:
        print("FAIL")
        for e in errs:
            print("  " + e)
        sys.exit(1)
    print("PASS: every cue is real and lives inside its part window")


if __name__ == "__main__":
    main()
