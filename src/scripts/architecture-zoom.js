(() => {
  'use strict';

  const figure = document.getElementById('architecture-figure');
  const canvas = document.getElementById('architecture-zoom');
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
    // Memory banks and local routing channels.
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
    // Seal ring at the die edge. The die connects through hybrid-bond pads underneath, not wire bonds.
    for(const r of [0,.022]) shape(g,lift(inset(-1.39+r,-1.00+r,2.78-2*r,2.00-2*r,.045),.017),null,r?'#8f8a7c':'#c9ae84',.008);
    // This cut window is exactly the registered child cell's floor area.
    shape(g,lift(inset(cellX-1.23*cellScale,cellY-1.10*cellScale,2.46*cellScale,2.20*cellScale,.005),chipFace),'#476577','#d6b47f',.007);
  }
  // Chiplet package, after current AMD and Intel parts. The logic die above and an I/O die are
  // hybrid-bonded onto one base die. It sits on a silicon interposer between four HBM stacks.
  // Micro-bumps join the interposer to the organic substrate; solder balls under the substrate
  // meet the board, which is not shown. Thicknesses are exaggerated.
  const baseTop=chipZ-.12*chipScale, interposerTop=.08, bumpTop=.018;
  const interposer=inset(-1.42,-.58,2.86,1.08,.03);
  const baseDie=inset(-.70,-.42,1.42,.76,.02);
  const hbmSites={back:[[.90,-.43],[.90,-.01]],front:[[-1.30,-.43],[-1.30,-.01]]};
  function hbmStack(g,[x,y]) {
    // Eight DRAM dies on a base die, joined by through-silicon vias.
    const outline=inset(x,y,.42,.36,.012), layers=9, step=(chipZ-bumpTop-.062)/layers;
    for(let k=0;k<layers;k++) {
      const z0=interposerTop+k*step, top=k===layers-1;
      solid(g,outline,z0+step,z0,top?metal(g,'#26354b','#5f7595','#223046'):'#3a4c66',
        k%2?'#465a77':'#34465f',k%2?'#566c8b':'#3f526e',top?'#9fb4cf':'#6f84a2');
    }
    const z=chipZ+.001;
    shape(g,lift(inset(x+.035,y+.035,.35,.29,.01),z),null,'#7d93b3',.005);
    for(let i=0;i<4;i++) line(g,[[x+.07+i*.093,y+.07,z],[x+.07+i*.093,y+.29,z]],'#51698c',.006);
  }
  function ioDie(g) {
    const x=.30,y=chipY-1.04*chipScale,w=.36,h=2.08*chipScale;
    solid(g,inset(x,y,w,h,.012),chipZ,baseTop,metal(g,'#132a4c','#2a5590','#162c50'),'#263143','#45536a','#a9b9cb');
    const z=chipZ+.001;
    // SerDes lanes on the outer edge and the fabric that reaches the logic die.
    for(let i=0;i<9;i++) shape(g,lift(rect(x+w-.075,y+.04+i*.064,.05,.04),z),'#4d7db3','#86b6e2',.003);
    for(let i=0;i<4;i++) for(let j=0;j<6;j++)
      shape(g,lift(rect(x+.025+i*.062,y+.05+j*.09,.048,.07),z),(i+j)%3?'#2c5385':'#3a659c');
    for(let k=0;k<6;k++) line(g,[[x+.01,y+.08+k*.09,z],[x+.27,y+.08+k*.09,z]],'#7fb2d6',.004);
  }
  function capacitor(g,x,y) {
    // A die-side decoupling capacitor with two metal terminals.
    solid(g,rect(x-.035,y-.06,.07,.12),.05,0,'#9a8b74','#6f6353','#7d705f','#b9a98f');
    for(const k of [-1,1]) solid(g,rect(x-.036,y+k*.045-.016,.072,.032),.054,0,'#cfd4cd','#8d9491','#a0aca8','#c7ccc3');
  }
  function chipletPackage(g) {
    const substrate=inset(-1.87,-1.16,3.74,2.32,.06);
    // Solder balls peek out under the two near edges.
    const ball=(x,y)=>{
      const [u,v]=project([x,y,-.128]);
      g.beginPath();g.arc(u,v,.034,0,tau);g.fillStyle='#b9c2cb';g.fill();
      g.strokeStyle='#59636e';g.lineWidth=.004;g.stroke();
    };
    for(let i=0;i<29;i++) ball(-1.76+i*.126,1.125);
    for(let i=0;i<18;i++) ball(-1.85,-1.05+i*.126);
    solid(g,substrate,0,-.105,metal(g,'#123338','#1d5156','#0f2c32'),'#22393e','#294a4f','#5e8e88');
    // Build-up layers of the substrate, seen at its edge.
    for(const z of [-.028,-.056,-.084]) line(g,[[-1.80,1.16,z],[1.80,1.16,z]],'#a48f6c',.006);
    shape(g,lift(inset(-1.80,-1.09,3.60,2.18,.05),.002),null,'#6f9890',.007);
    for(let i=0;i<13;i++) capacitor(g,-1.22+i*.205,-.86);
    for(let i=0;i<5;i++) capacitor(g,1.66,-.62+i*.27);
    for(let i=0;i<5;i++) capacitor(g,-1.66,-.62+i*.27);
    for(let i=0;i<13;i++) capacitor(g,-1.22+i*.205,.80);
    // Micro-bumps under the near edges of the interposer.
    for(let i=0;i<46;i++) shape(g,lift(rect(-1.38+i*.061,.47,.024,.024),.009),'#d8c6a0');
    for(let i=0;i<17;i++) shape(g,lift(rect(-1.41,-.55+i*.061,.024,.024),.009),'#d8c6a0');
    solid(g,interposer,interposerTop,bumpTop,metal(g,'#2a3b55','#5a7396','#2a3a54'),'#2b3b52','#34465f','#94a8c2');
    // Wide, short links between each HBM stack and the base die.
    for(const [x,y] of [...hbmSites.back,...hbmSites.front]) {
      const from=x>0 ? x : x+.42, to=x>0 ? .72 : -.70;
      for(let k=0;k<7;k++) line(g,[[from,y+.04+k*.047,interposerTop+.001],[to,y+.04+k*.047,interposerTop+.001]],'#c9a56f',.005);
    }
    for(const site of hbmSites.back) hbmStack(g,site);
    solid(g,baseDie,baseTop,interposerTop+.012,metal(g,'#1c3150','#41648f','#1d3252'),'#26364d','#31445f','#a3b8d0');
    ioDie(g);
  }
  // Drawn after the logic die, because these stacks stand in front of it.
  function packageFront(g) {
    for(const site of hbmSites.front) hbmStack(g,site);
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
  const chipPackage={id:'package',label:'Chiplet package',origin:[0,0,0],unit:1,width:4.65,paint:chipletPackage};
  function child(parent,id,label,position,unit,width,paint) {
    return {id,label,unit:parent.unit*unit,width,paint,
      origin:position.map((v,k)=>parent.origin[k]+v*parent.unit)};
  }
  const die=child(chipPackage,'chip','Die · logic and memory',[chipX,chipY,chipZ],chipScale,3.83,siliconDie);
  const cell=child(die,'cmos','CFET inverter',[cellX,cellY,chipFace+.54*cellScale],cellScale,3.19,inverter);
  const transistor=child(cell,'device','CFET · stacked nanosheets',[0,0,0],deviceScale,3.21,cfet);
  const atom=child(transistor,'atom','Silicon · four nearest neighbors',[-.55,.14,tier],.018,4.58,atomArt);
  const stages=[atom,transistor,cell,die,chipPackage];

  // The zoom loops on its own: hold on the atom, pull back to the package, hold, zoom back in.
  // With reduced motion it rests on the CFET.
  const duration=23000,holdIn=1500,holdOut=3000,cycle=holdIn+duration+holdOut+duration,still=.25;
  function positionAt(t) {
    t%=cycle;
    if(t<holdIn) return 0;
    t-=holdIn;
    if(t<duration) return t/duration;
    t-=duration;
    if(t<holdOut) return 1;
    return 1-(t-holdOut)/duration;
  }
  let width=0,height=0,dpr=1,clock=0,position=0,visible=false,raf=0,previous=0;
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
  function render() {
    if(!width || !height) return;
    // Hold on each view long enough to see the channel and the two logic states.
    const raw=position*4,from=Math.min(3,Math.floor(raw)),t=smooth(.24,.80,raw-from);
    const level=from+t;
    high=position<.49 || position>.55;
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
    const showPackage=smooth(3.08,3.58,level),showCell=smooth(1.09,1.75,level)*(1-smooth(3,3.38,level));
    layer(chipPackage,showPackage);
    layer(die,smooth(2.13,2.56,level));
    layer(chipPackage,showPackage,packageFront);
    layer(cell,showCell);
    layer(transistor,showCell,g=>wiring(g,false));
    layer(transistor,smooth(.27,.82,level)*(1-smooth(3,3.38,level)));
    layer(transistor,showCell,g=>wiring(g,true));
    layer(atom,1-smooth(.36,.82,level));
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
    if(!visible || document.hidden || paused()) {previous=0;return;}
    if(previous) clock+=Math.min(100,now-previous);
    previous=now;position=positionAt(clock);render();
    raf=requestAnimationFrame(frame);
  }
  function refresh() {
    if(raf) cancelAnimationFrame(raf);
    raf=0;previous=0;
    if(paused() && !clock) position=still;
    if(visible && !document.hidden) {
      if(!paused() && !clock) position=0;
      render();
      if(!paused()) raf=requestAnimationFrame(frame);
    }
  }
  new ResizeObserver(([entry])=>{
    width=entry.contentRect.width;height=entry.contentRect.height;
    dpr=Math.min(1.7,window.devicePixelRatio||1);
    canvas.width=Math.max(1,Math.round(width*dpr));canvas.height=Math.max(1,Math.round(height*dpr));refresh();
  }).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh();}).observe(canvas);
  reduce.addEventListener('change',refresh);document.addEventListener('visibilitychange',refresh);
  window.addEventListener('pageshow',refresh);
  updateControls();
})();
