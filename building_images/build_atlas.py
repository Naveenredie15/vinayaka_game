#!/usr/bin/env python3
"""
build_atlas.py — turn the 4 Act sheets into transparent atlas PNGs.

The sheets have a white background. We flood-fill the *exterior* white to
transparent starting from the border, so white clothing enclosed by dark
outlines is preserved. Output: ../game/assets/atlas/act1..act4.png

The game (js/atlas.js) then draws named sub-rectangles from these atlases.
Re-run:  poetry run python build_atlas.py
"""
import os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
SRC  = os.path.join(os.path.dirname(HERE), 'game', 'images')
OUT  = os.path.join(os.path.dirname(HERE), 'game', 'assets', 'atlas')
os.makedirs(OUT, exist_ok=True)

def to_transparent(src, dst, thresh=36):
    rgb = Image.open(src).convert('RGB')
    W, H = rgb.size
    sentinel = (255, 0, 255)
    # flood the exterior white from a ring of border seeds
    seeds = []
    for x in range(0, W, 40): seeds += [(x, 0), (x, H-1)]
    for y in range(0, H, 40): seeds += [(0, y), (W-1, y)]
    for s in seeds:
        px = rgb.getpixel(s)
        if px[0] > 235 and px[1] > 235 and px[2] > 235:
            ImageDraw.floodfill(rgb, s, sentinel, thresh=thresh)
    data = rgb.getdata()
    out = Image.new('RGBA', (W, H))
    out.putdata([(0,0,0,0) if p == sentinel else (p[0],p[1],p[2],255) for p in data])
    out.save(dst)
    # report how much became transparent (sanity)
    clear = sum(1 for p in out.getdata() if p[3] == 0)
    print(f'  {os.path.basename(dst)}: {clear*100//(W*H)}% transparent')

def main():
    for a in ['act_1','act_2','act_3','act_4']:
        src = os.path.join(SRC, a + '.png')
        dst = os.path.join(OUT, a.replace('_','') + '.png')  # act1.png ...
        if os.path.exists(src):
            to_transparent(src, dst)
        else:
            print('  MISSING', src)

if __name__ == '__main__':
    main()
