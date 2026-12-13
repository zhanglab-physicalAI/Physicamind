# Physicamind website

Static site built with [Astro](https://astro.build). The output is plain HTML, CSS and the
original vanilla JavaScript animations. No JavaScript framework is sent to the browser.

## Run locally

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # writes the static site to dist/
npm run preview    # serves dist/
```

Node 22 or later.

## Where things are

| What | File |
|---|---|
| Settings: contact email, CV form endpoint, search indexing | `src/site.config.ts` |
| Shared head, header, footer, icons | `src/layouts/BaseLayout.astro` |
| Page text | `src/pages/*.astro` (one file per page) |
| Styles | `src/styles/styles.css` |
| Canvas animations and film player | `src/scripts/*.js` |
| Images, film, favicon (served as-is) | `public/assets/` |

## Template items (not connected yet)

1. **Contact email** – `contactEmail` in `src/site.config.ts` is `contact@example.com`.
   Put the real mailbox on the physicamind-ai4s domain there.
2. **Join Us CV form** – `careersFormAction` in `src/site.config.ts` is empty, so the form
   checks the input but sends nothing. A static host cannot receive files. Put the POST URL of
   a form service that accepts `multipart/form-data` with file uploads. The form sends the
   fields `name`, `email` and `cv`.
3. **Search indexing** – `allowIndexing` is `false`, so every page has `noindex`.
   Set it to `true` after the site moves to the official domain.

## Deploy to GitHub Pages

1. Push this folder to a GitHub repository, branch `main`.
2. In the repository: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Each push to `main` runs `.github/workflows/deploy.yml` and publishes the site at
   `https://<user>.github.io/<repo>/`.

The workflow reads the address and sub-path from GitHub, so you do not edit any path.
For a custom domain later, set it in **Settings → Pages → Custom domain**; the next deploy
uses it automatically.

## Changes from the original hand-written HTML

- Header, footer, icon set and `<head>` are now in one layout instead of five copies.
- CSS and JS file names carry a content hash, so the manual `?v=6` cache keys are gone.
- All internal links and asset paths work under the `/<repo>/` sub-path.
- The careers page inline `<style>` moved into `styles.css`.
- Not carried over (not used by any page): `hero.webp`, `wafer.webp`, `brand-dark.png`.
- Added: canonical URL, Open Graph tags, and a 404 page.
