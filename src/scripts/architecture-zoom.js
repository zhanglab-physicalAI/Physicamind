(() => {
  'use strict';

  const figure = document.getElementById('architecture-figure');
  const canvas = document.getElementById('architecture-zoom');
  const label = document.getElementById('architecture-label');
  const slider = document.getElementById('architecture-position');
  const replay = document.getElementById('architecture-replay');
  const screen = canvas?.getContext('2d');
  if (!screen || !figure) return;

  const tau = 2 * Math.PI;
  const mix = (a, b, t) => a + (b - a) * t;
  const clamp = t => Math.max(0, Math.min(1, t));
  const smooth = (a, b, t) => { const v = clamp((t-a)/(b-a)); return v*v*(3-2*v); };
  const project = ([x,y,z=0]) => [x + .37*y, .67*y - .205*x - .86*z];
  const rect = (x,y,w,h) => [[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
  const inset = (x,y,w,h,r) => [[x+r,y],[x+w-r,y],[x+w,y+r],[x+w,y+h-r],
    [x+w-r,y+h],[x+r,y+h],[x,y+h-r],[x,y+r]];
  const lift = (outline,z) => outline.map(([x,y])=>project([x,y,z]));

  function shape(g,points,fill,edge,width=.003) {
    g.beginPath();g.moveTo(...points[0]);
    for(let i=1;i<points.length;i++) g.lineTo(...points[i]);
    if(fill) {g.closePath();g.fillStyle=fill;g.fill();}
    if(edge) {g.strokeStyle=edge;g.lineWidth=width;g.stroke();}
  }
  const line = (g,points,ink,width) => shape(g,points.map(project),null,ink,width);
  function solid(g,outline,top,bottom,face,front,side,edge) {
    const a=lift(outline,top), b=lift(outline,bottom);
    for(let i=0;i<a.length;i++) {
      const j=(i+1)%a.length;
      if(a[j][0]<a[i][0]) {
        const ink=Math.abs(outline[j][0]-outline[i][0])>Math.abs(outline[j][1]-outline[i][1]) ? front : side;
        shape(g,[a[i],a[j],b[j],b[i]],ink,ink);
      }
    }
    shape(g,a,face,edge);
  }
  function metal(g,a,b,c) {
    const gradient=g.createLinearGradient(-1.5,.9,1.4,-1);
    gradient.addColorStop(0,a);gradient.addColorStop(.53,b);gradient.addColorStop(1,c);return gradient;
  }
  function copper(g,route,width,z) {
    const points=route.map(([x,y])=>[x,y,z]);
    line(g,points,'#685044',width);
    line(g,points,'#d9a373',width*.73);
    line(g,points.map(([x,y,h])=>[x,y,h+.002]),'#f6cd9b',width*.21);
  }
  function hole(g,x,y,r,z,center='#0b1720') {
    const ring=(radius,ink)=>shape(g,Array.from({length:30},(_,i)=>
      project([x+radius*Math.cos(tau*i/30),y+radius*Math.sin(tau*i/30),z])),ink);
    ring(r,'#a3815d');ring(r*.83,'#ebc89c');ring(r*.59,center);
  }
  function localDevice(g,polarity) {
    const pm=polarity==='p',doped=pm?'#ab7188':'#4784aa',dopedEdge=pm?'#df9fae':'#78c9df';
    const wafer=metal(g,'#384d72','#6582a4','#425b79');
    solid(g,rect(-1.23,-.60,2.46,1.20),0,-.36,wafer,'#28364e','#344761','#8aa3bd');
    for(const [left,right] of [[-1.08,-.23],[.23,1.08]]) {
      // The source and drain extend below the oxide into the front section face.
      shape(g,lift(rect(left,-.46,right-left,1.06),.002),doped,dopedEdge,.007);
      const junction=[[left,.60,0],[right,.60,0],[right-.045,.60,-.10],[left+.045,.60,-.10]].map(project);
      shape(g,junction,doped,dopedEdge,.005);
    }
    const contacts=metal(g,'#96b2c5','#e0e7e7','#8ca0b2');
    for(const x of [-.80,.80]) solid(g,inset(x-.16,-.23,.32,.46,.036),.115,.004,contacts,'#697e91','#8597a6','#e4eff2');
    solid(g,rect(-.31,-.55,.62,1.1),.057,.005,'#8ad5d4','#538d9c','#5a9ba3','#b4ede6');
    solid(g,inset(-.265,-.57,.53,1.14,.023),.295,.057,metal(g,'#d1a173','#f0c397','#b68d78'),'#9a705a','#bc8c6e','#ffe1b7');
    // Thin, visible gate metal laminations and side-wall dielectric spacers.
    for(const z of [.10,.15,.20,.25]) line(g,[[-.24,.57,z],[.24,.57,z]],'rgba(255,220,180,.45)',.006);
    for(const x of [-.315,.271]) solid(g,rect(x,-.54,.045,1.08),.197,.057,'#acbfcc','#768a9f','#7d95a2','#d0dee1');
  }

  const nmosY=.52, pmosY=-.53, deviceScale=.46;
  function placedDevice(g,y,polarity) {
    const [u,v]=project([0,y,.02]);
    g.save();g.translate(u,v);g.scale(deviceScale,deviceScale);localDevice(g,polarity);g.restore();
  }
  function inverter(g) {
    solid(g,inset(-1.2,-1.05,2.4,2.10,.06),-.045,-.18,
      metal(g,'#354762','#546981','#373f55'),'#25354d','#314158','#7892aa');
    // Well beneath the p-channel device; the n-channel device occupies the complementary region.
    shape(g,lift(rect(-1.13,-.99,2.26,.94),-.041),'#57495e','#927386',.008);
    shape(g,lift(rect(-1.13,.03,2.26,.95),-.041),'#364f69','#6188a4',.008);
    placedDevice(g,pmosY,'p');placedDevice(g,nmosY,'n');
    // Projected contact positions match the child device under magnification.
    for(const [y,rail] of [[pmosY,-.93],[nmosY,.93]]) {
      copper(g,[[-.8*deviceScale,y],[-.8*deviceScale,rail]],.045,.082);
      copper(g,[[-1.12,rail],[1.12,rail]],.095,.082);
    }
    const gateZ=.02 + deviceScale*.295, drainZ=.02 + deviceScale*.115;
    copper(g,[[0,pmosY],[0,nmosY]],.046,gateZ);
    copper(g,[[-1.15,0],[0,0]],.052,gateZ);
    const d=.8*deviceScale;
    copper(g,[[d,pmosY],[d,nmosY]],.049,drainZ+.013);
    copper(g,[[d,0],[1.14,0]],.055,drainZ+.013);
    for(const y of [pmosY,nmosY]) {
      shape(g,lift(rect(-.045,y-.045,.09,.09),gateZ+.004),'#f7dfaf','#9b7f66',.005);
      shape(g,lift(rect(d-.045,y-.045,.09,.09),drainZ+.017),'#edc794','#9b7f66',.005);
    }
    // Local well/body taps to the corresponding supply rails.
    for(const [y,rail] of [[pmosY,-.93],[nmosY,.93]]) {
      solid(g,rect(-.88,y-.085,.15,.17),.082,-.037,'#a3adac','#697881','#768792','#d1d6ca');
      copper(g,[[-.805,y],[-.805,rail]],.036,.082);
    }
  }

  const cellX=-.426,cellY=.1545,cellScale=.049, chipScale=.30, chipX=-.21,chipY=-.04,chipZ=.232;
  const chipFace=.03;
  function siliconDie(g) {
    const floor=metal(g,'#324459','#576b7e','#344e62');
    solid(g,inset(-1.43,-1.04,2.86,2.08,.055),0,-.12,floor,'#263143','#45536a','#b4bfc8');
    // One standard-cell region with repeated rows; one cell contains the shared transistor geometry.
    for(let row=0;row<9;row++) {
      const y=-.76+row*.123;
      for(let col=0;col<8;col++) {
        if(row===7 && col===4) continue;
        const x=-1.14+col*.16;
        const key=row*13+col*37;
        const fill=['#7e93a4','#879185','#856e7a','#898665','#6d8299'][key%5];
        shape(g,lift(rect(x,y,.148,.107),.013),fill,'#334251',.006);
        for(let k=0;k<4;k++) {
          const offset=.012+k*.024;
          line(g,[[x+.008,y+offset,.015],[x+.138-(key%4)*.008,y+offset,.015]],k%2?'#c2b58f':'#a4aab0',.0035);
        }
      }
    }
    for(let i=0;i<4;i++) {
      const x=-1.15+i*.305;
      shape(g,lift(rect(x,.405,.272,.29),.016),'#62767e','#a7a698',.007);
      for(let j=0;j<9;j++) {
        const y=.423+j*.028;
        line(g,[[x+.016,y,.019],[x+.106,y,.019],[x+.13,y+.012,.019],[x+.251,y+.012,.019]],
          j%3===0?'#d1b999':'#a1b0aa',.006);
      }
    }
    // Memory banks, local routing channels and the peripheral pad ring.
    for(let i=0;i<3;i++) for(let j=0;j<2;j++) {
      const x=.27+j*.42,y=-.74+i*.49;
      shape(g,lift(rect(x,y,.385,.44),.014),i%2?'#536f80':'#52667b','#9eb3bc',.009);
      for(let k=0;k<18;k++) line(g,[[x+.014+k*.020,y+.020,.016],[x+.014+k*.020,y+.42,.016]],k%4===0?'#b2b2a1':'#869ba1',.006);
      for(const dy of [.11,.22,.33]) line(g,[[x,y+dy,.018],[x+.38,y+dy,.018]],'#354957',.008);
    }
    for(let k=0;k<7;k++) {
      const a=.098+k*.017;
      line(g,[[a,-.80,.018],[a,.69,.018],[a+.075,.765,.018],[1.12,.765,.018]],k%2?'#9fa790':'#ccae8b',.0065);
    }
    for(let i=0;i<21;i++) for(const sign of [-1,1]) {
      const x=-1.15+i*.115;
      shape(g,lift(rect(x-.032,sign*.92-.039,.064,.078),.022),'#dec394','#736e63',.006);
    }
    for(let i=0;i<13;i++) for(const sign of [-1,1]) {
      const y=-.73+i*.122;
      shape(g,lift(rect(sign*1.30-.037,y-.029,.074,.058),.022),'#c7b293','#736e63',.005);
    }
    // This cut window is exactly the registered child cell's floor area.
    shape(g,lift(inset(cellX-1.23*cellScale,cellY-1.10*cellScale,2.46*cellScale,2.20*cellScale,.005),chipFace),'#476577','#d6b47f',.007);
  }
  function pcb(g) {
    const board=inset(-1.87,-1.16,3.74,2.32,.15);
    solid(g,board,0,-.105,metal(g,'#164b51','#286865','#214e55'),'#283b44','#23454a','#6e9d94');
    // Thin dielectric and inner copper visible at the board edge.
    for(const z of [-.026,-.065]) line(g,[[-1.72,1.16,z],[1.72,1.16,z]],'#ac9471',.009);
    shape(g,lift(inset(-1.81,-1.10,3.62,2.20,.13),.002),null,'#76988a',.009);
    const cx=chipX,cy=chipY;
    const leaf=(route,width=.013)=>{
      const lifted=route.map(([x,y])=>[x,y,.007]);line(g,lifted,'#234c4f',width+.007);
      line(g,lifted,'#589188',width);
    };
    // Fan-outs begin at the solder feet. Outer routing changes layers at plated vias.
    for(const sign of [-1,1]) {
      for(let i=0;i<12;i++) {
        const x=cx+(i-5.5)*.082, start=cy+sign*.595;
        const offset=(i-5.5)*.032, endX=x+offset;
        const y1=start+sign*(.045+.017*Math.abs(i-5.5));
        const y2=y1+sign*Math.abs(offset),endY=cy+sign*(.84+.045*(i%3));
        leaf([[x,start],[x,y1],[endX,y2],[endX,endY]]);
        hole(g,endX,endY,.025,.009,'#20363d');
      }
      for(let i=0;i<10;i++) {
        const y=cy+(i-4.5)*.082, x0=cx+sign*.72;
        const offset=(i-4.5)*.044, x1=x0+sign*(.06+.019*Math.abs(i-4.5));
        const x2=x1+sign*Math.abs(offset), endX=cx+sign*(1.17+.065*(i%3));
        leaf([[x0,y],[x1,y],[x2,y+offset],[endX,y+offset]]);
        hole(g,endX,y+offset,.025,.009,'#18333a');
      }
    }
    // Exposed connector fingers, mounting holes, passives and their solder lands.
    for(let i=0;i<13;i++) {
      const y=-.72+i*.112;
      shape(g,lift(inset(1.52,y,.31,.070,.016),.011),'#d6b177','#a0835e',.008);
      const end=1.28+(i%3)*.045;leaf([[1.52,y+.035],[end+.06,y+.035],[end,y+.095]]);
      hole(g,end,y+.095,.019,.009,'#18333a');
    }
    for(const [x,y] of [[-1.60,-.89],[-1.60,.89],[1.49,-.91],[1.49,.91]]) hole(g,x,y,.105,.008,'#0b1720');
    for(const [x,y] of [[-.92,-.80],[-1.12,-.80],[-1.32,-.80],[-1.18,.67],[-1.39,.67],[.81,-.83],[1.04,-.83],[.76,.66],[1,.66],[1.24,.66]]) {
      for(const k of [-1,1]) shape(g,lift(rect(x-.052,y+k*.108-.036,.104,.072),.012),'#d4ba92');
      solid(g,inset(x-.049,y-.116,.098,.232,.014),.073,.014,'#a69379','#726454','#817463','#bfae95');
      for(const k of [-1,1]) solid(g,rect(x-.052,y+k*.088-.03,.104,.06),.077,.013,'#cad0c8','#888f8d','#9baba7','#c4c9c0');
    }
    const outline=inset(cx-.63,cy-.49,1.26,.98,.09);
    // Each gull-wing lead meets its own PCB land and a bond finger inside the cutaway.
    for(const sign of [-1,1]) {
      for(let i=0;i<12;i++) {
        const x=cx+(i-5.5)*.082;
        shape(g,lift(rect(x-.025,cy+sign*.587-.06,.05,.12),.012),'#d5bda0');
        line(g,[[x,cy+sign*.46,.145],[x,cy+sign*.505,.145],[x,cy+sign*.555,.030],[x,cy+sign*.624,.030]],'#b7bec2',.033);
      }
      for(let i=0;i<10;i++) {
        const y=cy+(i-4.5)*.082;
        shape(g,lift(rect(cx+sign*.714-.055,y-.025,.11,.05),.012),'#d5bda0');
        line(g,[[cx+sign*.605,y,.146],[cx+sign*.643,y,.146],[cx+sign*.693,y,.030],[cx+sign*.753,y,.030]],'#bdc5c5',.033);
      }
    }
    solid(g,outline,.17,.064,metal(g,'#29303b','#47505a','#293440'),'#202c37','#26313c','#62717a');
    shape(g,lift(inset(cx-.546,cy-.412,1.092,.824,.04),.174),'#746f67','#a59c8d',.008);
    const wire=(a,b)=>{
      const p0=project(a),p1=project(b);
      const cp=project([mix(a[0],b[0],.52),mix(a[1],b[1],.52),.31]);
      g.beginPath();g.moveTo(...p0);g.quadraticCurveTo(...cp,...p1);
      g.strokeStyle='#e1b987';g.lineWidth=.006;g.stroke();
    };
    for(const sign of [-1,1]) {
      for(let i=0;i<12;i++) {
        const padIndex=[0,2,4,6,8,9,11,12,14,16,18,20][i];
        const x=cx+(-1.15+padIndex*.115)*chipScale;
        wire([x,cy+sign*.92*chipScale,chipZ+.022*chipScale],[cx+(i-5.5)*.078,cy+sign*.391,.181]);
      }
      for(let i=0;i<9;i++) {
        const padIndex=[0,2,3,5,6,7,9,10,12][i];
        const y=cy+(-.73+padIndex*.122)*chipScale;
        wire([cx+sign*1.30*chipScale,y,chipZ+.022*chipScale],[cx+sign*.525,cy+(i-4)*.073,.181]);
      }
    }
  }

  function random(seed) {
    return () => {seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed+.5)/4294967296;};
  }
  function cloudSprite() {
    const art=document.createElement('canvas');art.width=800;art.height=800;
    const g=art.getContext('2d'),rnd=random(2509),center=240;
    g.scale(800/480,800/480);
    const gas=(x,y,r,color,end)=>{
      const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,color);gr.addColorStop(1,end);
      g.fillStyle=gr;g.fillRect(x-r,y-r,2*r,2*r);
    };
    gas(240,240,200,'rgba(73,107,251,.28)','rgba(45,70,164,0)');
    gas(240,240,87,'rgba(100,196,245,.27)','rgba(42,114,220,0)');
    const tetra=[[1,1,1],[-1,-1,1],[-1,1,-1],[1,-1,-1]];
    for(let i=0;i<19000;i++) {
      // A schematic bonded-atom density sample, with an isotropic core and tetrahedral valence lobes.
      const axis=tetra[i%4], sign=rnd()<.87?1:0;
      const n=()=>Math.sqrt(-2*Math.log(rnd()))*Math.cos(tau*rnd());
      const length=sign*Math.abs(n())*.35, spread=.11+.10*length+.04*rnd();
      const x=axis[0]*length+n()*spread, y=axis[1]*length+n()*spread, z=axis[2]*length+n()*spread;
      const [u,v]=project([x,y,z]), xx=center+u*136, yy=center+v*136;
      const near=Math.min(1,Math.hypot(x,y,z));
      g.fillStyle=(i%7===0) ? 'rgba(198,221,255,.55)' : near>.55 ? 'rgba(110,143,246,.38)' : 'rgba(123,203,249,.36)';
      g.beginPath();g.arc(xx,yy,.20+.78*rnd(),0,tau);g.fill();
    }
    gas(240,240,21,'rgba(218,242,255,.90)','rgba(115,207,255,0)');
    gas(240,240,6,'rgba(255,251,225,.98)','rgba(232,253,255,0)');
    return art;
  }
  const diamondBasis=[[0,0,0],[0,.5,.5],[.5,0,.5],[.5,.5,0],[.25,.25,.25],[.25,.75,.75],[.75,.25,.75],[.75,.75,.25]];
  const atoms=[],bonds=[];
  for(let x=-2;x<=1;x++) for(let y=-2;y<=1;y++) for(let z=-2;z<=1;z++) {
    for(const b of diamondBasis) {
      const r=[x+b[0],y+b[1],z+b[2]],length=Math.hypot(...r);
      if(length>1.28) continue;
      const xyz=r.map(v=>v*4.05);
      atoms.push({xyz,p:project(xyz),length,depth:xyz[1]*.64+xyz[2]*.68-xyz[0]*.25});
    }
  }
  atoms.sort((a,b)=>a.depth-b.depth);
  for(let i=0;i<atoms.length;i++) for(let j=0;j<i;j++) {
    const a=atoms[i],b=atoms[j],delta=a.xyz.map((v,k)=>v-b.xyz[k]);
    if(Math.abs(Math.hypot(...delta)-4.05*Math.sqrt(3)/4)<.001) bonds.push([a,b]);
  }
  let cloud;
  function atomArt(g,opacity=1) {
    cloud ||= cloudSprite();
    g.globalAlpha=opacity;
    for(const [a,b] of bonds) {
      const reach=Math.min(a.length,b.length),alpha=.20*Math.exp(-reach*2);
      shape(g,[a.p,b.p],null,'rgba(117,188,245,'+alpha+')',.016);
    }
    for(const node of atoms) {
      if(node.length===0) continue;
      const fade=Math.exp(-node.length*1.7)*(.22+.26*clamp((node.depth+4)/8));
      g.globalAlpha=opacity*fade;
      const size=3.53;g.drawImage(cloud,node.p[0]-size/2,node.p[1]-size/2,size,size);
    }
    g.globalAlpha=opacity;
    g.drawImage(cloud,-1.765,-1.765,3.53,3.53);
  }
  // All layers use one oblique projection and one continuous logarithmic camera.
  // A child's origin and scale are expressed in the local coordinates of its parent.
  const board={id:'pcb',label:'Printed circuit board · mounted chip',origin:[0,0,0],unit:1,width:4.78,
    paint:pcb,box:[-2.4,-1.31,2.46,1.37]};
  function child(parent,id,label,position,unit,width,paint,box) {
    return {id,label,unit:parent.unit*unit,width,paint,box,
      origin:position.map((v,k)=>parent.origin[k]+v*parent.unit)};
  }
  const die=child(board,'chip','Chip · integrated circuit die',[chipX,chipY,chipZ],chipScale,3.75,siliconDie,[-1.9,-1.11,1.9,1.16]);
  const cell=child(die,'cmos','CMOS · complementary inverter',[cellX,cellY,chipFace],cellScale,3.42,inverter,[-1.68,-1.04,1.68,1.13]);
  const transistor=child(cell,'device','Device · n-channel MOSFET',[0,nmosY,.02],deviceScale,3.30,g=>localDevice(g,'n'),[-1.54,-.95,1.54,1.07]);
  const atom=child(transistor,'atom','Silicon atom · electron density',[.0,.535,-.10],.060,3.32,atomArt,[]);
  const stages=[atom,transistor,cell,die,board];

  function raster(stage) {
    if(stage.texture) return stage.texture;
    const [x0,y0,x1,y1]=stage.box, tex=document.createElement('canvas');
    const pixels=stage===board?460:490;
    tex.width=Math.ceil((x1-x0)*pixels);tex.height=Math.ceil((y1-y0)*pixels);
    const g=tex.getContext('2d');
    g.setTransform(pixels,0,0,pixels,-x0*pixels,-y0*pixels);
    g.lineJoin='round';g.lineCap='round';stage.paint(g);
    stage.texture=tex;return tex;
  }

  const pointers=[
    [],
    [[[-.8,.035,.117],'Source',.16,.73],[[0,-.30,.295],'Gate',.50,.10],[[.8,.035,.117],'Drain',.85,.63]],
    [[[-1.04,-.93,.082],'VDD',.17,.25],[[-1.09,0,.16],'IN',.12,.55],[[1.09,0,.09],'OUT',.88,.40],
      [[.74,.93,.082],'VSS',.78,.80]],
    [[[cellX,cellY,.036],'Standard cells',.20,.80],[[.88,-.36,.022],'Memory banks',.83,.25]],
    [[[chipX,chipY,chipZ],'IC package',.33,.24],[[1.63,-.28,.012],'Edge contacts',.84,.77]]
  ];

  let width=0,height=0,dpr=1,position=0,visible=false,playing=true,raf=0,previous=0;
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
  const duration=21000;
  let lastStage=-1;
  function render() {
    if(!width || !height) return;
    const raw=position*4,from=Math.min(3,Math.floor(raw)),t=smooth(.085,.92,raw-from);
    const level=from+t,nearest=Math.min(4,Math.floor(level+.5));
    const start=stages[from],end=stages[from+1];
    const w0=start.width*start.unit,w1=end.width*end.unit;
    const viewWidth=w0*(w1/w0)**t;
    const recenter=(viewWidth-w0)/(w1-w0);
    const eye=start.origin.map((v,k)=>mix(v,end.origin[k],recenter));
    const [eyeX,eyeY]=project(eye);
    const verticalFit=[1.72,1.51,1.43,1.55,1.72];
    const magnification=Math.min(width*.93,height*mix(verticalFit[from],verticalFit[from+1],t))/viewWidth;
    const x0=width*.5-eyeX*magnification,y0=height*.475-eyeY*magnification;
    screen.setTransform(dpr,0,0,dpr,0,0);
    const background=screen.createRadialGradient(width*.5,height*.45,0,width*.49,height*.51,Math.max(width*.7,height*.85));
    background.addColorStop(0,'#172b40');background.addColorStop(.49,'#101d30');background.addColorStop(1,'#080f1d');
    screen.fillStyle=background;screen.fillRect(0,0,width,height);
    for(let i=4;i>=0;i--) {
      const layer=stages[i];
      let opacity=i===0?1:smooth(i-.79,i-.27,level);
      // The complete nMOS is baked into its cell. The atom dissolves into that device's channel.
      if(i===0) opacity*=1-smooth(.60,.98,level);
      if(i===1) opacity*=1-smooth(1.60,1.99,level);
      if(i===2) opacity*=1-smooth(3.1,3.7,level);
      if(opacity<=.0001) continue;
      const origin=project(layer.origin),s=magnification*layer.unit;
      screen.save();screen.translate(x0+origin[0]*magnification,y0+origin[1]*magnification);
      screen.scale(s,s);screen.globalAlpha=opacity;
      if(i===0) atomArt(screen,opacity);
      else {
        const [a,b,c,d]=layer.box;
        screen.drawImage(raster(layer),a,b,c-a,d-b);
      }
      screen.restore();
    }
    const note=1-smooth(.045,.39,Math.abs(level-nearest));
    if(note>.05 && nearest>0) {
      screen.save();screen.globalAlpha=note;
      const layer=stages[nearest],fontSize=width<540?10:12;
      screen.font=fontSize+'px ui-monospace, SFMono-Regular, Consolas, monospace';screen.textBaseline='middle';
      for(const [relative,title,fx,fy] of pointers[nearest]) {
        const origin=project(relative.map((v,k)=>layer.origin[k]+v*layer.unit));
        const a=[x0+origin[0]*magnification,y0+origin[1]*magnification];
        const x=fx*width,y=fy*height,side=x<a[0]?-1:1;
        const lineEnd=x-side*5,textWidth=screen.measureText(title).width;
        const labelX=side<0?Math.max(7,x-textWidth):Math.min(width-textWidth-7,x);
        shape(screen,[a,[lineEnd-side*9,y],[lineEnd,y]],null,'rgba(183,211,222,.64)',.85);
        screen.fillStyle='#d4e1e8';screen.beginPath();screen.arc(...a,1.8,0,tau);screen.fill();
        // A small halo keeps the annotation legible where it crosses a material edge.
        screen.lineWidth=3;screen.strokeStyle='#152438';screen.strokeText(title,labelX,y);
        screen.fillText(title,labelX,y);
      }
      screen.restore();
    }
    if(lastStage!==nearest) {
      lastStage=nearest;figure.dataset.stage=stages[nearest].id;
      if(label) label.textContent=stages[nearest].label;
      if(slider) slider.setAttribute('aria-valuetext',stages[nearest].label);
    }
    if(slider) slider.value=String(Math.round(position*1000));
  }
  function frame(now) {
    raf=0;
    if(!visible || document.hidden || reduce.matches || !playing || position>=1) {previous=0;return;}
    if(previous) position=Math.min(1,position+Math.min(100,now-previous)/duration);
    previous=now;render();
    if(position<1) raf=requestAnimationFrame(frame);else previous=0;
  }
  function refresh() {
    if(raf) cancelAnimationFrame(raf);
    raf=0;previous=0;
    if(visible && !document.hidden) {
      render();
      if(playing && !reduce.matches && position<1) raf=requestAnimationFrame(frame);
    }
  }
  new ResizeObserver(([entry])=>{
    width=entry.contentRect.width;height=entry.contentRect.height;
    dpr=Math.min(1.7,window.devicePixelRatio||1);
    canvas.width=Math.max(1,Math.round(width*dpr));canvas.height=Math.max(1,Math.round(height*dpr));refresh();
  }).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh();}).observe(canvas);
  slider?.addEventListener('input',()=>{playing=false;position=clamp(Number(slider.value)/1000);refresh();});
  replay?.addEventListener('click',()=>{position=0;playing=true;refresh();});
  reduce.addEventListener('change',refresh);document.addEventListener('visibilitychange',refresh);
  window.addEventListener('pageshow',refresh);
})();
