"""Chroma-key the green background out of the sky/cloud image.

Keeps white clouds + sun, makes green transparent, and suppresses green
spill on the cloud edges. Outputs an RGBA PNG.
"""
import os
import numpy as np
from PIL import Image

BASE = "/Users/naveenreddy/Documents/vinayaka_game"
SRC = os.path.join(BASE, "building_images/sky_src.png")
OUT = os.path.join(BASE, "game/images/sky_clouds.png")

img = Image.open(SRC).convert("RGB")
arr = np.asarray(img).astype(np.float32)
r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]

# "Greenness" = how much green exceeds the stronger of red/blue.
mx_rb = np.maximum(r, b)
greenness = g - mx_rb

# Alpha ramp: fully green (greenness high) -> transparent;
# neutral/blue/white (greenness <= 0) -> opaque. Soft edge between.
lo, hi = 10.0, 55.0
alpha = 1.0 - np.clip((greenness - lo) / (hi - lo), 0.0, 1.0)

# Faint wisps over green have no recoverable white detail — once green is
# removed they'd be dirty dark-teal fringe. Fade anything dim to transparent
# so only clean, bright clouds (and the sun) survive.
brightness = mx_rb  # red/blue strength of the underlying (non-green) cloud
fade = np.clip((brightness - 60.0) / 90.0, 0.0, 1.0)
alpha = alpha * fade

# Green-spill suppression: pull the green channel down to the r/b level so
# no lime tint remains on the kept cloud edges.
g_fixed = np.minimum(g, (r + b) * 0.5)

out = np.zeros((*arr.shape[:2], 4), dtype=np.uint8)
out[..., 0] = np.clip(r, 0, 255).astype(np.uint8)
out[..., 1] = np.clip(g_fixed, 0, 255).astype(np.uint8)
out[..., 2] = np.clip(b, 0, 255).astype(np.uint8)
out[..., 3] = np.clip(alpha * 255.0, 0, 255).astype(np.uint8)

Image.fromarray(out, "RGBA").save(OUT)
kept = (out[..., 3] > 10).mean() * 100
print(f"Saved {OUT}  ({out.shape[1]}x{out.shape[0]}, {kept:.1f}% opaque)")
