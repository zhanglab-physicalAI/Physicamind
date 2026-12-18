(() => {
  'use strict';

  const figure = document.getElementById('architecture-figure');
  const canvas = document.getElementById('architecture-zoom');
  const label = document.querySelector('#architecture-label span');
  const inspect = document.getElementById('architecture-inspect');
  const gate = document.getElementById('architecture-gate');
  const output = document.getElementById('architecture-output');
  const resume = document.getElementById('architecture-resume');
  const slider = document.getElementById('architecture-position');
  const replay = document.getElementById('architecture-replay');
  const screen = canvas?.getContext('2d');
  if (!screen || !figure || !gate) return;
  const inputs = gate.querySelectorAll('[data-input]');

  const tau = 2 * Math.PI;
  const mix = (a, b, t) => a + (b - a) * t;
  const clamp = t => Math.max(0, Math.min(1, t));
  const smooth = (a, b, t) => { const v = clamp((t-a)/(b-a)); return v*v*(3-2*v); };
  let cos,sin,pitch,rise,high;
  const project = ([x,y,z=0]) => [cos*x+sin*y, pitch*(cos*y-sin*x)-rise*z];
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
  function hole(g,x,y,r,z,center='#0b1720') {
    const ring=(radius,ink)=>shape(g,Array.from({length:30},(_,i)=>
      project([x+radius*Math.cos(tau*i/30),y+radius*Math.sin(tau*i/30),z])),ink);
    ring(r,'#a3815d');ring(r*.83,'#ebc89c');ring(r*.59,center);
  }
  // CFET cutaway. The upper nFET and lower pFET each have three horizontal
  // Si nanosheets. The gate metal encloses a thin insulator around each one.
  // Dimensions are illustrative, especially the sheet spacing and oxide.
  const deviceScale=.57, tier=.41, spacing=.22, terminal=1.08;
  function brushed(g,x0,x1,inks) {
    const ramp=g.createLinearGradient(...project([x0,0]),...project([x1,0]));
    inks.forEach((ink,i)=>ramp.addColorStop(i/(inks.length-1),ink));
    return ramp;
  }
  function cfet(g) {
    const silver=brushed(g,-.36,.39,['#53709b','#d2e5fc','#f5fbff','#9ebbd9','#6783a7','#c0dbf6']);
    const alloy=brushed(g,-.37,.42,['#1f3d6c','#5f80a5','#9cb7cf','#607aa4','#2b486b']);
    const oxide='#8de8fd';
    const width=.314;
    const circuit=smooth(.315,.435,position);
    const cut=smooth(.205,.288,position);
    const contact=(side,z,n)=>{
      const x=side*.958;
      const fill=brushed(g,x-.092,x+.092,n ? ['#862838','#fb755e','#ab283f'] : ['#103c8a','#579afb','#14449a']);
      solid(g,inset(x-.092,-.224,.184,.448,.024),z+.275,z-.275,fill,fill,n?'#872338':'#183c86',n?'#ff9981':'#78adff');
      const end=side*terminal;
      const metal=brushed(g,end-.041,end+.084,['#7193b5','#e8f3ff','#647fa3']);
      solid(g,inset(end-.041,-.19,.082,.38,.015),z+.231,z-.231,metal,metal,'#3e5c82','#b7d4ec');
    };
    // Thin support and buried isolation sit below both devices.
    solid(g,inset(-1.16,-.40,2.32,.80,.065),-.80,-.938,metal(g,'#253758','#37629c','#173261'),'#16294c','#223b64','#5c8dc8');
    solid(g,inset(-1.14,-.38,2.28,.76,.051),-.765,-.80,metal(g,'#4e7699','#9ec5e0','#4c6684'),'#54749a','#7790b4','#bbdcf5');
    // The vertical strip behind the sheets electrically ties the two gates.
    solid(g,rect(-width,-.329,2*width,.108),.768,-.765,silver,alloy,'#425a7d','#c7d7f7');
    for(const n of [false,true]) {
      // Isolate the two tiers while retaining the rear gate connection.
      if(n) solid(g,rect(-width,-.220,width*2,.557),.053,-.053,'#97aeca','#526b8e','#657b98','#a4bfdb');
      const z=n?tier:-tier, selected=high===n;
      const red=['#f06856','#f99878','#f1473c','#ff974e','#ff7369'];
      const blue=['#348bff','#63c4ff','#3155d7','#5e98ff','#347de7'];
      const bright=n?'#ffead7':'#b9f7ff';
      const sheet=brushed(g,-.90,.90,n ? red : blue);
      const wall=brushed(g,-.90,.90,n ? ['#852037','#f63835','#9d1937','#fc503f','#ac1f27'] :
        ['#1a3382','#3163e7','#1f3993','#4289ff','#2045ad']);
      const exposed=z+.357;
      contact(1,z,n);
      let base=z-.357;
      // Draw the separated ribs of the gate first, then the insulating film
      // and each channel in back-to-front order for a genuine section view.
      for(const offset of [-spacing,0,spacing]) {
        const h=z+offset;
        solid(g,rect(-width,-.222,width*2,.444),h-.065,base,silver,alloy,'#6683a3','#c1daf3');
        solid(g,rect(-width,-.222,width*2,.444),h-.046,h-.065,oxide,'#73bbcf','#b4ecf9','#c2f5ff');
        solid(g,rect(-.88,-.20,1.76,.40),h+.046,h-.046,sheet,wall,wall,bright);
        // Contact shadows visible on the exposed extensions of the nanosheets.
        const shadow=brushed(g,-.9,.9,['#2a0b3447','#11163800','#071331a3','#11163800','#140a3040']);
        shape(g,lift(rect(-.88,-.20,1.76,.40),h+.047),shadow);
        line(g,[[-.87,.20,h+.046],[.87,.20,h+.046]],bright,.005);
        if(circuit) {
          g.save();
          g.globalAlpha*=circuit;
          if(selected) {
            const route=[[-.868,.203,h],[.868,.203,h]];
            line(g,route,n?'#ffaf6b73':'#b1faff75',.080);
            line(g,route,n?'#fff4c7':'#b8fcff',.022);
          } else {
            shape(g,lift(rect(-.867,-.20,1.734,.40),h+.047),'#071b4750');
            shape(g,[[-.867,.20,h-.046],[.867,.20,h-.046],[.867,.20,h+.046],[-.867,.20,h+.046]].map(project),'#0813347d');
          }
          g.restore();
        }
        solid(g,rect(-width,-.222,width*2,.444),h+.065,h+.046,oxide,'#73bbcf','#b4ecf9','#c2f5ff');
        base=h+.065;
      }
      solid(g,rect(-width,-.222,width*2,.444),exposed,base,silver,alloy,'#587192','#b3d1eb');
      // A moving clipping plane reveals the front of all three sheets without
      // implying that the physical gate moves during a switching cycle.
      const edge=mix(width*2,.024,cut);
      solid(g,rect(width-edge,.222,edge,.115),exposed,z-.357,silver,silver,'#7297c1','#e4f2ff');
      contact(-1,z,n);
    }
  }

  function inverter(g) {
    // Registration between the dielectric cell floor and the device footing.
    solid(g,inset(-1.2,-.87,2.4,1.74,.09),-.538,-.657,
      metal(g,'#132850','#244a79','#152c4b'),'#10213f','#1a3358','#5282b1');
    for(const y of [-.74,.74]) line(g,[[-1.11,y,-.536],[1.11,y,-.536]],'#608ebe',.007);
  }

  // Connectivity is drawn in three dimensions as conductors and a vertical via.
  // Warm or cool light marks the selected rail. It does not depict static current.
  function wiring(g,front) {
    const x=1.8,pad=1.39;
    const active=high?'#ffe4ad':'#96faff';
    function trace(a,b,lit=false,size=.085) {
      const u=Math.min(a[0],b[0])-size/2, v=Math.min(a[1],b[1])-size/2;
      const w=Math.abs(a[0]-b[0])+size,h=Math.abs(a[1]-b[1])+size;
      const z=Math.max(a[2],b[2])+size/2;
      const top=lit?active:brushed(g,u,u+w,['#b37448','#f0c497','#c78450','#e9aa76']);
      const side=lit ? (high?'#c1732d':'#268da6') : '#6f483e';
      solid(g,inset(u,v,w,h,size*.13),z,Math.min(a[2],b[2])-size/2,top,side,side,lit?'#f3ffff':'#c8946f');
      if(lit) {
        const path=[a,b];
        line(g,path,active+'2b',size*1.95);
        line(g,path,active,size*.53);
        line(g,path,'#ffffff',size*.19);
      }
    }
    if(!front) {
      // The shared drain via is on the far side of the stack.
      for(const z of [-tier,tier]) {
        trace([terminal,0,z],[pad,0,z],high===(z>0));
        trace([pad,0,z],[pad,0,0],high===(z>0));
      }
      trace([pad,0,0],[x,0,0],true);
      return;
    }
    for(const z of [-tier,tier]) {
      trace([-terminal,0,z],[-x,0,z],high===(z>0));
      trace([-x,-.675,z],[-x,.675,z],high===(z>0),.122);
    }
    trace([0,-.25,.763],[0,-.25,1.043],high);
    trace([0,-.25,1.043],[.85,-.25,1.043],high);
  }

  const cellX=-.426,cellY=.1545,cellScale=.049, chipScale=.30, chipX=-.21,chipY=-.04,chipZ=.232;
  const chipFace=.03;
  function siliconDie(g) {
    const floor=metal(g,'#102441','#22497a','#16284b');
    solid(g,inset(-1.43,-1.04,2.86,2.08,.055),0,-.12,floor,'#263143','#45536a','#b4bfc8');
    // One standard-cell region with repeated rows; one cell contains the shared transistor geometry.
    for(let row=0;row<9;row++) {
      const y=-.76+row*.123;
      for(let col=0;col<8;col++) {
        if(row===7 && col===4) continue;
        const x=-1.14+col*.16;
        const key=row*13+col*37;
        const fill=['#395894','#31507c','#515692','#365b78','#286a9b'][key%5];
        shape(g,lift(rect(x,y,.148,.107),.013),fill,'#334251',.006);
        for(const dy of [.027,.075])
          shape(g,lift(rect(x+.01,y+dy-.010,.127,.023),.015),dy<.05?'#a97094':'#52abdf');
        const count=2+key%4;
        for(let k=0;k<count;k++) {
          const gate=x+.013+(k+.5)*.12/count;
          line(g,[[gate,y+.018,.017],[gate,y+.087,.017]],'#c4d8ed',.005);
        }
        line(g,[[x+.01,y+.053,.019],[x+.14,y+.053,.019]],'#5eaabc',.003);
      }
      for(const edge of [y+.007,y+.10])
        line(g,[[-1.14,edge,.016],[.124,edge,.016]],'#dab381',.0035);
    }
    for(let i=0;i<4;i++) {
      const x=-1.15+i*.305;
      shape(g,lift(rect(x,.405,.272,.29),.016),'#30517b','#a7a698',.007);
      for(let j=0;j<9;j++) {
        const y=.423+j*.028;
        line(g,[[x+.016,y,.019],[x+.106,y,.019],[x+.13,y+.012,.019],[x+.251,y+.012,.019]],
          j%3===0?'#d1b999':'#a1b0aa',.006);
      }
    }
    // Memory banks, local routing channels and the peripheral pad ring.
    for(let i=0;i<3;i++) for(let j=0;j<2;j++) {
      const x=.27+j*.42,y=-.74+i*.49;
      shape(g,lift(rect(x,y,.385,.44),.014),i%2?'#1c4069':'#233f67','#9eb3bc',.009);
      for(let k=0;k<18;k++) line(g,[[x+.014+k*.020,y+.020,.016],[x+.014+k*.020,y+.42,.016]],k%4===0?'#80ceef':'#4f85b7',.006);
      for(const dy of [.11,.22,.33]) line(g,[[x,y+dy,.018],[x+.38,y+dy,.018]],'#354957',.008);
    }
    for(let k=0;k<7;k++) {
      const a=.151+k*.013;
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
    solid(g,board,0,-.105,metal(g,'#0a2636','#0b4b57','#032b3b'),'#283b44','#23454a','#6e9d94');
    // Thin dielectric and inner copper visible at the board edge.
    for(const z of [-.026,-.065]) line(g,[[-1.72,1.16,z],[1.72,1.16,z]],'#ac9471',.009);
    shape(g,lift(inset(-1.81,-1.10,3.62,2.20,.13),.002),null,'#76988a',.009);
    const cx=chipX,cy=chipY;
    const leaf=(route,width=.013)=>{
      const lifted=route.map(([x,y])=>[x,y,.007]);line(g,lifted,'#234c4f',width+.007);
      line(g,lifted,'#368b90',width);
    };
    // Fan-outs begin at the solder feet. Outer routing changes layers at plated vias.
    for(const sign of [-1,1]) {
      for(let i=0;i<12;i++) {
        const x=cx+(i-5.5)*.082, start=cy+sign*.595;
        const offset=(i-5.5)*.032, endX=x+offset;
        const y1=start+sign*(.045+.017*Math.abs(i-5.5));
        const y2=y1+sign*Math.abs(offset),endY=cy+sign*(.93+.035*(i%3));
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
      shape(g,lift(inset(1.52,y,.31,.070,.016),.011),'#ffbf76','#a0835e',.008);
      const end=1.28+(i%3)*.045;leaf([[1.52,y+.035],[end+.06,y+.035],[end,y+.095]]);
      hole(g,end,y+.095,.019,.009,'#18333a');
    }
    for(const [x,y] of [[-1.60,-.89],[-1.60,.89],[1.49,-.91],[1.49,.91]]) hole(g,x,y,.105,.008,'#0b1720');
    for(const [x,y] of [[-1.01,-.83],[-1.19,-.83],[-1.37,-.83],[-1.08,.78],[-1.27,.78],[.81,-.83],[1.04,-.83],[.76,.66],[1,.72],[1.18,.72]]) {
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
  }
  function wireBonds(g) {
    const cx=chipX,cy=chipY;
    const wire=(a,b)=>{
      shape(g,lift(rect(b[0]-.014,b[1]-.014,.028,.028),b[2]),'#ffd184');
      const p0=project(a),p1=project(b);
      const cp=project([mix(a[0],b[0],.52),mix(a[1],b[1],.52),.31]);
      g.beginPath();g.moveTo(...p0);g.quadraticCurveTo(...cp,...p1);
      g.strokeStyle='#e1b987';g.lineWidth=.006;g.stroke();
    };
    for(const sign of [-1,1]) {
      for(let i=0;i<12;i++) {
        const padIndex=[0,2,4,6,8,9,11,12,14,16,18,20][i];
        const x=cx+(-1.15+padIndex*.115)*chipScale;
        wire([x,cy+sign*.92*chipScale,chipZ+.022*chipScale],[cx+(i-5.5)*.082,cy+sign*.391,.181]);
      }
      for(let i=0;i<10;i++) {
        const padIndex=[0,1,3,4,5,7,8,9,11,12][i];
        const y=cy+(-.73+padIndex*.122)*chipScale;
        wire([cx+sign*1.30*chipScale,y,chipZ+.022*chipScale],[cx+sign*.525,cy+(i-4.5)*.082,.181]);
      }
    }
  }

  // Diamond cubic, in quarter-cell coordinates. Each nearest-neighbour bond
  // has a displacement of (±1, ±1, ±1). A sphere represents one lattice site.
  const basis=[[0,0,0],[0,2,2],[2,0,2],[2,2,0],[1,1,1],[1,3,3],[3,1,3],[3,3,1]];
  const atoms=[],bonds=[];
  for(let x=-2;x<=1;x++) for(let y=-2;y<=1;y++) for(let z=-2;z<=1;z++) {
    for(const [i,j,k] of basis) {
      const xyz=[4*x+i,4*y+j,4*z+k], r=Math.hypot(...xyz);
      if(r>5.5) continue;
      const atom={xyz,r,radius:r===0 ? .32 : r<2 ? .227 : .148};
      for(const other of atoms) {
        if(xyz.every((v,k)=>Math.abs(v-other.xyz[k])===1)) bonds.push([atom,other]);
      }
      atoms.push(atom);
    }
  }
  function atomArt(g) {
    const angle=-.20+.76*smooth(0,.160,position);
    const c=Math.cos(angle),s=Math.sin(angle),pitch=.23-.45*smooth(.035,.166,position);
    // Orbit the full 3D crystal. Only the central tetrahedron is in focus.
    const items=[];
    for(const atom of atoms) {
      const [x,y,z]=atom.xyz;
      const u=x*c+y*s,v=y*c-x*s;
      atom.p=[u,v*Math.sin(pitch)-z*Math.cos(pitch)];
      atom.depth=v*Math.cos(pitch)+z*Math.sin(pitch);
      items.push(atom);
    }
    for(const [a,b] of bonds) items.push({a,b,depth:(a.depth+b.depth)/2});
    // De-emphasize the extended lattice before drawing the selected bonds.
    const priority=item=>item.a ? (item.a.r===0 || item.b.r===0) : item.r<2;
    items.sort((a,b)=>priority(a)-priority(b) || a.depth-b.depth);
    g.save();
    const opacity=g.globalAlpha;
    for(const item of items) {
      if(item.a) {
        const {a,b}=item,focus=a.r===0 || b.r===0;
        const [x,y]=a.p,dx=b.p[0]-x,dy=b.p[1]-y,d=Math.hypot(dx,dy);
        if(d<.20) continue;
        const w=focus ? .044 : .023;
        const beam=g.createLinearGradient(x-w*dy/d,y+w*dx/d,x+w*dy/d,y-w*dx/d);
        beam.addColorStop(0,focus?'#367bbf':'#304572');
        beam.addColorStop(.38,focus?'#e3ffff':'#a1d9ff');
        beam.addColorStop(1,focus?'#5bc3ff':'#4f7baf');
        g.globalAlpha=opacity*(focus ? .98 : Math.max(.08,.34-.04*(a.r+b.r)/2));
        const t0=a.radius*.92/Math.sqrt(3), t1=1-b.radius*.92/Math.sqrt(3);
        shape(g,[[x+dx*t0,y+dy*t0],[x+dx*t1,y+dy*t1]],null,beam,w*2);
        continue;
      }
      const {p:[x,y],depth,r}=item,core=r===0,near=r<2;
      const radius=item.radius;
      g.globalAlpha=opacity*(near?1:Math.max(.06,.46-r*.058+depth*.024));
      const glow=g.createRadialGradient(x,y,0,x,y,radius*2.6);
      glow.addColorStop(0,core?'#ffc473ee':'#338dffcc');
      glow.addColorStop(1,core?'#fc973500':'#1787ff00');
      g.fillStyle=glow;g.fillRect(x-radius*3,y-radius*3,radius*6,radius*6);
      const sphere=g.createRadialGradient(x-radius*.31,y-radius*.44,0,x,y,radius);
      sphere.addColorStop(0,'#ffffff');
      sphere.addColorStop(.14,core?'#fff6df':'#d2f5ff');
      sphere.addColorStop(.35,core?'#ffbe75':'#76cdff');
      sphere.addColorStop(.78,core?'#91422d':'#173889');
      sphere.addColorStop(.90,core?'#cd6740':'#3374d4');
      sphere.addColorStop(1,core?'#ffe8ab':'#bceeff');
      g.beginPath();g.arc(x,y,radius,0,tau);g.fillStyle=sphere;g.fill();
    }
    g.restore();
  }

  // The camera stays registered to the chosen lattice site, upper nanosheet and cell.
  // Each cutaway expands its smaller features for legibility.
  const board={id:'pcb',label:'Board · wire-bonded package',origin:[0,0,0],unit:1,width:4.65,paint:pcb};
  function child(parent,id,label,position,unit,width,paint) {
    return {id,label,unit:parent.unit*unit,width,paint,
      origin:position.map((v,k)=>parent.origin[k]+v*parent.unit)};
  }
  const die=child(board,'chip','Die · logic and memory',[chipX,chipY,chipZ],chipScale,3.83,siliconDie);
  const cell=child(die,'cmos','CFET inverter',[cellX,cellY,chipFace+.54*cellScale],cellScale,3.19,inverter);
  const transistor=child(cell,'device','CFET · stacked nanosheets',[0,0,0],deviceScale,3.21,cfet);
  const atom=child(transistor,'atom','Silicon · four nearest neighbors',[-.55,.14,tier],.018,4.58,atomArt);
  const stages=[atom,transistor,cell,die,board];

  let width=0,height=0,dpr=1,position=0,visible=false,raf=0,previous=0;
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
  const duration=23000;
  let playing=!paused(),manualInput=null,lastText='';
  function render() {
    if(!width || !height) return;
    // Hold on each view long enough to see the channel and the two logic states.
    const raw=position*4,from=Math.min(3,Math.floor(raw)),t=smooth(.24,.80,raw-from);
    const level=from+t,nearest=Math.round(level),compact=width<570;
    high=manualInput ?? (position<.49 || position>.55);
    const angle=.31+.11*Math.sin(tau*position-.9)
      +.19*Math.sin(tau*(position-.26)*2.5)*(1-smooth(.40,.60,position));
    cos=Math.cos(angle);sin=Math.sin(angle);
    pitch=.245+.072*smooth(.22,.51,position)+.363*smooth(.56,.72,position);
    rise=Math.sqrt(1-pitch*pitch);
    const start=stages[from],end=stages[from+1];
    const w0=start.width*start.unit,w1=end.width*end.unit;
    const viewWidth=w0*(w1/w0)**t;
    const recenter=(viewWidth-w0)/(w1-w0);
    const eye=start.origin.map((v,k)=>mix(v,end.origin[k],recenter));
    const [eyeX,eyeY]=project(eye);
    const verticalFit=[1.36,1.15,1.50,1.37,1.41];
    const magnification=Math.min(width*.95,height*mix(verticalFit[from],verticalFit[from+1],t))/viewWidth;
    const x0=width*.5-eyeX*magnification,y0=height*(.48-.026*smooth(1.2,2,level)*(1-smooth(2,2.6,level)))-eyeY*magnification;
    screen.setTransform(dpr,0,0,dpr,0,0);
    screen.lineJoin='round';screen.lineCap='round';
    const background=screen.createRadialGradient(width*.5,height*.43,0,width*.5,height*.5,Math.max(width*.60,height*.77));
    background.addColorStop(0,'#1c3964');background.addColorStop(.54,'#0e1d3c');background.addColorStop(1,'#060e1e');
    screen.fillStyle=background;screen.fillRect(0,0,width,height);
    function layer(stage,opacity,paint=stage.paint) {
      if(opacity<=.001) return;
      const [u,v]=project(stage.origin),s=magnification*stage.unit;
      screen.save();screen.translate(x0+u*magnification,y0+v*magnification);
      screen.scale(s,s);screen.globalAlpha=opacity;
      paint(screen);
      screen.restore();
    }
    const showBoard=smooth(3.08,3.58,level),showCell=smooth(1.09,1.75,level)*(1-smooth(3,3.38,level));
    layer(board,showBoard);
    layer(die,smooth(2.13,2.56,level));
    layer(board,showBoard,wireBonds);
    layer(cell,showCell);
    layer(transistor,showCell,g=>wiring(g,false));
    layer(transistor,smooth(.27,.82,level)*(1-smooth(3,3.38,level)));
    layer(transistor,showCell,g=>wiring(g,true));
    layer(atom,1-smooth(.36,.82,level));

    const note=1-smooth(.012,.153,Math.abs(level-nearest));
    const stage=stages[nearest];
    const labels=[
      [[[0,0,0],'Si atom',.09,.47]],
      [[[0,0,.767],'Shared gate',.12,.11],
        [[.66,.20,tier],'nMOS',compact ? .945 : .92,compact ? .152 : .27,'#ffb79d'],
        [[.66,.20,-tier],'pMOS',compact ? .945 : .92,compact ? .853 : .76,'#9bd8ff']],
      [[[-1.80*deviceScale,0,tier*deviceScale],'GND',.085,.20,high?'#ffe4ad':null],
        [[-1.80*deviceScale,0,-tier*deviceScale],'VDD',.085,.84,high?null:'#96faff'],
        [[.85*deviceScale,-.25*deviceScale,1.043*deviceScale],high?'IN  1':'IN  0',.86,.11],
        [[1.80*deviceScale,0,0],high?'OUT  0':'OUT  1',.935,compact ? .805 : .68,high?'#ffe4ad':'#96faff']],
      [[[cellX,cellY,.036],'Logic cells',.085,.88],[[.88,-.36,.022],'Memory',.91,.1]],
      [[[chipX,chipY,chipZ],'Package',.085,.13],[[1.63,-.28,.012],'Edge contacts',.925,.85]]
    ];
    if(note>.05) {
      screen.save();screen.globalAlpha=note;
      screen.font=(compact?12:14)+'px ui-monospace, SFMono-Regular, Consolas, monospace';
      screen.textBaseline='middle';
      for(const [relative,title,fx,fy,ink] of labels[nearest]) {
        const [u,v]=project(relative.map((q,k)=>stage.origin[k]+q*stage.unit));
        const a=[x0+u*magnification,y0+v*magnification];
        if(stage===atom) a[0]-=stage.unit*magnification*.33;
        const side=fx<.5?1:-1;
        const x=fx*width,y=fy*height,lineEnd=x+side*(screen.measureText(title).width+7);
        const points=[a,[lineEnd+side*(compact?6:23),y],[lineEnd,y]];
        shape(screen,points,null,'#0b1b3588',2.8);
        shape(screen,points,null,'#bad9f1',1);
        screen.fillStyle=ink||'#ccf8ff';screen.beginPath();screen.arc(...a,2.3,0,tau);screen.fill();
        screen.textAlign=side===1?'left':'right';
        screen.lineWidth=4;screen.strokeStyle='#101e38';screen.strokeText(title,x,y);
        screen.fillText(title,x,y);
      }
      screen.restore();
    }
    const caption=stage===cell ? (high?'CFET inverter · 1\u00a0→\u00a00':'CFET inverter · 0\u00a0→\u00a01') : stage.label;
    if(lastText!==caption) {
      lastText=caption;figure.dataset.stage=stage.id;
      if(label) label.textContent=caption;
      if(slider) slider.setAttribute('aria-valuetext',caption);
    }
    if(slider) slider.value=String(Math.round(position*1000));
  }
  function paused() {
    return document.documentElement.dataset.motion==='paused' || (!document.documentElement.dataset.motion && reduce.matches);
  }
  function updateControls() {
    const inspecting=manualInput!==null;
    inspect.hidden=slider.hidden=replay.hidden=label.hidden=inspecting;
    gate.hidden=output.hidden=!inspecting;
    if(inspecting) {
      inputs.forEach(button=>button.setAttribute('aria-pressed',String((button.dataset.input==='1')===manualInput)));
      output.textContent=manualInput ? 'Output 0 · Upper nMOS on (GND)' : 'Output 1 · Lower pMOS on (VDD)';
    }
    resume.disabled=position>=1;
    resume.dataset.playing=String(playing);
    resume.title=resume.disabled ? 'Zoom complete' : playing ? 'Pause zoom' : 'Resume zoom';
    resume.setAttribute('aria-label',resume.title);
  }
  function frame(now) {
    raf=0;
    if(!visible || document.hidden || !playing || position>=1) {previous=0;return;}
    if(previous) position=Math.min(1,position+Math.min(100,now-previous)/duration);
    previous=now;render();
    if(position<1) raf=requestAnimationFrame(frame);
    else {playing=false;previous=0;updateControls();}
  }
  function refresh() {
    if(raf) cancelAnimationFrame(raf);
    raf=0;previous=0;
    if(visible && !document.hidden) {
      render();
      if(playing && position<1) raf=requestAnimationFrame(frame);
    }
  }
  new ResizeObserver(([entry])=>{
    width=entry.contentRect.width;height=entry.contentRect.height;
    dpr=Math.min(1.7,window.devicePixelRatio||1);
    canvas.width=Math.max(1,Math.round(width*dpr));canvas.height=Math.max(1,Math.round(height*dpr));refresh();
  }).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh();}).observe(canvas);
  function setPlayback(play,at=position) {
    position=at;
    playing=play && position<1;
    updateControls();
    refresh();
  }
  inspect.addEventListener('click',()=>{
    manualInput=false;
    setPlayback(false,.5);
    inputs[0].focus({preventScroll:true});
  });
  inputs.forEach(button=>button.addEventListener('click',()=>{
    manualInput=button.dataset.input==='1';
    updateControls();
    render();
  }));
  resume.addEventListener('click',()=>{
    manualInput=null;
    setPlayback(!playing);
  });
  slider.addEventListener('input',()=>setPlayback(false,clamp(Number(slider.value)/1000)));
  replay.addEventListener('click',()=>setPlayback(true,0));
  // Site play/pause takes over local playback, but never clears a held logic state.
  function syncMotion() {
    if(manualInput===null) setPlayback(!paused());
  }
  reduce.addEventListener('change',syncMotion);
  window.addEventListener('motionchange',syncMotion);
  document.addEventListener('visibilitychange',refresh);
  window.addEventListener('pageshow',refresh);
  updateControls();
})();
