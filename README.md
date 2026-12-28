# Ried documentation · دليل رياد

The documentation site for **Ried (رياد)**, the Salla theme by Binary Moon. It is plain static
HTML in Arabic (`ar/`, the default) and English (`en/`), with a page for every home page block
and every theme settings group, screenshots, how-to steps and a blog post.

Open `index.html` in a browser, or serve the folder with any static server:

```sh
python3 -m http.server 5190   # then http://localhost:5190
```

It can be hosted as is on GitHub Pages or any static host. No build step is needed to view it.

## Layout

| Path | What |
|---|---|
| `index.html` | Language picker, redirects to `ar/` |
| `ar/`, `en/` | The pages: overview, getting started, `blocks/*`, `settings/*`, `blog/*` |
| `assets/` | `docs.css`, `docs.js`, favicon, and the WebP screenshots in `assets/shots/` |
| `content/` | Source text: `manifest.json` (from the theme), `en.json` (Arabic → English), intros, shot captions and the hand-written pages in `content/pages/` |
| `tools/` | Optional scripts to regenerate everything (not needed to view or host the site) |

## Regenerating

The pages are generated from the theme's `twilight.json`, so the docs follow the theme. Every
`tools/` script expects the theme at `~/salem-salla-theme` and, for screenshots, its dev server
running on `localhost:5173`.

```sh
node tools/extract.mjs          # twilight.json → content/manifest.json
node tools/build.mjs            # content/ → ar/ and en/ pages (reports untranslated strings)
node tools/linkcheck.mjs        # every link and image resolves, every ar page has an en twin
```

New or changed Arabic strings in the theme need an English entry in `content/en.json`; the build
lists any that are missing.

### Screenshots

```sh
cp ~/salem-salla-theme/twilight.preview.json tools/.backup/   # once: keep your editor state
node tools/products.mjs         # the dev store's product photos → tools/raw-products.json
node tools/compose.mjs          # wide hero/banner images from those photos
python3 -m http.server 5190 &   # serves the composed images to the dev server
node tools/showcase.mjs         # showcase layout into the theme's twilight.preview.json
node tools/shoot.mjs blocks     # every block, desktop + mobile
node tools/shoot.mjs depth ring # the 3D block mid-motion (DEPTH_EFFECT=tunnel|tilt for the others)
node tools/editor.mjs blocks    # each block's editor panel
node tools/editor.mjs settings  # each settings group's editor panel
node tools/settings-shots.mjs   # storefront results of the settings
node tools/webp.mjs             # tools/raw/shots → assets/shots (WebP)
node tools/showcase.mjs --restore
```

`twilight.preview.json` is the theme's local editor state (git-ignored there); `--restore` puts
your own back. Salla rate-limits the store API: if pages start failing with HTTP 429, wait a few
minutes. `tools/settings-shots.mjs` pauses between pages for this reason (`PAUSE=ms`).

## Support

Binary Moon · [binarymoon.tech](https://binarymoon.tech) · WhatsApp +216 56 939 453 ·
contact@binarymoon.tech
