// Contact page: the Physicamind symbol as a moving wireframe. Three open paths follow its
// outline and are repeated at successive depths.
import { animate } from '../lib/canvas.js';

const paths = [
  new Path2D('M-105 90 L-105 -45 Q-105 -85 -65 -85 L23 -85'),
  new Path2D('M-32 -21 L-32 59 Q-32 87 -3 87 L58 87 Q90 87 90 55 L90 24'),
  new Path2D('M42 -85 L64 -85 Q90 -85 90 -58 L90 -14'),
];
const accent = 2; // index of the path in the lighter blue, which slides open
const front = 29; // index of the front layer

let time = 0;

function draw(ctx, width, height) {
  const scale = Math.min(width / 370, height / 270);
  const turn = .44 * Math.sin(time * .77) - .17;
  const pitch = -.20 + .12 * Math.cos(time * .68);
  const opening = .5 + .5 * Math.sin(time * .94);
  ctx.clearRect(0, 0, width, height);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'square';
  for (let layer = 0; layer <= front; layer++) {
    const depth = layer / front;
    const z = (depth - .5) * (77 + 38 * opening);
    const twist = turn + (1 - depth) * .16;
    ctx.save();
    ctx.translate(width * .51 + scale * z * Math.sin(twist + .41), height * .50 - scale * z * .53);
    ctx.scale(scale, scale);
    ctx.transform(Math.cos(twist), .12 + pitch, -.17, .91, 0, 0);
    paths.forEach((path, index) => {
      const offset = index === accent ? opening * 6 : 0;
      ctx.save();
      ctx.translate(offset, -offset);
      if (layer === front) {
        ctx.strokeStyle = index === accent ? '#a9e1ff' : '#e0edff';
        ctx.lineWidth = 16;
      } else {
        ctx.strokeStyle = `rgba(${index === accent ? '109,195,255' : '151,185,255'},${.14 + .59 * depth})`;
        ctx.lineWidth = .95;
      }
      ctx.stroke(path);
      ctx.restore();
    });
    ctx.restore();
  }
}

animate(document.getElementById('brand-art'), {
  draw,
  advance: seconds => { time += seconds; },
  maxRatio: 1.8,
});
