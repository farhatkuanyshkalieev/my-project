import glob
U = "/root/.claude/uploads/4f5c5552-e637-595b-a19c-78edade15502"
FPS = 30
W, H = 1080, 1920
TOTAL = 47.70


def beat(k):
    return 0.38 + 0.6 * k


def clip(n):
    if n == "P":
        return glob.glob(f"{U}/ec2e473b-*.mp4")[0]
    return glob.glob(f"{U}/*IMG_{n}.mov")[0]


# (clip, src_in, speed, end_time, opts)   clip "P" = 38s suite video
P = dict(lite=True, nostab=True)
_S = [
    ("6816", 0.30, 1.0, beat(3),  dict(z=(1.00, 1.09), fadein=0.35)),
    ("5245", 1.50, 1.0, beat(5),  dict(tin="fif")),
    ("5257", 0.80, 1.0, beat(7),  dict()),
    ("5253", 0.00, 1.0, beat(9),  dict(ev=1.10)),
    ("5255", 1.00, 1.0, beat(11), dict(z=(1.08, 1.03))),
    ("5259", 0.60, 1.0, beat(13), dict(ev=1.05)),
    ("5240", 2.60, 1.0, beat(16), dict(ev=1.12, z=(1.03, 1.10))),
    ("5242", 1.80, 1.0, beat(18), dict()),
    ("5243", 2.00, 1.0, beat(20), dict()),
    ("5250", 0.60, 1.0, beat(21), dict()),
    ("5246", 1.00, 1.0, beat(23), dict(tin="whip")),
    ("5304", 0.30, 1.0, beat(25), dict(sat=0.85)),
    ("5252", 1.00, 1.0, beat(27), dict(ev=1.12)),
    ("P",    0.20, 1.6, beat(29), dict(P)),                       # door opens
    ("5244", 1.00, 0.5, beat(31), dict(bw=True, z=(1.03, 1.12))),
    ("P",   15.40, 1.0, beat(33), dict(P, bw=True)),              # coffered hallway
    ("5277", 0.55, 0.6, beat(37), dict(punch=True)),
    ("P",    4.90, 1.0, beat(39), dict(P)),                       # bedroom
    ("5276", 0.50, 1.0, beat(41), dict()),
    ("P",   10.40, 1.0, beat(43), dict(P)),                       # bathtub
    ("5299", 0.90, 1.0, beat(45), dict(z=(1.03, 1.09))),
    ("P",   21.80, 1.0, beat(46), dict(P)),                       # chandelier
    ("P",    3.60, 1.0, beat(47), dict(P)),                       # office
    ("P",   20.38, 1.0, beat(49), dict(P)),                       # lamp & curtains
    ("P",   23.00, 1.0, beat(51), dict(P)),                       # painting
    ("P",   25.40, 1.0, beat(53), dict(P)),                       # dining table
    ("5254", 1.20, 1.0, beat(56), dict(tin="wipe")),
    ("5258", 5.80, 1.0, beat(60), dict()),
    ("P",   13.00, 1.0, beat(62), dict(P)),                       # living / dining
    ("P",    7.30, 0.95, beat(67), dict(P)),                       # bright bedroom
    ("P",   31.00, 1.0, TOTAL,    dict(P, z=(1.02, 1.06), fadeout=1.3)),  # corridor, door closes, logo
]

SHOTS = []
t = 0.0
for i, (c, sin, sp, end, o) in enumerate(_S):
    SHOTS.append(dict(i=i, clip=c, path=clip(c), src=sin, sp=sp, start=t, end=end, **o))
    t = end
