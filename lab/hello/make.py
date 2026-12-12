# Bakes the artwork for /lab/hello/: run `python3 lab/hello/make.py`.
import cv2, numpy as np, math
from PIL import Image, ImageOps
OUT = 'lab/hello/img/'
INK = np.array([0x16, 0x23, 0x3A], float); PAPER = np.array([0xFF, 0xFC, 0xF5], float)

def load(p):
    return np.array(ImageOps.exif_transpose(Image.open(p)).convert('RGB'))

def face_box(rgb):
    g = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    small = cv2.resize(g, None, fx=0.25, fy=0.25)
    det = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
    f = det.detectMultiScale(small, 1.1, 6, minSize=(60, 60))
    x, y, w, h = max(f, key=lambda r: r[2] * r[3]) * 4
    return x, y, w, h

def duotone(rgb, lo=0.06, hi=0.97, gamma=0.9):
    g = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY).astype(float) / 255
    g = np.clip((g - lo) / (hi - lo), 0, 1) ** gamma
    out = INK[None, None] * (1 - g[..., None]) + PAPER[None, None] * g[..., None]
    return Image.fromarray(out.astype(np.uint8))

# ---- the studio portrait: crop around the face ----
studio = load('assets/images/Saehui_Profile_square.png')
x, y, w, h = face_box(studio); cx, cy = x + w / 2, y + h * 0.52
print('face', x, y, w, h)
side = int(w * 2.3)
side_t = int(w * 1.55)
x0, y0 = int(cx - side / 2), int(cy - side * 0.46)
crop = studio[max(y0, 0):y0 + side, max(x0, 0):x0 + side]
duotone(cv2.resize(crop, (900, 900), interpolation=cv2.INTER_AREA)).save(OUT + 'studio-duo.jpg', quality=88)

# ---- Mellan spiral: one line from the nose outward, width = darkness ----
S = 600
tx0, ty0 = int(cx - side_t / 2), int(cy - side_t * 0.47)
tight = studio[ty0:ty0 + side_t, tx0:tx0 + side_t]
g = cv2.cvtColor(cv2.resize(tight, (S, S), interpolation=cv2.INTER_AREA), cv2.COLOR_RGB2GRAY)
g = cv2.createCLAHE(3.0, (6, 6)).apply(g).astype(float)
lo, hi = np.percentile(g, 4), np.percentile(g, 92)
g = np.clip((g - lo) / (hi - lo), 0, 1) ** 1.25
g = cv2.GaussianBlur(g, (0, 0), 1.6)
rings, R = 40, S * 0.5
gap = R / rings
left, right = [], []
t = 0.0
while True:
    r = gap * t / (2 * math.pi)
    if r > R: break
    px, py = S / 2 + r * math.cos(t), S / 2 + r * math.sin(t)
    d = 1 - g[min(S - 1, max(0, int(py))), min(S - 1, max(0, int(px)))]
    d = 0 if d < 0.1 else d
    hw = gap * (0.05 + 0.62 * d) / 2
    nx, ny = math.cos(t), math.sin(t)
    left.append((px + nx * hw, py + ny * hw)); right.append((px - nx * hw, py - ny * hw))
    t += max(0.02, 2.2 / max(r, 6))
pts = left + right[::-1]
d = 'M' + ' L'.join(f'{a:.1f} {b:.1f}' for a, b in pts) + 'Z'
open(OUT + 'spiral.svg', 'w').write(f'<svg class="spiral" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {S} {S}"><path d="{d}" fill="#24477C"/></svg>')

# ---- contour: traced edges, kept long, smoothed ----
C = 700
gc = cv2.cvtColor(cv2.resize(crop, (C, C), interpolation=cv2.INTER_AREA), cv2.COLOR_RGB2GRAY)
gc = cv2.bilateralFilter(gc, 9, 60, 9)
e = cv2.Canny(gc, 40, 110)
cs, _ = cv2.findContours(e, cv2.RETR_LIST, cv2.CHAIN_APPROX_NONE)
cs = sorted(cs, key=lambda c: cv2.arcLength(c, False), reverse=True)[:70]
paths = []
for c in cs:
    if cv2.arcLength(c, False) < 60: continue
    a = c[:, 0, :].astype(float)
    a = a[: max(2, len(a) // 2 + 1)]          # one side of the doubled Canny loop
    a = a[::3]
    for _ in range(3):                         # Chaikin smoothing
        q = 0.75 * a[:-1] + 0.25 * a[1:]; r_ = 0.25 * a[:-1] + 0.75 * a[1:]
        a = np.vstack([a[:1], np.column_stack([q, r_]).reshape(-1, 2), a[-1:]])
    paths.append('M' + ' L'.join(f'{p[0]:.1f} {p[1]:.1f}' for p in a))
open(OUT + 'contour.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {C} {C}" fill="none" stroke="#24477C" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ''.join(f'<path d="{p}"/>' for p in paths) + '</svg>')

# ---- the ship photo: a hard crop, duotone ----
ship = load('assets/images/laughing0.JPG')
H, W = ship.shape[:2]
duotone(ship[int(H*0.18):int(H*0.98), int(W*0.30):int(W*0.98)], lo=0.04, hi=0.95).resize((760, 900)).save(OUT + 'ship-duo.jpg', quality=88)
print('ok', len(paths), 'contours')

# ---- one continuous line: the contour pieces joined nearest-first ----
segs = []
for c in cs:
    if cv2.arcLength(c, False) < 60: continue
    bx, by, bw, bh = cv2.boundingRect(c)
    if max(bw, bh) < 34 or (bx > C * 0.82 and max(bw, bh) < 70): continue   # skip hair jitter
    a = c[:, 0, :].astype(float); a = a[: max(2, len(a) // 2 + 1)][::3]
    if len(a) >= 2: segs.append(a)
start = min(range(len(segs)), key=lambda i: segs[i][:, 1].min())   # begin at the top of the hair
order = [segs.pop(start)]
while segs:
    end = order[-1][-1]
    best, flip, bd = 0, False, 1e9
    for i, s_ in enumerate(segs):
        for f, p in ((False, s_[0]), (True, s_[-1])):
            d_ = np.hypot(*(p - end))
            if d_ < bd: best, flip, bd = i, f, d_
    s_ = segs.pop(best); order.append(s_[::-1] if flip else s_)
def bridge(a, b):
    # a Hermite curve that leaves along a's direction and arrives along b's
    p0, p1 = a[-1], b[0]
    t0 = a[-1] - a[-2]; t1 = b[1] - b[0]
    L = np.hypot(*(p1 - p0))
    t0 = t0 / (np.hypot(*t0) + 1e-6) * L * 0.45; t1 = t1 / (np.hypot(*t1) + 1e-6) * L * 0.45
    u = np.linspace(0, 1, max(4, int(L / 6)))[1:-1, None]
    h00 = 2*u**3 - 3*u**2 + 1; h10 = u**3 - 2*u**2 + u; h01 = -2*u**3 + 3*u**2; h11 = u**3 - u**2
    return h00*p0 + h10*t0 + h01*p1 + h11*t1
parts = [order[0]]
for s_ in order[1:]:
    parts.append(bridge(parts[-1] if len(parts[-1]) > 1 else order[0], s_)); parts.append(s_)
line = np.vstack(parts)
for _ in range(3):
    q = 0.75 * line[:-1] + 0.25 * line[1:]; r_ = 0.25 * line[:-1] + 0.75 * line[1:]
    line = np.vstack([line[:1], np.column_stack([q, r_]).reshape(-1, 2), line[-1:]])
dl = 'M' + ' L'.join(f'{p[0]:.1f} {p[1]:.1f}' for p in line)
open(OUT + 'oneline.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {C} {C}" fill="none" stroke="#24477C" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="{dl}"/></svg>')
print('oneline points', len(line))
