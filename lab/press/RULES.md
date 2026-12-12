# The rules — Saehui Hwang site redesign
Derived from research into ink-stamp impressions, risograph printing, pen-and-ink line
work, and paper as a substrate. Strike or keep before any code is written.

## The one idea
THE SITE IS A PRINTED SHEET WITH A FEW MARKS ON IT.
Not a page drawn by hand. Not a page with a craft filter over it. A well-printed sheet,
where the craft lives in the parts nobody thinks of as decoration — and four traditions
each do exactly one job, on their own plane, never overlapping.

## The plane assignment (this is the whole redesign)
| Tradition  | Its one job                     | Where it is forbidden            |
|------------|---------------------------------|----------------------------------|
| PAPER      | the ground, full bleed          | as a tiled texture over anything |
| RISO       | project images only, as real separations | type, chrome, figures   |
| INK STAMP  | one mark per page, carrying real information | anywhere decorative |
| PEN LINE   | the annotation layer, 2-4 marks | the grid, cards, inputs, nav     |

The frame is machine-made. The content and at most one mark are hand-made.
Restraint in one dimension is what buys boldness in another. The page has ONE SLOT for
deviation, and spending it twice is what produces kitsch.

## Rules (hardcoded; these make the idea)
R1  Ground at OKLCH L >= 96%, chroma <= 0.012. Below that is parchment, and parchment is
    costume. Paper is not a texture: it is a 2-4% luminance gradient, ink that is never
    #000, and marks whose edges are microscopically soft.
R2  No grain tile over the page. If any grain exists it is <= 0.05 opacity, >= 200px tile,
    fixed, pointer-events:none, and explicitly removed over every figure, table, pre and
    focusable element. Default is none.
R3  Nothing rotates except a struck stamp. Tilt budget zero degrees on photos, cards,
    labels. The stamp is the single exception because a hand stamp physically cannot
    land square (1.5-6 deg, never 0, never a round number).
R4  No full bleed on a printed element. A riso sheet always shows paper margin: 6-10mm
    on three edges, more at the lead edge.
R5  Two inks plus paper. That is FOUR values (paper, A, B, A-over-B) and it is the whole
    palette. The overlap colour is hand-picked ~10-20% lighter than the raw multiply,
    because the second ink absorbs less.
R6  Grey is a tint of one ink, never neutral grey. The rule colour is the ink at ~52%
    alpha, never a separate grey.
R7  Ink is darkest at the EDGE of every stroke (rubber squeezes ink outward). Forbidden
    everywhere: blur, drop shadow, outer glow, any gradient that puts lightness at an edge.
    The one permitted shadow in the whole site is a zero-blur offset, which reads as
    registration, not elevation.
R8  Breakup is made by SUBTRACTING opaque shapes, never by lowering opacity. Alpha is
    bimodal: <10% of non-zero pixels sit between 15% and 85%.
R9  Two noise scales, never one. Interior speckle = rounded isolated voids at paper-fibre
    scale. Edge breakup = jagged bites at a coarser scale. One texture for both is the
    single most recognisable clip-art tell.
R10 Damage is jagged, one-sided, and asymmetric. A border rule breaks in 3-7 places, never
    at the corners, never at 12/3/6/9, with >=60% of the break length in one half.
    Smooth-edged damage is the forensic signature of a FAKE.
R11 Hand-drawn lines have smooth centrelines and rough edges. High-frequency content lives
    in the edges only. Undulation count scales with length. All marks on a page share one
    arc-bias sign, so the page reads as one hand.
R12 No handwriting or script typeface anywhere. A font pretending to be a hand repeats,
    and the same 'e' every time is the tell.
R13 No torn-paper masks, deckle PNGs, washi tape, pushpins, stitched borders, badge
    clusters, "Est. 2019", watercolour blobs, faux spines or page curls. No postage stamps.
R14 Accessibility is not a constraint here, it is the subject. She researches blind and
    low-vision access. Every ink pair passes contrast on the ground; texture is decorative
    only and never carries information; motion is gated; every mark has a text equivalent.
R15 Every craft element must pass: is it DOING something the medium affords, or
    COMPENSATING for something it lacks? A stamp that carries a venue is doing something.
    A grain tile is compensating.

## What the stamp does (why it isn't decoration)
The ink stamp replaces the postage-stamp cards entirely, and it carries real content:
  - a publication's venue and year, struck as an office dater (CHI '25, C&C '26)
  - "UNDER SUBMISSION" as a received-stamp
  - a category or a year on a project
Office-dater grammar is load-bearing: the date bands are separate parts, so they print in
a plainer condensed face, out of register with the frame by 0.15-0.4mm and 0.5 degrees,
at 10-25% different density. A dater's badness is modular; a carved die's is continuous.

## Palette direction
Real Riso spot inks, not invented hexes. Candidate pairs (the pair is a knob):
  Federal Blue #3D5588 + Bright Red  #F15060
  Burgundy     #914E72 + Hunter Green #407060
  Medium Blue  #3255A4 + Orange      #FF6C2F
  Teal         #00838A + Burgundy    #914E72
Ground candidates measured from real sites: #FFFFF8, #F6F5F1, #FFF8E7.
Ink: a warm near-black (#191715 / #1C1A18), never #000.
