"""Poster images from the paper cut-outs in src/ (lifted with src/cutout.swift).

The cut-outs are small (a few hundred px), so each is upscaled 3x and
lightly sharpened into img/<name>.png.

src/cat-frame.jpg is the paper's centre video frame (teaser figure, from
pdfimages on capsmith-cc26.pdf) with its "whatchadoin?" caption painted out
(OpenCV inpaint over the white caption pixels) and cropped to the cat; it
becomes img/cat-frame.jpg the same way.
Run: python3 make_images.py
"""
from PIL import Image, ImageFilter
import os

HERE = os.path.dirname(os.path.abspath(__file__))
SRC, OUT = os.path.join(HERE, 'src'), os.path.join(HERE, 'img')
SCALE = 3  # output px per source px


for f in sorted(os.listdir(SRC)):
    name, ext = os.path.splitext(f)
    if ext not in ('.png', '.jpg'):
        continue
    im = Image.open(os.path.join(SRC, f)).convert('RGBA' if ext == '.png' else 'RGB')
    photo = im.resize((im.width * SCALE, im.height * SCALE), Image.LANCZOS).filter(ImageFilter.UnsharpMask(2, 60, 2))
    if ext == '.png':
        photo.save(os.path.join(OUT, name + '.png'), optimize=True)
    else:
        photo.save(os.path.join(OUT, name + '.jpg'), quality=86)
    print(name, im.size)
