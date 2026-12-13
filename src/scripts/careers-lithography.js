(() => {
  'use strict';
  const figure = document.querySelector('.opc-plate');
  const panels = [...figure.querySelectorAll('canvas')].map(canvas => ({canvas, ctx:canvas.getContext('2d')}));
  if (panels.some(p => !p.ctx) || !window.physicamindOpcModel) return;
  const shapes = window.physicamindOpcModel.map(frame => frame.map(polys => new Path2D(polys.join(''))));
  // Both planes use the same layout coordinates, so the dashed target stays fixed while OPC changes the mask.
  const target = shapes[0][0], reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const selector = [...figure.querySelectorAll('[data-correction]')];
  const labels = figure.querySelector('.opc-phase');
  const coupon = new Path2D('M0 0H167L170 3V105L167 108H2L0 106Z');
  const grain = document.createElement('canvas'); grain.width=256; grain.height=256;
  const noise = grain.getContext('2d'), pixels = noise.createImageData(256,256);
  let seed=1127;
  for (let i=0;i<pixels.data.length;i+=4) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=seed>>>31?255:0;
    pixels.data[i+3]=(seed>>>25)%17;
  }
  noise.putImageData(pixels,0,0);
  const gradient=(c,coords,stops)=>{ const g=c.createLinearGradient(...coords); stops.forEach(([at,col])=>g.addColorStop(at,col));return g; };
  function fill(c,p,style){c.fillStyle=style;c.fill(p);}
  function stroke(c,p,style,width){c.strokeStyle=style;c.lineWidth=width;c.stroke(p);}
  function plane(c,p,isMask,phase) {
    // The edges are small relative to the lateral features. Depth and color distinguish the two representations.
    const off=isMask?3.4:2.0;
    for(let i=off;i>0;i-=.55){
      c.save();c.translate(-i*.13,i);fill(c,coupon,isMask?'#20596b':'#172733');c.restore();
    }
    const base = isMask ? [[0,'#192333'],[.23,'#2c3a4b'],[.42,'#3c4a58'],[.57,'#455161'],[.80,'#2c3749'],[1,'#172132']]
      : [[0,'#1a2430'],[.28,'#344652'],[.55,'#293b46'],[.75,'#23323e'],[1,'#182432']];
    fill(c,coupon,gradient(c,[-6,82,173,11],base));
    stroke(c,coupon,isMask?'#8baab1':'#6c7f8c',.28);
    c.save();c.clip(coupon);
    const grainPattern=c.createPattern(grain,'repeat');
    c.save();c.scale(.23,.23);c.fillStyle=grainPattern;c.fillRect(0,0,760,505);c.restore();
    // Two small reticle registration crosses index the field without adding interface chrome.
    for(const [x,y] of [[7.4,7.5],[161,99.5]]){ c.beginPath();c.moveTo(x-1.6,y);c.lineTo(x+1.6,y);c.moveTo(x,y-1.6);c.lineTo(x,y+1.6);c.strokeStyle='#91a3b5a3';c.lineWidth=.24;c.stroke(); }
    const glint=(Math.sin(phase*.78-.45)+1)*.5;
    if(isMask){
      // Bright apertures in a thin dark chromium mask. The surrounding absorber has square edges.
      const light=gradient(c,[12+5*glint,80,134+8*glint,15],[[0,'#314e7b'],[.2,'#526fa3'],[.38,'#96a9d3'],[.53,'#c7e5ef'],[.61,'#edf8fc'],[.76,'#8bc9e0'],[1,'#69a0c6']]);
      fill(c,p,light);stroke(c,p,'#0b263e',.75);stroke(c,p,'#cdeaff',.24);
      c.save();c.clip(p);c.fillStyle=gradient(c,[4,92,121,-9],[[0,'#84c8ea00'],[.43,'#9ed7ff00'],[.55,'#f1f7ff32'],[.67,'#9ed7ff00'],[1,'#84c8ea00']]);c.fillRect(0,0,170,108);c.restore();
    } else {
      c.save();c.translate(.9,1.4);c.shadowColor='#01040cca';c.shadowBlur=4;fill(c,p,'#121b20');c.restore();
      const edge=gradient(c,[4,70,150,12],[[0,'#705237'],[.30,'#c18e53'],[.55,'#8a622f'],[.8,'#c6a35e'],[1,'#785b39']]);
      for(let i=1.6;i>0;i-=.31){c.save();c.translate(-.15*i,i);fill(c,p,edge);c.restore();}
      // Amber resist over silicon, with a shallow bevel seen under low-angle specimen illumination.
      const top=gradient(c,[12+4*glint,90,149+7*glint,5],[[0,'#aa825a'],[.20,'#bd996d'],[.36,'#e2cba0'],[.49,'#f0ddb0'],[.61,'#eed4a1'],[.78,'#be9162'],[1,'#93775c']]);
      fill(c,p,top);stroke(c,p,'#b79969',.62);stroke(c,p,'#ffe6b2',.25);
      c.save();c.clip(p);c.scale(.17,.17);c.fillStyle=c.createPattern(grain,'repeat');c.fillRect(0,0,1100,700);c.restore();
      // Dark under-stroke keeps the target readable over both the bright resist and the substrate.
      c.setLineDash([2.15,1.72]);stroke(c,target,'#092c39',.78);stroke(c,target,'#8bf4f2',.40);c.setLineDash([]);
    }
    c.restore();
  }
  let w=0,visible=false,elapsed=.22,raf=0,last=0,manual=null,currentPhase='';
  const smooth=t=>t*t*(3-2*t);
  function correction(){
    if(manual!==null)return manual;
    if(reduced.matches)return 1;
    const t=elapsed%9.2;
    if(t<.8)return 0;
    if(t<4.65)return smooth((t-.8)/3.85);
    if(t<6.85)return 1;
    return 1-smooth((t-6.85)/2.35);
  }
  function draw(){
    if(!w)return;
    const f=correction(), frame=Math.round(f*(shapes.length-1));
    const name=f<.025?'Original mask':f>.975?'Corrected mask':'Mask adjustment';
    if(name!==currentPhase){labels.textContent=name;currentPhase=name;}
    selector.forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.correction==='original'&&f<.025)||(b.dataset.correction==='corrected'&&f>.975))));
    const still=manual!==null||reduced.matches;
    for(let i=0;i<panels.length;i++){
      const {canvas,ctx:c}=panels[i],width=canvas.clientWidth,height=canvas.clientHeight,dpr=canvas.width/width;
      c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,width,height);
      // Matched oblique views retain line-end error and the correction on exactly the same scale.
      const sx=width/203,sy=height/142;
      c.translate(width*.5,height*.5);c.transform(sx,-sy*.135,sx*.155,sy,0,0);c.translate(-85,-54);
      c.lineJoin='round';plane(c,shapes[frame][i],i===0,still?1.5:elapsed);
    }
  }
  function canMove(){return visible && !reduced.matches && !document.hidden && manual===null && document.documentElement.dataset.motion!=='paused' && !document.querySelector('dialog[open]');}
  function tick(now){raf=0;if(!canMove())return;if(!last||now-last>=32){if(last)elapsed+=Math.min((now-last)/1000,.10);last=now;draw();}raf=requestAnimationFrame(tick);}
  function sync(){cancelAnimationFrame(raf);raf=0;last=0;if(canMove())raf=requestAnimationFrame(tick);}
  new ResizeObserver(()=>{w=figure.clientWidth;for(const {canvas} of panels){const dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(canvas.clientWidth*dpr);canvas.height=Math.round(canvas.clientHeight*dpr);}draw();}).observe(figure);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();}).observe(figure);
  selector.forEach(b=>b.addEventListener('click',()=>{manual=b.dataset.correction==='corrected'?1:0;draw();sync();}));
  reduced.addEventListener('change',()=>{draw();sync();});window.addEventListener('motionchange',sync);window.addEventListener('pageshow',sync);document.addEventListener('visibilitychange',sync);
  const dialog=document.getElementById('cv-dialog');if(dialog)new MutationObserver(sync).observe(dialog,{attributes:true,attributeFilter:['open']});
})();
