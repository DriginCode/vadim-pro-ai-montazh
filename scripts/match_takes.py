#!/usr/bin/env python3
"""Выровнять тембр и громкость дублей, снятых в разное время («с 15 секунды другой голос»).
Каждый кусок между склейками подгоняется плавной EQ-кривой (1/3 октавы, ±8 дБ) к среднему тембру всех кусков.
Запуск: python3 match_takes.py <вход.wav> <выход.wav> <склейка1> <склейка2> ...   (секунды склеек)
Нужно: pip install soundfile numpy"""
import soundfile as sf, numpy as np, sys
src, out = sys.argv[1], sys.argv[2]
cuts = [0.0] + [float(x) for x in sys.argv[3:]] + [None]
a, sr = sf.read(src); a = a if a.ndim == 1 else a.mean(1); N = len(a)
edges = [int(c * sr) if c is not None else N for c in cuts]
n = 4096; fq = np.fft.rfftfreq(n, 1 / sr)
def spec(x):
    w = np.hanning(n); fr = [x[i:i+n] for i in range(0, len(x) - n, n // 2)]
    e = np.array([np.sqrt(np.mean(f ** 2)) for f in fr]); thr = np.percentile(e, 40)
    S = np.mean([np.abs(np.fft.rfft(f * w)) ** 2 for f, ee in zip(fr, e) if ee > thr], 0)
    lv = np.sqrt(np.mean(np.concatenate([f for f, ee in zip(fr, e) if ee > thr]) ** 2))
    return 10 * np.log10(S + 1e-12), lv
def smooth(db):
    o = np.empty_like(db)
    for i, f in enumerate(fq):
        m = (fq >= f / 2 ** (1 / 6)) & (fq <= f * 2 ** (1 / 6)); o[i] = db[m].mean() if m.any() else db[i]
    return o
segs = [(edges[i], edges[i + 1]) for i in range(len(edges) - 1)]
S = [spec(a[i:j]) for i, j in segs]; prof = [smooth(s) for s, _ in S]
target = np.mean(prof, 0); tlv = np.median([lv for _, lv in S])
y = np.zeros(N); wsum = np.zeros(N); xf = int(0.04 * sr)
for (i, j), p, (_, lv) in zip(segs, prof, S):
    g = np.clip(target - p, -8, 8); g[fq < 60] = 0
    lo, hi = max(0, i - xf), min(N, j + xf); x = a[lo:hi]
    X = np.fft.rfft(x); X *= 10 ** (np.interp(np.fft.rfftfreq(len(x), 1 / sr), fq, g) / 20)
    seg = np.fft.irfft(X, len(x)) * (tlv / lv); w = np.ones(hi - lo)
    if lo < i: w[: 2 * xf] = np.linspace(0, 1, 2 * xf)
    if hi > j: w[-2 * xf:] = np.linspace(1, 0, 2 * xf)
    y[lo:hi] += seg * w; wsum[lo:hi] += w
    print(f"{i/sr:6.2f}-{j/sr:6.2f}  высокие(5 кГц) {np.interp(5000,fq,g):+.1f} дБ  громкость {20*np.log10(tlv/lv):+.1f} дБ")
sf.write(out, y / np.maximum(wsum, 1e-6), sr)
