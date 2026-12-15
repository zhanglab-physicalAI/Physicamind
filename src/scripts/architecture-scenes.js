// The five drawings in the atom-to-board zoom, each in its own local coordinates.
// Every scene has a fixed place in the next larger one, so the camera can move through all of them.
import { clamp, face, mix, random, stroke, TAU } from '../lib/canvas.js';

// All scenes share this oblique projection.
export const project = ([x, y, z = 0]) => [x + .37 * y, .67 * y - .205 * x - .86 * z];

const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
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
function solid(g, outline, top, bottom, { fill, front, side, edge }) {
  const a = lift(outline, top), b = lift(outline, bottom);
  for (let i = 0; i < a.length; i++) {
    const j = (i + 1) % a.length;
    if (a[j][0] >= a[i][0]) continue;
    const facesFront = Math.abs(outline[j][0] - outline[i][0]) > Math.abs(outline[j][1] - outline[i][1]);
    face(g, [a[i], a[j], b[j], b[i]], facesFront ? front : side, undefined, .003);
  }
  face(g, a, fill, edge, .003);
}

function copper(g, route, width, z) {
  line(g, route.map(([x, y]) => [x, y, z]), '#685044', width);
  line(g, route.map(([x, y]) => [x, y, z]), '#d9a373', width * .73);
  line(g, route.map(([x, y]) => [x, y, z + .002]), '#f6cd9b', width * .21);
}

function hole(g, x, y, r, z, center = '#0b1720') {
  for (const [radius, ink] of [[r, '#a3815d'], [r * .83, '#ebc89c'], [r * .59, center]]) {
    const circle = Array.from({ length: 30 }, (_, i) =>
      [x + radius * Math.cos(TAU * i / 30), y + radius * Math.sin(TAU * i / 30)]);
    plate(g, circle, z, ink);
  }
}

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
// Transistor

function drawTransistor(g, polarity) {
  const [doped, dopedEdge] = polarity === 'p' ? ['#ab7188', '#df9fae'] : ['#4784aa', '#78c9df'];
  solid(g, rect(-1.23, -.60, 2.46, 1.20), 0, -.36,
    { fill: metal(g, '#384d72', '#6582a4', '#425b79'), front: '#28364e', side: '#344761', edge: '#8aa3bd' });
  for (const [left, right] of [[-1.08, -.23], [.23, 1.08]]) {
    // The source and drain extend below the oxide into the front section face.
    plate(g, rect(left, -.46, right - left, 1.06), .002, doped, dopedEdge, .007);
    const junction = [[left, .60, 0], [right, .60, 0], [right - .045, .60, -.10], [left + .045, .60, -.10]];
    face(g, junction.map(project), doped, dopedEdge, .005);
  }
  const contact = { fill: metal(g, '#96b2c5', '#e0e7e7', '#8ca0b2'), front: '#697e91', side: '#8597a6', edge: '#e4eff2' };
  for (const x of [-.80, .80]) solid(g, chamfered(x - .16, -.23, .32, .46, .036), .115, .004, contact);
  solid(g, rect(-.31, -.55, .62, 1.1), .057, .005,
    { fill: '#8ad5d4', front: '#538d9c', side: '#5a9ba3', edge: '#b4ede6' });
  solid(g, chamfered(-.265, -.57, .53, 1.14, .023), .295, .057,
    { fill: metal(g, '#d1a173', '#f0c397', '#b68d78'), front: '#9a705a', side: '#bc8c6e', edge: '#ffe1b7' });
  // Gate metal laminations and the dielectric spacers beside the gate.
  for (const z of [.10, .15, .20, .25]) line(g, [[-.24, .57, z], [.24, .57, z]], 'rgba(255,220,180,.45)', .006);
  for (const x of [-.315, .271]) {
    solid(g, rect(x, -.54, .045, 1.08), .197, .057,
      { fill: '#acbfcc', front: '#768a9f', side: '#7d95a2', edge: '#d0dee1' });
  }
}

// ---------------------------------------------------------------------------------------------
// CMOS inverter: two transistors, supply rails and the input and output wiring

const nmosY = .52, pmosY = -.53, deviceScale = .46;

function drawInverter(g) {
  solid(g, chamfered(-1.2, -1.05, 2.4, 2.10, .06), -.045, -.18,
    { fill: metal(g, '#354762', '#546981', '#373f55'), front: '#25354d', side: '#314158', edge: '#7892aa' });
  // The n-well sits under the p-channel device.
  plate(g, rect(-1.13, -.99, 2.26, .94), -.041, '#57495e', '#927386', .008);
  plate(g, rect(-1.13, .03, 2.26, .95), -.041, '#364f69', '#6188a4', .008);
  for (const [y, polarity] of [[pmosY, 'p'], [nmosY, 'n']]) {
    g.save();
    g.translate(...project([0, y, .02]));
    g.scale(deviceScale, deviceScale);
    drawTransistor(g, polarity);
    g.restore();
  }
  // The wiring meets the contacts of the transistors drawn above.
  const rails = [[pmosY, -.93], [nmosY, .93]];
  const drainX = .8 * deviceScale, gateZ = .02 + deviceScale * .295, drainZ = .02 + deviceScale * .115;
  for (const [y, rail] of rails) {
    copper(g, [[-drainX, y], [-drainX, rail]], .045, .082);
    copper(g, [[-1.12, rail], [1.12, rail]], .095, .082);
  }
  copper(g, [[0, pmosY], [0, nmosY]], .046, gateZ);
  copper(g, [[-1.15, 0], [0, 0]], .052, gateZ);
  copper(g, [[drainX, pmosY], [drainX, nmosY]], .049, drainZ + .013);
  copper(g, [[drainX, 0], [1.14, 0]], .055, drainZ + .013);
  for (const y of [pmosY, nmosY]) {
    plate(g, rect(-.045, y - .045, .09, .09), gateZ + .004, '#f7dfaf', '#9b7f66', .005);
    plate(g, rect(drainX - .045, y - .045, .09, .09), drainZ + .017, '#edc794', '#9b7f66', .005);
  }
  // Well and body taps to the supply rails.
  for (const [y, rail] of rails) {
    solid(g, rect(-.88, y - .085, .15, .17), .082, -.037,
      { fill: '#a3adac', front: '#697881', side: '#768792', edge: '#d1d6ca' });
    copper(g, [[-.805, y], [-.805, rail]], .036, .082);
  }
}

// ---------------------------------------------------------------------------------------------
// Chip die: standard cells, analog blocks, memory banks, routing and the pad ring

const cellX = -.426, cellY = .1545, cellZ = .03, cellScale = .049;
const padX = i => -1.15 + i * .115, padY = i => -.73 + i * .122;

function drawStandardCells(g) {
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 8; col++) {
      if (row === 7 && col === 4) continue; // the detailed inverter goes here
      const x = -1.14 + col * .16, y = -.76 + row * .123, key = row * 13 + col * 37;
      plate(g, rect(x, y, .148, .107), .013,
        ['#7e93a4', '#879185', '#856e7a', '#898665', '#6d8299'][key % 5], '#334251', .006);
      for (let k = 0; k < 4; k++) {
        const trackY = y + .012 + k * .024, end = x + .138 - key % 4 * .008;
        line(g, [[x + .008, trackY, .015], [end, trackY, .015]], k % 2 ? '#c2b58f' : '#a4aab0', .0035);
      }
    }
  }
}

function drawAnalogBlocks(g) {
  for (let i = 0; i < 4; i++) {
    const x = -1.15 + i * .305, z = .019;
    plate(g, rect(x, .405, .272, .29), .016, '#62767e', '#a7a698', .007);
    for (let j = 0; j < 9; j++) {
      const y = .423 + j * .028;
      line(g, [[x + .016, y, z], [x + .106, y, z], [x + .13, y + .012, z], [x + .251, y + .012, z]],
        j % 3 === 0 ? '#d1b999' : '#a1b0aa', .006);
    }
  }
}

function drawMemoryBanks(g) {
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 2; j++) {
      const x = .27 + j * .42, y = -.74 + i * .49;
      plate(g, rect(x, y, .385, .44), .014, i % 2 ? '#536f80' : '#52667b', '#9eb3bc', .009);
      for (let k = 0; k < 18; k++) {
        const columnX = x + .014 + k * .020;
        line(g, [[columnX, y + .020, .016], [columnX, y + .42, .016]], k % 4 === 0 ? '#b2b2a1' : '#869ba1', .006);
      }
      for (const dy of [.11, .22, .33]) line(g, [[x, y + dy, .018], [x + .38, y + dy, .018]], '#354957', .008);
    }
  }
}

function drawDie(g) {
  solid(g, chamfered(-1.43, -1.04, 2.86, 2.08, .055), 0, -.12,
    { fill: metal(g, '#324459', '#576b7e', '#344e62'), front: '#263143', side: '#45536a', edge: '#b4bfc8' });
  drawStandardCells(g);
  drawAnalogBlocks(g);
  drawMemoryBanks(g);
  for (let k = 0; k < 7; k++) {
    const x = .098 + k * .017, z = .018;
    line(g, [[x, -.80, z], [x, .69, z], [x + .075, .765, z], [1.12, .765, z]], k % 2 ? '#9fa790' : '#ccae8b', .0065);
  }
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 21; i++) {
      plate(g, rect(padX(i) - .032, sign * .92 - .039, .064, .078), .022, '#dec394', '#736e63', .006);
    }
    for (let i = 0; i < 13; i++) {
      plate(g, rect(sign * 1.30 - .037, padY(i) - .029, .074, .058), .022, '#c7b293', '#736e63', .005);
    }
  }
  // This window is exactly the floor area of the inverter scene.
  plate(g, chamfered(cellX - 1.23 * cellScale, cellY - 1.10 * cellScale, 2.46 * cellScale, 2.20 * cellScale, .005),
    cellZ, '#476577', '#d6b47f', .007);
}

// ---------------------------------------------------------------------------------------------
// Printed circuit board with the opened chip package

const chipX = -.21, chipY = -.04, chipZ = .232, chipScale = .30;
const leadsAcross = 12, leadsDown = 10;
const leadX = i => chipX + (i - 5.5) * .082, leadY = i => chipY + (i - 4.5) * .082;

function trace(g, route) {
  const lifted = route.map(([x, y]) => [x, y, .007]);
  line(g, lifted, '#234c4f', .020);
  line(g, lifted, '#589188', .013);
}

// Traces fan out from the solder feet and end at plated vias.
function drawFanOut(g) {
  for (const sign of [-1, 1]) {
    for (let i = 0; i < leadsAcross; i++) {
      const x = leadX(i), start = chipY + sign * .595, offset = (i - 5.5) * .032;
      const y1 = start + sign * (.045 + .017 * Math.abs(i - 5.5)), y2 = y1 + sign * Math.abs(offset);
      const end = [x + offset, chipY + sign * (.84 + .045 * (i % 3))];
      trace(g, [[x, start], [x, y1], [end[0], y2], end]);
      hole(g, ...end, .025, .009, '#20363d');
    }
    for (let i = 0; i < leadsDown; i++) {
      const y = leadY(i), start = chipX + sign * .72, offset = (i - 4.5) * .044;
      const x1 = start + sign * (.06 + .019 * Math.abs(i - 4.5)), x2 = x1 + sign * Math.abs(offset);
      const end = [chipX + sign * (1.17 + .065 * (i % 3)), y + offset];
      trace(g, [[start, y], [x1, y], [x2, end[1]], end]);
      hole(g, ...end, .025, .009, '#18333a');
    }
  }
}

// Edge connector, mounting holes and surface-mount parts.
function drawBoardParts(g) {
  for (let i = 0; i < 13; i++) {
    const y = -.72 + i * .112, end = [1.28 + i % 3 * .045, y + .095];
    plate(g, chamfered(1.52, y, .31, .070, .016), .011, '#d6b177', '#a0835e', .008);
    trace(g, [[1.52, y + .035], [end[0] + .06, y + .035], end]);
    hole(g, ...end, .019, .009, '#18333a');
  }
  for (const [x, y] of [[-1.60, -.89], [-1.60, .89], [1.49, -.91], [1.49, .91]]) hole(g, x, y, .105, .008);
  const parts = [
    [-.92, -.80], [-1.12, -.80], [-1.32, -.80], [-1.18, .67], [-1.39, .67],
    [.81, -.83], [1.04, -.83], [.76, .66], [1, .66], [1.24, .66],
  ];
  for (const [x, y] of parts) {
    for (const k of [-1, 1]) plate(g, rect(x - .052, y + k * .108 - .036, .104, .072), .012, '#d4ba92');
    solid(g, chamfered(x - .049, y - .116, .098, .232, .014), .073, .014,
      { fill: '#a69379', front: '#726454', side: '#817463', edge: '#bfae95' });
    for (const k of [-1, 1]) {
      solid(g, rect(x - .052, y + k * .088 - .03, .104, .06), .077, .013,
        { fill: '#cad0c8', front: '#888f8d', side: '#9baba7', edge: '#c4c9c0' });
    }
  }
}

// Each gull-wing lead meets its own land on the board.
function drawLeads(g) {
  for (const sign of [-1, 1]) {
    for (let i = 0; i < leadsAcross; i++) {
      const x = leadX(i), y = distance => chipY + sign * distance;
      plate(g, rect(x - .025, y(.587) - .06, .05, .12), .012, '#d5bda0');
      line(g, [[x, y(.46), .145], [x, y(.505), .145], [x, y(.555), .030], [x, y(.624), .030]], '#b7bec2', .033);
    }
    for (let i = 0; i < leadsDown; i++) {
      const y = leadY(i), x = distance => chipX + sign * distance;
      plate(g, rect(x(.714) - .055, y - .025, .11, .05), .012, '#d5bda0');
      line(g, [[x(.605), y, .146], [x(.643), y, .146], [x(.693), y, .030], [x(.753), y, .030]], '#bdc5c5', .033);
    }
  }
}

// Gold wires from the pads of the die to the package.
function drawBondWires(g) {
  const padZ = chipZ + .022 * chipScale;
  const wire = (a, b) => {
    g.beginPath();
    g.moveTo(...project(a));
    g.quadraticCurveTo(...project([mix(a[0], b[0], .52), mix(a[1], b[1], .52), .31]), ...project(b));
    g.strokeStyle = '#e1b987';
    g.lineWidth = .006;
    g.stroke();
  };
  for (const sign of [-1, 1]) {
    [0, 2, 4, 6, 8, 9, 11, 12, 14, 16, 18, 20].forEach((pad, i) => wire(
      [chipX + padX(pad) * chipScale, chipY + sign * .92 * chipScale, padZ],
      [chipX + (i - 5.5) * .078, chipY + sign * .391, .181]));
    [0, 2, 3, 5, 6, 7, 9, 10, 12].forEach((pad, i) => wire(
      [chipX + sign * 1.30 * chipScale, chipY + padY(pad) * chipScale, padZ],
      [chipX + sign * .525, chipY + (i - 4) * .073, .181]));
  }
}

function drawBoard(g) {
  solid(g, chamfered(-1.87, -1.16, 3.74, 2.32, .15), 0, -.105,
    { fill: metal(g, '#164b51', '#286865', '#214e55'), front: '#283b44', side: '#23454a', edge: '#6e9d94' });
  // Inner copper layers at the board edge.
  for (const z of [-.026, -.065]) line(g, [[-1.72, 1.16, z], [1.72, 1.16, z]], '#ac9471', .009);
  stroke(g, lift(chamfered(-1.81, -1.10, 3.62, 2.20, .13), .002), '#76988a', .009);
  drawFanOut(g);
  drawBoardParts(g);
  drawLeads(g);
  solid(g, chamfered(chipX - .63, chipY - .49, 1.26, .98, .09), .17, .064,
    { fill: metal(g, '#29303b', '#47505a', '#293440'), front: '#202c37', side: '#26313c', edge: '#62717a' });
  plate(g, chamfered(chipX - .546, chipY - .412, 1.092, .824, .04), .174, '#746f67', '#a59c8d', .008);
  drawBondWires(g);
}

// ---------------------------------------------------------------------------------------------
// The scenes, from smallest to largest:
//   at, scale  position and size inside the next larger scene
//   view       width that the camera shows
//   box        drawn area to cache as an image: left, top, right, bottom
//   notes      [point, text, x, y], with the text position as a fraction of the canvas

export const scenes = [
  {
    label: 'Silicon atom · electron density',
    draw: drawAtom, at: [0, .535, -.10], scale: .060, view: 3.32,
    notes: [],
  },
  {
    label: 'Device · n-channel MOSFET',
    draw: g => drawTransistor(g, 'n'), at: [0, nmosY, .02], scale: deviceScale, view: 3.30,
    box: [-1.54, -.95, 1.54, 1.07],
    notes: [
      [[-.8, .035, .117], 'Source', .16, .73],
      [[0, -.30, .295], 'Gate', .50, .10],
      [[.8, .035, .117], 'Drain', .85, .63],
    ],
  },
  {
    label: 'CMOS · complementary inverter',
    draw: drawInverter, at: [cellX, cellY, cellZ], scale: cellScale, view: 3.42,
    box: [-1.68, -1.04, 1.68, 1.13],
    notes: [
      [[-1.04, -.93, .082], 'VDD', .17, .25],
      [[-1.09, 0, .16], 'IN', .12, .55],
      [[1.09, 0, .09], 'OUT', .88, .40],
      [[.74, .93, .082], 'VSS', .78, .80],
    ],
  },
  {
    label: 'Chip · integrated circuit die',
    draw: drawDie, at: [chipX, chipY, chipZ], scale: chipScale, view: 3.75,
    box: [-1.9, -1.11, 1.9, 1.16],
    notes: [
      [[cellX, cellY, .036], 'Standard cells', .20, .80],
      [[.88, -.36, .022], 'Memory banks', .83, .25],
    ],
  },
  {
    label: 'Printed circuit board · mounted chip',
    draw: drawBoard, at: [0, 0, 0], scale: 1, view: 4.78,
    box: [-2.4, -1.31, 2.46, 1.37],
    notes: [
      [[chipX, chipY, chipZ], 'IC package', .33, .24],
      [[1.63, -.28, .012], 'Edge contacts', .84, .77],
    ],
  },
];
