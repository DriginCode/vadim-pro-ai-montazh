#!/usr/bin/env python3
"""Расшифровка по словам (faster-whisper, локально, бесплатно). Монтажёр Vadim Pro AI.
Запуск: python3 words.py <видео|аудио> [модель=small] [язык=ru] > words.tsv
Выход: строки «начало<TAB>конец<TAB>слово». Модель скачается сама при первом запуске (~500 МБ для small).
Нужно: pip install faster-whisper; ffmpeg в PATH."""
import subprocess, sys, tempfile, os
from faster_whisper import WhisperModel
src = sys.argv[1]; model = sys.argv[2] if len(sys.argv) > 2 else "small"; lang = sys.argv[3] if len(sys.argv) > 3 else "ru"
with tempfile.TemporaryDirectory() as d:
    wav = os.path.join(d, "a.wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-ac", "1", "-ar", "16000", wav], check=True)
    m = WhisperModel(model, device="cpu", compute_type="int8")
    segs, _ = m.transcribe(wav, language=lang, word_timestamps=True, vad_filter=True, beam_size=5)
    for s in segs:
        for w in s.words:
            print(f"{w.start:.2f}\t{w.end:.2f}\t{w.word.strip()}")
