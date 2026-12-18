// Three design views of a single bus microring. The separated planes are a
// conceptual overlay. The light paths show direction, not field magnitude.
(() => {
  'use strict';
  const canvas = document.getElementById('careers-art');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const tau = 2 * Math.PI;
  const { cos, sin } = Math;
  const radius = 65, centerY = -15, busY = 61;
  const ring = new Path2D();
  ring.arc(0,centerY,radius,0,tau);
  const bus = new Path2D('M-152 61H152');
  const face = new Path2D('M-148 -112H148L152 -108V108L148 112H-148L-152 108V-108Z');
  const grid = new Path2D();
  for (let x=-140; x<=140; x+=14) { grid.moveTo(x,-112); grid.lineTo(x,112); }
  for (let y=-98; y<=98; y+=14) { grid.moveTo(-152,y); grid.lineTo(152,y); }

  function ease(t) {
    const u = Math.max(0,Math.min(1,t));
    return u*u*(3-2*u);
  }
  function gradient(x,y,a,b,colors) {
    const g = ctx.createLinearGradient(x,y,a,b);
    colors.forEach((color,i) => g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  function glow(x,y,r,color) {
    const g = ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color); g.addColorStop(1,color.slice(0,7)+'00');
    ctx.fillStyle = g; ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  function point(x,y,r,ink) {
    ctx.beginPath(); ctx.arc(x,y,r,0,tau);
    ctx.fillStyle=ink; ctx.fill();
  }
  function stroke(path,ink,size) {
    ctx.strokeStyle = ink; ctx.lineWidth = size; ctx.stroke(path);
  }
  function arc(r,offset,from=0,to=tau) {
    const p = new Path2D();
    p.arc(0,centerY+offset,r,from,to);
    return p;
  }

  // The bus remains fixed while the candidate radii share a coupling gap.
  function proposals(t) {
    ctx.fillStyle = gradient(-142,-110,150,110,['#4d75db37','#234a9b16','#688efd35']);
    ctx.fill(face);
    stroke(face,'#7fafff99',1.5);
    stroke(grid,'#6892e042',.8);
    const selected = ease((t-2)/1.2) * (1-ease((t-9)/2));
    glow(0,centerY,100,'#275af044');
    stroke(bus,'#b1cbff',2.3);
    for (let i=-3; i<=3; i++) {
      const delta=i*4.3, r=radius+delta, path=arc(r,-delta);
      ctx.save();
      if (i) ctx.globalAlpha *= 1-.78*selected;
      if (!i) stroke(path,'#6e9cff4d',9 + 4*selected);
      stroke(path,i ? '#86a3ffb8' : '#d6ebff',i ? 1.2 : 3.6);
      const a=t*tau/3+i*.63;
      stroke(arc(r,-delta,a,a+.65),i ? '#709cff' : '#fff',i ? 2.2 : 4.4);
      const x=r*cos(a+.65), y=centerY-delta+r*sin(a+.65);
      glow(x,y,18,'#4b82ffb8'); point(x,y,3,'#e7faff');
      ctx.restore();
    }
    for (const sign of [-1,1]) {
      for (let i=0; i<7; i++) {
        const y=(i-3)*11-15;
        const x=sign*Math.sqrt((radius+4.3*(i-3))**2-(y-centerY+4.3*(i-3))**2);
        const trace = new Path2D();
        trace.moveTo(sign*137,y);
        trace.lineTo(x,y);
        stroke(trace,'#9abaff77',1.25);
        point(sign*137,y,3.2,'#92b8ff');
        const u=(t/2+i/7)%1;
        point(sign*137+(x-sign*137)*u,y,2.3,'#ceecff');
      }
    }
  }

  function die(t) {
    const shine=22*sin(t*tau/6);
    const silicon=gradient(-135+shine,-100,135+shine,100,['#152446','#2d5885','#14335a','#45699c','#18355f','#203e67','#091a37']);
    const metal=gradient(-120+shine,70,150+shine,-75,['#c37941','#ffdfad','#d9945f','#ffe2b6','#bb7243']);
    ctx.fillStyle=silicon; ctx.fill(face);
    stroke(face,'#93baef',1.5);
    ctx.strokeStyle='#7d9aca'; ctx.lineWidth=.8;
    ctx.strokeRect(-146,-106,292,212);
    ctx.save();
    ctx.strokeStyle='#121d32'; ctx.lineWidth=2.5;
    ctx.strokeRect(-143,-103,286,206);
    ctx.clip(face);
    // Fine reticle lines remain fixed to the die as the camera turns.
    for (let i=-128; i<128; i+=2) {
      ctx.beginPath();ctx.moveTo(-152,i);ctx.lineTo(152,i);
      ctx.strokeStyle=i%6 ? '#e8f5ff0c' : '#091d3924';ctx.lineWidth=.5;ctx.stroke();
    }
    ctx.restore();
    // Metallization and alignment marks surround a clear optical keep-out.
    for(const sign of [-1,1]) {
      ctx.save(); ctx.scale(sign,1);
      for(let j=0;j<7;j++) {
        const y=-91+21*j;
        ctx.fillStyle='#0c2037'; ctx.fillRect(119,y-8,20,16);
        ctx.fillStyle=metal; ctx.fillRect(121,y-6,16,12);
        ctx.fillStyle='#8b613c'; ctx.fillRect(123,y-4,12,8);
        ctx.fillStyle=metal; ctx.fillRect(123.5,y-3.5,11,7);
        ctx.fillStyle='#fff1cfac'; ctx.fillRect(121,y-6,16,1);
        const x=82+2*j;
        const pair=new Path2D();
        pair.moveTo(136,y+9);pair.lineTo(109,y+9);pair.lineTo(103,y+13);pair.lineTo(x-4,y+13);
        stroke(pair,'#89b3cf',1.25);
        point(x-4,y+13,1.9,'#b6d4e9');
        const line=new Path2D();
        line.moveTo(121,y); line.lineTo(110,y); line.lineTo(x+7,y+8); line.lineTo(x,y+8);
        stroke(line,metal,2.6); point(x,y+8,3.3,metal);
        point(x,y+8,1.5,'#6c3a24');
      }
      for(let j=0;j<11;j++) {
        const x=11+j*12;
        ctx.fillStyle='#0c2040'; ctx.fillRect(x-5,83,10,13);
        ctx.fillStyle=metal; ctx.fillRect(x-4,84,8,11);
        ctx.fillRect(x-1,76,2,10);
        ctx.fillStyle='#a3baef'; ctx.fillRect(x-4,-99,8,2);
      }
      ctx.restore();
    }
    for (const route of [bus,ring]) {
      stroke(route,'#091932',11);
      stroke(route,'#9bbde1',9.5);
      stroke(route,'#274d80',7);
      stroke(route,'#5085bb',4);
    }
  }

  function light(t) {
    // A +x input couples into the lower tangent of the ring. Its front
    // therefore moves toward decreasing angles in the local canvas plane.
    const distance = radius*tau*(t/2);
    for (const route of [bus,ring]) {
      stroke(route,'#2ab6ff1c',29); stroke(route,'#3acaed4d',15);
      stroke(route,'#40dcff',6); stroke(route,'#dbffff',2.4);
    }
    for(let i=0; i<18; i++) {
      const a=Math.PI/2+i*tau/18-distance/radius;
      stroke(arc(radius,0,a,a+.17),'#dfffff',4.6);
    }
    const head = Math.PI/2-distance/radius;
    for(let i=0; i<22; i++) {
      const a=head+i*.048;
      const x=radius*cos(a),y=centerY+radius*sin(a);
      glow(x,y,21-i*.65,'#71fbff60');
      point(x,y,4.2-i*.15,'#ffffff');
    }
    // The straight guide continues past the coupling region.
    const pitch = radius*tau;
    for(let pulse=-1;pulse<=1;pulse++) {
      const x=distance%pitch+pulse*pitch;
      if (x < -152 || x > 152) continue;
      ctx.save();
      ctx.globalAlpha*=ease((152-Math.abs(x))/20);
      glow(x,busY,30,'#73f7ff'); point(x,busY,4.5,'#ffffff');
      ctx.restore();
      if (Math.abs(x)<26) glow(0,55,36,'#b4ffffa0');
    }
  }

  function draw(width,height,dpr,time,focus=null) {
    if (!width || height<=62) return;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,width,height);
    const k=Math.min(width/654,(height-62)/516);
    ctx.translate(width/2,height/2); ctx.scale(k,k);
    // In the selected view, hold the layers apart and choose a useful instant
    // for the candidate rings, optical coupling or the finished layout.
    const t=focus===null ? time%12 : focus===1 ? 1.3 : 4;
    const aligned=ease((t-5.2)/2.25)*(1-ease((t-9.65)/2.35));
    const reveal=1-ease(aligned*3.9);
    const yaw=-.52+.13*sin(t*tau/12), tilt=.43+.28*aligned;
    const scale=1+.46*aligned, spacing=148*(1-aligned);
    const anchor=-12*aligned;
    const opacity=z => focus===null || focus===z ? 1 : .23;
    const local=(x,y,z) => [scale*(x*cos(yaw)-y*sin(yaw)),anchor-z*spacing+scale*tilt*(x*sin(yaw)+y*cos(yaw))];
    function plane(z,render,outline=false) {
      ctx.save();
      ctx.globalAlpha*=opacity(z);
      ctx.translate(0,anchor-z*spacing);
      ctx.scale(scale,scale*tilt);
      ctx.rotate(yaw);
      render(t);
      if (focus===z && outline)
        stroke(face,z===1 ? '#a7bcff' : z===0 ? '#78eaff' : '#ffca92',2/k);
      ctx.restore();
    }

    glow(0,0,300,'#153b826b');
    glow(0,anchor-spacing,175,'#334bb030');
    glow(0,anchor+spacing,170,'#304e8138');
    glow(0,anchor,160,'#0569bc32');
    ctx.lineJoin='round';
    // Physical die under two explanatory overlays. The thickness is
    // extruded in screen space after rotating the die in its own plane.
    for (let i=20;i>0;i-=focus!==null && focus!==-1 ? 20 : 1) {
      ctx.save(); ctx.translate(0,i);
      plane(-1,() => {
        ctx.fillStyle=i===5 || i===16 ? '#7891ba' : gradient(-152,112,152,-112,['#101e35','#33517c','#122343','#486b96']);
        ctx.fill(face);
      });
      ctx.restore();
    }
    plane(-1,die,true);
    ctx.save();
    ctx.globalAlpha=1-aligned;
    ctx.setLineDash([2.5,6]);
    for (const x of [-152,152]) for(const y of [-112,112]) {
      ctx.beginPath();ctx.moveTo(...local(x,y,1));ctx.lineTo(...local(x,y,-1));
      ctx.strokeStyle='#9abeff60';ctx.lineWidth=1;ctx.stroke();
    }
    ctx.setLineDash([]);
    plane(1,proposals,true);
    plane(0,() => {
      ctx.fillStyle=gradient(-142,-110,150,110,['#3673ac24','#286b990a','#65d6ff21']);
      ctx.fill(face); stroke(face,'#7acfff94',1.2);
    });
    ctx.restore();
    plane(0,light,true);

    // Match the three visible button anchors at every canvas size.
    for (const [z,ink] of [[1,'#a7bcff'],[0,'#78eaff'],[-1,'#ffca92']]) {
      const sign=z===0 ? 1 : -1;
      const [u,v]=local(121*sign,55*sign,z);
      const x=sign*(width/2-8)/k, y=(z===-1 ? 1 : -1)*(height/2-40)/k;
      ctx.save(); ctx.globalAlpha=reveal*opacity(z);
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,v);ctx.lineTo(u,v);
      ctx.lineWidth=(focus===z ? 1.6 : .85)/k;
      ctx.strokeStyle=focus===z ? ink : ink+'96';ctx.stroke();
      point(u,v,2.4/k,ink); ctx.restore();
    }
  }

  let width=0,height=0,dpr=1,visible=false,previous=0,frame=0;
  let focus=null;
  const dialog=document.getElementById('cv-dialog');
  let time=document.documentElement.dataset.motion==='paused' ? 4.8 : 0;
  function tick(now) {
    if (!previous || now-previous>=32) {
      if (previous) time+=Math.min(now-previous,100)/1000;
      previous=now;
      draw(width,height,dpr,time,focus);
    }
    frame=requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame); previous=0;
    draw(width,height,dpr,time,focus);
    if (focus===null && visible && !document.hidden && !dialog.open && document.documentElement.dataset.motion==='playing')
      frame=requestAnimationFrame(tick);
  }
  const buttons = document.querySelectorAll('.careers-scene [data-layer]');
  const question = document.getElementById('careers-question');
  const apply = document.querySelector('.careers-apply');
  const discipline = dialog.querySelector('[name="discipline"]');
  const previewEmail = dialog.querySelector('.form-note a');
  if (discipline) apply.addEventListener('click', () => dialog.showModal());
  for (const button of buttons) button.addEventListener('click', () => {
    focus = button.dataset.layer === 'all' ? null : Number(button.dataset.layer);
    for (const item of buttons) item.setAttribute('aria-pressed', String(item === button));
    question.textContent = button.dataset.question;
    if (discipline) {
      discipline.value = focus===null ? '' : button.textContent;
      discipline.disabled = focus===null;
    } else {
      apply.href = previewEmail.href = button.dataset.email;
    }
    sync();
    // On compact screens keep the question and its contact link above the sticky footer.
    if (focus!==null) canvas.closest('figure').scrollIntoView({ block:'nearest', behavior:'instant' });
  });

  new ResizeObserver(([entry])=>{
    ({width,height}=entry.contentRect);
    dpr=Math.min(2,devicePixelRatio||1);
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    sync();
  }).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();}).observe(canvas);
  new MutationObserver(sync).observe(dialog,{attributes:true,attributeFilter:['open']});
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pageshow',sync);
  window.addEventListener('motionchange',sync);
})();
