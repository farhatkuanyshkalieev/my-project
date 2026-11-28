"""Soundtrack + SFX for idea #3 «Намёк» (chat story, 19 s, 120 BPM).
Timeline (s): phone 2.0 · msgs 3.0 / 4.0 / 5.0 · card msg 6.0 · heart 7.0 · reply 7.5 ·
card flies out 8–10 · hit 10.0 · CTA wipe 14.0 · paper plane 14.5–15.5 · button 16.0."""
import os
import sys
sys.path.insert(0, os.path.dirname(__file__))
from lib import *  # noqa: F401,F403

LEN = 19.0
N = int(SR * LEN)
music = np.zeros((2, N))
CH = {
    "Ebmaj9": [51, 58, 62, 65, 67],
    "Cm9": [48, 55, 58, 62, 63],
    "Abmaj9": [44, 51, 55, 58, 60],
    "Bb6": [46, 53, 55, 58, 62],
}
prog = ["Ebmaj9", "Cm9", "Abmaj9", "Bb6"] * 3
ROOT = {"Ebmaj9": 39, "Cm9": 36, "Abmaj9": 32, "Bb6": 34}


def drums_on(t):
    return 2.0 <= t < 9.0 or 10.0 <= t < 18.0


for b in range(10):
    t0 = b * BAR
    ch = CH[prog[b]]
    for i, m in enumerate(ch):
        place(music, pad_note(m, BAR), t0, 0.7, pan=(i - 2) * 0.25)
    # R&B-ish e-piano stabs on the off-beats
    for e in (1, 3, 5, 6):
        tt = t0 + e * BEAT / 2
        if 9.0 <= tt < 10.0 or (b == 0 and e > 3):
            continue
        for m in ch[1:]:
            place(music, epiano(m + 12, rng.uniform(0.45, 0.6), 0.9), tt + rng.uniform(0, 0.012), 1.0, pan=rng.uniform(-0.3, 0.3))
    # little drop-pluck hook every bar
    for s, k in ((0, 4), (3, 3), (6, 4), (7, 2)):
        tt = t0 + s * BEAT / 2
        if drums_on(tt):
            place(music, drop_pluck(ch[k] + 24, 0.7), tt, 1.0, pan=0.4)
    if b >= 1:
        place(music, bass(ROOT[prog[b]], 0.9), t0)
        place(music, bass(ROOT[prog[b]], 0.4), t0 + 0.75, 0.8)
        place(music, bass(ROOT[prog[b]] + 7, 0.4), t0 + 1.5, 0.7)
    for s in range(16):
        tt = t0 + s * BEAT / 4 + (0.025 if s % 2 else 0)
        if drums_on(tt):
            place(music, shaker(s % 4 == 2), tt, 1.0, pan=0.3)
    for q in range(4):
        tt = t0 + q * BEAT
        if drums_on(tt):
            if q == 0 or (q == 2 and b % 2 == 0):
                place(music, kick(), tt)
            if q in (1, 3):
                place(music, snap(), tt, 1.2, pan=-0.1)
    if drums_on(t0 + 1.25):
        place(music, kick(), t0 + 1.25, 0.6)

place(music, noise_rise(1.0, 400, 9000), 9.0, 0.05)
for i, m in enumerate([75, 79, 82, 86, 87]):
    place(music, bell(m, 0.8, 1.5), 18.0 + i * 0.06, 1.0, pan=(i - 2) * 0.3)
place(music, kick(), 18.0, 0.8)
music = reverb(music, 0.3, make_ir())
music[:, -int(0.8 * SR):] *= np.linspace(1, 0, int(0.8 * SR)) ** 2

sfx = np.zeros((2, N))
hit(sfx, "bulk3", 0.02, 0.33, -0.2)                # hook words
hit(sfx, "bulk2", 0.27, 0.33, 0.2, pitch=1.12)
hit(sfx, "bulk3", 0.5, 0.33, 0.0, pitch=1.25)
hit(sfx, "whoosh", 2.2, 0.4)                       # phone slides up
hit(sfx, "bulk2", 3.0, 0.35, -0.3)                 # him: msg 1
clip(sfx, "typing", 14.45, 0.5, 3.5, 0.35, 0.2)    # her typing
hit(sfx, "click", 4.0, 0.3, 0.3)                   # send
hit(sfx, "bulk3", 4.02, 0.32, 0.3)
hit(sfx, "click", 4.33, 0.25, pitch=0.8)           # "НИЧЕГО" crossed out
hit(sfx, "bulk2", 5.0, 0.35, -0.3, pitch=1.1)      # him: msg 3
clip(sfx, "typing", 7.7, 0.5, 5.5, 0.35, 0.2)      # her typing
hit(sfx, "click", 6.0, 0.3, 0.3)                   # send
hit(sfx, "bulk1", 6.05, 0.45, 0.2)                 # certificate message lands
hit(sfx, "bulk5", 7.0, 0.35, 0.2, pitch=1.3)       # heart reaction
hit(sfx, "bulk3", 7.5, 0.32, -0.3, pitch=1.2)      # him: reply
hit(sfx, "whoosh_3d", 9.95, 0.5)                   # card flies out of the chat
hit(sfx, "riser", 10.0, 0.35)
hit(sfx, "cut", 10.0, 0.6)                         # hit
for i, m in enumerate((87, 91, 94, 99)):
    place(sfx, bell(m, 0.5, 3.0), 10.0 + i * 0.045, 1.0, pan=(i - 1.5) * 0.3)
for t in (11.0, 12.0, 13.0):                       # floating hearts
    hit(sfx, "bulk5", t, 0.18, rng.uniform(-0.5, 0.5), pitch=1.4)
hit(sfx, "whoosh", 14.0, 0.4)                      # CTA wipe
hit(sfx, "whoosh_elec", 15.0, 0.5, pan=0.3)        # paper plane
hit(sfx, "click", 16.0, 0.4)                       # button
sfx = reverb(sfx, 0.12, make_ir(1.2, 5.0, 7000))

base = os.path.join(os.path.dirname(__file__), "..", "public", "audio")
write(os.path.join(base, "hint_music.wav"), norm(music, -4.0))
write(os.path.join(base, "hint_sfx.wav"), norm(sfx, -8.0))
print("ok")
