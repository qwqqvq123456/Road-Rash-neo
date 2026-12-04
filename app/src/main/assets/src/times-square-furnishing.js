import {drawStreetLight} from './nyc-lighting.js?v=1.07';

const metal=[.46,.49,.49,1],graphite=[.15,.19,.22,1],brushed=[.62,.65,.64,1];
const tint=(color,f)=>[...color.slice(0,3).map(v=>Math.min(v*f,1)),color[3]];
const white=[1,1,1,1];

export function squareReferenceFixtures(data) {
  const n=data.parkApproach?.route.length??0,route=data.routeSet.variants[0];
  const avenue=data.timesNorthAvenue;
  const fixtures=[];
  const clear=(s,x,radius)=>{
    const i=Math.floor(s),fork=data.timesSquareFork,gap=fork.gapBySample[i]??0,branch=data.routeSet.variants[1];
    const lanes=[[route.surface[i*6],route.surface[i*6+1]]];
    if(i>=fork.startSample&&i<fork.endSample)lanes.push([branch.surface[i*6]+gap,branch.surface[i*6+1]+gap]);
    const center=avenue?.centers[i-avenue.first];
    if(center!=null)lanes.push([center-355,center+355]);
    return lanes.every(([a,b])=>x+radius<a-9||x-radius>b+9);
  };
  const place=(station,lateral,fixture,radius)=> {
    const s=n+station;
    if(!clear(s,lateral,radius))return;
    fixtures.push({id:`square-reference-${fixture}-${station}-${lateral}`,kind:'square-reference',fixture,
      progress:Math.round(s*256),lateral:lateral*256,height:21*256,roadRoute:route,plaza:true,
      depthPerMetre:256/data.metresPerSample,side:lateral>=0?1:-1,radius});
  };
  place(120.2,-662,'equipment-mast',21);
  place(115.75,-749,'fluted-planter',72);
  place(122.15,-712,'fluted-planter',69);
  place(125.1,722,'fluted-planter',76);
  place(115,-685,'link',41);
  place(124.5,-664,'walknyc',49);
  place(119.7,617,'bus-stop',20);
  place(128.6,780,'link',41);
  place(131.6,718,'walknyc',49);
  place(145.2,710,'menu',44);
  place(155.9,850,'cart',70);
  place(159.6,-678,'cart',70);
  place(164.7,615,'recruiting-rail',65);
  place(185.9,2040,'bus-stop',20);
  for(const [s,x] of [[108.3,586],[114.1,591],[119.7,-568],[125.6,580],[134.4,615],
    [145.3,621],[154.1,892],[163.6,-575],[170.7,1110],[188.8,2092]]){
    for(let j=0;j<5;j++)place(s+j*.33,x,'bollard',12);
  }
  return fixtures;
}

const fixtureMeshes=new Map();

function buildFixtureMesh(fixture){
  const vertices=[],faces=[],indices=new Map();
  const quad=(local,color,label)=>{
    const corners=local.map(([x,y,z])=>{
      const key=[x,y,z].join(',');
      if(!indices.has(key)){
        indices.set(key,vertices.length);
        vertices.push([Math.round(x*91.4*256),Math.round(y*91.4*256),z]);
      }
      return indices.get(key);
    });
    faces.push({corners,color,label});
  };
  const box=(x,z,w,d,y,h,color)=>{
    const ring=e=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[x+a*w/2,e,z+b*d/2]);
    const low=ring(y),high=ring(y+h);
    quad(high,tint(color,1.24));
    for(let i=0;i<4;i++){
      const k=(i+1)%4;
      quad([high[i],high[k],low[k],low[i]],tint(color,[.89,1.04,.78,.95][i]));
    }
  };
  const ring=(x,z,y,r,count)=>Array.from({length:count},(_,i)=>{
    const a=(i+.5)*2*Math.PI/count;
    return [x+Math.cos(a)*r,y,z+Math.sin(a)*r];
  });
  const shell=(x,z,profile,color,count=10,cap=false)=>{
    let lower=ring(x,z,...profile[0],count);
    for(const [y,r] of profile.slice(1)){
      const upper=ring(x,z,y,r,count);
      for(let i=0;i<count;i++){
        const j=(i+1)%count;
        quad([upper[i],upper[j],lower[j],lower[i]],tint(color,.77+.26*Math.cos((i-5)*Math.PI/count)+i%3*.062));
      }
      lower=upper;
    }
    if(cap){
      const center=[x,profile.at(-1)[0],z];
      for(let i=0;i<count;i+=2)quad([center,lower[i],lower[(i+1)%count],lower[(i+2)%count]],tint(color,1.19));
    }
  };
  const sign=(width,z,bottom,top,image)=>{
    if(!image)return;
    quad([[-width,top,z],[width,top,z],[width,bottom,z],[-width,bottom,z]],white,image);
  };
  switch(fixture) {
    case 'stone-bench':
      box(0,0,.77,2.55,0,.42,[.40,.41,.42,1]);
      box(0,0,.86,2.66,.42,.07,[.49,.49,.49,1]);
      break;
    case 'bollard':
      shell(0,0,[[0,.126],[.07,.116],[.11,.092],[.78,.091],[.84,.083],[.86,.060]],brushed,8,true);
      break;
    case 'fluted-planter':{
      const flutes=[[0,.37],[.07,.39],[.14,.42],[.22,.48],[.315,.55],[.41,.60],[.51,.65],[.58,.68]];
      const profile=flutes.flatMap(([y,r],i)=>i>0&&i<flutes.length-1?[[y-.013,r-.018],[y,r+.017],[y+.025,r]]:[[y,r]]);
      profile.push([.69,.68],[.69,.56],[.615,.55]);
      shell(0,0,profile,[.62,.59,.51,1],12);
      shell(0,0,[[.59,.55],[.615,.55]],[.25,.22,.16,1],10,true);
      for(const [i,[x,z]] of [[0,0],[.25,.20],[-.22,.22],[-.28,-.13],[.23,-.23]].entries()){
        shell(x,z,[[.61,.06],[.78,.19],[.96+i%3*.095,.09],[1.08+i%3*.11,.012]],
          i%2?[.23,.37,.16,1]:[.31,.43,.20,1],6);
      }
      break;
    }
    case 'equipment-mast':{
      box(-.13,0,.55,.39,5.27,.73,[.42,.46,.46,1]);
      box(.16,0,.41,.32,6.49,.52,[.78,.79,.74,1]);
      box(0,.19,.37,.26,3.42,.75,[.61,.63,.58,1]);
      box(.06,-.20,.37,.27,2.54,.21,[.80,.79,.70,1]);
      box(0,0,.103,.103,7.83,1.28,graphite);
      for(const [x,z,y] of [[-.105,-.18,8.67],[.12,.16,9.03]]){
        box(x,z,.29,.42,y,.29,[.68,.72,.73,1]);
        const corner=(u,v)=>[x+u,y+v,z+.216];
        quad([corner(-.124,.23),corner(.125,.23),corner(.112,.07),corner(-.11,.07)],graphite);
        quad([corner(-.036,.175),corner(.036,.175),corner(.036,.112),corner(-.036,.112)],[.12,.24,.29,1]);
      }
      box(-.42,-.18,.33,.13,7.67,.31,brushed);
      break;
    }
    case 'link':
    case 'walknyc':{
      const link=fixture==='link',title=link?'link':'wayfinding';
      const width=link?.30:.27,top=link?2.76:2.40;
      box(0,0,width*2+.065,.35,0,top,graphite);
      box(0,0,width*2+.025,.32,top,.055,metal);
      box(0,0,width*2+.17,.48,0,.10,graphite);
      for(const z of [-.178,.178])sign(width,z,link?.69:.48,top-.14,title);
      break;
    }
    case 'bus-stop':
      shell(0,0,[[0,.060],[.08,.066],[.22,.04],[3.42,.04]],graphite,8);
      box(0,0,.46,.08,1.94,.73,[.11,.26,.40,1]);
      for(const z of [-.041,.041])sign(.213,z,1.98,2.63,'bus');
      shell(0,0,[[2.69,.10],[2.78,.17],[3.09,.17],[3.17,.08]],[.09,.28,.49,1],10);
      break;
    case 'menu':
      box(0,0,.047,.32,0,1.30,graphite);
      box(0,0,.62,.065,.36,1.01,graphite);
      for(const z of [-.042,.042])sign(.27,z,.44,1.28,'menu');
      break;
    case 'cart':{
      box(0,0,.92,1.00,.14,.81,[.61,.63,.61,1]);
      box(0,0,1.01,1.07,.95,.075,[.73,.74,.71,1]);
      for(const x of [-.38,.38])box(x,.39,.035,.045,1.02,.92,graphite);
      box(0,0,.065,.065,1.02,1.24,graphite);
      const paint=[[.72,.068,.087,1],[.91,.69,.20,1]];
      const profile=ring(0,0,1.94,.82,12);
      for(let i=0;i<12;i+=2)quad([[0,2.25,0],profile[i],profile[i+1],profile[(i+2)%12]],paint[(i/2)%2]);
      for(const z of [-.509,.509])sign(.37,z,.41,.79,'menu');
      break;
    }
    case 'recruiting-rail':
      for(const x of [-.59,.59])box(x,0,.04,.07,0,1.15,graphite);
      for(let y=.37;y<1.2;y+=.30)box(0,0,1.15,.066,y,.06,metal);
  }
  return {vertices,faces};
}

export function drawReferenceFixture(scene,record,draw,labels){
  if(record.fixture==='equipment-mast')drawStreetLight(scene,record,draw);
  let mesh=fixtureMeshes.get(record.fixture);
  if(!mesh){mesh=buildFixtureMesh(record.fixture);fixtureMeshes.set(record.fixture,mesh);}
  const projected=mesh.vertices.map(([x,y,z])=>scene.architecture(record.progress+Math.round(z*record.depthPerMetre),
    record.lateral+x,record.height+y,record.roadRoute));
  for(const {corners,color,label} of mesh.faces){
    const texture=labels?.[label];
    if(label&&!texture)continue;
    const points=corners.map(index=>projected[index]);
    if(points.every(Boolean))draw(points,color,texture);
  }
}

export function squareReferenceLabels(renderer) {
  const cards={
    link:['#133544','#63dfff','Link LIC','TIMES SQUARE','Wi-Fi  •  Calls'],
    wayfinding:['#263945','#cde9ea','Walk LIC','TIMES SQUARE','W 46 ST  ↑'],
    bus:['#194a6c','#eff7fe','BUS STOP','M7 / M20','7 AVENUE'],
    menu:['#381b21','#f9dcc0','MIDTOWN','STREET FOOD','GRILL  •  DRINKS'],
  };
  return Object.fromEntries(Object.entries(cards).map(([name,[background,foreground,title,subline,caption]])=>{
    const c=document.createElement('canvas');c.width=200;c.height=name==='menu'?410:510;
    const g=c.getContext('2d');
    g.fillStyle=background;g.fillRect(0,0,c.width,c.height);
    g.fillStyle=foreground;g.fillRect(15,18,170,6);
    g.textAlign='center';g.font='700 32px Arial';g.fillText(title,100,84,172);
    g.font='700 24px Arial';g.fillText(subline,100,132,170);
    g.font='20px Arial';g.fillText(caption,100,c.height-41,169);
    if(name!=='menu'){
      g.strokeStyle='#8e9b9d';g.lineWidth=3;
      for(let i=0;i<8;i++){
        g.beginPath();g.moveTo(21+i*22,152);g.lineTo(17+i*23,386);g.stroke();
        g.beginPath();g.moveTo(25,167+i*29);g.lineTo(177,195+i*27);g.stroke();
      }
      g.fillStyle='#f4cf56';g.beginPath();g.arc(105,268,9,0,5*Math.PI/2);g.fill();
    }
    const t=renderer.texture(c);renderer.setTextureDetail(t,0,true);
    return [name,t];
  }));
}
