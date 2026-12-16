"""Music beds from the user's own tracks (Google Drive), conformed to the 120 BPM edit grid.
Each track is time-stretched to exactly 120 BPM (pitch preserved), then an excerpt is chosen so that
its biggest energy lift lands on the video's key moment (the certificate reveal), with beats on the grid.
Source tracks live in audio/tracks/ (not committed; Mixkit free-license MP3s)."""
import os
import subprocess
import numpy as np
import librosa
import pyloudnorm
from scipy.io import wavfile

HERE = os.path.dirname(__file__)
OUT = os.path.join(HERE, "..", "public", "audio")
SR = 44100
LEN = 19.0
TARGET_LUFS = -16.0

VIDEOS = {
    # name: (track file, source bpm, key moment (s), allow a quiet break in the excerpt, bed loudness LUFS)
    # Mixkit free-license tracks (assets.mixkit.co/music/<id>/<id>.mp3)
    "senses": ("mixkit_130", 123.0, 13.5, True, -16.0),   # Tech House Vibes — Alejandro Magaña
    "serum": ("mixkit_132", 123.0, 11.0, True, -16.0),    # hazy, hypnotic electronica — Alejandro Magaña
    "hint": ("mixkit_818", 120.18, 10.0, True, -19.0),    # soft half-time groove (audition variant D)
    "flight": ("mixkit_1083", 123.0, 13.0, True, -17.0),  # upbeat travel groove
}


def stretch(src, ratio, dst):
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", src,
                    "-filter:a", f"atempo={ratio:.5f}", "-ar", str(SR), "-ac", "2", dst], check=True)


def fit(track, bpm, key, allow_break, out_path, target=TARGET_LUFS, length=LEN, grid_bpm=120.0):
    """Stretch `track` to `grid_bpm` and write a `length`-second excerpt whose energy lift lands on `key`."""
    src = os.path.join(HERE, "tracks", track + ".wav")
    tmp = os.path.join(HERE, "tracks", track + "_120.wav")
    stretch(src, grid_bpm / bpm, tmp)
    _, x = wavfile.read(tmp)
    x = x.astype(float) / 32768
    mono = x.mean(axis=1)
    y = librosa.resample(mono, orig_sr=SR, target_sr=22050)
    _, beats = librosa.beat.beat_track(y=y, sr=22050, start_bpm=grid_bpm, tightness=400)
    bt = librosa.frames_to_time(beats, sr=22050)
    hop = 512
    rms = librosa.feature.rms(y=y, hop_length=hop)[0]
    rt = librosa.frames_to_time(np.arange(len(rms)), sr=22050, hop_length=hop)
    e = np.interp(bt, rt, 20 * np.log10(rms + 1e-9))
    dur = len(mono) / SR
    best = None
    for i in range(4, len(bt) - 4):
        o = bt[i] - key
        if o < 0 or o + length > dur - 0.5:
            continue
        lift = e[i : i + 4].mean() - e[i - 4 : i].mean()
        seg = (rt >= o) & (rt < o + length)
        body = np.percentile(20 * np.log10(rms[seg] + 1e-9), 20)  # avoid excerpts with silent holes
        score = lift + 0.15 * body
        if not allow_break and np.min(20 * np.log10(rms[seg] + 1e-9)) < -40:
            continue
        if best is None or score > best[0]:
            best = (score, o, lift)
    _, o, lift = best
    a = int(o * SR)
    seg = x[a : a + int(length * SR)].T.copy()
    fi, fo = int(0.03 * SR), int(1.2 * SR)
    seg[:, :fi] *= np.linspace(0, 1, fi)
    seg[:, -fo:] *= np.linspace(1, 0, fo) ** 1.5
    lufs = pyloudnorm.Meter(SR).integrated_loudness(seg.T)
    seg *= 10 ** ((target - lufs) / 20)  # beds sit at -16 LUFS so the pack SFX read clearly on top
    seg = np.clip(seg, -0.99, 0.99)
    wavfile.write(out_path, SR, (seg.T * 32767).astype(np.int16))
    return o, lift


# Longer videos on their own tempo grid: name: (track, bpm, key s, allow_break, LUFS, length s, grid bpm)
LONG = {
    "gift": ("mixkit_912", 89.10, 640 / 30, True, -18.0, 880 / 30, 90.0),  # «My Christmas Prayer» — film score; 90 BPM = 20 frames/beat
    "gift15": ("mixkit_912", 89.10, 315 / 30, True, -18.0, 450 / 30, 90.0),  # 15 s ad cut: the same lift lands at 10.5 s
    "monke": ("mixkit_818", 120.18, 660 / 30, True, -18.0, 900 / 30, 120.0),  # MONKE barbershop: half-time groove, lift on the finale bow (22 s)
}

if __name__ == "__main__":
    for name, (track, bpm, key, allow_break, target) in VIDEOS.items():
        o, lift = fit(track, bpm, key, allow_break, os.path.join(OUT, f"{name}_music.wav"), target)
        print(f"{name:7s} {track:14s} offset={o:6.2f}s lift={lift:+.1f}dB at video {key}s")
    for name, (track, bpm, key, allow_break, target, length, grid) in LONG.items():
        o, lift = fit(track, bpm, key, allow_break, os.path.join(OUT, f"{name}_music.wav"), target, length, grid)
        print(f"{name:7s} {track:14s} offset={o:6.2f}s lift={lift:+.1f}dB at video {key:.2f}s")
