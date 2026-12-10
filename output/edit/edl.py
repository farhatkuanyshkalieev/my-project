import glob
U = "/root/.claude/uploads/4f5c5552-e637-595b-a19c-78edade15502"
FPS = 30
W, H = 1080, 1920
TOTAL = 47.70


def beat(k):
    return 0.38 + 0.6 * k


def clip(n):
    return glob.glob(f"{U}/*IMG_{n}.mov")[0]


# (clip, src_in, speed, end_time, opts)
_S = [
    ("6816", 0.30, 1.0, beat(3),  dict(z=(1.00, 1.09), fadein=0.35)),
    ("5245", 1.50, 1.0, beat(5),  dict(tin="fif")),
    ("5257", 0.80, 1.0, beat(7),  dict()),
    ("5253", 0.00, 1.0, beat(9),  dict(ev=1.10)),
    ("5255", 1.00, 1.0, beat(11), dict(z=(1.08, 1.03))),
    ("5252", 1.00, 1.0, beat(13), dict(ev=1.12)),
    ("5240", 2.60, 1.0, beat(16), dict(ev=1.12, z=(1.03, 1.10))),
    ("5242", 1.80, 1.0, beat(18), dict()),
    ("5243", 2.00, 1.0, beat(20), dict()),
    ("5250", 0.60, 1.0, beat(21), dict()),
    ("5246", 1.00, 1.0, beat(23), dict(tin="whip")),
    ("5304", 0.30, 1.0, beat(25), dict(sat=0.85)),
    ("5299", 0.90, 1.0, beat(27), dict(z=(1.03, 1.09))),
    ("5276", 0.50, 1.0, beat(29), dict()),
    ("5244", 1.00, 0.5, beat(31), dict(bw=True, z=(1.03, 1.12))),
    ("5258", 2.00, 0.5, beat(33), dict(bw=True)),
    ("5277", 0.55, 0.6, beat(37), dict(punch=True)),
    ("5258", 6.00, 1.0, beat(39), dict()),
    ("5254", 1.40, 1.0, beat(41), dict(tin="wipe")),
    ("5259", 0.60, 1.0, beat(43), dict()),
    ("5253", 3.00, 1.0, beat(44), dict(ev=1.10)),
    ("5245", 5.00, 1.0, beat(45), dict()),
    ("5242", 4.00, 1.0, beat(47), dict()),
    ("5250", 1.40, 1.0, beat(49), dict(tin="whip")),
    ("5277", 6.00, 0.7, beat(52), dict()),
    ("5304", 2.40, 1.0, beat(54), dict(sat=0.85)),
    ("5276", 1.90, 1.0, beat(56), dict()),
    ("5252", 4.00, 1.0, beat(58), dict(ev=1.12)),
    ("5246", 3.40, 1.0, beat(60), dict(tin="wipe")),
    ("5255", 3.00, 1.0, beat(62), dict()),
    ("5259", 5.50, 1.0, beat(64), dict()),
    ("5244", 3.00, 1.0, beat(66), dict()),
    ("5258", 7.50, 1.0, beat(69), dict()),
    ("5277", 8.80, 0.7, beat(73), dict()),
    ("6816", 2.40, 0.5, TOTAL,    dict(z=(1.02, 1.10), fadeout=1.3)),
]

SHOTS = []
t = 0.0
for i, (c, sin, sp, end, o) in enumerate(_S):
    SHOTS.append(dict(i=i, clip=c, path=clip(c), src=sin, sp=sp, start=t, end=end, **o))
    t = end
