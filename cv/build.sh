#!/usr/bin/env bash
# Render the résumé and the CV to PDFs in assets/pdf/.
#   ./cv/build.sh            both
#   ./cv/build.sh resume     just the résumé
set -euo pipefail
cd "$(dirname "$0")"
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
OUT="../assets/pdf"
mkdir -p "$OUT"
for doc in "${@:-resume cv}"; do
  "$CHROME" --headless --disable-gpu --no-pdf-header-footer \
    --virtual-time-budget=4000 \
    --print-to-pdf="$OUT/$doc.pdf" "file://$PWD/$doc.html" 2>/dev/null
  echo "$OUT/$doc.pdf"
done
