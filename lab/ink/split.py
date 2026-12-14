#!/usr/bin/env python3
"""Split a scanned line drawing into two alpha masks, so the page can print
it in ink instead of pasting it in as a picture with a white rectangle
around it.

    python3 lab/ink/split.py assets/images/sillybots/sketch-nose.jpg

writes `<stem>-ink.png` (everything drawn in pen) and `<stem>-hot.png`
(everything drawn in red) beside the original. Both are greyscale + alpha
with the alpha carrying the drawing; `_includes/work/drawing.html` fills
them with `--ink` and `--orange`, so they follow light and dark.

Pass `--width N` to cap the long edge (default 1400). Needs Pillow and
numpy. Production never runs this: the masks are checked in.
"""
import argparse
import pathlib

import numpy as np
from PIL import Image

# Paper is never pure white in a scan and JPEG leaves speckle behind, so
# anything within NOISE of white is dropped and the rest is stretched back
# out to full strength.
NOISE = 18.0
PAPER = 235.0
# A stroke counts as red when its red channel leads both others by this
# much; the clown nose and the trajectory lines clear it easily, grey
# pencil and black pen do not.
RED_LEAD = 28.0


def lift(x):
    """Distance from paper, 0–255, with the noise floor removed."""
    return np.clip((x - NOISE) / (PAPER - NOISE), 0, 1) ** 0.85 * 255.0


def split(path: pathlib.Path, width: int) -> None:
    im = Image.open(path).convert("RGB")
    if im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)

    a = np.asarray(im).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    red = (r > g + RED_LEAD) & (r > b + RED_LEAD)

    # Red strokes are measured by how far their other two channels fall,
    # which keeps the antialiased edges; everything else by luminance.
    layers = {
        "ink": np.where(red, 0.0, lift(255.0 - (r + g + b) / 3.0)),
        "hot": np.where(red, lift(255.0 - (g + b) / 2.0), 0.0),
    }

    for name, alpha in layers.items():
        mask = Image.fromarray(alpha.astype(np.uint8), mode="L")
        out = path.with_name(f"{path.stem}-{name}.png")
        Image.merge("LA", (Image.new("L", mask.size, 255), mask)).save(out, optimize=True)
        print(f"{out}  {mask.size[0]}x{mask.size[1]}  {out.stat().st_size // 1024}KB")

    print(f"aspect {im.width}/{im.height}")


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("drawings", nargs="+", type=pathlib.Path)
    p.add_argument("--width", type=int, default=1400)
    args = p.parse_args()
    for d in args.drawings:
        split(d, args.width)
