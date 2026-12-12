# Вырезка человека из фона → прозрачное видео person.webm. Для Windows (работает и на Mac). Бесплатно, на своём компьютере.
# На Mac лучше scripts/cutout.sh (Apple Vision): край чище. Здесь — MediaPipe от Google.
# Один раз:  pip install mediapipe     (нужен ещё ffmpeg)
# Запуск:    python scripts/cutout.py <видео.mp4> <ширина> <высота> [папка_выхода=.]
# Человек держит в руках товар или микрофон → добавить в конец --things (тогда может прихватить и мебель рядом).
# Первый запуск скачивает модель Google (~16 МБ) в папку scripts. Предупредить автора.
# Делает то же, что cutout.sh: src.mp4, matte.mp4 (ч/б маска), person.webm (VP9 с альфой).
import os, subprocess, sys, urllib.request

import cv2
import mediapipe as mp
import numpy as np
from mediapipe.tasks import python as mpt
from mediapipe.tasks.python import vision

URL = ("https://storage.googleapis.com/mediapipe-models/image_segmenter/"
       "selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite")


def model_bytes():
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "selfie_multiclass_256x256.tflite")
    if not os.path.exists(path):
        print("качаю модель Google, ~16 МБ…", flush=True)
        urllib.request.urlretrieve(URL, path + ".part")
        os.replace(path + ".part", path)
    with open(path, "rb") as f:  # байтами, а не путём: русские буквы в пути на Windows
        return f.read()


def person_mask(m, things):
    """Классы модели: 0 фон, 1 волосы, 2 тело, 3 лицо, 4 одежда, 5 вещи.
    «Вещи» — это и кепка, и диван за рукой. Поэтому берём их только около головы."""
    fg = m[1] + m[2] + m[3] + m[4]
    if things:
        return fg + m[5]
    ys, xs = np.where(m[3] > 0.5)
    if len(ys) > 20:
        y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
        h, w = y1 - y0 + 1, x1 - x0 + 1
        a, b = max(0, int(y0 - 1.2 * h)), int(y1 + 0.2 * h)
        c, d = max(0, int(x0 - 0.5 * w)), int(x1 + 0.5 * w)
        fg[a:b, c:d] += m[5][a:b, c:d]
    return fg


def main():
    sys.stdout.reconfigure(encoding="utf-8")  # консоль Windows иначе падает на русских буквах
    things = "--вещи" in sys.argv or "--things" in sys.argv
    sys.argv = [a for a in sys.argv if a not in ("--вещи", "--things")]
    if len(sys.argv) < 4:
        sys.exit("Запуск: python scripts/cutout.py <видео.mp4> <ширина> <высота> [папка_выхода]")
    src, W, H = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
    out = sys.argv[4] if len(sys.argv) > 4 else "."
    os.makedirs(out, exist_ok=True)
    norm, matte, person = (os.path.join(out, n) for n in ("src.mp4", "matte.mp4", "person.webm"))
    ff = ["ffmpeg", "-v", "error", "-y"]

    subprocess.run(ff + ["-i", src, "-an", "-vf",
                         f"fps=30,scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H}",
                         "-c:v", "libx264", "-crf", "14", "-pix_fmt", "yuv420p", norm], check=True)

    seg = vision.ImageSegmenter.create_from_options(vision.ImageSegmenterOptions(
        base_options=mpt.BaseOptions(model_asset_buffer=model_bytes()),
        running_mode=vision.RunningMode.VIDEO, output_confidence_masks=True))
    rd = subprocess.Popen(["ffmpeg", "-v", "error", "-i", norm, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                          stdout=subprocess.PIPE)
    wr = subprocess.Popen(ff + ["-f", "rawvideo", "-pix_fmt", "gray", "-s", f"{W}x{H}", "-r", "30", "-i", "-",
                                "-c:v", "libx264", "-crf", "14", "-pix_fmt", "yuv420p", matte],
                          stdin=subprocess.PIPE)
    r = max(4, round(min(W, H) / 110))  # радиус уточнения края по самой картинке
    n = 0
    while True:
        raw = rd.stdout.read(W * H * 3)
        if len(raw) < W * H * 3:
            break
        rgb = np.frombuffer(raw, np.uint8).reshape(H, W, 3).copy()
        res = seg.segment_for_video(mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb), n * 1000 // 30)
        fg = person_mask([np.squeeze(m.numpy_view()) for m in res.confidence_masks], things)
        fg = cv2.resize(fg.astype(np.float32), (W, H), interpolation=cv2.INTER_LINEAR)
        fg = cv2.ximgproc.guidedFilter(rgb, fg, r, 1e-4 * 255 * 255)
        fg = cv2.GaussianBlur(fg, (0, 0), r / 3)  # край без зазубрин
        wr.stdin.write((np.clip(fg, 0, 1) * 255).astype(np.uint8).tobytes())
        n += 1
        if n % 150 == 0:
            print(f"кадров: {n}", flush=True)
    wr.stdin.close()
    if rd.wait() or wr.wait() or n == 0:
        sys.exit("ffmpeg не справился: проверь видео")

    # Порог + erosion + лёгкое размытие, как в cutout.sh: без «призраков» фона вокруг рук.
    subprocess.run(ff + ["-i", norm, "-i", matte, "-filter_complex",
                         "[1]format=gray,lutyuv=y='if(gt(val,150),255,0)',erosion,gblur=sigma=1.2[a];"
                         "[0][a]alphamerge,format=yuva420p",
                         "-an", "-c:v", "libvpx-vp9", "-crf", "30", "-b:v", "0", "-row-mt", "1", "-deadline", "good",
                         "-cpu-used", "4", "-auto-alt-ref", "0", "-threads", "2", person], check=True)
    print(f"готово: {matte}, {person} (кадров: {n})")


if __name__ == "__main__":
    main()
