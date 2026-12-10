#!/usr/bin/env python3
"""Сгенерировать инструментальный трек в ElevenLabs Music. ПЛАТНО (≈825 кредитов за минуту) — сначала спросить автора.
Запуск: ELEVENLABS_API_KEY=... python3 music_gen.py <выход.mp3> <секунд> "<промпт по-английски>"
Потом нормализовать: ffmpeg -i трек.mp3 -af loudnorm=I=-18:TP=-2:LRA=11 -ar 48000 трек.wav"""
import json, os, sys, urllib.request, urllib.error
out, secs, prompt = sys.argv[1], float(sys.argv[2]), sys.argv[3]
key = os.environ.get("ELEVENLABS_API_KEY") or sys.exit("нет ELEVENLABS_API_KEY в окружении")
if os.path.exists(out): sys.exit(f"уже есть: {out}")
req = urllib.request.Request("https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128",
    data=json.dumps({"prompt": prompt, "music_length_ms": int(secs * 1000), "force_instrumental": True}).encode(),
    headers={"xi-api-key": key, "Content-Type": "application/json"})
try:
    open(out, "wb").write(urllib.request.urlopen(req, timeout=600).read()); print("готово:", out)
except urllib.error.HTTPError as e:
    sys.exit(f"ошибка {e.code}: {e.read()[:300]}")
