"""Music beds from the user's own tracks (Google Drive), conformed to the 120 BPM edit grid.
Each track is time-stretched to exactly 120 BPM (pitch preserved), then an excerpt is chosen so that
its biggest energy lift lands on the video's key moment (the certificate reveal), with beats on the grid.
Source tracks live in audio/tracks/ (not committed — downloaded from the user's Drive music folder)."""
import os
import subprocess
import numpy as np
import librosa
from scipy.io import wavfile

HERE = os.path.dirname(__file__)
OUT = os.path.join(HERE, "..", "public", "audio")
SR = 44100
LEN = 19.0

VIDEOS = {
    # name: (track file, source bpm, key moment in video seconds, allow a quiet break in the excerpt)
    "senses": ("echo_sax", 117.5, 13.5, True),   # its natural break sits right before the reveal
    "serum": ("ethereal", 123.0, 11.0, True),
    "hint": ("as_time_flies", 117.5, 10.0, False),  # track loops with a silent gap: keep it out
}


def stretch(src, ratio, dst):
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", src,
                    "-filter:a", f"atempo={ratio:.5f}", "-ar", str(SR), "-ac", "2", dst], check=True)


for name, (track, bpm, key, allow_break) in VIDEOS.items():
    src = os.path.join(HERE, "tracks", track + ".wav")
    tmp = os.path.join(HERE, "tracks", track + "_120.wav")
    stretch(src, 120.0 / bpm, tmp)
    _, x = wavfile.read(tmp)
    x = x.astype(float) / 32768
    mono = x.mean(axis=1)
    y = librosa.resample(mono, orig_sr=SR, target_sr=22050)
    _, beats = librosa.beat.beat_track(y=y, sr=22050, start_bpm=120, tightness=400)
    bt = librosa.frames_to_time(beats, sr=22050)
    hop = 512
    rms = librosa.feature.rms(y=y, hop_length=hop)[0]
    rt = librosa.frames_to_time(np.arange(len(rms)), sr=22050, hop_length=hop)
    e = np.interp(bt, rt, 20 * np.log10(rms + 1e-9))
    dur = len(mono) / SR
    best = None
    for i in range(4, len(bt) - 4):
        o = bt[i] - key
        if o < 0 or o + LEN > dur - 0.5:
            continue
        lift = e[i : i + 4].mean() - e[i - 4 : i].mean()
        seg = (rt >= o) & (rt < o + LEN)
        body = np.percentile(20 * np.log10(rms[seg] + 1e-9), 20)  # avoid excerpts with silent holes
        score = lift + 0.15 * body
        if not allow_break and np.min(20 * np.log10(rms[seg] + 1e-9)) < -40:
            continue
        if best is None or score > best[0]:
            best = (score, o, lift)
    _, o, lift = best
    a = int(o * SR)
    seg = x[a : a + int(LEN * SR)].T.copy()
    fi, fo = int(0.03 * SR), int(1.2 * SR)
    seg[:, :fi] *= np.linspace(0, 1, fi)
    seg[:, -fo:] *= np.linspace(1, 0, fo) ** 1.5
    wavfile.write(os.path.join(OUT, f"{name}_music.wav"), SR, (seg.T * 32767).astype(np.int16))
    print(f"{name:7s} {track:14s} offset={o:6.2f}s lift={lift:+.1f}dB at video {key}s")
