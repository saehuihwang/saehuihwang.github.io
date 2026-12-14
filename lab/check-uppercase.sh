#!/bin/sh
# Fails when assets/css/site.css sets text-transform: uppercase anywhere the
# site's own voice is speaking (DESIGN.md > Type: "No small uppercase
# labels"). Two things are allowed:
#   .film__ / .films-intro   the film titles and their chips (the NEON
#                            reference), which is what the rule carves out
#   .uimock                  a reconstructed interface, where the uppercase
#                            is the real tool's own and not ours
# A rule split over several lines is flagged too; put the selector on the
# same line as the declaration.
#
#     sh lab/check-uppercase.sh
cd "$(dirname "$0")/.." || exit 2
bad=$(grep -n 'text-transform: *uppercase' assets/css/site.css \
  | grep -vE '^[0-9]+:[[:space:]]*\.(film__|films-intro|uimock)')
if [ -n "$bad" ]; then
  echo "Uppercase in the site's own voice (DESIGN.md > Type):"
  echo "$bad" | cut -c1-140
  exit 1
fi
echo "ok: uppercase only in the films and in reconstructed interfaces"
