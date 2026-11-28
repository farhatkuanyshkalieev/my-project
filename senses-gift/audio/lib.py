"""Shared mixing helpers for the SENSES videos (120 BPM, 30 fps → 1 beat = 15 frames)."""
import os
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve, resample
from scipy.io import wavfile

SR = 44100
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




def clip(buf, name, src, dur, at, gain, pan=0.0, fade=0.04):
    """Place a slice [src, src+dur] of a pack sample (with short fades) at time `at`."""
    x, _ = sample(name)
    s = x[int(src * SR) : int((src + dur) * SR)].copy()
    n = int(fade * SR)
    s[:n] *= np.linspace(0, 1, n)
    s[-n:] *= np.linspace(1, 0, n)
    place(buf, s, at, gain, pan)
