#!/bin/bash
# Render every project from the saved look (_data/paper.json) to
# assets/images/paper/<slug>.jpg. Needs the lab served at $LAB.
#   LAB=http://localhost:4711/lab/paper/ bash lab/paper/export.sh
set -e
cd "$(dirname "$0")/../.."
LAB=${LAB:-http://localhost:4711/lab/paper/}
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
W=${W:-1200}; H=${H:-1200}; ASPECT=${ASPECT:-1:1}
OUT=assets/images/paper; TMP=$(mktemp -d)
mkdir -p "$OUT"
CFG=$(python3 -c "import json,base64,urllib.parse;print(urllib.parse.quote(base64.b64encode(json.dumps(json.load(open('_data/paper.json'))['look']).encode()).decode()))")
SLUGS=$(python3 -c "
import re;s=open('lab/paper/motifs.js').read();print(' '.join(re.findall(r\"'([a-z-]+)'\", s[s.index('var ORDER'):s.index('];', s.index('var ORDER'))])))")
for slug in $SLUGS; do
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --virtual-time-budget=8000 --window-size=$W,$H \
    --screenshot="$TMP/$slug.png" "${LAB}#raw=$W&aspect=$ASPECT&p=$slug&cfg=$CFG" 2>/dev/null
  python3 -c "from PIL import Image; Image.open('$TMP/$slug.png').convert('RGB').save('$OUT/$slug.jpg', quality=84, optimize=True, progressive=True)"
  echo "$OUT/$slug.jpg"
done
rm -rf "$TMP"
