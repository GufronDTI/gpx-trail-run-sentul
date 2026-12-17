#!/usr/bin/env bash
# Commit everything, push to main and wait until the new version is live on GitHub Pages.
#
# Usage:  tools/ship.sh "commit message" [marker]
#   marker  text that must appear in the live index.html (default: the DATA_V version in docs/index.html)
# Prints one or two lines: what was pushed, and "live after Ns" (or a failure with exit code 1).
set -u
cd "$(dirname "$0")/.."
MSG="${1:?usage: tools/ship.sh \"commit message\" [marker]}"
LIVE="https://gufrondti.github.io/gpx-trail-run-sentul"
MARKER="${2:-$(grep -o "DATA_V='[^']*'" docs/index.html | head -1 | cut -d"'" -f2)}"

git add -A >/dev/null 2>&1
if git diff --cached --quiet; then
  echo "nothing to commit"
else
  git -c user.name=GufronDTI -c user.email=GufronDTI@users.noreply.github.com commit -q -F - <<EOF >/dev/null 2>&1
$MSG

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
EOF
  git push -q origin main >/dev/null 2>&1 || { echo "PUSH FAILED"; git status -sb | head -3; exit 1; }
  echo "pushed $(git rev-parse --short HEAD): $MSG"
fi

[ -n "$MARKER" ] || { echo "no marker to wait for"; exit 0; }
for i in $(seq 1 30); do
  if curl -s "$LIVE/index.html?cb=$RANDOM" | grep -q -F "$MARKER"; then
    bad=""
    for f in tracks.json basemap.json sw.js; do
      code=$(curl -s -o /dev/null -w '%{http_code}' "$LIVE/$f?cb=$RANDOM"); [ "$code" = 200 ] || bad="$bad $f=$code"
    done
    [ -z "$bad" ] && echo "live after $((i*10))s (marker $MARKER)" || { echo "live but check:$bad"; exit 1; }
    exit 0
  fi
  sleep 10
done
echo "NOT LIVE after 300s (marker $MARKER)"; exit 1
