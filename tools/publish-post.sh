#!/usr/bin/env bash
# Move a draft live: drafts/<slug>.html -> writing/<slug>.html, stamp today's
# date and reading time, add it to the top of writing.html, then rebuild
# sitemap.xml and feed.xml.
#
# Usage: tools/publish-post.sh <slug>
set -euo pipefail

SITE_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SLUG="${1:?usage: tools/publish-post.sh <slug>}"
SRC="$SITE_ROOT/drafts/${SLUG}.html"
DEST="$SITE_ROOT/writing/${SLUG}.html"

[ -f "$SRC" ] || { echo "No draft at drafts/${SLUG}.html" >&2; exit 1; }
[ -f "$DEST" ] && { echo "writing/${SLUG}.html already exists" >&2; exit 1; }

python3 - "$SRC" "$DEST" "$SITE_ROOT/writing.html" "$SLUG" <<'PY'
import math, re, sys
from datetime import date
src, dest, index, slug = sys.argv[1:]
s = open(src, encoding="utf-8").read()
today = date.today().isoformat()

if "<!-- TODO" in s:
    print("Warning: draft still contains <!-- TODO comments.", file=sys.stderr)
if "[X" in s:
    sys.exit("Refusing to publish: the draft still has [X] placeholders.")

# Publish date = today
s = re.sub(r'("datePublished"|"dateModified"): "[^"]+"', lambda m: f'{m.group(1)}: "{today}"', s)
s = re.sub(r'(article:(?:published|modified)_time" content=")[^"]+', lambda m: m.group(1) + today, s)

# Reading time
body = re.search(r"<article>(.*?)</article>", s, re.S).group(1)
body = re.sub(r"<!--.*?-->", " ", body, flags=re.S)
mins = max(1, math.ceil(len(re.sub(r"<[^>]+>", " ", body).split()) / 230))
s = s.replace("READ_TIME", f"{mins} min read")
open(dest, "w", encoding="utf-8").write(s)

# Listing entry at the top of writing.html
title = re.search(r'"headline": "([^"]+)"', s).group(1)
desc = re.search(r'<meta name="description" content="([^"]*)"', s).group(1)
when = re.search(r'<p class="article-meta"><span>(.*?)</span>', s).group(1)
entry = (f'        <!-- new-post:insert -->\n        <li>\n          <a href="writing/{slug}">{title}</a>\n'
         f'          <span class="date">{when} · {mins} min</span>\n          <p>{desc}</p>\n        </li>\n')
w = open(index, encoding="utf-8").read()
assert "        <!-- new-post:insert -->\n" in w, "marker missing in writing.html"
w = w.replace("        <!-- new-post:insert -->\n", entry, 1)
open(index, "w", encoding="utf-8").write(w)
print(f"Published writing/{slug}.html ({mins} min read) and listed it in writing.html")
PY

rm "$SRC"
python3 "$SITE_ROOT/tools/build_meta.py"
echo "Consider adding it to the 'Recent Writing' list in index.html too."
