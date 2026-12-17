#!/usr/bin/env bash
# Verify the old specimen URL enters the unchanged Thụ Mộc, then compare the
# retained three scenes through the real HTML/Worker/GLES command path.
# Usage: bash tests/lam-nang-retirement.sh PATH_TO_V20 EMPTY_OUTPUT_FOLDER
set -euo pipefail
BASE=$(realpath "${1:?exact V20 checkout}")
OUT=$(realpath -m "${2:?new output directory}")
test ! -e "$OUT" || { echo "Use a new output directory." >&2; exit 2; }
mkdir -p "$OUT"/{old,new}
width=430; height=932
(
 cd "$BASE"
 node tests/lumen-entry.mjs "$OUT/old" 0:0:0 "$width" "$height"
 python3 tests/native.py "$OUT/old" thu-moc.png
)
FORM_LAB_LUMEN_URL='?mau=lam-nang&goc=duoi&nguon=dong' node tests/lumen-entry.mjs "$OUT/new" 0:0:0 "$width" "$height"
python3 tests/native.py "$OUT/new" thu-moc.png
cmp "$OUT/old/thu-moc.png" "$OUT/new/thu-moc.png"
printf '%s×%s Lam Nang alias: pixel-identical to V20 direct Thụ Mộc\n' "$width" "$height"
for arm in old new;do
 suffix=''; trial='yen-tuc'
 if [ "$arm" = old ];then suffix="$BASE";trial=base;fi
 path="$OUT/$arm/habitat"
 mkdir "$path"
 node tests/crown-native.mjs "$path" "$trial" habitat-entry "$width" "$height" "$suffix"
 python3 tests/near-native.py "$path"
 find "$OUT/$arm" -type f -name '*.bin' -delete
done
for f in "$OUT/new/habitat/"*.png;do
 cmp "$f" "$OUT/old/habitat/${f##*/}"
done
printf '%s×%s Cổ thụ → Mạch Xuân → Suối Ngân → Cổ thụ: 5 frames byte-identical to V20\n' "$width" "$height"
