// Three open paths follow the silhouette of the Physicamind symbol.
// Repeating each outline at successive depths gives the mark a moving wireframe.
(() => {
  "use strict";
  const canvas = document.getElementById("brand-art");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const paths = [
    new Path2D("M-105 90 L-105 -45 Q-105 -85 -65 -85 L23 -85"),
    new Path2D("M-32 -21 L-32 59 Q-32 87 -3 87 L58 87 Q90 87 90 55 L90 24"),
    new Path2D("M42 -85 L64 -85 Q90 -85 90 -58 L90 -14")
  ];
  let width = 0, height = 0, dpr = 1;
  let time = 0, previous = 0, frame = 0, visible = true;

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const scale = Math.min(width / 370, height / 270);
    const turn = .44 * Math.sin(time * .77) -.17;
    const pitch = -.20 + .12 * Math.cos(time * .68);
    const opening = .5 + .5 * Math.sin(time * .94);
    ctx.lineJoin = "round";
    ctx.lineCap = "square";
    for (let layer = 0; layer <= 29; layer++) {
      const depth = layer / 29;
      const z = (depth - .5) * (77 + 38 * opening);
      const twist = turn + (1 - depth) * .16;
      const x = width * .51 + scale * z * Math.sin(twist + .41);
      const y = height * .50 - scale * z * .53;
      ctx.setTransform(dpr * scale * Math.cos(twist), dpr * scale * (.12 + pitch),
        dpr * scale * -.17, dpr * scale * .91, dpr * x, dpr * y);
      const isFront = layer === 29;
      paths.forEach((path, index) => {
        const offset = index === 2 ? opening * 6 : 0;
        ctx.save();
        ctx.translate(offset, -offset);
        ctx.strokeStyle = isFront ? (index === 2 ? "#a9e1ff" : "#e0edff")
          : "rgba(" + (index === 2 ? "109,195,255," : "151,185,255,") + (.14 + .59 * depth) + ")";
        ctx.lineWidth = isFront ? 16 : .95;
        ctx.stroke(path);
        ctx.restore();
      });
    }
  }
  function tick(now) {
    if (!previous || now - previous >= 32) {
      if (previous) time += Math.min(90, now - previous) / 1000;
      previous = now;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    previous = 0;
    draw();
    if (visible && !document.hidden && document.documentElement.dataset.motion === "playing")
      frame = requestAnimationFrame(tick);
  }
  new ResizeObserver(([entry]) => {
    ({width, height} = entry.contentRect);
    dpr = Math.min(1.8, devicePixelRatio || 1);
    canvas.width = Math.round(width*dpr);
    canvas.height = Math.round(height*dpr);
    sync();
  }).observe(canvas);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(canvas);
  window.addEventListener("motionchange", sync);
  document.addEventListener("visibilitychange", sync);
})();
