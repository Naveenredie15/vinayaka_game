"""Pre-process facade images for the 3D street walls.

For each facade:
  1. Crop the bottom road/pavement band (keeps crates + curb at street level).
  2. Fade the top into the sky colour so the wall dissolves into the sky
     instead of ending in a hard horizontal cut.
  3. Bake a subtle contact-shadow (AO) darkening at the very bottom.
  4. Generate a tangent-space normal map (emboss) so the sun gives the
     facade real surface relief in-game.

Outputs <name>_proc.png (colour) and <name>_nrm.png (normal) into game/images.
"""
import os
import numpy as np
from PIL import Image, ImageFilter

BASE = "/Users/naveenreddy/Documents/vinayaka_game"
IMG = os.path.join(BASE, "game/images")

SKY = np.array([127, 194, 235], dtype=np.float32)  # 0x7fc2eb, matches scene bg
CROP_BOTTOM = 0.30   # drop this fraction off the bottom (road band)
TOP_FADE = 0.22      # fraction of the (cropped) height that fades to sky
AO_BAND = 0.14       # fraction at the bottom that darkens for grounding
AO_MIN = 0.72        # darkest multiplier at the very base
NRM_STRENGTH = 2.2   # emboss strength for the normal map

FACADES = ["facade_left", "facade_right", "facade_left_b", "facade_right_b"]


def process(name):
    src = Image.open(os.path.join(IMG, name + ".png")).convert("RGB")
    w, h = src.size

    # 1. crop the road band off the bottom
    keep_h = int(h * (1.0 - CROP_BOTTOM))
    img = src.crop((0, 0, w, keep_h))
    arr = np.asarray(img).astype(np.float32)
    H = arr.shape[0]

    ys = np.arange(H).reshape(-1, 1, 1)  # 0 = top row

    # 2. top fade -> sky colour (row 0..fade_px ramps sky->facade)
    fade_px = max(1, int(H * TOP_FADE))
    t = np.clip(ys / fade_px, 0.0, 1.0)  # 0 at top edge, 1 below the band
    t = t * t * (3 - 2 * t)              # smoothstep
    arr = SKY.reshape(1, 1, 3) * (1 - t) + arr * t

    # 3. bottom contact-shadow darkening
    ao_px = max(1, int(H * AO_BAND))
    d = np.clip((H - 1 - ys) / ao_px, 0.0, 1.0)  # 0 at very bottom -> 1 above
    ao = AO_MIN + (1.0 - AO_MIN) * (d * d * (3 - 2 * d))
    arr = arr * ao

    out = np.clip(arr, 0, 255).astype(np.uint8)
    Image.fromarray(out).save(os.path.join(IMG, name + "_proc.png"))

    # 4. normal map from luminance emboss
    gray = np.asarray(Image.fromarray(out).convert("L").filter(
        ImageFilter.GaussianBlur(1.2))).astype(np.float32) / 255.0
    gx = np.zeros_like(gray); gy = np.zeros_like(gray)
    gx[:, 1:-1] = (gray[:, 2:] - gray[:, :-2]) * 0.5
    gy[1:-1, :] = (gray[2:, :] - gray[:-2, :]) * 0.5
    nx = -gx * NRM_STRENGTH
    ny = -gy * NRM_STRENGTH
    nz = np.ones_like(gray)
    ln = np.sqrt(nx * nx + ny * ny + nz * nz)
    nrm = np.stack([nx / ln, ny / ln, nz / ln], axis=-1)
    nrm = ((nrm * 0.5 + 0.5) * 255.0).clip(0, 255).astype(np.uint8)
    Image.fromarray(nrm).save(os.path.join(IMG, name + "_nrm.png"))

    print(f"{name}: proc+nrm  ({w}x{H})")


if __name__ == "__main__":
    for f in FACADES:
        process(f)
