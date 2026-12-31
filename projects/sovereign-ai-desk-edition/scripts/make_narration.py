#!/usr/bin/env python3
"""Synthesize the narration spine from transcript/narration-draft.md.

Reconstructed 2026-12-31 from the shipped artefacts (the original ad hoc
script was not saved; this restates its contract, verified against the
surviving chapter wavs):

  * TTS: Kokoro-82M, voice am_michael, speed 0.92 (DECISIONS.md line 5;
    A/B vs am_echo, author graded michael higher).
  * One wav per chapter: audio/narration/chNN-<voice>.wav, 24kHz mono
    pcm_s16le. Sentences are synthesized one at a time and joined by a
    ~1.2s silence (median measured from the shipped chapter wavs), with a
    short lead-in and tail. The shipped numbers came from an earlier kokoro
    build that is not recoverable; a fresh generation re-derives its own
    timings through whisperx, so the gap choice is a pacing decision, not a
    fidelity claim.
  * Spine: outputs/narration-spine-full.wav = ffmpeg concat of the chapter
    wavs in chapter order. Verified: with zero padding between chapters,
    cumulative durations land on every cue start in
    outputs/transcript-cut.json (ch02 first word 49.180s, ch12 last word
    1248.641s of the 1258.567s plate). The cutsheet timings ARE
    concatenated-chapter timings, so never insert gap silence here.

Chapter text = the lines under the "**Say:**" marker in each "## CHnn" block
of the draft. "**Screen:**" blocks are direction for graphics, not spoken.

Runtime setup (job-local; first run downloads the model). All four installs
are required and ordered: kokoro needs torch>=2.6, and the spaCy model must
come from the release wheel (`spacy download` silently fails under uv venvs):
  cd <job>
  export UV_CACHE_DIR=$PWD/.uv-cache
  uv venv .venv-tts --python 3.12
  uv pip install --python .venv-tts/bin/python kokoro soundfile
  uv pip install --python .venv-tts/bin/python "https://github.com/explosion/spacy-models/releases/download/en_core_web_sm-3.8.0/en_core_web_sm-3.8.0-py3-none-any.whl"
  brew install espeak-ng   # misaki needs phontab; the loader wheel ships without it

After regenerating any chapter wav, re-run scripts/align_chapters.sh so the
whisperx chapter jsons match the new delivery, then rebuild the cutsheet cues.
"""
import argparse, os, re, subprocess, sys
from pathlib import Path

# Job root: JOB=<path> overrides; the default assumes the script sits in
# <job>/scripts/ (job-local copy) or in the skill's scripts/ (canonical
# copy, run with JOB=<job>). Copy from the skill, never a sibling job.
J = Path(os.environ.get("JOB", Path(__file__).resolve().parent.parent))
DRAFT = J / "transcript/narration-draft.md"
WAVDIR = J / "audio/narration"
SPINE = J / "outputs/narration-spine-full.wav"
PY = J / ".venv-tts/bin/python"

def chapters():
    """{chapter_id: spoken_text} from the draft, in document order."""
    out, cur, mode, body = {}, None, None, []
    for line in DRAFT.read_text().splitlines():
        m = re.match(r"^## (CH\d+)\b", line)
        if m:
            if cur and mode == "say": out[cur] = "\n".join(body).strip()
            cur, mode, body = m.group(1), None, []
            continue
        if cur and re.match(r"^## ", line):  # [CONFIRM] / changelog ends the run
            if mode == "say": out[cur] = "\n".join(body).strip()
            cur, mode = None, None
            continue
        if not cur: continue
        if re.match(r"^\*\*Screen:\*\*", line): mode = "screen"; continue
        if re.match(r"^\*\*Say:\*\*", line): mode, body = "say", []; continue
        if mode == "say": body.append(line)
    if cur and mode == "say": out[cur] = "\n".join(body).strip()
    return out

SYNTH = """
import sys, re, numpy as np, soundfile as sf
from kokoro import KPipeline
SR = 24000
def trim(a, ms=60):
    thr = 0.008
    i, j = 0, len(a)
    while i < j and abs(a[i]) < thr: i += 1
    while j > i and abs(a[j-1]) < thr: j -= 1
    pad = int(SR * ms / 1000)
    return a[max(0, i-pad):min(len(a), j+pad)]
text = open(sys.argv[1]).read().replace('\\n', ' ')
voice, speed, out = sys.argv[2], float(sys.argv[3]), sys.argv[4]
sents = [s.strip() for s in re.split(r'(?<=[.!?])\\s+', text) if s.strip()]
pipe = KPipeline(lang_code='a')
parts = [np.zeros(int(SR*0.44), np.float32)]           # lead-in, measured off shipped ch01
gap = np.zeros(int(SR*1.20), np.float32)               # sentence gap, median of shipped ch01
for i, s in enumerate(sents):
    for _, _, a in pipe(s, voice=voice, speed=speed):
        parts.append(trim(a.numpy().astype(np.float32)))
    if i < len(sents) - 1: parts.append(gap)
parts.append(np.zeros(int(SR*0.80), np.float32))       # tail
audio = np.concatenate(parts)
sf.write(out, audio, SR)
print(out, len(audio)/SR)
"""

def synth(ch, text, voice, speed):
    wav = WAVDIR / f"{ch.lower()}-{voice}.wav"
    if wav.exists():
        print(f"skip {wav.name} (exists; --force to re-synthesize)"); return wav
    inp = WAVDIR / f".{ch.lower()}-say.txt"
    inp.write_text(text)
    env = dict(os.environ,
               ESPEAK_DATA_PATH="/opt/homebrew/share/espeak-ng-data",
               HF_HOME=str(J / ".hf"))
    subprocess.run([str(PY), "-c", SYNTH, str(inp), voice, str(speed), str(wav)],
                   check=True, env=env)
    inp.unlink(missing_ok=True)
    print(f"synth {wav.name} ({wav.stat().st_size // 1024}KB)")
    return wav

def spine(voice, chs):
    lst = WAVDIR / ".spine-concat.txt"
    lst.write_text("".join(f"file '{WAVDIR}/{c.lower()}-{voice}.wav'\n" for c in chs))
    subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-f", "concat",
                    "-safe", "0", "-i", str(lst), "-c", "copy", str(SPINE)], check=True)
    lst.unlink(missing_ok=True)
    d = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                        "-of", "csv=p=0", str(SPINE)], capture_output=True, text=True).stdout.strip()
    print(f"spine {SPINE.name} {d}s")

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--voice", default="am_michael")
    ap.add_argument("--speed", default="0.92")
    ap.add_argument("--ch", action="append", help="only these chapters, e.g. --ch CH01")
    ap.add_argument("--force", action="store_true", help="re-synthesize existing wavs")
    ap.add_argument("--spine-only", action="store_true")
    a = ap.parse_args()
    chs = chapters()
    if a.ch:
        want = {c.upper() for c in a.ch}
        missing = want - set(chs)
        if missing: sys.exit(f"no such chapter(s) in draft: {sorted(missing)}")
        chs = {k: v for k, v in chs.items() if k.upper() in want}
    WAVDIR.mkdir(parents=True, exist_ok=True)
    if not a.spine_only:
        if a.force:
            for c in chs: (WAVDIR / f"{c.lower()}-{a.voice}.wav").unlink(missing_ok=True)
        for c, t in chs.items():
            synth(c, t, a.voice, a.speed)
    spine(a.voice, sorted(chs))
