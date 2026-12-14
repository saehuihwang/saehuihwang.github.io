#!/usr/bin/env python3
"""List CSS rules in assets/css/site.css that set a hardcoded colour with no
dark-mode counterpart (DESIGN.md > Colour). A rule meant to look the same in
both themes is skipped when its body carries /* same in both themes */.

    python3 lab/check-dark.py        # exits 1 when something is listed
"""
import re
import sys
from pathlib import Path

CSS = Path(__file__).resolve().parent.parent / "assets/css/site.css"
DARK = re.compile(r':root(\[data-theme="dark"\]|:not\(\[data-theme\]\))\s*')
COLOUR = re.compile(r'(?<![\w-])(color|background(-color)?|border(-color)?|fill|stroke)\s*:\s*[^;]*#[0-9a-fA-F]{3,8}')
SAME = "same in both themes"

src = CSS.read_text()
rules = []  # (selector, body, line) with comments kept in the body
for m in re.finditer(r'([^{}]+)\{([^{}]*)\}', src):
    sel = re.sub(r'/\*.*?\*/', '', m.group(1), flags=re.S)
    rules.append((" ".join(sel.split()), m.group(2), src.count("\n", 0, m.start(2)) + 1))

dark = set()
for sel, _, _ in rules:
    if DARK.search(sel):
        dark.update(DARK.sub("", part).strip() for part in sel.split(","))

missing = []
for sel, body, line in rules:
    if not sel or sel.startswith((":root", "@")) or "data-theme" in sel or SAME in body:
        continue
    if COLOUR.search(re.sub(r'/\*.*?\*/', '', body, flags=re.S)):
        if not any(part.strip() in dark for part in sel.split(",")):
            missing.append(f"site.css:{line}  {sel}")

for m in missing:
    print(m)
print(f"{len(missing)} rule(s) with a light-only colour", file=sys.stderr)
sys.exit(1 if missing else 0)
