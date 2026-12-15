// Inverse lithography (ILT) for the Careers figure. Treats the mask as an image, simulates
// what it prints, and improves the mask by gradient descent until the print matches the target.
// The optics are a Gaussian blur and the resist a smooth threshold: a teaching model, run on a
// coarse grid so it finishes in the browser in a fraction of a second.

/** The shapes the chip should have, in layout units. The plate is 170 by 108 units. */
export const target = [
  [[76, 36], [76, 62], [93, 62], [93, 19], [16, 19], [16, 36]],
  [[144, 93], [144, 76], [62, 76], [62, 51], [45, 51], [45, 93]],
  [[111, 39], [151, 39], [151, 22], [111, 22]],
  [[18, 60], [30, 60], [30, 72], [18, 72]],
  [[112, 54], [124, 54], [124, 66], [112, 66]],
];

export const plate = { width: 170, height: 108 };
export const cell = 1.25; // grid spacing in layout units
export const iterations = 40; // the mask has settled by then
const columns = Math.ceil(plate.width / cell), rows = Math.ceil(plate.height / cell);
export const grid = { columns, rows };

// Two focus conditions, so the mask also prints well slightly out of focus.
const blurs = [5.6 / cell, 8 / cell]; // standard deviation in grid cells
const threshold = .45, steepness = 16, maskSteepness = 5, relax = .3;

function inside(x, y, polygon) {
  let hit = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i], [xj, yj] = polygon[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

function rasterize(polygons) {
  const image = new Float32Array(columns * rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      const x = (c + .5) * cell, y = (r + .5) * cell;
      image[r * columns + c] = polygons.some(polygon => inside(x, y, polygon)) ? 1 : 0;
    }
  }
  return image;
}

function kernel(sigma) {
  const radius = Math.ceil(3 * sigma), weights = [];
  for (let i = -radius; i <= radius; i++) weights.push(Math.exp(-i * i / (2 * sigma * sigma)));
  const sum = weights.reduce((a, b) => a + b);
  return { radius, weights: weights.map(w => w / sum) };
}

// Separable Gaussian blur, with the plate's edges treated as dark.
function blur(source, { radius, weights }, scratch, result) {
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      let sum = 0;
      for (let k = -radius; k <= radius; k++) {
        const cc = c + k;
        if (cc >= 0 && cc < columns) sum += source[r * columns + cc] * weights[k + radius];
      }
      scratch[r * columns + c] = sum;
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      let sum = 0;
      for (let k = -radius; k <= radius; k++) {
        const rr = r + k;
        if (rr >= 0 && rr < rows) sum += scratch[rr * columns + c] * weights[k + radius];
      }
      result[r * columns + c] = sum;
    }
  }
  return result;
}

const sigmoid = x => 1 / (1 + Math.exp(-x));

/**
 * Runs the optimization one iteration at a time. Each call of step() returns the mask
 * transmission (0 to 1) and the printed resist (0 to 1) for that iteration.
 */
export function createOptimizer() {
  const size = columns * rows;
  const goal = rasterize(target);
  const kernels = blurs.map(kernel);
  const smoothing = kernel(1.8); // keeps each update free of grid-scale ripples
  const scratch = new Float32Array(size), aerial = new Float32Array(size);
  const error = new Float32Array(size), back = new Float32Array(size), gradient = new Float32Array(size);
  const mask = new Float32Array(size), print = new Float32Array(size);
  // The mask starts as a copy of the target.
  const level = Float32Array.from(goal, v => (v - .5) * 1.2);

  function forward(record) {
    for (let i = 0; i < size; i++) mask[i] = sigmoid(maskSteepness * level[i]);
    gradient.fill(0);
    kernels.forEach((k, n) => {
      blur(mask, k, scratch, aerial);
      for (let i = 0; i < size; i++) {
        const resist = sigmoid(steepness * (aerial[i] - threshold));
        if (n === 0 && record) print[i] = resist;
        error[i] = 2 * (resist - goal[i]) * steepness * resist * (1 - resist);
      }
      blur(error, k, scratch, back);
      for (let i = 0; i < size; i++) gradient[i] += back[i];
    });
    blur(gradient, smoothing, scratch, back);
    gradient.set(back);
  }

  let iteration = 0;
  return {
    step() {
      forward(true);
      const result = { iteration, mask: Uint8Array.from(mask, v => v * 255), print: Uint8Array.from(print, v => v * 255) };
      let largest = 1e-9;
      for (let i = 0; i < size; i++) {
        gradient[i] *= maskSteepness * mask[i] * (1 - mask[i]);
        largest = Math.max(largest, Math.abs(gradient[i]));
      }
      for (let i = 0; i < size; i++) level[i] -= .35 * gradient[i] / largest;
      // Mask rules: relax the level set toward its local average, which removes ripples.
      blur(level, smoothing, scratch, back);
      for (let i = 0; i < size; i++) level[i] += relax * (back[i] - level[i]);
      iteration++;
      return result;
    },
  };
}

/**
 * Outlines where a field (one byte per grid cell) crosses the given level, as closed
 * polygons in layout units. Marching squares with linear interpolation along each edge.
 */
export function outline(field, level = 128) {
  const value = (c, r) => (c < 0 || r < 0 || c >= columns || r >= rows) ? 0 : field[r * columns + c];
  // A crossing is named by the grid edge it lies on, so segments chain into loops exactly.
  const point = (c0, r0, c1, r1) => {
    const a = value(c0, r0), b = value(c1, r1), t = (level - a) / (b - a);
    return { id: `${c0},${r0},${c1 - c0}`, at: [(c0 + (c1 - c0) * t + .5) * cell, (r0 + (r1 - r0) * t + .5) * cell] };
  };
  const next = new Map();
  const add = (a, b) => next.set(a.id, { from: a, to: b });
  for (let r = -1; r < rows; r++) {
    for (let c = -1; c < columns; c++) {
      const tl = value(c, r) >= level, tr = value(c + 1, r) >= level;
      const br = value(c + 1, r + 1) >= level, bl = value(c, r + 1) >= level;
      const top = () => point(c, r, c + 1, r), right = () => point(c + 1, r, c + 1, r + 1);
      const bottom = () => point(c, r + 1, c + 1, r + 1), left = () => point(c, r, c, r + 1);
      // Edges run with the filled region on their right, so every loop closes the same way.
      switch (tl * 8 + tr * 4 + br * 2 + bl) {
        case 1: add(bottom(), left()); break;
        case 2: add(right(), bottom()); break;
        case 3: add(right(), left()); break;
        case 4: add(top(), right()); break;
        case 5: add(top(), left()); add(bottom(), right()); break;
        case 6: add(top(), bottom()); break;
        case 7: add(top(), left()); break;
        case 8: add(left(), top()); break;
        case 9: add(bottom(), top()); break;
        case 10: add(left(), bottom()); add(right(), top()); break;
        case 11: add(right(), top()); break;
        case 12: add(left(), right()); break;
        case 13: add(bottom(), right()); break;
        case 14: add(left(), bottom()); break;
      }
    }
  }
  const loops = [];
  for (const start of next.keys()) {
    const loop = [];
    for (let id = start; next.has(id);) {
      const { from, to } = next.get(id);
      next.delete(id);
      loop.push(from.at);
      id = to.id;
    }
    if (loop.length > 2) loops.push(loop);
  }
  return loops;
}
