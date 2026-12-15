# Physicamind website

A static site built with [Astro](https://astro.build). The pages are plain HTML and CSS. The
animations are plain JavaScript drawn on canvas, with no framework.

## Run it locally

Needs Node 22.23.4 or later.

```bash
npm install
npm run dev        # http://localhost:4321, updates as you edit
npm run build      # writes the site to dist/
npm run preview    # serves dist/
```

## Where things are

| To change | Edit |
|---|---|
| Contact email, CV form address, search indexing | `src/site.config.ts` |
| Page text | `src/pages/` (one file per page) |
| Header, footer, page metadata | `src/layouts/BaseLayout.astro` |
| Icons | `src/components/Icon.astro` |
| Styles | `src/styles/styles.css` (one section per page) |
| Film, images, favicon | `public/assets/` |

Scripts in `src/scripts/`:

| Page | Scripts |
|---|---|
| Every page | `navigation.js` |
| Home | `film-player.js` |
| About | `tabs.js`, `feedback-loop.js` |
| Technology | `architecture-zoom.js` (camera), `architecture-scenes.js` (atom to chiplet package), `instruments.js` (four capability figures) |
| Careers | `cv-form.js`, `ilt-plate.js` (drawing), `ilt-model.js` (inverse lithography), `ilt-worker.js` |
| Contact | `contact-art.js` |

All canvas animations use `animate()` from `src/lib/canvas.js`. It handles resizing, stops
off-screen animations, and shows a still image to visitors who prefer reduced motion.

## Before the official launch

Set these in `src/site.config.ts`:

1. `contactEmail` is a placeholder.
2. `careersFormAction` is empty, so the CV form sends nothing.
3. `allowIndexing` is `false`, so search engines skip the site.

## Publish

Each push to `main` runs `.github/workflows/deploy.yml`, which builds the site and publishes it on
GitHub Pages. The workflow reads the address from the repository's Pages settings, so a custom
domain set there works without code changes.
