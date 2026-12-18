#!/bin/sh
# Downloads the Ingutė voice model (63 MB, not kept in git) into tts/models/ and checks its SHA-256.
# Run once before `firebase deploy` (the deploy uploads tts/ with the model).
set -e
D="$(cd "$(dirname "$0")/.." && pwd)/models"; F="$D/lt_LT-ingute-medium.onnx"
SUM=31bdf1df5339e7da0e0f8c8e847e0f9e720bb732c0ffc7fb3d81970844b441d8
mkdir -p "$D"
[ -f "$F" ] && echo "$SUM  $F" | sha256sum -c --quiet && { echo "model ok"; exit 0; }
curl -fL -o "$F.part" https://huggingface.co/RobertasTa/lt_LT-ingute-medium/resolve/main/lt_LT-ingute-medium.onnx
echo "$SUM  $F.part" | sha256sum -c --quiet && mv "$F.part" "$F" && echo "model ok"
