#!/bin/bash
# Вырезка человека из фона → прозрачное видео person.webm. Только macOS (Apple Vision, бесплатно, без интернета). На Windows — cutout.py.
# Запуск: scripts/cutout.sh <видео.mp4> <ширина> <высота> [папка_выхода=.]
# Ширина×высота = размер, в котором человек нужен в ролике (видео приводится к нему). Нужны Xcode Command Line Tools (xcode-select --install).
# Делает: matte.mp4 (ч/б маска) и person.webm (VP9 с альфой). В Remotion: <OffthreadVideo src=... transparent />
# Жёсткий порог 228 + erosion + gblur 1.2 — без «призраков» фона вокруг быстрых рук. Мягкую маску и tmix НЕ использовать.
set -euo pipefail
IN="$1"; W="$2"; H="$3"; OUT="${4:-.}"; HERE="$(cd "$(dirname "$0")" && pwd)"; mkdir -p "$OUT"
ffmpeg -v error -y -i "$IN" -an -vf "fps=30,scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H}" -c:v libx264 -crf 14 -pix_fmt yuv420p "$OUT/src.mp4"; IN="$OUT/src.mp4"
[ -x "$HERE/person_matte" ] || swiftc -O "$HERE/person_matte.swift" -o "$HERE/person_matte"
"$HERE/person_matte" "$IN" "$W" "$H" | ffmpeg -v error -y -threads 2 -f rawvideo -pix_fmt gray -s "${W}x${H}" -r 30 -i - -c:v libx264 -crf 14 -pix_fmt yuv420p "$OUT/matte.mp4"
ffmpeg -v error -y -i "$IN" -i "$OUT/matte.mp4" -filter_complex "[1]format=gray,lutyuv=y='if(gt(val,228),255,0)',erosion,gblur=sigma=1.2[a];[0][a]alphamerge,format=yuva420p" -an -c:v libvpx-vp9 -crf 30 -b:v 0 -row-mt 1 -deadline good -cpu-used 4 -auto-alt-ref 0 -threads 2 "$OUT/person.webm"
echo "готово: $OUT/matte.mp4, $OUT/person.webm"
