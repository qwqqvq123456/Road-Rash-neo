// Architectural additions use local coordinates of the projected OSM plots.
// A station is 256 horizontal units. Surveyed NYC heights use 40 units/m.
const brass=[.88,.65,.32,1],iron=[.16,.19,.22,1],ivory=[.95,.91,.81,1],concrete=[.67,.65,.59,1];
const shade=(c,f)=>[c[0]*f,c[1]*f,c[2]*f,1];
const point=(p,x,z)=>({lateral:p.lateral+x,progress:p.progress+z});
const mix=(a,b,t)=>point(a,(b.lateral-a.lateral)*t,(b.progress-a.progress)*t);
const edge=(b,i)=>{
  const p=b.footprint,a=p[i],q=p[(i+1)%p.length];
  const sign=Math.sign(p.reduce((n,c,j)=>{
    const d=p[(j+1)%p.length];return n+c.lateral*d.progress-c.progress*d.lateral;
  },0));
  const x=q.lateral-a.lateral,z=q.progress-a.progress,d=Math.hypot(x,z);
  return (u,out=0)=>point(mix(a,q,u),sign*z*out/d,-sign*x*out/d);
};
function surface(b,points,color){
  (b.detailFaces??=[]).push({vertices:points.map(([p,height])=>({...p,height})),color});
}
function band(b,a,d,lo,hi,c){
  surface(b,[[a,lo],[d,lo],[d,hi],[a,hi]],c);
}
function spindle(b,p,levels,count=10){
  const ring=(n,r)=>point(p,r*Math.cos(n*2*Math.PI/count),r*Math.sin(n*2*Math.PI/count));
  for(let k=1;k<levels.length;k++){
    const [lo,r]=levels[k-1],[hi,s,c]=levels[k];
    for(let n=0;n<count;n++){
      surface(b,[[ring(n,r),lo],[ring(n+1,r),lo],[ring(n+1,s),hi],[ring(n,s),hi]],
        shade(c,.78+.23*Math.cos((n+.4)*2*Math.PI/count)));
    }
  }
}
function part(b,id,ring,base,top,skin,bay,rows){
  return {id:b.id+'-'+id,footprint:ring,baseHeight:b.baseHeight+base,height:top-base,
    roadRoute:b.roadRoute,distant:true,wallMaterials:ring.map(()=>skin),
    wallGroups:ring.map((_,i)=>i),...(bay?{facadeRepeat:{bay,rows}}:{})};
}
function clad(b,skin,bay,rows){
  return {...b,wallMaterials:b.footprint.map(()=>skin),facadeRepeat:{bay,rows},catalogEligible:false};
}
// Lettering needs a full, left-to-right UV range on each shop frontage.
// Reserve continuous repeating UVs for the unlettered upper floors.
function shopBase(b,height,skin,edges,secondary){
  return {...b,height,catalogEligible:false,wallGroups:b.footprint.map((_,i)=>i),
    wallMaterials:b.footprint.map((_,i)=>edges.includes(i)?skin:secondary)};
}
function inset(b,id,center,width,lo,hi,skin,bays){
  return part(b,id,b.footprint.map(p=>mix(center,p,width)),lo,hi,skin,bays,Math.max(1,Math.round((hi-lo)/560)));
}

// Tuckahoe marble, raised portico, six Ionic columns and the copper cupola.
// The entrance looks up the plaza, oblique to the race along Court Street.
function boroughHall(source){
  const b=clad({...source,height:790},'bk-marble',720,1),p=b.footprint;
  const a=p[24],d=p[18],run=Math.hypot(d.lateral-a.lateral,d.progress-a.progress);
  // Project the stairs from the outermost point of the existing entrance.
  const nx=(d.progress-a.progress)/run,nz=-(d.lateral-a.lateral)/run;
  const lip=Math.max(...p.slice(18,25).map(q=>(q.lateral-a.lateral)*nx+(q.progress-a.progress)*nz));
  const at=(u,out)=>point(mix(a,d,u),nx*(lip+out),nz*(lip+out));
  const face=(half,out,lo,hi,c)=>band(b,at(.5-half,out),at(.5+half,out),lo,hi,c);
  // Recessed doors and marble lintel across the deep portico.
  face(.32,3,0,782,shade(ivory,.81));
  for(let j=0;j<5;j++){
    const u=.28+.11*j;
    band(b,at(u-.035,6),at(u+.035,6),128,436,iron);
    band(b,at(u-.034,8),at(u+.034,8),354,360,brass);
    band(b,at(u-.002,8),at(u+.002,8),128,355,brass);
    band(b,at(u-.041,9),at(u+.041,9),436,459,ivory);
    band(b,at(u-.027,7),at(u+.027,7),526,643,shade(iron,1.75));
  }
  const stairs=10;
  for(let i=0;i<stairs;i++){
    const l=345-i*24,h=13*(i+1);
    face(.32,l,h-13,h,concrete);
    surface(b,[[at(.18,l),h],[at(.82,l),h],[at(.82,l-24),h],[at(.18,l-24),h]],ivory);
  }
  face(.32,129,0,133,concrete);
  for(let j=0;j<6;j++){
    const q=at(.225+.11*j,86);
    spindle(b,q,[[120,46],[170,46,ivory],[180,35,concrete],[657,30,ivory],[677,48,concrete],[706,48,ivory]],8);
  }
  face(.321,151,697,784,ivory);face(.331,159,784,808,concrete);
  const apex=at(.5,154);
  surface(b,[[at(.17,154),808],[at(.83,154),808],[apex,967],[apex,967]],ivory);
  for(const u of [.16,.84])surface(b,[[at(u,160),801],[at(u,160),829],[apex,996],[apex,962]],concrete);
  const center=mix(p[0],p[16],.52);
  const copper=[.32,.54,.50,1];
  spindle(b,center,[[782,211],[867,211,concrete],[894,179,ivory],[1100,163,copper],[1121,184,ivory],
    [1140,158,copper],[1288,147,ivory],[1304,159,copper],[1384,119,copper],[1446,48,copper],
    [1480,30,brass],[1560,18,brass],[1592,31,brass],[1620,5,brass]],8);
  return [b];
}

function brooklynTower(source){
  // The map object describes only the podium. Fit the interlocking
  // bronze shafts on its deeper half. The highest crown reaches 1,066 ft.
  const b=clad(source,'bk-bronze',602,3),p=b.footprint;
  const center=mix(p[1],p[9],.41);
  const shaft=(id,x,z,r,base,top,skin)=>{
    const ring=Array.from({length:6},(_,i)=>point(center,x+r*Math.cos(i*Math.PI/3),z+r*Math.sin(i*Math.PI/3)));
    return {...part(b,id,ring,base,top,skin,645,Math.round((top-base)/590)),skyline:true};
  };
  return [b,shaft('south',-345,-276,723,b.height,10650,'bk-bronze'),
    shaft('east',241,211,805,b.height,12710,'bk-bronze'),
    shaft('north',-362,438,466,b.height,11720,'bk-bronze'),
    shaft('crown',241,211,700,12710,12997,'bk-crown')];
}

function brooklyn(b){
  const p=b.footprint;
  switch(b.osmId){
    case 241846064:return boroughHall(b);
    // Two narrow street kiosks in front of the plaza have generic apartment heights.
    case 1263118148:case 1263118149:return [clad({...b,height:137},'bk-kiosk',220,1)];
    case 1229206093:return brooklynTower(b);
    case 700018143:{
      const base=shopBase(b,480,'bk-library',[1,2],'bk-clinton');
      return [base,inset(b,'limestone',mix(p[0],p[4],.55),.98,480,b.height,'bk-clinton',813)];
    }
    case 241833135:{
      const center=mix(p[3],p[5],.48);
      return [clad({...b,height:1690},'bk-court',772,3),
        inset(b,'shaft',center,.83,1690,4180,'bk-court',703),
        inset(b,'setback',center,.63,4180,5100,'bk-court',695),
        inset(b,'lantern',center,.43,5100,b.height,'bk-crown',490)];
    }
    case 241839667:return [clad(b,'bk-terracotta',762,4)];
    case 245113449:return [clad(b,'bk-court',820,5)];
    case 250373213:{
      const wall=clad(b,'bk-memorial',1500,1);
      const at=edge(wall,1);
      for(let k=0;k<4;k++)band(wall,at(0,110-21*k),at(1,110-21*k),k*11,(k+1)*11,k%2?concrete:ivory);
      return [wall];
    }
    case 248156367:return [shopBase(b,b.height,'bk-juniors',[7,8],'bk-terracotta')];
    case 248156352:case 248156322:case 700241901:case 248165688:
      return [{...b,facadeStyle:'curtain'}];
    case 241821289:case 245113554:case 241839730:return [{...b,facadeStyle:'limestone'}];
  }
  // Keep the continuous small brick shopfronts along Atlantic and Dean.
  const s=p[0].progress/256;
  if(s>=2661&&s<2916&&b.stories<=6)return [{...b,facadeStyle:b.osmId%4?'brick':'brownstone'}];
  return [b];
}

function timesTower(source){
  const b={...source,detailFaces:[...(source.detailFaces??[])]},at=edge(b,3);
  const center=at(.52,-149),roof=b.height;
  // Faceted crystal globe and a pair of mast uprights at the apex of the wedge.
  spindle(b,center,[[roof-182,27],[roof+65,27,iron],[roof+87,16,ivory],[roof+1695,15,iron]],6);
  const top=roof+1566,r=91;
  const levels=Array.from({length:9},(_,j)=>[top-r*Math.cos(j*Math.PI/8),r*Math.sin(j*Math.PI/8),
    [[1,.82,.53,1],[.67,.86,1,1],[1,.96,.92,1]][j%3]]);
  spindle(b,center,levels);
  for(const [h,d,c] of [[roof-435,63,iron],[roof-421,68,ivory],[roof-388,61,[.51,.75,.86,1]]]){
    band(b,at(-.035,d),at(1.035,d),h,h+18,c);
  }
  return [b];
}

function marquee(b,i,id,start,end,base,height,depth){
  const at=edge(b,i),ring=[at(start,depth),at(end,depth),at(end,3),at(start,3)];
  const sign=part(b,id,ring,base,base+height,'bway-'+id);
  sign.wallMaterials=['bway-'+id,'bway-end','bway-end','bway-end'];
  surface(sign,ring.map(p=>[p,0]),[.38,.24,.11,1]);
  for(const y of [0,height-6])band(sign,at(start,depth+2),at(end,depth+2),y,y+6,brass);
  return sign;
}
// Recessed window bays beneath the LED cabinets. Keep the existing screens
// and stop the canopies well short of the kerb on the return leg.
function arcade(b,i,height,style){
  const at=edge(b,i),r=[at(.005,20),at(.995,20),at(.995,2),at(.005,2)];
  const shop=part(b,'store-'+i,r,0,height,'bway-shop-'+style,540,1);
  for(const [y,c] of [[height-13,iron],[height-7,brass]]){
    band(shop,at(0,25),at(1,25),y,y+6,c);
  }
  return shop;
}
function theatreBlade(b){
  const at=edge(b,19),ring=[at(.88,10),at(.88,250),at(.90,250),at(.90,10)];
  const blade=part(b,'theatre-blade',ring,336,1061,'bway-blade');
  blade.wallMaterials=['bway-blade','bway-end','bway-blade','bway-end'];
  surface(blade,ring.map(p=>[p,0]),iron);
  for(const h of [5,710])band(blade,at(.88,253),at(.90,253),h,h+9,brass);
  return blade;
}
export function districtBuildings(b){
  switch(b.id){
    case 'return-266170615':return [b,arcade(b,2,175,0)];
    case 'return-266170624':return [b,arcade(b,0,194,1)];
    case 'return-266170843':return [b,arcade(b,1,218,0)];
    case 'return-266170628':return [b,arcade(b,2,185,1)];
    case 'return-266170839':return [b,arcade(b,2,187,1),arcade(b,3,187,1)];
    case '266170839':return [b,arcade(b,3,187,1)];
  }
  if(b.id.startsWith('loop-brooklyn-'))return brooklyn(b);
  switch(b.id.replace(/^return-/,'')){
    case 'one-times-square':return timesTower(b);
    case '137716320':return [b,arcade(b,6,233,0),marquee(b,6,'broadway',.035,.96,1005,141,61)];
    case '163629929':return [b,marquee(b,b.id.startsWith('return-')?3:2,'studio',.03,.95,349,117,64)];
    case '157835453':return [b,marquee(b,19,'minskoff',.06,.92,210,116,113),theatreBlade(b)];
    case '266149362':return [b,marquee(b,2,'corner',.02,.98,212,82,80)];
    case 'duffy-base':return [b,marquee(b,0,'square',.02,.98,0,101,40)];
  }
  return [b];
}

export function districtImages(renderer){
  const images={};
  const create=(id,w,h,draw,repeat=false)=>{
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    const g=canvas.getContext('2d');
    const box=(x,y,dx,dy,color)=>{g.fillStyle=color;g.fillRect(x,y,dx,dy);};
    draw(g,box);
    const texture=renderer.texture(canvas);
    renderer.setTextureDetail(texture,0,true);
    if(repeat){
      const gl=renderer.gl;
      gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
    }
    images[id]={texture,width:w,height:h};
  };
  const lettering=(g,text,x,y,size,w,color,font='Arial')=>{
    g.fillStyle=color;g.font='bold '+size+'px '+font;
    g.textAlign='center';g.textBaseline='middle';g.fillText(text,x,y,w);
  };
  for(const [id,cols,rows,wall,lip,trim,pier] of [
    ['kiosk',2,1,'#263732','#549676','#152820',9],
    ['clinton',5,4,'#d6cebf','#eee7d7','#866847',15],
    ['marble',4,3,'#d6d1c7','#fff4e2','#a7a296',26],
    ['terracotta',5,4,'#ad684a','#ffcf9e','#633d31',17],
    ['court',6,4,'#b3a68f','#d9ccb3','#665548',17],
    ['bronze',9,4,'#192430','#b58760','#624836',6],
    ['crown',9,1,'#283543','#e6ae60','#896244',8],
    ['library',5,1,'#c8bd9f','#eee0c6','#8e6b42',8],
    ['juniors',4,1,'#d36636','#f9b960','#a22814',10],
    ['memorial',4,1,'#c1bcb2','#ddd7c6','#9f9a91',34]
  ])create('bk-'+id,512,384,(g,box)=>{
    const w=512/cols,h=384/rows,glass=g.createLinearGradient(0,0,120,384);
    for(const [t,c] of [[0,'#718594'],[.34,'#243347'],[.5,'#495764'],[1,'#16222e']])glass.addColorStop(t,c);
    box(0,0,512,384,wall);
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const x=i*w,y=j*h,metal=id==='bronze'||id==='crown';
      const pad=pier*.5,a=y+(metal?3:11),b=y+h-(metal?1:12),l=x+pad,r=x+w-pad;
      box(x,y,1,h,trim);box(x+1,y,3,h,lip);
      if(id==='memorial'){
        for(let k=0;k<12;k++)box(x,y+k*32,w,1,trim);
        continue;
      }
      box(l-3,a-3,w-pier+6,b-a+7,trim);box(l,a,w-pier,b-a,glass);
      box(l,a,r-l,6,'#131a2299');
      if((i*7+j*13)%11===2)box(l+1,a+6,r-l-2,(b-a)*.52,'#e4c19a77');
      box(x+w/2-1,a,2,b-a,trim);box(l,a+(b-a)*.39,r-l,3,trim);
      if(metal){
        box(x+4,y,2,h,'#f0cc96');box(x+6,y,4,h,'#322822');
      }else{
        box(l-5,b+3,r-l+10,5,lip);box(l-5,b+8,r-l+10,3,'#4b3e3355');
        if(id==='marble'||id==='terracotta'){
          box(l-6,a-9,r-l+12,5,lip);box(l-2,a-4,r-l+4,2,'#42392e88');
        }
      }
    }
    if(id==='kiosk'){
      box(0,0,512,90,'#163c33');box(0,8,512,10,'#b0ccb5');
      box(0,64,512,17,'#e5ecc9');box(0,330,512,54,'#243531');
    }
    if(id==='juniors'||id==='library'){
      box(0,15,512,113,id==='juniors'?'#8b2617':'#1d2a2d');
      lettering(g,id==='juniors'?"Junior’s":"BROOKLYN PUBLIC LIBRARY",256,72,80,482,'#ffe1aa','Georgia');
      if(id==='juniors')for(let i=0;i<32;i++)box(i*16,128,16,56,i%2?'#f48639':'#faf1d6');
    }
  },true);
  for(const style of [0,1])create('bway-shop-'+style,512,256,(g,box)=>{
    const neon=style?'#ffc78a':'#63deec',trim=style?'#905239':'#466070';
    box(0,0,512,256,'#191823');
    const glass=g.createLinearGradient(0,43,50,240);
    for(const [v,c] of [[0,'#1c212b'],[.36,style?'#c18c62':'#456588'],[1,'#291e2c']])glass.addColorStop(v,c);
    box(0,34,512,203,glass);
    for(let k=0;k<8;k++){
      const x=64*k;
      box(x+9,42,48,4,'#fff0cc');
      box(x+15,48,33,6,neon);
      for(let j=0;j<4;j++){
        box(x+9,108+26*j,49,3,neon);
        for(let a=0;a<4;a++)box(x+11+11*a,91+26*j,8,16,['#f2c287','#173450','#b24748'][(j+k+a)%3]);
      }
      box(x,32,5,208,'#192231');box(x+5,32,2,208,trim);
      box(x+10,31,10,202,'#bbebff24');
    }
    box(0,22,512,6,neon);box(0,235,512,6,trim);
    for(const x of [197,256]){
      box(x,72,59,171,trim);box(x+4,77,51,160,'#1a2236d9');
      box(x===197?245:264,148,4,43,'#ffeda8');
    }
  },true);
  create('bway-blade',256,1024,(g,box)=>{
    box(0,0,256,1024,'#251222');box(7,8,242,1008,'#e9bb60');
    box(12,13,232,998,'#580e22');box(32,42,192,940,'#230f23');
    g.shadowColor='#ff962b';g.shadowBlur=14;
    for(let i=0;i<8;i++)lettering(g,'MINSKOFF'[i],128,125+i*111,111,166,'#fff2be','Georgia');
    g.shadowBlur=6;
    for(let y=31;y<1010;y+=24)for(const x of [22,234])box(x-5,y-5,10,10,'#fff8ca');
  });
  for(const [id,title,bg,fg] of [
    ['broadway','1540   BROADWAY      ✦      TIMES  SQUARE      ✦      NEW  YORK','#091527','#83e9ff'],
    ['studio','GOOD MORNING AMERICA     •     TIMES SQUARE STUDIOS','#102f6a','#ffdd34'],
    ['minskoff','★    M I N S K O F F     T H E A T R E    ★','#250f22','#fff2b6'],
    ['corner','B R O A D W A Y','#351922','#fff0d5'],
    ['square','T I M E S    S Q U A R E','#aa1b25','#fffaf3'],
    ['end','✦','#2a1117','#ffda8a']
  ])create('bway-'+id,1024,128,(g,box)=>{
    box(0,0,1024,128,bg);
    for(let x=5;x<1024;x+=12)for(const y of [10,118]){
      box(x-4,y-5,11,11,'#ffbf5055');box(x-2,y-3,6,6,'#fff5bc');
    }
    g.shadowBlur=11;g.shadowColor=fg;
    lettering(g,title,512,67,72,990,fg);g.shadowBlur=0;
    for(let y=18;y<114;y+=4)box(0,y,1024,1,'#1309183a');
  });
  return images;
}
