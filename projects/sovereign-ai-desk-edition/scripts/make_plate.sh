#!/bin/bash
# Regenerate the base plate for a no-footage job (see PLAN.md "No base
# footage"). The plate is a generated solid-$bg frame stream that carries
# the narration spine as its audio track; the chain treats it as the
# "signed-off base cut". Colors come from the job-local palette in
# graphics-build/PLAN.md (E2 option b: #1E1913), NOT styles/editorial,
# which is the paper look.
#
#   plate-4k.mp4        video only, used by make_previews.py as the base
#   plate-narration.mov audio-carrying base the chain consumes (assemble.py
#                       maps -map 1:a:0 from it; verify_composite.py reads
#                       its frames, so it must be frame-accurate 30fps)
set -euo pipefail
cd "$(dirname "$0")/.."
PY=${PYTHON:-/Users/snudurupati/.dsh/dsh-runtimes/dsh-primary-runtime/dependencies/python/bin/python3}
BG=${BG:-0x1E1913}
FPS=30
eval "$("$PY" -c "
import json; d=json.load(open('graphics-build/cutsheet.json'))
print(f'TOTAL={d[\"totalSeconds\"]}'); print(f'FRAMES={d[\"totalFrames\"]}')")"
SPINE=outputs/narration-spine-full.wav
[ -f "$SPINE" ] || { echo "no $SPINE - run scripts/make_narration.py first"; exit 1; }
mkdir -p outputs

echo "== plate-4k.mp4 ($BG 3840x2160@$FPS, $FRAMES frames) =="
ffmpeg -nostdin -v error -y -f lavfi -i "color=c=$BG:s=3840x2160:r=$FPS" \
  -frames:v "$FRAMES" -c:v libx264 -preset ultrafast -crf 18 -pix_fmt yuv420p \
  -an outputs/plate-4k.mp4

echo "== plate-narration.mov (plate + spine audio) =="
# No -shortest: video is exactly FRAMES, audio is the (shorter) spine, and the
# mix takes its duration from the narration. Trimming the video to the audio
# would desync the frame gate.
ffmpeg -nostdin -v error -y -f lavfi -i "color=c=$BG:s=3840x2160:r=$FPS" \
  -i "$SPINE" -map 0:v -map 1:a -frames:v "$FRAMES" \
  -c:v libx264 -preset ultrafast -crf 18 -pix_fmt yuv420p \
  -c:a pcm_s24le outputs/plate-narration.mov

# Frame gate: the chain's own gate is 37757 == totalFrames from cutsheet.
N=$("$PY" -c "import subprocess;print(subprocess.run(['ffprobe','-v','error','-select_streams','v:0','-count_packets','-show_entries','stream=nb_read_packets','-of','csv=p=0','outputs/plate-narration.mov'],capture_output=True,text=True).stdout.strip())")
[ "$N" = "$FRAMES" ] || { echo "PLATE FAIL: $N frames, want $FRAMES"; exit 1; }
echo "plate ok: $FRAMES frames"
