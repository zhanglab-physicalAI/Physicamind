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
| Web server settings, server setup | `server/` |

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
and publishes it in two places. If the check fails, nothing is published.

- **GitHub Pages**, at the address in the repository's Pages settings.
- **Our own server**: the workflow puts the site, built for `physicamind.com`, in the release named
  "Website package". The server looks there every 2 minutes and switches to a new version by itself.
  No passwords or keys are involved. If a package is faulty, the server keeps the version it has.

## Our own server

An Amazon Lightsail server with Ubuntu and the web server [Caddy](https://caddyserver.com). To set up a new one:

1. In [Lightsail](https://lightsail.aws.amazon.com), choose **Create instance**: Linux/Unix, OS Only,
   Ubuntu 24.04, dual-stack, the plan with 1 GB memory. Under **Add launch script**, paste:

   ```bash
   curl -fsSL https://raw.githubusercontent.com/zhanglab-physicalAI/Physicamind/main/server/setup.sh -o /root/setup.sh && bash /root/setup.sh
   ```

2. Under **Networking**, create a static IP and attach it to the instance. Without it, the address
   changes when the instance is stopped and started.
3. On the instance's own **Networking** tab, add the rule **HTTPS** (TCP 443) to the IPv4 firewall.
4. After about 5 minutes the site is at `http://` followed by the static IP.
5. In the domain's DNS, add two A records, `@` and `www`, with the static IP. Leave the email
   records as they are. HTTPS starts by itself on the first visit, which takes a few seconds longer.

To use another domain name, change it in `server/Caddyfile` and in `SITE_URL` in the workflow. Both reach the
server with the next push. Changes to `server/setup.sh` don't: run it again on the server.
The server installs security updates by itself and restarts at 09:00 UTC when one needs it.
