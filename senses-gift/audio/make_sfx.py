"""SFX tracks for all three videos — only samples from the user's pack (audio/pack/), peak-aligned to
on-screen events. Music beds come from make_music.py (user's own tracks)."""
import os
import sys
sys.path.insert(0, os.path.dirname(__file__))
from lib import SR, clip, hit, make_ir, norm, np, reverb, write  # noqa: E402

LEN = 19.0
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "audio")


def track(events, length=LEN, peak_db=-6.0):
    buf = np.zeros((2, int(SR * length)))
    for e in events:
        (clip if e[0] == "clip" else hit)(buf, *e[1:])
    return norm(reverb(buf, 0.1, make_ir(1.2, 5.0, 7000)), peak_db)


# Idea 1 «5 чувств»
SENSES = [
    ("hit", "bulk3", 0.02, 0.35, -0.2), ("hit", "bulk2", 0.29, 0.35, 0.2, 1.12), ("hit", "bulk3", 0.42, 0.35, 0.0, 1.25),
    ("hit", "whoosh_3d", 0.98, 0.45), ("hit", "cut", 1.0, 0.6),
    ("hit", "whoosh_elec", 2.0, 0.45, -0.2), ("hit", "whoosh", 4.5, 0.4, 0.3), ("hit", "whoosh", 7.0, 0.4, -0.3, 1.1),
    ("hit", "whoosh_elec", 9.5, 0.45, 0.2), ("hit", "whoosh", 16.0, 0.4),
    ("hit", "bulk1", 5.0, 0.45),
    ("hit", "bulk4", 7.25, 0.3, -0.5), ("hit", "bulk5", 7.4, 0.3, 0.0, 1.15), ("hit", "bulk4", 7.55, 0.3, 0.5, 1.3),
    ("hit", "bulk2", 9.7, 0.35, 0.0, 0.85),
    ("hit", "bulk5", 9.9, 0.25, -0.5), ("hit", "bulk5", 10.4, 0.25, 0.5), ("hit", "bulk5", 10.83, 0.25),
    ("hit", "click", 11.12, 0.35), ("hit", "whoosh_3d", 12.45, 0.5), ("hit", "riser", 13.48, 0.4),
    ("hit", "bulk2", 12.5, 0.32, -0.5), ("hit", "bulk3", 12.7, 0.32, 0.5, 1.1), ("hit", "bulk2", 12.9, 0.32, -0.3, 1.2),
    ("hit", "bulk3", 13.1, 0.32, 0.3, 1.3),
    ("hit", "cut", 13.5, 0.6), ("hit", "click", 17.0, 0.4),
]

# Idea 2 «Сертификат-сыворотка»
SERUM = [
    ("hit", "whoosh_elec", 0.15, 0.4), ("hit", "bulk5", 0.6, 0.2, 0.0, 0.8), ("hit", "bulk4", 1.0, 0.25, 0.0, 0.9),
    ("hit", "bulk4", 1.35, 0.3, 0.0, 1.2), ("hit", "bulk1", 2.0, 0.6), ("hit", "whoosh", 2.45, 0.4),
    ("hit", "bulk2", 3.0, 0.33, -0.3), ("hit", "bulk3", 4.0, 0.33, 0.3, 1.08), ("hit", "bulk2", 5.0, 0.33, -0.3, 1.16),
    ("hit", "bulk3", 6.0, 0.33, 0.3, 1.24), ("hit", "bulk2", 7.0, 0.33, -0.3, 1.32),
    ("hit", "cut", 8.0, 0.45), ("hit", "whoosh_elec", 8.5, 0.45),
    ("hit", "bulk5", 9.0, 0.22, -0.4), ("hit", "bulk5", 9.4, 0.22, 0.4, 1.15), ("hit", "bulk5", 9.75, 0.22, 0.0, 0.9),
    ("hit", "riser", 10.98, 0.4), ("hit", "whoosh_3d", 10.95, 0.45), ("hit", "cut", 11.0, 0.6),
    ("hit", "whoosh", 14.0, 0.4), ("hit", "bulk2", 14.3, 0.3), ("hit", "bulk1", 15.0, 0.45, 0.0, 1.15), ("hit", "click", 15.5, 0.4),
]

# Idea 3 «Намёк»
HINT = [
    ("hit", "bulk3", 0.02, 0.33, -0.2), ("hit", "bulk2", 0.27, 0.33, 0.2, 1.12), ("hit", "bulk3", 0.5, 0.33, 0.0, 1.25),
    ("hit", "whoosh", 2.2, 0.4), ("hit", "bulk2", 3.0, 0.35, -0.3),
    ("clip", "typing", 14.45, 0.5, 3.5, 0.35, 0.2), ("hit", "click", 4.0, 0.3, 0.3), ("hit", "bulk3", 4.02, 0.32, 0.3),
    ("hit", "click", 4.33, 0.25, 0.0, 0.8), ("hit", "bulk2", 5.0, 0.35, -0.3, 1.1),
    ("clip", "typing", 7.7, 0.5, 5.5, 0.35, 0.2), ("hit", "click", 6.0, 0.3, 0.3), ("hit", "bulk1", 6.05, 0.45, 0.2),
    ("hit", "bulk5", 7.0, 0.35, 0.2, 1.3), ("hit", "bulk3", 7.5, 0.32, -0.3, 1.2),
    ("hit", "whoosh_3d", 9.95, 0.5), ("hit", "riser", 10.0, 0.35), ("hit", "cut", 10.0, 0.6),
    ("hit", "whoosh", 14.0, 0.4), ("hit", "whoosh_elec", 15.0, 0.5, 0.3), ("hit", "click", 16.0, 0.4),
]

# Idea 4 «Посадочный билет»
FLIGHT = [
    ("clip", "typing", 14.45, 0.6, 0.0, 0.3), ("hit", "bulk3", 0.6, 0.33), ("clip", "typing", 24.7, 0.6, 0.55, 0.3, 0.2),
    ("hit", "bulk2", 1.2, 0.33, 0.0, 1.15),
    ("hit", "whoosh", 2.0, 0.4),
    ("clip", "typing", 7.7, 0.45, 2.5, 0.25, -0.3), ("hit", "bulk2", 2.95, 0.3, -0.3),
    ("clip", "typing", 14.95, 0.45, 3.5, 0.25, 0.3), ("hit", "bulk3", 3.95, 0.3, 0.3, 1.1),
    ("clip", "typing", 14.2, 0.45, 4.5, 0.25, -0.3), ("hit", "bulk2", 4.95, 0.3, -0.3, 1.2),
    ("clip", "typing", 24.95, 0.45, 5.5, 0.25, 0.3), ("hit", "bulk3", 5.95, 0.3, 0.3, 0.9),
    ("hit", "click", 6.17, 0.3, 0.0, 0.8),
    ("hit", "whoosh", 7.0, 0.4), ("hit", "whoosh_elec", 7.2, 0.3),
    ("hit", "bulk2", 8.0, 0.3, -0.3), ("hit", "bulk3", 8.5, 0.3, 0.3, 1.05), ("hit", "whoosh_elec", 9.2, 0.35, 0.2),
    ("hit", "bulk2", 9.0, 0.3, -0.3, 1.1), ("hit", "bulk3", 9.5, 0.3, 0.3, 1.15), ("hit", "bulk2", 10.0, 0.3, -0.3, 1.2),
    ("clip", "typing", 14.45, 0.5, 10.5, 0.3), ("hit", "cut", 11.5, 0.5),
    ("hit", "whoosh_3d", 12.95, 0.5), ("hit", "riser", 13.0, 0.35), ("hit", "cut", 13.0, 0.6),
    ("hit", "whoosh", 14.0, 0.4), ("hit", "whoosh_elec", 15.0, 0.5, 0.3), ("hit", "click", 15.5, 0.4),
]

# «SENSES — The Gift of Beauty» (29.3 s, 90 BPM): restrained — air, ribbon and paper, no bloops.
GIFT = [
    ("hit", "whoosh", 0.55, 0.22, 0.4), ("hit", "whoosh_elec", 1.9, 0.15, -0.3, 0.85), ("hit", "whoosh", 3.2, 0.2, -0.4, 0.9),
    ("hit", "whoosh_elec", 3.6, 0.14, 0.0, 0.8),                        # envelope rises (105)
    ("hit", "click", 5.47, 0.28, -0.1, 0.85),                           # bow tightens (164)
    ("hit", "whoosh", 7.2, 0.2, 0.3, 1.1),                              # untie (214)
    ("hit", "whoosh", 8.0, 0.24, -0.4, 0.75),                           # sleeve pulled away (226–258)
    ("hit", "whoosh_elec", 11.43, 0.17, -0.3, 0.9), ("hit", "cut", 11.43, 0.14, 0.0, 0.9),   # sash passes (343)
    ("hit", "whoosh_elec", 12.73, 0.17, 0.0, 0.95), ("hit", "cut", 12.73, 0.14, 0.0, 0.95),  # (382)
    ("hit", "whoosh_elec", 14.07, 0.17, 0.3, 1.0), ("hit", "cut", 14.07, 0.14, 0.0, 1.0),    # (422)
    ("hit", "whoosh_elec", 15.17, 0.14, 0.0, 0.9),                     # last pass clears the stage
    ("hit", "whoosh", 20.9, 0.2, 0.0, 0.85),                            # garland pulled up (621–639)
    ("hit", "click", 16.03, 0.18, -0.5, 1.25), ("hit", "click", 17.37, 0.18, -0.15, 1.15),  # tags land
    ("hit", "click", 18.67, 0.18, 0.2, 1.3), ("hit", "click", 19.97, 0.2, 0.5, 1.1),
    ("hit", "whoosh_3d", 21.3, 0.42), ("hit", "riser", 21.3, 0.28), ("hit", "cut", 21.3, 0.38),  # climax (639)
    ("hit", "click", 22.4, 0.26, -0.2, 0.85),                           # final bow (672)
    ("hit", "whoosh_elec", 23.3, 0.12, 0.2, 0.8),
]

for name, ev in (("senses", SENSES), ("serum", SERUM), ("hint", HINT), ("flight", FLIGHT)):
    write(os.path.join(OUT, f"{name}_sfx.wav"), track(ev))
write(os.path.join(OUT, "gift_sfx.wav"), track(GIFT, 880 / 30, -11.0))
print("ok")
