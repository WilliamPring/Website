#!/usr/bin/env bash
# Create a new write-up as a DRAFT in drafts/ (never deployed: see .assetsignore).
# Publish it later with: tools/publish-post.sh <slug>
#
# Usage:
#   tools/new-post.sh                                   # interactive
#   tools/new-post.sh <slug> "<Title>" "<Description>" "<Display date>"
set -euo pipefail

SITE_ROOT="$(cd "$(dirname "$0")/.." && pwd)"

if [ $# -ge 4 ]; then
  SLUG="$1"; TITLE="$2"; DESCRIPTION="$3"; DISPLAY_DATE="$4"
else
  echo "New writing piece (saved as a draft)"
  echo "------------------------------------"
  read -rp "Title (e.g. My Post Title): " TITLE
  read -rp "Slug (e.g. my-post-title): " SLUG
  read -rp "Description (one sentence, ~150 chars, for search results): " DESCRIPTION
  read -rp "Display date (e.g. Jan 2027): " DISPLAY_DATE
fi

TODAY=$(date +%Y-%m-%d)
URL="https://williampring.ca/writing/${SLUG}"
FILE="$SITE_ROOT/drafts/${SLUG}.html"
mkdir -p "$SITE_ROOT/drafts"

if [ -f "$FILE" ] || [ -f "$SITE_ROOT/writing/${SLUG}.html" ]; then
  echo "Error: a post with slug '${SLUG}' already exists." >&2
  exit 1
fi

cat > "$FILE" << HTMLEOF
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${TITLE} · William Pring</title>
  <meta name="description" content="${DESCRIPTION}">
  <link rel="canonical" href="${URL}">
  <meta property="og:type" content="article">
  <meta property="og:url" content="${URL}">
  <meta property="og:title" content="${TITLE} · William Pring">
  <meta property="og:description" content="${DESCRIPTION}">
  <meta property="og:site_name" content="William Pring">
  <meta property="og:locale" content="en_CA">
  <meta property="article:published_time" content="${TODAY}">
  <meta property="article:modified_time" content="${TODAY}">
  <meta property="article:author" content="https://williampring.ca">
  <meta property="og:image" content="https://williampring.ca/images/og/default.jpg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${TITLE} · William Pring">
  <meta name="twitter:description" content="${DESCRIPTION}">
  <meta name="twitter:image" content="https://williampring.ca/images/og/default.jpg">
  <meta name="author" content="William Pring">
  <meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
  <meta name="theme-color" content="#0f1115" media="(prefers-color-scheme: dark)">
  <link rel="alternate" type="application/rss+xml" title="William Pring · Writing" href="https://williampring.ca/feed.xml">
  <link rel="stylesheet" href="/style.css">
  <link rel="apple-touch-icon" sizes="180x180" href="/images/fav/apple-touch-icon.png">
  <link rel="icon" type="image/png" sizes="32x32" href="/images/fav/favicon-32x32.png">
  <link rel="icon" type="image/png" sizes="16x16" href="/images/fav/favicon-16x16.png">
  <link rel="icon" href="/images/fav/favicon.ico">
  <link rel="manifest" href="/images/fav/site.webmanifest">
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "Article",
    "headline": "${TITLE}",
    "description": "${DESCRIPTION}",
    "datePublished": "${TODAY}",
    "dateModified": "${TODAY}",
    "image": "https://williampring.ca/images/og/default.jpg",
    "mainEntityOfPage": { "@type": "WebPage", "@id": "${URL}" },
    "inLanguage": "en-CA",
    "url": "${URL}",
    "author": { "@type": "Person", "name": "William Pring", "url": "https://williampring.ca" },
    "publisher": { "@type": "Person", "name": "William Pring", "url": "https://williampring.ca" }
  }
  </script>
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "William Pring", "item": "https://williampring.ca/" },
      { "@type": "ListItem", "position": 2, "name": "Writing", "item": "https://williampring.ca/writing" },
      { "@type": "ListItem", "position": 3, "name": "${TITLE}", "item": "${URL}" }
    ]
  }
  </script>
</head>
<body>
  <a class="skip-link" href="#content">Skip to content</a>
  <main id="content">
    <nav class="breadcrumb">
      <a href="/">William Pring</a> <span>/</span> <a href="/writing">Writing</a> <span>/</span> ${TITLE}
    </nav>

    <article>
      <header class="article-header">
        <h1>${TITLE}</h1>
        <p class="article-meta"><span>${DISPLAY_DATE}</span><span>READ_TIME</span></p>
      </header>

      <p>Write your content here.</p>

    </article>

    <aside class="author-note">
      <p><strong>William Pring</strong> is a Tech Lead at TELUS Digital in Toronto, leading the API platform behind the My TELUS app. He runs Arch on the desktop and a Kubernetes homelab at home. <a href="/">About</a> · <a href="/writing">More writing</a> · <a href="https://github.com/WilliamPring" target="_blank" rel="noopener">GitHub</a></p>
    </aside>

    <footer class="article-footer">
      <a href="/writing">← Writing</a>
    </footer>
  </main>

  <footer>
    <p>William Pring · Greater Toronto Area · <a href="mailto:contact@williampring.ca">contact@williampring.ca</a> · <a href="/feed.xml">RSS</a></p>
  </footer>
</body>
</html>
HTMLEOF

echo "Created draft: drafts/${SLUG}.html"
echo "Preview:  npx wrangler dev   (drafts are not served; open the file directly, or temporarily copy it into writing/)"
echo "Publish:  tools/publish-post.sh ${SLUG}"
