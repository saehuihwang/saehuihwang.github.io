"""Turn the PNG line drawings in lab/hello/drawn/ into clean SVGs.

    python3 lab/hello/trace.py

Each drawn/NAME.png becomes drawn/NAME.svg: the ink traced as filled
shapes (so the model's own line weight survives), cropped to the drawing
with a margin, and painted in currentColor so the page sets the ink.
Light greys and specks are dropped; only the line is kept.
"""
import glob, os
import cv2, numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
for png in sorted(glob.glob(os.path.join(HERE, 'drawn', '*.png')) + glob.glob(os.path.join(HERE, 'drawn', '*.jpg'))):
    img = cv2.imread(png, cv2.IMREAD_UNCHANGED)
    if img.ndim == 3 and img.shape[2] == 4:                      # transparent PNG: ink is where alpha is
        a = img[:, :, 3].astype(float) / 255
        g = (255 - (255 - cv2.cvtColor(img[:, :, :3], cv2.COLOR_BGR2GRAY)) * a).astype(np.uint8)
    else:
        g = cv2.cvtColor(img if img.ndim == 3 else cv2.cvtColor(img, cv2.COLOR_GRAY2BGR), cv2.COLOR_BGR2GRAY)
    h, w = g.shape
    scale = 2000 / max(h, w)                                     # trace at a fixed size so smoothing is consistent
    g = cv2.resize(g, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC)
    g = cv2.GaussianBlur(g, (0, 0), 1.0)
    _, ink = cv2.threshold(g, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
    n, lab, stats, _ = cv2.connectedComponentsWithStats(ink, 8)
    keep = np.zeros_like(ink)
    for i in range(1, n):                                        # drop specks
        if stats[i, cv2.CC_STAT_AREA] >= 40: keep[lab == i] = 255
    ys, xs = np.nonzero(keep)
    if not len(xs): print('no ink in', png); continue
    m = 40
    x0, y0, x1, y1 = xs.min() - m, ys.min() - m, xs.max() + m, ys.max() + m
    cs, hier = cv2.findContours(keep, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    d = []
    for c in cs:
        if len(c) < 6: continue
        c = cv2.approxPolyDP(c, 0.9, True)[:, 0, :]
        d.append('M' + ' L'.join(f'{p[0]-x0} {p[1]-y0}' for p in c) + 'Z')
    out = os.path.splitext(png)[0] + '.svg'
    open(out, 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {x1-x0} {y1-y0}"><path fill="currentColor" fill-rule="evenodd" d="{" ".join(d)}"/></svg>')
    print(os.path.relpath(out), f'{len(d)} shapes')
