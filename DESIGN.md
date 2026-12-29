# Design system: real photographs on a plain page

A professional researcher with a personality. White pages, one typeface,
and the owner's own photographs and work shown large. The personality is in
the pictures, never in props: no pins, tilted cards, paper, stitching or
fabric. Picked by the owner from four mockups on 29 Dec 2026, replacing the
"sheet of paper on a table" look of 12 Dec.
<!-- 29 Dec 2026: "overall i think the website looks tacky -- espeically the paper pins and the posters tilted can you make them look more professional? The vibe is a professional researcher but one with a personality and creativity"; picked "1, the sea photo" -->

## Restraint

- **Build the simplest version.** No motion, interaction mechanics or
  decorative structure (grid overlays, colour bands, extra layers) the owner
  didn't ask for. A rotating or decorative element is subtle and sits
  inline; it is never the headline.
  Why: "keep things as simple as possible." Anything added without a
  reason reads as engineered rather than personal.
  <!-- 12–14 Dec 2026: "I like the pins … but I dont like the motion"; "i want less complex animations less things … as simple as possible"; "you overengineered"; "dont make it so obvious it should be more suble"; "are the layout lines in project pages intentional? get rid of those"; "was this two color on the right intentional?" -->

## Where things live

| What | Where |
|---|---|
| All styles (tokens, dark mode, every component) | `assets/css/site.css` (plain CSS, copied as-is: no Sass) |
| Behaviour (staging, pens, bar, films, galleries, theme) | `assets/js/site.js` |
| The shell: bar + page + footer | `_layouts/default.html`, `_includes/topbar.html`, `_includes/footer.html` |
| Bar items | `nav:` in `_config.yml` (`spy:` = home section that marks it) |
| Home | `_includes/landing.html` |
| Research rows / project grid | `_includes/work/research.html` (pictures in `_includes/work/pictures/`), `_includes/work/tiles.html` |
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
| `--sheet` | `#FFFFFF` | `#0E1A21` | The page |
| `--ink` | `#10212B` | `#E9EFF2` | Text, primary pill |
| `--ink-soft` | `#4A5B66` | `#B3C0C7` | Secondary text |
| `--ink-faint` | `#667680` | `#8B9BA4` | Labels, meta (passes 4.5:1) |
| `--rule` | `#DFE5E8` | `#24343D` | Hairlines |
| `--blue-deep` | `#0B6480` | `#8CCBE0` | The sea in the opening photo: links, venues, pen drawings |
| `--orange` | `#E96629` | `#F07A44` | One stroke per drawing, focus rings |

Dark mode follows the system until the bar's sun/moon button is pressed;
the choice is kept in `localStorage`.

- **Every new colour gets a dark-mode value in both places:**
  `:root[data-theme="dark"]` and the `prefers-color-scheme: dark` block
  (`:root:not([data-theme])`). Look at the component in both themes before
  calling it done. A colour that is meant to stay the same in both themes
  carries the comment `/* same in both themes */`.
  `python3 lab/check-dark.py` lists the rules that break this.
  Why: a colour that stays the same in dark mode looks off on the dark sheet,
  and a white background around a picture shows as a box.
  <!-- 14 Dec 2026: "the project tags in dark mode look off bcs they are the same color in light mode"; "no white background but rather shown direclty on the current background color (cream or navy in dark mode)" -->

## Type

| Role | Face | Where |
|---|---|---|
| Body | Roboto Light (300), 19px; Regular (400) for small or grey text | everything you read |
| Display | Roboto Medium (500), tight | the name, page titles, section heads |
| Small titles | Roboto Regular (400) | papers and projects in a list |
| Data | IBM Plex Mono, sentence case | tags, venues, dates: things that are data, nothing else |
| Film titles | Anton, uppercase | films only |

Roboto is after stsirtsis.github.io (owner, 29 Dec 2026); it replaced
Newsreader and Fraunces.
<!-- 29 Dec 2026: "Can we also use the fonts used in https://stsirtsis.github.io/ ?" -->

**No small uppercase labels.** Section heads are real headings in the display face
("Research", "Projects", "Videography"), crumbs and meta are quiet
body text. Uppercase is kept for the film titles and their chips only (the
NEON reference). Tracked uppercase mono everywhere read as AI-generated
(owner, 12 Dec 2026).

The one exception is **a reconstructed interface (`.uimock`), which keeps
whatever case the real tool used** — AVEC's title bar and its box labels
are uppercase because they are uppercase in the tool. The rule is about
the site's own voice; a record of someone else's screen is a quotation,
and changing its case would make it a worse record. It applies only to a
rebuilt interface, not to anything the site says in its own words.

`sh lab/check-uppercase.sh` fails on `text-transform: uppercase` in
`site.css` outside `.film__`, `.films-intro` and `.uimock`.
<!-- 12 Dec 2026: "things like \"THING'S IVE BUILT\" seem ai generated" -->
<!-- 14 Dec 2026: exception agreed for the AVEC mock -->

**Tags, not kickers.** Projects carry one of four tags (`tags:` in front
matter): Narrative, Hardware, Craft, Other. Narrative is the work that
tells a story — the Watson year, the two AR pieces, the food
visualisation. They are the filters above the project grid and nowhere
else: no chips on the cards or the project pages, and never a line above
a title. "Made with" (`tools:`) is a separate line on the project page.
Posts use the same tag style for their own tags.

**The rotating "I am also ___" word is set upright, never italic.**
Why: italics made the inserted word stand out too much.
<!-- 14 Dec 2026: "no italics" -->

## Layout

- **One margin, `--pad`,** down the left of every page: the bar, the name,
  the section titles, the pictures and the project pages all start on it.
  20px on a phone, 72px on a laptop; the page stops growing at 1296px.
- **Bar** 64px, fixed across the top: the pages and the theme button. White
  text on clear over a photo (`.on-dark`, set in site.js), the page's own
  colour elsewhere.
- **The opening** is one full-width photo with the name and bio over the
  water (`assets/images/hello/sea.jpg`). It has no frame and nothing drawn
  on it.
- **Research** is one row per paper: picture, then title, authors, venue.
- **Projects** are an even three-column grid (two, then one, on narrower
  screens): `tile:` in front matter, cropped to 3:2, the name, the year. In
  colour, and square-cornered. A `.mp4` there plays muted on a loop, with a
  `.jpg` of the same name as its poster. Export stills about 1000px wide
  into `assets/images/tiles/`. The `tags:` drive the filters: leaving
  entries fade and shrink, arriving ones grow, the rest glide (550ms).
- **Reading column** 44rem, for stories and other plain pages.
- **Project grid** 12 columns, 28px gutter, up to 1296px, never drawn:
  the owner had the hairlines and the Grid button removed. Each
  top-level markdown heading becomes a section: heading sticky in columns
  1–5, text in 7–12. Text before the first heading sits in 7–12; pictures,
  galleries and videos there span all 12.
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
- **Hover is plain CSS `:hover`.** Whatever is under the cursor responds,
  including when the page scrolls under a still cursor. No JS hover intent,
  hover delays, or turning hover off while scrolling, even where an
  interaction skill (emil-interaction-details) says otherwise. Hover effects
  sit behind `@media (hover: hover) and (pointer: fine)`; touch gets the
  resting colour state, not a hover stand-in.
  Why: "Scrolling under a still cursor: should actually change the color".
  The JS version was overengineered.
  <!-- 14 Dec 2026: "i think Scrolling under a still cursor: should actually change the color so you overengineered" -->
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

## Research pictures

One picture per paper in `_includes/work/pictures/<slug>.html`, where the
slug is the project page's file name. A new Research project needs one, or
its include is missing and the build fails. A real photograph of the work
comes first; without one, a drawing or cut-out on one flat colour.

- **A picture shows the paper's one core idea, never a crop of a figure
  from the paper.** CapSmith shows one cat photo under four captions,
  because the tool suggests caption variations.
- **It uses as few parts as the idea needs:** no labels, ticks, legends or
  extra icons, and one or two large things, not three or more small ones.
  <!-- 14 Dec 2026: "instead of just getting a cropped screenshot from one of the figures I need you to actually regenerate the figure itself"; "the poster should show the main idea of the paper"; "we dont need the text … or the ruler ticks. i want to keep things as simple as possible"; "maybe we need like a 1-2 big icons not three small ones" -->
- **Straight, flat and in line:** no tilt, pins or shadows.

The posters these replaced are kept in `lab/research-posters/`.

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
  (`light` or `dark`: which ink sits on that colour, and the bar turns white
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
  the actual work, by the motif rule under Craft), then an export,
  `node lab/v2/export-pens.js`, and a `thumbnail:` line.

## Accessibility

- Every staged element is visible without JS and under reduced motion.
- One `h1` per page; the films page has a visually hidden one.
- Tap targets in the phone bar are 44px; focus rings are orange.
- Drawings and research pictures are decorative (`aria-hidden`); photos carry alt text.

## Copy

- **Never write voice copy:** descriptions, taglines, captions, or headings
  with personality. Leave the field empty and say it is open, or use the
  owner's exact words. Keep page text to the minimum the work needs.
  Structural labels and alt text are fine.
  Why: she would rather leave it empty than show text she didn't write, and
  the work should speak for itself.
  <!-- 12 Dec 2026: "dont make up text like this id rather leave it empty"; "theres also too much text let the work speak for itself"; "for the first line lets just have my full name"; a dozen "get rid of …" cuts of written lines -->
- **An author list is the names in paper order with the owner's in bold, and
  nothing else:** no "with …", no "sole author", no department or degree
  ("in Mechanical Engineering"). This holds on paper pages, posters, project
  pages and the CV.
  Why (inferred): the list states who wrote it; framing her role around it
  reads as padding.
  <!-- 12 Dec 2026: "get rid of 'with ....' just list the authors with my name bolded"; "get rid of sole author"; "get rid of in Mechanical Engineering" -->
- **Before writing a section heading, look for one that already exists.**
  `grep -h '^## ' _projects/*.md | sort -u` and reuse the wording of a
  heading that does the same job, capitals and all ("The goal", not "The
  Goal" or "Our aim"). Invent one only when nothing matches, and then use
  it everywhere that section recurs. Project pages run on `##`; the single
  `#` at the top is the page's own title.
  Why (inferred): the project pages are read as a set, so two wordings for
  the same section make them look assembled by different people.
  <!-- 14 Dec 2026: "Have a header 'The Goal' or smth like that in a different project page we used 'The goal' i think please check" -->

Still waiting for the owner's own words: "Say hello" and the 404 line.

## Craft

- **Craft appears as photographs of the real thing** (the dress, the leather
  bag), not as decoration on the page. If a drawn craft motif is ever asked
  for again, it looks handmade.
  Stitch length, angle and spacing vary; no pattern visibly repeats at under
  about 200px. A real object is drawn as that object (a steel safety pin, an
  edible mushroom), never a rough CSS stand-in.
  Why: the site's personality comes from the owner's actual crafts, so
  anything machine-regular or toy-like undercuts it.
  <!-- 14 Dec 2026: "These embroidery look more like machine stitches"; "the clothes pin look so fake"; "They all look SO bad and artificial"; "cozy homey and craftsmanship not cheap" -->
- **A motif is a specific object out of the actual work, never the stock
  symbol for its subject.** French colours, not a beret or the tricolore;
  the mushrooms the piece is about, not a generic toadstool; no flags,
  faces, lightbulbs, brains or text. If the drawing would work just as well
  for any other project on the same subject, it is the wrong drawing.
  Why: the stock symbol names the category; the object says what the work
  actually is.
  <!-- 13–14 Dec 2026: "no beret or words just french colors but not the flag directly"; "the icons need to look less cliche"; "popcorns themselves spread around not like in a bucket" -->
- **Before showing a drawn object (a pin, stitches, an icon, a motif),
  render it at the size it will ship and compare it side by side with a
  photo of the real thing.** Fix what doesn't match before the owner sees it.
  When she names a reference — an artist, a technique, a particular picture
  — open that reference and compare against it. Never work from a memory of
  it, and when she says it still doesn't match, look again before changing
  anything.
  Why (inferred): the clothespin, the stitches and the retro icons were each
  judged fake or ugly at full size, which a small preview had hidden; the
  mushrooms and the vegetables were each wrong twice in a row against a
  reference that was open the whole time.
  <!-- 14 Dec 2026: "the clothes pin look so fake"; "These embroidery look more like machine stitches"; "these look too ugly when big"; "thats not how higuchi does it look at the picture again carefully"; "they dont look like higuchi's mushrooms why?" -->

## Lines and links

A plain 1px `--rule` line between rows in a list and above the footer.
Links in prose are underlined. No stitched lines.

## The hello: "I am also ___"

The bio ends "I am also ___", and the word rolls up out of its slot every
2.6s, inline in the sentence. The words are the owner's, as written, in
`assets/js/hello-iam.js`. The bio's height is held, so the name does not
move when a longer word wraps. On a phone the photo shifts to keep the face
in view and darkens behind the text.

The earlier embroidered portrait's code (`assets/js/iam.js`) stays for
`lab/hello-photo/iam/`; no page loads it.

## The sign-off

Home has no footer, so the sign-off ends the page: the balloon, "Say
hello", the Email button and the links (`_includes/elsewhere.html`, shared
with the footer elsewhere), on the page's one left margin. The balloon hangs
left by 36px (20px on a phone) so its drawn ink meets that margin.
