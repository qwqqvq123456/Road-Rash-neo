import {clipStreetFace} from './nyc-return-streets.js?v=1.52';
// Fixed architectural wall planes, using the existing PC road-point projector.
// No billboard rotation, separate camera, mesh renderer or vehicle changes.
export function nativeBuildingWalls(building){
 const points=building.footprint,materials=building.wallMaterials;
 const clockwise=points.reduce((sum,a,i)=>{const b=points[(i+1)%points.length];return sum+a.lateral*b.progress-b.lateral*a.progress;},0)<0;
 const uv=u=>clockwise?1-u:u;
 const totals=new Map(),used=new Map();
 const length=(a,b)=>Math.hypot((b.progress-a.progress),b.lateral-a.lateral);
 let perimeter=0;
 const group=i=>building.wallGroups?.[i]??materials[i];
 for(let i=0;i<points.length;i++)totals.set(group(i),(totals.get(group(i))??0)+length(points[i],points[(i+1)%points.length]));
 return points.flatMap((a,i)=>{
  const b=points[(i+1)%points.length],material=materials[i],key=group(i),from=used.get(key)??0,to=from+length(a,b);
  used.set(key,to);
  const wall={a,b,material,u0:uv(from/totals.get(key)),u1:uv(to/totals.get(key)),v0:0,v1:1,
   base:building.baseHeight,height:building.height,roadRoute:building.roadRoute,rigidBlock:building.rigidBlock,distant:building.distant,skyline:building.skyline,
   geographic:building.geographic,solidColor:building.solidColor,
   roofA:building.roofOffsets?.[i]??0,roofB:building.roofOffsets?.[(i+1)%points.length]??0};
  if(building.geographic)wall.exteriorSign=clockwise?-1:1;
  if(building.surveyWalls)Object.assign(wall,building.surveyWalls[i]);
  if(building.parkBIN){
   wall.parkFace=true;wall.frontSign=clockwise?-1:1;
   wall.light??=[.98,.80,.89,1][i%4];
  }
  if(building.skinRange){
   const [bottom,top,fraction,offset]=building.skinRange;
   wall.v0=(1-top)*fraction+(1-fraction)*.55;
   wall.v1=(1-bottom)*fraction+(1-fraction)*.55;
   const span=Math.max(.48,Math.min(2.8,length(a,b)*.019/25));
   wall.u0=offset+span*wall.u0;wall.u1=offset+span*wall.u1;
  }
  if(building.facadeRepeat){
   const {bay,rows}=building.facadeRepeat,edge=length(a,b);
   const sign=clockwise?-1:1;
   const nx=sign*(b.progress-a.progress)/edge,nz=sign*(a.lateral-b.lateral)/edge;
   Object.assign(wall,{u0:.25+perimeter/bay,u1:.25+(perimeter+edge)/bay,
    v1:rows,frontSign:sign,light:.75+.25*Math.max(0,.7*nx-.714*nz)});
   perimeter+=edge;
  }
  if(building.squareExposure){
   const sign=clockwise?-1:1,edge=length(a,b);
   const east=sign*(b.progress-a.progress)/edge,north=sign*(a.lateral-b.lateral)/edge;
   if(edge>0)wall.light=.74+.25*Math.max(0,.91*east-.414*north);
  }
  const band=building.wallBands?.[i];
  if(!band){
   if(!building.foundationDepth)return [wall];
   const depth=building.foundationDepth;
   return [wall,{...wall,base:wall.base-depth,height:depth,v0:wall.v1-.03}];
  }
  const layers=[];
  const at=t=>({progress:a.progress+(b.progress-a.progress)*t,lateral:a.lateral+(b.lateral-a.lateral)*t,
   geo:a.geo&&b.geo?a.geo.map((x,i)=>x+(b.geo[i]-x)*t):undefined});
  const span=(bottom,top,left,right)=>({...wall,a:at(left),b:at(right),base:wall.base+bottom,height:top-bottom});
  const plain=(bottom,top,left=0,right=1)=>({...span(bottom,top,left,right),
   u0:wall.u0+(wall.u1-wall.u0)*left,u1:wall.u0+(wall.u1-wall.u0)*right,
   v0:1-top/wall.height,v1:1-bottom/wall.height});
  const panels=Array.isArray(band)?band:[band];
  const heights=[...new Set([0,wall.height,...panels.flatMap(({bottom,top})=>[bottom,top])])].sort((a,b)=>a-b);
  for(let row=1;row<heights.length;row++){
   const bottom=heights[row-1],top=heights[row];
   const active=panels.filter(panel=>panel.bottom<=bottom&&panel.top>=top);
   active.sort((a,b)=>(a.span?.[0]??0)-(b.span?.[0]??0));
   let covered=0;
   for(const panel of active){
    const [left,right]=panel.span??[0,1];
    if(left>covered)layers.push(plain(bottom,top,covered,left));
    const [fromU,toU]=panel.photoSpan??[0,1];
    const [fromV,toV]=panel.photoHeightSpan??[0,1];
    if(!panel.opening)layers.push({...span(bottom,top,left,right),material:panel.material,u0:uv(fromU),u1:uv(toU),
     v0:fromV+(toV-fromV)*(panel.top-top)/(panel.top-panel.bottom),
     v1:fromV+(toV-fromV)*(panel.top-bottom)/(panel.top-panel.bottom)});
    covered=right;
   }
   if(covered<1)layers.push(plain(bottom,top,covered,1));
  }
  return layers;
 });
}

export function projectNativeWall(wall,scene){
 if(wall.geographic){
  const view=scene.streetView;
  if(!view)return [];
  const base=wall.base+(wall.geographic.elevation-view.elevation)*40;
  const {a,b,u0,u1,v0,v1}=wall;
  const [x,z]=view.center,dx=b.geo[0]-a.geo[0],dz=b.geo[1]-a.geo[1];
  if(!wall.topA&&wall.exteriorSign*(dx*(z-a.geo[1])-dz*(x-a.geo[0]))>0)return [];
  const ring=[
   [...view.local(wall.topA??a.geo,base+wall.height+wall.roofA),u0,v0],
   [...view.local(wall.topB??b.geo,base+wall.height+wall.roofB),u1,v0],
   [...view.local(b.geo,base),u1,v1],
   [...view.local(a.geo,base),u0,v1],
  ];
  const clipped=clipStreetFace(ring,view.near);
  const tint=wall.solidColor?.map((value,i)=>i===3?value:
    value*(.84+.14*Math.abs(b.geo[0]-a.geo[0])/Math.hypot(b.geo[0]-a.geo[0],b.geo[1]-a.geo[1])));
  const polygons=clipped.length===4?[clipped]:clipped.slice(1,-1).map((point,i)=>
   [clipped[0],point,clipped[i+2],clipped[i+2]]);
  return polygons.map(points=>{
   const projected=points.map(view.project),eyeDepths=projected.map(p=>p.eyeDepth);
   return {corners:projected.map(p=>[p.x,p.y]),uvs:points.map(p=>p.slice(3)),eyeDepths,
    depth:Math.min(...eyeDepths),material:wall.material,light:wall.light,tint};
  });
 }
 const near=scene.cameraProgress+18,far=scene.cameraProgress+(wall.skyline?(scene.skylineRange??420):wall.distant?(scene.architectureRange??31):31)*256;
 const lo=Math.min(wall.a.progress,wall.b.progress),hi=Math.max(wall.a.progress,wall.b.progress);
 if(hi<near||lo>far)return [];
 const dp=wall.b.progress-wall.a.progress,cuts=[0,1];
 const spacing=wall.parkFace?(lo>near+24*256?2048:512):wall.skyline&&lo>near+64*256?2048:wall.distant&&lo>near+24*256?768:256;
 if(dp)for(let p=Math.ceil(Math.max(lo,near)/spacing)*spacing;p<Math.min(hi,far);p+=spacing)cuts.push((p-wall.a.progress)/dp);
 if(dp)for(const p of [near,far]){const t=(p-wall.a.progress)/dp;if(t>0&&t<1)cuts.push(t);}
 cuts.sort((a,b)=>a-b);
 const at=t=>({progress:wall.a.progress+dp*t,lateral:wall.a.lateral+(wall.b.lateral-wall.a.lateral)*t});
 const point=(p,height)=>{
  let lateral=p.lateral;
  if(wall.rigidBlock){
   const {first,offsets}=wall.rigidBlock;
   const t=p.progress/256-first,i=Math.max(0,Math.min(offsets.length-2,Math.floor(t)));
   const f=t-i,a=offsets[i],b=offsets[i+1];
   lateral-=a[0]+(b[0]-a[0])*f;
   height-=a[1]+(b[1]-a[1])*f;
  }
  return wall.distant&&scene.architecture?
   scene.architecture(p.progress,lateral*256,height*256,wall.roadRoute):
   scene.actor(p.progress,lateral*256,height*256,0,512,wall.roadRoute);
 };
 const commands=[];
 const roof=t=>(wall.roofA??0)*(1-t)+(wall.roofB??0)*t;
 for(let i=0;i<cuts.length-1;i++){
  const a=at(cuts[i]),b=at(cuts[i+1]);if((a.progress+b.progress)/2<near||(a.progress+b.progress)/2>far)continue;
  const points=[point(a,wall.base+wall.height+roof(cuts[i])),point(b,wall.base+wall.height+roof(cuts[i+1])),point(b,wall.base),point(a,wall.base)];
  if(points.some(p=>!p))continue;
  if(wall.frontSign&&(points[1].x-points[0].x)*wall.frontSign<=0)continue;
  const u0=wall.u0+(wall.u1-wall.u0)*cuts[i],u1=wall.u0+(wall.u1-wall.u0)*cuts[i+1];
  commands.push({corners:points.map(p=>[p.x,p.y]),uvs:[[u0,wall.v0],[u1,wall.v0],[u1,wall.v1],[u0,wall.v1]],
   eyeDepths:points.map(p=>p.depth),depth:Math.min(points[0].depth,points[1].depth)-256,material:wall.material,light:wall.light});
 }
 return commands;
}
