// Street-facing details use the same projected building plots as the rest of Manhattan.
const gilseyId=265042587, deckerId=248773622, macysId=265302069, bankId=250266994, courthouseId=250373215;
const palettes={
  gilsey:['#c4c2b5','#f6edda','#aaa293','#454a47','#faf0dd'],
  mansard:['#484e50','#98988d','#373e43','#334042','#b8b4a4'],
  decker:['#c8aa86','#ead5b7','#977659','#453e39','#f5dec0'],
  granite:['#b6ab93','#d9cbb2','#8a806c','#454844','#e0ceb0'],
  courthouse:['#a3a8a0','#d4d2c4','#7d827a','#465c68','#ebe2c8'],
};
const stone=[.76,.71,.62,1],iron=[.84,.82,.75,1],slate=[.31,.34,.33,1];
const courtFloors={courtbase:3,courtwing:2,courtbody:7,courtcrown:4};
const tone=(color,scale)=>[...color.slice(0,3).map(c=>c*scale),1];

function frontage(building,edge) {
  const p=building.footprint,a=p[edge],b=p[(edge+1)%p.length];
  const dx=b.lateral-a.lateral,dz=b.progress-a.progress,span=Math.hypot(dx,dz);
  const sign=p.reduce((sum,v,i)=>{
    const next=p[(i+1)%p.length];
    return sum+v.lateral*next.progress-next.lateral*v.progress;
  },0)<0?-1:1;
  return {
    span,
    point:(u,height,depth=0,shift=0)=>({
      progress:a.progress+dz*u-dx/span*sign*depth,
      lateral:a.lateral+dx*u+dz/span*sign*depth+shift,height,
    }),
  };
}

function trim(building,edge,left,right,bottom,top,depth,color) {
  const {point}=frontage(building,edge);
  const a=point(left,top),b=point(right,top);
  const c=point(left,top,depth),d=point(right,top,depth);
  const e=point(left,bottom,depth),f=point(right,bottom,depth);
  return [
    {vertices:[a,b,d,c],color:tone(color,1.12)},
    {vertices:[c,d,f,e],color},
    {vertices:[e,f,point(right,bottom),point(left,bottom)],color:tone(color,.70)},
  ];
}

function skin(building,type,baySize) {
  return {...building,wallBands:{},wallGroups:building.footprint.map((_,i)=>i),
    wallMaterials:building.footprint.map((_,i)=>type+'-'+Math.max(1,Math.min(15,Math.round(frontage(building,i).span/baySize)))),
    squareExposure:true,catalogEligible:false};
}

function gilsey(building) {
  const b=skin({...building,height:1118},'gilsey',260);
  b.detailFaces=b.footprint.flatMap((_,i)=>
    [[229,251,15],[813,827,12],[1082,1124,37]].flatMap(([lo,hi,depth])=>trim(b,i,0,1,lo,hi,depth,iron)));
  const cx=b.footprint.reduce((sum,p)=>sum+p.lateral,0)/b.footprint.length;
  const cz=b.footprint.reduce((sum,p)=>sum+p.progress,0)/b.footprint.length;
  const roof=skin({...b,id:'gilsey-mansard',baseHeight:b.baseHeight+1420,height:76,detailFaces:[]},'mansard',260);
  // Lower eave keeps the white wall line. A second inset ring makes the mansard's
  // tall lower pitch legible above the dentiled cast-iron cornice.
  const upper=p=>({progress:cz+(p.progress-cz)*.84,lateral:cx+(p.lateral-cx)*.80});
  for(const [i,a] of b.footprint.entries()){
    const next=b.footprint[(i+1)%b.footprint.length];
    const add=(vertices,color)=>roof.detailFaces.push({vertices,color});
    const lo=-318,hi=0;
    add([{...a,height:lo},{...next,height:lo},{...upper(next),height:hi},{...upper(a),height:hi}],
      tone(slate,[.87,.92,1,1.1][i%4]));
    const {span,point}=frontage(b,i),bays=Math.max(1,Math.round(span/290));
    for(let k=0;k<bays;k++){
      const center=(k+.5)/bays,d=.225/bays;
      const p=(u,h,depth)=>point(center+u*d,h,depth);
      add([p(-1,-260,0),p(1,-260,0),p(1,-113,0),p(-1,-113,0)],iron);
      add([p(-.60,-237,2),p(.60,-237,2),p(.60,-138,2),p(-.60,-138,2)],[.18,.21,.21,1]);
      add([p(-.09,-237,4),p(.09,-237,4),p(.09,-138,4),p(-.09,-138,4)],iron);
      add([p(-1.25,-114,2),p(1.25,-114,2),p(0,-76,6)],tone(iron,.86));
      add([p(1,-260,0),p(1,-260,-22),p(1,-113,-70),p(1,-113,0)],tone(iron,.73));
    }
  }
  const {point}=frontage(b,4);
  const at=(u,h,depth=9)=>point(u,h,depth);
  const clock=(u,h,r,color,depth)=>{
    const ring=Array.from({length:16},(_,i)=>at(u+Math.cos(i*Math.PI/8)*r,h+Math.sin(i*Math.PI/8)*r*186,depth));
    for(let i=0;i<ring.length;i++)roof.detailFaces.push({vertices:[at(u,h,depth),ring[i],ring[(i+1)%ring.length]],color});
  };
  roof.detailFaces.push({vertices:[at(.12,-169),at(.87,-169),at(.83,53),at(.22,53)],color:iron});
  clock(.49,10,.285,[.41,.42,.37,1],11);
  clock(.49,10,.236,[.78,.78,.69,1],13);
  roof.detailFaces.push({vertices:[at(.47,9,15),at(.51,7,15),at(.61,34,15),at(.55,31,15)],color:slate},
    {vertices:[at(.47,10,15),at(.51,8,15),at(.39,-12,15)],color:slate});
  roof.footprint=roof.footprint.map(upper);
  return [b,roof];
}

function decker(building) {
  const b=skin(building,'decker',307);
  b.wallMaterials[1]='decker-3';
  b.detailFaces=[[219,235,15],[574,603,33],[1250,1260,15],[1825,1848,43],[2050,2085,41]]
    .flatMap(([lo,hi,depth])=>trim(b,1,.035,.965,lo,hi,depth,[.73,.57,.43,1]));
  return b;
}

function macys(building) {
  const edge=8;
  const faces=trim(building,edge,.02,.98,378,409,41,stone);
  for(const [left,right] of [[.14,.35],[.60,.82]]){
    faces.push(...trim(building,edge,left,right,217,250,113,[.18,.15,.13,1]));
    faces.push(...trim(building,edge,left+.01,right-.01,224,230,115,[.75,.53,.25,1]));
  }
  return {...building,detailFaces:faces};
}

function citizensBank(building) {
  const b=skin({...building,name:'Citizens Savings Bank',height:900},'granite',378);
  b.wallMaterials[2]='granite-3';
  b.wallMaterials[1]='granite-3';
  b.detailFaces=[1,2,3].flatMap(i=>[[80,93,12],[580,603,21],[824,881,39]]
    .flatMap(([lo,hi,depth])=>trim(b,i,.01,.99,lo,hi,depth,stone)));
  const points=b.footprint;
  const cx=(points[0].lateral+points[2].lateral)/2;
  const cz=(points[1].progress+points[3].progress)/2;
  const facets=16;
  const domeRing=(height,scale)=>Array.from({length:facets},(_,i)=>{
    const angle=(i+.5)*2*Math.PI/facets;
    return {progress:cz+320*scale*Math.cos(angle),lateral:cx+573*scale*Math.sin(angle),height};
  });
  const rings=[[900,1],[957,1],[1009,.96],[1091,.88],[1175,.71],[1248,.47],[1294,.08],[1301,0]]
    .map(([h,s])=>domeRing(h,s));
  for(let r=1;r<rings.length;r++)for(let i=0;i<facets;i++){
    const next=(i+1)%facets,angle=(i+1)*2*Math.PI/facets;
    b.detailFaces.push({vertices:[rings[r][i],rings[r][next],rings[r-1][next],rings[r-1][i]],
      color:tone(r===1?stone:[.57,.54,.48,1],.86+.14*Math.cos(angle-.65)+.06*r/rings.length-(i%2)*.03)});
  }
  return b;
}

function brooklynCourthouse(building) {
  const b=skin({...building,height:640},'courtbase',280);
  b.detailFaces=[0,9,10,11,12].flatMap(i=>trim(b,i,0,1,607,646,32,stone));
  const front=Math.min(...b.footprint.map(p=>p.lateral));
  const back=Math.max(...b.footprint.map(p=>p.lateral));
  const first=Math.min(...b.footprint.map(p=>p.progress));
  const last=Math.max(...b.footprint.map(p=>p.progress));
  const at=(x,s)=>({lateral:front+(back-front)*x,progress:first+(last-first)*s});
  const podium=[at(.10,.03),at(.91,.03),at(.91,.36),at(.11,.36)];
  const wing=skin({...b,id:'courthouse-north-wing',height:390,baseHeight:b.baseHeight+640,footprint:podium,detailFaces:[]},'courtwing',265);
  const tower=(id,style,bottom,top,left,right)=>skin({...b,id,baseHeight:b.baseHeight+bottom,height:top-bottom,
    footprint:[at(left,.43),at(right-.12,.43),at(right,.50),at(right,.85),at(right-.14,.94),
      at(left+.13,.94),at(left,.87)],detailFaces:[]},style,265);
  const body=tower('courthouse-tower','courtbody',640,2120,.08,.89);
  const crown=tower('courthouse-upper-tower','courtcrown',2120,3144,.135,.845);
  crown.detailFaces=crown.footprint.flatMap((_,i)=>trim(crown,i,0,1,993,1020,25,stone));
  return [b,wing,body,crown];
}

export function neighborhoodBuildings(buildings) {
  return buildings.flatMap(b=>{
    switch(b.osmId){
      case gilseyId: return gilsey(b);
      case deckerId: return [decker(b)];
      case macysId: return [macys(b)];
      case bankId: return [citizensBank(b)];
      case courthouseId: return brooklynCourthouse(b);
      default: return [b];
    }
  });
}

function arch(ctx,x,y,w,h,rise) {
  ctx.beginPath();
  ctx.moveTo(x,y+h);ctx.lineTo(x,y+rise);
  ctx.quadraticCurveTo(x+w*.5,y-rise*.8,x+w,y+rise);
  ctx.lineTo(x+w,y+h);ctx.closePath();
}

function facade(type,bays) {
  const canvas=document.createElement('canvas');
  const h=640,w=Math.max(144,Math.min(960,bays*101));
  canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d');
  const floors=courtFloors[type];
  const [wall,light,shadow,glass,edge]=palettes[floors?'courthouse':type];
  const paint=(color,...bounds)=>{ctx.fillStyle=color;ctx.fillRect(...bounds);};
  const rule=(y,n=3)=>{paint(shadow,0,y+n,w,4);paint(light,0,y,w,n);};
  const window=(x,y,ww,hh,curve=0)=>{
    const opening=(inset=0)=>{
      arch(ctx,x+inset,y+inset,ww-2*inset,hh-2*inset,curve);
    };
    opening();ctx.fillStyle=shadow;ctx.fill();
    opening(3);ctx.fillStyle=light;ctx.fill();
    opening(6);ctx.fillStyle=glass;ctx.fill();
    paint('#57625c',x+8,y+12,ww-16,Math.max(2,hh*.16));
    paint(shadow,x+ww*.48,y+curve+5,Math.max(1,ww*.04),Math.max(1,hh-curve-11));
    paint(shadow,x+6,y+hh*.58,ww-12,2);
    paint(light,x-3,y+hh-3,ww+6,4);
  };
  paint(wall,0,0,w,h);
  if(type==='mansard'){
    for(let y=0;y<h;y+=16){
      paint(shadow,0,y,w,3);
      for(let x=(y%32?0:9);x<w;x+=19)paint('#555c60',x,y+3,1,13);
    }
    rule(8,12);rule(535,14);
    return canvas;
  }
  if(floors){
    const dx=w/bays;
    const top=type==='courtcrown'?119:37,bottom=type==='courtbase'?609:603;
    for(let i=0;i<bays;i++){
      const x=i*dx;
      paint(light,x,0,dx*.23,h);
      paint(shadow,x+dx*.23,0,dx*.046,h);
      paint(glass,x+dx*.274,top,dx*.65,bottom-top);
      paint('#65818c',x+dx*.36,top,dx*.19,bottom-top);
      paint(wall,x+dx*.59,top,2,bottom-top);
      for(let j=1;j<floors;j++)paint(shadow,x+dx*.27,top+j*(bottom-top)/floors,dx*.66,10);
    }
    rule(top-13,8);rule(bottom-4,9);
    return canvas;
  }
  if(type==='granite'){
    for(let y=2;y<h;y+=21)paint(shadow,0,y,w,y>500?3:1);
    for(const x of [.035,.185,.815,.965]){
      paint(light,w*x-7,140,10,389);
      paint(shadow,w*x+3,140,3,389);
    }
    for(const x of [.21,.50,.79])window(w*x-11,50,22,49,3);
    for(const y of [16,111,138,500,530,611])rule(y,y===111?12:4);
    window(w*.26,189,w*.48,314,89);
    // The tall divided window ends above a small street-height doorway.
    paint(shadow,w*.23,507,w*.54,22);
    for(let x=w*.24;x<w*.77;x+=9)paint(light,x,507,3,19);
    paint('#373833',w*.43,549,w*.14,91);
    paint(light,w*.413,540,w*.174,9);
    for(const x of [.11,.81])window(w*x,563,w*.08,54,3);
    ctx.font='13px Georgia';ctx.textAlign='center';ctx.fillStyle='#554e40';
    ctx.fillText('CITIZENS SAVINGS BANK',w*.5,166,w*.82);
    return canvas;
  }
  const rows=type==='gilsey'?[32,134,243,347,452]:[34,104,160,218,274,331,388,449];
  const dx=w/bays;
  for(let i=0;i<bays;i++){
    const x=i*dx;
    paint(shadow,x,0,Math.max(2,dx*.041),h);
    paint(edge,x+Math.max(2,dx*.041),0,Math.max(3,dx*.056),h);
    for(const [j,y] of rows.entries()){
      const archHeight=type==='decker'?(j%3===0||i===1&&j===6?17:5):(j<2?15:9);
      const height=type==='gilsey'?(j===0?68:78):i===1&&j===6?49:43;
      const left=x+dx*(type==='decker'?.13:.16),ww=dx*(type==='decker'?.74:.68);
      paint(light,left-5,y-9,ww+10,4);
      window(left,y,ww,height,archHeight);
      if(type==='gilsey')paint(shadow,x+dx*.91,y+1,dx*.05,height);
      if(type==='decker'&&j%3===0)for(let k=0;k<5;k++)paint(light,left+k*ww/5,y+height+5,2,8);
    }
    const colors=type==='gilsey'?['#41453d','#684733','#233835']:['#533c30','#4b493c','#56403a'];
    paint(colors[(i*7)%3],x+dx*.11,544,dx*.78,96);
    paint(glass,x+dx*.17,563,dx*.66,77);
    paint(light,x+dx*.47,563,2,77);
    paint('#686f62',x+dx*.19,569,dx*.59,19);
  }
  const bands=type==='gilsey'?[14,116,223,331,435,532]:[10,91,203,373,516];
  for(const y of bands){
    rule(y,type==='gilsey'?7:4);
    for(let x=3;x<w;x+=12)paint(shadow,x,y+6,4,5);
  }
  return canvas;
}

export function neighborhoodBuildingImages(renderer,buildings) {
  const materials=new Set(buildings.flatMap(b=>b.wallMaterials).filter(m=>{
    const type=m?.split('-')[0];
    return type in palettes||type in courtFloors;
  }));
  return Object.fromEntries([...materials].map(key=>{
    const [type,bays]=key.split('-');
    const canvas=facade(type,Number(bays)),texture=renderer.texture(canvas);
    renderer.setTextureDetail(texture,0,true);
    return [key,{texture,width:canvas.width,height:canvas.height}];
  }));
}
