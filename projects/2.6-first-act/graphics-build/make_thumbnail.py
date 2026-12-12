#!/usr/bin/env python3
r"""The 2.6-first-act thumbnail (1280x720). Brief 2026-12-11, revision 4.

  v4 (2026-12-11): "i made Gemini build the thumbnail for me, but i want my
  local sovereign AI to build it, so see if you can mimic the attached" +
  "here's the raw frame for you to work on". The human-supplied still
  refs/handoff-frame.webp IS the keeper plate (default --plate mode): no
  frame search, no re-grade beyond the light sharpen. Mimic targets, measured
  on refs/gemini-thumb-reference.jpg: robot on the RIGHT reaching LEFT, its
  open gripper meeting the PALM SIDE of his raised pinky edge in open air
  (v3 was rejected: robot at his ear read as "drilling into my ear"), white
  wedge ticks around the contact (not accent orange), robot style = white
  outline + near-transparent fill + dark visor + drop shadow (contrast from
  the plate), legs crop at the bottom edge like the reference, ONE-LINE
  "FIRST ACT" title with yellow->ACCENT gradient, black outer stroke, white
  inner hairline. The v3 keeper (raw t=20.0, paper-fill spec robot, two-line
  copy) is reproducible with --mode v3 --raw; kept for reference, not shipped.

  - THE HUMANOID IS THE SERIES ROBOT ITSELF: this file ports the geometry of
    graphics-build/hum.mjs (the same paths the hook graphic h01 renders), not
    an improvised drawing. Revision 2 was rejected: "looks like a drum and its
    arms like a spatula". Faceless rounded visor head, neck, segmented torso
    with chest lines, pelvis, arms that bend at shoulder and elbow with
    two-finger grippers, hips, knees, two feet. Joints are outlined hubs.
    v4 mirrors the whole rig scale(-1,1) about its symmetry axis x=120 and
    restyles it (style="outline"): tubes become true capsule OUTLINES because
    the v3 double-stroke trick (solid outer + paper inner) renders as solid
    white bars when the "fill" must be translucent (v4 self-review).
  - Contact is IK-solved, never eyeballed: hum_reach (hum.mjs port, tol 3,
    refuses to render on miss) solves the pose from TARGET4; main() then
    anchors the SLOVED fingertip onto TIP. The --mark crosshair render is the
    verification artifact; a verifier pass on the marked + clean + feed-size
    renders precedes delivery (a v3 verifier PASS still failed the human's
    gestalt check, so show the human the image too).
  - Compositing: plate -> title -> drop shadow (the robot ALPHA as a black
    silhouette; v3 blurred the robot's own white pixels and glowed on the
    bright wall) -> spark UNDER the robot -> robot. Spark over the hand fused
    the C-fingers into a paw blob (verifier FAIL 2026-12-11); under the robot
    they stay visible.

  python3 make_thumbnail.py --plate ../assets/thumbnail/refs/handoff-frame.webp \
      --fonts ../../../assets/fonts/satoshi/Satoshi-Variable.ttf --out ../assets/thumbnail
  (v3: --mode v3 --raw ../raw/Camera-2026-12-08\ 12-34-56.mov)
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

# --- v4 (2026-12-11, "mimic the Gemini comp"): human-supplied plate, robot on
# the RIGHT reaching LEFT to his extended open palm, one-line gradient title.
# Plate measurements (skin mask on the 16:9 center crop, thumb px at 1280x720):
# raised hand fingertips ~(815, 268), palm right (pinky) edge ~(844, 345);
# lamp bulb ~(1096, 396). TIP is the palm's right edge: the gripper meets the
# palm face in open air right of his face (human: contact must not read as
# "drilling into my ear", so nothing sits near the ear).
# v4 solves a natural pose directly in hum user units (source space, then the
# rig renders scale(-1,1) about x=120, so the source-right reach reads as the
# robot's LEFT arm reaching to the viewer's left); main() anchors the SLOVED
# fingertip onto TIP, so TARGET4 controls the pose and TIP the placement.
# reference contact (measured on refs/gemini-thumb-reference.jpg): the robot
# hand overlaps the PALM SIDE of his pinky edge (ref x~1700/2630 -> 828 thumb),
# not the pinky tip: hand meeting palm, ticks fanning up and left of contact.
TIP4 = (824, 352)         # contact point, thumb px
TARGET4 = (326, 159)      # hand target, hum user units: 158 of max 175 units
                          # from the shoulder, out to the side at shoulder
                          # height, like the reference
K4 = 2.25                 # canvas px per hum unit -> robot ~620 thumb px tall:
                          # head top y~161 (22%, reference ~17%), feet ~715,
                          # cropped below the bottom edge like the reference
VIEW4 = (-115, -15, 335, 545)   # rendered coords: solved fingertip -86 to
                                # hanging-arm fingers ~194; head 6 to feet 504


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


def robot_svg(target_local, mirror=False, style="spec"):
    """The hum.mjs humanoid, static h01-family pose: feet planted, head tilted
    toward the raised hand, one arm solved by hum_reach onto the palm, the
    other resting. target_local is the fingertip target in hum user units
    (SOURCE space when mirror=True: the rig renders scale(-1,1) about x=120,
    so the source-right arm reads as reaching to the viewer's left).
    style="spec" is the v3 paper-fill/ink-outline robot; style="outline" is
    the v4 mimic of the human-approved Gemini comp: white outline, near-
    transparent fill so the lamp glow shows through, dark visor.
    Returns (svg, fingertip_local in SOURCE space) so the caller can align it."""
    if style == "outline":
        FILL = "rgba(247,245,241,0.16)"
        HUBF = "rgba(247,245,241,0.95)"   # reference: hubs read as solid discs
        STROKE, VISOR = "#F7F5F1", "rgba(20,17,14,0.72)"
        sw = 8.0
    else:
        FILL = HUBF = PAPER
        STROKE, VISOR = INK, INK
        sw = 6.0
    P = f'fill="{FILL}" stroke="{STROKE}" stroke-width="{sw}" stroke-linejoin="round"'
    def s(w=sw):
        return (f'fill="none" stroke="{STROKE}" stroke-width="{w}" '
                f'stroke-linecap="round" stroke-linejoin="round"')
    OUTLINE = style == "outline"
    def tube(p1, p2, outer, inner):
        line = f'M{p1[0]:.1f},{p1[1]:.1f} L{p2[0]:.1f},{p2[1]:.1f}'
        if OUTLINE:
            # true capsule OUTLINE (translucent body + opaque rim). The v3
            # double stroke (solid outer + wash inner) renders the arm and leg
            # tubes as solid white bars over a bright plate: the inner wash
            # cannot erase the opaque outer stroke (v4 review 2026-12-11).
            dx, dy = p2[0] - p1[0], p2[1] - p1[1]
            L = math.hypot(dx, dy)
            r = outer / 2
            nx, ny = -dy / L * r, dx / L * r
            return (f'<path d="M{p1[0]+nx:.2f},{p1[1]+ny:.2f} L{p2[0]+nx:.2f},{p2[1]+ny:.2f} '
                    f'A{r:.2f},{r:.2f} 0 0 1 {p2[0]-nx:.2f},{p2[1]-ny:.2f} '
                    f'L{p1[0]-nx:.2f},{p1[1]-ny:.2f} '
                    f'A{r:.2f},{r:.2f} 0 0 1 {p1[0]+nx:.2f},{p1[1]+ny:.2f} Z" '
                    f'fill="{FILL}" stroke="{STROKE}" stroke-width="{sw}" stroke-linejoin="round"/>')
        return (f'<path d="{line}" {s(outer)} stroke="{STROKE}"/>'
                f'<path d="{line}" fill="none" stroke="{FILL}" stroke-width="{inner}" stroke-linecap="round"/>')
    def hub(c, r):
        return f'<circle cx="{c[0]:.1f}" cy="{c[1]:.1f}" r="{r}" fill="{HUBF}" stroke="{STROKE}" stroke-width="{sw}"/>'
    def finger(W0, dx1, dx2, dx3):
        # verbatim hum.mjs gripper finger: open C curve, no fill
        return (f'<path d="M{W0[0]},{W0[1]} C{W0[0]+dx1},{W0[1]+6} '
                f'{W0[0]+dx2},{W0[1]+16} {W0[0]+dx3},{W0[1]+22}" {s()}/>')

    # The reaching arm is always the SOURCE right arm (it extends to +x in
    # source space); under mirror=True it reads as the robot's left arm
    # reaching to the viewer's left. The other arm hangs relaxed.
    aX, bX = hum_reach("R", target_local, prefer=(60, -80))
    tip_local = hum_hand("R", aX, bX)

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
    armL, armR = arm("L", -4, 10), arm("R", aX, bX)

    def leg(kk):
        Hp, Kn, An = HUM["hip"][kk], HUM["knee"][kk], HUM["ankle"][kk]
        toe = -1 if kk == "L" else 1
        return (tube(Hp, Kn, sw * 3.6, sw * 2)
                + tube(Kn, An, sw * 3.2, sw * 1.6) + hub(Kn, sw * 2.2)
                + f'<path d="M{An[0]-12+toe*4},{An[1]+4} L{An[0]+12+toe*10},{An[1]+4} '
                  f'C{An[0]+16+toe*10},{An[1]+4} {An[0]+16+toe*10},{An[1]+16} {An[0]+10+toe*10},{An[1]+16} '
                  f'L{An[0]-12+toe*4},{An[1]+16} Z" fill="{FILL}" stroke="{STROKE}" stroke-width="{sw}" stroke-linejoin="round"/>')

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
        f'C102,80 90,74 90,62 Z" fill="{VISOR}" stroke="{STROKE}" stroke-width="{sw*0.8}"/>'
        f'<path d="M100,38 C108,33 122,32 132,34" fill="none" stroke="{PAPER}" stroke-width="{sw}" '
        f'stroke-linecap="round" opacity="0.8"/></g>')

    body = f'{leg("L")}{leg("R")}{torso}{head}{armL}{armR}'
    if mirror:
        # scale(-1,1) about x=120 (the rig is symmetric about it): the solved
        # R arm reads as the robot's left arm reaching to the viewer's left.
        # tip_local stays reported in SOURCE space; the caller maps x -> 240-x.
        body = f'<g transform="scale(-1,1) translate(-240,0)">{body}</g>'
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{VIEW[0]} {VIEW[1]} {VIEW[2]} {VIEW[3]}" '
           f'width="{VIEW[2]*RASTER}" height="{VIEW[3]*RASTER}" style="background:transparent">'
           f'{body}</svg>')
    return svg, tip_local


def raster(svg, out, w, h):
    html = tempfile.mktemp(suffix=".html")
    open(html, "w").write(f"<!doctype html><html><body style='margin:0'>{svg}</body></html>")
    subprocess.run([SHELL, "--headless", "--no-sandbox", "--disable-gpu",
                    f"--screenshot={out}", f"--window-size={w},{h}",
                    "--default-background-color=00000000", "--hide-scrollbars",
                    f"file://{html}"], check=True, capture_output=True)
    os.remove(html)


def gradient_title(text, fonts, size, cx, top, max_w=None):
    """One-line gradient title (v4, mimicking the reference): yellow->ACCENT
    vertical gradient, thick black outer stroke, thin white inner hairline,
    soft drop shadow. cx/top are canvas px (title horizontally centered at cx,
    cap top at top). size auto-fits down to max_w. Returns a full-canvas RGBA
    layer."""
    if max_w is None:
        max_w = int(0.88 * W * S)
    while True:
        f = ImageFont.truetype(fonts, size)
        f.set_variation_by_axes([900])
        bb = ImageDraw.Draw(Image.new("L", (8, 8))).textbbox((0, 0), text, font=f)
        if bb[2] - bb[0] <= max_w or size < 24:
            break
        size = int(size * max_w / (bb[2] - bb[0])) - 1
    w0, h0 = bb[2] - bb[0], bb[3] - bb[1]
    x, y = cx - w0 // 2 - bb[0], top - bb[1]
    lay = Image.new("RGBA", (W * S, H * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for ox, oy in [(10, 12), (14, 16)]:
        d.text((x + ox, y + oy), text, font=f, fill=(10, 8, 6, 150))
    d.text((x, y), text, font=f, stroke_width=16, stroke_fill=(8, 6, 4, 255),
           fill=(8, 6, 4, 255))
    d.text((x, y), text, font=f, stroke_width=4, stroke_fill=(255, 255, 255, 255),
           fill=(255, 255, 255, 255))
    # glyph mask, then fill it with a vertical yellow->ACCENT gradient
    mask = Image.new("L", lay.size, 0)
    ImageDraw.Draw(mask).text((x, y), text, font=f, fill=255)
    g = Image.new("RGB", lay.size, (0, 0, 0))
    top_c, bot_c = (255, 210, 63), (232, 84, 47)
    y0, y1 = y + bb[1], y + bb[1] + h0
    for yy in range(max(y0, 0), min(y1, lay.size[1])):
        t = (yy - y0) / max(1, h0 - 1)
        col = tuple(int(a + (b - a) * t) for a, b in zip(top_c, bot_c))
        ImageDraw.Draw(g).line([(0, yy), (lay.size[0], yy)], fill=col)
    grad = g.convert("RGBA")
    grad.putalpha(mask)
    return Image.alpha_composite(lay, grad)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--raw", default=None, help="source video; frame extracted at --at")
    ap.add_argument("--plate", default=None, help="human-supplied still plate (png/jpg/webp)")
    ap.add_argument("--at", type=float, default=20.0)
    ap.add_argument("--fonts", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--mode", choices=["v3", "v4"], default="v4")
    ap.add_argument("--tip", default=None, help="contact point override 'x,y' thumb px")
    ap.add_argument("--body", default=None, help="hum (0,0) placement override 'x,y' thumb px")
    ap.add_argument("--scale", type=float, default=None)
    ap.add_argument("--textsize", type=int, default=186)
    ap.add_argument("--name", default="thumb-first-act")
    ap.add_argument("--mark", action="store_true", help="draw a verification crosshair at the tip")
    A = ap.parse_args()
    if bool(A.raw) == bool(A.plate):
        raise SystemExit("give exactly one of --raw (video frame) or --plate (still)")
    os.makedirs(A.out, exist_ok=True)
    v4 = A.mode == "v4"
    tip = tuple(int(v) for v in A.tip.split(",")) if A.tip else (TIP4 if v4 else TIP)
    k = A.scale if A.scale else (K4 if v4 else K)
    view = VIEW4 if v4 else VIEW

    tmp = None
    if A.plate:
        plate = Image.open(A.plate).convert("RGB")
        assert min(plate.size) >= H, f"plate too small: {plate.size}"
        cw, ch = plate.size
        tw = int(ch * 16 / 9)
        if tw > cw:
            tw, ch, (cw, ch) = cw, int(cw * 9 / 16), (cw, ch)
        ox0 = (plate.size[0] - tw) // 2
        plate = plate.crop((ox0, 0, ox0 + tw, ch))
    else:
        tmp = tempfile.mktemp(suffix=".png")
        subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-ss", f"{A.at:.4f}", "-i", A.raw,
                        "-frames:v", "1", tmp], check=True)
        plate = Image.open(tmp).convert("RGB"); os.remove(tmp)
        assert plate.size == (3840, 2160), plate.size
    plate = (plate.resize((W * S, H * S), Image.LANCZOS)
                  .filter(ImageFilter.UnsharpMask(radius=1.2, percent=55))).convert("RGBA")

    if v4:
        plate = Image.alpha_composite(
            plate, gradient_title("FIRST ACT", A.fonts, A.textsize * S,
                                  (W * S) // 2, int(0.02 * H * S)))
    else:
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

    # v4 solves a NATURAL pose: the IK target is a pose in hum user units
    # (TARGET4: 158 of 175 units from the shoulder, out to the side at
    # shoulder height, like the reference) and the paste anchors the SLOVED
    # fingertip onto TIP. v3 kept the old model: the IK target is derived from
    # where the body sits relative to the tip.
    if v4:
        target_local = TARGET4
    else:
        body = tuple(int(v) for v in A.body.split(",")) if A.body else BODY
        target_local = (2 * (tip[0] - body[0]) / k, 2 * (tip[1] - body[1]) / k)
    svg, tip_local = robot_svg(target_local, mirror=v4,
                               style="outline" if v4 else "spec")
    png = tempfile.mktemp(suffix=".png")
    raster(svg, png, view[2] * RASTER, view[3] * RASTER)
    rob = Image.open(png).convert("RGBA"); os.remove(png)
    rob = rob.resize((int(view[2] * k), int(view[3] * k)), Image.LANCZOS)
    # image top-left is user (VIEW[0],VIEW[1]); thumb px per user unit is k/2.
    # Paste so the SLOVED fingertip tip_local lands exactly on `tip`. Under
    # mirror the rendered rig is scale(-1,1) about x=120: tip x -> 240 - x.
    mtip = (240 - tip_local[0], tip_local[1]) if v4 else tuple(tip_local)
    ox = tip[0] - (mtip[0] - view[0]) * k / 2
    oy = tip[1] - (mtip[1] - view[1]) * k / 2
    rx, ry = int(2 * ox), int(2 * oy)

    # drop shadow = the robot's ALPHA as a black silhouette. Pasting the robot
    # itself and blurring (v3) blurred its white pixels: on a bright wall it
    # read as a white glow, not a shadow (v4 review 2026-12-11).
    sh = Image.new("RGBA", plate.size, (0, 0, 0, 0))
    blk = Image.new("RGBA", rob.size, (10, 8, 6, 255))
    blk.putalpha(rob.split()[3])
    sh.paste(blk, (rx + 22, ry + 28))
    plate = Image.alpha_composite(plate, sh.filter(ImageFilter.GaussianBlur(26)))

    # spark UNDER the robot: the spec gripper fingers read on top of it, rays
    # peeking out around the fingertips (a spark over the hand fused the two
    # C-fingers into one blob and read as a paw, verifier FAIL 2026-12-11)
    d = ImageDraw.Draw(plate)
    sx, sy = 2 * tip[0], 2 * tip[1]
    if v4:
        # reference look: white wedge ticks around the contact, not orange
        for ang, ln in [(105, 58), (135, 74), (168, 62), (198, 70), (228, 52), (258, 46)]:
            d.line([(sx, sy), (sx + ln * math.cos(math.radians(ang)), sy - ln * math.sin(math.radians(ang)))],
                   fill=(247, 245, 241, 235), width=10)
    else:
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
