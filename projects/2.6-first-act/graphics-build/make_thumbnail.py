#!/usr/bin/env python3
"""The 2.6-first-act thumbnail (1280x720). Brief 2026-12-11, revision 2 after
the first batch was rejected:

  - Keeper frame t=5.2666 from the raw pre-roll: the high-five wave with the
    palm fully open, fingers spread, thumb out, palm facing stage-right.
    Chosen by exhaustive search: 4-40s of the raw at 5fps contact sheets, then
    a 30fps sweep of the two best windows (5.2-6.0, 29.8-30.9); this frame is
    the sharpest, most open palm.
  - Measured palm center (50px grid over the native crop): native ~(2820,1125)
    -> thumb space (940,375). The robot's raised mitten center lands exactly on
    that point and is ~85% of the palm width, so palm skin rings the mitten and
    the slap reads. Accent spark at the contact.
  - The robot is a FULL humanoid, paper white (#F7F5F1) with ink outlines and
    $accent visor and chest dot. The shirt and lower background are dark, so
    the first batch's ink robot failed; paper with an ink stroke and a soft
    drop shadow reads on both the wall and the shirt.
  - No chopped limbs: head, torso, raised arm with open mitten, and a bent
    right arm with a COMPLETE hand at chest height (the standing arm would run
    off the bottom edge with the bust). Only the torso crosses the bottom
    frame edge, which is the brief's bust crop.
  - Compositing: plate -> text -> robot drop shadow -> robot -> spark. The
    robot reads in front of the title, poster style; only its head apex
    grazes the ACT baseline and the ink outline keeps both readable.
  - Copy: FIRST / ACT, two lines huge, Satoshi 900, right-aligned to the right
    margin in the top band, FIRST paper, ACT $accent, ink drop shadow.

  python3 make_thumbnail.py --raw ../raw/Camera-2026-12-08\ 12-34-56.mov \
      --fonts ../../../assets/fonts/satoshi/Satoshi-Variable.ttf --out ../assets/thumbnail
"""
import argparse, math, os, subprocess, tempfile
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H, S = 1280, 720, 2                       # S = supersample
PAPER, ACCENT, INK = "#F7F5F1", "#E8542F", "#14110E"
SHELL = os.path.expanduser(
    "~/.cache/hyperframes/chrome/chrome-headless-shell/mac_arm-152.0.7928.2/"
    "chrome-headless-shell-mac-arm64/chrome-headless-shell")

PALM = (945, 382)          # measured palm center (native 2835,1146 / 3), keeper frame
K = 1.7                    # final px per robot local unit: head ~240px vs his ~250px face
CONTACT = (-100, -70)      # mitten center in robot-local units
VIEW = (-200, -160, 400, 760)
RASTER = 3


def robot_svg():
    """Full paper humanoid. Its bust (head + neck + shoulders) sits up from the
    bottom frame edge and the torso runs THROUGH that edge (the brief's bust
    crop). Both drawn hands are COMPLETE: the raised mitten and a hand raised
    to the chest. Nothing is chopped mid-part; only the torso crosses the
    edge. Robot head center is local (0,0); the mitten center is CONTACT."""
    sw = 6
    P = f'fill="{PAPER}" stroke="{INK}" stroke-width="{sw}" stroke-linejoin="round"'
    THIN = f'fill="none" stroke="{INK}" stroke-width="3.5" stroke-linecap="round"'
    ARM = f'fill="none" stroke="{INK}" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"'
    ARMHI = f'fill="none" stroke="{PAPER}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"'
    jnt = lambda x, y, r: (f'<circle cx="{x}" cy="{y}" r="{r}" fill="{INK}"/>'
                           f'<circle cx="{x}" cy="{y}" r="{r*0.4}" fill="{PAPER}"/>')
    raised = (
        f'<path d="M-82,118 L-150,45 L-108,-28" {ARM}/><path d="M-82,118 L-150,45 L-108,-28" {ARMHI}/>'
        f'{jnt(-82, 118, 13)}{jnt(-150, 45, 12)}{jnt(-108, -28, 11)}'
    )
    chest_arm = (
        f'<path d="M85,120 L95,170 L58,128" {ARM}/><path d="M85,120 L95,170 L58,128" {ARMHI}/>'
        f'{jnt(85, 120, 13)}{jnt(95, 170, 12)}'
        f'<rect x="22" y="52" width="66" height="74" rx="22" {P}/>'              # complete hand at the chest
        f'<path d="M36,64 L36,116 M55,60 L55,118 M74,64 L74,116" {THIN}/>'
    )
    torso = (
        f'<rect x="-16" y="52" width="32" height="52" {P}/>'                     # neck
        f'<rect x="-95" y="98" width="190" height="600" rx="40" {P}/>'           # runs through the bottom edge
        f'<rect x="-66" y="126" width="132" height="120" rx="18" fill="{PAPER}" stroke="{INK}" stroke-width="3.5"/>'
        f'<circle cx="0" cy="186" r="14" fill="{ACCENT}" stroke="{INK}" stroke-width="3.5"/>'
        f'<path d="M-46,290 C-16,300 16,300 46,290" {THIN}/>'
    )
    head = (
        f'<ellipse cx="0" cy="0" rx="70" ry="80" {P}/>'
        f'<rect x="-50" y="-40" width="100" height="52" rx="22" fill="{ACCENT}" stroke="{INK}" stroke-width="4.5"/>'
        f'<path d="M-30,-28 C-16,-34 6,-35 22,-32" fill="none" stroke="{PAPER}" stroke-width="5" stroke-linecap="round"/>'
    )
    cx, cy = CONTACT
    mitten = (
        f'<g transform="rotate(-12 {cx} {cy})">'
        f'<rect x="{cx-38}" y="{cy-46}" width="76" height="92" rx="22" {P}/>'
        f'<path d="M{cx-20},{cy-36} L{cx-20},{cy+34} M{cx},{cy-40} L{cx},{cy+36} M{cx+20},{cy-36} L{cx+20},{cy+34}" {THIN}/>'
        f'<circle cx="{cx-37}" cy="{cy-3}" r="15" {P}/>'                         # thumb nub
        f'</g>')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{VIEW[0]} {VIEW[1]} {VIEW[2]} {VIEW[3]}" '
            f'width="{VIEW[2]*RASTER}" height="{VIEW[3]*RASTER}" style="background:transparent">'
            f'{torso}{chest_arm}{raised}{head}{mitten}</svg>')


def raster(svg, out, w, h):
    html = tempfile.mktemp(suffix=".html")
    open(html, "w").write(f"<!doctype html><html><body style='margin:0'>{svg}</body></html>")
    subprocess.run([SHELL, "--headless", "--no-sandbox", "--disable-gpu",
                    f"--screenshot={out}", f"--window-size={w},{h}",
                    "--default-background-color=00000000", "--hide-scrollbars",
                    f"file://{html}"], check=True, capture_output=True)
    os.remove(html)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--raw", required=True)
    ap.add_argument("--at", type=float, default=5.2666)
    ap.add_argument("--fonts", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--contact", default=None, help="contact override 'x,y' thumb px")
    ap.add_argument("--scale", type=float, default=K)
    ap.add_argument("--textsize", type=int, default=198)
    ap.add_argument("--name", default="thumb-first-act")
    A = ap.parse_args()
    os.makedirs(A.out, exist_ok=True)
    palm = tuple(int(v) for v in A.contact.split(",")) if A.contact else PALM
    k = A.scale

    tmp = tempfile.mktemp(suffix=".png")
    subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-ss", f"{A.at:.4f}", "-i", A.raw,
                    "-frames:v", "1", tmp], check=True)
    plate = Image.open(tmp).convert("RGB"); os.remove(tmp)
    assert plate.size == (3840, 2160), plate.size
    plate = (plate.resize((W * S, H * S), Image.LANCZOS)
                  .filter(ImageFilter.UnsharpMask(radius=1.2, percent=55))).convert("RGBA")

    # title first, robot in front of it (poster layering)
    txt = Image.new("RGBA", plate.size, (0, 0, 0, 0))
    td = ImageDraw.Draw(txt)
    f = ImageFont.truetype(A.fonts, A.textsize * S)
    f.set_variation_by_axes([900])
    for i, (word, col) in enumerate([("FIRST", PAPER), ("ACT", ACCENT)]):
        bb = td.textbbox((0, 0), word, font=f)
        x = 2 * 1252 - (bb[2] - bb[0])
        y = 2 * (10 + i * 152) - bb[1]
        for ox, oy in [(12, 12), (16, 16)]:
            td.text((x + ox, y + oy), word, font=f, fill=(20, 17, 14, 155))
        td.text((x, y), word, font=f, fill=col)
    plate = Image.alpha_composite(plate, txt)

    png = tempfile.mktemp(suffix=".png")
    raster(robot_svg(), png, VIEW[2] * RASTER, VIEW[3] * RASTER)
    rob = Image.open(png).convert("RGBA"); os.remove(png)
    rob = rob.resize((int(VIEW[2] * k), int(VIEW[3] * k)), Image.LANCZOS)
    # contact inside the resized robot image, in CANVAS (2x) px: the robot image
    # is k px per local unit, the canvas is 2 px per thumb px
    # contact inside the resized robot image is (CONTACT-VIEW)*k px (the image
    # is k px per local unit); the CANVAS is 2 px per thumb px
    c0x, c0y = (CONTACT[0] - VIEW[0]) * k, (CONTACT[1] - VIEW[1]) * k
    rx, ry = int(2 * palm[0] - c0x), int(2 * palm[1] - c0y)

    sh = Image.new("RGBA", plate.size, (0, 0, 0, 0))
    sh.paste(rob, (rx + 22, ry + 28))
    plate = Image.alpha_composite(plate, sh.filter(ImageFilter.GaussianBlur(26)))
    plate.alpha_composite(rob, (rx, ry))

    # spark ON TOP at the contact: short accent rays fanning up-left onto his
    # palm skin (left of the mitten edge) plus a paper flash dot
    d = ImageDraw.Draw(plate)
    sx, sy = 2 * (palm[0] - 32 * k), 2 * (palm[1] - 6 * k)   # hug the mitten edge: reviewer nit, spark read detached ~40px left of contact
    for ang, ln in [(150, 56), (178, 70), (206, 58), (124, 42), (232, 46)]:
        d.line([(sx, sy), (sx + ln * math.cos(math.radians(ang)), sy - ln * math.sin(math.radians(ang)))],
               fill=(232, 84, 47, 245), width=9)
    d.ellipse((sx - 9, sy - 9, sx + 9, sy + 9), fill=(247, 245, 241, 255))

    out = plate.convert("RGB").resize((W, H), Image.LANCZOS)
    p = os.path.join(A.out, f"{A.name}.png")
    out.save(p)
    out.resize((360, 203), Image.LANCZOS).save(os.path.join(A.out, f"{A.name}-feed-360.png"))
    print("wrote", p)


if __name__ == "__main__":
    main()
