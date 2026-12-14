# Design system: a sheet of paper on a table

One sheet of paper on a warm table. A fixed rail on the left (after
Venice.inc), one calm reading column at a generous size, pen drawings for
personality, films under one poster title (after NEON), and project pages
on a 12-column grid. Things arrive in order as you reach them.
Picked by the owner from the `/lab/v2/` prototype on 12 Dec 2026.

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
| Body | Newsreader, 19px | everything you read |
| Display | Fraunces (SOFT, WONK axes, wght 300–900) | the hello, titles, section heads, the research posters |
| Data | IBM Plex Mono, sentence case | tags, venues, dates: things that are data, nothing else |
| Film titles | Anton, uppercase | films only |

**No small uppercase labels.** Section heads are real headings in Fraunces
("Research", "Projects", "Videography"), crumbs and meta are quiet
serif. Uppercase is kept for the film titles and their chips only (the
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
- **Project grid** 12 columns, 28px gutter, up to 76rem, never drawn:
  the owner had the hairlines and the Grid button removed. Each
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
  one poster per paper, held by a safety pin (see Research posters).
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

## Research posters

One poster per paper, held to the sheet by a steel safety pin through its
top (`.pin`, drawn in `assets/images/safety-pin.svg`) at a slight tilt, two columns
with the second dropped, one column on phones. The grid runs wider than the
reading column (up to `--wide`) so the authors stay readable. Each poster is
one ground (navy, orange or cream), the words the owner chose to emphasize
set as wide as the poster, one picture of the paper's idea, then the rest
of the title, the authors and the venue as text. Fraunces only; no Anton.

- **A research picture is drawn new to show the paper's one core idea,
  never a crop or screenshot of a figure from the paper.** Existing figures
  are reference only. CapSmith, for example, shows one cat photo under
  several caption variations, because the tool suggests caption variations;
  the paper's single "whatchadoin" frame didn't say that.
- **It uses as few parts as the idea needs:** no text labels, ticks, legends
  or extra icons, and one simple motion or none.
  Why: "i want to keep things as simple as possible"; the picture has to
  say what the paper is about at a glance.
  <!-- 14 Dec 2026: "instead of just getting a cropped screenshot from one of the figures I need you to actually regenerate the figure itself"; "as I've said before the poster should show the main idea of the paper"; "we dont need the text … or the ruler ticks. i want to keep things as simple as possible" -->
- **One or two large things, not three or more small ones.** A row of small
  equal pieces reads as a diagram; one big one reads as a picture. If the
  idea seems to need three, it is being spelled out rather than shown.
  Why (inferred): three small icons were each legible and the group still
  said nothing from across the page.
  <!-- 14 Dec 2026: "maybe we need like a 1-2 big icons not three small ones" -->

The versions are drawn in `lab/research-posters/` (`posters.js`; `pick` on
each paper is the one in use). `node lab/research-posters/export.js` bakes
the picks into `_includes/work/posters/<slug>.html`, where the slug is the
project page's file name. The big words get fixed `cqw` sizes from `SIZES`
in export.js, so production runs no JS. When the words or the face change,
re-measure them in the lab and update `SIZES`. Pictures live in
`assets/images/research/`. A new Research project needs a poster, or its
include is missing and the build fails.

The poster is `aria-hidden`; the link around it names the paper and venue.
Hovering straightens the tilt (not under reduced motion). The owner turned
down a pushpin and a clothespin ("look so fake") before the safety pin.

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
  the actual work, by the motif rule under Craft), then an export,
  `node lab/v2/export-pens.js`, and a `thumbnail:` line.

## Accessibility

- Every staged element is visible without JS and under reduced motion.
- One `h1` per page; the films page has a visually hidden one.
- Tap targets in the phone bar are 44px; focus rings are orange.
- Drawings and research posters are decorative (`aria-hidden`); photos carry alt text.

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

- **Craft motifs (stitches, embroidery, pins, paper, labels) look handmade.**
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

## The stem stitch

The site's one line, from the embroidery: a stem stitch in tan thread
(`--thread`), short slanted stitches that overlap like a twisted rope,
wherever a rule would go: list rows, the project grid, the footer, "Next
project", `hr`, blockquotes, and the rail's track. Link underlines in prose
and the sign-off are a running stitch: uneven dashes in blue thread
(`--stitch-link`, `--stitch-link-hover`). It replaced the saddle stitch from
the leatherwork on 14 Dec 2026.

The stitches are masks (`--stitch-x`, `--stitch-y`), so the thread takes its
colour from the theme. Each tile repeats every 240px (links every 120px),
with every stitch varied, so the repeat doesn't show. The tiles were drawn
by a seeded script; regenerate them rather than hand-editing the data URIs.
The rail's lit stitches must line up with the track's own (`light()` in
`site.js`). Don't add solid rules; tables keep theirs because they're data.

The project filters are woven fabric labels, sewn at both ends: cream with
the chosen one navy in light mode, slate with the chosen one cream in dark.

## Embroidery: "I am also ___"

The hello is the photo and the bio. The bio ends "I am also ___", and the
word rolls up out of its slot every 2.6s, inline in the sentence. The
photo's embroidery changes with it, after Yumiko Higuchi. The words are the
owner's, as written, in `assets/js/hello-iam.js`. The embroidery is drawn by
`assets/js/iam.js` from the versions saved in `lab/hello-photo/iam/`
(`_data/hello-iam.json`).

- **One or two big objects, by the motif rule under Craft**, arranged the
  way they'd lie in life: popcorn scattered, mushrooms standing on the ground
  and nested so their shapes fit. Use real, everyday varieties. Use one
  colour per object unless the real thing has two.
  Why: composed the way Higuchi composes.
  <!-- 14 Dec 2026: "the icons need to look less cliche … how higuchi creates the visual language"; "popcorns themselves spread around not like in a bucket"; "i dont like lab flask"; "the red one does not look edible"; "why the dual colors?"; "try to make them upright"; "they need to fit together" -->
- **An idea with no single honest object is carried by colour or by loose
  pieces, never by the stock symbol or by words.** Francophile is French
  colours without the flag's stripes (no beret, no "ça va ?"); Cinephile is
  loose popcorn (no film strip).
- **The embroidery makes its own edge.** No frames, borders, torn paper or
  film strips around it, and how much of the photo's edge it covers varies
  from one word to the next, so it is not always a full frame.
  Why: it has to stay subtle ("needs to be suble"), and a frame turns it
  into a sticker.
  <!-- 14 Dec 2026: "no torn paper border the embroidery makes the border. needs to be suble so like popcorn no film strip. for francophile no beret or words just french colors but not the flag directly"; "there needs to be variability so that its not always a full frame around it" -->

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
