# Physicamind website

A static site built with [Astro](https://astro.build). The pages are plain HTML and CSS. The homepage uses
a looping film. The other pages draw animations on canvas with plain JavaScript.

**Before you change anything, read [AGENTS.md](AGENTS.md):** the rules every change must keep, and
how changes go live. `npm run check` tests them, and the deploy stops if it fails.

## Run it locally

Needs Node 22.23.4 or later.

```bash
npm install
npm run dev        # http://localhost:4321, updates as you edit
npm run check      # tests the site rules in AGENTS.md
npm run build      # runs the check, then writes the site to dist/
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
| Every page | `navigation.js`, `motion.js` |
| Home | `film-player.js` (process film and stills) |
| About | `tabs.js`, `instruments.js` (feedback loop) |
| Technology | `architecture-zoom.js` (silicon atom to chiplet package), `instruments.js` (four capability figures) |
| Careers | `cv-form.js`, `careers-art.js` (ring resonator) |
| Contact | `contact-art.js` |

Every animation plays and loops on its own, with no controls, captions, legends or labels: the
pictures explain themselves. With reduced motion turned on, each one shows a still frame.
The homepage plays the complete 36-second film using the video element’s native loop. Check
`#assembly`, `#testing` and `#pcb` to preview the later scenes. Each scene has a matching still
in `public/assets/process*` for visitors who prefer reduced motion.

## Before the official launch

Set these in `src/site.config.ts`:

1. Confirm the `contactEmail` mailbox is ready.
2. `careersFormAction` is empty, so the CV form sends nothing.
3. `allowIndexing` is `false`, so search engines skip the site.

## Publish

Each push to `main` runs `.github/workflows/deploy.yml`, which checks the site rules, builds the site
and publishes it on GitHub Pages. If the check fails, nothing is published. The workflow reads the address from the repository's Pages settings, so a custom
domain set there works without code changes.
