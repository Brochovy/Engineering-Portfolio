#!/usr/bin/env bash
# Run from the repository root with an already reviewed, public image.
set -euo pipefail
[[ $# == 2 && $2 =~ ^[a-z0-9-]+$ && -f "$1" ]] || { echo 'Usage: bash src/import-media.sh /path/to/image.png short-name'; exit 1; }
out="assets/media/$2"
if command -v magick >/dev/null; then tool=magick; else tool=convert; fi
"$tool" "$1" -auto-orient -background white -alpha remove -strip -quality 95 "$out.jpg"
"$tool" "$1" -auto-orient -strip -quality 94 "$out.webp"
"$tool" "$1" -auto-orient -resize '640x>' -strip -quality 90 "$out-sm.webp"
"$tool" "$out.jpg" -resize 1200x630 -gravity center -background '#101b26' -extent 1200x630 -strip -quality 90 "$out-share.jpg"
