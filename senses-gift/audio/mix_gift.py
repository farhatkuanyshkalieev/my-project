"""Final audio for «The Gift of Beauty» (29 s) and its 15 s cut: voiceover + music bed + SFX from the user's pack.

Voiceover phrases are placed on the matching on-screen text / action; under the voice the music dips 5 dB
and the SFX 3 dB (80 ms attack, 450 ms release), so speech stays clear without pumping.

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

# Voiceover: ElevenLabs, voice «Anna — Premium Lifestyle Ads», eleven_v4, one take (audio/vo/takeA.wav) cut
# into phrases. (start in video s, phrase start in take s, phrase end in take s, tempo)
VO_TAKE = os.path.join(os.path.dirname(__file__), "vo", "takeA.wav")
# Client's edits (cosmetology named up front, «Удовольствие» → «Ощущение роскоши») recorded in a second
# take with the same voice, chosen for the closest pitch/timbre to take A.
VO_TAKE_C = os.path.join(os.path.dirname(__file__), "vo", "takeC1.wav")
# (start in video s, phrase start in take s, phrase end in take s, tempo[, take])
VO29 = [
    (0.15, 0.04, 2.21, 1.0),               # Не знаешь, что подарить на Новый год?
    (3.40, 0.00, 3.50, 1.0, VO_TAKE_C),    # Подарочный сертификат в клинику косметологии Сенсес.
    (8.20, 7.38, 9.71, 1.0),               # Время, посвящённое только себе.       (title over the card)
    (10.80, 3.79, 4.67, 1.0, VO_TAKE_C),   # Красоту.                              (ribbon threads the word)
    (12.10, 5.08, 5.98, 1.0, VO_TAKE_C),   # Заботу.
    (13.35, 6.35, 7.90, 1.0, VO_TAKE_C),   # Ощущение роскоши.
    (15.20, 13.41, 15.97, 1.0),            # Для мамы, для любимой, для подруги.  (tags land)
    (18.05, 16.26, 17.62, 1.0),            # Или для самой себя.                   (gold tag)
    (19.70, 17.97, 19.52, 1.0),            # Это больше, чем подарок.              (into the finale)
    (21.55, 19.82, 20.83, 1.0),            # Подари красоту.                       (slogan)
    (22.90, 21.18, 22.40, 1.0),            # Подари Сенсес.
    (24.50, 22.74, 24.23, 1.0),            # Заказывайте в WhatsApp.               (CTA pill pulses)
]
VO15 = [
    (0.10, 0.04, 2.21, 1.0),               # Не знаешь, что подарить на Новый год?
    (2.60, 0.00, 3.50, 1.0, VO_TAKE_C),    # Подарочный сертификат в клинику косметологии Сенсес.
    (7.45, 13.41, 15.97, 1.1),             # Для мамы, для любимой, для подруги.  (a touch quicker to keep up with the tags)
    (11.25, 21.18, 22.40, 1.0),            # Подари Сенсес.                        (with the «ПОДАРИ SENSES» line)
    (12.75, 22.74, 24.23, 1.0),            # Заказывайте в WhatsApp.               (CTA pill pulses)
]
# MONKE barbershop (30 s): ElevenLabs «Maxim — Premium Baritone», eleven_v4, one take.
MONKE_TAKE = os.path.join(os.path.dirname(__file__), "vo", "monke", "takeA.wav")
MONKE = [
    (0.10, "bulk5", -5.0, 0.0, 0.9, 400, 1.5),          # the neon Santa switches on
    (0.27, "whoosh", 0.0, 0.25, 1.08, 140, 3.0),        # question tracks in, ribbon starts to draw
    (2.80, "bulk5", -7.0, 0.0, 0.8, 400, 0.0),          # neon switches off
    (3.33, "whoosh_elec", -1.0, 0.0, 0.9, 300, 2.5),    # the sleeve rises: the offer appears
    (4.97, "click", -1.0, -0.15, 0.85, 200, 2.5),       # bow pulled tight
    (7.60, "whoosh", 1.0, -0.35, 0.8, 120, 3.0),        # untie + sleeve pulled away
    (11.20, "whoosh_elec", -1.0, -0.3, 0.95, 300, 2.5), # ribbon threads «СТРИЖКА»
    (12.80, "whoosh_elec", -3.0, 0.05, 1.0, 300, 2.0),  # «ОФОРМЛЕНИЕ БОРОДЫ»
    (14.40, "whoosh_elec", -1.5, 0.3, 1.05, 300, 2.5),  # «УХОД ЗА ЛИЦОМ»
    (16.63, "bulk5", -0.5, -0.45, 1.0, 350, 2.0), (16.63, "bulk3", -6.0, -0.45, 1.1, 250, 0.0),  # tags land
    (17.27, "bulk5", -0.5, -0.15, 1.06, 350, 2.0), (17.27, "bulk3", -6.0, -0.15, 1.15, 250, 0.0),
    (18.00, "bulk5", -0.5, 0.15, 1.12, 350, 2.0), (18.00, "bulk3", -6.0, 0.15, 1.2, 250, 0.0),
    (19.07, "bulk5", 0.0, 0.45, 0.94, 350, 2.0), (19.07, "bulk3", -5.0, 0.45, 1.0, 250, 0.0),   # red «любимого»
    (19.87, "whoosh", 1.0, 0.0, 0.85, 120, 3.0),        # garland pulled up → finale
    (22.00, "riser", -5.0, 0.0, 1.0, 150, 0.0),         # builds into the lift
    (22.00, "whoosh_3d", -1.5, 0.0, 1.0, 55, 3.0),      # the lift: bow, product
    (24.93, "click", 0.0, 0.0, 1.2, 250, 2.5),          # CTA pills appear
]
VO_MONKE = [
    (0.15, 0.10, 2.42, 1.0, MONKE_TAKE),    # Не знаешь, что подарить ему на Новый год?
    (3.45, 2.91, 5.56, 1.0, MONKE_TAKE),    # Подарочный сертификат в барбершоп Монки.
    (7.70, 6.05, 8.80, 1.0, MONKE_TAKE),    # Стильный подарок для настоящего мужчины.
    (11.20, 9.10, 9.84, 1.0, MONKE_TAKE),   # Стрижка.
    (12.80, 10.20, 11.36, 1.0, MONKE_TAKE), # Оформление бороды.
    (14.40, 11.67, 12.72, 1.0, MONKE_TAKE), # Уход за лицом.
    (16.30, 13.02, 15.26, 1.0, MONKE_TAKE), # Для папы, брата, друга.   (each tag lands on its word)
    (18.75, 15.51, 16.42, 1.0, MONKE_TAKE), # И для любимого.
    (20.60, 16.83, 18.21, 1.0, MONKE_TAKE), # Три филиала по городу.
    (22.40, 18.47, 19.41, 1.0, MONKE_TAKE), # Подари стиль.
    (23.60, 19.67, 20.85, 1.0, MONKE_TAKE), # Подари Монки.
    (25.20, 21.16, 24.40, 1.0, MONKE_TAKE), # Чтобы приобрести, пишите в Инстаграм или в Ватсап.
]
VO_LUFS = -19.0   # speech level; the music keeps its own level underneath
VO_DUCK_MUSIC = 5.0
VO_DUCK_SFX = 3.0


def vo_phrase(s0, s1, tempo, take=None):
    import subprocess
    import tempfile
    with tempfile.NamedTemporaryFile(suffix=".wav") as f:
        af = f"atrim={max(0, s0 - 0.04)}:{s1 + 0.09},asetpts=PTS-STARTPTS"
        if tempo != 1.0:
            af += f",atempo={tempo}"
        af += ",highpass=f=75,afade=t=in:d=0.03,areverse,afade=t=in:d=0.06,areverse"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", take or VO_TAKE, "-af", af, "-ar", str(SR), "-ac", "1", f.name], check=True)
        _, y = wavfile.read(f.name)
    return y.astype(float) / 32768


def smooth(env, att_s, rel_s):
    att, rel = np.exp(-1 / (att_s * SR)), np.exp(-1 / (rel_s * SR))
    out = np.zeros_like(env)
    cur = 0.0
    for i in range(len(env)):
        v = env[i]
        cur = att * cur + (1 - att) * v if v > cur else rel * cur + (1 - rel) * v
        out[i] = cur
    return out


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


def build(music_name, cues, out_name, ride=None, vo=None, swells=()):
    sr, m = wavfile.read(os.path.join(AUD, music_name))
    m = m.astype(float).T / 32768
    n = m.shape[1]
    meter = pyloudnorm.Meter(SR)
    bed_lufs = meter.integrated_loudness(m.T)  # loudness target = the original bed, before the ride
    if vo:  # leveler: under a voiceover the bed should be steady — lift quiet passages (up to +4 dB), slowly
        w = int(0.8 * SR)
        st = 10 * np.log10(np.convolve(m.mean(axis=0) ** 2, np.ones(w) / w, "same") + 1e-10) - 0.691  # ~short-term level
        g = np.clip(0.7 * (-21.0 - st), 0.0, 4.0)
        g = smooth(smooth(g, 0.5, 0.5)[::-1], 0.5, 0.5)[::-1]  # zero-phase smoothing: no pumping
        m = m * 10 ** (g / 20)
    if ride:  # (t0, t1, dB): smooth music gain ride, held to the end
        t0, t1, db = ride
        tt = np.arange(n) / SR
        k = np.clip((tt - t0) / (t1 - t0), 0, 1)
        m = m * 10 ** (db * (0.5 - 0.5 * np.cos(np.pi * k)) / 20)
    for t0, t1, db in swells:  # local lift in a voice-free gap: raised-cosine window over [t0, t1]
        tt = np.arange(n) / SR
        k = np.clip((tt - t0) / (t1 - t0), 0, 1)
        m = m * 10 ** (db * (0.5 - 0.5 * np.cos(2 * np.pi * k)) / 20)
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
    sm = smooth(duck, 0.015, 0.3)  # SFX duck: 15 ms attack, 300 ms release
    voice = np.zeros(n)
    vgate = np.zeros(n)
    if vo:
        for at, s0, s1, tempo, *take in vo:
            y = vo_phrase(s0, s1, tempo, *take)
            # phrases in the take vary by ~8 dB (soft single words vs. the opening question):
            # bring each 75 % of the way to a common level, keeping a little natural dynamics
            pm = pyloudnorm.Meter(SR, block_size=0.2)
            y = y * 10 ** (0.75 * (-25.0 - pm.integrated_loudness(y)) / 20)
            i = int((at - 0.04) * SR)
            y = y[: n - i]
            voice[i : i + len(y)] += y
            vgate[max(0, i - int(0.12 * SR)) : i + len(y) + int(0.05 * SR)] = 1.0  # duck opens 120 ms early
        voice *= 10 ** ((VO_LUFS - meter.integrated_loudness(voice[vgate > 0])) / 20)
    vduck = smooth(vgate, 0.08, 0.45)
    mix = m * 10 ** (-(sm + VO_DUCK_MUSIC * vduck) / 20) + sfx * 10 ** (-VO_DUCK_SFX * vduck / 20) + voice[None, :]
    if os.environ.get("STEMS"):
        wavfile.write(os.path.join(os.environ["STEMS"], out_name.replace(".wav", "_sfx_stem.wav")), SR, (np.clip(sfx, -1, 1).T * 32767).astype(np.int16))
    if not vo:
        mix *= 10 ** ((bed_lufs - meter.integrated_loudness(mix.T)) / 20)  # same overall loudness as the bed alone
    # with a voiceover the music keeps its own level and the voice sits on top (no global trim, which
    # would sink every music-only passage); the limiter keeps peaks at -1 dBFS
    mix = limiter(mix, -1.0)
    wavfile.write(os.path.join(AUD, out_name), SR, (np.clip(mix, -1, 1).T * 32767).astype(np.int16))
    print(f"{out_name}: bed {bed_lufs:.1f} LUFS → mix {meter.integrated_loudness(mix.T):.1f} LUFS, "
          f"peak {20*np.log10(np.abs(mix).max()):.1f} dBFS, max duck {sm.max():.1f} dB, {len(cues)} cues")


if __name__ == "__main__":
    if "monke" in sys.argv[1:]:
        build("monke_music.wav", MONKE, "monke_mix.wav", vo=VO_MONKE)
        sys.exit()
    # the score swells ~5.5 dB at the lift; ride it down 4 dB so the finale lifts without jumping out
    build("gift_music.wav", GIFT29, "gift_mix.wav", ride=(19.3, 21.0, -2.5), vo=VO29)
    build("gift15_music.wav", GIFT15, "gift15_mix.wav", ride=(8.5, 10.2, -2.5), vo=VO15)
