# One Book One Life — website

Static website of the **One Book One Life** project: illustrated children's books written by students, read online in a page-turning flipbook, and children's testimonies on the school of 2050.
Built with [Hexo](https://hexo.io) and a custom theme (`themes/obol`) based on the visual identity of the original site (onebookonelife.cyu.fr, 2021–2025).

## Run it locally

```bash
npm install
npm run server        # http://localhost:4000
```

## Add a book

```bash
npm run new-book -- "Bob saves the ocean"
```

This creates `source/books/bob-saves-the-ocean/index.md`. Fill in the front matter, then put in the same folder:

| File | What |
|---|---|
| `cover.png` (or `.jpg`) | square cover, ~800×800 px |
| `en.pdf`, `fr.pdf`… | one PDF per language, listed under `editions` |
| `author-note.pdf` | optional, referenced by `author_note` |

The first edition opens by default; readers can switch language above the book. PDFs should be exported **one page per PDF page** (not as double-page spreads).

## Testimonies

Edit `source/_data/testimonies.yml`. Each entry needs a YouTube video id; videos only load when clicked, from `youtube-nocookie.com`. Add `hidden: true` to keep an entry without showing it.

## News

Add a Markdown file in `source/_posts/` (see the existing ones for the front matter). Use `<!-- more -->` to mark the end of the excerpt.

## Deploy to GitHub Pages

Deployment is automatic: every push to `main` runs `.github/workflows/pages.yml`, which builds the site and publishes it.
In the repository: **Settings → Pages → Source: GitHub Actions**. The workflow takes the address from GitHub Pages itself, so the site works both at `https://<user>.github.io/<repo>/` and on a custom domain.

## Credits

- Flipbook: [pdf.js](https://mozilla.github.io/pdf.js/) (Apache-2.0) and [StPageFlip](https://github.com/Nodlik/StPageFlip) (MIT) — copies in `themes/obol/source/vendor`, refresh them with `npm run vendor` after an update.
- Fonts: Special Elite and Cabin (SIL Open Font License), Marker Mark.
- Illustrations, photos and books: One Book One Life students and contributors.
