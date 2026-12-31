# Purge record: sovereign-ai-desk-edition (2026-12-31, post-publish)

Video published to YouTube 2026-12-31. Per the author's request, the job was
cleaned of everything regenerable. The job went 6.3G to about 150M of source
plus the regenerated plate pair.

## Deleted (regenerable, this is the recovery path for each)

| Deleted | Where | Regenerate with |
|---|---|---|
| finished.mov, final-longform-2160p.mp4, deliverable.json | outputs/ | published to YouTube; re-run graphics-build/chain.sh then the export skill to re-promote |
| plate-4k.mp4, plate-narration.mov | outputs/ | scripts/make_plate.sh (solid 0x1E1913 4K@30, frame count read from cutsheet.json; audio from the spine) |
| narration-spine-full.wav, join-reel.wav | outputs/ | scripts/make_narration.py --spine-only (plain concat of chapter wavs; reproduces 1249.470s exactly). Join reel: rough-cut skill's join_reel.py |
| all chapter wavs except ch01..ch12-am_michael | audio/narration/ | am_echo A/B wavs and ab-michael-vs-echo.wav deleted after the voice pick (DECISIONS.md). Re-synth: scripts/make_narration.py --voice am_echo --ch CH01 --ch CH06 --ch CH12 |
| narration-audition/ | audio/ | audition clips for the voice grade; superseded by DECISIONS.md |
| renders/ (504M) | graphics-build/ | graphics-build/render.sh (hyperframes pinned 0.8.3; renders to ProRes 4444 MOV, alpha verified) |
| previews/, checkpoints/previews/ | graphics-build/ | make_previews.py over rebuilt renders; checkpoint previews only needed for a graphics re-review |
| parts/ (121M, incl. g071/assets/g071V2.mp4) | graphics-build/ | node build.mjs (writes parts/<id>/index.html + hyperframes.json from cutsheet.json, capture/, scenes/, components/) |
| .npm-cache (job, graphics-build, workspace root x3) | three places | pure npx download cache; re-creates itself, npm_config_cache points at the job |
| g071V2.mp4 (both copies) | assets/, graphics-build/assets/ | python3 assets/g071V2.py writes happy_new_year_2027.mp4 (PIL frame loop piped to ffmpeg); then `mv happy_new_year_2027.mp4 graphics-build/parts/g071/assets/g071V2.mp4` after build.mjs creates the dir. Needs the bundled python (PIL). |
| spark jpg duplicates under graphics-build/assets/ | graphics-build/assets/ | restored from assets/refs/ (byte-identical, md5-verified before the delete; refs is the durable copy, attribution.md holds the Commons URLs for a re-download) |
| /tmp/th frame dumps | /tmp/th | watch skill re-dumps frames on demand |
| thumbnails (A/B + feed previews) | assets/thumbnail/, publish/ | publish/ copies kept; assets/thumbnail/ dupes deleted. make_thumbnails.py needs build.mjs + render.sh first (it reads parts/g001/fonts and a frame of renders/g001.mp4; fonts originate in the kept graphics-build/fonts/) |
| outputs/youtube-titles-and-description.txt | outputs/ | stale copy that predated the kit's SRT edit; publish/youtube-publish-kit.md is the authority |
| graphics-pass.mov.json (dangling manifest) | outputs/ | assemble.py writes its own manifest; the stray pointed at deleted renders |
| __pycache__ (13 dirs), .scratch, other jobs' .npm-cache | workspace | pure caches |

## Kept on purpose

- outputs/transcript-cut.json + publish/ (srt, kit, thumbnails): the cut's
  text authority and the publish set. transcript-cut.json must not be
  regenerated casually: rule 11 verifies against it.
- transcript/chNN-am_michael.json (12): whisperx word timings the cutsheet
  cues were built from. Keep even though align_chapters.sh can regenerate:
  alignment is non-deterministic and re-running it shifts every cue.
- audio/narration/chNN-am_michael.wav (12): the shipped delivery. The TTS
  build that produced them (pre-0.9 kokoro) is not recoverable, so these
  are the only faithful audio. Re-synth only as a deliberate re-record.
- graphics-build/assets/ + fonts/ (build-time copy sources), cutsheet.json,
  all scripts, scenes/, components/, capture/, vendor/, PLAN.md,
  concepts.json, panels.json, zones.json, screen-ocr.json, demo-spec.json.

## Regenerate order for a full rebuild

1. node build.mjs (parts) then graphics-build/render.sh (renders)
2. python3 assets/g071V2.py, move output into parts/g071/assets/, re-render g071
3. scripts/make_narration.py --spine-only (audio unchanged) or full
   re-synth + scripts/align_chapters.sh + cue rebuild if the text changed
4. scripts/make_plate.sh (needs cutsheet.json + spine)
5. graphics-build/chain.sh (composite, gates, mix; frame gate 37757)
6. export skill to promote; make_thumbnails.py + make_srt.py for the kit

## Not deleted (out of scope, flagged to the author)

Five other jobs (02-data-profiling, 2.6-first-act, 2.1-robotics-as-de,
2.5-robotics-dq, 2.2-learning-chaos) hold about 205G, almost all raw/
(screen recordings, source clips) and outputs/. Raw is the one thing this
pipeline cannot regenerate. Their .npm-cache and __pycache__ were cleared;
touching raw/ or their renders needs the author's per-job call.
