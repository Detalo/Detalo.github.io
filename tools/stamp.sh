#!/bin/sh
# Puts a version taken from each file's content on its link in index.html:
#   site.css -> site.css?v=1a2b3c4d
# GitHub Pages lets browsers keep every file for 10 minutes, each on its own
# clock. Without a version, a fresh index.html can meet a stale site.css.
# Run it after changing site.css, theme.js or app.js, before committing.
set -e
cd "$(dirname "$0")/.."
for f in site.css theme.js app.js; do
  v=$(shasum -a 256 "$f" | cut -c1-8)
  sed -i.bak -E "s#(\"$f)(\\?v=[0-9a-f]+)?\"#\\1?v=$v\"#" index.html
done
rm -f index.html.bak
grep -oE '(site\.css|theme\.js|app\.js)\?v=[0-9a-f]+' index.html
