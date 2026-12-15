// Technology page: one animated figure for each capability in the list beside it.
import { animate, dot, face, glow, labelFont, mix, path, reducedMotion, smooth, stroke, TAU } from '../lib/canvas.js';

const { sin, cos, sqrt, round, PI } = Math;

function drawDarkBackdrop(ctx, w, h) {
  ctx.fillStyle = '#0a1224';
  ctx.fillRect(0, 0, w, h);
  glow(ctx, w * .47, h * .46, w * .61, h * .56, 'rgba(35,70,111,.54)', 'rgba(35,70,111,0)');
}

// ---------------------------------------------------------------------------------------------
// Scientific reasoning: gradient descent on U = (x² − 1)² + (y − c(x))².
// Every contour and descent path uses this potential.

const valley = x => .33 * sin(1.8 * x) + .12 * x;
const energy = ([x, y]) => (x * x - 1) ** 2 + (y - valley(x)) ** 2;

function equipotential(level) {
  const root = sqrt(level), outer = sqrt(1 + root), inner = sqrt(Math.max(0, 1 - root));
  const intervals = level < 1 ? [[-outer, -inner], [inner, outer]] : [[-outer, outer]];
  return intervals.map(([left, right]) => {
    const upper = [], lower = [];
    for (let i = 0; i <= 130; i++) {
      const x = mix(left, right, (1 - cos(i * PI / 130)) / 2);
      const dy = sqrt(Math.max(0, level - (x * x - 1) ** 2));
      upper.push([x, valley(x) + dy]);
      lower.push([x, valley(x) - dy]);
    }
    return upper.concat(lower.reverse());
  });
}

function descent(x, y) {
  const points = [[x, y]], distance = [0];
  for (let i = 0; i < 210; i++) {
    const offset = y - valley(x), slope = .594 * cos(1.8 * x) + .12;
    const dx = -.014 * (4 * x * (x * x - 1) - 2 * offset * slope), dy = -.014 * 2 * offset;
    x += dx;
    y += dy;
    points.push([x, y]);
    distance.push(distance.at(-1) + Math.hypot(dx, dy));
  }
  return { points, distance };
}

const energyBands = Array.from({ length: 51 }, (_, i) => equipotential(((51 - i) * .053) ** 2));
const descents = [descent(-.22, -1.62), descent(.37, 1.66)];
let terrain;

function drawTerrain(ctx, w, h, project) {
  ctx.fillStyle = '#172842';
  ctx.fillRect(0, 0, w, h);
  energyBands.forEach((curves, i) => {
    const t = i / (energyBands.length - 1), major = i % 5 === 0;
    const fill = ctx.createLinearGradient(w * .15, h * .7, w * .85, h * .2);
    fill.addColorStop(0, `rgb(${round(21 - 14 * t)},${round(47 - 25 * t)},${round(74 - 36 * t)})`);
    fill.addColorStop(1, `rgb(${round(32 - 18 * t)},${round(61 - 35 * t)},${round(95 - 45 * t)})`);
    const edge = major ? 'rgba(155,212,244,.61)' : 'rgba(118,182,226,.34)';
    for (const curve of curves) face(ctx, curve.map(project), fill, edge, major ? 1.15 : .64);
  });
  const fade = ctx.createLinearGradient(0, h * .65, 0, h);
  fade.addColorStop(0, 'rgba(7,15,28,0)');
  fade.addColorStop(1, 'rgba(7,15,28,.96)');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, w, h);
}

function ring(ctx, x, y, radius, ink, lineWidth) {
  ctx.strokeStyle = ink;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.stroke();
}

function landscape(ctx, w, h, time) {
  const scale = Math.min(w / 3.85, h / 3.84);
  const project = ([x, y]) => [w * .5 + scale * (x - .15 * y), h * .47 - scale * (.78 * y + .12 * x)];

  // The contours do not move, so draw them once for each canvas size.
  const { width, height } = ctx.canvas;
  if (terrain?.width !== width || terrain.height !== height) {
    terrain = Object.assign(document.createElement('canvas'), { width, height });
    const map = terrain.getContext('2d');
    map.scale(width / w, height / h);
    drawTerrain(map, w, h, project);
  }
  ctx.drawImage(terrain, 0, 0, w, h);
  for (const x of [-1, 1]) ring(ctx, ...project([x, valley(x)]), scale * .056, '#9ebddd', .9);

  descents.forEach(({ points, distance }, i) => {
    const phase = (time / 6.5 + i * .10 + .08) % 1;
    const progress = Math.min(1, phase / .82);
    const travel = distance.at(-1) * (1 - (1 - progress) ** 1.35);
    let next = 1;
    while (next < distance.length - 1 && distance[next] < travel) next++;
    const fraction = (travel - distance[next - 1]) / (distance[next] - distance[next - 1]);
    const tip = points[next].map((v, k) => mix(points[next - 1][k], v, fraction));
    const trail = [...points.slice(0, next), tip].map(project);
    // The highlighted contour is the energy at the moving point.
    const contours = equipotential(energy(tip));
    const contour = contours.length === 1 ? contours[0] : contours[tip[0] < 0 ? 0 : 1];

    ctx.save();
    ctx.globalAlpha = Math.min(1, phase / .055, (1 - phase) / .09);
    path(ctx, contour.map(project), true);
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = 'rgba(226,181,117,.73)';
    ctx.stroke();
    stroke(ctx, trail, 'rgba(236,184,105,.2)', 4);
    stroke(ctx, trail, '#efc38a', 1.6);
    dot(ctx, ...trail[0], 2.7, '#122641');
    ring(ctx, ...trail[0], 3.4, '#e3ba84', 1);
    glow(ctx, ...trail.at(-1), 12, 12, 'rgba(255,210,135,.38)', 'rgba(255,210,135,0)');
    dot(ctx, ...trail.at(-1), 2.8, '#ffe0a6');
    ctx.restore();
  });
}

// ---------------------------------------------------------------------------------------------
// Physics-native AI: exact normal modes of an ideal square membrane with fixed edges.
// Each angular frequency is proportional to sqrt(m² + n²).

const membraneModes = [[1, 1, .52, 0], [2, 1, .37, .8], [1, 2, .34, -.4]]; // m, n, amplitude, phase
const cellCount = 27;
const membraneGrid = Array.from({ length: cellCount + 1 }, (_, i) =>
  Array.from({ length: cellCount + 1 }, (_, j) => {
    const u = i / cellCount, v = j / cellCount;
    return {
      x: mix(-1.39, 1.39, u),
      y: mix(-1.39, 1.39, v),
      modes: membraneModes.map(([m, n]) => sin(m * PI * u) * sin(n * PI * v)),
    };
  }));

function membrane(ctx, w, h, time) {
  const s = Math.min(w / 4.6, h / 4.24);
  const angle = .61 + .16 * sin(time * .4), ca = cos(angle), sa = sin(angle);
  const project = (x, y, z) => {
    const d = x * sa + y * ca;
    return [w / 2 + (x * ca - y * sa) * s, h * .46 + (d * .48 - z * .87) * s, d * .87 + z * .48];
  };

  ctx.fillStyle = '#0a1227';
  ctx.fillRect(0, 0, w, h);
  glow(ctx, w * .46, h * .46, w * .55, h * .64, 'rgba(26,49,103,.56)', 'rgba(26,49,103,0)');
  for (let i = -4; i <= 4; i++) {
    const n = i * .36;
    stroke(ctx, [project(n, -1.44, -1.16), project(n, 1.44, -1.16)], 'rgba(112,148,216,.13)', .75);
    stroke(ctx, [project(-1.44, n, -1.16), project(1.44, n, -1.16)], 'rgba(112,148,216,.13)', .75);
  }

  const amplitudes = membraneModes.map(([m, n, amplitude, phase]) =>
    amplitude * cos(1.07 * Math.hypot(m, n) * time + phase));
  const surface = membraneGrid.map(row => row.map(({ x, y, modes }) => {
    const z = modes.reduce((total, shape, i) => total + shape * amplitudes[i], 0);
    return { point: project(x, y, z), z };
  }));
  const cells = [];
  for (let i = 0; i < cellCount; i++) {
    for (let j = 0; j < cellCount; j++) {
      const corners = [surface[i][j], surface[i + 1][j], surface[i + 1][j + 1], surface[i][j + 1]];
      const points = corners.map(corner => corner.point);
      cells.push({ points, depth: (points[0][2] + points[2][2]) / 2, z: (corners[0].z + corners[2].z) / 2, i, j });
    }
  }
  cells.sort((a, b) => a.depth - b.depth);
  for (const { points, z, i, j } of cells) {
    const light = Math.min(1, Math.max(0, .44 + z * .58));
    face(ctx, points, `rgb(${round(14 + light * 14)},${round(34 + light * 52)},${round(69 + light * 95)})`);
    const edge = `rgba(${round(68 + light * 140)},${round(136 + light * 82)},255,${.39 + light * .56})`;
    stroke(ctx, [points[0], points[1]], edge, j % 4 === 0 ? 1.13 : .69);
    stroke(ctx, [points[0], points[3]], edge, i % 4 === 0 ? 1.13 : .69);
  }
}

// ---------------------------------------------------------------------------------------------
// Generative engineering: a chip cold plate whose channel width varies. The overall span and
// the number of channels stay fixed, and the headers stay open to every channel.

const laneCount = 8, halfSpan = .69;

function coldPlateLanes(time) {
  const gap = .112 + .027 * sin(time * .72);
  const fin = (2 * halfSpan - laneCount * gap) / (laneCount - 1);
  return Array.from({ length: laneCount }, (_, i) => {
    const edge = -halfSpan + i * (gap + fin);
    return { center: edge + gap / 2, edge, gap, fin };
  });
}

// The flow fans out smoothly inside the headers and enters each lane horizontally.
const flowY = (x, lane) => lane * (.105 + .895 * smooth((1.46 - Math.abs(x)) / .45));

function plateOutline(x, y, port, chamfer) {
  const a = chamfer, end = 1.89;
  return [
    [-x + a, -y], [x - a, -y], [x, -y + a], [x, -port], [end, -port], [end, port],
    [x, port], [x, y - a], [x - a, y], [-x + a, y], [-x, y - a], [-x, port],
    [-end, port], [-end, -port], [-x, -port], [-x, -y + a],
  ];
}
const plateFrame = plateOutline(1.57, .86, .16, .085);
const plateOpening = plateOutline(1.46, halfSpan, .103, .025);

function coldPlate(ctx, w, h, time) {
  const s = Math.min(w / 4.84, h / 3.14);
  const p = (x, y, z = 0) => [w * .5 + (x + .41 * y) * s, h * .455 + (.75 * y - .225 * x - .65 * z) * s];
  const polygon = (outline, z) => outline.map(([x, y]) => p(x, y, z));
  const brushed = (...colors) => {
    const gradient = ctx.createLinearGradient(w * .17, h * .64, w * .82, h * .30);
    colors.forEach((color, i) => gradient.addColorStop([0, .49, 1][i], color));
    return gradient;
  };
  const prism = (outline, top, bottom, surface, side, edge) => {
    const roof = polygon(outline, top), base = polygon(outline, bottom);
    for (let i = 0; i < roof.length; i++) {
      const j = (i + 1) % roof.length;
      if (roof[j][0] < roof[i][0]) face(ctx, [roof[i], roof[j], base[j], base[i]], side);
    }
    face(ctx, roof, surface, edge, .8);
  };
  const side = brushed('#4c403c', '#886953', '#514740');
  const ribs = brushed('#bb9272', '#e2b589', '#aa8468');

  drawDarkBackdrop(ctx, w, h);
  glow(ctx, w * .51, h * .53, 1.95 * s, .50 * s, 'rgba(5,10,15,.65)', 'rgba(5,10,15,0)');
  prism(plateFrame, .10, -.20, brushed('#8c6554', '#c49a73', '#907461'), side, '#d7b99b');

  // Clip to the opening in the top face, so the back wall of the cutaway shows.
  ctx.save();
  path(ctx, polygon(plateOpening, .10), true);
  ctx.clip();
  ctx.fillStyle = '#554e4a';
  ctx.fillRect(0, 0, w, h);
  face(ctx, polygon(plateOpening, 0), brushed('#164c6a', '#28657f', '#15394f'), '#4a7683');
  const lanes = coldPlateLanes(time);
  lanes.forEach(({ center }, i) => {
    const at = x => p(x, flowY(x, center), .045);
    const line = Array.from({ length: 81 }, (_, k) => at(mix(-1.89, 1.89, k / 80)));
    stroke(ctx, line, 'rgba(125,218,247,.43)', Math.max(.65, s * .007));
    // Short traces show the flow direction. They do not show computed velocities.
    for (let k = 0; k < 3; k++) {
      const offset = (time * .14 + i * .137 + k / 3) % 1;
      const end = mix(-1.88, 1.88, offset), start = Math.max(-1.88, end - .12);
      const trace = Array.from({ length: 7 }, (_, j) => at(mix(start, end, j / 6)));
      stroke(ctx, trace, 'rgba(136,234,255,.29)', Math.max(2, s * .037));
      stroke(ctx, trace, '#b5f1ff', Math.max(.95, s * .012));
      dot(ctx, ...trace.at(-1), Math.max(1, s * .015), '#ddfaff');
    }
  });
  // The copper fins hide the fluid near the front of each groove.
  for (const { edge, gap, fin } of lanes.slice(0, -1)) {
    const low = edge + gap, high = low + fin, r = Math.min(.032, fin / 2), end = 1.01;
    prism([
      [-end + r, low], [end - r, low], [end, low + r], [end, high - r],
      [end - r, high], [-end + r, high], [-end, high - r], [-end, low + r],
    ], .088, 0, ribs, side, '#c8a688');
    stroke(ctx, [p(-end + .055, low + .014, .089), p(end - .055, low + .014, .089)], 'rgba(244,219,182,.47)', .65);
  }
  ctx.restore();

  // A partial transparent lid with a visible section edge, and its highlight.
  face(ctx, polygon([[-1.53, -.80], [-.61, -.80], [-.61, .80], [-1.53, .80]], .12),
    'rgba(136,201,223,.12)', 'rgba(187,231,236,.82)', 1);
  face(ctx, [p(-.61, -.80, .12), p(-.61, .80, .12), p(-.61, .80, .10), p(-.61, -.80, .10)],
    'rgba(173,222,230,.53)', 'rgba(173,222,230,.59)');
  face(ctx, polygon([[-1.42, -.80], [-1.33, -.80], [-1.11, .80], [-1.2, .80]], .121),
    'rgba(234,250,251,.085)', 'rgba(234,250,251,.02)', .3);
  for (const x of [-1.40, 1.40]) {
    for (const y of [-.77, .77]) {
      const z = x < 0 ? .128 : .108;
      const screw = Array.from({ length: 17 }, (_, i) =>
        p(x + .044 * cos(TAU * i / 16), y + .044 * sin(TAU * i / 16), z));
      face(ctx, screw, '#3f4547', '#c8bca6', .8);
      stroke(ctx, [p(x - .020, y, z), p(x + .020, y, z)], '#9ea5a1', .7);
    }
  }

  const fontSize = Math.max(9, Math.min(11, s * .09));
  ctx.font = labelFont(fontSize);
  ctx.textBaseline = 'middle';
  for (const [text, direction, drop] of [['Inlet', -1, .49], ['Outlet', 1, -.36]]) {
    const anchor = p(direction * 1.77, 0, .13);
    const elbow = [anchor[0], anchor[1] + drop * s], end = [elbow[0] + direction * .12 * s, elbow[1]];
    stroke(ctx, [anchor, elbow, end], 'rgba(173,208,220,.65)', .78);
    dot(ctx, ...anchor, 1.7, '#c7eaf0');
    ctx.fillStyle = '#c1d5df';
    ctx.textAlign = direction > 0 ? 'right' : 'left';
    ctx.fillText(text, end[0], end[1] - direction * fontSize * .85);
  }
}

// ---------------------------------------------------------------------------------------------
// Autonomous experimentation: harmonic, one-dimensional heat diffusion along a rod,
// T(x,t) ∝ exp(−x/δ) cos(ωt − x/δ). The rod colors and both sensor traces use this solution.

const thermalWave = (depth, phase) => Math.exp(-depth) * cos(phase - depth);
const rodLength = 2.95, probeDepth = 1.03;
const rodColors = { cold: [82, 153, 197], neutral: [102, 119, 145], hot: [245, 142, 78] };
const rodShine = [
  [0, 'rgba(234,246,255,.32)'], [.12, 'rgba(227,243,255,.64)'], [.28, 'rgba(199,224,242,.17)'],
  [.54, 'rgba(8,23,47,.18)'], [.88, 'rgba(4,15,27,.67)'], [1, 'rgba(146,171,184,.36)'],
];

function thermal(ctx, w, h, time) {
  const s = Math.min(w / 4.35, h / 3.24), width = s * 3.24, left = w * .5 - width / 2, right = left + width;
  const cy = h * .34, radius = s * .21, phase = time * 1.12 + 1.6;
  drawDarkBackdrop(ctx, w, h);

  // Color along the rod shows temperature; shading across it gives the round section.
  const temperature = ctx.createLinearGradient(left, cy, right, cy);
  for (let i = 0; i <= 32; i++) {
    const t = i / 32, value = thermalWave(t * rodLength, phase);
    const extreme = value > 0 ? rodColors.hot : rodColors.cold;
    const color = rodColors.neutral.map((c, n) => round(mix(c, extreme[n], Math.abs(value))));
    temperature.addColorStop(t, `rgb(${color})`);
  }
  const shine = ctx.createLinearGradient(0, cy - radius, 0, cy + radius);
  for (const [at, color] of rodShine) shine.addColorStop(at, color);
  for (const style of [temperature, shine]) {
    ctx.fillStyle = style;
    ctx.fillRect(left, cy - radius, width, 2 * radius);
  }
  for (const [x, fill, edge] of [[left, '#5b4d49', '#d6a27c'], [right, '#64778b', '#b5cbd9']]) {
    ctx.beginPath();
    ctx.ellipse(x, cy, s * .066, radius, 0, 0, TAU);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = edge;
    ctx.stroke();
  }

  // Heater windings at the left end, and the probe contact.
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.ellipse(left + s * (.045 + i * .035), cy, s * .062, radius * 1.027, 0, -PI / 2, PI / 2);
    for (const [ink, lineWidth] of [['#3e302d', Math.max(1.7, s * .024)], ['#c99469', Math.max(.9, s * .011)]]) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    }
  }
  const px = left + width * probeDepth / rodLength, py = cy - radius * .97;
  stroke(ctx, [[px, py], [px, py - s * .14], [px + s * .14, py - s * .27], [px + s * .39, py - s * .27]], '#a1d8ec', 1.15);
  dot(ctx, px, py, Math.max(2.3, s * .034), '#c4eff8');

  // Chart of the drive and probe signals, with a key below it.
  const chartY = h * .63, amplitude = s * .29, keyY = chartY + amplitude + Math.min(18, s * .18);
  for (const y of [-1, 0, 1]) {
    stroke(ctx, [[left, chartY + y * amplitude], [right, chartY + y * amplitude]], 'rgba(141,177,212,.19)', .8);
  }
  ctx.font = labelFont(10);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  for (const { label, color, depth, keyX, lineWidth, sampled } of [
    { label: 'Drive', color: '#d9a57c', depth: 0, keyX: left, lineWidth: 1.15 },
    { label: 'Probe', color: '#9edfeb', depth: probeDepth, keyX: left + 70, lineWidth: 1.9, sampled: true },
  ]) {
    const at = t => [left + width * t, chartY - amplitude * thermalWave(depth, phase - (1 - t) * TAU * 1.33)];
    stroke(ctx, [[keyX, keyY], [keyX + 14, keyY]], color, 1.3);
    if (sampled) dot(ctx, keyX + 7, keyY, 1.8, color);
    ctx.fillStyle = '#b9cadb';
    ctx.fillText(label, keyX + 20, keyY);
    stroke(ctx, Array.from({ length: 96 }, (_, i) => at(i / 95)), color, lineWidth);
    if (sampled) for (let i = 0; i <= 18; i++) dot(ctx, ...at(i / 18), Math.max(1.5, s * .019), color);
    dot(ctx, ...at(1), 2.6, color);
  }
}

// ---------------------------------------------------------------------------------------------
// The open item in the capability list selects the figure. Its figure name, caption and
// description are data attributes set in technology.astro.

const figures = { landscape, membrane, coldPlate, thermal };
const canvas = document.getElementById('capability-art');
const caption = document.getElementById('instrument-label');
const items = [...document.querySelectorAll('.capabilities details')];
const stillTime = 1.12; // the moment shown to visitors who prefer reduced motion

let selected = items.find(item => item.open);
let time = 2;

const refresh = animate(canvas, {
  draw: (ctx, width, height) => figures[selected.dataset.figure](ctx, width, height, time),
  advance: seconds => { time += seconds; },
  interval: 48,
  maxRatio: 1.65,
});

for (const item of items) {
  item.addEventListener('toggle', () => {
    if (!item.open || item === selected) return;
    selected = item;
    time = reducedMotion.matches ? stillTime : 0;
    caption.textContent = item.dataset.caption;
    canvas.closest('figure').setAttribute('aria-label', item.dataset.description);
    refresh();
  });
}
