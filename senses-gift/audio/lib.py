"""Shared synth + mixing helpers for the SENSES videos (120 BPM, 30 fps → 1 beat = 15 frames)."""
import os
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve, resample
from scipy.io import wavfile

SR = 44100
BEAT = 0.5
BAR = 2.0
rng = np.random.default_rng(11)
PACK = os.path.join(os.path.dirname(__file__), "pack")


def t_(d):
    return np.arange(int(SR * d)) / SR


def mtof(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def filt(x, kind, f):
    return sosfilt(butter(2, f, btype=kind, fs=SR, output="sos"), x)


def place(buf, sig, at, gain=1.0, pan=0.0):
    i = int(at * SR)
    if i >= buf.shape[1] or i < 0:
        return
    sig = sig[: buf.shape[1] - i]
    buf[0, i : i + len(sig)] += sig * gain * np.cos((pan + 1) * np.pi / 4)
    buf[1, i : i + len(sig)] += sig * gain * np.sin((pan + 1) * np.pi / 4)


def make_ir(dur=2.4, decay=3.2, tone=5000):
    t = t_(dur)
    ir = np.stack([rng.standard_normal(len(t)), rng.standard_normal(len(t))]) * np.exp(-t * decay)
    ir = np.stack([filt(ch, "low", tone) for ch in ir])
    ir[:, : int(0.012 * SR)] *= np.linspace(0, 1, int(0.012 * SR))
    return ir / np.sqrt((ir ** 2).sum(axis=1, keepdims=True))


def reverb(buf, wet, ir):
    return buf + np.stack([fftconvolve(buf[c], ir[c])[: buf.shape[1]] for c in range(2)]) * wet


def pad_note(m, d):
    t = t_(d + 1.4)
    f = mtof(m)
    sig = np.zeros_like(t)
    for det in (-0.07, 0.0, 0.07):
        for k in range(1, 7):
            sig += np.sin(2 * np.pi * f * 2 ** (det / 12) * k * t + rng.uniform(0, 6)) / k ** 1.7
    env = np.minimum(t / 0.7, 1.0) * np.where(t > d, np.exp(-(t - d) * 3), 1.0)
    return filt(sig * env, "low", 1500) * 0.05


def drop_pluck(m, vel=1.0, d=1.2):
    """Water-drop pluck: sine that 'blips' down into pitch, quick decay."""
    t = t_(d)
    f = mtof(m) * (1 + 0.6 * np.exp(-t * 70))
    ph = 2 * np.pi * np.cumsum(f) / SR
    sig = np.sin(ph) + 0.18 * np.sin(2 * ph)
    return sig * np.minimum(t / 0.003, 1) * np.exp(-t * 5.5) * vel * 0.17


def bass(m, d):
    t = t_(d)
    f = mtof(m)
    sig = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(4 * np.pi * f * t)
    return sig * np.minimum(t / 0.02, 1) * np.exp(-t * 1.1) * np.minimum((d - t) / 0.05, 1) * 0.32


def kick():
    t = t_(0.45)
    f = 45 + 75 * np.exp(-t * 30)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7.5) * 0.55


def snap():
    t = t_(0.25)
    return filt(rng.standard_normal(len(t)), "band", [1400, 5200]) * np.exp(-t * 26) * 0.15


def shaker(acc):
    t = t_(0.07)
    n = filt(rng.standard_normal(len(t)), "high", 6500)
    return n * np.minimum(t / 0.006, 1) * np.exp(-t * 60) * (0.05 if acc else 0.028)


def bell(m, vel=1.0, d=3.0):
    t = t_(d)
    f = mtof(m)
    sig = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * dec)
              for r, a, dec in ((1, 1, 1.6), (2.76, 0.45, 3.5), (5.4, 0.25, 7), (8.9, 0.12, 12)))
    return sig * np.minimum(t / 0.002, 1) * vel * 0.12


def noise_rise(d, f0, f1):
    n = int(SR * d)
    x = rng.standard_normal(n)
    out = np.zeros(n)
    hop = 512
    for i in range(0, n, hop):
        fc = f0 * (f1 / f0) ** (i / n)
        y = filt(x[max(0, i - 2048) : i + hop], "band", [fc * 0.6, min(fc * 1.6, SR / 2 - 100)])
        out[i : i + hop] = y[-len(out[i : i + hop]) :]
    return out * np.linspace(0, 1, n) ** 2.2


_cache = {}


def sample(name, pitch=1.0):
    key = (name, pitch)
    if key not in _cache:
        _, x = wavfile.read(os.path.join(PACK, name + ".wav"))
        x = x.astype(float).mean(axis=1) / 32768
        if pitch != 1.0:
            x = resample(x, int(len(x) / pitch))
        x = x / (np.abs(x).max() + 1e-9)
        win = int(SR * 0.01)
        env = np.sqrt(np.convolve(x ** 2, np.ones(win) / win, "same"))
        _cache[key] = (x, env.argmax() / SR)
    return _cache[key]


def hit(buf, name, t, gain, pan=0.0, pitch=1.0):
    """Place a pack sample so its loudest moment lands exactly on time t."""
    x, peak = sample(name, pitch)
    start = t - peak
    if start < 0:
        x = x[int(-start * SR) :]
        start = 0
    place(buf, x, start, gain, pan)


def norm(x, peak_db):
    return x / np.abs(x).max() * 10 ** (peak_db / 20)


def write(path, x):
    wavfile.write(path, SR, (x.T * 32767).astype(np.int16))


def epiano(m, vel=1.0, d=1.6):
    t = t_(d)
    f = mtof(m)
    mod = np.sin(2 * np.pi * f * t) * (2.2 * np.exp(-t * 7) + 0.35)
    tine = np.sin(2 * np.pi * f * 14 * t) * 0.6 * np.exp(-t * 40)
    return np.sin(2 * np.pi * f * t + mod + tine) * np.minimum(t / 0.004, 1) * np.exp(-t * 2.6) * vel * 0.16


def clip(buf, name, src, dur, at, gain, pan=0.0, fade=0.04):
    """Place a slice [src, src+dur] of a pack sample (with short fades) at time `at`."""
    x, _ = sample(name)
    s = x[int(src * SR) : int((src + dur) * SR)].copy()
    n = int(fade * SR)
    s[:n] *= np.linspace(0, 1, n)
    s[-n:] *= np.linspace(1, 0, n)
    place(buf, s, at, gain, pan)
