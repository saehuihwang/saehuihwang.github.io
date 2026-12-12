# Paper — rules

Project thumbnails as layered cut paper, photographed on film. Agreed
12 Dec 2026. These are the constraints that make it *this* idea; they are
hardcoded in `render.js` and have no knob.

## Rules (fixed)

1. **One table, one camera.** All fourteen are the same tabletop from the
   same height. The angle is a knob while we decide, then it is frozen.
2. **One light.** Every shadow comes from the same lamp. A layer's shadow
   is computed from its own outline, so shadows can never disagree. Higher
   layers throw longer, softer shadows. There is no hand-placed drop shadow.
3. **A fixed set of paper stocks**: white, cream, kraft, mist, blue,
   deep blue, orange, ink. Colour never blends inside a sheet; the only
   gradient is light. Orange is the accent and appears once per image.
4. **The ground is chosen by category**: one stock for Research, one for
   everything else.
5. **Blade-cut edges.** A torn edge (white fibrous core showing on one
   side) is allowed on one piece per image, and only where the motif marks
   it.
6. **Three to five layers, at most one fold.** A fold is two facets, one lit
   and one shaded, meeting at a hard line. Paper tooth is a relief lit by
   the same lamp, not a flat texture.
7. **One object per project, from the actual work**, filling about half
   the frame. No faces, mascots, lightbulbs, brains, gears, slashed eyes or
   text. Silly Bots is the one joke.
8. **Film, barely.** Grain is added in density space, clumps a pixel or two
   across, peaks in the shadows and lower midtones and dies at pure black
   and white. Corners fall off a fraction of a stop. No halation, light
   leaks, dust, chromatic aberration or tilt-shift blur — there is no
   code for them.
9. **The generator owns everything but the object.** Each motif is drawn
   once in `motifs.js`; paper, layers, light, shadow and film are shared.

## Modes

- **Shadowbox** — the motif plus its scene (horizon, waves, plinth) on
  spacers. Deep relief.
- **Cut-out** — the motif alone on its ground, low relief. The Material
  paper icon end of the tradition.
- **Papercut** — one sheet over the ground with the motif cut out of it,
  orange showing through. Doubles as the silhouette test: if a project
  doesn't read here, its motif is wrong.

## Knobs

Everything continuous: camera tilt; light direction, height and softness;
shadow strength; ambient occlusion; edge light; light falloff; layer
spacing and paper thickness; tooth amount and scale; tear roughness and
white-core width; hand placement; motif scale and offset; grain amount,
size, colour and peak; vignette; black lift; highlight shoulder; warmth;
saturation; ground stocks.
