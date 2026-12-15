// Careers page: inverse lithography (ILT). The optimizer in ilt-model.js runs in a worker; each
// iteration it returns shows the mask moving toward curved shapes that print the target.
import { animate, mix, random, reducedMotion, smooth } from '../lib/canvas.js';
import { createOptimizer, iterations, outline, plate, target } from './ilt-model.js';

const figure = document.querySelector('.opc-plate');
const phaseLabel = figure.querySelector('.opc-phase');
const buttons = [...figure.querySelectorAll('[data-correction]')];
const dialog = document.getElementById('cv-dialog');

const outlinePath = polygons => new Path2D(polygons.map(points => `M${points.join(' ')}Z`).join(''));
const targetPath = outlinePath(target);
const coupon = new Path2D('M0 0H167L170 3V105L167 108H2L0 106Z');
const grain = grainTexture();

// Each iteration's mask and print, one byte per grid cell, as they arrive from the worker.
const results = [];
let shown = { amount: -1 };

function receive(result) {
  results[result.iteration] = result;
  refresh();
}

try {
  const worker = new Worker(new URL('./ilt-worker.js', import.meta.url), { type: 'module' });
  worker.addEventListener('message', event => receive(event.data));
} catch {
  // Without workers, compute on the main thread, one iteration per frame.
  const optimizer = createOptimizer();
  const next = () => {
    receive(optimizer.step());
    if (results.length <= iterations) setTimeout(next, 16);
  };
  setTimeout(next);
}

// The outlines at a point between two iterations, from the blend of their fields.
function outlinesAt(amount) {
  if (shown.amount === amount) return shown;
  const position = Math.min(amount * iterations, results.length - 1);
  const a = results[Math.floor(position)], b = results[Math.ceil(position)], t = position % 1;
  const blend = field => Uint8Array.from(a[field], (v, i) => mix(v, b[field][i], t));
  shown = { amount, mask: outlinePath(outline(blend('mask'))), print: outlinePath(outline(blend('print'))) };
  return shown;
}

function grainTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d'), image = ctx.createImageData(256, 256), next = random(1127);
  for (let i = 0; i < image.data.length; i += 4) {
    const value = next(), shade = value < .5 ? 0 : 255;
    image.data.set([shade, shade, shade, Math.floor(value * 128) % 17], i);
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

function gradient(ctx, line, stops) {
  const result = ctx.createLinearGradient(...line);
  for (const [at, color] of stops) result.addColorStop(at, color);
  return result;
}

function fill(ctx, shape, style, dx = 0, dy = 0) {
  ctx.save();
  ctx.translate(dx, dy);
  ctx.fillStyle = style;
  ctx.fill(shape);
  ctx.restore();
}

function stroke(ctx, shape, style, width) {
  ctx.strokeStyle = style;
  ctx.lineWidth = width;
  ctx.stroke(shape);
}

// Covers the current clip region with the grain texture.
function fillGrain(ctx, scale) {
  ctx.save();
  ctx.scale(scale, scale);
  ctx.fillStyle = ctx.createPattern(grain, 'repeat');
  ctx.fillRect(0, 0, plate.width / scale, plate.height / scale);
  ctx.restore();
}

// The plate under the pattern: offset copies for the thickness, then the top face.
function drawPlate(ctx, { thickness, side, edge, stops }) {
  for (let i = thickness; i > 0; i -= .55) fill(ctx, coupon, side, -.13 * i, i);
  fill(ctx, coupon, gradient(ctx, [-6, 82, 173, 11], stops));
  stroke(ctx, coupon, edge, .28);
}

function drawRegistrationMarks(ctx) {
  const marks = new Path2D();
  for (const [x, y] of [[7.4, 7.5], [161, 99.5]]) {
    marks.moveTo(x - 1.6, y);
    marks.lineTo(x + 1.6, y);
    marks.moveTo(x, y - 1.6);
    marks.lineTo(x, y + 1.6);
  }
  stroke(ctx, marks, '#91a3b5a3', .24);
}

const maskPlate = {
  thickness: 3.4, side: '#20596b', edge: '#8baab1',
  stops: [[0, '#192333'], [.23, '#2c3a4b'], [.42, '#3c4a58'], [.57, '#455161'], [.80, '#2c3749'], [1, '#172132']],
};
const siliconPlate = {
  thickness: 2, side: '#172733', edge: '#6c7f8c',
  stops: [[0, '#1a2430'], [.28, '#344652'], [.55, '#293b46'], [.75, '#23323e'], [1, '#182432']],
};

// Bright openings in a thin, dark chromium absorber.
function drawMask(ctx, pattern, glint) {
  fill(ctx, pattern, gradient(ctx, [12 + 5 * glint, 80, 134 + 8 * glint, 15], [
    [0, '#314e7b'], [.2, '#526fa3'], [.38, '#96a9d3'], [.53, '#c7e5ef'], [.61, '#edf8fc'], [.76, '#8bc9e0'], [1, '#69a0c6'],
  ]));
  stroke(ctx, pattern, '#0b263e', .75);
  stroke(ctx, pattern, '#cdeaff', .24);
  fill(ctx, pattern, gradient(ctx, [4, 92, 121, -9], [
    [0, '#84c8ea00'], [.43, '#9ed7ff00'], [.55, '#f1f7ff32'], [.67, '#9ed7ff00'], [1, '#84c8ea00'],
  ]));
}

// Amber resist on silicon, with a shallow bevel and the target outline on top.
function drawPrint(ctx, pattern, glint) {
  ctx.save();
  ctx.shadowColor = '#01040cca';
  ctx.shadowBlur = 4;
  fill(ctx, pattern, '#121b20', .9, 1.4);
  ctx.restore();
  const bevel = gradient(ctx, [4, 70, 150, 12], [
    [0, '#705237'], [.30, '#c18e53'], [.55, '#8a622f'], [.8, '#c6a35e'], [1, '#785b39'],
  ]);
  for (let i = 1.6; i > 0; i -= .31) fill(ctx, pattern, bevel, -.15 * i, i);
  fill(ctx, pattern, gradient(ctx, [12 + 4 * glint, 90, 149 + 7 * glint, 5], [
    [0, '#aa825a'], [.20, '#bd996d'], [.36, '#e2cba0'], [.49, '#f0ddb0'], [.61, '#eed4a1'], [.78, '#be9162'], [1, '#93775c'],
  ]));
  stroke(ctx, pattern, '#b79969', .62);
  stroke(ctx, pattern, '#ffe6b2', .25);
  ctx.save();
  ctx.clip(pattern);
  fillGrain(ctx, .17);
  ctx.restore();
  // The dark under-stroke keeps the target readable over both the resist and the silicon.
  ctx.setLineDash([2.15, 1.72]);
  stroke(ctx, targetPath, '#092c39', .78);
  stroke(ctx, targetPath, '#8bf4f2', .40);
  ctx.setLineDash([]);
}

let elapsed = .22;
let chosen = null; // 0 or 1 after the visitor picks a state, which stops the animation


// One cycle: hold the original, correct it, hold the result, then go back.
function correction() {
  if (chosen !== null) return chosen;
  if (reducedMotion.matches) return 1;
  const t = elapsed % 9.2;
  return t < 6.85 ? smooth((t - .8) / 3.85) : 1 - smooth((t - 6.85) / 2.35);
}

function updateLabels(amount) {
  const phase = amount < .025 ? 'original' : amount > .975 ? 'corrected' : 'between';
  const step = Math.min(Math.round(amount * iterations), results.length - 1);
  const label = { original: 'Target as mask', corrected: 'Optimized mask' }[phase] ?? `Iteration ${step}`;
  if (phaseLabel.textContent !== label) phaseLabel.textContent = label;
  if (figure.dataset.phase === phase) return;
  figure.dataset.phase = phase;
  for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.correction === phase));
}

// Both plates share one oblique view and scale, so the mask and its print compare directly.
function draw(ctx, width, height, index) {
  const isMask = index === 0, amount = correction();
  const time = chosen !== null || reducedMotion.matches ? 1.5 : elapsed;
  const glint = (Math.sin(time * .78 - .45) + 1) / 2;
  const sx = width / 203, sy = height / 142;
  updateLabels(amount);
  ctx.clearRect(0, 0, width, height);
  ctx.translate(width / 2, height / 2);
  ctx.transform(sx, -.135 * sy, .155 * sx, sy, 0, 0);
  ctx.translate(-85, -54);
  ctx.lineJoin = 'round';
  drawPlate(ctx, isMask ? maskPlate : siliconPlate);
  ctx.save();
  ctx.clip(coupon);
  fillGrain(ctx, .23);
  drawRegistrationMarks(ctx);
  if (results.length) {
    const { mask, print } = outlinesAt(amount);
    if (isMask) drawMask(ctx, mask, glint);
    else drawPrint(ctx, print, glint);
  }
  ctx.restore();
}

const refresh = animate([...figure.querySelectorAll('canvas')], {
  draw,
  advance: seconds => { elapsed += seconds; },
  running: () => chosen === null && !dialog.open,
  maxRatio: 2,
});
dialog.addEventListener('close', refresh);
for (const button of buttons) {
  button.addEventListener('click', () => {
    chosen = button.dataset.correction === 'corrected' ? 1 : 0;
    refresh();
  });
}
