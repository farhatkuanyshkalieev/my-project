import json, subprocess, os, sys, math
import numpy as np, cv2
D = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, D)
from edl import SHOTS, FPS, W, H, TOTAL

meta = {m["i"]: m for m in json.load(open(f"{D}/shots/meta.json"))}
OUT = sys.argv[1] if len(sys.argv) > 1 else f"{D}/out.mp4"
PREVIEW = "--preview" in sys.argv

cache = {}


def frames_of(i):
    if i not in cache:
        m = meta[i]
        raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", m["file"], "-f", "rawvideo", "-pix_fmt", "bgr24", "-"])
        cache[i] = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3)
    return cache[i]


def ease_io(p):
    p = min(max(p, 0), 1)
    return 4 * p ** 3 if p < .5 else 1 - (-2 * p + 2) ** 3 / 2


def ease_out(p):
    p = min(max(p, 0), 1)
    return 1 - (1 - p) ** 3


def zoom_img(img, z, cx=0.5, cy=0.5):
    if abs(z - 1) < 1e-4:
        return img
    M = np.float32([[z, 0, (1 - z) * W * cx], [0, z, (1 - z) * H * cy]])
    return cv2.warpAffine(img, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)


def shot_frame(i, t):
    """Frame of shot i at timeline time t (may be outside [start,end) using handles), with Ken Burns."""
    s, m = SHOTS[i], meta[i]
    fr = frames_of(i)
    idx = int(round((t - s["start"] + m["lead"]) * FPS))
    idx = min(max(idx, 0), len(fr) - 1)
    img = fr[idx]
    z0, z1 = s.get("z", (1.03, 1.075) if i % 2 == 0 else (1.075, 1.03))
    p = (t - s["start"]) / (s["end"] - s["start"])
    z = z0 + (z1 - z0) * min(max(p, -0.3), 1.3)
    if s.get("punch"):
        q = (t - s["start"]) / 0.45
        if 0 <= q < 1:
            z = z + 0.2 * (1 - ease_out(q))
    return zoom_img(img, z)


def find(t):
    for s in SHOTS:
        if s["start"] <= t < s["end"]:
            return s["i"]
    return len(SHOTS) - 1


FIF_PRE, FIF_POST = 0.55, 0.25
WHIP = 0.17
WIPE = 0.22

xs = np.arange(W, dtype=np.float32)


def composite(t):
    i = find(t)
    s = SHOTS[i]
    nxt = SHOTS[i + 1] if i + 1 < len(SHOTS) else None
    T_next = s["end"]
    # --- transitions that straddle the cut (check both "into next" and "from previous")
    for a, b, T in ((i, i + 1, T_next), (i - 1, i, s["start"])):
        if a < 0 or b >= len(SHOTS):
            continue
        kind = SHOTS[b].get("tin")
        if kind == "fif" and T - FIF_PRE <= t < T + FIF_POST:
            A = shot_frame(a, t).astype(np.float32)
            B = shot_frame(b, t)
            if t < T - 0.3:
                q = ease_out((t - (T - FIF_PRE)) / (FIF_PRE - 0.3))
                sc, alpha = 0.40 + 0.15 * q, q
            else:
                q = ease_io((t - (T - 0.3)) / (0.3 + FIF_POST))
                sc, alpha = 0.55 + 0.45 * q, 1.0
            dark = 1 - 0.35 * alpha * (1 - max(0, (sc - 0.55) / 0.45))
            A *= dark
            bw, bh = max(2, int(W * sc)), max(2, int(H * sc))
            Bs = cv2.resize(B, (bw, bh), interpolation=cv2.INTER_AREA).astype(np.float32)
            x0, y0 = (W - bw) // 2, (H - bh) // 2
            # soft shadow
            sh = np.zeros((H, W), np.float32)
            sh[y0:y0 + bh, x0:x0 + bw] = 1
            sh = cv2.GaussianBlur(sh, (0, 0), 25) * 0.55 * alpha
            A *= (1 - sh)[..., None]
            roi = A[y0:y0 + bh, x0:x0 + bw]
            A[y0:y0 + bh, x0:x0 + bw] = roi * (1 - alpha) + Bs * alpha
            return A
        if kind == "whip" and T - WHIP <= t < T + WHIP:
            p = ease_io((t - (T - WHIP)) / (2 * WHIP))
            A = shot_frame(a, t)
            B = shot_frame(b, t)
            off = int(round(p * W))
            out = np.empty_like(A)
            out[:, :W - off] = A[:, off:]
            out[:, W - off:] = B[:, :off]
            L = int(260 * math.sin(math.pi * p)) + 1
            if L > 2:
                out = cv2.blur(out, (L, 1))
            return out.astype(np.float32)
        if kind == "wipe" and T - WIPE <= t < T + WIPE:
            p = (t - (T - WIPE)) / (2 * WIPE)
            p = 0.5 - 0.5 * math.cos(math.pi * p)
            cx = W * 1.45 - p * W * 1.9           # pillar centre, right -> left
            A = shot_frame(a, t).astype(np.float32)
            B = shot_frame(b, t).astype(np.float32)
            m = np.clip((xs - cx) / 30 + 0.5, 0, 1)  # right of pillar shows B
            out = A * (1 - m)[None, :, None] + B * m[None, :, None]
            bar = np.exp(-((xs - cx) / (W * 0.21)) ** 4)  # flat-topped dark pillar
            out = out * (1 - 0.96 * bar)[None, :, None] + np.array([14, 18, 22], np.float32) * (0.96 * bar)[None, :, None]
            return out
    return shot_frame(i, t).astype(np.float32)


# vignette
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
r = np.sqrt(((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2) / math.sqrt(2)
VIG = (1 - 0.32 * np.clip((r - 0.35) / 0.65, 0, 1) ** 1.6)[..., None].astype(np.float32)


def finish(f, t):
    small = cv2.resize(f, (W // 4, H // 4), interpolation=cv2.INTER_AREA)
    hl = np.clip(small - 170, 0, None) * 1.4
    hl = cv2.GaussianBlur(hl, (0, 0), 10)
    hl = cv2.resize(hl, (W, H), interpolation=cv2.INTER_LINEAR) * np.float32([0.55, 0.75, 1.0])  # warm glow (BGR)
    f = 255 - (255 - f) * (255 - np.clip(hl * 0.45, 0, 255)) / 255
    f *= VIG
    if t < SHOTS[0].get("fadein", 0):
        f *= t / SHOTS[0]["fadein"]
    fo = SHOTS[-1].get("fadeout", 0)
    if t > TOTAL - fo:
        f *= max(0, (TOTAL - t) / fo) ** 1.5
    return np.clip(f, 0, 255).astype(np.uint8)


n = int(round(TOTAL * FPS))
frames_range = range(n)
if PREVIEW:
    frames_range = range(0, n, 3)
enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}",
                        "-r", str(FPS), "-i", "-", "-i", f"{D}/music.wav",
                        "-vf", "noise=alls=7:allf=t+u,format=yuv420p",
                        "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-profile:v", "high",
                        "-c:a", "aac", "-b:a", "256k", "-shortest", "-movflags", "+faststart", OUT],
                       stdin=subprocess.PIPE)
for k in frames_range:
    t = k / FPS
    enc.stdin.write(finish(composite(t), t).tobytes())
    cur = find(t)
    for j in list(cache):
        if j < cur - 1:
            del cache[j]
enc.stdin.close()
enc.wait()
print("done", OUT)
