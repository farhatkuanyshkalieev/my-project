"""Procedural soundtrack for test scene 01 (no third-party audio).
Pizzicato-style plucked theme at 96 BPM (series bible) + action-synced SFX.
Usage: python3 audio_test01.py out.wav
"""
import sys, wave
import numpy as np

SR = 48000
DUR = 10.0
N = int(SR * DUR)
rng = np.random.default_rng(7)
mix = np.zeros((N, 2))


def add(sig, t, gain=1.0, pan=0.0):
    i = int(t * SR)
    if i >= N:
        return
    sig = sig[: N - i] * gain
    mix[i:i + len(sig), 0] += sig * (1 - max(0, pan))
    mix[i:i + len(sig), 1] += sig * (1 + min(0, pan))


def env(n, a=0.002, d=0.2):
    t = np.arange(n) / SR
    return np.minimum(1, t / a) * np.exp(-t / d)


def pluck(freq, dur=0.6, bright=0.5):
    # Karplus-Strong plucked string
    n = int(dur * SR)
    p = max(2, int(SR / freq))
    buf = rng.uniform(-1, 1, p)
    out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % p]
        buf[i % p] = (bright * buf[i % p] + (1 - bright) * buf[(i + 1) % p]) * 0.996
    return out * env(n, 0.001, dur * 0.5)


def noise(dur):
    return rng.uniform(-1, 1, int(dur * SR))


def lowpass(x, a):
    y = np.zeros_like(x)
    acc = 0.0
    for i, v in enumerate(x):
        acc += a * (v - acc)
        y[i] = acc
    return y


def sweep(f0, f1, dur, d=0.08):
    n = int(dur * SR)
    f = np.linspace(f0, f1, n)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.002, d)


def thud(dur=0.35, f=90, d=0.12, n_amt=0.35):
    n = int(dur * SR)
    t = np.arange(n) / SR
    body = np.sin(2 * np.pi * (f * t - 20 * t * t)) * np.exp(-t / d)
    return body + lowpass(noise(dur), 0.08) * np.exp(-t / (d * 0.5)) * n_amt * 4


def whoosh(dur=0.45):
    n = int(dur * SR)
    t = np.linspace(0, 1, n)
    x = lowpass(noise(dur), 0.05) * np.sin(np.pi * t) ** 2
    return x * 3


def bell(f=1320, dur=0.9):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.76 * t) + 0.2 * np.sin(2 * np.pi * f * 5.4 * t)
    return s * env(n, 0.001, 0.25)


def click(dur=0.03):
    n = int(dur * SR)
    return noise(dur) * np.exp(-np.arange(n) / SR / 0.004)


# ---------- music: 96 BPM, C - Am - F - G, stops at the big thud (7.0 s) ----------
beat = 60 / 96
note = lambda m: 440 * 2 ** ((m - 69) / 12)
bars = [(48, [64, 67, 72, 67]), (45, [64, 69, 72, 69]), (41, [65, 69, 72, 69]), (43, [67, 71, 74, 71])]
t = 0.0
bar_i = 0
while t < 7.0:
    root, mel = bars[bar_i % 4]
    add(pluck(note(root), 0.9, 0.45), t, 0.32, -0.15)
    for k, m in enumerate(mel):
        tt = t + k * beat
        if tt < 7.0:
            add(pluck(note(m), 0.45, 0.6), tt, 0.16, 0.2)
            if k % 2 == 1 and tt + beat / 2 < 7.0:
                add(pluck(note(m + 12), 0.25, 0.7), tt + beat / 2, 0.06, 0.3)
    t += 4 * beat
    bar_i += 1
# after the shock: one low "uh-oh" pluck pair
add(pluck(note(40), 1.4, 0.4), 8.05, 0.35)
add(pluck(note(39), 1.6, 0.4), 8.75, 0.3)

# ---------- SFX (times match scene-test01.mjs) ----------
add(whoosh(0.6), 0.62, 0.25, -0.5)            # first card falls
add(thud(0.3, 140, 0.07, 0.4), 1.9, 0.45, -0.5)  # lands
add(sweep(420, 980, 0.08, 0.04), 3.15, 0.35, 0.5)  # pop
add(bell(1320), 3.22, 0.18, 0.5)               # notification ding
add(whoosh(0.3), 3.6, 0.12, 0.4)               # reach
add(click(), 4.05, 0.35, 0.4)                  # grab
for tt in (4.85, 5.25, 6.15, 6.6):              # thumb taps
    add(click(0.02), tt, 0.25, 0.35)
for t0, t1 in ((4.45, 4.9), (5.15, 5.6), (5.85, 6.3)):  # cards pile up
    add(whoosh(0.4), t0, 0.12, -0.5)
    add(thud(0.3, 120, 0.08, 0.4), t1, 0.4, -0.5)
add(whoosh(0.5), 6.55, 0.25, -0.5)
add(thud(0.8, 55, 0.3, 0.6), 7.0, 1.0, -0.3)   # BIG THUD
add(sweep(300, 900, 0.18, 0.08), 7.12, 0.18, 0.2)  # startle
add(whoosh(0.5), 7.3, 0.2, 0.3)                # jump
add(thud(0.25, 110, 0.06, 0.3), 7.85, 0.35, 0.3)  # landing
add(sweep(260, 120, 0.16, 0.06), 9.3, 0.3)     # gulp

# ---------- write ----------
mix /= max(1e-9, np.abs(mix).max()) / 0.9
fade = int(0.3 * SR)
mix[-fade:] *= np.linspace(1, 0, fade)[:, None]
pcm = (mix * 32767).astype(np.int16)
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print('audio written', sys.argv[1])
