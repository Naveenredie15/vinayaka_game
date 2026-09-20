#!/usr/bin/env python3
"""
slice_assets.py — cut the two source sheets into individual game PNGs.

Input : ../game/assets/sheets/sheet1_environment.png  (1536x1024)
        ../game/assets/sheets/sheet2_characters.png   (1536x1024)
Output: individual transparent PNGs under ../game/assets/<category>/

Method
------
* Background colour is the median of a 6px border frame.
* A pixel is "foreground" if it differs from bg by > THRESH.
* Strips (rows of separated items) are split by COLUMN PROJECTION:
  columns with almost no foreground are gaps between items.
* Each item is trimmed to its content box, and the EXTERIOR background
  (flood-filled from the crop edges) is made transparent — interior
  light colours are preserved.
* Large panels (backgrounds/scenes) are cropped as whole rectangles.

Regions are expressed as pixel boxes for the 1536x1024 sheets. If you
regenerate the sheets at a different size/layout, adjust REGIONS below.
Re-run:  python3 tools/slice_assets.py
"""
import os, numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))          # building_images/
ROOT = os.path.dirname(HERE)                                # repo root
GAME_ASSETS = os.path.join(ROOT, 'game', 'assets')         # frontend consumes these
S1 = os.path.join(GAME_ASSETS, 'sheets/sheet1_environment.png')
S2 = os.path.join(GAME_ASSETS, 'sheets/sheet2_characters.png')
THRESH = 42          # bg colour distance for foreground
GAP    = 10          # min empty columns that separate two items
MINW   = 24          # ignore slivers narrower than this

def load(path):
    im = np.asarray(Image.open(path).convert('RGB')).astype(int)
    border = np.concatenate([im[:6].reshape(-1,3), im[-6:].reshape(-1,3),
                             im[:,:6].reshape(-1,3), im[:,-6:].reshape(-1,3)])
    bg = np.median(border, axis=0)
    mask = np.sqrt(((im-bg)**2).sum(2)) > THRESH
    return im, mask, bg

def col_segments(mask, x0,x1,y0,y1):
    """Return list of (cx0,cx1) foreground column runs inside the box."""
    sub = mask[y0:y1, x0:x1]
    col = sub.sum(0)
    on = col > max(2, sub.shape[0]*0.04)
    runs=[]; s=None
    for i,v in enumerate(on):
        if v and s is None: s=i
        if (not v) and s is not None: runs.append([s,i]); s=None
    if s is not None: runs.append([s,len(on)])
    # merge runs separated by < GAP
    merged=[]
    for r in runs:
        if merged and r[0]-merged[-1][1] < GAP: merged[-1][1]=r[1]
        else: merged.append(r)
    return [(x0+a, x0+b) for a,b in merged if (b-a) >= MINW]

def flood_bg_alpha(rgb, bg):
    """RGBA crop with exterior background flood-filled to transparent."""
    h,w,_ = rgb.shape
    isbg = np.sqrt(((rgb-bg)**2).sum(2)) <= THRESH
    ext = np.zeros((h,w), bool)
    from collections import deque
    dq=deque()
    for x in range(w):
        for y in (0,h-1):
            if isbg[y,x] and not ext[y,x]: ext[y,x]=True; dq.append((y,x))
    for y in range(h):
        for x in (0,w-1):
            if isbg[y,x] and not ext[y,x]: ext[y,x]=True; dq.append((y,x))
    while dq:
        y,x=dq.popleft()
        for dy,dx in ((1,0),(-1,0),(0,1),(0,-1)):
            ny,nx=y+dy,x+dx
            if 0<=ny<h and 0<=nx<w and isbg[ny,nx] and not ext[ny,nx]:
                ext[ny,nx]=True; dq.append((ny,nx))
    out=np.dstack([rgb, np.where(ext,0,255).astype(int)]).astype(np.uint8)
    return out

def save_item(im, bg, x0,x1,y0,y1, path):
    """Trim to content, remove exterior bg, save PNG."""
    crop = im[y0:y1, x0:x1]
    rgba = flood_bg_alpha(crop, bg)
    ys,xs = np.where(rgba[:,:,3] > 0)
    if len(xs)==0: return False
    a,b,c,d = xs.min(), xs.max()+1, ys.min(), ys.max()+1
    Image.fromarray(rgba[c:d, a:b]).save(path)
    return True

def slice_equal(im, bg, x0,x1,y0,y1, outdir, names):
    """Split an evenly-spaced strip into len(names) equal cells and
    trim + alpha each. Reliable for animation frames that touch."""
    os.makedirs(outdir, exist_ok=True)
    n=len(names); step=(x1-x0)/n; saved=[]
    for i,name in enumerate(names):
        a=int(round(x0+i*step)); b=int(round(x0+(i+1)*step))
        p=os.path.join(outdir, name+'.png')
        if save_item(im, bg, a,b, y0,y1, p): saved.append((name,a,b))
    return saved

def slice_strip(im, mask, bg, box, y0,y1, outdir, names):
    """Split a horizontal strip into items and save with given names."""
    os.makedirs(outdir, exist_ok=True)
    segs = col_segments(mask, box[0],box[1], y0,y1)
    saved=[]
    for i,(a,b) in enumerate(segs):
        name = names[i] if i < len(names) else f'extra{i+1}'
        p = os.path.join(outdir, name+'.png')
        if save_item(im, bg, a,b, y0,y1, p): saved.append((name,a,b))
    return saved

def crop_panel(im, bg, box, path, transparent=False):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    x0,x1,y0,y1 = box
    crop = im[y0:y1, x0:x1]
    if transparent:
        Image.fromarray(flood_bg_alpha(crop,bg)).save(path)
    else:
        Image.fromarray(crop.astype(np.uint8)).save(path)

def main():
    im2, m2, bg2 = load(S2)   # characters sheet
    im1, m1, bg1 = load(S1)   # environment sheet
    A = lambda *p: os.path.join(GAME_ASSETS,*p)

    report=[]
    # --- Ganesha player frames (evenly-spaced strip, top-left sheet2) ---
    # 8 frames across content x[8,766]; equal division is robust since
    # neighbouring frames touch (shared shadow).
    r = slice_equal(im2, bg2, 8,766, 46,192, A('characters'),
        ['ganesha_run1','ganesha_run2','ganesha_run3','ganesha_jump',
         'ganesha_slide','ganesha_collect','ganesha_hit','ganesha_idle'])
    report.append(('ganesha', r))

    # NOTE: devotees / obstacles / coins are kept as built-in procedural
    # art (they overlap on the sheet and don't slice cleanly). To extract
    # them later, add slice_equal(...) calls here once the sheet lays them
    # out with clear gaps.

    # --- Background layers (use the full-quality panels, not previews) ---
    # Distant river/ghat panorama (sheet1) -> far layer.
    crop_panel(im1, bg1, (1120,1520, 340,660), A('environment','bg_far.png'))
    # Buildings / street backdrop (sheet2) -> mid layer.
    crop_panel(im2, bg2, (30,1000, 430,660), A('environment','bg_mid.png'))

    # write a report next to this script (building_images/)
    with open(os.path.join(HERE,'ASSET_SLICE_REPORT.txt'),'w') as f:
        for cat,items in report:
            f.write(f'{cat}: {len(items)} items\n')
            for nm,a,b in items: f.write(f'   {nm}  x[{a}:{b}] w={b-a}\n')
    for cat,items in report:
        print(cat, '->', [n for n,_,_ in items])

if __name__=='__main__':
    main()
