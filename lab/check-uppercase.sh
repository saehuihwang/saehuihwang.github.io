#!/bin/sh
# Fails when assets/css/site.css sets text-transform: uppercase outside the
# film styles (DESIGN.md > Type: "No small uppercase labels"). Uppercase is
# for the film titles and their chips only. A rule split over several lines
# is flagged too; put the selector on the same line as the declaration.
#
#     sh lab/check-uppercase.sh
cd "$(dirname "$0")/.." || exit 2
bad=$(grep -n 'text-transform: *uppercase' assets/css/site.css \
  | grep -vE '^[0-9]+:[[:space:]]*\.(film__|films-intro)')
if [ -n "$bad" ]; then
  echo "Uppercase outside the film styles (DESIGN.md > Type):"
  echo "$bad" | cut -c1-140
  exit 1
fi
echo "ok: uppercase only in the film styles"
