"""Final audio for «The Gift of Beauty» (29 s) and its 15 s cut: music bed + SFX from the user's pack, mixed.

Philosophy: few sounds, each one on a motivated moment (a transition or a physical action), and each one
clearly audible. Instead of fixed gains every cue is levelled against the music at that exact moment
(short-term RMS), so a whoosh in a quiet passage and one at the climax read the same. Under each cue the
music dips a couple of dB (fast attack, slow release) so the effect sits in front without being loud.
SFX get a high-pass (no mud against the score), a soft top roll-off (no hiss) and a short shared room.
The score's final section is ridden down so it does not jump out. The master is brought to the original
bed's loudness and peak-limited at -1 dBFS (no clipping).
"""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import pyloudnorm  # noqa: E402
from lib import SR, filt, make_ir, np, reverb, sample  # noqa: E402
from scipy.io import wavfile  # noqa: E402

AUD = os.path.join(os.path.dirname(__file__), "..", "public", "audio")

# (time s, sample, level vs music dB, pan, pitch, high-pass Hz, duck dB)
# level: the sound's loudest 50 ms relative to the music's loudest 50 ms around the cue (±250 ms).
GIFT29 = [
    (0.10, "whoosh", 1.0, 0.25, 1.08, 140, 3.0),        # question tracks in, ribbon starts to draw
    (3.33, "whoosh_elec", -1.0, 0.0, 0.9, 300, 2.5),    # envelope rises: the offer appears
    (5.03, "click", -1.0, -0.15, 0.85, 200, 2.5),       # bow pulled tight
    (7.55, "whoosh", 1.0, -0.35, 0.8, 120, 3.0),        # untie + sleeve pulled away
    (10.77, "whoosh_elec", -1.0, -0.3, 0.95, 300, 2.5), # ribbon threads «КРАСОТУ»
    (12.07, "whoosh_elec", -3.0, 0.05, 1.0, 300, 2.0),  # «ЗАБОТУ» (lighter, same motif)
    (13.40, "whoosh_elec", -1.5, 0.3, 1.05, 300, 2.5),  # «УДОВОЛЬСТВИЕ»
    # tags land — the same tick for all four (bulk5 = the tick, bulk3 underneath = a little body)
    (15.50, "bulk5", -0.5, -0.45, 1.0, 350, 2.0), (15.50, "bulk3", -6.0, -0.45, 1.1, 250, 0.0),
    (16.03, "bulk5", -0.5, -0.15, 1.06, 350, 2.0), (16.03, "bulk3", -6.0, -0.15, 1.15, 250, 0.0),
    (16.70, "bulk5", -0.5, 0.15, 1.12, 350, 2.0), (16.70, "bulk3", -6.0, 0.15, 1.2, 250, 0.0),
    (17.37, "bulk5", 0.0, 0.45, 0.94, 350, 2.0), (17.37, "bulk3", -5.0, 0.45, 1.0, 250, 0.0),  # gold «для себя»: a touch lower and fuller
    (17.95, "whoosh", 1.0, 0.0, 0.85, 120, 3.0),        # garland pulled up → finale
    (21.30, "riser", -5.0, 0.0, 1.0, 150, 0.0),         # builds into the lift (peak lands on 21.3)
    (21.30, "whoosh_3d", -1.5, 0.0, 1.0, 55, 3.0),       # the lift: bow, product, flecks
    (22.63, "click", 0.0, 0.0, 1.2, 250, 2.5),          # CTA appears
]

GIFT15 = [
    (0.05, "whoosh", 1.0, 0.25, 1.08, 140, 3.0),        # question + envelope on frame 0
    (2.03, "click", -1.0, -0.15, 0.85, 200, 2.5),       # bow pulled tight
    (3.90, "whoosh", 1.0, -0.35, 0.8, 120, 3.0),        # untie + sleeve pulled away
    (7.57, "bulk5", -0.5, -0.45, 1.0, 350, 2.0), (7.57, "bulk3", -6.0, -0.45, 1.1, 250, 0.0),  # tags land
    (7.93, "bulk5", -0.5, -0.15, 1.06, 350, 2.0), (7.93, "bulk3", -6.0, -0.15, 1.15, 250, 0.0),
    (8.30, "bulk5", -0.5, 0.15, 1.12, 350, 2.0), (8.30, "bulk3", -6.0, 0.15, 1.2, 250, 0.0),
    (8.67, "bulk5", 0.0, 0.45, 0.94, 350, 2.0), (8.67, "bulk3", -5.0, 0.45, 1.0, 250, 0.0),   # gold «для себя»
    (9.13, "whoosh", 1.0, 0.0, 0.85, 120, 3.0),         # garland pulled up → finale
    (10.50, "riser", -5.0, 0.0, 1.0, 150, 0.0),
    (10.50, "whoosh_3d", -1.5, 0.0, 1.0, 55, 3.0),      # the lift
    (11.83, "click", 0.0, 0.0, 1.2, 250, 2.5),          # CTA appears
]


def rms_db(x):
    return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)


def peak50(x):
    """Loudest 50 ms of a signal (RMS, dB) — how loud a sound feels at its moment."""
    if x.ndim > 1:
        x = x.mean(axis=0)
    w = int(0.05 * SR)
    e = np.convolve(x ** 2, np.ones(w) / w, "valid")
    return 10 * np.log10(e.max() + 1e-12)


def limiter(x, ceil_db=-1.0, look=0.005, release=0.08):
    ceil = 10 ** (ceil_db / 20)
    a = np.abs(x).max(axis=0)
    need = np.minimum(1.0, ceil / np.maximum(a, 1e-9))
    n = int(look * SR)
    g = np.ones_like(need)
    # look-ahead: the gain reaches its minimum before the peak arrives
    win = np.lib.stride_tricks.sliding_window_view(np.pad(need, (0, n), constant_values=1.0), n + 1).min(axis=1)
    r = np.exp(-1 / (release * SR))
    cur = 1.0
    for i in range(len(win)):  # instant attack (pre-empted by the look-ahead), smooth release
        cur = win[i] if win[i] < cur else min(win[i], 1 - (1 - cur) * r)
        g[i] = cur
    return x * g


def build(music_name, cues, out_name, ride=None):
    sr, m = wavfile.read(os.path.join(AUD, music_name))
    m = m.astype(float).T / 32768
    n = m.shape[1]
    meter = pyloudnorm.Meter(SR)
    bed_lufs = meter.integrated_loudness(m.T)  # loudness target = the original bed, before the ride
    if ride:  # (t0, t1, dB): smooth music gain ride, held to the end
        t0, t1, db = ride
        tt = np.arange(n) / SR
        k = np.clip((tt - t0) / (t1 - t0), 0, 1)
        m = m * 10 ** (db * (0.5 - 0.5 * np.cos(np.pi * k)) / 20)
    sfx = np.zeros_like(m)
    duck = np.zeros(n)
    for t, name, rel, pan, pitch, hp, dk in cues:
        x, peak = sample(name, pitch)
        x = filt(filt(x, "high", hp), "low", 13000)
        i0 = int(t * SR)
        a, b = max(0, i0 - int(0.25 * SR)), min(n, i0 + int(0.25 * SR))
        target = peak50(m[:, a:b]) + rel
        x = x * 10 ** ((target - peak50(x)) / 20)
        start = i0 - int(peak * SR)
        s0 = max(0, -start)
        x = x[s0:].copy()
        if s0:  # cut into the sample at the very start of the video: fade so it doesn't click
            k = int(0.012 * SR)
            x[:k] *= np.linspace(0, 1, k)
        k = int(0.006 * SR)  # some pack files end on their peak (the riser): a 6 ms tail fade keeps it click-free
        x[-k:] *= np.linspace(1, 0, k)
        start = max(0, start)
        x = x[: n - start]
        sfx[0, start : start + len(x)] += x * np.cos((pan + 1) * np.pi / 4) * np.sqrt(2)
        sfx[1, start : start + len(x)] += x * np.sin((pan + 1) * np.pi / 4) * np.sqrt(2)
        if dk:
            env = np.zeros(n)
            win = int(0.02 * SR)
            e = np.sqrt(np.convolve(x ** 2, np.ones(win) / win, "same"))
            env[start : start + len(e)] = e / (e.max() + 1e-9)
            duck = np.maximum(duck, env * dk)
    sfx = reverb(sfx, 0.12, make_ir(0.9, 6.0, 6500))
    # duck: 15 ms attack, 300 ms release
    att, rel_ = np.exp(-1 / (0.015 * SR)), np.exp(-1 / (0.3 * SR))
    sm = np.zeros(n)
    cur = 0.0
    for i in range(n):
        v = duck[i]
        cur = att * cur + (1 - att) * v if v > cur else rel_ * cur + (1 - rel_) * v
        sm[i] = cur
    mix = m * 10 ** (-sm / 20) + sfx
    if os.environ.get("STEMS"):
        wavfile.write(os.path.join(os.environ["STEMS"], out_name.replace(".wav", "_sfx_stem.wav")), SR, (np.clip(sfx, -1, 1).T * 32767).astype(np.int16))
    mix *= 10 ** ((bed_lufs - meter.integrated_loudness(mix.T)) / 20)  # same loudness as the bed alone
    mix = limiter(mix, -1.0)
    wavfile.write(os.path.join(AUD, out_name), SR, (np.clip(mix, -1, 1).T * 32767).astype(np.int16))
    print(f"{out_name}: bed {bed_lufs:.1f} LUFS → mix {meter.integrated_loudness(mix.T):.1f} LUFS, "
          f"peak {20*np.log10(np.abs(mix).max()):.1f} dBFS, max duck {sm.max():.1f} dB, {len(cues)} cues")


if __name__ == "__main__":
    # the score swells ~5.5 dB at the lift; ride it down 4 dB so the finale lifts without jumping out
    build("gift_music.wav", GIFT29, "gift_mix.wav", ride=(19.3, 21.0, -4.0))
    build("gift15_music.wav", GIFT15, "gift15_mix.wav", ride=(8.5, 10.2, -4.0))
