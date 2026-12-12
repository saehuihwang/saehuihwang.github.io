# Paper — the lab

Project thumbnails as layered cut paper, photographed on film. Nothing in
production imports this folder. What gets promoted is the saved look
(`_data/paper.json`) plus PNGs rendered from it.

## Run it

Open `/lab/paper/` on any local server that serves the repo (or `_site`
after `jekyll build`). Optional: `node lab/paper/save-server.js` (port 4714)
lets Save write `_data/paper.json`; otherwise Save copies the JSON.

## Use it

- **Click the picture** for a new variation of that project; in **All 14**,
  a click rerolls every project. Space does the same. Double-click a tile to
  open it.
- **← →** step through the projects.
- **Knobs** change it live: one look for all fourteen.
- **Save** writes the whole config (look + each project's seed) and adds a
  chip to the Saved rail. Click a chip to go back; shift-click removes it.
- **PNG** downloads the current project at 1200 px.
- URL options: `#all`, `#p=<slug>`, `#m=cutout|papercut|shadowbox`,
  `#fresh` (ignore the remembered state), `#raw=1200` (just the picture at
  1:1 — for export and texture checks).

## Files

- `RULES.md` — the constraints, the modes and the knobs.
- `motifs.js` — the fourteen objects, drawn once in a 100-unit box.
- `render.js` — paper, layers, light, shadow, film. A pure function of the
  config; every random value comes from seeded streams.
