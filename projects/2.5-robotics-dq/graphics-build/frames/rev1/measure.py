#!/usr/bin/env python3
"""Measurement helpers for composition review frames (4K, 3840x2160)."""
import sys
import numpy as np
from PIL import Image

def load(f):
    return np.asarray(Image.open(f).convert('RGB')).astype(int)

def accent_mask(im):
    r, g, b = im[:,:,0], im[:,:,1], im[:,:,2]
    return (r>185)&(g>40)&(g<140)&(b<100)&((r-b)>100)&((r-g)>70)

def bbox(mask):
    ys, xs = np.nonzero(mask)
    if len(xs)==0:
        return None
    return dict(x0=int(xs.min()), x1=int(xs.max()), y0=int(ys.min()), y1=int(ys.max()),
                n=int(len(xs)), cx=int(xs.mean()), cy=int(ys.mean()))

def cmd_accent(f):
    im = load(f)
    m = accent_mask(im)
    bb = bbox(m)
    print(f, 'accent:', bb)

def cmd_ink_rows(f, x0, y0, x1, y1, thresh=90):
    """Dark ink rows within a box: prints y-ranges of rows containing dark pixels."""
    im = load(f)[y0:y1, x0:x1]
    lum = im.mean(axis=2)
    dark = (lum < thresh).sum(axis=1)
    rows = np.nonzero(dark > 3)[0]
    if len(rows)==0:
        print(f'no dark rows in box {x0},{y0}-{x1},{y1}'); return
    groups=[]
    start=rows[0]; prev=rows[0]
    for r in rows[1:]:
        if r-prev>4:
            groups.append((start,prev)); start=r
        prev=r
    groups.append((start,prev))
    print(f'{x0},{y0}-{x1},{y1} thresh{thresh}: text bands (y, height):')
    for a,b in groups:
        print(f'  y {y0+a}-{y0+b}  h={b-a+1}')

def cmd_luma(f, x0, y0, x1, y1):
    im = load(f)[y0:y1, x0:x1]
    lum = im.mean(axis=2)
    print(f'{f} box {x0},{y0}-{x1},{y1}: mean {lum.mean():.1f} p5 {np.percentile(lum,5):.1f} p95 {np.percentile(lum,95):.1f} std {lum.std():.1f}')

def cmd_cols(f, x0, y0, x1, y1, thresh=90):
    """Dark ink column profile within a box (for measuring text widths / strike extents)."""
    im = load(f)[y0:y1, x0:x1]
    lum = im.mean(axis=2)
    dark = (lum < thresh).sum(axis=0)
    cols = np.nonzero(dark > 1)[0]
    if len(cols)==0:
        print('no dark cols'); return
    print(f'dark cols {x0+cols.min()} .. {x0+cols.max()} (n={len(cols)})')

if __name__=='__main__':
    cmd = sys.argv[1]
    globals()['cmd_'+cmd](*sys.argv[2:])
