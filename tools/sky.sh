#!/bin/sh
# NASA's Scientific Visualization Studio, Deep Star Maps 2020, Ernie Wright.
# 4k equatorial linear EXR to a compact GPU sky texture.
set -eu
dir=$(mktemp -d)
curl -fsSL https://svs.gsfc.nasa.gov/vis/a000000/a004800/a004851/starmap_2020_4k.exr -o "$dir/star.exr"
ffmpeg -y -v error -i "$dir/star.exr" -vf 'format=gbrp16le,eq=gamma=1.65' -q:v 2 -frames:v 1 assets/stars.jpg
