#!/bin/bash
# Замедлить кусок видео с дорисовкой промежуточных кадров (без повторов и мигания).
# Нужно, когда голос (например, досказанный клоном) длиннее живого видео и рот должен двигаться до конца.
# Запуск: scripts/slow_tail.sh <видео> <начало_с> <длина_с> <скорость 0.5–0.9> <выход.mp4>
# Для вырезанного человека замедлить отдельно и видео, и matte.mp4, потом собрать альфу как в cutout.sh.
# НЕ делать замедление смешиванием кадров в Remotion: полупрозрачный вырез рисуется дважды и мигает.
set -euo pipefail
ffmpeg -v error -y -ss "$2" -t "$3" -i "$1" -an -vf "setpts=PTS/$4,minterpolate=fps=30:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1" -c:v libx264 -crf 14 -pix_fmt yuv420p -threads 2 "$5"
echo "готово: $5 ($(ffprobe -v error -show_entries format=duration -of csv=p=0 "$5") с)"
