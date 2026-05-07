#!/usr/bin/env bash
# scripts/make-demo.sh
# Cherche la vidéo du test n°6 (happy path) dans test-results/ et la convertit en MP4.
set -euo pipefail

RESULTS_DIR="$(cd "$(dirname "$0")/.." && pwd)/test-results"
OUT="$(cd "$(dirname "$0")/.." && pwd)/demo.mp4"

# Cherche la vidéo du test « 6 · génération complète »
WEBM=$(find "$RESULTS_DIR" -name "video.webm" | grep -i "generation-complete\|happy-path\|6-" 2>/dev/null | head -1)

# Fallback : prend la plus récente
if [[ -z "$WEBM" ]]; then
  WEBM=$(find "$RESULTS_DIR" -name "video.webm" -printf '%T@ %p\n' 2>/dev/null | sort -rn | head -1 | cut -d' ' -f2-)
fi

if [[ -z "$WEBM" ]]; then
  echo "❌  Aucune vidéo trouvée dans $RESULTS_DIR"
  echo "    Lance d'abord : pnpm test:e2e"
  exit 1
fi

echo "▶  Source  : $WEBM"
echo "▶  Sortie  : $OUT"

ffmpeg -y -i "$WEBM" \
  -c:v libx264 -preset slow -crf 20 \
  -pix_fmt yuv420p \
  -vf "scale=1440:900:flags=lanczos" \
  -movflags +faststart \
  "$OUT"

echo ""
echo "✔  Vidéo de démo prête : $OUT"
echo "   ($(du -sh "$OUT" | cut -f1))"
