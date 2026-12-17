// Shared by every canvas on the site: the animation loop and small drawing helpers.

export const TAU = 2 * Math.PI;
export const mix = (a, b, t) => a + (b - a) * t;
export const clamp = t => Math.max(0, Math.min(1, t));
export const smooth = t => { const v = clamp(t); return v * v * (3 - 2 * v); };

/** Repeatable random numbers from 0 to 1, so textures look the same on every visit. */
export function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return (seed + .5) / 2 ** 32;
  };
}

// Label text grows with the page on windows wider than 1920 px, like the rem in styles.css.
let textScale = 1;
const measureText = () => { textScale = Math.max(1, innerWidth / 1920); };
measureText();
addEventListener('resize', measureText);
export const labelFont = size => `${size * textScale}px ui-monospace, SFMono-Regular, Consolas, monospace`;

export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

/**
 * Animates one canvas, or several in step. It runs only while a canvas is on screen, the tab
 * is visible and the visitor has not asked for reduced motion. Otherwise the canvas is a still.
 *
 *   draw(ctx, width, height, index)  paints one canvas, in CSS pixels
 *   advance(seconds)                 moves the animation on before each frame
 *   running()                        return false to hold the current frame
 *   interval                         least time between frames, in ms
 *   maxRatio                         upper limit for the device pixel ratio
 *
 * Returns refresh(), which redraws now and restarts the loop if it may run.
 */
export function animate(canvases, { draw, advance, running = () => true, interval = 32, maxRatio = 1.7 }) {
  const views = [canvases].flat().map(canvas =>
    ({ canvas, ctx: canvas.getContext('2d'), width: 0, height: 0, ratio: 1, visible: false }));
  const viewOf = entry => views.find(view => view.canvas === entry.target);
  const mayRun = () => running() && !reducedMotion.matches && !document.hidden && views.some(view => view.visible);
  let request = 0, last = 0;

  function paint() {
    views.forEach(({ ctx, width, height, ratio, visible }, index) => {
      if (!visible || !width || !height) return;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw(ctx, width, height, index);
    });
  }

  function tick(now) {
    if (!mayRun()) return;
    if (!last || now - last >= interval) {
      if (last) advance(Math.min(100, now - last) / 1000);
      last = now;
      paint();
    }
    request = requestAnimationFrame(tick);
  }

  function refresh() {
    cancelAnimationFrame(request);
    last = 0;
    paint();
    if (mayRun()) request = requestAnimationFrame(tick);
  }

  const resize = new ResizeObserver(entries => {
    for (const entry of entries) {
      const view = viewOf(entry);
      ({ width: view.width, height: view.height } = entry.contentRect);
      view.ratio = Math.min(maxRatio, devicePixelRatio || 1);
      view.canvas.width = Math.round(view.width * view.ratio);
      view.canvas.height = Math.round(view.height * view.ratio);
    }
    refresh();
  });
  const visibility = new IntersectionObserver(entries => {
    for (const entry of entries) viewOf(entry).visible = entry.isIntersecting;
    refresh();
  });
  for (const { canvas } of views) {
    resize.observe(canvas);
    visibility.observe(canvas);
  }
  reducedMotion.addEventListener('change', refresh);
  document.addEventListener('visibilitychange', refresh);
  return refresh;
}

export function path(ctx, points, close = false) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  if (close) ctx.closePath();
}

export function stroke(ctx, points, ink, lineWidth = 1) {
  path(ctx, points);
  ctx.strokeStyle = ink;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

/** A filled polygon. Pass edge = null for no outline. */
export function face(ctx, points, fill, edge = fill, lineWidth = .7) {
  path(ctx, points, true);
  ctx.fillStyle = fill;
  ctx.fill();
  if (!edge) return;
  ctx.strokeStyle = edge;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

export function dot(ctx, x, y, radius, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();
}

/** A soft elliptical light that fades from color to edge. */
export function glow(ctx, x, y, rx, ry, color, edge) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, edge);
  ctx.fillStyle = gradient;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}
