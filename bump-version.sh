#!/bin/sh
# Release step: one new site version in all 3 places (js/version.js APP_VERSION, version.json, ?v= of every local
# <script>/<link rel=stylesheet> in index.html). Open tabs see version.json change → quiet reload on the home page.
# usage (from game/): sh bump-version.sh [version]   — default: now, YYYYMMDDHHMM
set -e
V=${1:-$(date +%Y%m%d%H%M)}
echo "$V" | grep -Eq '^[A-Za-z0-9._-]{1,40}$' || { echo "bump-version: bad version «$V»"; exit 1; }
sed -i "s/^const APP_VERSION = \".*\";/const APP_VERSION = \"$V\";/" js/version.js
printf '{"v":"%s"}\n' "$V" > version.json
sed -i -E "s#(<script src=\"js/[^\"?]+\.js)(\?v=[^\"]*)?\"#\1?v=$V\"#g; s#(<link rel=\"stylesheet\" href=\"css/[^\"?]+\.css)(\?v=[^\"]*)?\"#\1?v=$V\"#g" index.html
n=$(grep -c "?v=$V\"" index.html); all=$(grep -Ec '<script src="js/|<link rel="stylesheet" href="css/' index.html)
grep -q "const APP_VERSION = \"$V\";" js/version.js && [ "$n" = "$all" ] || { echo "bump-version: not all places got $V ($n of $all tags)"; exit 1; }
echo "bump-version: $V (js/version.js, version.json, $n tags in index.html)"
