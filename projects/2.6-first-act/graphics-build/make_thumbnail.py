#!/usr/bin/env python3
r"""The 2.6-first-act thumbnail (1280x720). Brief 2026-12-11, revision 3.

  - The KEEPER FRAME IS HUMAN-CHOSEN: raw t=20.0 ("raw clip at 0:20 ts is the
    right frame"). Do not search for another one.
  - THE HUMANOID IS THE SERIES ROBOT ITSELF: this file ports the geometry of
    graphics-build/hum.mjs (the same paths the hook graphic h01 renders), not
    an improvised drawing. Revision 2 was rejected: "looks like a drum and its
    arms like a spatula". Faceless rounded visor head, neck, segmented torso
    with chest lines, pelvis, arms that bend at shoulder and elbow with
    two-finger grippers, hips, knees, two feet. Joints are outlined hubs.
  - FULL LENGTH, NOT A BUST (human, 2026-12-11: "bust doesnt need to be
    cropped, use full length if it fits and can reach arm for hi5"). Both feet
    are planted on the bottom edge. The right arm (viewer-right, toward the
    man) reaches his raised palm with a real IK solve (humReach ported from
    hum.mjs): shoulder and elbow rotations chosen by search so the open
    gripper's fingertips land on the measured palm point. The spark draws
    UNDER the robot so the spec C-fingers stay visible on top of it.
  - Colours follow the plate (brand rule): paper #F7F5F1 fill, ink outlines,
    ink visor with the paper glint, exactly the hook's fill/visor swap
    inverted for a light plate. Accent lives in the copy and the spark.
  - Contact geometry: TIP is the fingertip target in thumb px, measured on a
    50px grid over the native frame (the CENTER of his raised palm, the
    palm-to-palm contact point). The robot is placed so the SLOVED fingertip
    (not a guess) lands on TIP; a crosshair render verifies it before delivery.
  - Compositing: plate -> text -> drop shadow -> spark -> robot (spark under
    the robot so the C-fingers stay visible over it).
  - Copy: FIRST / ACT, Satoshi 900, right-aligned in the top band.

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

# hum.mjs HUM rig, verbatim (SVG's own 240x520 user space)
HUM = {
    "shoulder": {"L": [72, 134], "R": [168, 134]},
    "elbow":    {"L": [60, 214], "R": [180, 214]},
    "wrist":    {"L": [56, 288], "R": [184, 288]},
    "hip":      {"L": [102, 286], "R": [138, 286]},
    "knee":     {"L": [100, 390], "R": [140, 390]},
    "ankle":    {"L": [100, 488], "R": [140, 488]},
}

# placement, thumb px. Measured on the t=20.0 frame: raised palm spans x 213-263,
# y 317-443; fingertip target = its right edge. The body sits right of his chin
# (chin bottom ~y 335 at x 375-470) and in front of the dark shirt.
TIP = (267, 367)          # CONTACT, the high-five point: the flat CENTER of his
                          # raised palm (native ~(800,1100); fingertips are higher
                          # at (800,780) but palm-to-palm is the correct contact)
BODY = (-45, 108)         # hum user-space (0,0), thumb px. Chosen so the right
                          # shoulder sits exactly within arm reach of the palm
                          # (168 of 175 units: near full extension) and the feet
                          # plant on the bottom frame edge
K = 2.3                   # CANVAS px per hum user unit (thumb px per unit = K/2)
VIEW = (-40, -20, 320, 545)
RASTER = 3


def _rot(p, o, deg):
    r = deg * math.pi / 180
    x, y = p[0] - o[0], p[1] - o[1]
    return [o[0] + x * math.cos(r) - y * math.sin(r),
            o[1] + x * math.sin(r) + y * math.cos(r)]


def hum_hand(k, a, b):
    """Fingertip position for a pose, verbatim port of hum.mjs humHand."""
    S_, E_, W_ = HUM["shoulder"][k], HUM["elbow"][k], HUM["wrist"][k]
    tip = [W_[0], W_[1] + 22]
    E2 = _rot(E_, S_, a)
    T1 = _rot(tip, S_, a)
    return _rot(T1, E2, b)


def hum_reach(k, target, prefer=(0, 0), tol=3):
    """IK by search, verbatim port of hum.mjs humReach (a,b degrees)."""
    best = None
    for a in range(-170, 171):
        for b in range(-150, 151):
            x, y = hum_hand(k, a, b)
            e = math.hypot(x - target[0], y - target[1])
            cost = (1000 + e if e > tol else e) + 0.01 * (abs(a - prefer[0]) + abs(b - prefer[1]))
            if best is None or cost < best[0]:
                best = (cost, a, b, e)
    if best[3] > tol:
        raise SystemExit(f"humReach {k}: {target} out of reach (miss {best[3]:.1f})")
    return best[1], best[2]


def robot_svg(target_local):
    """The hum.mjs humanoid, static h01-family pose: feet planted, head tilted
    toward the raised hand, left arm solved by hum_reach onto the palm, right
    arm resting. target_local is the fingertip target in hum user units.
    Returns (svg, fingertip_local) so the caller can align it."""
    sw = 6.0
    P = f'fill="{PAPER}" stroke="{INK}" stroke-width="{sw}" stroke-linejoin="round"'
    def s(w=sw):
        return (f'fill="none" stroke="{INK}" stroke-width="{w}" '
                f'stroke-linecap="round" stroke-linejoin="round"')
    def tube(p1, p2, outer, inner):
        line = f'M{p1[0]:.1f},{p1[1]:.1f} L{p2[0]:.1f},{p2[1]:.1f}'
        return (f'<path d="{line}" {s(outer)} stroke="{INK}"/>'
                f'<path d="{line}" fill="none" stroke="{PAPER}" stroke-width="{inner}" stroke-linecap="round"/>')
    def hub(c, r):
        return f'<circle cx="{c[0]:.1f}" cy="{c[1]:.1f}" r="{r}" fill="{PAPER}" stroke="{INK}" stroke-width="{sw}"/>'
    def finger(W0, dx1, dx2, dx3):
        # verbatim hum.mjs gripper finger: open C curve, no fill
        return (f'<path d="M{W0[0]},{W0[1]} C{W0[0]+dx1},{W0[1]+6} '
                f'{W0[0]+dx2},{W0[1]+16} {W0[0]+dx3},{W0[1]+22}" {s()}/>')

    # RIGHT arm reaches (the palm sits on the robot's right side: a natural open
    # reach, not across the chest), left arm hangs relaxed. Head tilts toward him.
    aR, bR = hum_reach("R", target_local, prefer=(60, -80))
    S_, E_, W_ = HUM["shoulder"]["R"], HUM["elbow"]["R"], HUM["wrist"]["R"]
    tip_local = hum_hand("R", aR, bR)

    # arms posed with the same two nested rotations GSAP applies in humArm
    def arm(kk, a, b, grip=True):
        S0, E0, W0 = HUM["shoulder"][kk], HUM["elbow"][kk], HUM["wrist"][kk]
        return (f'<g transform="rotate({a} {S0[0]} {S0[1]})">'
                + tube(S0, E0, sw * 3.2, sw * 1.6) + hub(S0, sw * 2.4)
                + f'<g transform="rotate({b} {E0[0]} {E0[1]})">'
                + tube(E0, W0, sw * 2.8, sw * 1.2) + hub(E0, sw * 2)
                + (f'<g id="grip{kk}">'
                   + finger(W0, -9, -10, -5) + finger(W0, 9, 10, 5)
                   + '</g>' if grip else '')
                + '</g></g>')
    SL_, EL_, WL_ = HUM["shoulder"]["L"], HUM["elbow"]["L"], HUM["wrist"]["L"]
    armL = arm("L", -4, 10)
    armR = arm("R", aR, bR)

    def leg(kk):
        Hp, Kn, An = HUM["hip"][kk], HUM["knee"][kk], HUM["ankle"][kk]
        toe = -1 if kk == "L" else 1
        return (tube(Hp, Kn, sw * 3.6, sw * 2)
                + tube(Kn, An, sw * 3.2, sw * 1.6) + hub(Kn, sw * 2.2)
                + f'<path d="M{An[0]-12+toe*4},{An[1]+4} L{An[0]+12+toe*10},{An[1]+4} '
                  f'C{An[0]+16+toe*10},{An[1]+4} {An[0]+16+toe*10},{An[1]+16} {An[0]+10+toe*10},{An[1]+16} '
                  f'L{An[0]-12+toe*4},{An[1]+16} Z" fill="{PAPER}" stroke="{INK}" stroke-width="{sw}" stroke-linejoin="round"/>')

    torso = (
        f'<path d="M110,104 L110,118 M130,104 L130,118" {s()}/>'
        f'<path d="M70,124 C70,118 76,116 84,116 L156,116 C164,116 170,118 170,124 L162,200 '
        f'C160,214 152,222 140,226 L100,226 C88,222 80,214 78,200 Z" {P}/>'
        f'<path d="M92,158 C108,164 132,164 148,158 M96,186 C110,191 130,191 144,186" {s(sw*0.8)}/>'
        f'<path d="M100,226 L98,250 M140,226 L142,250" {s()}/>'
        f'<path d="M94,250 L146,250 C152,250 154,254 152,262 L146,286 L94,286 L88,262 '
        f'C86,254 88,250 94,250 Z" {P}/>')
    head = (
        f'<g transform="rotate(6 120 104)">'
        f'<path d="M120,6 C146,6 160,24 160,50 L160,74 C160,94 146,104 120,104 C94,104 80,94 80,74 '
        f'L80,50 C80,24 94,6 120,6 Z" {P}/>'
        f'<path d="M90,40 C90,30 102,26 120,26 C138,26 150,30 150,40 L150,62 C150,74 138,80 120,80 '
        f'C102,80 90,74 90,62 Z" fill="{INK}" stroke="{INK}" stroke-width="{sw*0.8}"/>'
        f'<path d="M100,38 C108,33 122,32 132,34" fill="none" stroke="{PAPER}" stroke-width="{sw}" '
        f'stroke-linecap="round" opacity="0.8"/></g>')

    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{VIEW[0]} {VIEW[1]} {VIEW[2]} {VIEW[3]}" '
           f'width="{VIEW[2]*RASTER}" height="{VIEW[3]*RASTER}" style="background:transparent">'
           f'{leg("L")}{leg("R")}{torso}{head}{armL}{armR}</svg>')
    return svg, tip_local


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
    ap.add_argument("--at", type=float, default=20.0)
    ap.add_argument("--fonts", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--tip", default=None, help="fingertip target override 'x,y' thumb px")
    ap.add_argument("--body", default=None, help="hum (0,0) placement override 'x,y' thumb px")
    ap.add_argument("--scale", type=float, default=K)
    ap.add_argument("--textsize", type=int, default=186)
    ap.add_argument("--name", default="thumb-first-act")
    ap.add_argument("--mark", action="store_true", help="draw a verification crosshair at the tip")
    A = ap.parse_args()
    os.makedirs(A.out, exist_ok=True)
    tip = tuple(int(v) for v in A.tip.split(",")) if A.tip else TIP
    body = tuple(int(v) for v in A.body.split(",")) if A.body else BODY
    k = A.scale

    tmp = tempfile.mktemp(suffix=".png")
    subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-ss", f"{A.at:.4f}", "-i", A.raw,
                    "-frames:v", "1", tmp], check=True)
    plate = Image.open(tmp).convert("RGB"); os.remove(tmp)
    assert plate.size == (3840, 2160), plate.size
    plate = (plate.resize((W * S, H * S), Image.LANCZOS)
                  .filter(ImageFilter.UnsharpMask(radius=1.2, percent=55))).convert("RGBA")

    txt = Image.new("RGBA", plate.size, (0, 0, 0, 0))
    td = ImageDraw.Draw(txt)
    f = ImageFont.truetype(A.fonts, A.textsize * S)
    f.set_variation_by_axes([900])
    for i, (word, col) in enumerate([("FIRST", PAPER), ("ACT", ACCENT)]):
        bb = td.textbbox((0, 0), word, font=f)
        x = 2 * 1252 - (bb[2] - bb[0])
        y = 2 * (14 + i * 148) - bb[1]
        for ox, oy in [(10, 10), (14, 14)]:
            td.text((x + ox, y + oy), word, font=f, fill=(20, 17, 14, 155))
        td.text((x, y), word, font=f, fill=col)
    plate = Image.alpha_composite(plate, txt)

    # thumb px per user unit is k/2 (the canvas is 2 px per thumb px); the IK
    # target is body->tip in USER units so the solve sees the real distance
    target_local = (2 * (tip[0] - body[0]) / k, 2 * (tip[1] - body[1]) / k)
    svg, tip_local = robot_svg(target_local)
    png = tempfile.mktemp(suffix=".png")
    raster(svg, png, VIEW[2] * RASTER, VIEW[3] * RASTER)
    rob = Image.open(png).convert("RGBA"); os.remove(png)
    rob = rob.resize((int(VIEW[2] * k), int(VIEW[3] * k)), Image.LANCZOS)
    # image top-left is user (VIEW[0],VIEW[1]); thumb px per user unit is k/2.
    # Paste so the SLOVED fingertip tip_local lands exactly on `tip`.
    ox = tip[0] - (tip_local[0] - VIEW[0]) * k / 2
    oy = tip[1] - (tip_local[1] - VIEW[1]) * k / 2
    rx, ry = int(2 * ox), int(2 * oy)

    sh = Image.new("RGBA", plate.size, (0, 0, 0, 0))
    sh.paste(rob, (rx + 22, ry + 28))
    plate = Image.alpha_composite(plate, sh.filter(ImageFilter.GaussianBlur(26)))

    # spark UNDER the robot: the spec gripper fingers read on top of it, rays
    # peeking out around the fingertips (a spark over the hand fused the two
    # C-fingers into one blob and read as a paw, verifier FAIL 2026-12-11)
    d = ImageDraw.Draw(plate)
    sx, sy = 2 * tip[0], 2 * tip[1]
    # rays sized so ~8px of them survive the 360px feed downscale (verifier:
    # the previous size sat at the visibility floor, 7x10px total)
    for ang, ln in [(150, 64), (178, 82), (206, 66), (124, 48), (232, 54)]:
        d.line([(sx, sy), (sx + ln * math.cos(math.radians(ang)), sy - ln * math.sin(math.radians(ang)))],
               fill=(232, 84, 47, 245), width=11)
    plate.alpha_composite(rob, (rx, ry))
    if A.mark:
        d.line([(sx - 46, sy), (sx + 46, sy)], fill=(0, 255, 0, 255), width=4)
        d.line([(sx, sy - 46), (sx, sy + 46)], fill=(0, 255, 0, 255), width=4)

    out = plate.convert("RGB").resize((W, H), Image.LANCZOS)
    p = os.path.join(A.out, f"{A.name}.png")
    out.save(p)
    out.resize((360, 203), Image.LANCZOS).save(os.path.join(A.out, f"{A.name}-feed-360.png"))
    print("wrote", p, "| tip", tip, "| solved tip_local",
          [round(v, 1) for v in tip_local])


if __name__ == "__main__":
    main()
