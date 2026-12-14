import {hudsonRetailOutline} from './nyc-hudson-podium.js?v=1.49';
import {midtownWestParcels} from './nyc-midtown-parcels.js?v=1.49';
import {landmarkFacadeSize} from './nyc-landmark-materials.js?v=1.49';
import {brooklynWaterfrontBuildings} from './nyc-bridge-shore.js?v=1.15';
import {empireStateSite,empireStateTiers,empireTextureScale} from './nyc-empire.js?v=1.19';
import {parkSkylineTiers,parkTowerPanelSize} from './nyc-park-towers.js?v=1.52';
import {addSkylineLandmarks} from './nyc-skyline-landmarks.js?v=1.53';

export {empireStateSite,empireStreetDetailRange} from './nyc-empire.js?v=1.19';

// Geographic survey space is metres east/north of the Manhattan course origin.
export const geoPoint=(data,lat,lon)=>{
 const [x,z]=data.parkApproach.scale;
 return [(lon-data.origin[1])*x,(lat-data.origin[0])*z];
};
const lerp=(a,b,t)=>a+(b-a)*t;
const normals=(p,q)=>{const x=q[0]-p[0],z=q[1]-p[1],l=Math.hypot(x,z);return [x/l,z/l];};
export function bridgeAxis(data,bridge){
 const [a,b]=bridge.towerLocations.map(([lat,lon])=>geoPoint(data,lat,lon));
 const t=normals(a,b),span=Math.hypot(b[0]-a[0],b[1]-a[1]);
 return {a,t,span,station(s,offset=0){
   const f=(s-bridge.towerSamples[0])/(bridge.towerSamples[1]-bridge.towerSamples[0]);
   return [lerp(a[0],b[0],f)+t[1]*offset,lerp(a[1],b[1],f)-t[0]*offset];
 }};
}

// Texture repeat distances in metres, measured by counting the bays and floors.
const facadeSize={gothic:[11.4,32],rockefeller:[12.4,30],nouvel:[12,37],glass:[36,32],spruce:[24,22],stone:[25,22],brick:[33,30],
 masonry:[22,32],residential:[27,27],office:[23,33],ink:[32,29],
 ...parkTowerPanelSize,...empireTextureScale,...landmarkFacadeSize};
const sun=normals([0,0],[.71,-.64]);
const cache=new WeakMap();
const groupCache=new WeakMap();

function createCity(data){
 const faces=[];
 const quad=(vertices,color,material,id,uv,detailRange)=>faces.push({vertices,color,material,id,uv,detailRange});
 const box=(x,z,w,d,bottom,top,material,id,angle=.50)=>{
  const c=Math.cos(angle),s=Math.sin(angle);
  const ring=y=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>
    [x+a*c*w/2-b*s*d/2,y,z+a*s*w/2+b*c*d/2]);
  loft(ring(bottom<=6?2.35:bottom),ring(top),material,id);
 };
 const loft=(base,top,material,id,faceMaterials,rolledRoof=false,faceLight)=>{
  const first=faces.length;
  const random=Math.sin(base[0][0]*.9+base[0][2]*.43);
  const variation=.94+random*.06;
  let distance=0;
  for(let i=0;i<base.length;i++){
   const j=(i+1)%base.length,finish=faceMaterials?.[i]??material;
   const [repeatWidth,repeatHeight]=facadeSize[finish];
   const dx=(base[j][0]+top[j][0]-base[i][0]-top[i][0])*.5;
   const dz=(base[j][2]+top[j][2]-base[i][2]-top[i][2])*.5;
   const width=Math.hypot(dx,dz)||.01;
   const light=Math.max(0,(dz*sun[0]-dx*sun[1])/width);
   const scale=(.74+.33*light)*variation;
   const color=faceLight?[...faceLight[i],1]:[scale*(.95+.10*light),scale,scale*(1.12-.09*light),1];
   const u=faceLight?(base[i][0]*dx+base[i][2]*dz)/(width*repeatWidth):
     (distance+(landmarkFacadeSize[material]?0:random*repeatWidth))/repeatWidth;
   const v0=-top[i][1]/repeatHeight,v1=-base[i][1]/repeatHeight;
   const end=u+width/repeatWidth;
   quad([top[i],top[j],base[j],base[i]],color,'sky-'+finish,id,[[u,v0],[end,-top[j][1]/repeatHeight],[end,-base[j][1]/repeatHeight],[u,v1]]);
   distance+=width;
  }
  if(rolledRoof){
   // Pair matching points across the curved glazing; a triangle fan through
   // the parapet would cut a flat beige wedge across the end of the ribbons.
   const left=[0,11,10,9,8,7],right=[1,2,3,4,5,6];
   for(let i=1;i<left.length;i++){
    const vertices=[top[left[i-1]],top[right[i-1]],top[right[i]],top[left[i]]];
    const start=-vertices[0][1]/250,end=start+Math.hypot(...vertices[3].map((v,k)=>v-vertices[0][k]))/250;
    quad(vertices,[.88,.94,.99,1],'sky-park-ribbon',id,[[0,start],[1,start],[1,end],[0,end]]);
   }
   return;
  }
  for(let i=1;i<top.length-1;i++){const vertices=[top[0],top[i],top[i+1],top[i+1]];
   quad(vertices,[.85,.85,.81,1],'sky-roof',id,vertices.map(([x,,z])=>[x/32,z/32]));}
  if(id==='riverfront'){
   // The surveyed outlines have both windings. Each extrusion needs its
   // own bounds and outward direction even though they share a display ID.
   let area=0;
   for(let i=0;i<base.length;i++){
    const a=base[i],b=base[(i+1)%base.length];
    area+=a[0]*b[2]-a[2]*b[0];
   }
   const parcel={winding:Math.sign(area)};
   for(let i=first;i<faces.length;i++)faces[i].parcel=parcel;
  }
 };
 const site=(lat,lon)=>geoPoint(data,lat,lon);
 const [wx,wz]=site(40.712743,-74.013379);
 box(wx,wz,64,64,5,62,'office','one-world-trade',.49);
 const ring=(height,half,cut)=>{
  const c=Math.cos(.49),s=Math.sin(.49);
  return [[-half+cut,-half],[half-cut,-half],[half,-half+cut],[half,half-cut],[half-cut,half],[-half+cut,half],[-half,half-cut],[-half,-half+cut]]
   .map(([a,b])=>[wx+a*c-b*s,height,wz+a*s+b*c]);
 };
 // Four shrinking vertical faces meet four growing chamfers.
 loft(ring(62,30.5,.24),ring(419,31.8,31.7),'glass','one-world-trade');
 box(wx,wz,42,42,418,424,'office','one-world-trade',1.275);
 box(wx,wz,26,26,424,432,'ink','one-world-trade',1.275);
 for(const [h,t,r] of [[432,445,4.7],[445,481,2.5],[481,515,1.55],[515,546,.76]])box(wx,wz,r*2,r*2,h,t,'ink','one-world-trade');
 for(const [h,r] of [[443,5.8],[464,3.35],[478,3],[507,2.1],[523,1.7]])box(wx,wz,r*2,r*2,h,h+1.9,'office','one-world-trade');

 const [sx,sz]=site(40.71099,-74.00594);
 box(sx,sz,53,45,5,35,'brick','8-spruce');
 for(const [low,high,d,offset] of [[35,102,36,0],[102,215,34,1.4],[215,241,29,0],[241,270,23,2]]){
  const ring=(y,j)=>Array.from({length:16},(_,i)=>{
   const side=Math.floor(i/4),t=(i%4)/4,angle=(side*.5+.125)*Math.PI;
   const x=Math.cos(angle)*d*.71,z=Math.sin(angle)*d*.71;
   const nx=Math.cos(angle+Math.PI*.5),nz=Math.sin(angle+Math.PI*.5);
   const fold=[.6,-1.70,1.96,-.98][(i+j)%4];
   return [sx+offset+x*(1+fold/d)+nx*(t-.50)*d,y,sz+z*(1+fold/d)+nz*(t-.50)*d];
  });
  loft(ring(low,0),ring(high,1),'spruce','8-spruce');
 }
 const sites=[
  ['3-world-trade',40.71105,-74.01149,323,61,50,'glass'],['4-world-trade',40.71036,-74.01143,302,51,54,'glass'],
  ['7-world-trade',40.71331,-74.01247,230,55,53,'glass'],['55-water',40.70370,-74.00914,207,114,62,'ink'],
  ['120-wall',40.70497,-74.00585,122,42,33,'stone'],['180-water',40.70631,-74.00673,134,50,42,'glass'],
  ['one-liberty',40.70933,-74.01067,231,61,65,'ink'],['28-liberty',40.70769,-74.00842,251,59,60,'ink'],
  ['25-park-row',40.71148,-74.00798,218,36,29,'stone'],['56-leonard',40.71747,-74.00661,251,38,34,'glass'],
  ['verizon',40.71314,-74.00450,173,64,53,'masonry'],['116-john',40.70769,-74.00582,129,38,39,'stone'],
  ['15-william',40.70540,-74.01010,159,37,36,'glass'],['33-beekman',40.71049,-74.00621,109,24,24,'brick'],
  ['woolworth',40.71236,-74.00808,247,42,43,'stone'],
  ['brooklyn-point',40.69084,-73.98396,220,40,37,'residential'],['9-dekalb',40.69039,-73.98278,328,34,31,'ink'],
  ['60-water',40.70332,-73.99284,56,50,31,'residential'],['one-manhattan-square',40.71040,-73.99119,251,55,46,'residential'],
  ['130-william',40.70920,-74.00751,244,35,35,'masonry'],['161-maiden',40.70590,-74.00429,205,36,27,'residential'],
  ['375-pearl',40.71101,-74.00182,165,54,57,'office'],['2-gold',40.70792,-74.00722,172,42,40,'residential'],
  ['180-broome',40.71831,-73.98599,138,41,35,'office'],['100-claremont',40.69861,-73.98418,123,38,35,'brick'],
  ['olympia-dumbo',40.70213,-73.99083,114,43,27,'residential'],
  ['dumbo-clocktower',40.70389,-73.99036,81,38,34,'masonry'],
  ['one-clinton',40.69611,-73.99148,124,21,41,'stone'],
  ['brooklyn-heights-waterfront',40.69255,-73.99963,56,37,167,'brick'],
 ];
 const podium=hudsonRetailOutline.map(([lat,lon])=>site(lat,lon));
 loft(podium.map(([x,z])=>[x,2.5,z]),podium.map(([x,z])=>[x,67,z]),'hy-30','hudson-retail');
 const authoredSites=[[wx,wz],[sx,sz],...sites.map(([,lat,lon])=>site(lat,lon)),
   ...addSkylineLandmarks({site,box,loft,quad})];
 for(const [id,lat,lon,h,w,d,material] of sites){
  const [x,z]=site(lat,lon);
  if(id==='woolworth'){
   const angle=.50,ring=(y,width,depth,cut)=>[[-1,-1+cut],[-1+cut,-1],[1-cut,-1],[1,-1+cut],
     [1,1-cut],[1-cut,1],[-1+cut,1],[-1,1-cut]].map(([a,b])=>
       [x+Math.cos(angle)*a*width/2-Math.sin(angle)*b*depth/2,y,z+Math.sin(angle)*a*width/2+Math.cos(angle)*b*depth/2]);
   box(x,z,58,78,3,94,'gothic',id,angle);
   for(const [lo,hi,w,d] of [[94,151,34,39],[151,181,31,34],[181,204,29,30]])
     loft(ring(lo,w,d,.10),ring(hi,w,d,.10),'gothic',id);
   loft(ring(204,29,30,.20),ring(220,22,23,.40),'gothic',id);
   const eaves=ring(220,23,24,.48),peak=ring(241,5,5,.48);
   for(let j=0;j<8;j++){
     const k=(j+1)%8;
     quad([eaves[j],eaves[k],peak[k],peak[j]],[.37+j%3*.045,.58+j%3*.045,.51+j%3*.04,1],'sky-copper',id,[[0,3],[2,3],[1.2,0],[.8,0]]);
   }
   loft(peak,ring(246,1.2,1.2,.48),'gothic',id);
   for(const [px,,pz] of ring(201,29,30,.10).filter((_,i)=>i%2===0)){
     box(px,pz,2.2,2.2,200,218,'gothic',id,angle);
     box(px,pz,.8,.8,218,225,'stone',id,angle);
   }
  }else if(id==='56-leonard'){
   for(let i=0;i<12;i++){
    const width=.78+((i*7)%5)*.052;
    box(x+Math.sin(i*2.1)*4,z+Math.cos(i*2.1)*3,w*width,d*width,6+(h-6)*i/12,6+(h-6)*(i+1)/12,material,id);
   }
  }else if(id==='olympia-dumbo'){
   for(const [bottom,top,scale] of [[3,18,1],[18,50,.86],[50,72,.72],[72,93,.55],[93,114,.40]]){
    box(x+(scale-1)*12,z+(scale-1)*14,w*scale,d,bottom,top,material,id,.45);
   }
  }else if(id==='9-dekalb'){
   box(x,z,w*1.32,d*1.25,4,87,'masonry',id);
   for(const [bottom,top,scale] of [[87,165,1],[165,280,.85],[280,320,.69],[320,h,.48]]){
    const ring=y=>Array.from({length:6},(_,i)=>{
     const angle=Math.PI*i/3+.25;
     return [x+Math.cos(angle)*w*scale*.57,y,z+Math.sin(angle)*d*scale*.57];
    });
    loft(ring(bottom),ring(top),material,id);
   }
  }else{
   box(x,z,w*1.13,d*1.08,4,Math.min(h*.32,31),'office',id);
   box(x,z,w,d,Math.min(h*.32,31),h-5,material,id);
   box(x+w*.055,z-d*.09,w*.76,d*.70,h-5,h,'office',id);
  }
 }
 const [ex,ez]=site(...empireStateSite);
 for(const {outline,bottom,top,material} of empireStateTiers(ex,ez)){
  const ring=y=>outline.map(([x,z])=>[x,y+2.5,z]);
  loft(ring(bottom),ring(top),material,'empire-state');
 }
 const parkTiers=parkSkylineTiers(data.parkApproach,true),parkSites=new Set();
 for(const {bin,outline,bottom,top,material,faceMaterials,roofOffsets,faceLight} of parkTiers){
  const ring=(y,offsets)=>outline.map(([x,z],i)=>[x,y+2.5+(offsets?.[i]??0),z]);
  loft(ring(bottom),ring(top,roofOffsets),material,'park-skyline-'+bin,faceMaterials,Boolean(roofOffsets),faceLight);
  if(!parkSites.has(bin)){
   parkSites.add(bin);authoredSites.push(outline.reduce(([x,z],[a,b])=>[x+a/outline.length,z+b/outline.length],[0,0]));
  }
 }
 for(const [key,height,skin] of [['north-office',147.1,'office'],['paramount-plaza',204,'glass']]){
  const plan=data.squareLandmarkPlans?.[key];
  if(!plan)continue;
  const ring=y=>plan.map(([x,z])=>[x,y+2.5,z]);
  loft(ring(0),ring(height),skin,'times-'+key);
 }
 if(data.squareLandmarkPlans&&data.loop?.squareCrossings.length){
  // The race leaves Seventh Avenue at W 49th. Project the blocks still
  // visible beyond the turn along the avenue's real geographic heading.
  const [, , , , w47,w48]=data.loop.squareCrossings;
  const [x0,z0]=data.route[w47],[ux,uz]=normals(data.route[w47],data.route[w48]);
  const local=([x,z])=>[(x-x0)*uz-(z-z0)*ux,(x-x0)*ux+(z-z0)*uz];
  for(const building of data.buildings){
   const [side,ahead]=local(building.center);
   if(ahead<215||ahead>720||Math.abs(side)>118||building.height<17)continue;
   const sign=Math.sign(side);
   if(building.polygon.some(point=>sign*local(point)[0]<15))continue;
   const ring=y=>building.polygon.map(([x,z])=>[x,y,z]);
   const skin=['stone','brick','office','glass'][building.material]??'stone';
   loft(ring(2.5),ring(building.height+2.5),skin,'times-seventh-avenue');
  }
 }
 // Lower riverfront grain uses actual archived building polygons.
 const regions=[
  {contains:(x,z)=>x>-2400&&x<-415&&z>-5900&&z<-4570,count:198},
  {contains:(x,z)=>x>-750&&x<500&&z>-7700&&z<-5925,count:140},
  {contains:(x,z)=>x>-1640&&x<-90&&z>=-4570&&z<-4000,count:55},
  {contains:(x,z)=>x>=-415&&x<260&&z>-5900&&z<-4570,count:49},
 ];
 const candidates=data.buildings.filter(b=>{
  const [x,z]=b.center;
  return b.height>=13&&!authoredSites.some(([a,c])=>Math.hypot(x-a,z-c)<22);
 }).sort((a,b)=>b.height-a.height);
 const riverfront=new Set();
 for(const {contains,count} of regions){
  const blocks=new Map();
  let added=0;
  for(const b of candidates){
   const [x,z]=b.center;
   if(!contains(x,z))continue;
   const cell=Math.floor(x/95)+','+Math.floor(z/95),number=blocks.get(cell)??0;
   if(number>=5||riverfront.has(b))continue;
   riverfront.add(b);blocks.set(cell,number+1);
   if(++added>=count)break;
  }
 }
 for(const b of riverfront){
  const ring=b.polygon.length<=20?b.polygon:null;
  const finish=['brick','stone','masonry','office','brick'][b.id%5]??'masonry';
  const material=b.material===2?(b.id%2?'glass':'residential'):finish;
  if(ring){
   loft(ring.map(([x,z])=>[x,2,z]),ring.map(([x,z])=>[x,b.height+2,z]),material,'riverfront');
   if(b.height>45&&b.id%5===0){
    const [x,z]=b.center;
    box(x,z,8+b.height*.043,6+b.height*.045,b.height+2,b.height+5.6,'office','riverfront');
   }
  }
  else{
   const xs=b.polygon.map(p=>p[0]),zs=b.polygon.map(p=>p[1]);
   box(...b.center,(Math.max(...xs)-Math.min(...xs))*.79,(Math.max(...zs)-Math.min(...zs))*.78,
     2,b.height+2,material,'riverfront');
  }
 }
 // Complete the mapped Midtown background, rather than placing a few hero
 // towers in otherwise empty sky. Nearby parcels still use the street renderer.
 const context=data.buildings.filter(b=>b.height>=28&&b.center[1]>-2700&&b.center[1]<2500&&
   !riverfront.has(b)&&!authoredSites.some(([x,z])=>Math.hypot(b.center[0]-x,b.center[1]-z)<38));
 const contextCenters=context.map(b=>b.center);
 for(const [bin,x,z,w,d,h] of data.parkApproach.buildings){
  if(h<28||parkSites.has(bin)||authoredSites.some(([a,b])=>Math.hypot(x-a,z-b)<38)||
    contextCenters.some(([a,b])=>Math.hypot(x-a,z-b)<15))continue;
  const [u,v]=data.parkApproach.grid;
  const polygon=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[x+a*w/2*u-b*d/2*v,z+a*w/2*v+b*d/2*u]);
  context.push({id:'bin-'+bin,center:[x,z],height:h,polygon,material:0});contextCenters.push([x,z]);
 }
 // GIS fills the omitted west side with real parcel shapes and roof heights.
 const heroBins=new Set([1088961,1091590,1089411,1090274,1089972,1089694]);
 for(const [bin,height,coordinates] of midtownWestParcels){
  if(heroBins.has(bin))continue;
  const polygon=coordinates.map(([lon,lat])=>site(lat,lon));
  const center=polygon.reduce(([x,z],[a,b])=>[x+a/polygon.length,z+b/polygon.length],[0,0]);
  if(authoredSites.some(([x,z])=>Math.hypot(center[0]-x,center[1]-z)<45)||
    contextCenters.some(([x,z])=>Math.hypot(center[0]-x,center[1]-z)<13))continue;
  context.push({id:'nyc-bin-'+bin,center,height,polygon,material:bin%3,actualPerimeter:true});
 }
 for(const b of context){
  const material=b.height>110?(b.material===2?'nouvel':'office'):b.material===2?'glass':b.id.toString().charCodeAt(b.id.toString().length-1)%3===0?'brick':'stone';
  // At skyline distance use four street-aligned walls. Retain each parcel's
  // measured location, extent and roof height, avoiding tiny facade recesses.
  const u=Math.cos(.506),v=Math.sin(.506),local=b.polygon.map(([x,z])=>[x*u+z*v,-x*v+z*u]);
  const left=Math.min(...local.map(p=>p[0])),right=Math.max(...local.map(p=>p[0]));
  const near=Math.min(...local.map(p=>p[1])),far=Math.max(...local.map(p=>p[1]));
  const lodPolygon=[[left,near],[right,near],[right,far],[left,far]].map(([x,z])=>[x*u-z*v,x*v+z*u]);
  const polygon=b.actualPerimeter?b.polygon:lodPolygon;
  // Normalize winding for the backface culler, preserving the surveyed outline.
  const signed=polygon.reduce((sum,a,i)=>{const b=polygon[(i+1)%polygon.length];return sum+a[0]*b[1]-a[1]*b[0];},0);
  if(signed<0)polygon.reverse();
  const first=faces.length;
  loft(polygon.map(([x,z])=>[x,2.5,z]),polygon.map(([x,z])=>[x,b.height+2.5,z]),material,'skyline-context-'+b.id);
  const context={polygon:lodPolygon,height:b.height+2.5};
  for(let i=first;i<faces.length;i++)faces[i].skylineContext=context;
 }
 const usedIds=new Set(Array.from(riverfront,b=>b.id));
 for(const [id,height,polygon] of brooklynWaterfrontBuildings){
  if(usedIds.has(id))continue;
  const ring=polygon.map(pair=>site(...pair));
  const center=ring.reduce(([x,z],[a,b])=>[x+a/ring.length,z+b/ring.length],[0,0]);
  if(authoredSites.some(([x,z])=>Math.hypot(center[0]-x,center[1]-z)<27))continue;
  const material=['brick','masonry','stone','brick','office'][id%5];
  loft(ring.map(([x,z])=>[x,2.5,z]),ring.map(([x,z])=>[x,height+2.5,z]),material,'riverfront');
 }
 return faces;
}

export function bridgeCityFaces(data){
 let faces=cache.get(data);
 if(!faces){faces=createCity(data);cache.set(data,faces);}
 return faces;
}

export function bridgeWorldView(data,camera,heading,width,height,{focal=width*.77,horizon=height*.51,depthUnit=52,fastSkyline=false}={}){
 const [dx,dz]=heading;
 const local=([x,y,z])=>[(x-camera[0])*dz-(z-camera[2])*dx,y-camera[1],(x-camera[0])*dx+(z-camera[2])*dz];
 const project=([x,y,z])=>({x:width/2+focal*x/z,y:horizon-focal*y/z,depth:z*depthUnit});
 return {local,project,width,height,focal,near:2.1,camera,fastSkyline};
}

const baseUV=[[0,0],[1,0],[1,1],[0,1]];
export function drawRiverCity(data,view,emit,accept=()=>true){
 const visible=new Set();
 let groups=groupCache.get(data);
 if(!groups){
  const records=new Map();
  for(const face of bridgeCityFaces(data)){
   const key=face.parcel??face.id;
   if(!records.has(key))records.set(key,[]);records.get(key).push(face);
  }
  groups=[...records.values()].map(faces=>{
   let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
   for(const face of faces)for(const [x,,z] of face.vertices){x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);}
   return {faces,x:(x0+x1)/2,z:(z0+z1)/2,radius:Math.hypot(x1-x0,z1-z0)/2,context:faces[0].skylineContext};
  });groupCache.set(data,groups);
 }
 for(const group of groups){
  const [x,,z]=view.local([group.x,0,group.z]),r=group.radius;
  if(z+r<view.near||z-r>8500||Math.abs(x)>r+(z+r)*view.width/(2*view.focal))continue;
  const silhouette=group.context&&view.fastSkyline;
  if(silhouette){
   const contextHeight=group.context.height;
   // Street facades already cover nearby blocks. Do not spend a frame drawing
   // sub-pixel low-rise roofs behind them; preserve the tall skyline silhouettes.
   if(contextHeight<25&&z>1100||contextHeight<60&&z>2200||contextHeight*view.focal/Math.max(1,z)<2.5)continue;
  }
  // Resolve the side walls and real footprint of prominent background towers.
  if(silhouette&&(group.context.height<65||r*view.focal/Math.max(1,z)<12)){
   const face=group.faces[0];if(!accept(face.id,face.vertices))continue;
   const {polygon,height}=group.context,points=[];
   for(const [x,z] of polygon)for(const y of [2.5,height]){
    const p=view.local([x,y,z]);if(p[2]<view.near)continue;points.push(view.project(p));
   }
   if(points.length!==polygon.length*2)continue;
   const l=Math.min(...points.map(p=>p.x)),r=Math.max(...points.map(p=>p.x)),
    t=Math.min(...points.map(p=>p.y)),b=Math.max(...points.map(p=>p.y));
   if(r<0||l>view.width||b<0||t>view.height)continue;
   const depth=points.reduce((n,p)=>n+p.depth/points.length,0),haze=Math.min(.38,Math.max(0,(depth/52-800)/8700));
   const color=face.color.map((v,i)=>i===3?v:v*(1-haze)+[.51,.65,.76][i]*haze);
   emit([[l,t],[r,t],[r,b],[l,b]].map(([x,y])=>({x,y,depth})),color,face.material,face.uv??baseUV);
   visible.add(face.id);continue;
  }
 const winding=view.fastSkyline?group.faces[0].parcel?.winding:0;
 for(const {vertices,id,color,material,uv=baseUV,skylineContext,detailRange} of group.faces){
  if(detailRange&&z>detailRange)continue;
  if(skylineContext||winding){
   const [a,b,c]=vertices;
   if(Math.abs(a[1]-c[1])<.001){if(view.camera[1]<=a[1])continue;}
   else if(((view.camera[0]-a[0])*(b[2]-a[2])+(view.camera[2]-a[2])*(a[0]-b[0]))*(winding||1)<=0)continue;
  }
  if(!accept(id,vertices))continue;
  const local=vertices.map(view.local);
  if(local.every(p=>p[2]<view.near)||local.every(p=>p[2]>8500))continue;
  const clipped=local.some(p=>p[2]<view.near);
  const points=clipped?clipBridgeFace(local.map((p,i)=>[...p,...uv[i]]),view.near):local;
  if(points.length<3)continue;
  const screen=points.map(view.project);
  if(screen.every(p=>p.x<0)||screen.every(p=>p.x>view.width)||screen.every(p=>p.y<0)||screen.every(p=>p.y>view.height))continue;
  const tint=screen.reduce((sum,p)=>sum+p.depth/screen.length,0)/52;
  const haze=Math.min(.38,Math.max(0,(tint-800)/8700));
  const shaded=color.map((v,i)=>i===3?v:v*(1-haze)+[.51,.65,.76][i]*haze);
  if(id!=='riverfront')visible.add(id);
  emit(screen,shaded,material,clipped?points.map(p=>p.slice(3,5)):uv);
 }
 }
 return visible;
}

export function clipBridgeFace(input,near){
 const out=[];
 for(const [i,a] of input.entries()){
  const b=input[(i+1)%input.length],ok=a[2]>=near,next=b[2]>=near;
  if(ok)out.push(a);
  if(ok!==next){
   const t=(near-a[2])/(b[2]-a[2]);
   out.push(a.map((v,j)=>lerp(v,b[j],t)));
  }
 }
 return out;
}
