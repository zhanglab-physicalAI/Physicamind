(() => {
  'use strict';

  const tau = Math.PI * 2;
  const { sin, cos } = Math;
  const mix = (a, b, v) => a + (b - a) * v;

  function path(ctx, points, close = false) {
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    if (close) ctx.closePath();
  }

  function stroke(ctx, points, ink, lineWidth = 1) {
    path(ctx, points);
    ctx.strokeStyle = ink;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }

  function face(ctx, points, fill, edge = fill, lineWidth = 0.7) {
    path(ctx, points, true);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = edge;
    ctx.stroke();
  }

  function glow(ctx, x, y, rx, ry, color, edge) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, color);
    g.addColorStop(1, edge);
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }

  // Cross sections of one continuous tube, following a spatial figure eight.
  // Retaining the 3-D surface lets the lines occlude naturally at the crossover.
  const ringCount = 108, strandCount = 18;
  const ribbon = Array.from({ length: ringCount }, (_, i) => {
    const t = i * tau / ringCount;
    const x = 1.36 * cos(t), y = 0.59 * sin(2 * t), z = 0.36 * sin(t);
    const dx = -1.36 * sin(t), dy = 1.18 * cos(2 * t);
    const len = Math.hypot(dx, dy);
    return Array.from({ length: strandCount }, (_, j) => {
      const a = j * tau / strandCount + t * 0.5;
      return [x - dy / len * 0.185 * cos(a), y + dx / len * 0.185 * cos(a), z + 0.17 * sin(a)];
    });
  });

  function feedback(ctx, w, h, time) {
    const s = Math.min(w / 3.78, h / 2.36);
    const cx = w / 2, cy = h * 0.455;
    ctx.fillStyle = '#0d1829'; ctx.fillRect(0, 0, w, h);
    glow(ctx, cx, cy, w * .55, h * .49, 'rgba(46,72,111,.33)', 'rgba(46,72,111,0)');
    glow(ctx, cx, cy + s * .83, s * 1.38, s * .12, 'rgba(2,7,16,.62)', 'rgba(2,7,16,0)');
    const angle = -0.105 + 0.065 * sin(time * 0.55), tilt = 0.36 + 0.14 * sin(time * 0.48);
    const transform = ([x, y, z]) => {
      const vertical = y * cos(tilt) - z * sin(tilt);
      return [cx + s * (x * cos(angle) - vertical * sin(angle)), cy + s * (x * sin(angle) + vertical * cos(angle)), z * cos(tilt) + y * sin(tilt)];
    };
    const rings = ribbon.map(ring => ring.map(transform));
    const quads = [];
    for (let i = 0; i < ringCount; i++) {
      const next = (i + 1) % ringCount;
      for (let j = 0; j < strandCount; j++) {
        // The half-turn twist shifts nine strands where the tube closes.
        const shift = next === 0 ? strandCount / 2 : 0;
        const a = rings[i][j], b = rings[next][(j + shift) % strandCount];
        const c = rings[next][(j + shift + 1) % strandCount], d = rings[i][(j + 1) % strandCount];
        const normal = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
        if (normal >= 0) continue;
        quads.push({ points: [a, b, c, d], depth: (a[2] + c[2]) / 2, i, j });
      }
    }
    quads.sort((a, b) => a.depth - b.depth);
    const scale = Math.max(0.45, Math.min(1.0, s / 112));
    for (const q of quads) {
      const t = q.i * tau / ringCount, theta = q.j * tau / strandCount + t * 0.5;
      const blend = Math.max(0, Math.min(1, (.5 - .5 * cos(t) - .25) / .50));
      const silver = blend * blend * (3 - 2 * blend);
      const light = 0.5 + 0.5 * cos(theta + 0.8);
      const sheen = light ** 6;
      // A travelling cobalt band makes the direction of feedback visible.
      const distance = Math.atan2(sin(t - time * 1.24), cos(t - time * 1.24));
      const pulse = Math.exp(-distance * distance / 0.12);
      const crest = Math.exp(-distance * distance / 0.011);
      const red = mix(mix(22 + 41*light + 44*sheen, 68 + 118*light + 49*sheen, silver), 41 + 179*crest, pulse);
      const green = mix(mix(53 + 64*light + 49*sheen, 85 + 119*light + 35*sheen, silver), 111 + 124*crest, pulse);
      const blue = mix(mix(142 + 79*light + 32*sheen, 106 + 111*light + 30*sheen, silver), 255, pulse);
      const color = `rgb(${Math.round(red)},${Math.round(green)},${Math.round(blue)})`;
      face(ctx, q.points, color, color, 0.9);
      stroke(ctx, [q.points[0], q.points[1]], 'rgba(21,41,76,.54)', scale * .88);
      stroke(ctx, [q.points[0], q.points[3]], 'rgba(137,170,203,.32)', scale * .56);
    }
  }

  function projection(w, h, angle, scale) {
    const s = Math.min(w / 4.6, h / 4.24) * scale;
    const ca = cos(angle), sa = sin(angle);
    const project = (x, y, z) => {
      const d = x * sa + y * ca;
      return [w / 2 + (x * ca - y * sa) * s, h * 0.46 + (d * 0.48 - z * 0.87) * s, d * 0.87 + z * 0.48];
    };
    project.scale = s;
    return project;
  }

  function backdrop(ctx, w, h, p) {
    ctx.fillStyle = '#0a1227'; ctx.fillRect(0, 0, w, h);
    glow(ctx, w * 0.46, h * 0.46, w * 0.55, h * 0.64, 'rgba(26,49,103,.56)', 'rgba(26,49,103,0)');
    for (let i = -4; i <= 4; i++) {
      const n = i * 0.36;
      stroke(ctx, [p(n, -1.44, -1.16), p(n, 1.44, -1.16)], 'rgba(112,148,216,.13)', 0.75);
      stroke(ctx, [p(-1.44, n, -1.16), p(1.44, n, -1.16)], 'rgba(112,148,216,.13)', 0.75);
    }
  }

  // U = (x² − 1)² + (y − c(x))². Every contour and descent path uses this potential.
  const valley = x => .33 * sin(1.8 * x) + .12 * x;
  function equipotential(level) {
    const root = Math.sqrt(level), outer = Math.sqrt(1 + root);
    const inner = Math.sqrt(Math.max(0, 1 - root));
    const intervals = level < 1 ? [[-outer, -inner], [inner, outer]] : [[-outer, outer]];
    return intervals.map(([left, right]) => {
      const upper = [], lower = [];
      for (let i = 0; i <= 130; i++) {
        const x = mix(left, right, (1 - cos(i * Math.PI / 130)) / 2);
        const dy = Math.sqrt(Math.max(0, level - (x * x - 1) ** 2));
        upper.push([x, valley(x) + dy]);
        lower.push([x, valley(x) - dy]);
      }
      return upper.concat(lower.reverse());
    });
  }

  const energyBands = Array.from({ length: 51 }, (_, i) => {
    const level = ((51 - i) * .053) ** 2;
    return equipotential(level);
  });

  function descent(x, y) {
    const points = [[x, y]];
    for (let i = 0; i < 210; i++) {
      const offset = y - valley(x), slope = .594 * cos(1.8 * x) + .12;
      x -= .014 * (4 * x * (x * x - 1) - 2 * offset * slope);
      y -= .014 * 2 * offset;
      points.push([x, y]);
    }
    // Use distance along each gradient path as the illustration's playback clock.
    const distance = [0];
    for (let i = 1; i < points.length; i++) {
      distance.push(distance[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
    }
    return { points, distance };
  }
  const relaxationPaths = [descent(-.22, -1.62), descent(.37, 1.66)];

  function dot(ctx, x, y, radius, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath(); ctx.arc(x, y, radius, 0, tau); ctx.fill();
  }

  let energyMap;
  function landscape(ctx, w, h, time) {
    const scale = Math.min(w / 3.85, h / 3.84);
    const project = ([x, y]) => [w * .5 + scale * (x - .15 * y), h * .47 - scale * (.78 * y + .12 * x)];
    // Contours are static. Cache the terrain at the canvas's native pixel density.
    if (!energyMap || energyMap.width !== ctx.canvas.width || energyMap.height !== ctx.canvas.height) {
      energyMap = document.createElement('canvas');
      energyMap.width = ctx.canvas.width; energyMap.height = ctx.canvas.height;
      const map = energyMap.getContext('2d');
      map.scale(energyMap.width / w, energyMap.height / h);
      map.fillStyle = '#172842'; map.fillRect(0, 0, w, h);
      for (const [i, curves] of energyBands.entries()) {
        const t = i / (energyBands.length - 1);
        const ink = map.createLinearGradient(w * .15, h * .7, w * .85, h * .2);
        ink.addColorStop(0, `rgb(${Math.round(21 - 14*t)},${Math.round(47 - 25*t)},${Math.round(74 - 36*t)})`);
        ink.addColorStop(1, `rgb(${Math.round(32 - 18*t)},${Math.round(61 - 35*t)},${Math.round(95 - 45*t)})`);
        for (const curve of curves) {
          path(map, curve.map(project), true);
          map.fillStyle = ink; map.fill();
          map.lineWidth = i % 5 === 0 ? 1.15 : .64;
          map.strokeStyle = i % 5 === 0 ? 'rgba(155,212,244,.61)' : 'rgba(118,182,226,.34)';
          map.stroke();
        }
      }
      const fade = map.createLinearGradient(0, h * .65, 0, h);
      fade.addColorStop(0, 'rgba(7,15,28,0)'); fade.addColorStop(1, 'rgba(7,15,28,.96)');
      map.fillStyle = fade; map.fillRect(0, 0, w, h);
    }
    ctx.drawImage(energyMap, 0, 0, w, h);
    for (const x of [-1, 1]) {
      const [cx, cy] = project([x, valley(x)]);
      ctx.strokeStyle = '#9ebddd'; ctx.lineWidth = .9;
      ctx.beginPath(); ctx.arc(cx, cy, scale * .056, 0, tau); ctx.stroke();
    }
    for (const [i, trajectory] of relaxationPaths.entries()) {
      const { points, distance } = trajectory;
      const phase = (time / 6.5 + i * .10 + .08) % 1;
      const progress = Math.min(1, phase / .82);
      const travel = distance.at(-1) * (1 - (1 - progress) ** 1.35);
      let next = 1;
      while (next < distance.length - 1 && distance[next] < travel) next++;
      const fraction = (travel - distance[next - 1]) / (distance[next] - distance[next - 1]);
      const tip = points[next].map((v, k) => mix(points[next - 1][k], v, fraction));
      const visible = points.slice(0, next).map(project);
      visible.push(project(tip));
      const [px, py] = visible.at(-1), [sx, sy] = visible[0];
      ctx.save(); ctx.globalAlpha = Math.min(1, phase / .055, (1 - phase) / .09);
      // The highlighted contour is the energy of the current point on this path.
      const [tx, ty] = tip;
      const energy = (tx * tx - 1) ** 2 + (ty - valley(tx)) ** 2;
      const contours = equipotential(energy);
      const active = contours.length === 1 ? contours[0] : contours[tx < 0 ? 0 : 1];
      path(ctx, active.map(project), true);
      ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(226,181,117,.73)'; ctx.stroke();
      stroke(ctx, visible, 'rgba(236,184,105,.2)', 4);
      stroke(ctx, visible, '#efc38a', 1.6);
      dot(ctx, sx, sy, 2.7, '#122641');
      ctx.strokeStyle='#e3ba84'; ctx.lineWidth=1;
      ctx.beginPath(); ctx.arc(sx, sy, 3.4, 0, tau); ctx.stroke();
      glow(ctx, px, py, 12, 12, 'rgba(255,210,135,.38)', 'rgba(255,210,135,0)');
      dot(ctx, px, py, 2.8, '#ffe0a6');
      ctx.restore();
    }
  }

  // Exact normal-mode superposition for an ideal square membrane with fixed edges.
  // Dimensionless time sets the display rate; each angular frequency is proportional
  // to sqrt(m*m+n*n) for the same wave speed and side length.
  const membraneModes = [[1,1,.52,0], [2,1,.37,.8], [1,2,.34,-.4]];
  const fieldRows = 27, side = 1.39;
  const fieldGrid = Array.from({length:fieldRows+1}, (_,i) =>
    Array.from({length:fieldRows+1}, (_,j) => {
      const u=i/fieldRows, v=j/fieldRows;
      const modes=membraneModes.map(([m,n]) => sin(m*Math.PI*u)*sin(n*Math.PI*v));
      return {x:mix(-side,side,u), y:mix(-side,side,v), modes};
    }));

  function field(ctx, p, time, reveal) {
    const amplitudes=membraneModes.map(([m,n,amplitude,phase]) =>
      amplitude * cos(1.07*Math.hypot(m,n)*time+phase) * (.35+.65*reveal));
    const surface=fieldGrid.map(row=>row.map(({x,y,modes})=>{
      const z=modes.reduce((total,shape,i)=>total+shape*amplitudes[i],0);
      return {point:p(x,y,z),z};
    }));
    const cells=[];
    for(let i=0;i<fieldRows;i++) for(let j=0;j<fieldRows;j++) {
      const corners=[surface[i][j],surface[i+1][j],surface[i+1][j+1],surface[i][j+1]];
      const pts=corners.map(corner=>corner.point);
      cells.push({pts,depth:(pts[0][2]+pts[2][2])/2,z:(corners[0].z+corners[2].z)/2,i,j});
    }
    cells.sort((a,b)=>a.depth-b.depth);
    for(const {pts,z,i,j} of cells) {
      const light=Math.min(1,Math.max(0,.44+z*.58));
      face(ctx,pts,`rgb(${Math.round(14+light*14)},${Math.round(34+light*52)},${Math.round(69+light*95)})`);
      const edge=`rgba(${Math.round(68+light*140)},${Math.round(136+light*82)},255,${.39+light*.56})`;
      stroke(ctx,[pts[0],pts[1]],edge,j%4===0?1.13:.69);
      stroke(ctx,[pts[0],pts[3]],edge,i%4===0?1.13:.69);
    }
  }

  // Width varies at fixed overall span and channel count. Inlet and outlet headers
  // stay open across every lane throughout the parameter sweep.
  const laneCount = 8, halfSpan = .69;
  function coldPlateChannels(time) {
    const gap = .112 + .027 * sin(time * .72);
    const fin = (2 * halfSpan - laneCount * gap) / (laneCount - 1);
    return Array.from({length:laneCount}, (_, i) => {
      const edge = -halfSpan + i * (gap + fin);
      return { center:edge + gap / 2, edge, gap, fin };
    });
  }
  function flowY(x, lane) {
    // Smoothly fan out inside the headers, with horizontal tangents into the lanes.
    const t = Math.max(0, Math.min(1, (1.46 - Math.abs(x)) / .45));
    return lane * (.105 + .895 * t * t * (3 - 2 * t));
  }
  function coldPlate(ctx, w, h, time) {
    const s = Math.min(w / 4.84, h / 3.14);
    const p = (x, y, z = 0) => [w*.5 + (x + .41*y)*s, h*.455 + (.75*y - .225*x - .65*z)*s];
    const polygon = (outline, z) => outline.map(([x,y]) => p(x,y,z));
    function brushed(g0, g1, g2) {
      const gradient = ctx.createLinearGradient(w*.17,h*.64,w*.82,h*.30);
      gradient.addColorStop(0,g0); gradient.addColorStop(.49,g1); gradient.addColorStop(1,g2);
      return gradient;
    }
    function prism(outline, top, bottom, surface, side, edge) {
      const roof = polygon(outline,top), base = polygon(outline,bottom);
      for(let i=0;i<roof.length;i++) {
        const j=(i+1)%roof.length;
        if(roof[j][0]<roof[i][0]) face(ctx,[roof[i],roof[j],base[j],base[i]],side,side);
      }
      face(ctx,roof,surface,edge,.8);
    }
    function plateOutline(x, y, port, chamfer) {
      const a=chamfer, end=1.89;
      return [[-x+a,-y],[x-a,-y],[x,-y+a],[x,-port],[end,-port],[end,port],
        [x,port],[x,y-a],[x-a,y],[-x+a,y],[-x,y-a],[-x,port],
        [-end,port],[-end,-port],[-x,-port],[-x,-y+a]];
    }
    const frame=plateOutline(1.57,.86,.16,.085), opening=plateOutline(1.46,halfSpan,.103,.025);
    const copper=brushed('#8c6554','#c49a73','#907461');
    const side=brushed('#4c403c','#886953','#514740');
    const ribs=brushed('#bb9272','#e2b589','#aa8468');
    glow(ctx,w*.51,h*.53,1.95*s,.50*s,'rgba(5,10,15,.65)','rgba(5,10,15,0)');
    prism(frame,.10,-.20,copper,side,'#d7b99b');
    // Clip to the opening in the top face, so the back wall of the cutaway is visible.
    ctx.save();
    path(ctx,polygon(opening,.10),true); ctx.clip();
    ctx.fillStyle='#554e4a';ctx.fillRect(0,0,w,h);
    const liquid=brushed('#164c6a','#28657f','#15394f');
    face(ctx,polygon(opening,0),liquid,'#4a7683');
    const lanes=coldPlateChannels(time);
    for(const [i,lane] of lanes.entries()) {
      const at = x => p(x,flowY(x,lane.center),.045);
      const flowLine = Array.from({length:81},(_,k)=>at(mix(-1.89,1.89,k/80)));
      stroke(ctx,flowLine,'rgba(125,218,247,.43)',Math.max(.65,s*.007));
      // Short traces indicate flow direction without implying computed velocities.
      for(let k=0;k<3;k++) {
        const offset=(time*.14+i*.137+k/3)%1;
        const end=mix(-1.88,1.88,offset), start=Math.max(-1.88,end-.12);
        const segment=Array.from({length:7},(_,j)=>at(mix(start,end,j/6)));
        stroke(ctx,segment,'rgba(136,234,255,.29)',Math.max(2,s*.037));
        stroke(ctx,segment,'#b5f1ff',Math.max(.95,s*.012));
        const [tx,ty]=segment.at(-1);dot(ctx,tx,ty,Math.max(1,s*.015),'#ddfaff');
      }
    }
    // Raised copper fins occlude the fluid naturally near the front of each groove.
    for(const lane of lanes.slice(0,-1)) {
      const low=lane.edge+lane.gap, high=low+lane.fin;
      const radius=Math.min(.032,lane.fin/2), end=1.01;
      const shape=[[-end+radius,low],[end-radius,low],[end,low+radius],
        [end,high-radius],[end-radius,high],[-end+radius,high],[-end,high-radius],[-end,low+radius]];
      prism(shape,.088,0,ribs,side,'#c8a688');
      stroke(ctx,[p(-end+.055,low+.014,.089),p(end-.055,low+.014,.089)],'rgba(244,219,182,.47)',.65);
    }
    ctx.restore();
    // Partial transparent lid and visible section edge expose the coolant distribution.
    const lid=[[-1.53,-.80],[-.61,-.80],[-.61,.80],[-1.53,.80]];
    face(ctx,polygon(lid,.12),'rgba(136,201,223,.12)','rgba(187,231,236,.82)',1);
    face(ctx,[p(-.61,-.80,.12),p(-.61,.80,.12),p(-.61,.80,.10),p(-.61,-.80,.10)],
      'rgba(173,222,230,.53)','rgba(173,222,230,.59)',.7);
    face(ctx,polygon([[-1.42,-.80],[-1.33,-.80],[-1.11,.80],[-1.2,.80]],.121),
      'rgba(234,250,251,.085)','rgba(234,250,251,.02)',.3);
    for(const sign of [-1,1]) for(const near of [-1,1]) {
      const x=sign*1.40,y=near*.77,z=sign<0?.128:.108;
      const rim=Array.from({length:17},(_,i)=>p(x+.044*cos(tau*i/16),y+.044*sin(tau*i/16),z));
      face(ctx,rim,'#3f4547','#c8bca6',.8);
      stroke(ctx,[p(x-.020,y,z),p(x+.020,y,z)],'#9ea5a1',.7);
    }
    const labelSize = Math.max(9,Math.min(11,s*.09));
    ctx.font=labelSize+'px ui-monospace, SFMono-Regular, Consolas, monospace';
    ctx.textBaseline='middle';
    for (const [sign,label] of [[-1,'Inlet'],[1,'Outlet']]) {
      const anchor=p(sign*1.77,0,.13);
      const elbow=[anchor[0],anchor[1]+(sign<0 ? .49 : -.36)*s];
      const right=sign===1, end=[elbow[0]+sign*.12*s,elbow[1]];
      stroke(ctx,[anchor,elbow,end],'rgba(173,208,220,.65)',.78);dot(ctx,...anchor,1.7,'#c7eaf0');
      ctx.fillStyle='#c1d5df';ctx.textAlign=right?'right':'left';
      ctx.fillText(label,end[0],end[1]-sign*labelSize*.85);
    }
    ctx.textAlign='start';ctx.textBaseline='alphabetic';
  }

  // Harmonic, one-dimensional diffusion: T(x,t) ∝ exp(−x/δ) cos(ωt−x/δ).
  // The same solution supplies both the specimen colors and the two sensor traces.
  const thermalWave = (depth, phase) => Math.exp(-depth) * cos(phase - depth);
  function thermal(ctx, w, h, time) {
    const s = Math.min(w / 4.35, h / 3.24), left = w * .5 - s * 1.62, width = s * 3.24;
    const cy = h * .34, radius = s * .21;
    const phase = time * 1.12 + 1.6, probe = 1.03, length = 2.95;
    const sensorX = left + width * probe / length;
    // Axial temperature varies along the rod. Radial shading gives its round section.
    const rod = ctx.createLinearGradient(left, cy, left + width, cy);
    const cold = [82,153,197], neutral = [102,119,145], hot = [245,142,78];
    for (let i = 0; i <= 32; i++) {
      const t = i / 32, value = thermalWave(t * length, phase);
      const color = neutral.map((c,n)=>Math.round(mix(c,(value > 0 ? hot : cold)[n],Math.abs(value))));
      rod.addColorStop(t, `rgb(${color.join(',')})`);
    }
    ctx.fillStyle = rod; ctx.fillRect(left,cy-radius,width,2*radius);
    const shine = ctx.createLinearGradient(0,cy-radius,0,cy+radius);
    for(const [stop,ink] of [[0,'rgba(234,246,255,.32)'],[.12,'rgba(227,243,255,.64)'],[.28,'rgba(199,224,242,.17)'],[.54,'rgba(8,23,47,.18)'],[.88,'rgba(4,15,27,.67)'],[1,'rgba(146,171,184,.36)']]) shine.addColorStop(stop,ink);
    ctx.fillStyle=shine; ctx.fillRect(left,cy-radius,width,2*radius);
    for(let i=0;i<2;i++) {
      const x=i ? left+width : left;
      ctx.beginPath(); ctx.ellipse(x,cy,s*.066,radius,0,0,tau);
      ctx.fillStyle=i ? '#64778b' : '#5b4d49'; ctx.fill();
      ctx.lineWidth=1; ctx.strokeStyle=i ? '#b5cbd9' : '#d6a27c'; ctx.stroke();
    }
    // Heater jacket and thermocouple contact remain fixed in specimen coordinates.
    for(let i=0;i<7;i++) {
      const x = left + s*(.045+i*.035);
      ctx.beginPath(); ctx.ellipse(x,cy,s*.062,radius*1.027,0,-Math.PI/2,Math.PI/2);
      ctx.strokeStyle='#3e302d'; ctx.lineWidth=Math.max(1.7,s*.024); ctx.stroke();
      ctx.strokeStyle='#c99469'; ctx.lineWidth=Math.max(.9,s*.011); ctx.stroke();
    }
    const sensorY=cy-radius*.97;
    stroke(ctx,[[sensorX,sensorY],[sensorX,sensorY-s*.14],[sensorX+s*.14,sensorY-s*.27],[sensorX+s*.39,sensorY-s*.27]],'#a1d8ec',1.15);
    dot(ctx,sensorX,sensorY,Math.max(2.3,s*.034),'#c4eff8');
    const chartY = h*.63, amplitude = s*.29, chartX = left, chartWidth = width;
    const keyY = chartY + amplitude + Math.min(18, s*.18);
    ctx.font = '10px ui-monospace, SFMono-Regular, Consolas, monospace';
    ctx.textBaseline = 'middle';
    for (const [offset, label, color] of [[0,'Drive','#d9a57c'], [70,'Probe','#9edfeb']]) {
      const x = chartX + offset;
      stroke(ctx,[[x,keyY],[x+14,keyY]],color,1.3);
      if (offset) dot(ctx,x+7,keyY,1.8,color);
      ctx.fillStyle = '#b9cadb'; ctx.fillText(label, x+20, keyY);
    }
    for(const y of [-1,0,1]) stroke(ctx,[[chartX,chartY+y*amplitude],[chartX+chartWidth,chartY+y*amplitude]],'rgba(141,177,212,.19)',.8);
    const valueAt = (t,depth) => chartY-amplitude*thermalWave(depth,phase-(1-t)*tau*1.33);
    for (const [depth,color] of [[0,'#d9a57c'],[probe,'#9edfeb']]) {
      const curve=Array.from({length:96},(_,i)=>[chartX+chartWidth*i/95,valueAt(i/95,depth)]);
      stroke(ctx,curve,color,depth ? 1.9 : 1.15);
      if (depth) {
        for(let i=0;i<=18;i++) dot(ctx,chartX+chartWidth*i/18,valueAt(i/18,depth),Math.max(1.5,s*.019),color);
      }
      dot(ctx,chartX+chartWidth,valueAt(1,depth),2.6,color);
    }
  }

  const captions = ['Energy landscape · gradient descent','Fixed-edge membrane model','Parametric microchannel cold plate','Thermal diffusion · drive and probe'];
  const descriptions = [
    'Two paths descend the modeled energy landscape from different starting points into distinct local minima.',
    'Analytic standing-wave modes of an ideal membrane with fixed edges.',
    'A cutaway chip cold plate shows coolant flowing from an inlet header through eight parallel microchannels into an outlet header as channel width varies.',
    'A periodically heated rod conducts heat to a probe. The blue probe readings lag the copper drive signal and have a smaller amplitude.'
  ];
  let mode=0, selectedAt=-2;
  function instrument(ctx, w, h, time) {
    const age = Math.max(0, time - selectedAt);
    if (mode === 0) { landscape(ctx, w, h, age); return; }
    const angle = .61 + .16 * sin(age * .4);
    const p = projection(w, h, angle, 1);
    if (mode === 1) { backdrop(ctx, w, h, p); field(ctx, p, age, 1); return; }
    ctx.fillStyle='#0a1224'; ctx.fillRect(0,0,w,h);
    glow(ctx, w*.47, h*.46, w*.61, h*.56, 'rgba(35,70,111,.54)', 'rgba(35,70,111,0)');
    if (mode === 2) coldPlate(ctx,w,h,age);
    else thermal(ctx,w,h,age);
  }

  const entries=[];
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const isPaused=()=>{
    const setting=document.documentElement.dataset.motion;
    return setting ? setting==='paused' : reduced.matches;
  };
  let raf=0, time=0, last=0;
  function draw(entry) {
    if(!entry.w || !entry.h) return;
    entry.ctx.setTransform(entry.dpr,0,0,entry.dpr,0,0);
    entry.paint(entry.ctx,entry.w,entry.h,time);
  }
  function frame(now) {
    raf=0;
    if(document.hidden || isPaused() || !entries.some(e=>e.visible)) {last=0;return;}
    if(!last || now-last>=48) {
      if(last) time+=Math.min(100,now-last)/1000;
      last=now;
      entries.filter(e=>e.visible).forEach(draw);
    }
    raf=requestAnimationFrame(frame);
  }
  function update() {
    if(raf) cancelAnimationFrame(raf);
    raf=0; last=0;
    entries.filter(e=>e.visible).forEach(draw);
    if(!document.hidden && !isPaused() && entries.some(e=>e.visible)) raf=requestAnimationFrame(frame);
  }
  const visibility=new IntersectionObserver(changes=>{
    changes.forEach(change=>{const e=entries.find(item=>item.canvas===change.target); e.visible=change.isIntersecting;});
    update();
  });
  for(const [id,paint] of [['feedback-art',feedback],['capability-art',instrument]]) {
    const canvas=document.getElementById(id), ctx=canvas?.getContext('2d');
    if(!ctx) continue;
    const entry={canvas,ctx,paint,visible:false,w:0,h:0,dpr:1};
    entries.push(entry);
    const resize=new ResizeObserver(([change])=>{
      entry.w=change.contentRect.width; entry.h=change.contentRect.height;
      entry.dpr=Math.min(window.devicePixelRatio || 1,1.65);
      canvas.width=Math.round(entry.w*entry.dpr); canvas.height=Math.round(entry.h*entry.dpr);
      draw(entry);
    });
    resize.observe(canvas); visibility.observe(canvas);
  }
  if(!entries.length) return;
  const details=Array.from(document.querySelectorAll('.capabilities details'));
  const label=document.getElementById('instrument-label');
  const techEntry=entries.find(entry=>entry.paint===instrument);
  function syncMode() {
    if(!techEntry) return;
    const index=details.findIndex(detail=>detail.open);
    if(index<0 || !captions[index]) return;
    if(mode!==index) {
      selectedAt=isPaused() ? time-1.12 : time;
      mode=index;
    }
    if(label) label.textContent=captions[index];
    techEntry.canvas.closest('figure')?.setAttribute('aria-label',descriptions[mode]);
    draw(techEntry);
  }
  details.forEach(detail=>detail.addEventListener('toggle',syncMode));
  syncMode();
  window.addEventListener('pageshow',()=>{syncMode();update();});
  reduced.addEventListener('change',update);
  document.addEventListener('visibilitychange',update);
  window.addEventListener('motionchange',update);
})();
