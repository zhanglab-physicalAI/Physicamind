// Tests the site rules in AGENTS.md that a script can test. `npm run build` and the deploy run it
// first, so a change that breaks a rule is never published. Run it alone with `npm run check`.
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const files = readdirSync(join(root, 'src'), { recursive: true })
  .map(name => join(root, 'src', name))
  .filter(path => ['.astro', '.js', '.mjs', '.ts', '.css'].includes(extname(path)))
  .map(path => ({ path: relative(root, path).replaceAll('\\', '/'), text: readFileSync(path, 'utf8') }));

const failures = [];
const lineOf = (text, index) => text.slice(0, index).split('\n').length;
function find(rule, pattern, kinds, skip = () => false) {
  for (const file of files) {
    if (!kinds.includes(extname(file.path))) continue;
    for (const match of file.text.matchAll(pattern)) {
      if (!skip(match[0])) failures.push({ rule, where: `${file.path}:${lineOf(file.text, match.index)}`, found: match[0] });
    }
  }
}
// Searches inside every element of a kind, e.g. each <figure>, and reports matches at their own line.
function findInside(rule, block, pattern, skip = () => false) {
  for (const file of files) {
    if (extname(file.path) !== '.astro') continue;
    for (const outer of file.text.matchAll(block)) {
      for (const match of outer[0].matchAll(pattern)) {
        if (!skip(match[0])) failures.push({ rule, where: `${file.path}:${lineOf(file.text, outer.index + match.index)}`, found: match[0] });
      }
    }
  }
}
const scripts = ['.js', '.mjs', '.ts', '.astro'];
const short = text => text.replace(/\s+/g, ' ').slice(0, 70);

// 1. Animations explain themselves: no text in a canvas, no captions or legends.
const noText = 'Rule 1: animations have no text, legends, captions or labels';
find(noText, /\b(fillText|strokeText)\s*\(/g, scripts);
find(noText, /<figcaption\b|<legend\b/g, ['.astro']);
find(noText, /createElement\(\s*['"`](figcaption|legend)['"`]/g, scripts);
// A figure holds only the picture: canvas, video, image, or SVG shapes without text.
const pictureTags = /^(canvas|video|img|picture|source|svg|g|path|rect|circle|ellipse|line|polyline|polygon|defs|lineargradient|radialgradient|stop|use|clippath|mask)$/i;
for (const file of files) {
  if (extname(file.path) !== '.astro') continue;
  for (const figure of file.text.matchAll(/<figure\b[^>]*>([\s\S]*?)<\/figure>/g)) {
    const inner = figure[1], offset = figure.index + figure[0].indexOf(inner);
    for (const tag of inner.matchAll(/<([a-z][\w-]*)\b[^>]*>/gi)) {
      if (!pictureTags.test(tag[1])) failures.push({ rule: noText, where: `${file.path}:${lineOf(file.text, offset + tag.index)}`, found: `<${tag[1]}> inside a figure` });
    }
    const words = inner.replace(/<[^>]*>/g, '').trim();
    if (words) failures.push({ rule: noText, where: `${file.path}:${lineOf(file.text, offset)}`, found: `text inside a figure: ${words}` });
  }
}
// Animation scripts draw pictures only: they write no text into the page and add no elements.
// The form, navigation and tab scripts are the page's own interface and may.
const interfaceScripts = ['src/scripts/cv-form.js', 'src/scripts/navigation.js', 'src/scripts/tabs.js'];
for (const file of files) {
  if (!file.path.startsWith('src/scripts/') || interfaceScripts.includes(file.path)) continue;
  for (const match of file.text.matchAll(/\.(textContent|innerText|innerHTML|outerHTML)\s*=[^=]|insertAdjacent(HTML|Text|Element)\s*\(|\.(append|prepend|before|after|appendChild|insertBefore|replaceWith)\s*\(|createElement\(\s*['"`](?!canvas['"`])\w+/g)) {
    failures.push({ rule: noText, where: `${file.path}:${lineOf(file.text, match.index)}`, found: match[0] });
  }
}

// 2. No controls on animations, and no pause/play button anywhere.
const noControls = 'Rule 2: animations have no controls (progress bar, slider, replay, pause/play, state buttons)';
find(noControls, /type\s*=\s*["']?range\b|<progress\b|<meter\b/g, ['.astro']);
find(noControls, /type\s*=\s*["'`]range\b/g, ['.js', '.mjs', '.ts']);
find(noControls, /motion-control|createElement\(\s*['"`](button|input|select|progress)['"`]/g, scripts);
find(noControls, /<video\b[^>]*\scontrols\b[^>]*>/g, ['.astro']);
findInside(noControls, /<figure\b[\s\S]*?<\/figure>/g, /<(button|input|select|progress|a)\b[^>]*>/g);
findInside(noControls, /<header\b[\s\S]*?<\/header>/g, /<button\b[^>]*>/g, tag => tag.includes('mobile-nav-button'));

// 3. Animations loop by themselves. The home film must carry `loop`.
const loops = 'Rule 3: animations play and loop by themselves';
find(loops, /<video\b[^>]*>/g, ['.astro'], tag => /\sloop\b/.test(tag) && /\smuted\b/.test(tag));

// 5 and 6. Header and footer stay on screen; no width cap on the page.
const css = files.find(file => file.path === 'src/styles/styles.css');
const rule = (selector) => [...css.text.matchAll(new RegExp(`(^|[},\\s])${selector}\\s*\\{([^}]*)\\}`, 'g'))].map(m => m[2]).join(';');
if (!/position:\s*(sticky|fixed)/.test(rule('\\.topbar')))
  failures.push({ rule: 'Rule 5: the header stays on screen', where: css.path, found: '.topbar is not sticky or fixed' });
if (!/position:\s*(sticky|fixed)/.test(rule('footer')))
  failures.push({ rule: 'Rule 5: the footer stays on screen', where: css.path, found: 'footer is not sticky or fixed' });
for (const selector of ['\\.shell', 'main', 'body', '\\.section']) {
  if (/(^|;)\s*max-width\s*:/.test(rule(selector)))
    failures.push({ rule: 'Rule 6: no width cap', where: css.path, found: `${selector.replace('\\', '')} has a max-width` });
}

if (failures.length) {
  console.error(`\nThe site breaks ${failures.length === 1 ? 'a rule' : `rules in ${failures.length} places`}. See AGENTS.md.\n`);
  for (const { rule, where, found } of failures) console.error(`  ${rule}\n    ${where}  ${short(found)}\n`);
  process.exit(1);
}
console.log(`Site rules: all checks pass (${files.length} files). See AGENTS.md.`);
