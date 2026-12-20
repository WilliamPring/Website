#!/usr/bin/env bash
# Fail if any deployed page still has an [X] placeholder claim.
# drafts/ is never deployed, so it is skipped. Run before every push:
#   tools/check-placeholders.sh
set -euo pipefail
cd "$(dirname "$0")/.."
if grep -rn --include='*.html' '\[X' . --exclude-dir=drafts --exclude-dir=.git; then
  echo "Placeholders left above: fill or delete every [X] before pushing." >&2
  exit 1
fi
echo "No placeholders in deployed pages."
