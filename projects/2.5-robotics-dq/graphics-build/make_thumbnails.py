#!/usr/bin/env python3
"""Thumbnail for 2.5-robotics-dq: the smiling end card plate, and the video's
argument as art: a humanoid pointing at the six metrics spelled out, flowing
into the three weighted parameters, into SCORE. Same visual grammar as the
in-video flowScene (g009/g018): accent dots, stroke boxes, connector bus, chip
with the accent rule. Rendered as HTML at 2x through chrome-headless-shell,
downscaled to 1280x720. House style: no em-dashes in any text here.

A = smiling tail of the base cut (human-approved ending).
B = open smile from the first seconds of the raw face cam.

  python3 make_thumbnails.py --video ../outputs/base-cut-v8.mov \
      --raw ../raw/Camera-2026-11-30\\ 15-36-39.mov --outdir ../assets/thumbnail

Gates (rule 12): the plate video must probe as the 4K 30fps base cut whose
duration the caller states, or the script fails before writing anything.
"""
import argparse, glob, json, os, re, subprocess, sys, tempfile

W, H, S = 1280, 720, 2
PY = sys.executable

# ----------------------------------------------------------------- brand tokens
def brand():
    txt = open(os.path.join(os.path.dirname(__file__), "../../../brand.md")).read()
    m = re.search(r'"bg":\s*"(#\w+)",\s*"rule":\s*"(#\w+)",\s*"accent":\s*"(#\w+)",\s*'
                  r'"accent-soft":\s*"(#\w+)",\s*"ink":\s*"(#\w+)",\s*"muted":\s*"(#\w+)"', txt)
    if not m:
        sys.exit("FAIL: brand.md colour JSON block not found")
    bg, rule, accent, soft, ink, muted = m.groups()
    return dict(bg=bg, rule=rule, accent=accent, soft=soft, ink=ink, muted=muted)

def headless():
    c = sorted(glob.glob(os.path.expanduser(
        "~/.cache/hyperframes/chrome/chrome-headless-shell/*/chrome-headless-shell-mac*/"
        "chrome-headless-shell")))
    if not c:
        sys.exit("FAIL: chrome-headless-shell not found (run any hyperframes render once)")
    return c[-1]

# ------------------------------------------------------------------ face plate
def probe(path):
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0",
                        "-show_entries", "stream=width,height,r_frame_rate:format=duration",
                        "-of", "json", path], capture_output=True, text=True)
    j = json.loads(r.stdout)
    st, fmt = j["streams"][0], j["format"]
    return int(st["width"]), int(st["height"]), float(fmt["duration"])

def grab(video, t, out):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{t:.3f}", "-i", video,
                    "-frames:v", "1", out], check=True)
    return out

def lap_var(img, box):
    """sharpness of the eye band: variance of a discrete laplacian (2.2 pattern)"""
    import numpy as np
    g = np.asarray(img.convert("L").crop(box), dtype=float)
    k = -(g[1:-1, 1:-1] * 4) + g[:-2, 1:-1] + g[2:, 1:-1] + g[1:-1, :-2] + g[1:-1, 2:]
    return float(k.var())

# 4K frame geometry of the talking head (measured on the pulled frames):
FACE_X, FACE_Y, EYE_Y = 1086, 700, 719
EYEBAND = (FACE_X - 260, EYE_Y - 70, FACE_X + 260, EYE_Y + 70)

def sharpest(video, t):
    from PIL import Image
    best, bv = None, -1
    for k in range(-2, 3):                                  # +/- 2 frames at 30fps
        f = grab(video, t + k / 30, f"{tempfile.gettempdir()}/thumb_{os.getpid()}.png")
        im = Image.open(f)
        v = lap_var(im, EYEBAND)
        if v > bv:
            best, bv = im, v
    return best

# plate: crop the head-and-shoulders from the right of the frame, feather the
# left edge into the brand background. No grade (2.2 ruling), light sharpen.
# 4K talking head (measured on pulled frames): face centre x 1086, eye line y 719
CROP = (240, 160, 2280, 1996)            # 2040x1836 = the 800x720 paste aspect
PLATE_X = 540                            # where the plate starts on the canvas

def plate(video, t, out_png):
    from PIL import Image, ImageFilter
    import numpy as np
    C = brand()
    frame = sharpest(video, t)
    face = frame.crop(CROP).resize((800, H), Image.LANCZOS)
    face = face.filter(ImageFilter.UnsharpMask(radius=1.2, percent=50, threshold=2))
    canvas = Image.new("RGB", (W, H), C["bg"])
    alpha = np.full((H, 800), 255, dtype="uint8")
    alpha[:, :70] = np.linspace(0, 255, 70, dtype="uint8")   # feather the left seam
    canvas.paste(face, (PLATE_X, 0), Image.fromarray(alpha, "L"))
    canvas.save(out_png)

# ------------------------------------------------------------------ the art
METRICS = ["IDLE FRACTION", "JERK", "JERK NORMALIZED", "PATH LENGTH",
           "TIMESTAMP MISMATCH", "DROPPED FRAMES"]
PARAMS = [("SMOOTHNESS", "0.40"), ("IDLE", "0.30"), ("INTEGRITY", "0.30")]

# humanoid markup straight from components/hum.mjs. The R arm is frozen in the
# pose humReach solves for the fingertip to land on the metric column: the arm
# groups rotate about the joint pivots, exactly as humArm animates them.
def humanoid_svg(target):
    import pathlib
    hum = (pathlib.Path(__file__).resolve().parents[3]
           / ".claude/skills/graphics/components/hum.mjs")
    js = (f"import {{humanoid, humReach}} from '{hum}';"
          f"const p = humReach('R', [{target[0]}, {target[1]}], {{a:0, b:0}});"
          "let g = humanoid('h',0,0,1,{fill:'#F7F5F1',stroke:'#14110E',visor:'#14110E'});"
          "g = g.replace('<g id=\"h-armR\">', `<g id=\"h-armR\" transform=\"rotate(${p.a} 168 134)\">`);"
          "g = g.replace('<g id=\"h-foreR\">', `<g id=\"h-foreR\" transform=\"rotate(${p.b} 180 214)\">`);"
          "g = g.replace(/<div[^>]*>\\s*/, '').replace('</div>', '');"
          "process.stdout.write(g);")
    node = subprocess.run(["node", "--input-type=module", "-e", js],
                          capture_output=True, text=True, cwd=os.path.dirname(__file__))
    if node.returncode:
        sys.exit("FAIL: node humanoid export:\n" + node.stderr)
    return node.stdout

def html(C, base_png, fonts_dir):
    ink, muted, accent, rule = C["ink"], C["muted"], C["accent"], C["rule"]
    bgrgb = tuple(int(C["bg"][i:i + 2], 16) for i in (1, 3, 5))
    # card 40..664 x 96..672 on the 1280 canvas; everything below is card px
    # (svg viewBox 624x576). Geometry budget, one pass, no collisions:
    #   metric boxes 168..332 | merge rail 348 | params 356..488 | bus 514 |
    #   chip 528..608 | 16 pad. The humanoid owns 19..127 at the bottom left,
    #   scaled 0.45 so humReach's fingertips land exactly on the metric column
    #   left edge at PATH LENGTH (168, 350).
    HS = 0.45
    hum_x, hum_y = 168 - HS * 330.5, 350 - HS * 109.9
    mx, mw, mh, mgap = 168, 164, 40, 50
    mcy = [150 + i * mgap for i in range(6)]
    rail = 348
    bx, bw, bh = 356, 148, 44
    pcys = [231, 297, 363]
    bus, chipx, chipw, chiph = 514, 520, 88, 62
    # idle feeds IDLE, the jerk pair + path feed SMOOTHNESS, clock metrics feed
    # INTEGRITY (the video's weighted recipe, g010)
    FEED = [1, 0, 0, 0, 2, 2]
    li = []
    for i, mname in enumerate(METRICS):
        y = mcy[i]
        li.append(f'<rect x="{mx}" y="{y-mh//2}" width="{mw}" height="{mh}" rx="7" fill="none" '
                  f'stroke="{ink}" stroke-width="2.5"/>'
                  f'<text data-fit data-avail="{mw-14}" x="{mx+mw//2}" y="{y+4.5}" text-anchor="middle" '
                  f'font-size="12.5" font-variation-settings="\'wght\' 700" fill="{ink}">{mname}</text>'
                  f'<path d="M{mx+mw},{y} H{rail} V{pcys[FEED[i]]} H{bx}" fill="none" '
                  f'stroke="{muted}" stroke-width="2.2"/>')
    for i, (pn, pw) in enumerate(PARAMS):
        y = pcys[i]
        li.append(f'<rect x="{bx}" y="{y-bh//2}" width="{bw}" height="{bh}" rx="8" fill="none" '
                  f'stroke="{ink}" stroke-width="3"/>'
                  f'<text data-fit data-avail="{bw-16}" x="{bx+bw//2}" y="{y+5}" text-anchor="middle" '
                  f'font-size="13" font-variation-settings="\'wght\' 700" fill="{ink}">{pn} {pw}</text>'
                  f'<path d="M{bx+bw},{y} H{bus}" fill="none" stroke="{muted}" stroke-width="2.2"/>')
    li.append(f'<path d="M{bus},{pcys[0]} V{pcys[-1]} M{bus},{pcys[1]} H{chipx}" fill="none" '
              f'stroke="{muted}" stroke-width="2.2"/>')
    li.append(f'<rect x="{chipx}" y="{pcys[1]-chiph//2}" width="{chipw}" height="{chiph}" rx="10" '
              f'fill="none" stroke="{ink}" stroke-width="3.5"/>'
              f'<text data-fit data-avail="{chipw-10}" x="{chipx+chipw//2}" y="{pcys[1]+7}" text-anchor="middle" '
              f'font-size="20" font-variation-settings="\'wght\' 900" fill="{ink}">SCORE</text>'
              f'<rect x="{chipx}" y="{pcys[1]+chiph//2+6}" width="{chipw}" height="4" fill="{accent}"/>')
    # the g011 recipe line grounds "weighted them in the order of importance"
    w = [('a', 0), (' idle + ', None), ('b', 0), (' smooth + ', None), ('c', 0), (' integrity', None)]
    spans = "".join(
        f'<tspan font-variation-settings="\'wght\' 900" fill="{accent}">{t}</tspan>' if k == 0
        else f'<tspan font-variation-settings="\'wght\' 700" fill="{ink}">{t}</tspan>'
        for t, k in w)
    li.append(f'<text data-fit data-avail="270" x="340" y="470" font-size="15">{spans}</text>')
    hum = humanoid_svg((330, 110))
    return f"""<!doctype html><meta charset="utf-8">
<style>
@font-face {{ font-family: Satoshi; src: url('file://{fonts_dir}/Satoshi-Variable.ttf'); }}
* {{ margin:0; padding:0; box-sizing:border-box; }}
html, body {{ width:{W}px; height:{H}px; overflow:hidden; }}
body {{ font-family: Satoshi, sans-serif; transform: scale({S}); transform-origin: 0 0; }}
img.plate {{ position:absolute; left:0; top:0; width:{W}px; height:{H}px; }}
.card {{ position:absolute; left:40px; top:96px; width:624px; height:576px;
  background:rgba({bgrgb[0]},{bgrgb[1]},{bgrgb[2]},0.949); border:1.5px solid {rule};
  border-radius:6px; box-shadow:0 14px 34px rgba(20,17,14,0.20); }}
.eyebrow {{ position:absolute; left:36px; top:26px; width:552px; font-size:17px;
  font-variation-settings:'wght' 700; letter-spacing:0.14em; color:{muted}; }}
svg.flow {{ position:absolute; left:0; top:0; width:100%; height:100%; }}
.hum {{ position:absolute; left:{hum_x:.1f}px; top:{hum_y:.1f}px;
  width:{240*HS:.1f}px; height:{520*HS:.1f}px; }}
.hum svg {{ width:100%; height:100%; color:{ink}; }}
</style>
<img class="plate" src="file://{base_png}">
<div class="card">
  <div class="eyebrow" data-t>SIX METRICS. THREE PARAMETERS. ONE SCORE.</div>
  <svg class="flow" viewBox="0 0 624 576">{"".join(li)}</svg>
  <div class="hum">{hum}</div>
</div>
<script>
// overflow probe: every labelled box reports horizontal fit on <html data-fit>
const over = [];
for (const el of document.querySelectorAll('[data-fit]')) {{
  const w = el.getComputedTextLength();
  const avail = +el.dataset.avail;
  if (w > avail - 2) over.push(el.textContent.trim().slice(0, 22) + ' ' + Math.round(w) + '>' + avail);
}}
const eb = document.querySelector('.eyebrow');
if (eb.scrollWidth > eb.clientWidth) over.push('eyebrow');
document.documentElement.setAttribute('data-fit', over.length ? 'OVER:' + over.join('|') : 'OK');
</script>"""

def render(html_path, out_png, probe_mode=False):
    exe = headless()
    cmd = [exe, "--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars",
           "--force-device-scale-factor=1", "--default-background-color=00000000",
           f"--window-size={W*S},{H*S}"]
    if probe_mode:
        cmd += ["--virtual-time-budget=1200", "--dump-dom", "file://" + os.path.abspath(html_path)]
        r = subprocess.run(cmd, capture_output=True, text=True)
        m = re.search(r'data-fit="([^"]*)"', r.stdout)
        return (m.group(1) if m else "NODATA")
    cmd += [f"--screenshot={out_png}", "file://" + os.path.abspath(html_path)]
    subprocess.run(cmd, check=True, capture_output=True)
    from PIL import Image, ImageFilter
    im = Image.open(out_png).convert("RGB").resize((W, H), Image.LANCZOS)
    im = im.filter(ImageFilter.UnsharpMask(radius=0.8, percent=40, threshold=2))
    im.save(out_png)
    im.resize((640, 360), Image.LANCZOS).save(out_png.replace(".png", "-feed-360.png"))
    return im.size


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--video", required=True)
    ap.add_argument("--raw", required=True)
    ap.add_argument("--t", type=float, default=1136.2, help="smile time on the base cut")
    ap.add_argument("--t-raw", type=float, default=4.2, help="open smile time in the raw face cam")
    ap.add_argument("--outdir", required=True)
    ap.add_argument("--plates", default=None,
                    help="dir with plate-A.png/plate-B.png to reuse instead of pulling frames "
                         "(the base cut .mov is disposable once these exist)")
    a = ap.parse_args()
    C = brand()
    here = os.path.dirname(os.path.abspath(__file__))
    fonts = os.path.join(here, "fonts")
    tmp = tempfile.mkdtemp(prefix="thumb25_")

    # ---- gate: the plate video is what the caller says it is (rule 12) ----
    w, h, dur = probe(a.video)
    if (w, h) != (3840, 2160) or abs(dur - 1136.9) > 1.0:
        sys.exit(f"FAIL: {a.video} probes {w}x{h} {dur:.1f}s, expected the 4K base cut ~1136.9s")

    os.makedirs(a.outdir, exist_ok=True)
    for slug, (src, t) in {"A": (a.video, a.t), "B": (a.raw, a.t_raw)}.items():
        base = os.path.join(tmp, f"base-{slug}.png")
        reused = os.path.join(a.plates, f"plate-{slug}.png") if a.plates else None
        if reused and os.path.exists(reused):
            base = reused
        else:
            plate(src, t, base)
        hp = os.path.join(tmp, f"thumb-{slug}.html")
        open(hp, "w").write(html(C, base, fonts))
        fit = render(hp, os.path.join(tmp, f"probe-{slug}.png"), probe_mode=True)
        if fit != "OK":
            sys.exit(f"FAIL: thumb {slug} text overflow: {fit}")
        out = os.path.join(a.outdir, f"thumb-{slug}-flow.png")
        render(hp, out)
        print(f"  {out}  (fit OK)")


if __name__ == "__main__":
    main()
