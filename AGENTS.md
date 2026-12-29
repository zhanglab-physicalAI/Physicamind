# Working on the Physicamind site

Read this before you change anything. It is for everyone who edits the site, people and AI
coding tools alike. Claude Code reads it through `CLAUDE.md`.

## How changes go live

- Pull first: other people push to `main` too.
- Commit and push straight to `main`. There are no branches or pull requests.
- Every push to `main` deploys the live site: https://zhanglab-physicalai.github.io/Physicamind/
  It also sends the site and `server/Caddyfile` to our own server (see README.md).
- `npm run check` tests the rules below that a script can test. It also runs at the start of
  `npm run build` and in the deploy. If it fails, nothing is deployed and the live site stays as it
  was. Fix the change; don't weaken the check.

## Animations

1. **They explain themselves.** No legends, captions, labels, titles, questions, numbers or readouts,
   neither drawn in the canvas (`fillText`, `strokeText`) nor placed under or over it
   (`<figcaption>`, text elements). A `<figure>` holds only the picture: a canvas, video, image or
   SVG shapes without text. Scripts that draw animations write no text into the page and add no
   elements. Describe each figure for screen readers in its `aria-label`.
2. **No controls.** No progress bar, slider, replay button, pause/play button, or buttons that switch
   between states (such as Initial / Optimized). That includes a site-wide pause button in the header.
3. **They play and loop by themselves.** Each animation starts on its own and repeats forever. A zoom
   that goes out comes back in. When the visitor's system asks for reduced motion, show one still
   frame instead (`html[data-motion="paused"]`, set by `src/scripts/motion.js`).
4. **Current IC technology.** Show the chip and its package, not the circuit board, and nothing that
   is decades old (planar transistors, wire bonds, 1990s OPC). Take ideas from what Intel and AMD show
   now, such as gate-all-around and CFET transistors, backside power, chiplets, hybrid bonding, HBM and
   curvilinear masks.

## Layout

5. **Header and footer stay on screen** on every page (sticky). In windows under 560 px tall they
   scroll with the page, so a phone held sideways keeps room for the content.
6. **No width cap.** Content runs to the gutters at every width; no centred box with a `max-width`.
   Sizes are in rem and the root size is `max(100%, 100vw / 120)`, so from 1920 px up the page scales.
7. **Every window size works.** Before pushing, look at each page at small phones (320×568), phones
   held sideways (844×390), tablets (768×1024, 1024×1366), laptops (1280×720, 1366×768) and large
   screens (1920×1080 up to 3840×2160): no sideways scrolling, nothing hidden behind the header or
   footer, nothing cut off.
