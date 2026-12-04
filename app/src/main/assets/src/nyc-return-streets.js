// A single map for the road, street furniture and buildings around the return bends.
const mix=(a,b,t)=>a+(b-a)*t;
const center=ring=>ring.reduce(([x,z],[u,v])=>[x+u/ring.length,z+v/ring.length],[0,0]);
const measure=([x,z],[a,b])=>Math.hypot(x-a,z-b);
const detailedParkBuildings=new Set([1028637,1028636,1028618,1076225]);
export const returnParkTreeArt=['nyc-plaza103/honeylocust.webp','nyc-plaza103/plane-tree.webp','nyc-plaza103/zelkova.webp'];

export function installReturnStreets(data,survey){
  const w49=data.loop.squareCrossings.at(-1);
  const turn=data.loop.squareCrossings[0];
  const first=turn-39,settled=turn-13,last=data.route.length;
  const unit=256/data.metresPerSample;
  const buildings=[];
  const surveyedBins=new Set();
  const authoredSquare=new Set(data.nativeBuildings.filter(b=>b.id.startsWith('return-')).map(b=>b.osmId));
  const add=(id,osmId,name,outline,low,high,style,point,details={})=>{
    const footprint=outline.map(([x,z])=>({geo:[x,z],progress:point.sample*256+z*unit,lateral:x*unit}));
    const elevation=data.loopHeights[point.sample];
    buildings.push({id:'return-map-'+id,osmId,name,footprint,baseHeight:18+low*unit,height:(high-low)*unit,
      geographic:{center:point.geo,station:point.sample,elevation,radius:Math.max(...outline.map(p=>measure(p,point.geo)))},
      stories:Math.max(1,Math.round((high-low)/3.7)),facadeStyle:style,catalogEligible:osmId!==608947452,
      wallMaterials:footprint.map((_,i)=>details.surveyWalls?.[i].material??'plot-return-map-'+id+'-'+i),wallBands:{},...details});
  };
  const station=geo=>{
    let sample=first;
    for(let i=first+1;i<last;i++)if(measure(data.route[i],geo)<measure(data.route[sample],geo))sample=i;
    return {sample,geo};
  };
  for(const [id,height,skin,ring,name,bin] of survey.buildings){
    if(authoredSquare.has(id)||detailedParkBuildings.has(bin))continue;
    const point=station(center(ring));
    const material=skin??(height>90?'glass':['brick','stone','brick','glass'][id%4]);
    if(bin)surveyedBins.add(bin);
    if(id===109269297){
      // The curved Columbus Circle elevation wraps one photo around the arc.
      const arc=[13,0,1,2,3,4,5],lengths=[0];
      for(let i=1;i<arc.length;i++)lengths.push(lengths.at(-1)+measure(ring[arc[i-1]],ring[arc[i]]));
      const walls=ring.map(()=>({material:'mad-side',u0:0,u1:1}));
      arc.slice(0,-1).forEach((j,i)=>{walls[j]={material:'mad-front',u0:lengths[i]/lengths.at(-1),u1:lengths[i+1]/lengths.at(-1)};});
      add(id,id,name,ring,0,height,'stone',point,{surveyWalls:walls});
    }else if(id===150520452){
      const [u,v]=data.parkApproach.grid;
      // Continuous UVs across the survey's small collinear edges. The corner
      // returns retain the tower's darker mullions and vertical reveals.
      const surveyWalls=ring.map((a,i)=>{
        const b=ring[(i+1)%ring.length],dx=b[0]-a[0],dz=b[1]-a[1];
        const across=Math.abs(dx*u+dz*v)>=Math.abs(-dx*v+dz*u);
        const offset=([x,z])=>across?((x-point.geo[0])*u+(z-point.geo[1])*v)/27:
          (-(x-point.geo[0])*v+(z-point.geo[1])*u)/14;
        return {material:across?'circle-hotel':'circle-hotel-return',u0:offset(a),u1:offset(b),v0:0,v1:3.6};
      });
      add(id,id,name,ring,0,height,'glass',point,{surveyWalls});
    }else if(id===167923911){
      const glazing=(outline,height,material)=>outline.map((a,i)=>({material,u0:0,
        u1:measure(a,outline[(i+1)%outline.length])/13,v0:0,v1:height/25}));
      add(id,id,name,ring,0,48,'glass',point,{surveyWalls:glazing(ring,48,'circle-glass')});
      const [u,v]=data.parkApproach.grid;
      const grid=ring.map(([x,z])=>[(x-point.geo[0])*u+(z-point.geo[1])*v,-(x-point.geo[0])*v+(z-point.geo[1])*u]);
      const west=Math.min(...grid.map(p=>p[0]));
      for(const [i,[a,b]] of [[west+26,-35],[west+39,32]].entries()){
        const wing=[[-22,-15],[22,-15],[22,15],[-22,15]].map(([x,z])=>
          [point.geo[0]+(x+a)*u-(z+b)*v,point.geo[1]+(x+a)*v+(z+b)*u]);
        add(id+'-'+i,id,name,wing,48,height,'glass',point,{surveyWalls:wing.map((_,face)=>({
          material:face%2?'circle-tower-side':'circle-tower-front',u0:0,u1:1,v0:0,v1:1})),
          roofOffsets:[0,0,-160,-160]});
      }
    }else if(id===266151931){
      // Chamfer the inside corner at W 49th against the rounded street's outer sidewalk.
      const [x,z]=data.route[w49],h=data.headings[w49],side=Math.sign((point.geo[0]-x)*Math.cos(h)-(point.geo[1]-z)*Math.sin(h));
      const curb=data.routeSet.variants[0].surface[w49*6+(side>0?3:2)]/unit;
      const cut=ring.map(([a,b])=>[a,b,side*((a-x)*Math.cos(h)-(b-z)*Math.sin(h)-curb)]);
      const outline=clipStreetFace(cut,1).map(([a,b])=>[a,b]);
      if(outline.length>=3)add(id,id,name,outline,0,height,material,point);
    }else add(id,id,name,ring,0,height,material,point);
  }
  const monument=station(survey.monument);
  // Measured silhouette on the 1903 frontal photograph, from granite steps to marble head.
  // y is the source image row, width is the span of that level in pixels.
  const profile=[[418,112],[411,90],[407,85],[400,72],[382,70],[378,83],[373,63],[354,55],
    [350,46],[328,40],[324,49],[317,48],[313,39],[302,25],[299,17],[267,17],[264,31],
    [256,29],[253,17],[238,17],[234,31],[226,31],[224,17],[212,17],[208,31],[200,30],
    [197,17],[182,16],[178,24],[172,31],[168,22],[163,14],[151,13],[148,18],[145,11],
    [137,15],[132,18],[119,21],[114,22],[106,19],[101,13],[98,9],[93,6],[92,4]];
  const metres=23/326,sides=12;
  const ring=width=>Array.from({length:sides},(_,i)=>{
    const a=2*Math.PI*i/sides;
    return [monument.geo[0]+width*metres*.5*Math.cos(a),monument.geo[1]+width*metres*.5*Math.sin(a)];
  });
  for(let i=1;i<profile.length;i++){
    const [by,bw]=profile[i-1],[ty,tw]=profile[i],upper=ring(tw);
    const surveyWalls=upper.map((topA,j)=>({material:'circle-monument',topA,topB:upper[(j+1)%sides],
      u0:j/sides,u1:(j+1)/sides,v0:(ty-92)/326,v1:(by-92)/326}));
    add('monument-'+i,608947452,'Christopher Columbus Monument',ring(bw),(418-by)*metres,(418-ty)*metres,
      'stone',monument,{surveyWalls});
  }
  const trees=survey.trees.map(([geo,height,style])=>({geo,height,style,elevation:data.loopHeights[station(geo).sample]}));
  // Fill the park interior behind its surveyed street trees. Sample only inside
  // the mapped lawn triangles and keep the roundabout and sidewalks clear.
  let seed=150;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(const [a,b,c] of survey.lawns){
    const area=Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/2;
    for(let i=0;i<Math.floor(area/560);i++){
      const r=Math.sqrt(random()),t=random();
      const geo=a.map((x,k)=>x*(1-r)+r*((1-t)*b[k]+t*c[k]));
      const nearest=station(geo);
      if(measure(data.route[nearest.sample],geo)<20||trees.some(tree=>measure(tree.geo,geo)<8))continue;
      trees.push({geo,height:10+random()*9,style:i%3,elevation:data.loopHeights[nearest.sample]});
    }
  }
  // In the geographic camera the surveyed turn can traverse less than one
  // nominal road sample per station. Store its actual arc length in Q12.
  const lengths=new Uint16Array(data.route.length);
  for(let i=first;i<last-1;i++){
    const t=Math.min(1,(i-first)/(settled-first)),blend=t*t*(3-2*t);
    const ratio=measure(data.route[i],data.route[i+1])/data.metresPerSample;
    lengths[i]=Math.max(1,Math.round(4096*(1+blend*(ratio-1))));
  }
  for(const route of data.routeSet.variants)route.stationLengths=lengths;
  data.returnStreets={first,settled,last,buildings,surveyedBins,streets:survey.streets,lawns:survey.lawns,
    trees,
    island:{center:monument.geo,outline:survey.island,elevation:data.loopHeights[monument.sample]}};
  data.loop.practice['central-park-west']=207;
  data.loop.practice['return-eighth-avenue']=5039;
  data.loop.practice['return-sixth-avenue']=Math.round(data.loop.start+23001/data.metresPerSample);
  data.loop.practice['return-west-49th']=w49-20;
  data.loop.practice['return-columbus']=data.loop.park-38;
}

// One station behind the rider, the original camera projects 256 units of
// forward separation at scale 0.5. The extra 256 in a PC depth is a sort
// coordinate, not additional physical distance between the camera and street.
export const streetFocalLength=128;
export function returnStreetView(data,station,cameraX,cameraY,target,sx,sy,lens,lift){
  const streets=data?.returnStreets;
  if(!streets||station<streets.first||station>=streets.last)return null;
  const tBlend=Math.min(1,(station-streets.first)/(streets.settled-streets.first));
  const blend=tBlend*tBlend*(3-2*tBlend);
  const unit=256/data.metresPerSample;
  const frame=s=>{
    const i=Math.max(0,Math.min(data.route.length-2,Math.floor(s))),t=Math.max(0,s-i);
    const [ax,az]=data.route[i],[bx,bz]=data.route[i+1];
    const h=data.headings[i],next=data.headings[i+1]-h;
    const heading=h+t*Math.atan2(Math.sin(next),Math.cos(next));
    return [mix(ax,bx,t),mix(az,bz,t),Math.sin(heading),Math.cos(heading)];
  };
  const [,,ux,uz]=frame(station+.4);
  const [riderX,riderZ,rx,rz]=frame(target.station);
  // Put the camera behind the rider in map space. A sideways lane offset
  // must not change the follow distance when the route normals swing.
  const offset=(cameraX-target.lateral)/unit,back=(target.station-station)*data.metresPerSample;
  const x=riderX+rz*target.lateral/unit+uz*offset-ux*back;
  const z=riderZ-rx*target.lateral/unit-ux*offset-uz*back;
  const i=Math.floor(station),t=station-i,elevation=mix(data.loopHeights[i],data.loopHeights[i+1],t);
  const local=([a,b],height)=>[((a-x)*uz-(b-z)*ux)*unit,height,
    256+((a-x)*ux+(b-z)*uz)*unit];
  const depthOrigin=256;
  const focal=streetFocalLength*lens;
  const near=depthOrigin+focal/2.5;
  const project=([lateral,height,depth])=>{
    const eyeDepth=Math.max(near,depth),scale=focal/(eyeDepth-depthOrigin);
    return {x:(160+lateral*scale)*sx,y:(90+lift+(cameraY-height)*scale)*sy,eyeDepth,scale};
  };
  const roadFrames=new Map();
  const roadPosition=(s,lateral,height)=>{
    let f=roadFrames.get(s);
    if(!f){f=frame(s);roadFrames.set(s,f);}
    const [px,pz,rx,rz]=f;
    return local([px+rz*lateral/unit,pz-rx*lateral/unit],height);
  };
  const road=(s,lateral,height)=>{
    const position=roadPosition(s,lateral,height);
    return {...project(position),rawEyeDepth:position[2]};
  };
  const actorYaw=(s,lateral,type)=>{
    const [side,,depth]=roadPosition(s,lateral,0);
    const [,,rx,rz]=roadFrames.get(s);
    const roadAngle=Math.atan2(rx*uz-rz*ux,rx*ux+rz*uz);
    const sightAngle=Math.atan2(side,depth*(type===8?2:1));
    return (roadAngle-sightAngle)*0x1000000/(Math.PI*2);
  };
  // Reject whole parcels outside the horizontal view before projecting individual wall faces.
  const inView=([a,b],radius)=>{
    const dx=a-x,dz=b-z,depth=256/unit+dx*ux+dz*uz;
    const tangent=160/focal;
    return depth+radius>near/unit&&Math.abs(dx*uz-dz*ux)<=(depth-depthOrigin/unit)*tangent+radius*Math.hypot(1,tangent);
  };
  return {center:[x,z],elevation,local,project,road,near,depthOrigin,blend,actorYaw,inView};
}

// Sutherland–Hodgman clipping retains both UV and eye depth at street corners.
export function clipStreetFace(vertices,near){
  const result=[];
  for(const [i,a] of vertices.entries()){
    const b=vertices[(i+1)%vertices.length];
    if(a[2]>=near)result.push(a);
    if((a[2]>=near)===(b[2]>=near))continue;
    const t=(near-a[2])/(b[2]-a[2]);
    result.push(a.map((value,k)=>mix(value,b[k],t)));
  }
  return result;
}

// Street edges and pavement UVs depend only on the survey. Build them once,
// then reject streets behind the rider before allocating clipped vertices.
const groundStrips=new WeakMap();
function streetStrips(survey){
  if(groundStrips.has(survey))return groundStrips.get(survey);
  const strips=survey.streets.flatMap(([a,b,width])=>{
    const length=measure(a,b);
    if(!length)return [];
    const sx=(b[1]-a[1])/length,sz=(a[0]-b[0])/length;
    const strip=(w,pitch)=>{
      const ring=[[a,-w],[b,-w],[b,w],[a,w]].map(([[x,z],offset])=>[x+sx*offset,z+sz*offset]);
      return {ring,uv:ring.map(([x,z])=>[x/pitch,z/pitch])};
    };
    return [{a,b,center:[(a[0]+b[0])/2,(a[1]+b[1])/2],radius:Math.hypot(length/2,width/2+3),
      walk:strip(width/2+3,4),road:strip(width/2,5)}];
  });
  groundStrips.set(survey,strips);
  return strips;
}

export function drawReturnStreetGround(survey,view,emit){
  const face=(ring,height,material,uv)=>{
    const local=ring.map((point,i)=>[...view.local(point,height),...uv[i]]);
    const clipped=clipStreetFace(local,view.near);
    if(clipped.length<3)return;
    const dots=clipped.map(p=>({...view.project(p),uv:p.slice(3)}));
    for(let i=1;i<dots.length-1;i++)emit([dots[0],dots[i],dots[i+1],dots[i+1]],material);
  };
  const [cx,cz]=view.center;
  const block=[[-1600,-1600],[1600,-1600],[1600,1600],[-1600,1600]].map(([x,z])=>[cx+x,cz+z]);
  const paved=(ring,height,material,pitch)=>face(ring,height,material,ring.map(([x,z])=>[x/pitch,z/pitch]));
  paved(block,-3,'block',4);
  for(const ring of survey.lawns){
    if(ring.some(point=>measure(point,view.center)<365)){
      face(ring,4,'lawn',ring.map(([x,z])=>[x/32,z/32]));
    }
  }
  for(const {a,b,center,radius,walk,road} of streetStrips(survey)){
    if(!view.inView(center,radius)||(measure(a,view.center)>350&&measure(b,view.center)>350))continue;
    face(walk.ring,1,'walk',walk.uv);
    face(road.ring,2,'street',road.uv);
  }
  const {center,outline,elevation}=survey.island;
  if(measure(center,view.center)>210)return;
  for(const [i,p] of outline.entries()){
    const ring=[center,p,outline[(i+1)%outline.length]];
    face(ring,22+(elevation-view.elevation)*40,'island',ring.map(([x,z])=>[x/5,z/5]));
  }
}
