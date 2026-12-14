# Design system: a sheet of paper on a table

One sheet of paper on a warm table. A fixed rail on the left (after
Venice.inc), one calm reading column at a generous size, pen drawings for
personality, films under one poster title (after NEON), and project pages
on a visible 12-column grid. Things arrive in order as you reach them.
Picked by the owner from the `/lab/v2/` prototype on 12 Dec 2026.

## Where things live

| What | Where |
|---|---|
| All styles (tokens, dark mode, every component) | `assets/css/site.css` (plain CSS, copied as-is: no Sass) |
| Behaviour (staging, pens, rail, films, galleries, theme) | `assets/js/site.js` |
| The shell: rail + sheet + footer | `_layouts/default.html`, `_includes/rail.html`, `_includes/footer.html` |
| Rail items | `nav:` in `_config.yml` (`spy:` = home section that lights it) |
| Home | `_includes/landing.html` |
| Research posters / project tiles | `_includes/work/research.html` (posters in `_includes/work/posters/`), `_includes/work/tiles.html` |
| Project pages | `_layouts/page.html` + `_includes/split.html` |
| Paper pages | `_layouts/publication.html` |
| The Watson year | `_layouts/watson.html`, words in `_data/watson.yml` |
| Videography | `_layouts/films.html`, list in `pages/Hobbies.md` front matter |
| Pen drawings | `_data/pens.json` via `_includes/pen.html` |

The old `_sass/` partials and `assets/css/style.scss` still exist but no
page links them any more (only the older lab pages do).

## Colour

| Token | Light | Dark | Use |
|---|---|---|---|
| `--outer` | `#ECE5D6` | `#0C1118` | The table the sheet sits on |
| `--sheet` | `#FFFCF5` | `#141A24` | The page |
| `--ink` | `#16233A` | `#EDE6D6` | Text, primary pill |
| `--ink-soft` | `#4A5870` | `#B8BFCB` | Secondary text |
| `--ink-faint` | `#737D8F` | `#8D95A4` | Labels, meta (passes 4.5:1) |
| `--rule` | `#E6DECD` | `#273040` | Hairlines |
| `--blue-deep` | `#24477C` | `#A9C1EA` | Pen drawings, the name in the hello, links in prose |
| `--orange` | `#E96629` | `#F07A44` | One stroke per drawing, venue labels (`--orange-text` when it is text) |

Dark mode follows the system until the rail's sun/moon button is pressed;
the choice is kept in `localStorage`.

## Type

| Role | Face | Where |
|---|---|---|
| Body | Newsreader, 19px | everything you read |
| Display | Fraunces (SOFT, WONK axes, wght 300–900) | the hello, titles, section heads, the research posters |
| Data | IBM Plex Mono, sentence case | tags, venues, dates: things that are data, nothing else |
| Film titles | Anton, uppercase | films only |

**No small uppercase labels.** Section heads are real headings in Fraunces
("Research", "Projects", "Videography"), crumbs and meta are quiet
serif. Uppercase is kept for the film titles and their chips only (the
NEON reference). Tracked uppercase mono everywhere read as AI-generated
(owner, 12 Dec 2026).

**Tags, not kickers.** Projects carry one of four tags (`tags:` in front
matter): Narrative, Hardware, Craft, Other. Narrative is the work that
tells a story — the Watson year, the two AR pieces, the food
visualisation. They are the filters above the project grid and nowhere
else: no chips on the cards or the project pages, and never a line above
a title. "Made with" (`tools:`) is a separate line on the project page.
Posts use the same tag style for their own tags.

## Layout

- **The sheet's edges** `--edge` (up to 40px) of table shows on the right
  and along the bottom, with a `--rule` hairline on each and the
  bottom-right corner rounded 28px: enough of the paper's edge to see that
  it is paper. Not the top or the left — the rail is fixed over the sheet's
  left, and Videography and the Watson essay open on a 100vh picture that
  has to reach the top of the window. Below 860px `--edge` is 0.
- **Rail** 232px, fixed, vertically centred: the pages and the theme
  button. The
  lit bit of track follows the section you are in. Below 860px it becomes
  a bar across the top.
- **Reading column** 44rem. The project tiles break out to 58rem.
- **Project grid** 12 columns, 28px gutter, up to 76rem, drawn as faint
  hairlines (press **G** or the Grid button to show it in orange). Each
  top-level markdown heading becomes a section: heading sticky in columns
  1–5, text in 7–12. Text before the first heading sits in 7–12; pictures,
  galleries and videos there span all 12.
- **Projects, after jieruifang.com/explorations:** filter chips, then a
  three-column masonry (CSS columns). Each entry: a hairline, the name,
  the year (only when known), one line, then its real photos: `photos:` in
  front matter, the first big, up to three more in a strip. A `.mp4` there
  plays muted on a loop like a GIF, with a `.jpg` of the same name as its
  poster (`_includes/work/media.html`). `link:` sends a card straight to an
  outside piece. Cards carry no tag chips; the tags only drive the filters. With a mouse, card
  pictures rest in black and white and colour in on hover or focus, the strip
  just after the big picture; touch keeps colour. Filtering animates the way
  jieruifang.com/explorations does (MixItUp's defaults): leaving cards fade
  and shrink where they stood, arriving ones fade and grow, the rest glide to
  their new places (550ms), and none of it under reduced motion. Research is
  one pinned poster per paper (see Research posters).
- **The Watson year is one of the projects** (`/projects/watson-fellowship.html`);
  `/watson/` redirects there.

## Motion

- `data-stage` on an element: it blurs, fades and rises in when reached.
  `data-stage-group` on a parent staggers its children 70ms apart.
- Pen drawings draw their strokes in (`pathLength=1` + dashoffset).
- Film titles clip up line by line, then the underline rules draw.
- **Home snaps from section to section** (after urjasrivastava.com). When
  the next stop's top is within a screen — hello, Research, Projects, each
  film, the sign-off — one wheel tick glides there (850ms, ease-in-out)
  and the rest of that gesture is swallowed. Inside Research and Projects,
  which run longer than a screen, the page scrolls as usual until their
  end is in view. Wheel only: touch, keys and the scrollbar are native.
- Everything is off under `prefers-reduced-motion`; without JS nothing is
  hidden.
- `#capture` on any URL makes everything arrive at once at a fixed height,
  for full-page screenshots.

## Pen drawings

The papercut objects drawn as one ink line. `node lab/v2/export-pens.js`
bakes them from `lab/paper/motifs.js` into `_data/pens.json`; rerun it when
a motif changes. Production never loads the lab.

## No screenshots of slides

A project's evidence gets rebuilt in the page's own materials rather than
cut out of the deck it first appeared in. A screenshot carries the slide's
white card onto the cream sheet, goes soft when the sheet is dark, and
turns text into a picture of text.

Three ways, by what the thing is. A drawing becomes ink: `lab/ink/split.py`
splits the scan into an alpha mask for the pen and one for the red, and
`work/drawing.html` fills them with `--ink` and `--orange`, so the paper
behind it is the page's own. An interface gets set as type and rules —
`work/avec-ui.html` — which is sharp at any size, reads aloud as words, and
follows the theme; `lab/avec-shot/` renders a still of it for the project
grid, because a tile needs a picture. Notes, boards and diagrams get laid
out as real elements — `work/avec-board.html` — keeping their colour coding
but mixed down to sit on the paper, and remixed for the dark sheet.

Photographs of people and places stay photographs; they are only cut free
of the slide's background and labels.

## Research posters

One poster per paper, pinned to the sheet at a slight tilt, two columns
with the second dropped, one column on phones. The grid runs wider than the
reading column (up to `--wide`) so the authors stay readable. Each poster is
one ground (navy, orange or cream), the words the owner chose to emphasize
set as wide as the poster, one picture of the paper's idea, then the rest
of the title, the authors and the venue as text. Fraunces only; no Anton.

The versions are drawn in `lab/research-posters/` (`posters.js`; `pick` on
each paper is the one in use). `node lab/research-posters/export.js` bakes
the picks into `_includes/work/posters/<slug>.html`, where the slug is the
project page's file name. The big words get fixed `cqw` sizes from `SIZES`
in export.js, so production runs no JS. When the words or the face change,
re-measure them in the lab and update `SIZES`. Pictures live in
`assets/images/research/`. A new Research project needs a poster, or its
include is missing and the build fails.

The poster is `aria-hidden`; the link around it names the paper and venue.
Hovering straightens the tilt (not under reduced motion).

## Videography

Each film is one still under one title treatment. In `pages/Hobbies.md`:
`frame` picks one of the three stills YouTube keeps from inside the video
(or `still:` for your own), `|` breaks the title, `c` is its colour, and
The home page shows the same full-screen list (`_includes/films.html`).

## The Watson essay

A photo essay after Chicago Current: one full-bleed cover, then one chapter
per country. Each chapter has its own background colour, and the page fades
between them as you scroll. Everything lives in `_data/watson.yml`:

- `cover.photo`, the `fellowship` quote, then `intro` / `outro` (paragraphs and a photo; `outro` also takes a `color`).
- Each stop has `place`, `color` (the chapter background), `tone`
  (`light` or `dark`: which ink sits on that colour, and the rail turns white
  on dark), `layout`, `photos`, an optional `quote` (a pull quote) and its
  `paragraphs`.
- `layout: pair` puts the first paragraph under the place name, then the
  photos (one alone runs wide; a second sits beside it, lower), then the
  remaining paragraphs. A stop with no photos yet shows only its writing.
  `layout: strip` pins the chapter on wide screens and moves its photos
  sideways while you scroll down; on a phone the photos sit in a row you
  swipe.
- A photo is `{src, alt, caption}`. Export web copies (about 2000px on the
  long edge, JPEG) into `assets/images/watson/web/`; the originals stay in
  `assets/images/watson/`.
- In dark mode, light chapters mix 14% of their colour into the sheet, so
  the order of the colours still reads at night.

## Project thumbnails: one papercut series

No longer shown on the project grid (replaced by real photos, owner,
12 Dec 2026); kept here in case the series is used again. Every project
has a cut-paper image from one series. Each is a deep-blue sheet with the project's object
cut out of it, dark ink showing through, and one orange piece underneath.
They were made in the paper lab and picked by the owner on 12 Dec 2026
(Papercut mode).

- **Front matter:** `thumbnail:` on each project. `image:` stays in the
  social preview; `teaser:` (falling back to `image:`) is the wide figure
  on a paper's page.
- **Constraints:** `lab/paper/RULES.md`. Generator: `/lab/paper/` (see
  `lab/paper/README.md`). Saved look: `_data/paper.json`.
- **Re-render all fourteen** after changing the look or a motif:
  `W=1000 H=1000 LAB=http://localhost:4711/lab/paper/ bash lab/paper/export.sh`
  writes square `assets/images/paper/<slug>.jpg`.
- **A new project** needs a motif in `lab/paper/motifs.js` (one object from
  the actual work: no faces, lightbulbs, brains or text), then an export,
  `node lab/v2/export-pens.js`, and a `thumbnail:` line.

## Accessibility

- Every staged element is visible without JS and under reduced motion.
- One `h1` per page; the films page has a visually hidden one.
- Tap targets in the phone bar are 44px; focus rings are orange.
- Drawings and research posters are decorative (`aria-hidden`); photos carry alt text.

## Copy still in draft

Written during the prototype, waiting for the owner's own words: "Say
hello" and the 404 line. The hello is the full name and the
one-line intro, with a pen arrow down to the research (drawing tries live in
`lab/hello/`).

## The saddle stitch

The site's one line, from the leatherwork: slanted stitches in waxed tan
thread (`--thread`) wherever a rule would go: list rows, the project
grid, the footer, "Next project", `hr`, the rail's track, and link
underlines in prose (blue thread). The stitch is a mask (`--stitch-x`,
`--stitch-y`), so the thread takes its colour from the theme. The rail's
lit stitches snap to the 9px stitch so they land on the track's own.
Don't add solid rules; tables keep theirs because they're data.

## The sign-off

Home has no footer, so the sign-off ends the page: the balloon, "Say
hello", the Email button and the links (`_includes/elsewhere.html`,
shared with the footer elsewhere). Ink on the sheet like everything
above it, no photo; the links wear the stitched underline.

It reads down the reading column's left edge, in line with the hello and
the section titles — the page keeps one margin from top to bottom. The
balloon hangs left by 36px so its *drawn* ink meets that margin, not its
box: the paths start 24 units inside the pen's `-50 -50 100 100` viewBox.
Below 860px it hangs by 24px and shrinks to 120px, because the column is
only 24px off the window there and a wider overhang would be cut off.
