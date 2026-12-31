#!/usr/bin/env python3
"""YouTube subtitles (.srt) for sovereign-ai-desk-edition.

Built from outputs/transcript-cut.json, the same cut-aligned word list every
other gate reads, so the subs cannot drift from the audio (CLAUDE.md rule 11:
content from the durable record, not re-transcribed again). Cue assembly:
sentence first, then clause breaks on commas, capped at 2 lines of <=44
characters and 7 seconds. Verbatim text, punctuation as spoken; no burn-ins
exist in the video (long form ships clean), so this file is the only caption
surface until YouTube's auto track is replaced.

Rebuild: python3 graphics-build/make_srt.py
"""
import json, os

JOB = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORDS = json.load(open(os.path.join(JOB, "outputs", "transcript-cut.json")))["words"]
OUT = os.path.join(JOB, "publish", "sovereign-ai-desk-edition.srt")

MAX_CHARS = 88          # two lines of 44
MAX_SECS = 7.0
SOFT = 4.5              # prefer breaking here when a clause boundary exists
SENT_END = (".", "!", "?")
CLAUSE = (",", ";", ":")
# Sequence-level rewrites applied to the WORD LIST before any splitting, so a
# term can never straddle a cue. WhisperX put periods inside "Qwen3.8" and
# "github.com" and heard the handle badly; these spans collapse to one token.
TOKEN_FIXES = [
    (["QN3.", "8"], "Qwen3.8"),
    (["GitHub.", "com", "slash", "snoojeroo", "potty."], "github.com/snudurupati."),
]

def fix_tokens(words):
    out, i = [], 0
    while i < len(words):
        for seq, rep in TOKEN_FIXES:
            if [w["word"] for w in words[i:i + len(seq)]] == seq:
                merged = dict(words[i]); merged["word"] = rep
                merged["end"] = words[i + len(seq) - 1]["end"]
                out.append(merged); i += len(seq)
                break
        else:
            out.append(words[i]); i += 1
    return out

WORDS = fix_tokens(WORDS)
FALSE_STOPS = set()   # sentence-split false stops, if any new ones appear

# Mishear map, brand style (heard -> correct), applied to cue TEXT only.
# transcript-cut.json stays the durable WhisperX record, untouched (rule 1:
# transcribe once, ever; rule 11: gates read it). These are WhisperX mishearings
# of terms this video is ABOUT, each verified against narration-draft.md and
# the house glossary: "MaxNumSex" is --max-num-seqs, "snoojeroo potty" is the
# author's GitHub handle, "Budai" is the Buddhi vault. "cloud" is NOT touched:
# here it genuinely means cloud.
import re as _re
FIXES = [
    (_re.compile(r"GitHub\. com slash snoojeroo potty"), "github.com/snudurupati"),
    (_re.compile(r"\bQN3\.? 8\b"), "Qwen3.8"),
    (_re.compile(r"\bFlashNext\b|\bflashnext\b|\bflash next\b|\bFlash Next\b"), "Flash-Next"),
    (_re.compile(r"\bufwill\b"), "UFW"),            # heard "uf will" = UFW
    (_re.compile(r"\bUFWA\b"), "UFW"),
    (_re.compile(r"\bMaxModelLen\b"), "max-model-len"),
    (_re.compile(r"\bMaxNumSex\b"), "max-num-seqs"),
    (_re.compile(r"\bdeep seek\b|\bDeep Seek\b"), "DeepSeek"),
    (_re.compile(r"\btail scale\b|\bTail Scale\b"), "Tailscale"),
    (_re.compile(r"\bBudai\b"), "Buddhi"),
    (_re.compile(r"\bVLLM\b"), "vLLM"),
    (_re.compile(r"\bmacbook pro\b|\bMacbook Pro\b"), "MacBook Pro"),
    (_re.compile(r"\bfp4\b"), "FP4"),
    (_re.compile(r"\bkv cache\b"), "KV cache"),
    (_re.compile(r"(?<![\w.])\bi\b(?![\w.])"), "I"),  # the single lowercase pronoun
]
def wrap(text, width=44):
    """Wrap to at most two lines on spaces. Greedy first; if greedy overflows
    into three lines, split at the word boundary closest to the middle so both
    lines stay near balanced (YouTube tolerates ~46 chars per line)."""
    words = text.split()
    if len(text) <= width:
        return [text]
    best, line = [], ""
    for w in words:
        if line and len(line) + 1 + len(w) > width:
            best.append(line); line = w
        else:
            line = line + " " + w if line else w
    if line:
        best.append(line)
    if len(best) <= 2:
        return best
    mid, bestpair, err = len(words) / 2, None, 1e9
    for k in range(1, len(words)):
        a, b = " ".join(words[:k]), " ".join(words[k:])
        e = abs(len(a) - len(b))
        if e < err:
            err, bestpair = e, (a, b)
    return list(bestpair)

def cue_text(words):
    t = " ".join(w["word"] for w in words)
    for rx, rep in FIXES:
        t = rx.sub(rep, t)
    return t

def ts(t):
    ms = int(round(t * 1000))
    h, r = divmod(ms, 3600000); m, r = divmod(r, 60000); s, ms = divmod(r, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"

def build():
    # sentence blocks
    blocks, cur = [], []
    for i, w in enumerate(WORDS):
        cur.append(w)
        nxt = WORDS[i + 1]["word"] if i + 1 < len(WORDS) else ""
        if w["word"].endswith(SENT_END) and (w["word"].lower(), nxt.lower()) not in FALSE_STOPS:
            blocks.append(cur); cur = []
    if cur:
        blocks.append(cur)

    cues = []
    for b in blocks:
        # split block into cues
        start = 0
        while start < len(b):
            end = start
            last_ok = start
            for i in range(start, len(b)):
                seg = b[start:i + 1]
                chars = len(cue_text(seg))
                secs = seg[-1]["end"] - seg[0]["start"]
                if chars > MAX_CHARS or secs > MAX_SECS:
                    break
                end = i
                if (secs >= SOFT or chars > MAX_CHARS - 24) and b[i]["word"].endswith(CLAUSE):
                    last_ok = i
            if end == start:      # single word longer than cap: take it anyway
                end = min(start, len(b) - 1)
            if last_ok > start:   # prefer ending on a clause comma
                end = last_ok
            # never break between the two words of a false-stop pair
            while end + 1 < len(b) and (b[end]["word"].lower(),
                                        b[end + 1]["word"].lower()) in FALSE_STOPS:
                end += 1
            cues.append(b[start:end + 1])
            start = end + 1
    return cues

def main():
    cues = build()
    # sanity: monotonic, no overlap
    for a, bx in zip(cues, cues[1:]):
        assert a[0]["start"] < bx[0]["start"], (a[0]["word"], bx[0]["word"])
    lines = []
    texts = [cue_text(c) for c in cues]        # fixes applied exactly once per cue
    for i, (c, txt) in enumerate(zip(cues, texts), 1):
        lines.append(str(i))
        lines.append(f"{ts(c[0]['start'])} --> {ts(c[-1]['end'])}")
        lines += wrap(txt)
        lines.append("")
    with open(OUT, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))
    total = sum(len(c) for c in cues)
    assert total == len(WORDS), (total, len(WORDS))
    over = sum(1 for c, t in zip(cues, texts)
               if len(t) > MAX_CHARS or c[-1]["end"] - c[0]["start"] > MAX_SECS)
    print(f"wrote {OUT}: {len(cues)} cues, {total} words, caps kept: {over == 0}")
    avg = sum(c[-1]["end"] - c[0]["start"] for c in cues) / len(cues)
    print(f"avg cue {avg:.2f}s, first [{texts[0]}], last [{texts[-1]}]")
    body = "\n".join(texts)
    heard = ["QN3", "ufwill", "UFWA", "MaxModelLen", "MaxNumSex", "deep seek",
             "tail scale", "Budai", "VLLM", "macbook pro", "fp4", "kv cache",
             "snoojeroo", "flash next", "flashnext", "slash snoo"]
    left = [h for h in heard if h in body]
    print("leftover heard forms:", left or "none")

if __name__ == "__main__":
    main()
