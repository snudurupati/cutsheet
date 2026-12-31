#!/usr/bin/env python3
"""YouTube thumbnails for sovereign-ai-desk-edition. 1280x720 + 360px feed preview.

No camera exists for this job, so the packaging rule "a real face beats a
graphic" has no raw material to point at. The card is built from what the
video actually contains, at the same fidelity the video shipped at:

- the REAL NVIDIA DGX Spark photo (assets/refs/spark-oblique.jpg, 11648x7189
  CC BY-SA 4.0 reference the broll used), cropped and downscaled once with
  lanczos, sharpened AFTER the downscale (packaging rule: never before);
- the spec humanoid lifted from the g001 render frame (never redrawn), on the
  same #1E1913 plate so the cutout needs no keying;
- one graphic sentence that carries the video without words: a cloud in a
  red prohibition circle, a fat accent arrow, the box, the character.

Words: the title the author gave ("Stop renting your AI. Own your AI.") plus
one chip "FULL SETUP GUIDE". Nothing else on the card.

Everything is drawn at 3x (3840x2160) and downscaled with lanczos so text and
lines are crisp at feed size, per the hi-fidelity bar. Job-local dark palette
(PLAN.md note): BG #1E1913 INK #F7F5F1 MUT #B9B2A8 ACC #E8542F RULE #3A352E.
"""
import os, subprocess
from PIL import Image, ImageDraw, ImageFont, ImageFilter

JOB = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GB = os.path.join(JOB, "graphics-build")
OUT = os.path.join(JOB, "assets", "thumbnail")
os.makedirs(OUT, exist_ok=True)

BG, INK, MUT, ACC, RULE, FILL = "#1E1913", "#F7F5F1", "#B9B2A8", "#E8542F", "#3A352E", "#262019"
S = 3  # supersample: draw at 3840x2160, ship 1280x720
W, H = 1280 * S, 720 * S
F = os.path.join(GB, "parts", "g001", "fonts")

def font(name, px, weight=None):
    f = ImageFont.truetype(os.path.join(F, name), px)
    if weight is not None:
        f.set_variation_by_axes([weight])
    return f

def px(v):
    return int(round(v * S))

def fit(draw, text, name, start_px, max_w, weight=None):
    s = start_px
    while s > 10 and draw.textlength(text, font=font(name, s, weight)) > max_w:
        s -= 2
    return font(name, s, weight)

def spark_panel(im, d, box, radius=22, outline=INK, ow=3, shadow=True):
    """Real Spark photo cropped from the 11648x7189 original (enclosure spans
    x 2040-9390, y 618-6040; crop adds desk margin), light unsharp, then
    lanczos to the exact 3x size. Rounded, hairline framed, soft drop."""
    x0, y0, x1, y1 = [px(v) for v in box]
    tmp = "/tmp/th/spark-cut.png"
    tgt_w = x1 - x0
    tgt_h = round(tgt_w * 5800 / 7700)
    if not os.path.exists("/tmp/th/spark-raw.png"):
        subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y",
                        "-i", os.path.join(JOB, "assets", "refs", "spark-oblique.jpg"),
                        "-vf", "crop=7700:5800:1850:450", tmp.replace("cut", "raw")], check=True)
    ph = Image.open("/tmp/th/spark-raw.png").convert("RGB").resize((tgt_w, tgt_h), Image.LANCZOS)
    ph = ph.filter(ImageFilter.UnsharpMask(radius=2.2, percent=75, threshold=3))
    if shadow:
        sh = Image.new("RGBA", im.size, (0, 0, 0, 0))
        ImageDraw.Draw(sh).rounded_rectangle(
            [x0 + px(6), y0 + px(12), x1 + px(6), y0 + px(12) + tgt_h],
            radius=px(radius), fill=(0, 0, 0, 150))
        sh = sh.filter(ImageFilter.GaussianBlur(px(10)))
        im.paste(sh, (0, 0), sh)
    mask = Image.new("L", (tgt_w, tgt_h), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, tgt_w - 1, tgt_h - 1], radius=px(radius), fill=255)
    im.paste(ph, (x0, y0), mask)
    d.rounded_rectangle([x0, y0, x1, y0 + tgt_h], radius=px(radius), outline=outline, width=px(ow))
    return (x0, y0, x1, y0 + tgt_h)

def humanoid(im, box):
    """Spec humanoid from the g001 frame, same plate colour so the cutout
    needs no keying; geometry measured from the 3840x2160 frame: it spans
    x 1716-2190 y 663-1679 (arms included), crop with a few px margin.
    Keyed onto transparency by colour distance to the plate (render grain
    stays well under the threshold), then interior holes (the torso fill is
    plate-coloured by spec) are refilled with a flood fill from the border:
    unreachable interior = part of the drawing. This lets the character
    stand in FRONT of the photo without carrying a plate-coloured box."""
    if not os.path.exists("/tmp/th/hum-raw.png"):
        subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-ss", "6.5",
                        "-i", os.path.join(GB, "renders", "g001.mp4"), "-frames:v", "1",
                        "-vf", "crop=500:1010:1705:668", "/tmp/th/hum-raw.png"], check=True)
    hu = Image.open("/tmp/th/hum-raw.png").convert("RGB")
    x0, y1 = px(box[0]), px(box[3])           # anchor: left + bottom
    tw = px(box[2] - box[0]); th = round(tw * hu.height / hu.width)
    hu = hu.resize((tw, th), Image.LANCZOS)
    import numpy as np
    a = np.asarray(hu, dtype=int)
    bg = np.array([int(BG[i:i + 2], 16) for i in (1, 3, 5)])
    alpha = ((a - bg) ** 2).sum(axis=2) > 90 ** 2       # squared distance
    holes = Image.fromarray((~alpha).astype("uint8") * 255)
    ImageDraw.floodfill(holes, (0, 0), 128, thresh=8)   # border-connected bg
    interior = np.asarray(holes) == 0                    # unreachable = drawing
    alpha = alpha | interior
    m = Image.fromarray((alpha * 255).astype("uint8")).filter(ImageFilter.MinFilter(3))
    im.paste(hu, (x0, y1 - th), m)

def cloud_no(d, cx, cy, r):
    """Line-art cloud with a red prohibition sign. Cloud outline paper, fill
    plate-dark; slash circle accent. Reads at 360px because only two shapes."""
    lobes = [(0.00, -0.10, 0.52), (-0.42, 0.06, 0.34), (0.40, 0.10, 0.30)]
    for ox, oy, rr in lobes:
        x, y, rad = px(cx + ox * r), px(cy + oy * r), px(rr * r)
        d.ellipse([x - rad, y - rad, x + rad, y + rad], fill=FILL, outline=INK, width=px(6))
    d.rounded_rectangle([px(cx - 0.78 * r), px(cy - 0.02 * r),
                         px(cx + 0.78 * r), px(cy + 0.46 * r)],
                        radius=px(24), fill=FILL, outline=INK, width=px(6))
    rr = px(1.18 * r)
    d.ellipse([px(cx) - rr, px(cy) - rr, px(cx) + rr, px(cy) + rr], outline=ACC, width=px(13))
    q = rr * 0.707
    d.line([px(cx) - q, px(cy) - q, px(cx) + q, px(cy) + q], fill=ACC, width=px(13))

def arrow(d, x0, y0, x1, shaft=14, head=46):
    half, hh = px(shaft / 2), px(head)
    d.line([px(x0), px(y0), px(x1) - hh + px(2), px(y0)], fill=ACC, width=px(shaft))
    d.polygon([(px(x1), px(y0)), (px(x1) - hh, px(y0) - hh * 0.62),
               (px(x1) - hh, px(y0) + hh * 0.62)], fill=ACC)

def chip(d, x, y, text, size, fg="#1E1913", bg=INK, border=None, mono_size=None):
    fnt = font("IBMPlexMono-Medium.ttf", px(mono_size or size))
    bb = fnt.getbbox(text)
    tw, th = bb[2] - bb[0], bb[3] - bb[1]
    padw, padh = px(16), px(7)
    box = [px(x), px(y), px(x) + tw + 2 * padw, px(y) + th + 2 * padh + px(6)]
    d.rounded_rectangle(box, radius=px(12), fill=bg, outline=border, width=px(2) if border else 0)
    d.text((box[0] + padw - bb[0], box[1] + padh - bb[1]), text, font=fnt, fill=fg)
    return box

def title_block(d, lines, y0, max_w=1190, size=92, lh=106, align="center"):
    y = y0
    for txt, col, wt in lines:
        f = fit(d, txt, "Satoshi-Variable.ttf", px(size), px(max_w), weight=wt)
        w = d.textlength(txt, font=f)
        x = px((W // S - w // S) / 2) if align == "center" else px(48)
        d.text((x, px(y)), txt, font=f, fill=col)
        y += lh
    return y

def new_card():
    im = Image.new("RGB", (W, H), BG)
    return im, ImageDraw.Draw(im)

def ship(im, name):
    fin = im.resize((1280, 720), Image.LANCZOS)
    p = os.path.join(OUT, name)
    fin.save(p)
    print("wrote", p, os.path.getsize(p), "bytes")
    fin.resize((360, 202), Image.LANCZOS).save(os.path.join(OUT, name.replace(".png", "-feed-360.png")))

# ------------------------------------------------------------------ variant A
# Title across the top, the sentence below: NO CLOUD -> THE BOX, character in
# front of the box.
im, d = new_card()
title_block(d, [("STOP RENTING YOUR AI.", INK, 900), ("OWN YOUR AI.", ACC, 900)], 26, size=86, lh=100)
spark_panel(im, d, (700, 258, 1246, 0))
cloud_no(d, 180, 336, 104)
arrow(d, 316, 336, 512, shaft=15, head=50)
humanoid(im, (508, 0, 700, 652))               # keyed, stands in front of the photo
chip(d, 40, 630, "FULL SETUP GUIDE", 23, bg=INK, fg=BG)
ship(im, "sovereign-ai-desk-edition-thumb-A.png")

# ------------------------------------------------------------------ variant B
# Before/after diptych: rented cloud panel vs the box itself, arrow between.
im, d = new_card()
title_block(d, [("STOP RENTING YOUR AI.", INK, 900), ("OWN YOUR AI.", ACC, 900)], 26, size=80, lh=94)
d.rounded_rectangle([px(40), px(244), px(560), px(600)], radius=px(22),
                    fill=FILL, outline=RULE, width=px(3))
cloud_no(d, 300, 448, 120)
chip(d, 76, 272, "RENTED", 21, bg=None, fg=MUT, border=RULE)
arrow(d, 578, 440, 664, shaft=15, head=50)
spark_panel(im, d, (684, 244, 1246, 0))
humanoid(im, (640, 0, 828, 652))               # keyed, in front of the box
chip(d, 40, 630, "FULL SETUP GUIDE", 23, bg=INK, fg=BG)
ship(im, "sovereign-ai-desk-edition-thumb-B.png")
print("done")
