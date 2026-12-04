---
name: export
description: Stage 5 of the video pipeline. Turn a messy outputs folder into one unambiguous final file — promote the newest real render, retire superseded drafts, keep everything needed to reopen the job, and absorb standing corrections into the style file. Dry run by default. Use to close out a job or to reclaim disk afterwards.
argument-hint: "projects/<job> [--reclaim] [--apply]"
user-invocable: true
allowed-tools: Bash, Read, Write, Edit, Glob
---

# Skill 5 — export

**Whole job:** turn a messy outputs folder into one unambiguous file.

By the end of a job you have a base cut, a graphics pass, a captions pass, a music pass and two
drafts — and in a week you will not know which one shipped.

## Which file is the deliverable: never guess this

**Take it from `outputs/audio-plan.json` → `output`**, which the finishing stage wrote. Do not pick
the newest render by mtime, and do not filter candidates by extension.

Two sessions in a row patched the same `.mov` vs `.mp4` split in this script by adding names to a
list, and the bug survived both times, because a denylist of stems cannot express "which render is
finished". On 2026-08-31 the picker still saw only `*.mp4`, so `finished.mov` was invisible to it: the
plan was to promote `graphics-pass.mp4`, which has no music and no sound effects, and then delete the
one file that did.

**Then gate the promotion on content, not on the name.** A plan can name a stale file. Assert the
render actually carries what the plan describes before promoting it:

- take the **10th-percentile short-window RMS** inside a music placement and in a music-free window,
- require the bed to lift the quiet floor by **at least 4 dB**.

The percentile is the whole trick. A bed at -30 LUFS under a -21 LUFS voice moves the *mean* by tenths
of a dB, which no gate can read. It holds the level up in the speech pauses, which is obvious. On this
job the finished mix scored +7.2 dB and the graphics pass scored -15.4 dB: a 22.6 dB separation.
If the gate fails, refuse to promote and refuse to reclaim. Do not fall through to another file.

## Promoting is a remux, not a copy

The finishing render carries lossless PCM audio in a `.mov`. `shutil.copy2` onto a `.mp4` name gives
you a file whose extension lies about its container. Copy the **video** stream and re-encode only the
audio:

```bash
ffmpeg -i finished.mov -map 0:v:0 -map 0:a:0 -c:v copy -c:a aac -b:a 320k -movflags +faststart final.mp4
```

Then verify, because size cannot tell you a remux was correct once the container changed: duration
within 50ms, **video stream md5 identical** to the source, and an audio stream present. Check the AAC
encode did not shift audio against the copied picture by correlating the two envelopes at several
points. Decode both files **in full from zero** to do it. Seeking each file separately with `-ss`
lands on different packet boundaries in the two containers and manufactures a 15-20ms phantom lag
that is entirely your own measurement.

## Half one — promote

- **Promote** the render identified above to a single clearly named final:
  `outputs/<job>-final-<format>.mp4`.
- **Retire** the superseded drafts.
- **Keep**, always: the base cut, the transcripts, and `graphics-build/` — the job has to be
  reopenable.
- **No copy is made anywhere else.** The final lives in `outputs/` only (human, 2026-09-24): a
  second 10GB copy in `~/Downloads/` was never used and doubled the disk cost of every job.

## Record what shipped, and resolve it by that record

On promote, write `outputs/deliverable.json`: the name, byte size, mtime and what it was
promoted from. Later runs resolve the deliverable through that record, **never through a
filename prefix**.

On 2026-08-31 the promoted file lost its `02-` prefix to something outside this pipeline. The
prefix test immediately reclassified the shipped 4.25 GB file as a superseded draft and listed it
for deletion. Only the "never delete anything newer than the deliverable" mtime guard kept it,
and that held by luck of timing rather than by design. If the record's name is missing but a file
matches its size and mtime, treat that file as the deliverable renamed, say so, and keep it.

Content hashing does not solve this. The finishing master and the graphics pass share a video
stream md5 whenever the mix was muxed with `-c:v copy`, so the picture cannot tell the shipped
file from the draft it came from. Only a record can.

**A job can ship more than one file.** A Short cut from the long form is a deliverable too. List it
in `deliverable.json` → `alsoShipped` (name, bytes, mtime) when it is made, and the draft sweep
keeps it by name or size. On 2026-10-19 the 01 Short was listed as a superseded draft, and only
the mtime guard (it happened to be newer than the master) kept it out of the delete.

## The lossless master goes under --reclaim, never on promotion alone

The file you promoted FROM (`finished.mov`) carries the same picture with audio that has never
been through a lossy encode. A plain `--apply`, the close-out right after rendering, keeps it.
`--reclaim` retires it, and only after the final MP4 has verified against it (video stream md5
identical, duration within 50ms, audio present). Human decision 2026-09-24: once the final
verifies, the master's picture is bit-identical to it, and a music claim is fixed from
`base-audio.wav` (the voice alone, always kept) plus `audio-plan.json`, remixed and muxed onto the
final's video. The master buys nothing a shipped job needs.

## --reclaim leaves nothing behind but the record

Human 2026-09-30 (05-agent-swarm): after a reclaim the emptied `*-work` cache folders and the run
logs (`assemble.log`, `mix.log`, `round4.log` and the like, top level of `outputs/` and
`graphics-build/`) were still there and read as an unfinished cleanup. `--reclaim` removes both.
What stays in `outputs/` is the final plus the KEEP_ALWAYS records: `base-cut`, `base-audio.wav`,
`audio-plan.json`, `transcript-cut.json` and `deliverable.json`. Each is there for a reason given
above; none is scratch.

Take that sentence literally: **`--reclaim` sweeps `outputs/` as scratch unless the record or a
keep family says otherwise.** The named lists in the script match by convention, and on
2.5-robotics-dq (2026-12-03) a close-out left 15GB no list named: `work-base/` (the splice cache
under a name `CACHE_DIRS` never saw), a dozen `_inspect`/`_speck-*`/`judge-pngs-*` scratch dirs,
`base-audio-v2..v7.wav` (`.wav` is not a draft suffix, so even the draft sweep could not see the
superseded versions) and `demo-scene-oldinset.mp4.bak` (`.bak` hides a render). So after the
named passes, every entry in `outputs/` goes unless it is the deliverable per `deliverable.json`
(never a prefix), the current version of a keep family (`base-cut`, `base-audio`, `base-screen`,
`transcript-cut`, `audio-plan`, `sections`, `deliverable`, symlink pointers included), a file newer
than the deliverable, or a directory holding authored files. No `deliverable.json`, no sweep.

## Never sweep build source out of a reclaim target

`RECLAIMABLE_DIRS` names directories by convention and the convention drifts. On 02-first-agent
`graphics-build/parts` held the twelve generated HTML compositions, 112 KB of reviewed source,
not the ProRes renders the name implies. Check the target for source extensions before deleting
it and skip it if it has any. Deleting build source to reclaim kilobytes is never the trade, and
hard rule 8 says the build source is durable.

## Half two — reclaim space (separate, optional)

Reclaimable: render scratch, cached intermediate renders, stray `node_modules`.

**Never source footage. Never the `outputs/` folder.**

## Two rules make this safe enough to trust

**0. Promote freely; never reclaim on your own initiative.** Promoting the deliverable is
finishing the job. Deleting is not — the plan exists to be read by a human, so an unattended session
prints it and stops there, even when told to "finish the job". Everything reclaimable is regenerable
from `raw/` plus the scripts; the hours saved by deleting it are never worth deleting something the
user wanted for the morning's iteration.

**1. Dry run by default, always.** Both halves print exactly what they would promote, delete and
keep, and do nothing until an explicit `--apply` flag is passed after the plan has been read.

`--apply` promotes, writes `deliverable.json` and retires the RETIRE drafts after a verified
promote. `--reclaim --apply` also clears the render caches (`graphics-build/renders`,
`outputs/splice-work`, `outputs/screen-work`, `outputs/review`), file by file: anything newer
than the deliverable is kept and reported, and a cache holding authored files is refused. Until
2026-09-24 drafts were only deleted under `--reclaim` and the caches were never in the list, so
every shipped job kept its renders and 03 kept 16GB of drafts after "applied".

**What survives a close-out:** `raw/`, `audio/` (music and effects), `transcript/`, the
`graphics-build/` source including `parts/`, `assets/` (thumbnails), and in `outputs/` the base
cut, `base-audio.wav` (the voice alone, which is what a music claim needs: remix it with the audio
plan and mux onto the final's video), the audio plan, the cut transcript, the final MP4, the
publish sidecars. The lossless master `finished.mov` survives `--apply` and goes under `--reclaim`.

```bash
python3 .claude/skills/export/export.py projects/<job>            # prints the plan, changes nothing
python3 .claude/skills/export/export.py projects/<job> --apply    # only after reading it
```

**2. Never delete anything newer than the deliverable.** Put that guard **inside the script itself**,
comparing modification times — not in the prompt, not in a comment — so a future session cannot talk
itself past it.

```python
if os.path.getmtime(candidate) > os.path.getmtime(deliverable):
    keep(candidate, reason="newer than deliverable — never deleted")
```

## Absorb the corrections before closing out

Every note given in final review is a note that gets given again next week unless it is written down.

- A correction that **should apply to every future video** gets written back into
  `styles/<style>/style.md` (prose) **and** `style.json` → `learned[]` (the knob), before the job is
  closed out.
- A **one-off** note is applied to this video and forgotten.
- **Show the diff before it becomes standing behaviour.** Print the proposed style-file change and
  get a yes — a standing rule adopted silently is how a style file drifts away from actual taste.

Because the review sub-agents in `finishing` read the style fresh on every pass, an absorbed
correction tightens every future review with no extra wiring.

## Done when

- Exactly one file in `outputs/` reads as the deliverable, by name.
- Drafts are retired; base cut, transcripts and `graphics-build/` are intact.
- Standing corrections are in the style file, with the diff shown and approved.
- Nothing newer than the deliverable was deleted.
