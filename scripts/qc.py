# ОТК готового ролика: длина, громкость, мигание и скачки яркости по каждому кадру. Работает на Mac и Windows.
# Запуск: python3 scripts/qc.py <ролик.mp4>   (на Windows: python scripts/qc.py ...)
# Норма: громкость −16 LUFS ±1, пик ниже −1 дБ; скачки яркости только там, где задуман переход.
import re, subprocess, sys

f = sys.argv[1]
run = lambda cmd: subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")

out = run(["ffprobe", "-v", "error", "-show_entries", "format=duration:stream=width,height,r_frame_rate", "-of", "compact", f]).stdout
print("== длина и размер\n" + out.strip())
fps_m = re.search(r"r_frame_rate=(\d+)/(\d+)", out)
fps = int(fps_m.group(1)) / int(fps_m.group(2)) if fps_m and int(fps_m.group(2)) else 30

err = run(["ffmpeg", "-nostats", "-i", f, "-af", "loudnorm=print_format=summary", "-f", "null", "-"]).stderr
print("== громкость")
for line in err.splitlines():
    if "Input Integrated" in line or "Input True Peak" in line:
        print("  " + line.strip())

err = run(["ffmpeg", "-v", "info", "-i", f, "-vf", "scale=270:-2,signalstats,metadata=mode=print:key=lavfi.signalstats.YAVG", "-f", "null", "-"]).stderr
y = [float(v) for v in re.findall(r"YAVG=([0-9.]+)", err)]
print("== скачки яркости (кадр: было → стало)")
for i in range(1, len(y)):
    if abs(y[i] - y[i - 1]) > 25:
        print(f"  кадр {i} ({i / fps:.2f} с): {y[i - 1]:.0f} → {y[i]:.0f}")
print("  проверено кадров:", len(y))
print("== мигание (яркость скачет туда-обратно 3 кадра подряд)")
bad = [i - 1 for i in range(2, len(y)) if (a := y[i - 1] - y[i - 2]) * (b := y[i] - y[i - 1]) < 0 and abs(a) > 4 and abs(b) > 4]
for i in bad[:5]:
    print(f"  кадр {i} ({i / fps:.2f} с)")
print("  подозрительных кадров:", len(bad))
