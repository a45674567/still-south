#!/bin/sh
# An architecture-neutral Finder bundle using macOS's built-in shell and open.
set -eu
src=$(CDPATH='' cd "$(dirname "$0")" && pwd)
input=${1:-"$src/../dist/index.html"}
app=${2:-"$src/../dist/Still South.app"}
if [ ! -s "$input" ]; then
    echo "Build the offline game first. Missing $input" >&2
    exit 1
fi
mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources"
cp "$input" "$app/Contents/Resources/index.html"
cp "$src/Info.plist" "$app/Contents/Info.plist"
cp "$src/mac-launch" "$app/Contents/MacOS/StillSouth"
chmod 755 "$app/Contents/MacOS/StillSouth"
cmp "$input" "$app/Contents/Resources/index.html"
printf 'Built %s\n' "$app"
