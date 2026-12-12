# Résumé and CV

Two HTML files printed to PDF. They use the site's own type and ink
(Fraunces, Newsreader, IBM Plex Mono; the tokens from `DESIGN.md`), so
the paper and the website look like the same person made them.

| File | Prints to | Shape |
|---|---|---|
| `resume.html` | `assets/pdf/resume.pdf` | One page, two columns, after Holly Huey's résumé |
| `cv.html` | `assets/pdf/cv.pdf` | Everything, date gutter on the left, after Michelle Lam's CV |
| `paper.css` | — | What they share: tokens, faces, headings, bullets |
| `fonts/` | — | The three faces, self-hosted, so a print never waits on the network |

## Printing them

```
./cv/build.sh          # both
./cv/build.sh resume   # just one
```

It drives headless Chrome. The PDFs land in `assets/pdf/`, which is what
the rail and the home page link to.

## Keeping the résumé to one page

The résumé is pinned to exactly one page (`.sheet--page { height: 11in }`
in `paper.css`), because Chrome will otherwise shunt the whole two-column
grid onto a second page the moment it thinks it won't fit. That means
**content past the bottom is silently cut**, so after adding anything,
open `resume.html` in a browser and check both columns still end above
the line:

```
await document.fonts.ready;
const sh = document.querySelector('.sheet'), top = sh.getBoundingClientRect().top;
[...document.querySelectorAll('.col')].map(c => c.getBoundingClientRect().bottom - top);
// both numbers must stay under 1027
```

The CV has no such limit; it runs as long as it needs to.
