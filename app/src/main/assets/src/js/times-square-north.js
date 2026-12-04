// Street-facing massing and screen cassettes, shared by the race and the north view.
const colors={ink:[.077,.097,.117,1],edge:[.20,.24,.26,1],steel:[.33,.37,.39,1]};
const materials={
  'duffy-ink':'#161e25','duffy-metal':'#353e44','duffy-dusk':'#263c4e','duffy-limestone':'#b1aa96',
};
const roles={
  'duffy-summit':['cobalt','travel'], 'duffy-travel':['travel','cinema'],
  'duffy-middle':['cinema','green'], 'duffy-soda':['scarlet','ice'],
  'duffy-credit':['credit','vanilla'], 'duffy-base':['lime','violet'],
  'duffy-broadway-tall':['gold','travel'], 'duffy-broadway-low':['cyan','green'],
  'duffy-seventh-tall':['teal','vanilla'], 'duffy-seventh-low':['violet','lime'],
  'north-star-top':['vanilla','watch'], 'north-star-low':['cyan','green'],
  'duffys-duo':['violet','lime'], 'duffys-duo-side':['cyan','violet'],
  'digital-stack-mini':['cyan','scarlet'], 'w-hotel-theatre':['gold','violet'],
  'tsx-plaza-screen':['cinema','ice'], 'tsx-hotel-mark':['tsx','tsx'],
  'marquis-retail-led':['ice','scarlet'], 'astor-street-led':['gold','cinema'],
  'equity-ribbon':['cyan','gold'], 'bowtie-parapet':['auto','green'],
  'marriott-screen':['marquis','auto'], 'edition-times-screen':['ice','vanilla'],
  '1540-broadway-screen':['theatre-wide','cyan'], 'imiller-corner-led':['green','theatre-wide'],
  'tsx-palace-screen':['cinema','ice'], 'tsx-crown-screen':['tsx-wide','violet'],
  '1530-mcd-led':['ice','auto'], '1530-old-navy-screen':['lime','scarlet'],
  '1530-gap-screen':['auto','teal'], 'ae-broadway-led':['violet','lime'],
  'w42-wax-portrait':['green','violet'], 'w42-wax-return':['violet','green'],
  'w42-regal-curved':['cinema','cyan'], 'w42-regal-ribbon':['auto','ice'],
  'w42-theatre-poster':['gold','cinema'], 'w42-amc-banner':['violet','ice'],
  'w42-regal-blade':['regal','regal'], 'w42-wax-blade':['wax','wax'],
};

const mix=(a,b,t)=>({progress:a.progress+(b.progress-a.progress)*t,lateral:a.lateral+(b.lateral-a.lateral)*t});

function tier(b,id,ring,low,high,material) {
  return {...b,id,footprint:ring,baseHeight:b.baseHeight+low,height:high-low,
    wallMaterials:ring.map(()=>material),wallGroups:ring.map((_,i)=>i),
    detailFaces:[],wallBands:{},plotSide:0,skyline:true,squareExposure:true,
    roofOffsets:undefined,facadeRepeat:undefined};
}

function frontage(b,edge) {
  const ring=b.footprint,a=ring[edge],v=ring[(edge+1)%ring.length];
  const dz=v.progress-a.progress,dx=v.lateral-a.lateral,len=Math.hypot(dz,dx);
  const sign=Math.sign(ring.reduce((sum,p,i)=>{
    const q=ring[(i+1)%ring.length];
    return sum+p.lateral*q.progress-q.lateral*p.progress;
  },0));
  return (u,depth)=>{
    const p=mix(a,v,u);
    const point={progress:p.progress-sign*dx/len*depth,lateral:p.lateral+sign*dz/len*depth};
    if(a.geo&&v.geo){
      const gx=v.geo[0]-a.geo[0],gz=v.geo[1]-a.geo[1],span=Math.hypot(gx,gz),out=depth*.019;
      point.geo=[a.geo[0]+gx*u+sign*gz/span*out,a.geo[1]+gz*u-sign*gx/span*out];
    }
    return point;
  };
}

function casing(b,id,position,left,right,bottom,top,thickness=33) {
  const glass=[position(left,2),position(right,2),position(right,-thickness),position(left,-thickness)];
  const screen=tier(b,id,glass,bottom,top,'duffy-ink');
  screen.wallBands[0]=[{material:id,bottom:9,top:top-bottom-9,span:[.013,.987]}];
  screen.detailFaces.push({vertices:glass.map(p=>({...p,height:0})),color:colors.ink},
    {vertices:glass.map(p=>({...p,height:top-bottom})),color:colors.edge});
  return screen;
}

function taperedRoof(b,plan) {
  const ring=[plan[0],plan[1],plan[2],plan[3]];
  const slope=tier(b,'two-times-sloped-roof',ring,3650,4100,'duffy-metal');
  slope.roofOffsets=[-304,65,-45,-315];
  const point=(samples,lateral)=>({progress:b.footprint[6].progress+samples*256,lateral});
  const apex=[point(-2.8,-1715),point(-3.3,-1260),point(-6.0,-1380)];
  const tower=tier(b,'two-times-roof-spire',apex,3990,6820,'duffy-dusk');
  const height=tower.height;
  tower.wallBands=Object.fromEntries(apex.map((_,i)=>[i,[{opening:true,bottom:0,top:height}]]));
  const center=apex.reduce((out,p)=>({progress:out.progress+p.progress/3,lateral:out.lateral+p.lateral/3}),{progress:0,lateral:0});
  const cap=apex.map(p=>mix(center,p,.14));
  for(let i=0;i<3;i++){
    const j=(i+1)%3;
    const at=(p,h)=>({...p,height:h});
    tower.detailFaces.push({vertices:[at(apex[i],0),at(apex[j],0),at(cap[j],height),at(cap[i],height)],
      color:[colors.steel,colors.edge,[.24,.28,.30,1]][i]});
    for(let y=135;y<height-42;y+=101){
      const t=y/height,u=(y+8)/height;
      tower.detailFaces.push({vertices:[at(mix(apex[i],cap[i],t),y),at(mix(apex[j],cap[j],t),y),
        at(mix(apex[j],cap[j],u),y+8),at(mix(apex[i],cap[i],u),y+8)],color:[.42,.46,.48,1]});
    }
  }
  const needle=tier(b,'two-times-spire-finial',cap.map(p=>mix(center,p,.22)),6820,7020,'duffy-metal');
  return [slope,tower,needle];
}

function renaissance(b) {
  const [a,c,d,e]=b.footprint;
  const corePlan=[a,c,d,e];
  const hotel={...b,height:3650,skyline:true,wallBands:{...b.wallBands}};
  hotel.wallBands[2]=b.wallBands[2].map(v=>({...v,top:Math.min(v.top,3650)}));
  hotel.wallBands[3]=b.wallBands[3].map(v=>({...v,top:Math.min(v.top,3650)}));
  hotel.wallMaterials=b.footprint.map(()=> 'duffy-blue-glass');
  hotel.facadeRepeat={bay:674,rows:7.1};
  // The sign faces W 47th across the red steps. Three cassettes are offset in
  // depth, and the top display is detached from the rest of the stack.
  const face=(t,depth)=>({progress:Math.round(a.progress+440+t*60+depth),
    lateral:-1990+t*930});
  const levels=[
    ['duffy-base',-.055,1.055,204,487,32],
    ['duffy-credit',-.015,1.015,514,783,30],
    ['duffy-soda',0,1,809,1948,99],
    ['duffy-middle',.012,.988,2077,2997,71],
    ['duffy-travel',.027,.973,3101,4110,79],
    ['duffy-summit',.053,.947,4394,5075,101],
    ['duffy-broadway-tall',1.03,1.47,1393,2993,-137],
    ['duffy-broadway-low',1.04,1.44,616,1346,-114],
    ['duffy-seventh-tall',-.51,-.045,1423,2880,-112],
    ['duffy-seventh-low',-.48,-.045,652,1370,-82],
  ];
  const panels=levels.map(([id,l,r,lo,hi,offset])=>
    casing(b,id,(u,d)=>face(u,d+offset),l,r,lo,hi,66));
  const frame=tier(b,'two-times-steel-grillage',
    [face(-.02,20),face(1.02,20),face(1.02,-102),face(-.02,-102)],790,4374,'duffy-ink');
  const cap=tier(b,'summit-supports',[face(.07,82),face(.93,82),face(.93,-86),face(.07,-86)],4100,4410,'duffy-metal');
  cap.wallBands=Object.fromEntries(cap.footprint.map((_,i)=>[i,[{opening:true,bottom:0,top:310}]]));
  const at=(u,y,d=82)=>({...face(u,d),height:y});
  for(const u of [.073,.28,.55,.89]){
    cap.detailFaces.push({vertices:[at(u,0),at(u+.026,0),at(u+.026,310),at(u,310)],color:colors.steel},
      {vertices:[at(u,8),at(u+.018,8),at(u+.19,286),at(u+.171,286)],color:colors.edge});
  }
  for(const y of [24,94,204,299])
    cap.detailFaces.push({vertices:[at(.071,y),at(.91,y),at(.91,y+11),at(.071,y+11)],color:colors.steel});
  return [hotel,...taperedRoof(b,corePlan),frame,cap,...panels];
}

function parapet(b,id,edge,left,right,lo,hi,depth) {
  const position=frontage(b,edge);
  if(id==='north-star-top'||id==='w42-regal-curved'){
    const front=Array.from({length:10},(_,i)=>{
      const t=i/9;
      return position(left+(right-left)*t,depth+43*Math.sin(t*Math.PI));
    });
    const back=[position(right,depth-37),position(left,depth-37)];
    const screen=tier(b,id,[...front,...back],lo,hi,'duffy-ink');
    for(let i=0;i<9;i++)screen.wallBands[i]=[{
      material:id,bottom:9,top:hi-lo-9,photoSpan:[i/9,(i+1)/9],
    }];
    for(const height of [0,hi-lo])screen.detailFaces.push({
      vertices:[...front,...back].map(p=>({...p,height})),color:colors.edge,
    });
    return screen;
  }
  return casing(b,id,(u,d)=>position(u,d+depth),left,right,lo,hi);
}

const surrounding={
  '266149306':[['duffys-duo-side',3,.01,.92,304,927,28]],
  '266149370':[['w-hotel-theatre',1,.19,.99,1332,3210,24],['w-hotel-theatre',5,.10,.53,1348,2770,18]],
  '266170795':[['north-star-top',2,.015,.53,1198,2468,37],['north-star-low',1,.12,.96,434,1020,24]],
  '266170615':[['tsx-plaza-screen',2,.065,.80,229,291,26],['tsx-hotel-mark',2,.56,.92,2110,2770,12]],
  '266170843':[['digital-stack-mini',1,.15,.98,1297,1710,16],['equity-ribbon',2,.06,.91,398,513,17]],
  '163474780':[['marquis-retail-led',7,.09,.86,340,641,27]],
  '157835453':[['astor-street-led',19,.18,.73,1091,1568,38]],
  '266170839':[['bowtie-parapet',3,.085,.94,1090,1294,19]],
};

function northernNeighbors(b) {
  // 1600 Broadway's podium occupies the OSM plot; the surveyed source omitted
  // the condo tower above that separately mapped, low building part.
  if(b.id==='266151930'){
    const p=b.footprint,upper=p.map((a,i)=>mix(a,p[(i+2)%4],.09));
    const main=tier(b,'1600-broadway-tower',upper,600,4360,'duffy-blue-glass');
    main.facadeRepeat={bay:595,rows:6.1};
    const crown=tier(b,'1600-broadway-crown',upper.map((a,i)=>mix(a,upper[(i+2)%4],.10)),4360,4540,'duffy-metal');
    return [b, main,crown];
  }
  return [b];
}

function plotReferencePoint(data,geo,[first,last]) {
  const n=data.parkApproach?.route.length??0;
  let nearest=Infinity,projection=null;
  for(let i=n+first;i<n+last;i++){
    const [x,z]=data.route[i],[a,b]=data.route[i+1],dx=a-x,dz=b-z;
    const d=dx*dx+dz*dz;if(!d)continue;
    const px=geo[0]-x,pz=geo[1]-z,t=Math.max(0,Math.min(1,(px*dx+pz*dz)/d));
    const length=Math.hypot(px-dx*t,pz-dz*t);
    if(length>=nearest)continue;
    nearest=length;
    projection={geo,progress:(i+t)*256,lateral:(px*dz-pz*dx)/Math.sqrt(d)*256/data.metresPerSample};
  }
  return projection;
}

function referenceBlock(data,id,name,polygon,height,shade,range) {
  const footprint=polygon.map(p=>plotReferencePoint(data,p,range));
  return {id,name,footprint,height,baseHeight:20,landmarkFacade:true,facadeStyle:shade[0],catalogEligible:false,
    stories:Math.max(3,Math.round(height/151)),elevation:shade,referenceGeography:true,
    wallBands:{},wallGroups:footprint.map((_,i)=>i),wallMaterials:footprint.map((_,i)=>'plot-'+id+'-'+i),
    squareExposure:true,skyline:true,distant:true};
}

function surveyedFrontage(b) {
  const streetPerp=([x,z])=>Math.abs(z+266.58+(x+35.35)*.557);
  let score=Infinity,side=0;
  for(const [i,p] of b.footprint.entries()){
    const a=p.geo,b2=b.footprint[(i+1)%b.footprint.length].geo,span=Math.hypot(b2[0]-a[0],b2[1]-a[1]);
    if(span<7)continue;
    const rank=(streetPerp(a)+streetPerp(b2))*.5+16/span;
    if(rank<score){side=i;score=rank;}
  }
  return side;
}

function west42Buildings(data) {
  // Address points 234 and 247 W 42nd select the wax museum and cinema plots.
  // Nearby volumes are from the same archived set of NYC building outlines.
  const profiles={
    266143358:['Madame Tussauds, 234 W 42 St',['theatre',197,17,37,3],[
      ['w42-wax-portrait',.02,.50,247,1308,45],['w42-wax-return',.53,.975,339,1012,23],
      ['w42-wax-blade',.525,.565,1029,2210,11]]],
    266034071:['Regal, 247 W 42 St',['theatre',204,14,29,3],[
      ['w42-regal-curved',.08,.94,795,1512,51],['w42-regal-ribbon',.12,.96,441,778,19],
      ['w42-regal-blade',.83,.947,1515,1890,39]]],
    266034046:['Times Square Theater',['limestone',39,15,49,3],[['w42-theatre-poster',.14,.81,217,650,43]]],
    266143298:['AMC Empire 25',['artdeco',32,12,54,3],[['w42-amc-banner',.345,.64,345,840,27]]],
    266034074:['Todd Haimes Theatre annex',['brick',24,17,34,3],[]],
    266034054:['W 42 St theatre block',['curtain',204,12,38,3],[]],
    266143345:['W 42 St southern hotel massing',['curtain',205,18,47,4],[]],
  };
  return data.buildings.flatMap(s=>{
    if(!Object.hasOwn(profiles,s.id))return [];
    const [name,shade,media]=profiles[s.id],b=referenceBlock(data,'west-42-'+s.id,name,s.polygon,s.height*41,shade,[143,239]);
    const edge=surveyedFrontage(b);
    const displays=media.map(([id,l,r,lo,hi,d])=>parapet(b,id,edge,l,r,lo,hi,d));
    return [b,...displays];
  });
}

function skylineNorth(data) {
  const plaza=data.buildings.find(a=>a.id===137874157);
  const office=referenceBlock(data,'1633-broadway-north','Paramount Plaza, 1633 Broadway',plaza.polygon,plaza.height*46,
    ['curtain',203,14,54,4],[15,67]);
  const westFace=office.footprint.reduce((range,a,i)=>{
    const b=office.footprint[(i+1)%office.footprint.length];
    const length=Math.hypot(b.progress-a.progress,b.lateral-a.lateral);
    return length>range[0]?[length,i]:range;
  },[0,0])[1];
  office.wallBands[westFace]=[{bottom:office.height-230,top:office.height-28,material:'north-allianz'}];
  const park=data.parkApproach?.buildings?.find(a=>a[0]===1090180);
  if(!park)return [office];
  const [,x,z,w,d,h]=park;
  const [ux,uz]=data.parkApproach.grid;
  const tierPlan=(width,depth,offset=0)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>
    [x+ux*(a*width/2+offset)-uz*b*depth/2,z+uz*(a*width/2+offset)+ux*b*depth/2]);
  const tower=[
    [0,.18,w,d,0],[.18,.65,w*.64,d*.59,0],[.65,.89,w*.54,d*.53,6],[.89,1,w*.43,d*.47,9],
  ].map(([lo,hi,width,depth,offset],i)=>{
    const b=referenceBlock(data,'central-park-north-'+i,'Central Park Tower',tierPlan(width,depth,offset),h*(hi-lo)*46,
      ['fins',205,21,70,3],[-128,-38]);
    return {...b,baseHeight:20+h*lo*46,referenceOnly:true,wallMaterials:b.footprint.map(()=>'duffy-silver-glass'),
      facadeRepeat:{bay:390,rows:Math.max(6,Math.round((hi-lo)*16))}};
  });
  return [office,...tower];
}

export function northSquareArchitecture(buildings,data) {
  const changed=buildings.flatMap(b=>{
    if(b.id==='266149351')return renaissance(b);
    const mounts=surrounding[b.id]??[];
    const source=b.id==='266149306'?{...b,wallBands:{...b.wallBands,0:b.wallBands[0].map(
      p=>p.material==='1557-broadway-led'?{...p,material:'duffys-duo'}:p)}}:b;
    return [...northernNeighbors(source),...mounts.filter(([,edge])=>edge<b.footprint.length)
      .map(row=>{
        const screen=parapet(b,...row);
        return row[0]==='w-hotel-theatre'&&row[1]===5?{...screen,id:'w-hotel-theatre-return'}:screen;
      })];
  });
  return [...changed,...west42Buildings(data),...skylineNorth(data)];
}

const adSpecs={
  cobalt:[540,515,null,'#087bc7','#f5feff','THE CITY|KEEPS|MOVING'],
  travel:[576,700,'travel','#13121b','#fff1c9','AFTER DARK'],
  cinema:[576,745,'cinema','#0b1422','#e6eeff','NIGHT SHIFT'],
  scarlet:[540,825,'scarlet','#dd1d31','#fff2db','CHERRY|ON ICE'],
  ice:[602,690,'ice','#dfaaa9','#fff7f9','CLOSE UP'],
  credit:[664,200,null,'#fff5e5','#282c35','LONG ISLAND CITY AFTER FIVE'],
  lime:[748,432,'toy','#7dce2f','#203843','GOOD MOOD'],
  gold:[435,906,'gold','#e8aa12','#52250c','GOLDEN|HOUR'],
  cyan:[520,632,'cyan','#05a6e3','#f4f9ff','STAY|CURIOUS'],
  green:[540,733,'green','#154735','#ffd263','WILD|AT HEART'],
  teal:[460,800,null,'#115666','#f6d7a3','THE LONG|WAY HOME'],
  violet:[720,576,'portrait','#3d2375','#f6e9ff','VIOLET|SEASON'],
  vanilla:[720,608,'kitchen','#e3a966','#fff7df','ROOM|TO BREATHE'],
  watch:[720,566,'watch','#d6b88d','#231b19','STILL|IN TIME'],
  tsx:[470,620,null,'#12131b','#f4f4fc','T S X'],
  'tsx-wide':[900,592,'portrait','#1c1532','#f3e9fa','IN FOCUS'],
  auto:[944,473,'auto','#ce327e','#fff6fb','AFTER HOURS'],
  marquis:[1152,360,'cinema','#162567','#edf1ff','THE NEXT SCENE'],
  'theatre-wide':[1000,477,'gold','#e8aa12','#4c190c','LIGHTS UP'],
  regal:[320,560,null,'#191824','#ffad50','R|E|G|A|L'],
  wax:[240,680,null,'#171921','#ead747','MADAME|TUSSAUDS'],
};

const artNames=['portrait','watch','scarlet','ice','gold','cyan','travel','green','cinema','toy','kitchen','auto'];

export async function northSquareMedia(renderer) {
  const art=Object.fromEntries(await Promise.all(artNames.map(async key=>
    [key,await renderer.imageLoader.load('/public/assets/nyc-square112/'+key+'.webp?v=1.12')])));
  const texture=(w,h,paint)=>{
    const c=document.createElement('canvas');c.width=w;c.height=h;
    paint(c.getContext('2d'));
    const texture=renderer.texture(c);
    renderer.setTextureDetail(texture,0,true);
    return {texture,width:w,height:h,motion:0};
  };
  const artwork=Object.fromEntries(Object.entries(adSpecs).map(([key,[w,h,image,bg,ink,text]])=>
    [key,texture(w,h,g=>{
      g.fillStyle=bg;g.fillRect(0,0,w,h);
      if(image){
        const source=art[image],s=Math.max(w/source.width,h/source.height);
        g.drawImage(source,(w-source.width*s)*.5,(h-source.height*s)*.5,source.width*s,source.height*s);
        const grad=g.createLinearGradient(0,0,0,h*.40);
        grad.addColorStop(0,bg);grad.addColorStop(1,bg+'00');
        g.fillStyle=grad;g.fillRect(0,0,w,h*.40);
      }
      if(key==='tsx'){
        g.strokeStyle='#504a59';g.lineWidth=1.5;
        for(let i=0;i<24;i++){
          g.beginPath();g.moveTo(i*w/24,0);g.bezierCurveTo(i*w/24+160,h*.33,i*w/24-110,h*.71,i*w/24+31,h);g.stroke();
        }
      }
      if(key==='cobalt'||key==='teal'){
        g.fillStyle=key==='cobalt'?'#27d9ff':'#23889b';
        g.beginPath();g.arc(w*.82,h*.82,h*.16,0,Math.PI*2);g.fill();
      }
      const lines=text.split('|'),size=Math.round(Math.min(h*.126,w/(Math.max(...lines.map(s=>s.length))*.64)));
      g.fillStyle=ink;g.textAlign=key==='credit'||key==='tsx'?'center':'left';
      g.font=(key==='green'?'italic 700 ':'900 ')+size+'px '+(key==='green'?'Georgia':'Arial');
      const x=g.textAlign==='center'?w*.5:w*.078,y=key==='credit'||key==='tsx'?h*.62:h*.188;
      lines.forEach((line,i)=>g.fillText(line,x,y+i*size*.94,w*.85));
      if(key==='credit')return;
      g.fillStyle='#1119261a';
      for(let y=1;y<h;y+=5)g.fillRect(0,y,w,1);
    })]));
  const skin=Object.fromEntries(Object.entries(materials).map(([id,color])=>
    [id,texture(4,4,g=>{g.fillStyle=color;g.fillRect(0,0,4,4);})]));
  skin['duffy-blue-glass']=texture(240,256,g=>{
    g.fillStyle='#2a465c';g.fillRect(0,0,240,256);
    for(let y=0;y<256;y+=64)for(let x=0;x<240;x+=48){
      const i=(x/48+y/64*3)%5;
      const shade=['#477085','#43657b','#354c63','#55788b','#34566d'][i];
      g.fillStyle=shade;g.fillRect(x+3,y+2,42,49);
      const gradient=g.createLinearGradient(x,y,x+22,y+54);
      gradient.addColorStop(0,'#acc4c649');gradient.addColorStop(1,'#0e283a5a');
      g.fillStyle=gradient;g.fillRect(x+3,y+2,42,49);
      g.fillStyle='#7791a0';g.fillRect(x+2,y,2,53);
      g.fillStyle='#22323f';g.fillRect(x,y+51,48,13);
    }
  });
  renderer.gl.texParameteri(renderer.gl.TEXTURE_2D,renderer.gl.TEXTURE_WRAP_S,renderer.gl.MIRRORED_REPEAT);
  renderer.gl.texParameteri(renderer.gl.TEXTURE_2D,renderer.gl.TEXTURE_WRAP_T,renderer.gl.MIRRORED_REPEAT);
  skin['duffy-silver-glass']=texture(196,256,g=>{
    g.fillStyle='#869fbb';g.fillRect(0,0,196,256);
    for(let x=0;x<196;x+=28){
      g.fillStyle=x%56?'#bacedc':'#6c879f';g.fillRect(x,0,26,256);
      g.fillStyle='#d4e1e8';g.fillRect(x,0,2,256);
    }
    g.fillStyle='#556c87';for(let y=18;y<256;y+=25)g.fillRect(0,y,196,1);
  });
  renderer.gl.texParameteri(renderer.gl.TEXTURE_2D,renderer.gl.TEXTURE_WRAP_S,renderer.gl.MIRRORED_REPEAT);
  renderer.gl.texParameteri(renderer.gl.TEXTURE_2D,renderer.gl.TEXTURE_WRAP_T,renderer.gl.MIRRORED_REPEAT);
  skin['north-allianz']=texture(512,132,g=>{
    g.fillStyle='#d4dce0';g.fillRect(0,0,512,132);
    g.fillStyle='#2172a6';g.font='700 68px Arial';g.textAlign='center';g.fillText('Allianz',256,93,444);
  });
  return {skin,artwork};
}

export function northSquareCampaign(material,tick,art) {
  const programs=roles[material];
  if(!programs||!art)return null;
  const phase=material.length%5*73,hold=1220+(material.length%9)*110;
  return art[programs[Math.floor((tick+phase)/hold)%2]];
}
