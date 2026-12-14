"""Photo treatments for the taped hello photo (lab/hello-photo/).

usage: python3 -I lab/hello-photo/make_photos.py <repo>
Writes img/<name>-bw.jpg, img/<name>-color.jpg (4:5 crops) and
img/<name>-deckle.png (the black-and-white print with a torn, aged border).
"""
import os, random, sys
from PIL import Image, ImageOps, ImageDraw, ImageFilter, ImageEnhance

REPO = sys.argv[1]
OUT = os.path.join(REPO, 'lab/hello-photo/img'); os.makedirs(OUT, exist_ok=True)
W, H = 960, 1200

SOURCES = {   # name: (file, crop box in the source)
    'portrait': ('assets/images/Saehui_Profile_square.png', (420, 0, 3300, 3600)),
    'sailing': ('assets/images/laughing0.JPG', (288, 0, 1440, 1440)),
}


def bw(im):
    g = ImageOps.autocontrast(ImageOps.grayscale(im), cutoff=.5)
    g = ImageEnhance.Contrast(g).enhance(1.08)
    lo, hi = (24, 23, 26), (246, 243, 236)        # warm paper whites, soft blacks
    return Image.merge('RGB', [g.point(lambda v, a=a, b=b: int(a + (b - a) * v / 255)) for a, b in zip(lo, hi)])


def deckle(photo, border=46, seed=3):
    """A print with a cream border, a greyed edge and a torn outline."""
    rnd = random.Random(seed)
    cw, ch = photo.width + border * 2, photo.height + border * 2
    pad = 14
    card = Image.new('RGB', (cw + pad * 2, ch + pad * 2), (236, 232, 222))
    card.paste(photo, (pad + border, pad + border))
    # aged border: a soft grey line just inside the edge, and around the photo
    d = ImageDraw.Draw(card)
    d.rectangle((pad + border - 2, pad + border - 2, pad + border + photo.width + 1, pad + border + photo.height + 1), outline=(188, 184, 175), width=2)
    # torn outline: jitter a polygon around the card
    pts = []
    def edge(x0, y0, x1, y1, n):
        for i in range(n):
            t = i / n; x = x0 + (x1 - x0) * t; y = y0 + (y1 - y0) * t
            j = rnd.uniform(-4.5, 4.5) + (rnd.random() < .08) * rnd.uniform(-7, 0)
            pts.append((x + (j if x0 == x1 else 0), y + (j if y0 == y1 else 0)))
    L, T, R, B = pad + 4, pad + 4, pad + cw - 4, pad + ch - 4
    n = 160
    edge(L, T, R, T, n); edge(R, T, R, B, n); edge(R, B, L, B, n); edge(L, B, L, T, n)
    mask = Image.new('L', card.size, 0); ImageDraw.Draw(mask).polygon(pts, fill=255)
    # a grey rim along the torn edge, like Urja's
    rim = mask.filter(ImageFilter.MinFilter(9))
    grey = Image.new('RGB', card.size, (178, 176, 170))
    card = Image.composite(card, grey, rim.filter(ImageFilter.GaussianBlur(2)))
    out = card.convert('RGBA'); out.putalpha(mask.filter(ImageFilter.GaussianBlur(.6)))
    return out


for name, (src, box) in SOURCES.items():
    im = ImageOps.exif_transpose(Image.open(os.path.join(REPO, src))).convert('RGB').crop(box).resize((W, H), Image.LANCZOS)
    im.save(os.path.join(OUT, name + '-color.jpg'), quality=86)
    b = bw(im); b.save(os.path.join(OUT, name + '-bw.jpg'), quality=86)
    deckle(b.resize((W * 3 // 4, H * 3 // 4), Image.LANCZOS)).save(os.path.join(OUT, name + '-deckle.png'))
print(sorted(os.listdir(OUT)))
