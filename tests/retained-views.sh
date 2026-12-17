#!/usr/bin/env bash
# Compare real entry/worker/mesh/raster output against unchanged V18 at phone
# aspect ratios. CSS layout, mobile hardware and FPS are not benchmarked.
# Usage: bash tests/retained-views.sh PATH_TO_V18_CHECKOUT EMPTY_OUTPUT_FOLDER
set -euo pipefail
BASE=$(realpath "${1:?exact V18 checkout}")
OUT=$(realpath -m "${2:?new output directory}")
test ! -e "$OUT" || { echo "Use a new output directory." >&2; exit 2; }
capture(){
  local arm=$1 trial=$2 w=$3 h=$4 source=${5:-} path
  path="$OUT/${w}x${h}/$arm"
  mkdir -p "$path"
  node tests/crown-native.mjs "$path" "$trial" habitat-entry "$w" "$h" "$source"
  python3 tests/near-native.py "$path"
  # Only the audited PNGs and reports are needed after replay.
  find "$path" -maxdepth 1 -type f -name '*.bin' -delete
}
compare(){
  local w=$1 h=$2 test=$3
  local dir="$OUT/${w}x${h}" count=0
  for f in "$dir/$test/"*.png;do
    cmp "$f" "$dir/base/${f##*/}"
    count=$((count+1))
  done
  printf '%s×%s %s: %s PNGs byte-identical to live V18\n' "$w" "$h" "$test" "$count"
}
for size in "320 780 yen-tuc" "430 932 linh-khi";do
  read -r w h alias <<< "$size"
  capture base base "$w" "$h" "$BASE"
  capture "$alias" "$alias" "$w" "$h"
  compare "$w" "$h" "$alias"
done
capture base water-base 932 430 "$BASE"
capture water water 932 430
compare 932 430 water
