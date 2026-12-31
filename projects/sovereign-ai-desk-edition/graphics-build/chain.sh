#!/bin/bash
# Post-sign-off chain for sovereign-ai-desk-edition (rule 13: runs ONCE).
# Job-local adaptation of the canonical rebuild.sh: this job has no camera and
# no demo scene, so the "base" is the generated 4K plate carrying the narration
# spine as its audio track (outputs/plate-narration.mov, 37757 frames), and the
# demo-scene json given to plan_audio is synthetic (no enter/leave, no demo sfx).
# Music bed is SKIPPED by DECISIONS.md; sfx come from audio/sfx-plan.json (6 beats).
set -uo pipefail
cd "$(dirname "$0")"
PY=${PYTHON:-/Users/snudurupati/.dsh/dsh-runtimes/dsh-primary-runtime/dependencies/python/bin/python3}
J=..
STYLE=/Users/snudurupati/Projects/cutsheet/styles/editorial/style.json
fail() { echo "CHAIN FAIL: $*"; exit 1; }

echo "== 1. composite (assemble --full) =="
"$PY" assemble.py --cutsheet cutsheet.json --base $J/outputs/plate-narration.mov \
  --renders renders --out $J/outputs/graphics-pass.mov --full || fail assemble
[ "$("$PY" -c "import subprocess;print(subprocess.run(['ffprobe','-v','error','-select_streams','v:0','-count_packets','-show_entries','stream=nb_read_packets','-of','csv=p=0','$J/outputs/graphics-pass.mov'],capture_output=True,text=True).stdout.strip())")" = "37757" ] || fail "graphics-pass frame count"

echo "== 2. composite gates =="
"$PY" verify_composite.py --render $J/outputs/graphics-pass.mov \
  --base $J/outputs/plate-narration.mov --cutsheet cutsheet.json \
  --renders renders || fail verify_composite

echo "== 3. audio plan =="
[ -f $J/outputs/demo-scene.json ] || cat > $J/outputs/demo-scene.json <<'JSON'
{"enters": {"cutSeconds": 0, "frame": 0}, "leaves": {"cutSeconds": 1258.566667, "frame": 37757}, "_why": "no camera and no demo scene in this job; the plate is generated. plan_audio requires a demo json; these bounds produce no demo spine."}
JSON
"$PY" plan_audio.py --render $J/outputs/graphics-pass.mov --job $J --style "$STYLE" \
  --cutsheet cutsheet.json --demo $J/outputs/demo-scene.json \
  --out $J/outputs/audio-plan.json --no-music || fail plan_audio

echo "== 4. mix =="
"$PY" mix_audio.py --plan $J/outputs/audio-plan.json --input $J/outputs/graphics-pass.mov \
  --out $J/outputs/finished.mov --job $J --cutsheet cutsheet.json || fail mix_audio

echo "== 5. frame-count gate =="
FIN=$("$PY" -c "import subprocess;print(subprocess.run(['ffprobe','-v','error','-select_streams','v:0','-count_packets','-show_entries','stream=nb_read_packets','-of','csv=p=0','$J/outputs/finished.mov'],capture_output=True,text=True).stdout.strip())")
[ "$FIN" = "37757" ] || fail "finished has $FIN frames, want 37757"

echo "== 6. rule 11: verify_cut (audio half vs cut transcript; video half N/A: no raw footage, picture is the generated plate, documented in checkpoints) =="
"$PY" verify_cut.py --render $J/outputs/finished.mov --cutsheet cutsheet.json \
  --cut-transcript $J/outputs/transcript-cut.json --halves audio \
  --audio-windows 0,300,600,900,1200 --whisper-model base || fail verify_cut

echo "== CHAIN DONE =="
ls -la $J/outputs/finished.mov
