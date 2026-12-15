// The five drawings in the atom-to-package zoom, each in its own local coordinates.
// Every scene has a fixed place in the next larger one, so the camera can move through all of them.
// x runs left to right, y toward the viewer and z up. The viewer looks from the front left, above.
import { clamp, face, mix, random, stroke, TAU } from '../lib/canvas.js';

// All scenes share this oblique projection.
export const project = ([x, y, z = 0]) => [x + .37 * y, .67 * y - .205 * x - .86 * z];

const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const box = (x0, x1, y0, y1) => rect(x0, y0, x1 - x0, y1 - y0);
const chamfered = (x, y, w, h, r) => [
  [x + r, y], [x + w - r, y], [x + w, y + r], [x + w, y + h - r],
  [x + w - r, y + h], [x + r, y + h], [x, y + h - r], [x, y + r],
];
const lift = (outline, z) => outline.map(([x, y]) => project([x, y, z]));
const line = (g, points, ink, width) => stroke(g, points.map(project), ink, width);
// A flat polygon at height z.
const plate = (g, outline, z, fill, edge = null, width = .003) => face(g, lift(outline, z), fill, edge, width);

function metal(g, a, b, c) {
  const gradient = g.createLinearGradient(-1.5, .9, 1.4, -1);
  gradient.addColorStop(0, a);
  gradient.addColorStop(.53, b);
  gradient.addColorStop(1, c);
  return gradient;
}

// An extruded outline: the sides that face the viewer, then the top.
function solid(g, outline, bottom, top, { fill, front, side, edge }, width = .003) {
  const a = lift(outline, top), b = lift(outline, bottom);
  for (let i = 0; i < a.length; i++) {
    const j = (i + 1) % a.length;
    if (a[j][0] >= a[i][0]) continue;
    const facesFront = Math.abs(outline[j][0] - outline[i][0]) > Math.abs(outline[j][1] - outline[i][1]);
    face(g, [a[i], a[j], b[j], b[i]], facesFront ? front : side, undefined, width);
  }
  face(g, a, fill, edge, width);
}

// Material looks: top, front face, side face and edge highlight.
const look = (fill, front, side, edge) => ({ fill, front, side, edge });
const looks = {
  silicon: look('#86b6dd', '#5d8cb8', '#6e9dc8', '#d3ebfa'),
  gate: look('#a9b6c6', '#6f7e93', '#86949f', '#e4ecf3'),
  spacer: look('#c4d1db', '#8e9cab', '#a2b0bd', '#eef4f8'),
  nType: look('#4f8fb8', '#2f6489', '#3b759c', '#8fd0ea'),
  pType: look('#b07a92', '#7c4b62', '#8f5b72', '#e2a9bd'),
  copper: look('#d9a373', '#8a6045', '#a87556', '#f6cd9b'),
  contact: look('#bcc8cf', '#7d8a94', '#919ea8', '#eef3f5'),
  dielectric: look('rgba(52,72,102,.45)', 'rgba(36,52,78,.45)', 'rgba(44,62,90,.45)', 'rgba(150,180,215,.5)'),
};

// ---------------------------------------------------------------------------------------------
// Silicon atom, inside a faded diamond lattice

const latticeSize = 4.05;
const diamondBasis = [
  [0, 0, 0], [0, .5, .5], [.5, 0, .5], [.5, .5, 0],
  [.25, .25, .25], [.25, .75, .75], [.75, .25, .75], [.75, .75, .25],
];
const { atoms, bonds } = buildLattice();
let cloud;

function buildLattice() {
  const cells = [-2, -1, 0, 1], atoms = [], bonds = [];
  for (const x of cells) for (const y of cells) for (const z of cells) {
    for (const b of diamondBasis) {
      const r = [x + b[0], y + b[1], z + b[2]], length = Math.hypot(...r);
      if (length > 1.28) continue;
      const xyz = r.map(v => v * latticeSize);
      atoms.push({ xyz, at: project(xyz), length, depth: xyz[1] * .64 + xyz[2] * .68 - xyz[0] * .25 });
    }
  }
  atoms.sort((a, b) => a.depth - b.depth);
  atoms.forEach((a, i) => {
    for (const b of atoms.slice(0, i)) {
      const distance = Math.hypot(...a.xyz.map((v, k) => v - b.xyz[k]));
      if (Math.abs(distance - latticeSize * Math.sqrt(3) / 4) < .001) bonds.push([a, b]);
    }
  });
  return { atoms, bonds };
}

// A schematic density sample of one bonded atom: a round core and four tetrahedral lobes.
function drawCloud() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 800;
  const g = canvas.getContext('2d'), next = random(2509), center = 240;
  g.scale(800 / 480, 800 / 480);
  const gas = (r, color, end) => {
    const gradient = g.createRadialGradient(center, center, 0, center, center, r);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, end);
    g.fillStyle = gradient;
    g.fillRect(center - r, center - r, 2 * r, 2 * r);
  };
  const normal = () => Math.sqrt(-2 * Math.log(next())) * Math.cos(TAU * next());
  const lobes = [[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]];
  gas(200, 'rgba(73,107,251,.28)', 'rgba(45,70,164,0)');
  gas(87, 'rgba(100,196,245,.27)', 'rgba(42,114,220,0)');
  for (let i = 0; i < 19000; i++) {
    const inLobe = next() < .87 ? 1 : 0;
    const length = inLobe * Math.abs(normal()) * .35, spread = .11 + .10 * length + .04 * next();
    const xyz = lobes[i % 4].map(axis => axis * length + normal() * spread);
    const [u, v] = project(xyz), far = Math.hypot(...xyz) > .55;
    g.fillStyle = i % 7 === 0 ? 'rgba(198,221,255,.55)' : far ? 'rgba(110,143,246,.38)' : 'rgba(123,203,249,.36)';
    g.beginPath();
    g.arc(center + u * 136, center + v * 136, .20 + .78 * next(), 0, TAU);
    g.fill();
  }
  gas(21, 'rgba(218,242,255,.90)', 'rgba(115,207,255,0)');
  gas(6, 'rgba(255,251,225,.98)', 'rgba(232,253,255,0)');
  return canvas;
}

function drawAtom(g, opacity) {
  cloud ??= drawCloud();
  const size = 3.53;
  g.globalAlpha = opacity;
  for (const [a, b] of bonds) {
    const alpha = .20 * Math.exp(-2 * Math.min(a.length, b.length));
    stroke(g, [a.at, b.at], `rgba(117,188,245,${alpha})`, .016);
  }
  for (const { at, length, depth } of atoms) {
    if (length === 0) continue;
    g.globalAlpha = opacity * Math.exp(-length * 1.7) * (.22 + .26 * clamp((depth + 4) / 8));
    g.drawImage(cloud, at[0] - size / 2, at[1] - size / 2, size, size);
  }
  g.globalAlpha = opacity;
  g.drawImage(cloud, -size / 2, -size / 2, size, size);
}

// ---------------------------------------------------------------------------------------------
// Gate-all-around nanosheet transistor with a backside power contact, in a section through the
// gate. The channel runs along x, from the source (left) to the drain (right).

const sheets = [[.07, .13], [.21, .27], [.35, .41]]; // bottom and top of each nanosheet
const sheetWidth = .3, gateLength = .17, gateTop = .55;
const atomSite = [0, sheetWidth, .24]; // in the middle nanosheet, on the section face

function drawTransistor(g, polarity = 'n') {
  const doped = polarity === 'p' ? looks.pType : looks.nType;
  // Backside: the power rail, the nano-TSV to the source, and the dielectric around it.
  solid(g, box(-.85, .85, -.45, .45), -.46, -.36, { ...looks.copper, fill: metal(g, '#b9855e', '#efc195', '#b48663') });
  solid(g, box(-.58, -.42, .2, .34), -.36, 0, looks.copper);
  solid(g, box(-.85, .85, -.45, .45), -.36, -.03, looks.dielectric);
  solid(g, box(-.85, .85, -.45, .45), -.03, 0, look('#3a4d68', '#26354b', '#2f4059', '#7d97b5'));

  // Drain, then the gate region, then the source: from back to front along the view.
  solid(g, chamfered(.22, -.36, .6, .72, .06), 0, .48, doped);
  drawGateStack(g);
  solid(g, chamfered(-.82, -.36, .6, .72, .06), 0, .48, doped);

  // Front side: drain contact and gate contact, each to a signal wire.
  solid(g, box(.42, .62, -.14, .14), .48, .74, looks.contact);
  solid(g, box(-.07, .07, -.32, -.18), gateTop, .74, looks.contact);
  solid(g, box(.36, .68, -.42, .42), .74, .8, looks.copper);
  solid(g, box(-.13, .13, -.45, .45), .74, .8, looks.copper);
}

// The gate wraps every nanosheet. Its front wall is cut away at y = sheetWidth, so the section
// shows gate metal and high-k dielectric between and around the sheets.
function drawGateStack(g) {
  const x0 = -gateLength, x1 = gateLength, back = -.46;
  solid(g, box(x0 - .05, x1 + .05, back, -sheetWidth), 0, gateTop, looks.spacer);
  solid(g, box(x0, x1, back, -sheetWidth), 0, gateTop, looks.gate);
  let below = 0;
  for (const [bottom, top] of sheets) {
    solid(g, box(x0, x1, -sheetWidth, sheetWidth), below, bottom, looks.gate);
    // Inner spacers between the sheets, on both sides of the gate.
    for (const [a, b] of [[x1, x1 + .05], [x0 - .05, x0]]) solid(g, box(a, b, -sheetWidth, sheetWidth), below, bottom, looks.spacer);
    solid(g, box(x0 - .05, x1 + .05, -sheetWidth, sheetWidth), bottom, top, looks.silicon);
    // High-k dielectric around the sheet, seen on the section face.
    line(g, [[x0, sheetWidth, bottom - .006], [x1, sheetWidth, bottom - .006]], '#8fe3dc', .006);
    line(g, [[x0, sheetWidth, top + .006], [x1, sheetWidth, top + .006]], '#8fe3dc', .006);
    below = top;
  }
  solid(g, box(x0 - .05, x1 + .05, back, sheetWidth), below, gateTop, looks.spacer);
  solid(g, box(x0, x1, back, sheetWidth), below, gateTop, looks.gate);
}

// ---------------------------------------------------------------------------------------------
// Standard cell: nanosheet transistors on two rows (n-type in front, p-type behind), backside
// power rails under each row, nano-TSVs to the sources, and signal wires on the front side.

const cellDevice = .3; // scale of the transistor scene inside the cell
const rows = [{ y: -.45, polarity: 'p' }, { y: .45, polarity: 'n' }];
const gatesX = [1, .5, 0, -.5, -1];
const u = cellDevice; // shorthand for heights taken from the transistor scene

function drawCell(g) {
  solid(g, box(-1.4, 1.4, -1, 1), -.2, -.14, look('#24344c', '#1a273a', '#203046', '#5f7894'));
  for (const { y } of rows) {
    solid(g, box(-1.62, 1.35, y - .14, y + .14), -.46 * u, -.36 * u, { ...looks.copper, fill: metal(g, '#b9855e', '#efc195', '#b48663') });
  }
  solid(g, box(-1.4, 1.4, -1, 1), -.36 * u, -.03 * u, looks.dielectric);
  for (const { y } of rows) {
    // Nano-TSVs from every source down to the rail.
    for (const x of [-.75, .25]) solid(g, box(x - .025, x + .025, y - .02, y + .02), -.36 * u, 0, looks.copper);
  }
  solid(g, box(-1.4, 1.4, -1, 1), -.03 * u, 0, look('#3a4d68', '#26354b', '#2f4059', '#7d97b5'));
  // Each row from back to front, and within a row from right to left, so nearer parts cover
  // farther ones. The gates run across both rows, so each row draws its half of every gate.
  for (const [index, { y, polarity }] of rows.entries()) {
    const doped = polarity === 'p' ? looks.pType : looks.nType;
    const span = index === 0 ? [-.78, 0] : [0, .78];
    const parts = [
      ...[1.22, .75, .25, -.25, -.75, -1.22].map(x => ({ x, draw: () => {
        const w = Math.abs(x) > 1 ? .26 : .36;
        solid(g, chamfered(x - w / 2, y - .11, w, .22, .02), 0, .48 * u, doped);
      } })),
      ...gatesX.map(x => ({ x, draw: () => {
        solid(g, box(x - .065, x + .065, ...span), 0, gateTop * u, looks.spacer);
        solid(g, box(x - .05, x + .05, ...span), 0, gateTop * u + .003, looks.gate);
      } })),
    ];
    for (const part of parts.sort((a, b) => b.x - a.x)) part.draw();
    for (const x of [.75, -.25]) solid(g, box(x - .05, x + .05, y - .04, y + .04), .48 * u, .74 * u, looks.contact);
  }
  // Front-side signal wires: four tracks along the row, and two crossing wires above them.
  for (const y of [-.72, -.18, .18, .72]) {
    solid(g, box(-1.35, 1.35, y - .035, y + .035), .74 * u, .8 * u, look('rgba(217,163,115,.78)', 'rgba(138,96,69,.78)', 'rgba(168,117,86,.78)', 'rgba(246,205,155,.9)'));
  }
  for (const x of [-.6, .6]) {
    solid(g, box(x - .04, x + .04, -.9, .9), .9 * u, .97 * u, look('rgba(217,163,115,.7)', 'rgba(138,96,69,.7)', 'rgba(168,117,86,.7)', 'rgba(246,205,155,.85)'));
  }
}

// ---------------------------------------------------------------------------------------------
// Compute chiplet: compute units, a band of SRAM cache and a die-to-die interface

const cellX = -.98, cellY = .26, cellZ = .012, cellScale = .045;

function drawChiplet(g) {
  solid(g, chamfered(-1.9, -1.15, 3.8, 2.3, .05), -.12, 0,
    { fill: metal(g, '#2d3f55', '#4b6178', '#30475c'), front: '#223043', side: '#3a4b62', edge: '#b4bfc8' });
  const next = random(77);
  // Compute units: two blocks of 3 by 4, each unit with vector lanes, registers and local memory.
  for (const [bx, by] of [[-1.72, -1.0], [-1.72, .14]]) {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
      const x = bx + i * .58, y = by + j * .29, w = .54, h = .26;
      plate(g, rect(x, y, w, h), .004, '#5d7891', '#91aabb', .005);
      for (let k = 0; k < 8; k++) line(g, [[x + .03, y + .03 + k * .026, .006], [x + .3, y + .03 + k * .026, .006]], k % 2 ? '#a9bfcf' : '#7f9cb3', .006);
      plate(g, rect(x + .33, y + .03, .18, .09), .006, '#8a7a9a', '#b9a9c8', .004);
      plate(g, rect(x + .33, y + .14, .18, .09), .006, '#6f8f88', '#a6c4bc', .004);
      if (next() < .5) plate(g, rect(x + .03, y + .03, .05, .05), .007, '#c9b38f');
    }
  }
  // Shared SRAM cache between the two blocks.
  plate(g, rect(-1.72, -.12, 2.28, .22), .004, '#3f5a73', '#8fb0c8', .006);
  for (let k = 0; k < 36; k++) {
    const x = -1.7 + k * .063;
    line(g, [[x, -.1, .006], [x, .08, .006]], k % 6 === 0 ? '#c9d3a8' : '#7895ac', .004);
  }
  // Die-to-die interface: a dense field of hybrid-bond pads.
  plate(g, rect(.66, -1.02, 1.12, 2.04), .004, '#40566f', '#9fb5c8', .006);
  for (let i = 0; i < 16; i++) for (let j = 0; j < 30; j++) {
    plate(g, rect(.7 + i * .068, -.99 + j * .067, .034, .034), .006, j % 5 === 0 ? '#e6cfa3' : '#c8b28c');
  }
  // This window is exactly the floor area of the standard-cell scene.
  plate(g, chamfered(cellX - 1.4 * cellScale, cellY - 1 * cellScale, 2.8 * cellScale, 2 * cellScale, .004),
    cellZ, '#476577', '#d6b47f', .006);
}

// ---------------------------------------------------------------------------------------------
// Chiplet package: eight compute chiplets hybrid bonded onto two base dies, eight HBM stacks,
// a silicon interposer and the package substrate.

const chipletX = .51, chipletY = .2375, chipletZ = .16, chipletScale = .2;

function drawHbm(g, x, y) {
  solid(g, box(x, x + .62, y, y + .4), .05, .075, look('#4b5868', '#323c48', '#3b4654', '#8796a8'));
  for (let layer = 0; layer < 12; layer++) {
    const z0 = .075 + layer * .016;
    solid(g, box(x, x + .62, y, y + .4), z0, z0 + .014,
      look(layer === 11 ? '#5a6878' : '#46525f', layer % 2 ? '#2c353f' : '#36414d', '#3d4855', '#8a99aa'), .002);
  }
  plate(g, rect(x + .04, y + .04, .54, .32), .268, '#606f80', '#9aa9b8', .003);
}

function drawPackage(g) {
  solid(g, chamfered(-2.3, -1.45, 4.6, 2.9, .08), -.14, 0,
    { fill: metal(g, '#1d3b40', '#2c5157', '#203f45'), front: '#172a2f', side: '#1c3439', edge: '#5f8c88' });
  // Land-side capacitors along the substrate edge.
  for (let i = 0; i < 14; i++) {
    for (const y of [-1.3, 1.2]) solid(g, box(-2 + i * .3, -1.88 + i * .3, y, y + .08), 0, .035, look('#a69379', '#726454', '#817463', '#d8c7aa'));
  }
  solid(g, box(-1.95, 1.95, -1.15, 1.15), 0, .05, { fill: metal(g, '#5b6b7e', '#8796a8', '#5f6f82'), front: '#3e4a59', side: '#4a5868', edge: '#c3ced8' });
  // The right-hand HBM stacks lie behind the base dies and the left-hand ones in front.
  for (const y of [-1.05, -.55, .05, .55]) drawHbm(g, 1.25, y);
  for (const x of [.02, -1]) {
    solid(g, box(x, x + .98, -.95, .95), .05, .134, { fill: metal(g, '#3f5168', '#60758d', '#44566c'), front: '#2b3848', side: '#344355', edge: '#a8b8c8' });
  }
  // Compute chiplets, four on each base die, from back to front.
  for (const y of [-.7125, -.2375, .2375, .7125]) {
    for (const x of [.51, -.51]) {
      // Hybrid bonding joins the dies copper to copper, with no bumps: only a thin bond layer.
      solid(g, box(x - .38, x + .38, y - .23, y + .23), .134, .136, look('#d7b98a', '#8c7556', '#a08664', '#f3dcb3'), .002);
      g.save();
      g.translate(...project([x, y, chipletZ]));
      g.scale(chipletScale, chipletScale);
      drawChiplet(g);
      g.restore();
    }
  }
  for (const y of [-1.05, -.55, .05, .55]) drawHbm(g, -1.87, y);
}

// ---------------------------------------------------------------------------------------------
// The scenes, from smallest to largest:
//   at, scale  position and size inside the next larger scene
//   view       width that the camera shows
//   bounds     the scene's extent in 3-D, which sets the area cached as an image
//   notes      [point, text, x, y], with the text position as a fraction of the canvas

export const scenes = [
  {
    label: 'Silicon atom, electron density',
    draw: drawAtom, at: atomSite, scale: .06, view: 3.32,
    notes: [],
  },
  {
    label: 'Gate-all-around nanosheet transistor, backside power',
    draw: g => drawTransistor(g, 'n'), at: [0, .45, 0], scale: cellDevice, view: 3.3,
    bounds: [[-.9, -.5, -.5], [.9, .5, .85]],
    notes: [
      [[-.52, -.1, .48], 'Source', .14, .34],
      [[0, -.4, .8], 'Gate', .42, .1],
      [[.52, .1, .8], 'Drain', .82, .2],
      [[-.03, sheetWidth, .24], 'Nanosheets', .6, .78],
      [[-.5, .27, -.2], 'Backside contact', .14, .82],
    ],
  },
  {
    label: 'Standard cell, backside power delivery',
    draw: drawCell, at: [cellX, cellY, cellZ], scale: cellScale, view: 3.3,
    bounds: [[-1.65, -1.05, -.25], [1.45, 1.05, .35]],
    notes: [
      [[-1.2, .72, .8 * u], 'Front-side signal wires', .16, .18],
      [[-1.55, .45, -.4 * u], 'Backside power rail', .1, .78],
      [[.25, .45, -.2 * u], 'Nano-TSV', .62, .9],
    ],
  },
  {
    label: 'Compute chiplet',
    draw: drawChiplet, at: [chipletX, chipletY, chipletZ], scale: chipletScale, view: 3.95,
    bounds: [[-1.95, -1.2, -.14], [1.95, 1.2, .02]],
    notes: [
      [[-1.4, -.85, .006], 'Compute units', .2, .2],
      [[-.4, -.02, .006], 'SRAM cache', .44, .8],
      [[1.2, 0, .006], 'Die-to-die interface', .84, .22],
    ],
  },
  {
    label: 'Chiplet package, 3D hybrid bonding with HBM',
    draw: drawPackage, at: [0, 0, 0], scale: 1, view: 5,
    bounds: [[-2.35, -1.5, -.16], [2.35, 1.5, .3]],
    notes: [
      [[-.51, -.2375, chipletZ], 'Compute chiplets on base dies', .3, .14],
      [[1.56, .75, .27], 'HBM stack', .86, .82],
      [[1.9, -1.1, .05], 'Silicon interposer', .88, .14],
      [[-2.1, 1.3, 0], 'Package substrate', .12, .86],
    ],
  },
];

// The drawn area of a scene, from the corners of its bounds.
for (const scene of scenes) {
  if (!scene.bounds) continue;
  const [[x0, y0, z0], [x1, y1, z1]] = scene.bounds, corners = [];
  for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) corners.push(project([x, y, z]));
  const xs = corners.map(p => p[0]), ys = corners.map(p => p[1]);
  scene.box = [Math.min(...xs) - .03, Math.min(...ys) - .03, Math.max(...xs) + .03, Math.max(...ys) + .03];
}
