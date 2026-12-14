// Technology page: one continuous zoom from a silicon atom out to a circuit board.
import { animate, clamp, dot, labelFont, mix, smooth, stroke } from '../lib/canvas.js';
import { project, scenes } from './architecture-scenes.js';

const duration = 21; // seconds for the whole zoom
const last = scenes.length - 1;
const label = document.getElementById('architecture-label');
const slider = document.getElementById('architecture-position');
const replay = document.getElementById('architecture-replay');
const ramp = (from, to, value) => smooth((value - from) / (to - from));

// Give each scene its origin and unit length in board coordinates, from the board down.
scenes.reduceRight((parent, scene) => {
  scene.unit = parent.unit * scene.scale;
  scene.origin = scene.at.map((v, k) => parent.origin[k] + v * parent.unit);
  return scene;
}, { unit: 1, origin: [0, 0, 0] });

let position = 0; // 0 at the atom, 1 at the board
let playing = true;
let shown; // the scene named in the caption

// Scenes other than the atom are drawn once and then scaled as an image.
function cached(scene) {
  if (scene.image) return scene.image;
  const [x0, y0, x1, y1] = scene.box, density = scene === scenes[last] ? 460 : 490;
  scene.image = document.createElement('canvas');
  scene.image.width = Math.ceil((x1 - x0) * density);
  scene.image.height = Math.ceil((y1 - y0) * density);
  const ctx = scene.image.getContext('2d');
  ctx.setTransform(density, 0, 0, density, -x0 * density, -y0 * density);
  ctx.lineJoin = ctx.lineCap = 'round';
  scene.draw(ctx);
  return scene.image;
}

// The camera at fraction t of the way from one scene to the next larger one.
function camera(from, t, width, height) {
  const start = scenes[from], end = scenes[from + 1];
  const w0 = start.view * start.unit, w1 = end.view * end.unit;
  const view = w0 * (w1 / w0) ** t, shift = (view - w0) / (w1 - w0);
  const [eyeX, eyeY] = project(start.origin.map((v, k) => mix(v, end.origin[k], shift)));
  const fit = [1.72, 1.51, 1.43, 1.55, 1.72];
  const scale = Math.min(width * .93, height * mix(fit[from], fit[from + 1], t)) / view;
  const toScreen = point => {
    const [x, y] = project(point);
    return [width * .5 + (x - eyeX) * scale, height * .475 + (y - eyeY) * scale];
  };
  return { scale, toScreen };
}

// A scene fades in as the zoom nears it, and the three smallest fade out inside the next one.
function opacityAt(index, level) {
  const fadeIn = index === 0 ? 1 : ramp(index - .79, index - .27, level);
  const fadeOut = [[.60, .98], [1.60, 1.99], [3.1, 3.7]][index];
  return fadeOut ? fadeIn * (1 - ramp(...fadeOut, level)) : fadeIn;
}

function drawBackground(ctx, width, height) {
  const light = ctx.createRadialGradient(
    width * .5, height * .45, 0,
    width * .49, height * .51, Math.max(width * .7, height * .85));
  light.addColorStop(0, '#172b40');
  light.addColorStop(.49, '#101d30');
  light.addColorStop(1, '#080f1d');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, width, height);
}

function drawNotes(ctx, width, height, scene, toScreen) {
  ctx.font = labelFont(width < 540 ? 10 : 12);
  ctx.textBaseline = 'middle';
  for (const [point, text, fx, fy] of scene.notes) {
    const anchor = toScreen(point.map((v, k) => scene.origin[k] + v * scene.unit));
    const x = fx * width, y = fy * height, side = x < anchor[0] ? -1 : 1;
    const textWidth = ctx.measureText(text).width;
    const textX = side < 0 ? Math.max(7, x - textWidth) : Math.min(width - textWidth - 7, x);
    stroke(ctx, [anchor, [x - side * 14, y], [x - side * 5, y]], 'rgba(183,211,222,.64)', .85);
    dot(ctx, ...anchor, 1.8, '#d4e1e8');
    // The dark outline keeps the text readable where it crosses the drawing.
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#152438';
    ctx.strokeText(text, textX, y);
    ctx.fillText(text, textX, y);
  }
}

function draw(ctx, width, height) {
  const from = Math.min(last - 1, Math.floor(position * last));
  const t = ramp(.085, .92, position * last - from);
  const level = from + t, nearest = Math.round(level);
  const { scale, toScreen } = camera(from, t, width, height);

  drawBackground(ctx, width, height);
  for (let i = last; i >= 0; i--) {
    const scene = scenes[i], opacity = opacityAt(i, level);
    if (opacity <= .0001) continue;
    ctx.save();
    ctx.translate(...toScreen(scene.origin));
    ctx.scale(scale * scene.unit, scale * scene.unit);
    ctx.globalAlpha = opacity;
    if (scene.box) {
      const [x0, y0, x1, y1] = scene.box;
      ctx.drawImage(cached(scene), x0, y0, x1 - x0, y1 - y0);
    } else {
      scene.draw(ctx, opacity);
    }
    ctx.restore();
  }

  const noteOpacity = 1 - ramp(.045, .39, Math.abs(level - nearest));
  if (noteOpacity > .05) {
    ctx.save();
    ctx.globalAlpha = noteOpacity;
    drawNotes(ctx, width, height, scenes[nearest], toScreen);
    ctx.restore();
  }
  if (shown !== nearest) {
    shown = nearest;
    label.textContent = scenes[nearest].label;
    slider.setAttribute('aria-valuetext', scenes[nearest].label);
  }
  slider.value = Math.round(position * 1000);
}

const refresh = animate(document.getElementById('architecture-zoom'), {
  draw,
  advance: seconds => { position = Math.min(1, position + seconds / duration); },
  running: () => playing && position < 1,
  interval: 0,
});

slider.addEventListener('input', () => {
  playing = false;
  position = clamp(slider.value / 1000);
  refresh();
});
replay.addEventListener('click', () => {
  playing = true;
  position = 0;
  refresh();
});
