#!/bin/sh
# Release step: one new site version in all 4 places (js/version.js APP_VERSION, version.json, ?v= of every local
# <script>/<link rel=stylesheet> in index.html, <meta name="ltq-version"> in index.html = the page's own version).
# Open tabs see version.json change → quiet reload on the home page.
# usage (from game/): sh bump-version.sh [version]   — default: now, YYYYMMDDHHMM
set -e
V=${1:-$(date +%Y%m%d%H%M)}
echo "$V" | grep -Eq '^[A-Za-z0-9._-]{1,40}$' || { echo "bump-version: bad version «$V»"; exit 1; }
sed -i "s/^const APP_VERSION = \".*\";/const APP_VERSION = \"$V\";/" js/version.js
printf '{"v":"%s"}\n' "$V" > version.json
# the page's own version (js/version.js compares version.json with it: an old cached index.html may get a new version.js)
sed -i -E "s#<meta name=\"ltq-version\" content=\"[^\"]*\">#<meta name=\"ltq-version\" content=\"$V\">#" index.html
# every src="js/….js" / href="css/….css", whatever the attribute order of its tag
sed -i -E "s#((src|href)=\"(js|css)/[^\"?]+\.(js|css))(\?v=[^\"]*)?\"#\1?v=$V\"#g" index.html
n=$(grep -Eo "(src|href)=\"(js|css)/[^\"]+\?v=$V\"" index.html | wc -l); all=$(grep -Eo '(src|href)="(js|css)/[^"]+"' index.html | wc -l)
grep -q "const APP_VERSION = \"$V\";" js/version.js && grep -q "<meta name=\"ltq-version\" content=\"$V\">" index.html && [ "$n" = "$all" ] || { echo "bump-version: not all places got $V ($n of $all tags; meta ltq-version / APP_VERSION?)"; exit 1; }
echo "bump-version: $V (js/version.js, version.json, meta + $n tags in index.html)"
