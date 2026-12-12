# Press — the lab

A generator for the site's visual language. Nothing in production imports
anything in this folder; what gets promoted is a saved config plus
`render.js`.

## Run it

```bash
python3 -m http.server 4713     # then open /lab/press/
node lab/press/save-server.js   # optional: lets Save write _data/press.json
```

Jekyll serves it too (`bundle exec jekyll serve`), but the static server is
faster to iterate against because it needs no rebuild.

## Use it

- **Click the sheet** for a new variation. Space does the same. This is free —
  it never costs a conversation.
- **Knobs** change it live. Every number that was a taste decision is one.
- **Save** writes the whole config, seed included, to `_data/press.json`
  (or your clipboard if the save server isn't running) and drops a chip in
  the Saved rail. Click a chip to go back to it; shift-click to remove it.
- **Drop an image** on the sheet to separate it.
- `Lab.set('stamp.size', 90)` from the console, if a slider is in the way.

## The three modes

**Stamp** — a hand-applied ink impression. Use it for the one mark a page is
allowed, and only where the mark carries information: a venue and year, a
submission status. Set `dater field` to get the second line printing as a
separate rubber band, out of register with its frame.

**Plate** — a two-ink risograph separation of an image. Built as real
separations: each ink is screened at its own angle and each plate drifts
rigidly as one body. Fix a dark or flat original with `exposure` and
`contrast` *before* judging the screen — that is a prepress step, not a
filter.

**Mark** — the pen annotation layer. Start on `all of them` to judge whether
the marks read as one hand; that is what `arc bias` and `bias sign` are for,
and it is the knob most worth getting right.

## Reproducibility

`render(ctx, w, h, config, image)` is a pure function of `config`. Every
random value comes from a PRNG seeded with `config.seed`, so a saved config
reproduces its image exactly. There is no bare `Math.random()` in the render
path, and there must never be one.

## The constraints

See `RULES.md` in this folder. The short version: the frame is machine-made
and at most one mark is hand-made, each of the four traditions does exactly
one job, and the page has one slot for deviation.

## Known about the saved configs (12 Dec 2026)

- **`mark` is unusable.** It was tuned while the canvas was blank: a bug
  in the panel stored the option's label instead of its value, so
  `kind` came out as `"all of them"` and matched nothing. Fixed, but the
  saved numbers were chosen without seeing anything, so re-tune Mark and
  save it again.
- **`stamp` carries the older palette.** It was saved before the inks
  settled on near-black + cornflower, so its own `paper` block is stale.
  Production ignores it and takes the palette from one place; the lab
  still shows it as saved.
- **`stamp.inkLevel` is 1.2, which cancels the pressure gradient.** With
  `pressureLow` at 40 and `inkStarve` at 0.36, the film still works out
  above 0.94 everywhere, so the rock never shows. Drop ink level to
  about 0.95 if you want the falloff you dialled in.
