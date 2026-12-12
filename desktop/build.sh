#!/bin/sh
# Embed the finished offline build without transforming a byte of its payload.
set -eu
src=$(CDPATH='' cd "$(dirname "$0")" && pwd)
input=${1:-"$src/../dist/index.html"}
output=${2:-"$src/../dist/StillSouth-linux-x86_64"}
if [ "$(uname -sm)" != "Linux x86_64" ]; then
    echo "Run on x86_64 Linux. For macOS use build-mac.sh." >&2
    exit 1
fi
if [ ! -s "$input" ]; then
    echo "Build the offline game first. Missing $input" >&2
    exit 1
fi
tmp=$(mktemp -d "${TMPDIR:-/tmp}/still-south.XXXXXX")
trap 'rm -f "$tmp/game.html" "$tmp/game.o" "$tmp/launcher"; rmdir "$tmp"' EXIT
cp "$input" "$tmp/game.html"
cc=${CC:-cc}
(cd "$tmp" && "$cc" -c "$src/game.S" -o game.o)
"$cc" -O2 -std=c11 -Wall -Wextra -Werror -fPIE -static-pie -s \
    -fstack-protector-strong -D_FORTIFY_SOURCE=2 -Wl,-z,relro,-z,now \
    -o "$tmp/launcher" "$src/launcher.c" "$tmp/game.o"
"$tmp/launcher" --print-html | cmp "$input" -
mkdir -p "$(dirname "$output")"
install -m 755 "$tmp/launcher" "$output"
printf 'Built %s\n' "$output"
