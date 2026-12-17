#!/usr/bin/env bash
# Offline software raster regression. No Site, account, iPhone or external assets.
# Usage from checkout root: bash tests/crown-suite.sh /path/to/V17 /new/output/folder
set -eu
BASE=$(realpath "${1:?path to V17 source}")
OUT=$(realpath -m "${2:?path to NEW output folder}")
test ! -e "$OUT" || { echo "Use an empty path to avoid stale fixtures" >&2;exit 2; }
mkdir -p "$OUT"
node tests/crown-reference.mjs "$BASE" > "$OUT/reference.json"
cmp "$OUT/reference.json" tests/hoang-v17-reference.json
capture(){
  local arm=$1 suite=$2 width=$3 height=$4 trial=$5 target path source=''
  path="$OUT/$arm/$suite";mkdir -p "$path"
  if [ "$arm" = V17 ];then source=$BASE;fi
  node tests/crown-native.mjs "$path" "$trial" "$suite" "$width" "$height" "$source"
  python3 tests/near-native.py "$path"
}
for arm in V17 candidate;do
  capture "$arm" continuity 700 432 on
  capture "$arm" angles 740 440 on
  capture "$arm" seed 740 440 on
  capture "$arm" join 820 540 on
  capture "$arm" join-portrait 430 826 on
  capture "$arm" macro 820 540 on
  if [ "$arm" = V17 ];then
    capture "$arm" heritage 360 318 off
  else
    capture "$arm" heritage 360 318 hot
  fi
  capture "$arm" path 520 346 on
done
capture candidate retrace 658 448 on
capture candidate isolated 546 408 on
for v in on close;do
  dir="$OUT/candidate/entry-$v";mkdir -p "$dir"
  node tests/crown-native.mjs "$dir" "$v" entry 430 826
  python3 tests/near-native.py "$dir"
done
python3 tests/compare-hoang.py "$OUT/V17" "$OUT/candidate" > "$OUT/compare.json"
python3 tests/crown-oracle.py "$OUT/candidate/isolated" > "$OUT/oracle.json"
for test in A1 B1 B2 A2 B3 A3;do
  case "$test" in A*) arm=V17;; B*) arm=candidate;; esac
  VMM_COST="$OUT/cost-$test.json" python3 tests/near-native.py "$OUT/$arm/path"
done
