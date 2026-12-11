#!/usr/bin/env python3
"""Generate inset-mask.png and inset-border.png for demo_scene.py.

No generator existed (2.5's PNGs were hand-made once with no record). Shapes are
derived from style.json graphics.pip.demoInset at 2x delivery scale, so a style
change regenerates them instead of drifting against them:
  mask   L mode, WxW, white rounded rect (radius = 2*style radius) on black;
         demo_scene multiplies a grey envelope into its alpha.
  border RGBA, WxW, a ring stroke of $rule at alpha 235 exactly as 2.5 shipped
         (measured: 2px at 960, rows 1-2 and 957-958), so the composited inset
         keeps the same edge as the signed-off sibling job.
"""
import json
from PIL import Image, ImageDraw

style = json.load(open("../../../styles/editorial/style.json"))
pip = style["graphics"]["pip"]["demoInset"]
# brand tokens: read the JSON block of brand.md (colour tokens rule)
import re
txt = open("../../../brand.md").read()
m = re.search(r"```json\n(.*?)```", txt, re.S)
TOK = json.loads(m.group(1))

W = pip["width"] * 2          # delivery px
R = pip["radius"] * 2
rule = TOK["colors"]["rule"].lstrip("#")
rgb = tuple(int(rule[i:i + 2], 16) for i in (0, 2, 4))

mask = Image.new("L", (W, W), 0)
d = ImageDraw.Draw(mask)
d.rounded_rectangle([0, 0, W - 1, W - 1], radius=R, fill=255)
mask.save("inset-mask.png")

border = Image.new("RGBA", (W, W), (0, 0, 0, 0))
d = ImageDraw.Draw(border)
d.rounded_rectangle([1, 1, W - 2, W - 2], radius=R - 1, outline=rgb + (235,), width=2)
border.save("inset-border.png")
print(f"wrote inset-mask.png inset-border.png {W}x{W} radius {R} ring ${rule}@235")
