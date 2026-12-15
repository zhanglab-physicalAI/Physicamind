// Technology page: one animated figure for each capability in the list beside it. Each shows a
// current AI-for-science method in a simplified form.
import { animate, clamp, dot, glow, labelFont, mix, random, reducedMotion, smooth, stroke, TAU } from '../lib/canvas.js';

const { sin, cos, exp, sqrt, hypot, round, min, max, PI } = Math;

// ---------------------------------------------------------------------------------------------
// Shared drawing

const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const tint = (c, toward, t) => c.map((v, i) => round(mix(v, toward[i], t)));
const white = [255, 255, 255], black = [0, 0, 0];

function backdrop(ctx, w, h) {
  ctx.fillStyle = '#0a1224';
  ctx.fillRect(0, 0, w, h);
  glow(ctx, w * .48, h * .46, w * .62, h * .58, 'rgba(35,70,111,.5)', 'rgba(35,70,111,0)');
}

function label(ctx, text, x, y, { color = '#b9cadb', align = 'left', size = 10 } = {}) {
  ctx.font = labelFont(size);
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

// A shaded ball, lit from the upper left.
function sphere(ctx, x, y, r, color, alpha = 1) {
  const g = ctx.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r);
  g.addColorStop(0, rgb(tint(color, white, .55), alpha));
  g.addColorStop(.55, rgb(color, alpha));
  g.addColorStop(1, rgb(tint(color, black, .55), alpha));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

function arrow(ctx, [x0, y0], [x1, y1], color, width) {
  const length = hypot(x1 - x0, y1 - y0);
  if (length < 1) return;
  const angle = Math.atan2(y1 - y0, x1 - x0), head = min(7, length * .45);
  stroke(ctx, [[x0, y0], [x1, y1]], color, width);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - head * cos(angle - .45), y1 - head * sin(angle - .45));
  ctx.lineTo(x1 - head * cos(angle + .45), y1 - head * sin(angle + .45));
  ctx.closePath();
  ctx.fill();
}

// A view of a 3-D structure that turns about its vertical axis. Returns screen x, y and depth.
function turningView(w, h, scale, turn, tilt = .34) {
  const ca = cos(turn), sa = sin(turn), cb = cos(tilt), sb = sin(tilt);
  return ([x, y, z]) => {
    const x1 = x * ca + z * sa, z1 = -x * sa + z * ca;
    return [w / 2 + scale * x1, h * .47 - scale * (y * cb - z1 * sb), y * sb + z1 * cb];
  };
}

// ---------------------------------------------------------------------------------------------
// Scientific reasoning: a reasoning model expands candidate steps from an observation, prunes
// the ones that fail a check, and keeps one verified path to a hypothesis.

const tree = buildTree();
const treeCycle = 10;

function buildTree() {
  const next = random(311), depthCount = 4;
  const nodes = [{ depth: 0, parent: -1, onPath: true, pruned: false }];
  let frontier = [0];
  for (let depth = 1; depth <= depthCount; depth++) {
    const level = [];
    for (const parent of frontier) {
      const count = depth === 1 ? 3 : depth === 4 ? 2 : 3 - (next() < .3);
      for (let k = 0; k < count; k++) {
        level.push(nodes.length);
        nodes.push({ depth, parent, onPath: false, pruned: false });
      }
    }
    // One child of the path continues the path; about half of the others fail their check.
    const pathChildren = level.filter(id => nodes[nodes[id].parent].onPath);
    nodes[pathChildren[Math.floor(next() * pathChildren.length)]].onPath = true;
    for (const id of level) if (!nodes[id].onPath && (depth === depthCount || next() < .42)) nodes[id].pruned = true;
    frontier = level.filter(id => !nodes[id].pruned);
  }
  // Spread each depth's nodes evenly from top to bottom, in order of their parents.
  for (let depth = 0; depth <= depthCount; depth++) {
    const level = nodes.map((n, id) => ({ n, id })).filter(({ n }) => n.depth === depth);
    level.forEach(({ n }, i) => {
      n.x = mix(.1, .9, depth / depthCount);
      n.y = level.length === 1 ? .46 : mix(.1, .82, i / (level.length - 1));
    });
  }
  nodes.forEach((n, id) => { n.appear = .4 + id * 4.2 / nodes.length; });
  return nodes;
}

function curve(a, b, w, h, upTo = 1) {
  const points = [];
  for (let i = 0; i <= 16 * upTo; i++) {
    const t = i / 16, u = 1 - t;
    const x = u * u * u * a.x + 3 * u * t * (a.x + b.x) / 2 + t * t * t * b.x;
    const y = (u * u * u + 3 * u * u * t) * a.y + (3 * u * t * t + t * t * t) * b.y;
    points.push([x * w, y * h]);
  }
  return points;
}

function reasoning(ctx, w, h, time) {
  const age = time % treeCycle;
  const fade = 1 - smooth((age - 9.2) / .6);
  const verified = smooth((age - 5.3) / 1.2); // progress of the verified path, root to leaf
  const r = max(3, min(w, h) * .01);
  backdrop(ctx, w, h);
  ctx.save();
  ctx.globalAlpha = fade;
  for (const n of tree.slice(1)) {
    const parent = tree[n.parent], grow = clamp((age - n.appear + .35) / .35);
    if (grow <= 0) continue;
    const failed = n.pruned && age > n.appear + .5;
    stroke(ctx, curve(parent, n, w, h, grow), failed ? 'rgba(98,118,148,.35)' : 'rgba(126,176,232,.55)', 1.1);
    if (n.onPath) {
      const lit = clamp((verified * 4 - (n.depth - 1)));
      if (lit > 0) {
        stroke(ctx, curve(parent, n, w, h, lit), 'rgba(240,195,138,.25)', 5);
        stroke(ctx, curve(parent, n, w, h, lit), '#f0c38a', 1.8);
      }
    }
  }
  for (const n of tree) {
    if (age < n.appear) continue;
    const x = n.x * w, y = n.y * h, failed = n.pruned && age > n.appear + .5;
    const lit = n.onPath && clamp(verified * 4 - n.depth + .9) > 0;
    if (lit) glow(ctx, x, y, r * 4, r * 4, 'rgba(255,210,135,.35)', 'rgba(255,210,135,0)');
    dot(ctx, x, y, n.depth === 0 ? r * 1.4 : r, failed ? '#3d4d66' : lit ? '#ffe0a6' : '#8fbaf0');
    if (failed) {
      const k = r * 1.1;
      stroke(ctx, [[x - k, y - k], [x + k, y + k]], '#e08a7a', 1.2);
      stroke(ctx, [[x - k, y + k], [x + k, y - k]], '#e08a7a', 1.2);
    }
  }
  const root = tree[0], leaf = tree.find(n => n.onPath && n.depth === 4);
  label(ctx, 'Observation', root.x * w, root.y * h + r * 4.5, { align: 'center' });
  if (verified >= 1) label(ctx, 'Hypothesis', leaf.x * w, leaf.y * h - r * 4.5, { color: '#f0d3a8', align: 'center' });
  ctx.restore();
}

// ---------------------------------------------------------------------------------------------
// Physics-native AI: an equivariant graph network passes messages along the bonds of a distorted
// silicon cluster and predicts a force on every atom. The forces turn with the structure.

const cluster = buildCluster();

function buildCluster() {
  const basis = [[0, 0, 0], [0, .5, .5], [.5, 0, .5], [.5, .5, 0], [.25, .25, .25], [.25, .75, .75], [.75, .25, .75], [.75, .75, .25]];
  const center = [.25, .25, .25], bond = sqrt(3) / 4, next = random(907);
  const atoms = [];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
    for (const b of basis) {
      const ideal = [i + b[0] - center[0], j + b[1] - center[1], k + b[2] - center[2]];
      const distance = hypot(...ideal);
      if (distance > .75) continue;
      // Shell 0 is the centre atom, 1 its four neighbours, 2 the twelve atoms beyond them.
      const shell = distance < .1 ? 0 : distance < .5 ? 1 : 2;
      atoms.push({ ideal, shell, at: ideal.map(v => v + (next() - .5) * .09), force: [0, 0, 0] });
    }
  }
  const bonds = [];
  atoms.forEach((a, i) => atoms.slice(0, i).forEach(b => {
    if (Math.abs(hypot(...a.ideal.map((v, k) => v - b.ideal[k])) - bond) < .01) bonds.push([a, b]);
  }));
  // Forces from springs that pull each bond back to its ideal length.
  for (const [a, b] of bonds) {
    const d = b.at.map((v, k) => v - a.at[k]), length = hypot(...d), pull = length - bond;
    for (let k = 0; k < 3; k++) {
      a.force[k] += pull * d[k] / length;
      b.force[k] -= pull * d[k] / length;
    }
  }
  const largest = max(...atoms.map(a => hypot(...a.force)));
  for (const a of atoms) a.force = a.force.map(v => v / largest * .3);
  return { atoms, bonds };
}

function forces(ctx, w, h, time) {
  const project = turningView(w, h, min(w, h) * .62, .5 + time * .3);
  const messageRound = 2.6, phase = (time % messageRound) / messageRound;
  const shown = smooth((time - messageRound) / .8); // forces appear after the first round of messages
  const r = min(w, h) * .028;
  backdrop(ctx, w, h);
  const atoms = cluster.atoms.map(a => ({ a, p: project(a.at), tip: project(a.at.map((v, k) => v + a.force[k])) }));
  const where = new Map(atoms.map(item => [item.a, item.p]));
  for (const [a, b] of cluster.bonds) stroke(ctx, [where.get(a), where.get(b)], 'rgba(132,170,214,.45)', max(1, r * .18));
  // Messages travel outward, centre to first shell, then first shell to second.
  for (const [a, b] of cluster.bonds) {
    const [from, to] = a.shell < b.shell ? [a, b] : [b, a];
    const q = clamp((phase - (from.shell === 0 ? 0 : .5)) / .42);
    if (q <= 0 || q >= 1) continue;
    const p0 = where.get(from), p1 = where.get(to);
    const x = mix(p0[0], p1[0], q), y = mix(p0[1], p1[1], q);
    glow(ctx, x, y, r * .9, r * .9, `rgba(160,225,255,${.6 * sin(PI * q)})`, 'rgba(160,225,255,0)');
    dot(ctx, x, y, r * .16, '#d9f3ff');
  }
  for (const { a, p } of atoms.sort((m, n) => m.p[2] - n.p[2])) {
    const fog = .55 + .45 * clamp(p[2] + .5);
    sphere(ctx, p[0], p[1], r * (a.shell === 0 ? 1.1 : 1), tint([104, 148, 214], [10, 18, 36], 1 - fog));
  }
  if (shown > 0) {
    for (const { p, tip } of atoms) {
      arrow(ctx, p, [mix(p[0], tip[0], shown), mix(p[1], tip[1], shown)], 'rgba(240,195,138,.95)', max(1.6, r * .16));
    }
  }
}

// ---------------------------------------------------------------------------------------------
// Generative engineering: a diffusion model turns random atom positions and types into a
// periodic crystal, here a 2 by 2 by 2 block of perovskite (ABO3) cells.

const species = { A: { color: [217, 165, 124], size: .16 }, B: { color: [126, 208, 255], size: .12 }, O: { color: [196, 210, 232], size: .085 } };
const crystal = buildPerovskite();
const diffusionCycle = 10;
let noiseCycle = -1, noise = [];

function buildPerovskite() {
  const atoms = [], half = [0, .5, 1, 1.5, 2];
  for (const x of half) for (const y of half) for (const z of half) {
    const halves = [x, y, z].filter(v => v % 1).length;
    const type = halves === 0 ? 'A' : halves === 3 ? 'B' : halves === 2 ? 'O' : null;
    if (type) atoms.push({ type, at: [x - 1, y - 1, z - 1] });
  }
  return atoms;
}

// The noise level of the cycle: rest at full noise, denoise, rest on the crystal, add noise again.
function noiseLevel(age) {
  if (age < .8) return 1;
  if (age < 6) return 1 - smooth((age - .8) / 5.2);
  if (age < 8.6) return 0;
  return smooth((age - 8.6) / 1.4);
}

function diffusion(ctx, w, h, time) {
  const cycle = Math.floor(time / diffusionCycle), age = time % diffusionCycle, t = noiseLevel(age);
  if (cycle !== noiseCycle) {
    // Each cycle starts from different noise.
    const next = random(1000 + cycle), normal = () => sqrt(-2 * Math.log(next())) * cos(TAU * next());
    noise = crystal.map(() => [normal(), normal(), normal()].map(v => v * .55));
    noiseCycle = cycle;
  }
  const signal = cos(PI / 2 * t), spread = sin(PI / 2 * t);
  const s = min(w, h) * .25, project = turningView(w, h, s, .6 + time * .18);
  const r = (atom, p) => species[atom.type].size * s * (.82 + .3 * clamp(p[2] + .5));
  backdrop(ctx, w, h);

  // Bonds and the cell outline appear only once the structure has formed.
  const formed = 1 - clamp(t / .08);
  if (formed > 0) {
    for (const edge of cubeEdges(2)) stroke(ctx, edge.map(project), `rgba(132,170,214,${.35 * formed})`, 1);
    for (const b of crystal.filter(a => a.type === 'B')) {
      for (const o of crystal.filter(a => a.type === 'O' && hypot(...a.at.map((v, k) => v - b.at[k])) < .51)) {
        stroke(ctx, [project(b.at), project(o.at)], `rgba(126,208,255,${.4 * formed})`, 1.2);
      }
    }
  }
  const placed = crystal.map((atom, i) => {
    const at = atom.at.map((v, k) => signal * v + spread * noise[i][k]);
    return { atom, p: project(at) };
  }).sort((a, b) => a.p[2] - b.p[2]);
  for (const { atom, p } of placed) {
    sphere(ctx, p[0], p[1], r(atom, p), tint(species[atom.type].color, [118, 132, 156], min(1, t * 1.4)));
  }

  // Noise level, from 1000 diffusion steps down to the structure.
  const x = w * .07, top = h * .16, bottom = h * .74;
  stroke(ctx, [[x, top], [x, bottom]], 'rgba(141,177,212,.3)', 2);
  stroke(ctx, [[x, bottom - (bottom - top) * t], [x, bottom]], '#7ec0e8', 2);
  dot(ctx, x, bottom - (bottom - top) * t, 3, '#d9f3ff');
  label(ctx, 'Noise', x, top - 14, { align: 'center' });
  label(ctx, `Step ${round(t * 1000)}`, x + 10, bottom - (bottom - top) * t, { color: '#9fb6cf' });
}

function cubeEdges(size) {
  const c = [-size / 2, size / 2], edges = [];
  for (const a of c) for (const b of c) {
    edges.push([[c[0], a, b], [c[1], a, b]], [[a, c[0], b], [a, c[1], b]], [[a, b, c[0]], [a, b, c[1]]]);
  }
  return edges;
}

// ---------------------------------------------------------------------------------------------
// Autonomous experimentation: active learning maps a property across a wafer. A Gaussian-process
// model predicts every die and sends the probe to the die where it is least certain.

const wafer = buildWaferPlan();
const probeInterval = .6, waferHold = 3;
const waferCycle = (wafer.picks.length - wafer.start) * probeInterval + waferHold;
const palette = [[29, 58, 110], [79, 163, 199], [233, 185, 122]];

function buildWaferPlan() {
  const pitch = 2 / 13, dies = [];
  for (let i = -7; i <= 7; i++) for (let j = -7; j <= 7; j++) {
    const u = i * pitch, v = j * pitch, reach = hypot(abs(u) + pitch / 2, abs(v) + pitch / 2);
    if (reach < .97) dies.push({ u, v });
  }
  // The property to discover: a radial trend, a tilt and one local hot spot.
  const truth = ({ u, v }) => .5 * (1 - (u * u + v * v)) + .18 * u * v + .12 * u
    + .38 * exp(-((u - .38) ** 2 + (v + .3) ** 2) / .06);
  const values = dies.map(truth), low = min(...values), high = max(...values);
  dies.forEach((d, i) => { d.truth = (values[i] - low) / (high - low); });

  const length = .36, noise = 1e-4;
  const kernel = (a, b) => exp(-((a.u - b.u) ** 2 + (a.v - b.v) ** 2) / (2 * length * length));
  const nearest = (u, v) => dies.reduce((best, d, i) => hypot(d.u - u, d.v - v) < hypot(dies[best].u - u, dies[best].v - v) ? i : best, 0);
  const picks = [nearest(0, 0), nearest(-.6, .42), nearest(.55, -.5)];
  const states = [];
  while (picks.length <= 27) {
    const state = posterior(picks);
    states[picks.length] = state;
    if (picks.length === 27) break;
    let best = 0;
    state.variance.forEach((v, i) => { if (v > state.variance[best]) best = i; });
    picks.push(best);
  }
  return { dies, picks, states, start: 3 };

  function posterior(chosen) {
    const n = chosen.length, K = chosen.map(a => chosen.map(b => kernel(dies[a], dies[b])));
    for (let i = 0; i < n; i++) K[i][i] += noise;
    const L = cholesky(K), mean0 = .5;
    const y = chosen.map(i => dies[i].truth - mean0);
    const alpha = solveUpper(L, solveLower(L, y));
    const mean = [], variance = [];
    for (const d of dies) {
      const k = chosen.map(i => kernel(d, dies[i]));
      mean.push(mean0 + k.reduce((sum, v, i) => sum + v * alpha[i], 0));
      const z = solveLower(L, k);
      variance.push(max(0, 1 - z.reduce((sum, v) => sum + v * v, 0)));
    }
    const error = sqrt(dies.reduce((sum, d, i) => sum + (mean[i] - d.truth) ** 2, 0) / dies.length);
    return { mean, variance, error };
  }
}

function abs(v) { return v < 0 ? -v : v; }

function cholesky(A) {
  const n = A.length, L = A.map(() => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let sum = A[i][j];
      for (let k = 0; k < j; k++) sum -= L[i][k] * L[j][k];
      L[i][j] = i === j ? sqrt(max(sum, 1e-12)) : sum / L[j][j];
    }
  }
  return L;
}
function solveLower(L, b) {
  const x = [];
  for (let i = 0; i < b.length; i++) {
    let sum = b[i];
    for (let k = 0; k < i; k++) sum -= L[i][k] * x[k];
    x.push(sum / L[i][i]);
  }
  return x;
}
function solveUpper(L, b) {
  const n = b.length, x = new Array(n);
  for (let i = n - 1; i >= 0; i--) {
    let sum = b[i];
    for (let k = i + 1; k < n; k++) sum -= L[k][i] * x[k];
    x[i] = sum / L[i][i];
  }
  return x;
}

function colorAt(t) {
  const i = t < .5 ? 0 : 1, f = t < .5 ? t * 2 : t * 2 - 1;
  return tint(palette[i], palette[i + 1], clamp(f));
}

function waferMap(ctx, w, h, time) {
  const age = time % waferCycle;
  const step = Math.floor(age / probeInterval), last = wafer.picks.length - 1;
  const count = min(last + 1, wafer.start + step); // dies measured so far
  const state = wafer.states[count];
  const radius = min(w * .4, h * .38), cx = w * .46, cy = h * .5, pitch = 2 / 13 * radius;
  backdrop(ctx, w, h);

  // Wafer with its notch.
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, PI / 2 + .05, PI / 2 + TAU - .05);
  ctx.lineTo(cx, cy + radius * .95);
  ctx.closePath();
  ctx.fillStyle = '#1a2a40';
  ctx.fill();
  ctx.strokeStyle = 'rgba(160,190,220,.5)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  const measured = new Set(wafer.picks.slice(0, count));
  wafer.dies.forEach((d, i) => {
    const x = cx + d.u * radius - pitch / 2 + 1, y = cy + d.v * radius - pitch / 2 + 1;
    ctx.fillStyle = rgb(colorAt(clamp(state.mean[i])));
    ctx.fillRect(x, y, pitch - 2, pitch - 2);
    // Uncertain dies are shaded darker.
    ctx.fillStyle = `rgba(10,18,36,${.82 * sqrt(state.variance[i])})`;
    ctx.fillRect(x, y, pitch - 2, pitch - 2);
    if (measured.has(i)) {
      ctx.strokeStyle = 'rgba(236,246,255,.9)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(x + 2, y + 2, pitch - 6, pitch - 6);
    }
  });

  // The probe moves from the last measured die to the next one.
  if (count <= last) {
    const from = wafer.dies[wafer.picks[count - 1]], to = wafer.dies[wafer.picks[count]];
    const move = smooth((age % probeInterval) / (probeInterval * .55));
    const x = cx + mix(from.u, to.u, move) * radius, y = cy + mix(from.v, to.v, move) * radius;
    glow(ctx, x, y, pitch * .9, pitch * .9, 'rgba(255,210,135,.4)', 'rgba(255,210,135,0)');
    ctx.strokeStyle = '#f0c38a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, pitch * .38, 0, TAU);
    ctx.stroke();
  }

  // Map error against the number of measurements.
  const left = w * .8, right = w * .95, top = h * .12, bottom = h * .26;
  const errors = wafer.states.slice(wafer.start).map(s => s.error), worst = errors[0];
  const point = (n, e) => [mix(left, right, n / (errors.length - 1)), mix(bottom, top, e / worst)];
  stroke(ctx, [[left, top], [left, bottom], [right, bottom]], 'rgba(141,177,212,.35)', 1);
  const done = errors.slice(0, count - wafer.start + 1);
  if (done.length > 1) stroke(ctx, done.map((e, n) => point(n, e)), '#9edfeb', 1.4);
  dot(ctx, ...point(done.length - 1, done.at(-1)), 2.4, '#9edfeb');
  label(ctx, 'Map error', left, top - 10);
}

// ---------------------------------------------------------------------------------------------
// The open item in the capability list selects the figure. Its figure name, caption and
// description are data attributes set in technology.astro.

// still: the moment shown to visitors who prefer reduced motion
const figures = {
  reasoning: { draw: reasoning, still: 7.5 },
  forces: { draw: forces, still: 4.2 },
  diffusion: { draw: diffusion, still: 7.5 },
  wafer: { draw: waferMap, still: (wafer.picks.length - wafer.start) * probeInterval + 1 },
};
const canvas = document.getElementById('capability-art');
const caption = document.getElementById('instrument-label');
const items = [...document.querySelectorAll('.capabilities details')];

let selected = items.find(item => item.open);
let time = reducedMotion.matches ? figures[selected.dataset.figure].still : 0;

const refresh = animate(canvas, {
  draw: (ctx, width, height) => figures[selected.dataset.figure].draw(ctx, width, height, time),
  advance: seconds => { time += seconds; },
  interval: 40,
  maxRatio: 1.65,
});

for (const item of items) {
  item.addEventListener('toggle', () => {
    if (!item.open || item === selected) return;
    selected = item;
    time = reducedMotion.matches ? figures[item.dataset.figure].still : 0;
    caption.textContent = item.dataset.caption;
    canvas.closest('figure').setAttribute('aria-label', item.dataset.description);
    refresh();
  });
}
