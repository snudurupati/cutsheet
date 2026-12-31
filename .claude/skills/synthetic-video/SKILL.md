---
name: synthetic-video
description: End-to-end edit for a video with NO recorded footage. Everything is synthesized: narration from Kokoro-82M TTS, a generated solid-color 4K plate carrying the narration spine as audio, and full-frame HyperFrames graphics as the entire picture. Runs the equivalent of stages 1 to 5 (there is no stage 1 footage to cut; transcription runs on the synthetic narration) and delivers the cut plus the publish kit. Use when a job's raw/ is and stays empty and the plan is script in, video out. For talking-head jobs use tech-video-editor instead.
argument-hint: "projects/<job>"
user-invocable: true
allowed-tools: Bash, Read, Write, Edit, Glob, Grep, AskUserQuestion, Task
---

# synthetic-video

**The shape this skill is for:** a finished spoken script in hand, zero footage on disk.

- narration is **synthesized**, not recorded: Kokoro-82M, one chapter per wav;
- the **base cut does not exist**: a generated solid `$bg` 4K plate carries the
  narration spine as its audio track and stands in for the signed-off base cut;
- the **picture is the graphics pass**: every part is full-frame on the plate.
  There is no footage underneath any overlay, because there is no overlay.

If the job has a face clip or a screen recording in `raw/`, this is the wrong
skill; hand it to `tech-video-editor`. If the ask is an unnarrated motion
graphic under 30 seconds, use the `motion-graphics` skill instead.

Provenance: built on sovereign-ai-desk-edition (published 2026-12-31, 21 min,
12 chapters, 37757 frames at 3840x2160p30). The scripts in this skill's
`scripts/` are that job's, promoted per rule 14: copy from here into a new
job, never from a sibling job, whose copies drift.

## The pipeline, in order

### 0. The script is the pre-work

The durable input is a chaptered narration draft, written where the author
writes (a vault markdown file is fine), following the CLAUDE.md pre-work
rule: comments say what belongs on screen. Copy it to
`transcript/narration-draft.md`. The parser contract is exact:

- `## CHnn <title>` headers open a chapter;
- a `**Screen:**` block is direction for the graphics pass and is never spoken;
- the lines under a `**Say:**` marker are the spoken text;
- a `## [CONFIRM]` header ends the run. Unfilled `[CONFIRM]` inline markers
  mean the author has not supplied a fact. Ask before synthesizing; TTS
  reading a placeholder aloud is the one mistake this stage cannot hide.

Apply the house voice rules and the no-em-dash rule to the text before any
render. TTS makes em-dashes audible as flat mid-sentence pauses.

### 1. Voice audition before chapter renders

Render the same one or two full chapters (the hook, and the most technical
one) in each candidate voice to `audio/narration-audition/`, then put the
A/B in front of the author and record the grade in `transcript/DECISIONS.md`.
On the proving job the author graded `am_michael` (Kokoro-82M, q8, speed
0.92) over `am_echo`; a different author may not. Do not skip this to save
minutes: 20 minutes of audition is the cheapest point to discover the whole
video sounds wrong.

### 2. Narration synthesis

`scripts/make_narration.py` (setup block in its docstring; everything installs
job-local: `.venv-tts`, `.uv-cache`, `.hf`, and `brew install espeak-ng` for
the phontab the loader wheel omits). One wav per chapter,
`audio/narration/chNN-<voice>.wav`, 24kHz mono pcm_s16le, sentences joined by
a ~1.2s gap measured off shipped chapters. Chapter wavs concatenate to the
spine with **no padding between chapters**: on the proving job the plain
concatenation lands on every cue start of the cut transcript to the
millisecond, so cutsheet timings are concatenated-chapter timings.

### 3. Transcribe the narration you synthesized

Rule 1 still says transcribe once, ever. `scripts/align_chapters.sh` runs
WhisperX (`large-v3` + `WAV2VEC2_ASR_LARGE_LV60K_960H` alignment, the same
flags the rough-cut skill uses) per chapter wav and writes
`transcript/chNN-<voice>.json` with `word_segments`. Those jsons are the
word-timing authority for cues and captions. Alignment is not deterministic:
keep the jsons next to the wavs, and re-run only after deliberately
re-recording a chapter.

### 4. Cutsheet, then the plate

Build `graphics-build/cutsheet.json` from the chapter word segments (cue text
from the draft, timings from the jsons; `totalFrames` is what every gate
downstream checks). Then `scripts/make_plate.sh` reads the cutsheet and writes
both plate files. The plate is `color=c=$BG:s=3840x2160:r=30` for exactly
`totalFrames` frames, audio `pcm_s24le` from the spine, and it must **not** be
trimmed to the audio length; the tail silence after the last word is the
outro hold, and the frame gate compares against `totalFrames`.

Palette decision: a dark plate is a job-local style choice. Record the hex in
`graphics-build/PLAN.md` and pass the same `--bg` to `check_parts.py` so
contrast checks run against the real plate, not the paper default.

### 5. Graphics

Hand off to the `graphics` skill with one difference stated in the job's
PLAN.md: every part is a **full-frame segment**, not an overlay, the plate
stands in for the base, and idle motion is mandatory on any part over ~20s
because there is no footage to watch during a lull. The checkpoint (rule 13)
runs as written. `build.mjs`, `render.sh`, `chain.sh` and the verify scripts
are job-local copies, same as any graphics job.

### 6. Chain and finish

`graphics-build/chain.sh` post-sign-off, unchanged from the graphics skill's
canonical flow, with the two job-local adaptations proven on the proving job:
the plan_audio demo json is synthetic (zero-bounds entry, documented in the
file itself) and verify_cut runs `--halves audio` because the video half has
no raw footage to map back to. Music bed and sfx are author decisions; record
them in DECISIONS.md either way. Export via the `export` skill.

### 7. Publish kit

`make_srt.py` builds the SRT from `outputs/transcript-cut.json` (the
token-collapse pass fixes TTS mis-hearings whisperx brings back from the
alignment pass; re-run it after any audio change). Thumbnails, titles,
description and the SRT upload instruction per the graphics job's publish
flow. Upload the SRT and replace the auto-captions; YouTube's ASR mangles
technical terms TTS pronounces correctly.

## Gates this shape adds on top of the standard ones

| Gate | Why |
|---|---|
| Chapter word count vs draft spoken word count (parser sanity) | a Screen block leaking into Say text puts stage directions in the narrator's mouth |
| Spine duration == sum of chapter durations | catches accidental gap padding, which shifts every cue and silently desyncs every graphic |
| Plate frame count == cutsheet `totalFrames` | the same gate chain.sh uses; run it at plate build, not at composite time |
| Spine tail: last word end to plate end >= outro hold (job chose ~10s) | the outro card needs held screen; a spine trimmed to speech leaves the end card on black silence |
| Audio-only verify_cut `--halves audio` at chain end | rule 11's content gate, honest about its one adapted half, documented in checkpoints |

## What is not regenerable (keep-list for any purge)

Chapter wavs of the shipped voice (the exact kokoro build that rendered a
published video may not be reconstructable; they are the only faithful
audio), the chapter whisperx jsons (alignment drifts), `transcript-cut.json`,
the draft, DECISIONS.md, cutsheet.json, all build source, `graphics-build/
fonts/`, and `graphics-build/assets/` (build-time copy sources; `assets/refs/`
is the durable master, md5-check before deleting either copy of a duplicate).
Everything else, including renders, parts, plates, and every npm cache, is
rebuildable from `checkpoints/purge-record.md`-style recipes.
