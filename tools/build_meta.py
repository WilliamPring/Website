#!/usr/bin/env python3
"""Regenerate sitemap.xml and feed.xml from the pages themselves.

Reads each writing/*.html for its canonical URL, title, description,
datePublished and dateModified (from the JSON-LD block), so the only
source of truth is the article file. Standard library only.

Usage: python3 tools/build_meta.py
"""
import glob
import json
import os
import re
from datetime import datetime, timezone
from email.utils import format_datetime
from xml.sax.saxutils import escape

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://williampring.ca"


def read_article(path):
    s = open(path, encoding="utf-8").read()
    data = {}
    for block in re.findall(r'<script type="application/ld\+json">(.*?)</script>', s, re.S):
        obj = json.loads(block)
        if obj.get("@type") == "Article":
            data = obj
    if not data:
        return None
    return {
        "url": re.search(r'rel="canonical" href="([^"]+)"', s).group(1),
        "title": data["headline"],
        "description": data.get("description", ""),
        "published": data["datePublished"],
        "modified": data.get("dateModified", data["datePublished"]),
    }


def main():
    articles = [a for a in (read_article(p) for p in glob.glob(os.path.join(ROOT, "writing", "*.html"))) if a]
    articles.sort(key=lambda a: a["published"], reverse=True)
    newest = max([a["modified"] for a in articles] + ["1970-01-01"])

    # sitemap.xml
    urls = [(SITE + "/", newest, "1.0"), (SITE + "/writing", newest, "0.9")]
    urls += [(a["url"], a["modified"], "0.8") for a in articles]
    lines = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for loc, mod, pri in urls:
        lines += ["  <url>", f"    <loc>{escape(loc)}</loc>", f"    <lastmod>{mod}</lastmod>",
                  f"    <priority>{pri}</priority>", "  </url>"]
    lines.append("</urlset>")
    open(os.path.join(ROOT, "sitemap.xml"), "w", encoding="utf-8").write("\n".join(lines) + "\n")

    # feed.xml (RSS 2.0)
    def rfc822(d):
        return format_datetime(datetime.strptime(d, "%Y-%m-%d").replace(tzinfo=timezone.utc))

    items = []
    for a in articles:
        items.append(
            "    <item>\n"
            f"      <title>{escape(a['title'])}</title>\n"
            f"      <link>{escape(a['url'])}</link>\n"
            f"      <guid isPermaLink=\"true\">{escape(a['url'])}</guid>\n"
            f"      <pubDate>{rfc822(a['published'])}</pubDate>\n"
            f"      <description>{escape(a['description'])}</description>\n"
            "    </item>"
        )
    feed = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n'
        "  <channel>\n"
        "    <title>William Pring · Writing</title>\n"
        f"    <link>{SITE}/writing</link>\n"
        f'    <atom:link href="{SITE}/feed.xml" rel="self" type="application/rss+xml"/>\n'
        "    <description>Write-ups on Linux, homelab, hardware, and building things.</description>\n"
        "    <language>en-ca</language>\n"
        f"    <lastBuildDate>{rfc822(newest)}</lastBuildDate>\n"
        + "\n".join(items) + "\n"
        "  </channel>\n"
        "</rss>\n"
    )
    open(os.path.join(ROOT, "feed.xml"), "w", encoding="utf-8").write(feed)
    print(f"sitemap.xml + feed.xml written ({len(articles)} articles)")


if __name__ == "__main__":
    main()
