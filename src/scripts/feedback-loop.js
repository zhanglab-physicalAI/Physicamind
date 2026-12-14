// About page: a tube that follows a figure eight and changes from silver to blue, with a
// travelling band that shows the direction of feedback.
import { animate, face, glow, mix, smooth, stroke, TAU } from '../lib/canvas.js';

const { sin, cos, round } = Math;
const ringCount = 108, strandCount = 18;

// Cross sections of the tube in 3-D, so it hides itself correctly where it crosses over.
const rings = Array.from({ length: ringCount }, (_, i) => {
  const t = i * TAU / ringCount;
  const x = 1.36 * cos(t), y = .59 * sin(2 * t), z = .36 * sin(t);
  const dx = -1.36 * sin(t), dy = 1.18 * cos(2 * t), length = Math.hypot(dx, dy);
  return Array.from({ length: strandCount }, (_, j) => {
    const a = j * TAU / strandCount + t / 2;
    return [x - dy / length * .185 * cos(a), y + dx / length * .185 * cos(a), z + .17 * sin(a)];
  });
});

let time = 0;

// The surface tiles that face the viewer, from back to front.
function visibleTiles(project) {
  const projected = rings.map(ring => ring.map(project));
  const tiles = [];
  for (let i = 0; i < ringCount; i++) {
    const next = (i + 1) % ringCount;
    // The half-turn twist shifts nine strands where the tube closes.
    const shift = next === 0 ? strandCount / 2 : 0;
    for (let j = 0; j < strandCount; j++) {
      const a = projected[i][j], b = projected[next][(j + shift) % strandCount];
      const c = projected[next][(j + shift + 1) % strandCount], d = projected[i][(j + 1) % strandCount];
      const normal = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
      if (normal < 0) tiles.push({ points: [a, b, c, d], depth: (a[2] + c[2]) / 2, i, j });
    }
  }
  return tiles.sort((a, b) => a.depth - b.depth);
}

function tileColor(i, j) {
  const t = i * TAU / ringCount, theta = j * TAU / strandCount + t / 2;
  const silver = smooth((.25 - .5 * cos(t)) / .5);
  const light = .5 + .5 * cos(theta + .8), sheen = light ** 6;
  const distance = Math.atan2(sin(t - time * 1.24), cos(t - time * 1.24)); // from the travelling band
  const pulse = Math.exp(-distance * distance / .12), crest = Math.exp(-distance * distance / .011);
  const red = mix(mix(22 + 41 * light + 44 * sheen, 68 + 118 * light + 49 * sheen, silver), 41 + 179 * crest, pulse);
  const green = mix(mix(53 + 64 * light + 49 * sheen, 85 + 119 * light + 35 * sheen, silver), 111 + 124 * crest, pulse);
  const blue = mix(mix(142 + 79 * light + 32 * sheen, 106 + 111 * light + 30 * sheen, silver), 255, pulse);
  return `rgb(${round(red)},${round(green)},${round(blue)})`;
}

function draw(ctx, w, h) {
  const s = Math.min(w / 3.78, h / 2.36), cx = w / 2, cy = h * .455;
  ctx.fillStyle = '#0d1829';
  ctx.fillRect(0, 0, w, h);
  glow(ctx, cx, cy, w * .55, h * .49, 'rgba(46,72,111,.33)', 'rgba(46,72,111,0)');
  glow(ctx, cx, cy + s * .83, s * 1.38, s * .12, 'rgba(2,7,16,.62)', 'rgba(2,7,16,0)');

  const angle = -.105 + .065 * sin(time * .55), tilt = .36 + .14 * sin(time * .48);
  const project = ([x, y, z]) => {
    const vertical = y * cos(tilt) - z * sin(tilt);
    return [
      cx + s * (x * cos(angle) - vertical * sin(angle)),
      cy + s * (x * sin(angle) + vertical * cos(angle)),
      z * cos(tilt) + y * sin(tilt),
    ];
  };
  const lineWidth = Math.max(.45, Math.min(1, s / 112));
  for (const { points, i, j } of visibleTiles(project)) {
    face(ctx, points, tileColor(i, j), undefined, .9);
    stroke(ctx, [points[0], points[1]], 'rgba(21,41,76,.54)', lineWidth * .88);
    stroke(ctx, [points[0], points[3]], 'rgba(137,170,203,.32)', lineWidth * .56);
  }
}

animate(document.getElementById('feedback-art'), {
  draw,
  advance: seconds => { time += seconds; },
  interval: 48,
  maxRatio: 1.65,
});
