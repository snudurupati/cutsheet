#!/usr/bin/env python3
"""Crop the graphic card region out of 4K review frames.
Head parts: card column canvas x1420-1880 -> 4K x2840-3760.
Usage: crop_card.py <in.png> <out.png> <x0> <y0> <x1> <y1>   (4K coords)
"""
import sys
from PIL import Image
inp, outp = sys.argv[1], sys.argv[2]
x0,y0,x1,y1 = map(int, sys.argv[3:7])
im = Image.open(inp).convert('RGB')
im.crop((x0,y0,x1,y1)).save(outp)
print(outp)
