"""Soundtrack + SFX for idea #2 «Сертификат-сыворотка» (19 s, 120 BPM).
Timeline (s): drop lands 2.0 · list rows 3,4,5,6,7 · stamp 8.0 · bubble iris 8.5 ·
blobs converge → card solidifies 11.0 · CTA wipe 14.0 · drop on card 15.0 · button 15.5."""
import os
import sys
sys.path.insert(0, os.path.dirname(__file__))
from lib import *  # noqa: F401,F403

LEN = 19.0
N = int(SR * LEN)

# ---------------------------------------------------------------- music
music = np.zeros((2, N))
CH = {
    "Am9": [45, 52, 55, 59, 60],
    "Fmaj7": [41, 48, 52, 57, 59],
    "Cmaj9": [48, 55, 59, 62, 64],
    "Gsus": [43, 50, 57, 60, 62],
}
prog = ["Am9", "Fmaj7", "Cmaj9", "Gsus"] * 3
ROOT = {"Am9": 33, "Fmaj7": 29, "Cmaj9": 36, "Gsus": 31}
PATTERN = [0, None, 3, 4, None, 2, 4, None, 1, None, 3, 4, 2, None, 4, 3]  # 16ths, hypnotic


def drums_on(t):
    return 2.0 <= t < 10.0 or 11.0 <= t < 18.0


for b in range(10):
    t0 = b * BAR
    ch = CH[prog[b]]
    for i, m in enumerate(ch):
        place(music, pad_note(m, BAR), t0, 1.0, pan=(i - 2) * 0.25)
    top = [m + 24 for m in ch]
    for s, idx in enumerate(PATTERN):
        tt = t0 + s * BEAT / 4
        if idx is None or (b == 0 and s % 4) or 10.0 <= tt < 11.0:
            continue
        place(music, drop_pluck(top[idx], rng.uniform(0.6, 1.0)), tt, 1.0, pan=rng.uniform(-0.6, 0.6))
    if b >= 1:
        place(music, bass(ROOT[prog[b]], 1.4), t0)
        place(music, bass(ROOT[prog[b]] + 12, 0.3), t0 + 1.5, 0.5)
    for s in range(16):
        tt = t0 + s * BEAT / 4 + (0.02 if s % 2 else 0)
        if drums_on(tt):
            place(music, shaker(s % 4 == 2), tt, 1.0, pan=0.3)
    for q in range(4):
        tt = t0 + q * BEAT
        if drums_on(tt):
            if q in (0, 2):
                place(music, kick(), tt)
            if q == 3:
                place(music, snap(), tt, 1.0, pan=-0.1)

place(music, noise_rise(1.0, 400, 9000), 10.0, 0.05)
for i, m in enumerate([81, 84, 88, 91, 93]):
    place(music, bell(m, 0.8, 1.5), 18.0 + i * 0.06, 1.0, pan=(i - 2) * 0.3)
place(music, kick(), 18.0, 0.8)
music = reverb(music, 0.38, make_ir())
music[:, -int(0.8 * SR):] *= np.linspace(1, 0, int(0.8 * SR)) ** 2

# ---------------------------------------------------------------- sfx (user's pack)
sfx = np.zeros((2, N))
hit(sfx, "whoosh_elec", 0.15, 0.4)                 # pipette slides in
hit(sfx, "bulk5", 0.6, 0.2, pitch=0.8)             # drop swelling
hit(sfx, "bulk4", 1.0, 0.25, pitch=0.9)
hit(sfx, "bulk4", 1.35, 0.3, pitch=1.2)            # drop lets go
hit(sfx, "bulk1", 2.0, 0.6)                        # SPLASH
hit(sfx, "whoosh", 2.45, 0.4)                      # liquid floods the screen
for i, t in enumerate((3.0, 4.0, 5.0, 6.0, 7.0)):  # ingredient rows
    hit(sfx, "bulk3" if i % 2 else "bulk2", t, 0.33, (-0.3, 0.3)[i % 2], pitch=1.0 + i * 0.08)
hit(sfx, "cut", 8.0, 0.45)                         # 100% stamp
hit(sfx, "whoosh_elec", 8.5, 0.45)                 # bubble iris
for t in (9.0, 9.4, 9.75):                         # blobs merging
    hit(sfx, "bulk5", t, 0.22, rng.uniform(-0.5, 0.5), pitch=rng.uniform(0.8, 1.2))
hit(sfx, "riser", 10.98, 0.4)                      # converge into card shape
hit(sfx, "whoosh_3d", 10.95, 0.45)
hit(sfx, "cut", 11.0, 0.6)                         # card solidifies
for i, m in enumerate((86, 90, 93, 98)):
    place(sfx, bell(m, 0.5, 3.0), 11.0 + i * 0.045, 1.0, pan=(i - 1.5) * 0.3)
hit(sfx, "whoosh", 14.0, 0.4)                      # CTA wipe
hit(sfx, "bulk2", 14.3, 0.3)
hit(sfx, "bulk1", 15.0, 0.45, pitch=1.15)          # drop lands on the card
hit(sfx, "click", 15.5, 0.4)                       # button
sfx = reverb(sfx, 0.12, make_ir(1.2, 5.0, 7000))

base = os.path.join(os.path.dirname(__file__), "..", "public", "audio")
write(os.path.join(base, "serum_music.wav"), norm(music, -4.0))
write(os.path.join(base, "serum_sfx.wav"), norm(sfx, -8.0))
print("ok")
