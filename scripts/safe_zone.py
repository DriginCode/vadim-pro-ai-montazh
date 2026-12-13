# Безопасная зона рилса: кладёт на кадры маску того, что закрывает Instagram, TikTok и Shorts. Проверено на Mac, для Windows ничего отдельного не нужно.
# Запуск: python3 scripts/safe_zone.py <ролик.mp4> <лист.png> 3 10 20   (числа — секунды; брать по кадру на каждую сцену)
# Красное — под кнопками и подписями приложения, чёрные полосы по бокам — Instagram срезает на вытянутом телефоне.
# Норма: ни одной надписи и ни одного лица в красном или чёрном. Зона: y 300–1400, x 80–920, ниже y 900 — x до 840.
import subprocess, sys

if len(sys.argv) < 4:
    sys.exit("нужно: python3 scripts/safe_zone.py ролик.mp4 лист.png 3 10 20")
video, out, times = sys.argv[1], sys.argv[2], sys.argv[3:]
RED = [(0, 0, 1080, 300), (0, 1400, 1080, 520), (0, 300, 80, 1100), (920, 300, 160, 600), (840, 900, 240, 500)]
BLACK = [(0, 0, 47, 1920), (1033, 0, 47, 1920)]
box = lambda r, c: f"drawbox=x={r[0]}:y={r[1]}:w={r[2]}:h={r[3]}:color={c}:t=fill"
mask = ",".join([box(r, "red@0.35") for r in RED] + [box(r, "black@0.8") for r in BLACK])
cmd = ["ffmpeg", "-y", "-v", "error"]
for t in times:
    cmd += ["-ss", t, "-i", video]
parts = [f"[{i}:v]trim=end_frame=1,scale=1080:1920,setsar=1,{mask},scale=360:-2[v{i}]" for i in range(len(times))]
tail = "".join(f"[v{i}]" for i in range(len(times))) + (f"hstack=inputs={len(times)}[o]" if len(times) > 1 else "null[o]")
subprocess.run(cmd + ["-filter_complex", ";".join(parts + [tail]), "-map", "[o]", "-frames:v", "1", out], check=True)
print("готово:", out, "— посмотреть: все надписи и лица вне красного и чёрного")
