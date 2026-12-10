import json, subprocess, os, sys
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(__file__))
from edl import SHOTS, FPS, W, H

OUT = os.path.join(os.path.dirname(__file__), "shots")
os.makedirs(OUT, exist_ok=True)
HANDLE = 0.6  # output-time seconds of handle on each side

GRADE = ("eq=contrast=1.06:saturation={sat}:gamma={ev},"
         "curves=master='0/0.035 0.3/0.27 0.7/0.71 1/0.93':r='0/0.02 0.5/0.52 1/1':b='0/0.03 0.5/0.47 1/0.91',"
         "colorbalance=rs=0.02:bs=-0.03:rm=0.04:gm=0.01:bm=-0.045:rh=0.05:gh=0.02:bh=-0.06")


def dur(p):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]))


def render(s):
    sp = s["sp"]
    d_out = s["end"] - s["start"]
    srcdur = dur(s["path"])
    lead = min(HANDLE, s["src"] / sp)
    tail = max(0.0, min(HANDLE, (srcdur - 0.05 - s["src"]) / sp - d_out))
    a = s["src"] - lead * sp
    length = (lead + d_out + tail) * sp
    base = f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},setpts=(PTS-STARTPTS)/{sp},fps={FPS}"
    trf = f"{OUT}/s{s['i']:02d}.trf"
    pre = ["ffmpeg", "-v", "error", "-y", "-ss", f"{a:.3f}", "-t", f"{length:.3f}", "-i", s["path"], "-an"]
    subprocess.run(pre + ["-vf", f"{base},vidstabdetect=shakiness=6:accuracy=9:stepsize=6:result={trf}", "-f", "null", "-"], check=True)
    vf = f"{base},vidstabtransform=input={trf}:smoothing=14:optzoom=1:interpol=bicubic,"
    vf += GRADE.format(sat=0.82 * s.get("sat", 1.0), ev=0.96 * s.get("ev", 1.0))
    if s.get("bw"):
        vf += ",hue=s=0,curves=master='0/0.04 0.25/0.2 0.75/0.8 1/0.96'"
    out = f"{OUT}/s{s['i']:02d}.mp4"
    subprocess.run(pre + ["-vf", vf, "-c:v", "libx264", "-crf", "13", "-preset", "fast", "-pix_fmt", "yuv420p", out], check=True)
    n = int(subprocess.check_output(["ffprobe", "-v", "error", "-count_packets", "-select_streams", "v", "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", out]))
    return dict(i=s["i"], lead=lead, tail=tail, frames=n, file=out)


ONLY = [int(x) for x in sys.argv[1:]]
old = {m["i"]: m for m in json.load(open(f"{OUT}/meta.json"))} if ONLY else {}
todo = [s for s in SHOTS if not ONLY or s["i"] in ONLY]
with ThreadPoolExecutor(4) as ex:
    for m in ex.map(render, todo):
        old[m["i"]] = m
meta = [old[k] for k in sorted(old)]
json.dump(meta, open(f"{OUT}/meta.json", "w"), indent=1)
for m in meta:
    print(m)
