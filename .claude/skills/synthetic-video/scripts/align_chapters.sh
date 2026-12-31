#!/bin/bash
# Re-align the chapter wavs with WhisperX after any narration change.
# Produces transcript/chNN-<voice>.json (segments + word_segments), the
# word-timing inputs every downstream cue reads. Same flags as the
# rough-cut skill's joins_check.py, so timing semantics match the rest
# of the pipeline. The shipped jsons for this job came from exactly this
# shape; verify with: python3 -c "import json;d=json.load(open('transcript/ch01-am_michael.json'));print(list(d))"
set -euo pipefail
cd "$(dirname "$0")/.."
VOICE=${1:-am_michael}
mkdir -p transcript
for wav in audio/narration/ch*-$VOICE.wav; do
  [ -e "$wav" ] || { echo "no wavs for voice $VOICE"; exit 1; }
  base=$(basename "$wav" .wav)
  out=transcript/$base.json
  [ -f "$out" ] && { echo "skip $out (exists; delete to re-align)"; continue; }
  echo "== align $wav =="
  ~/.local/bin/whisperx "$wav" --model large-v3 --language en \
    --align_model WAV2VEC2_ASR_LARGE_LV60K_960H \
    --output_format json --output_dir transcript
  mv transcript/$base.json "$out"
done
echo "done. Next: rebuild cutsheet cues from the new word_segments, then"
echo "regenerate the plate (make_plate.sh) and run graphics-build/chain.sh."
