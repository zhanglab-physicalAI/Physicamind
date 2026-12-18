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

  function dot(ctx, x, y, radius, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath(); ctx.arc(x, y, radius, 0, tau); ctx.fill();
  }

  // Count grid hops on a 5×5 programmable array. Each excess out-and-back
  // pair permits moving the last horizontal run one row closer to the goal.
  // Compute the trials once so seeking and reduced motion share the same states.
  function routingTrials() {
    const trials=[];
    const minimum=8; // Four columns and four rows separate opposite corners.
    let detour=2;
    for (;;) {
      const row=detour-1;
      const turns=[[-2,2],[-2,-1],[0,-1],[0,row],[2,row],[2,-2]];
      const hops=[turns[0]];
      for (const [endX,endY] of turns.slice(1)) {
        let [x,y]=hops.at(-1);
        while(x!==endX||y!==endY) {
          x+=Math.sign(endX-x); y+=Math.sign(endY-y);
          hops.push([x,y]);
        }
      }
      trials.push(hops);
      const extra=hops.length-1-minimum;
      if (!extra) return trials;
      detour=extra/2-1;
    }
  }
  const routeTrials=routingTrials();

  // A spatial figure eight. The forward arc passes above the return arc at
  // their crossing. The three fiber bundles wind around its local tangent.
  function feedback(ctx,w,h,time) {
    const scale = Math.min(w/580, h/382);
    ctx.fillStyle = '#050c19'; ctx.fillRect(0,0,w,h);
    ctx.save();
    ctx.translate(w*.5,h*.46); ctx.scale(scale,scale);
    ctx.lineCap='round'; ctx.lineJoin='round';
    // Give the shortest path two more seconds before starting a new cycle.
    const cycle = time % 23;
    const clock = (cycle - Math.min(2, Math.max(0, cycle - 19)) + 3.35) / 7;
    const phase = clock % 1;
    const pulse = (position,spread) => Math.exp(-((Math.sin(Math.PI*(position-phase))/(Math.PI*spread))**2));
    const twist = -.125 + .060*sin(time*.54);
    const tilt = .24 + .085*cos(time*.81);
    const project = (x,y,z) => {
      const v = y*cos(tilt)-z*sin(tilt), depth = y*sin(tilt)+z*cos(tilt);
      const k = 1/(1-depth/1000);
      return [k*(x*cos(twist)-v*sin(twist)),k*(x*sin(twist)+v*cos(twist)),depth];
    };
    const halo = (p,r,c) => glow(ctx,p[0],p[1],r,r,c,c.slice(0,7)+'00');
    const left = project(-147,0,0), right = project(147,0,0);
    halo(left,213,'#11378a88'); halo(right,190,'#6936155b');
    glow(ctx,0,15,234,138,'#1733654e','#13285200');

    const count=192;
    const rings = Array.from({length:count+1},(_,i)=>{
      const a=tau*i/count, s=sin(a), c=cos(a), d=1+.27*s*s;
      const x=-239*c/d, y=-238*s*c/d, z=58*s;
      const dx=239*s*(d+.54*c*c), dy=-238*((c*c-s*s)*d-.54*s*s*c*c), dz=58*c*d*d;
      const len=Math.hypot(dx,dy), total=Math.hypot(dx,dy,dz);
      const nx=-dy/len, ny=dx/len, b=dz/total;
      const width=18+5*cos(4*a-time*.9);
      return (r=0,angle=0)=>{
        const u=r*width*cos(angle), v=r*width*sin(angle);
        return project(x+u*nx-v*b*ny,y+u*ny+v*b*nx,z+v*len/total);
      };
    });
    const points=rings.map(f=>f());
    const inks=ctx.createLinearGradient(-122,0,122,0);
    inks.addColorStop(0,'#478dff'); inks.addColorStop(.4,'#83dcff');
    inks.addColorStop(.53,'#f1f8ff'); inks.addColorStop(.72,'#ffdcad'); inks.addColorStop(1,'#fda55e');
    function strand(a,b) {
      const spine=points.slice(a,b+1);
      if (a===0) stroke(ctx,spine.slice(31,66),'#030b19ce',41);
      ctx.save();
      ctx.globalCompositeOperation='lighter';
      ctx.lineCap='butt';
      ctx.globalAlpha=.035; stroke(ctx,spine,inks,44);
      ctx.globalAlpha=.04; stroke(ctx,spine,inks,29);
      ctx.lineCap='round';
      for(let bundle=0;bundle<3;bundle++) {
        for(let j=-6;j<=6;j++) {
          const at = i => {
            const angle=tau*(4*i/count+bundle/3) - time*.57 + j*.091;
            return rings[i](.88+j*.045,angle);
          };
          const strand = Array.from({length:b-a+1},(_,k)=>at(a+k));
          ctx.globalAlpha=(j===0 ? .77:.34)*(1-.095*Math.abs(j));
          stroke(ctx,strand,inks,j===0 ? 1.66:.83);
          if(j%2===0) {
            for (let k=0;k<7;k++) {
              const t=(phase+k/7+bundle*.011+j*.0018)%1*count;
              if(t<a||t>=b) continue;
              const index=Math.floor(t)-a;
              const tip=strand[index].map((x,n)=>mix(x,strand[index+1][n],t%1));
              const hot=k===0;
              ctx.globalAlpha=hot ? .85 : .38;
              const trail=strand.slice(Math.max(index-(hot?6:2),0),index+1).concat([tip]);
              stroke(ctx,trail,inks,hot?1.75:1);
              dot(ctx,tip[0],tip[1],hot?1.74:1,'#d8efff');
            }
          }
        }
      }
      ctx.restore();
      for (let i=a;i<b;i+=2) {
        const bright=pulse(i/count,.027);
        if(bright>.01) {
          ctx.globalAlpha=bright;
          halo(points[i],36,i>48&&i<144?'#ffbc6833':'#4d97ff56');
          ctx.globalAlpha=1;
        }
      }
    }

    // Returning information activates a new set of connections in the model.
    function model() {
      const response=pulse(0,.075);
      halo(left,76,'#1e61f2a4');
      const nodes=Array.from({length:89},(_,i)=>{
        const y=1-(i+.5)*2/89;
        const r=Math.sqrt(1-y*y), a=i*2.399963+time*.28;
        const radius=49+4*response;
        return project(-147+radius*r*cos(a),radius*y,radius*r*sin(a));
      });
      for (const [i,p] of nodes.entries()) {
        for(const d of [8,13,21]) {
          const q=nodes[i+d];
          if(!q||Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])>31) continue;
          const light=(p[2]+q[2]+105)/210;
          ctx.globalAlpha=.18+.65*light;
          stroke(ctx,[p,q], '#70bbff', .61+light*.51);
        }
      }
      ctx.globalAlpha=1;
      // Neural branches fan out onto the braid above the model. Results
      // arrive below and strengthen a different group of synapses.
      for (const dir of [-1,1]) {
        for (let j=0;j<12;j++) {
          const index=dir>0 ? 15+j : count-15-j;
          const branch=rings[index](.74,tau*4*index/count-time*.57);
          const node=nodes[dir>0 ? 88-Math.floor(j/2) : Math.floor(j/2)];
          const strength=pulse(dir*.078,.043);
          ctx.globalAlpha=.19+.76*strength;
          stroke(ctx,[branch,node],'#83d4ff',1);
          dot(ctx,branch[0],branch[1],1.66,'#c2ecff');
        }
      }
      const returned = routeTrials[(Math.floor(clock+.12)+2)%3].length-1;
      for(let j=0;j<12;j++){
        const i=(j*19+returned*7)%89;
        const p=nodes[i];
        const q=nodes[(i+43)%89];
        const energy=(.16+.84*response)*Math.min(1,(1-pulse(-.12,.036))*2.5);
        ctx.globalAlpha=energy;
        stroke(ctx,[p,q],'#80dfff',1.25);
        halo(p,14,'#48b2ffa2');
        dot(ctx,p[0],p[1],2.4,'#ebfbff');
      }
      ctx.globalAlpha=1;
      for(const p of nodes) {
        const a=(p[2]+55)/110;
        dot(ctx,p[0],p[1],.7+a*1.24,a>.5?'#bcf2ff':'#4e91ff');
      }
    }
    // A programmable array exercises paths with successively fewer hops.
    function silicon() {
      const angle=-.20+.062*sin(time*.77);
      const at=(x,y,z=0)=>project(147+x*cos(angle)-y*sin(angle),x*sin(angle)+y*cos(angle),z+.31*x-.24*y);
      const rect=(x,y,v,z=0)=>[at(x-v,y-v,z),at(x+v,y-v,z),at(x+v,y+v,z),at(x-v,y+v,z)];
      halo(right,83,'#f98b3152');
      face(ctx,rect(0,0,44,-10),'#3c2820','#e89554',1);
      face(ctx,rect(0,0,44),'#261f20','#f7c793',1.2);
      for(let i=-6;i<=6;i++) {
        for(const sign of [-1,1]) {
          stroke(ctx,[at(i*6,sign*36),at(i*6,sign*47)],'#edba7f',2.15);
          stroke(ctx,[at(sign*36,i*6),at(sign*47,i*6)],'#edba7f',2.15);
        }
      }
      face(ctx,rect(0,0,36,2),'#101624','#ffdfb0',1.2);
      for(let x=-2;x<=2;x++) for(let y=-2;y<=2;y++) {
        face(ctx,rect(x*13,y*13,5.6,3),(x+y)%2 ? '#594235' : '#333541','#e6b385',.65);
        for(let j=-1;j<=1;j++) stroke(ctx,[at(x*13-4,y*13+j*2.7,3),at(x*13+4,y*13+j*2.7,3)],'#f8d6af',.64);
      }
      for(const side of [-1,1]) {
        const t=side===1 ? .373 : .627;
        const drive = pulse(t,.042);
        stroke(ctx,[at(-side*26,side*26,4),at(-side*24,side*36,1)],'#ffdb9e',2);
        for(let j=-4;j<=4;j++) {
          const r=at(j*6,side*47);
          const q=points[Math.round(t*count)+j*side];
          const via=at(j*6,side*(53+j),0);
          const elbow=at(j*9,side*(59+j),0);
          ctx.globalAlpha=.33+.67*drive;
          stroke(ctx,[r,via,elbow,q],'#ffca8b',.84);
          dot(ctx,q[0],q[1],1.65,'#ffeac6');
        }
        ctx.globalAlpha=1;
      }
      const trial=Math.floor(clock+.62);
      const u=(clock+.62)%1;
      const hops=routeTrials[(trial+2)%3];
      const path=hops.map(([x,y])=>at(x*13,y*13,4));
      if (hops!==routeTrials[0]) {
        const baseline=routeTrials[0].map(([x,y])=>at(x*13,y*13,4));
        stroke(ctx,baseline,'#0b1324cc',4.7);
        ctx.setLineDash([2.6,3.6]);
        stroke(ctx,baseline,'#9bcbff',2.3);
        ctx.setLineDash([]);
      }
      ctx.globalAlpha=Math.min(1,(1-u)*6,u*22);
      stroke(ctx,path,'#251907',5.5); stroke(ctx,path,'#ebc497',1.5);
      const d=Math.min(u*60,path.length-1.001), i=Math.floor(d);
      const p=path[i].map((v,j)=>mix(v,path[i+1][j],d-i));
      stroke(ctx,path.slice(0,i+1).concat([p]),'#ffedbc',2.8);
      halo(p,19,'#ff9933f7'); dot(ctx,p[0],p[1],3.6,'#fff');
      ctx.globalAlpha=1;
    }
    strand(count/2,count);
    model();
    silicon();
    strand(0,count/2);
    ctx.restore();

    // Report the same path that just entered the grid. Count edges, not nodes.
    const route = (Math.floor(clock+.62)+2)%routeTrials.length;
    ctx.save();
    ctx.textAlign='center';
    ctx.font='500 '+Math.max(10,Math.min(16,w*.028))+'px "Helvetica Neue", Arial';
    ctx.fillStyle='#c3d5ed';
    const steps = routeTrials[route].length-1;
    ctx.fillText(route ? '12 → '+steps+' grid steps' : 'Initial route  ·  12 grid steps',w*.5,h*.105);
    ctx.restore();
  }


  // The comparison and moving chip share the same routes and fixed pins.
  const comparison = document.getElementById('route-comparison');
  if (comparison) {
    const toggle = document.getElementById('compare-routes');
    const shorter = document.getElementById('shorter');
    const coords = i => routeTrials[i].map(([x,y])=>[108+x*44,108+y*44].join(',')).join(' ');
    comparison.querySelector('.route-line').setAttribute('points',coords(0));
    comparison.querySelector('.route-ghost').setAttribute('points',coords(0));
    let revision = 1;
    function compare() {
      const length = routeTrials[revision].length-1;
      comparison.querySelector('.route-pair > :last-child strong').textContent=length+' steps';
      comparison.querySelector('#route-result').textContent=(routeTrials[0].length-1-length)+' steps saved';
      shorter.textContent=revision===1 ? 'Remove last detour' : 'Restore one detour';
      const line=comparison.querySelector('.route-pair > :last-child .route-line');
      line.setAttribute('points',coords(revision));
      if (!comparison.hidden && document.documentElement.dataset.motion==='playing')
        line.animate([{strokeDashoffset:1},{strokeDashoffset:0}],{duration:420,easing:'ease-out'});
    }
    function setView(open) {
      comparison.hidden = !open;
      document.querySelector('.loop-view').hidden = open;
      document.querySelector('.loop-key').hidden = open;
      toggle.textContent = open ? 'Back to loop' : 'Compare routes';
      toggle.setAttribute('aria-expanded',String(open));
      if (open) compare();
    }
    shorter.addEventListener('click',()=>{ revision=revision===1 ? 2 : 1; compare(); });
    toggle.addEventListener('click',()=>{
      setView(comparison.hidden);
      document.getElementById('routing').scrollIntoView({block:'nearest',behavior:'instant'});
      if (comparison.hidden && location.hash==='#routing') history.replaceState(null,'',location.href.split('#')[0]);
    });
    window.addEventListener('hashchange',()=>setView(location.hash==='#routing'));
    setView(location.hash==='#routing');
  }

  // Overdamped relaxation in U = (x² − 1)² + y², in normalized units.
  // The two trials lie on y = 0, the front section of the plotted surface.
  let energyMap;
  function landscape(ctx, w, h, time) {
    const project = (x, y) => {
      const energy = (x*x - 1)**2 + y*y, perspective = 1 / (1 + .30*y);
      return [w*(.5 + .285*x*perspective), h*(.64 - (.2*energy + .14*y)*perspective)];
    };
    const section = y => Array.from({length:121}, (_, i) => project(i/40-1.5, y));
    const line = Math.max(.8, w/580);
    if (!energyMap || energyMap.width !== ctx.canvas.width || energyMap.height !== ctx.canvas.height) {
      energyMap = document.createElement('canvas');
      energyMap.width = ctx.canvas.width; energyMap.height = ctx.canvas.height;
      const map = energyMap.getContext('2d');
      map.scale(energyMap.width / w, energyMap.height / h);
      map.fillStyle = '#091223'; map.fillRect(0,0,w,h);
      glow(map,w*.5,h*.36,w*.64,h*.59,'#1c3d69','#14295400');
      const under = map.createLinearGradient(0,h*.42,0,h*.65);
      under.addColorStop(0,'#467ec656'); under.addColorStop(1,'#6facff00');
      face(map,section(0).concat([[.9275*w,.65*h],[.0725*w,.65*h]]),under,under,.5);
      // Draw from back to front. The mesh and the trajectories use the same axes.
      let back = section(1);
      for (let j=29; j>=0; j--) {
        const front = section(j/30);
        const ink = map.createLinearGradient(0,front[40][1],0,front[0][1]);
        ink.addColorStop(0,'#102644'); ink.addColorStop(.35,'#154173');
        ink.addColorStop(.72,'#24639c'); ink.addColorStop(1,'#5094c5');
        face(map,back.concat(front.slice().reverse()),ink,ink,.7);
        for (let i=0; i<=120; i+=2) {
          stroke(map,[back[i],front[i]],i%10 ? '#92c6ff57' : '#b8eeffac',line*.75);
        }
        stroke(map,back,j%5===4 ? '#bef4ffad' : '#9cf2ff67',line*.85);
        back = front;
      }
      stroke(map,back,'#b9e3ff',line*1.7);
      map.setLineDash([line*3,line*5]);
      stroke(map,[project(-1,0),project(1,0)],'#aac7e492',line);
      map.setLineDash([]);
      const c = w*.5, y1 = h*.46, y2 = h*.63;
      stroke(map,[[c,y1],[c,y2]],'#b8d6f8',line);
      for (const [y,d] of [[y1,1],[y2,-1]]) {
        stroke(map,[[c-4*line,y+5*d*line],[c,y],[c+4*line,y+5*d*line]],'#b8d6f8',line);
      }
      for (const sign of [-1,1]) {
        const [cx,cy] = project(sign,0);
        const color = sign < 0 ? '#7ce6ff' : '#ffc083';
        glow(map,cx,cy,w*.18,h*.13,color+'2b',color+'00');
        stroke(map,[[cx,cy+9*line],[cx,h*.73]],color+'90',line);
        dot(map,cx,cy,4*line,color);
        dot(map,cx,cy,2.5*line,'#102037');
      }
    }
    ctx.save();
    ctx.drawImage(energyMap,0,0,w,h);
    ctx.textAlign='center'; ctx.textBaseline='middle';
    const font = Math.max(11,w*.026);
    ctx.font = '500 '+ font +'px "Helvetica Neue",sans-serif';
    ctx.fillStyle = '#effaff';
    const phase = time % 8, delta = .055;
    ctx.fillText('Energy barrier',w*.5,h*.709);
    ctx.font = '500 '+ Math.max(11.5,w*.034) +'px "Helvetica Neue",sans-serif';
    const question = phase < 4.2;
    ctx.globalAlpha = Math.min(1, .55+Math.abs(phase-4.2)*2, .55+2*Math.min(phase,8-phase));
    ctx.fillText(question ? 'Will both trials reach the same state?' : 'Two stable states can encode one bit.',w*.5,h*.085);
    ctx.globalAlpha = 1;
    ctx.font = '500 '+ font +'px "Helvetica Neue",sans-serif';

    // Exact solution of dx/dt = -4x(x²-1). Never start at the unstable fixed point.
    const x = 1 / Math.sqrt(1 + (1 / (delta*delta) - 1)*Math.exp(-8*phase*.26));
    for (const sign of [-1,1]) {
      const color = sign < 0 ? '#7ce6ff' : '#ffc083';
      ctx.fillStyle=color;
      ctx.fillText(sign < 0 ? 'State 0' : 'State 1',project(sign,0)[0],h*.775);
      const trial = Array.from({length:51},(_,i)=>project(sign*mix(delta,x,i/50),0));
      const [tx,ty] = trial.at(-1);
      ctx.save(); ctx.globalAlpha = Math.min(1,(8-phase)/.7);
      // For each trial, highlight the contour at the instantaneous energy.
      const radius = 1 - x*x;
      const contour = Array.from({length:81}, (_,i) => {
        const a = Math.PI*i/80;
        return project(sign*Math.sqrt(1-radius*cos(a)), radius*sin(a));
      });
      stroke(ctx,contour,color+'38',line*4);
      stroke(ctx,contour,color+'d8',line*1.3);
      stroke(ctx,trial,color+'46',line*8);
      stroke(ctx,trial,color,line*2.7);
      dot(ctx,...trial[0],2.4*line,color);
      glow(ctx,tx,ty,line*27,line*27,color+'b0',color+'00');
      dot(ctx,tx,ty,line*6.5,color);
      dot(ctx,tx,ty,line*3.6,'#ffffff');
      ctx.restore();
    }
    ctx.restore();
  }

  // Square membrane on [0,1]². The sine basis fixes all four edges.
  // The candidate adds two terms that satisfy the same interior wave equation
  // but lift one edge. Removing those terms enforces the boundary condition.
  const fieldN = 36;
  const fieldGrid = Array.from({length: fieldN + 1}, (_, i) => {
    const u = i / fieldN, x = Math.PI * u;
    return {
      u, a: i === fieldN ? 0 : sin(x), b: i === fieldN ? 0 : sin(2*x),
      half: sin(.5*x), harmonic: Math.sinh(x) / Math.sinh(Math.PI)
    };
  });

  function field(ctx, w, h, time) {
    const scale = Math.min(w*.626, h*.79);
    const ca = cos(.57), sa = sin(.57);
    const p = (u, v, z=0) => [
      w/2 + ((u-.5)*ca - (v-.5)*sa)*scale,
      h*.47 + (((u-.5)*sa + (v-.5)*ca)*.51 - z*.86)*scale
    ];
    const t = time*1.18;
    const a = .125*cos(t*Math.SQRT2+.6), b = .157*cos(t*Math.sqrt(5));
    const c = .132*sin(t*Math.sqrt(5)-.34), d = .075*cos(t*Math.sqrt(8)-.24);
    const error = .057*cos(t*Math.sqrt(1.25));
    const surface = fieldGrid.map(x => fieldGrid.map(y => {
      const z = a*x.a*y.a + b*x.b*y.a + c*x.a*y.b + d*x.b*y.b;
      const residual = x.a*(.157*y.harmonic + error*y.half);
      return {z, point:p(x.u,y.u,z), candidate:p(x.u,y.u,z+residual)};
    }));

    ctx.save();
    ctx.fillStyle = '#081225'; ctx.fillRect(0,0,w,h);
    glow(ctx, w*.45,h*.4,w*.65,h*.56,'#18396f','#14346500');
    glow(ctx, w*.5,h*.7,scale*.68,scale*.18,'#020919','#02091900');
    ctx.lineJoin = 'round';
    const rim = [p(0,0),p(1,0),p(1,1),p(0,1)];
    const lip = [p(-.04,-.04),p(1.04,-.04),p(1.04,1.04),p(-.04,1.04)];
    const metal = ctx.createLinearGradient(0,0,w,h*.75);
    ['#465882','#c9dbef','#54739e','#b4d5ef','#526780'].forEach((ink,k)=>metal.addColorStop(k/4,ink));
    function frame(i) {
      const j=(i+1)%4;
      if (i===1 || i===2) {
        const lower = q => [q[0],q[1]+scale*.042];
        face(ctx,[lip[i],lip[j],lower(lip[j]),lower(lip[i])],i===1?'#243a63':'#142642','#46658e');
      }
      face(ctx,[lip[i],lip[j],rim[j],rim[i]],metal,'#6e8cb6');
    }

    frame(0);frame(3);
    // Draw far strips first. With this camera, larger u and v are nearer.
    // Surface relief depends on displacement and the local slope.
    for (let i=0;i<fieldN;i++) for (let j=0;j<fieldN;j++) {
      const q=surface[i][j], r=surface[i+1][j], s=surface[i+1][j+1], k=surface[i][j+1];
      const light = Math.min(1,Math.max(0,.39+q.z*1.65+(r.z-k.z)*4.7));
      const color = 'rgb('+(11+light**4*135)+','+(22+light*212)+','+(80+light*175)+')';
      face(ctx,[q.point,r.point,s.point,k.point],color,color,.75);
      stroke(ctx,[r.point,q.point,k.point],i%4===0 || j%4===0 ? '#bceeff80':'#a9d9ff53',.68);
    }

    frame(1);frame(2);
    const cyan='#82f3ff', amber='#ffbd81';
    const unit = Math.max(.74,scale/380);
    // Overlay a sample of the unconstrained prediction near the front rim.
    ctx.setLineDash([4*unit,3*unit]);
    for (let j=fieldN-8;j<fieldN;j+=4)
      stroke(ctx,surface.map(row=>row[j].candidate),'#ffc2825c',unit);
    for (let i=3;i<fieldN;i+=3)
      stroke(ctx,surface[i].slice(-9).map(q=>q.candidate),'#ffc28263',unit);
    const edge = surface.map(row=>row[fieldN].candidate);
    stroke(ctx,edge,amber,2.25*unit);
    ctx.setLineDash([]);
    stroke(ctx,[rim[3],rim[2]],'#62deff5c',6*unit);
    stroke(ctx,[rim[3],rim[2]],cyan,2*unit);
    const top=edge[fieldN/2],bottom=p(.5,1);
    stroke(ctx,[top,bottom],'#dbeeffc2',unit);
    const phase=(time/1.6)%1, y=mix(top[1],bottom[1],phase);
    glow(ctx,top[0],y,6*unit,9*unit,'#dffaff9b','#dffaff00');
    dot(ctx,top[0],y,1.35*unit,'#ffffff');
    stroke(ctx,[[bottom[0]-4*unit,bottom[1]-6*unit],bottom,[bottom[0]+4*unit,bottom[1]-6*unit]],cyan,1.8*unit);
    for (const [point,color] of [[bottom,cyan],[top,amber]]) {
      glow(ctx,...point,unit*14,unit*14,color+'ce',color+'00');
      dot(ctx,...point,3.2*unit,'#fff');
    }

    const font = Math.max(10.5,Math.min(15,w*.028));
    ctx.font='500 '+font+'px "Helvetica Neue", sans-serif';
    ctx.textBaseline='middle';
    for (const [x,color,title] of [[.055,amber,'Predicted edge'],[.55,cyan,'Fixed edge']]) {
      const y=h*.093;
      ctx.setLineDash(color===amber ? [4,3] : []);
      stroke(ctx,[[w*x,y],[w*x+1.9*font,y]],color,2);
      ctx.fillStyle=color;ctx.fillText(title,w*x+2.5*font,y);
    }
    ctx.restore();
  }

  // Rectangular channels in millimeters. Fixed total opening and depth keep the
  // cross-section constant. Wetted copper includes the floor and both walls of
  // each straight run, excluding the headers and the transparent cover.
  const plateLength = 2, channelDepth = .05, totalOpening = .90;
  const plateDesigns = [3, 6, 9].map(count => ({
    count,
    gap: totalOpening / count,
    fin: (1.38 - totalOpening) / (count - 1),
    area: plateLength * (totalOpening + 2 * count * channelDepth)
  }));

  let fixedPlate = null, visiblePlate = -1;
  const plates = document.querySelector('.plate-choices');
  const plateButtons = Array.from(document.querySelectorAll('[data-channels]'));
  const cyclePlates = document.getElementById('cycle-plates');
  function coldPlate(ctx, w, h, time) {
    const stage = fixedPlate ?? Math.floor(time / 4) % plateDesigns.length, age = time % 4;
    if (visiblePlate!==stage) {
      visiblePlate=stage;
      plateButtons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===stage)));
    }
    const { count, gap, fin } = plateDesigns[stage];
    const wide = w / h > 1.25;
    const scale = Math.min(w / 4.30, h / (wide ? 3.54 : 4.24));
    const line = Math.max(.65, scale * .007);
    const font = Math.max(10, w * .026);
    const yCenter = h * .39;
    const az = wide ? .19 : .318, elevation = wide ? .61 : .79;
    const p = (x, y, z = 0) => [
      w * .50 + (cos(az)*x + sin(az)*y) * scale,
      yCenter + ((cos(az)*y - sin(az)*x) * sin(elevation) - z * cos(elevation)) * scale
    ];
    const polygon = (points, z) => points.map(([x,y]) => p(x,y,z));
    function brushed(...stops) {
      const gradient = ctx.createLinearGradient(w*.16,h*.57,w*.83,h*.21);
      stops.forEach((color,i) => gradient.addColorStop(i/(stops.length-1),color));
      return gradient;
    }
    function prism(outline, top, bottom, surface, side, edge) {
      const roof = polygon(outline,top), base = polygon(outline,bottom);
      for (let i=0; i<roof.length; i++) {
        const j = (i+1) % roof.length;
        if (roof[j][0] < roof[i][0]) face(ctx,[roof[i],roof[j],base[j],base[i]],side,side,.6);
      }
      face(ctx,roof,surface,edge,line);
    }
    function perimeter(x, y, port, chamfer) {
      const a = chamfer;
      return [[-x+a,-y],[x-a,-y],[x,-y+a],[x,-port],[1.92,-port],[1.92,port],
        [x,port],[x,y-a],[x-a,y],[-x+a,y],[-x,y-a],[-x,port],
        [-1.92,port],[-1.92,-port],[-x,-port],[-x,-y+a]];
    }

    ctx.save();
    ctx.fillStyle = '#081225'; ctx.fillRect(0,0,w,h);
    glow(ctx,w*.48,h*.38,w*.6,h*.57,'#1a355c','#0b1a3000');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '500 ' + Math.max(11.5, w*.034) + 'px "Helvetica Neue", sans-serif';
    ctx.fillStyle = '#effaff';
    ctx.fillText('Wetted copper at fixed flow area',w*.5,h*.085);

    const frame = perimeter(1.59,.86,.174,.088), opening = perimeter(1.46,.69,.105,.026);
    const copper = brushed('#99512f','#ffbb82','#bd6b46','#ec9764','#ffe0b5','#cc8152','#93502e');
    const side = brushed('#642f24','#a85734','#643323','#9d5435','#5b2e23');
    const ribs = brushed('#f5a169','#ffdcac','#c77848','#fdc18d','#ffedae','#c16b3a');
    glow(ctx,w*.5,yCenter+.48*scale,1.85*scale,.49*scale,'#00040dc0','#00040d00');
    prism(frame,-.12,-.175,side,'#412827','#90553e');
    prism(frame,.05,-.12,copper,side,'#f4ad78');
    stroke(ctx,polygon(perimeter(1.562,.834,.153,.076),.052),'#713c2caa',line*.85);
    // Fine machining lines follow the metal instead of moving with the flow.
    ctx.save();
    path(ctx,polygon(frame,.05),true); ctx.clip();
    for(let k=-87; k<=87; k++) {
      const y = k * .01;
      stroke(ctx,[p(-1.92,y,.05),p(1.92,y,.05)],k%3 ? '#fff9d214' : '#5a220d30',line*.48);
    }
    ctx.restore();
    ctx.save();
    path(ctx,polygon(opening,.05),true); ctx.clip();
    ctx.fillStyle = '#462e28'; ctx.fillRect(0,0,w,h);
    face(ctx,polygon(opening,0),brushed('#0a4064','#127faf','#0f6094','#0c426b','#177da0','#0f4269'),'#96dfff',line);

    // Flow marks are directional, not CFD. Pack the traces together at the
    // ports and increase their speed there as the available width contracts.
    const port = .21, header = .46, end = plateLength / 2;
    const transit = end + header * (1 + port/totalOpening) / 2;
    const span = transit + (1.92 - end - header) * port/totalOpening;
    function axial(u) {
      const d = Math.abs(2*u - 1)*span;
      if (d <= end) return [d,0];
      if (d >= transit) return [end + header + (d-transit)*totalOpening/port,1];
      // Integral of linearly tapering effective stream width, inverted for x.
      const v = (d - end)/header;
      const t = 2*v / (1 + Math.sqrt(1 - 2*(1-port/totalOpening)*v));
      return [end + header*t,t*t*(3-2*t)];
    }
    for(let i=0; i<count; i++) {
      const center = -.69 + gap/2 + i*(gap+fin);
      const at = u => {
        const [x,t] = axial(u);
        const y = mix(center,((i+.5)/count-.5)*port,t);
        return p(u<.5 ? -x : x, y, channelDepth*.68);
      };
      stroke(ctx,Array.from({length:121},(_,j)=>at(j/120)),'#8eeaff76',line);
      ctx.save();
      ctx.globalAlpha = fixedPlate===null ? Math.min(1, age/.25, (4-age)/.25) : 1;
      for (let j=0; j<3; j++) {
        const tip = (.29*age + .137*i + j/3) % 1;
        const trail = Array.from({length:9},(_,k)=>at(Math.max(0,tip-(8-k)*.006)));
        stroke(ctx,trail,'#42deff47',Math.max(2,scale*.031));
        stroke(ctx,trail,'#80edff',line*1.56);
        const [x,y] = trail[8];
        glow(ctx,x,y,scale*.045,scale*.045,'#58ecffbb','#58ecff00');
        dot(ctx,x,y,Math.max(1,scale*.013),'#ffffff');
      }
      ctx.restore();
    }
    for(let i=0; i<count-1; i++) {
      const low = -.69 + gap + i*(gap+fin), high = low+fin;
      const shape = [[-end,low],[end,low],[end,high],[-end,high]];
      prism(shape,channelDepth,0,ribs,side,'#ffc486');
      stroke(ctx,[p(-end,low+.01,.05),p(end,low+.01,.05)],'#ffebbbcc',line*.8);
    }
    ctx.restore();

    // Sectioned transparent cover over the inlet reveals the distribution header.
    const glass = [[-1.54,-.80],[-.73,-.80],[-.73,.80],[-1.54,.80]];
    face(ctx,polygon(glass,.085),'#b8e5ff1e','#dfedffaf',line);
    face(ctx,[p(-.73,-.8,.085),p(-.73,.8,.085),p(-.73,.8,.05),p(-.73,-.8,.05)],
      '#92bece90','#b1d6eace',.6*line);
    face(ctx,polygon([[-1.45,-.8],[-1.36,-.8],[-1,.8],[-1.09,.8]],.086),'#eefbff21','#ffffff08');
    for (const sign of [-1,1]) for (const near of [-1,1]) {
      const x=sign*1.40,y=near*.773,z=sign<0?.086:.052;
      const ring = (r,n) => Array.from({length:n},(_,i)=>p(x+r*cos(tau*i/n),y+r*sin(tau*i/n),z));
      face(ctx,ring(.053,18),'#26374a','#f9cd95',line);
      face(ctx,ring(.038,12),'#a4acb1','#314558',line*.5);
      face(ctx,ring(.022,6),'#0d1d35','#25314c',line*.5);
    }
    for(const [sign,label] of [[-1,'Inlet'],[1,'Outlet']]) {
      const [x,y] = p(sign*1.78,0,.055), labelY = y-sign*.43*scale;
      stroke(ctx,[[x,y],[x,labelY+sign*font*.78]],'#aedfeae0',line);
      dot(ctx,x,y,line*1.8,'#d9fbff');
      ctx.font = '500 ' + Math.max(9,font*.86) + 'px "Helvetica Neue", sans-serif';
      ctx.fillStyle = '#d8eafb';
      ctx.fillText(label,x,labelY);
    }
    ctx.restore();
  }

  // Independently equilibrated sine-drive trials. At x = 1 mm, with illustrative
  // diffusivity 1 mm²/s, the phase lag x√(πf/α) determines both traces.
  function thermalTrials() {
    const trials = [];
    let lo = 0, hi = 2;
    for (let step = 0; step < 10; step++) {
      const f = (lo + hi) / 2;
      const lag = Math.sqrt(Math.PI * f);
      const degrees = lag * 180 / Math.PI;
      const done = Math.abs(degrees - 45) <= 2;
      trials.push({ f, lag, degrees, done });
      if (done) break;
      if (degrees > 45) hi = f;
      else lo = f;
    }
    return trials;
  }
  const trials = thermalTrials();
  const predict = document.getElementById('predict');
  const challenge = document.querySelector('.prediction');
  let guessIndex = null, currentTrial = 0;
  function thermal(ctx, w, h, time) {
    // One normalized cycle per trial. The settling interval is omitted.
    const t = time % (trials.length * 3.6 + 1.8);
    const index = guessIndex ?? Math.min(Math.floor(t / 3.6), trials.length - 1);
    currentTrial = index;
    const { f, lag, degrees, done } = trials[index];
    const progress = guessIndex===null ? Math.min(1, (t / 3.6 - index) * 1.38) : 1;
    const phase = (progress - .25) * tau;
    const wave = (x, angle) => Math.exp(-lag*x) * cos(angle - lag*x);
    const amber = '#ffba7b', cyan = '#7ee8ff', white = '#e4efff';
    const left = w*.085, right = w-left, width = right-left;
    const radius = h*.046, rod = h*.30, probe = left+width/3;
    const font = Math.max(10,Math.min(w*.028,17));
    function text(str,x,y,color,align='left',size=font) {
      ctx.fillStyle=color; ctx.textAlign=align; ctx.textBaseline='middle';
      ctx.font='500 '+size+'px "Helvetica Neue", sans-serif';
      ctx.fillText(str,x,y);
    }
    ctx.save();
    ctx.fillStyle='#071021';ctx.fillRect(0,0,w,h);
    glow(ctx,w*.43,h*.28,w*.68,h*.46,'#1c3c64','#12254d00');
    text('Target lag   45° ± 2°',left,.082*h,white,'left',font*1.1);
    text('Trial '+(index+1)+' / '+trials.length,right,.082*h,'#adbedb','right');
    const temp=ctx.createLinearGradient(left,0,right,0);
    for (let i=0;i<=90;i++) {
      const v=wave(3*i/90,phase);
      const color=[87,132,181].map((n,j)=>Math.round(mix(n,(v>0?[255,115,40]:[25,202,249])[j],Math.abs(v))));
      temp.addColorStop(i/90,'rgb('+color.join(',')+')');
    }
    ctx.fillStyle=temp; ctx.fillRect(left,rod-radius,width,2*radius);
    const shine=ctx.createLinearGradient(0,rod-radius,0,rod+radius);
    ['#e1edff55','#eefaffaf','#89aaff1c','#0312241a','#08162a72','#091933c4','#90c3ee69'].forEach((c,i)=>shine.addColorStop(i/6,c));
    ctx.fillStyle=shine;ctx.fillRect(left,rod-radius,width,2*radius);
    // The fading end indicates a section of a much longer specimen.
    const fade=ctx.createLinearGradient(right-width*.15,0,right,0);
    fade.addColorStop(0,'#0d1e3600');fade.addColorStop(1,'#0b1930');
    ctx.fillStyle=fade;ctx.fillRect(right-width*.15,rod-radius,width*.15,2*radius);
    for(let k=0;k<5;k++){
      ctx.beginPath(); ctx.ellipse(left+k*.009*w,rod,radius*.28,radius*1.04,0,-Math.PI/2,Math.PI/2);
      ctx.lineWidth=w*.009;ctx.strokeStyle='#6e3c2e';ctx.stroke();
      ctx.lineWidth=w*.0045;ctx.strokeStyle=amber;ctx.stroke();
    }
    const y=rod-radius;
    stroke(ctx,[[probe,y],[probe,y-h*.026],[probe+w*.035,.18*h],[probe+w*.06,.18*h]],cyan,1.3);
    dot(ctx,probe,y,font*.24,cyan);
    text('Probe at 1 mm',probe+w*.071,h*.18,cyan);
    text('Drive',left,h*.18,amber);

    const mid=h*.55, amp=h*.121, peakX=left+width*.25, sensorX=peakX+width*lag/tau;
    for (const a of [-1,0,1]) stroke(ctx,[[left,mid+amp*a],[right,mid+amp*a]],'#95b2dc42',1);
    ctx.fillStyle='#9abfff1c';ctx.fillRect(peakX,mid-amp,sensorX-peakX,2*amp);
    for(const x of [peakX,sensorX])stroke(ctx,[[x,mid-amp],[x,mid+amp]],'#aec3df8a',.9);
    for(const [depth,ink] of [[0,amber],[1,cyan]]) {
      const point = u=>[left+width*u,mid-amp*wave(depth,(u-.25)*tau)];
      const points=Array.from({length:151},(_,i)=>point(i/150));
      stroke(ctx,points,ink+'5c',1.4);
      stroke(ctx,points.slice(0,1+Math.floor(150*progress)).concat([point(progress)]),ink,font*.135);
      dot(ctx,...point(progress),font*.23,ink);
      if(progress>.58)dot(ctx,...point(.25+depth*lag/tau),font*.22,ink);
    }
    const answer=progress>.68;
    text(Number(f.toFixed(4))+' Hz',left,.787*h,amber,'left',font*1.1);
    text(answer ? Math.round(degrees)+'° lag' : 'Sampling…',guessIndex===null?w*.472:right,.787*h,cyan,guessIndex===null?'center':'right',font*1.05);
    const verdict = done ? 'On target' : (degrees>45 ? 'Lower frequency' : 'Raise frequency');
    if(answer && guessIndex===null)text(verdict,right,.787*h,done?'#8bf3ce':white,'right',Math.min(font*.96,w*.033));
    ctx.restore();
  }

  const captions = ['Two-state energy model','Membrane · enforcing a fixed edge','Cold plate · fixed flow area','Thermal diffusion · simulated trials'];
  const descriptions = [
    'In a model of a bit, two trials start on opposite sides of an energy barrier and relax into states zero and one. The arcs trace each trial’s energy.',
    'The dashed prediction lifts off the frame. Enforcing a fixed edge keeps the blue membrane attached while its interior vibrates.',
    'Three candidate cold plates have equal total channel cross-section. Changing from three to six to nine channels increases the wetted copper area along the straight runs from 2.4 to 3.6 square millimeters. Traces indicate flow direction only.',
    'In five simulated trials, a controller adjusts the drive frequency until a probe 1 mm away lags the heater by about 45 degrees. Each graph shows one steady cycle.'
  ];
  const stillAge = [6,0,9.65,17.7];
  let mode=-1, selectedAt=0, showingStill=false;
  function instrument(ctx, w, h, time) {
    const age = Math.max(0,time-selectedAt);
    [landscape,field,coldPlate,thermal][mode<0 ? 0 : mode](ctx,w,h,age);
  }

  const entries=[];
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const localMotion = document.querySelector('.instrument .motion-control');
  let localPause = null;
  const isPaused=()=>{
    if (guessIndex!==null) return true;
    if (localPause!==null) return localPause;
    const setting=document.documentElement.dataset.motion;
    return setting ? setting==='paused' : reduced.matches;
  };
  let raf=0, time=0, last=0;
  function draw(entry) {
    if(!entry.w || !entry.h) return;
    entry.ctx.setTransform(entry.dpr,0,0,entry.dpr,0,0);
    entry.ctx.save();
    entry.paint(entry.ctx,entry.w,entry.h,time);
    entry.ctx.restore();
  }
  function frame(now) {
    raf=0;
    if(document.hidden || isPaused() || !entries.some(e=>e.visible)) {last=0;return;}
    if(!last || now-last>=1000/31) {
      if(last) time+=Math.min(100,now-last)/1000;
      last=now;
      entries.filter(e=>e.visible).forEach(draw);
    }
    raf=requestAnimationFrame(frame);
  }
  function update() {
    if (localMotion) {
      const stopped=isPaused();
      localMotion.dataset.playing=String(!stopped);
      localMotion.title=stopped ? 'Play this example' : 'Pause this example';
      localMotion.setAttribute('aria-label',localMotion.title);
    }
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
      entry.dpr=Math.min(window.devicePixelRatio || 1,2);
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
      guessIndex=null;
      challenge.hidden=true;
      localMotion.hidden=false;
      predict.hidden=index!==3;
      predict.textContent='Predict';
      plates.hidden=cyclePlates.hidden=index!==2;
      fixedPlate=null;
      cyclePlates.setAttribute('aria-pressed','true');
      showingStill=isPaused();
      selectedAt=time-(showingStill ? stillAge[index] : 0);
      mode=index;
    }
    if(label) label.textContent=captions[index];
    techEntry.canvas.setAttribute('aria-label',descriptions[mode]);
    update();
  }
  function openLinkedExample() {
    const target = details.find(detail=>detail.id===location.hash.slice(1));
    if (!target) return;
    target.open = true;
    syncMode();
    target.closest('.tech-console').scrollIntoView({behavior:'instant',block:'center'});
  }
  details.forEach(detail=>{
    // A selection always has a matching open description.
    detail.querySelector('summary').addEventListener('click',event=>{
      if (detail.open) event.preventDefault();
    });
    detail.addEventListener('toggle',syncMode);
  });
  function resumeExample() {
    if (showingStill && !isPaused()) {
      selectedAt=time;
      showingStill=false;
    }
    update();
  }
  if (techEntry) {
    localMotion.addEventListener('click',()=>{
      localPause=!isPaused();
      resumeExample();
    });
    plateButtons.forEach((button,i)=>{
      const {area,count}=plateDesigns[i];
      button.querySelector('strong').textContent=area.toFixed(1)+' mm²';
      button.setAttribute('aria-label',count+' channels, '+area.toFixed(1)+' square millimeters of wetted copper');
      button.addEventListener('click',()=>{
        fixedPlate=i;
        cyclePlates.setAttribute('aria-pressed','false');
        draw(techEntry);
      });
    });
    cyclePlates.addEventListener('click',()=>{
      if (fixedPlate!==null) {
        selectedAt=time-fixedPlate*4;
        fixedPlate=null;
      }
      showingStill=false;
      localPause=false;
      cyclePlates.setAttribute('aria-pressed','true');
      update();
    });

    const prompt=challenge.querySelector('p');
    const choices=challenge.querySelector('.prediction-choices');
    const next=challenge.querySelector('#next-trial');
    function ask(index) {
      guessIndex=index;
      const {degrees,done}=trials[index];
      prompt.textContent=done ? 'On target at '+Math.round(degrees)+'°. The search took '+(index+1)+' trials.'
        : 'Lag is '+Math.round(degrees)+'°. Which way should the frequency change to reach 45°?';
      choices.hidden=done;
      next.hidden=!done;
      next.textContent=done ? 'Try again' : 'Next trial';
      update();
    }
    predict.addEventListener('click',()=>{
      const entering = guessIndex===null;
      challenge.hidden=!entering;
      localMotion.hidden=entering;
      predict.textContent=entering ? 'Watch' : 'Predict';
      if (entering) {
        ask(trials[currentTrial].done ? 0 : currentTrial);
        techEntry.canvas.closest('figure').scrollIntoView({block:'nearest',behavior:'instant'});
        choices.querySelector('button').focus({preventScroll:true});
      }
      else {
        selectedAt=time-guessIndex*3.6;
        showingStill=false;
        guessIndex=null;
        localPause=false;
        update();
      }
    });
    choices.querySelectorAll('button').forEach(button=>button.addEventListener('click',()=>{
      const lower=trials[guessIndex].degrees>45;
      const right=(button.value==='lower')===lower;
      prompt.textContent=(right?'Correct. ':'The model goes the other way. ')+(lower?'Lower frequency reduces lag.':'Higher frequency increases lag.');
      choices.hidden=true;
      next.hidden=false;
      next.focus({preventScroll:true});
    }));
    next.addEventListener('click',()=>{
      ask((guessIndex+1)%trials.length);
      if (!choices.hidden) choices.querySelector('button').focus({preventScroll:true});
    });
    openLinkedExample();
    window.addEventListener('hashchange',openLinkedExample);
  }
  syncMode();
  window.addEventListener('pageshow',()=>{syncMode();update();});
  reduced.addEventListener('change',update);
  document.addEventListener('visibilitychange',update);
  window.addEventListener('motionchange',()=>{
    localPause=null;
    resumeExample();
  });
})();
