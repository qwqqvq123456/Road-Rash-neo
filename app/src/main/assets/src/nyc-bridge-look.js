import {drawNYCBridges,nycBridgeGround} from './nyc-bridges.js?v=1.49';
import {bridgeFrame,bridgeWorldX,bridgeDeckY} from './nyc-road-survey.js?v=1.49';
import {bridgeAxis,geoPoint,bridgeWorldView,drawRiverCity,clipBridgeFace,empireStateSite,empireStreetDetailRange} from './nyc-bridge-landmarks.js?v=sun32';
import {parkSkylineVisible} from './nyc-park-towers.js?v=1.52';
import {eastRiverBanks} from './nyc-bridge-shore.js?v=1.15';
import {drawWaterfront} from './nyc-bridge-waterfront.js?v=1.15';
import {nycCarFrame} from './nyc-car-art.js?v=city-feedback28';
import {skylineLandBands} from './nyc-skyline-ground.js?v=1.48';

const modes={'brooklyn-waterfront':'布鲁克林大桥 / 河岸望下城','brooklyn-promenade':'布鲁克林大桥 / 木栈道望曼哈顿',
 'brooklyn-roadway':'布鲁克林大桥 / 机动车道望曼哈顿','brooklyn-pier1':'布鲁克林大桥公园 / 一号码头',
 'park-towers':'中央公园南望 / 第57街高层',
 'hudson-yards':'哈德逊广场 / 10号与30号楼','manhattan-dumbo':'曼哈顿大桥 / DUMBO 华盛顿街','midtown-skyline':'哈德逊河 / 中城全景'};
export const bridgeViewName=mode=>modes[mode]??null;
export const viewableBridge=(data,sample)=>data?.bridges?.find(b=>sample>b.firstSample-38&&sample<b.lastSample+38);
// Shore scenery overlaps the street on both approaches.
export function riverSceneWeight(bridge,sample){
 if(!bridge)return 0;
 const t=Math.max(0,Math.min(1,(sample-bridge.firstSample+38)/34,(bridge.lastSample+38-sample)/34));
 return t*t*(3-2*t);
}
const referenceGeometry=new WeakMap();
const referenceStore=data=>{if(!referenceGeometry.has(data))referenceGeometry.set(data,new Map());return referenceGeometry.get(data);};
const uv=[[0,0],[1,0],[1,1],[0,1]],white=[1,1,1,1];
const normalized=(x,z)=>{const m=Math.hypot(x,z);return [x/m,z/m];};

export function bridgeSky(renderer){
 if(renderer.eastRiverSky)return renderer.eastRiverSky;
 const c=document.createElement('canvas');c.width=384;c.height=256;
 const g=c.getContext('2d'),grad=g.createLinearGradient(0,0,0,256);
 grad.addColorStop(0,'#377bc2');grad.addColorStop(.5,'#76aedb');grad.addColorStop(1,'#e2e8e8');
 g.fillStyle=grad;g.fillRect(0,0,384,256);
 g.save();g.scale(1,.19);
 for(const [x,y,r] of [[50,390,122],[297,598,145],[213,690,99],[44,1030,172]]){
  const cloud=g.createRadialGradient(x,y,0,x,y,r);
  cloud.addColorStop(0,'#eef2f565');cloud.addColorStop(1,'#eef2f500');
  g.fillStyle=cloud;g.fillRect(x-r,y-r,2*r,2*r);
 }
 g.restore();
 const texture=renderer.texture(c);renderer.setTextureDetail(texture,0,true);
 return renderer.eastRiverSky=texture;
}

function queueFace(queue,points,color,material,uvs=uv){
 if(points.length<3||points.some(p=>!p))return;
 const add=(pts,map)=>queue.push({pts,color,material,map,order:pts.reduce((a,p)=>a+p.depth/4,0)});
 if(points.length===4)add(points,uvs);
 else for(let i=1;i<points.length-1;i++){
  const indexes=[0,i,i+1,i+1];add(indexes.map(i=>points[i]),indexes.map(i=>uvs[i]));
 }
}

export function drawRaceBridgeCity(renderer,scene,data,bridge,emit){
 const s=scene.cameraProgress/256,axis=bridgeAxis(data,bridge),unit=bridge.lateralUnits??52.49;
 const frame=bridgeFrame(bridge,s),shift=bridge.id==='brooklyn'?bridgeWorldX(frame,0):0;
 const [gx,gz]=axis.station(s,(scene.cameraX-shift)/unit);
 const a=data.route[Math.floor(s)-1],b=data.route[Math.floor(s)+3];
 const heading=normalized(b[0]-a[0],b[1]-a[1]);
 const aboveWater=-nycBridgeGround(data,s)/unit;
 const camera=[gx,Math.max(18,aboveWater)+scene.cameraY/unit,gz];
 const view=bridgeWorldView(data,camera,heading,renderer.w,renderer.h,{
  focal:renderer.w*.67*(scene.lens??1),horizon:(90+scene.skylineLift)*scene.sy,depthUnit:unit,fastSkyline:true,
 });
 const draws=[];
 const halfView=view.width/(2*view.focal);
 const coast=(vertices,color,material,uvs=uv)=>{
  // Reject only faces entirely outside one common frustum plane.
  let outside=7,clipped=false;
  const local=vertices.map(p=>{
   const point=view.local(p),x=point[0],z=point[2];
   outside&=(z<view.near?1:0)|(x< -halfView*z?2:0)|(x>halfView*z?4:0);
   if(z<view.near)clipped=true;
   return point;
  });
  if(outside)return;
  if(!clipped){queueFace(draws,local.map(view.project),color,material,uvs);return;}
  const polygon=clipBridgeFace(local.map((p,i)=>[...p,...uvs[i]]),view.near);
  if(polygon.length>=3)queueFace(draws,polygon.map(view.project),color,material,polygon.map(p=>p.slice(3,5)));
 };
 // The race camera and the reference camera see the same East River banks.
 // Leave the water below the georeferenced seawalls and building footings.
 const water=(x,z)=>[gx+heading[1]*x+heading[0]*z,0,gz-heading[0]*x+heading[1]*z];
 for(let d=8;d<9000;d*=1.36){
  const far=d*1.36,edge=d*2,farEdge=far*2;
  const patch=[water(-edge,d),water(edge,d),water(farEdge,far),water(-farEdge,far)];
  // Anchor ripples to the river even as the camera advances along the deck.
  coast(patch,[.87,.99,1.08,1],'water',patch.map(([x,,z])=>[x/24,z/23]));
 }
 draws.sort((a,b)=>b.order-a.order);
 for(const {pts,color,material,map} of draws)emit(pts,color,material,map);
 draws.length=0;
 drawBanks(data,coast);
 drawWaterfront(data,heading,coast);
 const names=drawRiverCity(data,view,(p,c,m,u)=>queueFace(draws,p,c,m,u),
   (id,p)=>!id.startsWith('times-')&&Math.hypot(p[0][0]-gx,p[0][2]-gz)>70);
 draws.sort((a,b)=>b.order-a.order);
 for(const {pts,color,material,map} of draws)emit(pts,color,material,map);
 return names;
}

const downtownTowers=new Set(['one-world-trade','3-world-trade','4-world-trade','7-world-trade',
 '8-spruce','woolworth','56-leonard','25-park-row','28-liberty','one-liberty','130-william',
 '375-pearl','one-manhattan-square','brooklyn-point','9-dekalb','olympia-dumbo','one-clinton','dumbo-clocktower']);

export function drawMidtownLandmark(scene,data,width,height,emit){
 const s=scene.cameraProgress/256,i=Math.floor(s),a=data.route[i],b=data.route[i+1];
 if(!a||!b)return new Set();
 const fraction=s-i,unit=256/data.metresPerSample;
 const h=data.headings[i],delta=(data.headings[i+1]??h)-h;
 const heading=h+fraction*Math.atan2(Math.sin(delta),Math.cos(delta));
 const forward=[Math.sin(heading),Math.cos(heading)];
 const x=a[0]+(b[0]-a[0])*fraction+forward[1]*scene.cameraX/unit;
 const z=a[1]+(b[1]-a[1])*fraction-forward[0]*scene.cameraX/unit;
 const [empireX,empireZ]=geoPoint(data,...empireStateSite);
 const empire=Math.hypot(x-empireX,z-empireZ)>empireStreetDetailRange;
 const park=parkSkylineVisible(data,s);
 const [wtcX,wtcZ]=geoPoint(data,40.71274,-74.01338);
 const downtown=data.loop&&Math.hypot(x-wtcX,z-wtcZ)<3600;
 const crossings=data.loop?.squareCrossings;
 const northSquare=!scene.streetView&&crossings?.length&&s>=crossings[0]+2&&s<=crossings[6]+12;
 const midtown=data.loop&&z> -4400;
 if(!empire&&!park&&!northSquare&&!downtown&&!midtown)return new Set();
 const baseY=data.roadElevations?.[i]??0,nextY=data.roadElevations?.[i+1]??baseY;
 const camera=[x,scene.cameraY/unit+(baseY+(nextY-baseY)*fraction)/40,z];
 const view=bridgeWorldView(data,camera,forward,width,height,{
  focal:width*.67*(scene.lens??1),horizon:(90+scene.skylineLift)*scene.sy,depthUnit:unit,fastSkyline:true,
 });
 const faces=[];
 const visible=drawRiverCity(data,view,(p,c,m,u)=>queueFace(faces,p,c,m,u),
  (id,vertices)=>downtown&&downtownTowers.has(id)&&Math.hypot(vertices[0][0]-x,vertices[0][2]-z)>100||id==='empire-state'&&empire||
    park&&['park-skyline-1090180','park-skyline-1023728','park-skyline-1088565','park-skyline-1090184'].includes(id)||
    (id.startsWith('skyline-context-')||id.startsWith('park-skyline-'))&&
      Math.hypot(vertices[0][0]-x,vertices[0][2]-z)>1200&&Math.hypot(vertices[0][0]-x,vertices[0][2]-z)<5800||
    northSquare&&(id.startsWith('times-')||id==='park-skyline-1090180')||
    id.startsWith('landmark-')&&Math.hypot(vertices[0][0]-x,vertices[0][2]-z)>65&&
      Math.hypot(vertices[0][0]-x,vertices[0][2]-z)<5800);
 faces.sort((a,b)=>b.order-a.order);
 for(const {pts,color,material,map} of faces)emit(pts,color,material,map);
 return visible;
}

const bankGeometry=new WeakMap();

function harbor(data,camera,heading,water,shore,tick){
 const world=(x,z,y=0)=>[camera[0]+heading[1]*x+heading[0]*z,y,camera[2]-heading[0]*x+heading[1]*z];
 for(let z=2.26;z<3400;){
  const far=z+Math.max(3,z*.13),count=18;
  for(let i=0;i<count;i++){
   const a=(i/count-.5)*z*2.9,b=((i+1)/count-.5)*z*2.9;
   const c=(i/count-.5)*far*2.9,d=((i+1)/count-.5)*far*2.9;
   water([world(a,z),world(b,z),world(d,far),world(c,far)],[1.10,1.19,1.24,1],'water',
     [[a/21,z/19],[b/21,z/19],[d/21,far/19],[c/21,far/19]].map(([u,v])=>[u+tick*.00019,v]));
  }
  z=far;
 }
 // Slightly brighter wave crests remain visible where the far mip level
 // softens the photographed ripples almost to a uniform color.
 for(let i=0;i<215;i++){
  const z=10+i*2.52,x=(Math.sin(i*7.41)*.91)*z,w=.55+(i%7)*.21;
  water([world(x-w,z,.035),world(x+w,z+.09,.035),world(x+w,z+.30,.035),world(x-w,z+.16,.035)],
    [.77,.87,.89,.17+(i%5)*.035]);
 }
 drawBanks(data,shore);
}

export function drawBanks(data,shore){
 let banks=bankGeometry.get(data);
 if(!banks){
  banks=eastRiverBanks.map(({points,...bank})=>({...bank,points:points.map(p=>geoPoint(data,...p))}));
  bankGeometry.set(data,banks);
 }
 const nw=geoPoint(data,40.749,-74.030),se=geoPoint(data,40.672,-73.934);
 for(const {points,triangles,shoreCount} of banks){
  for(const [a,b,c] of triangles){
   const ground=[a,b,c,c].map(i=>[points[i][0],2.5,points[i][1]]);
   shore(ground,[.94,.94,.91,1],'city-ground',ground.map(([x,,z])=>[(x-nw[0])/(se[0]-nw[0]),(z-nw[1])/(se[1]-nw[1])]));
  }
  for(let i=0;i<shoreCount-1;i++){
   const [x,z]=points[i],[a,b]=points[i+1],length=Math.hypot(a-x,b-z);
   const nx=(z-b)*5/length,nz=(a-x)*5/length;
   shore([[x,2.57,z],[a,2.57,b],[a+nx,2.57,b+nz],[x+nx,2.57,z+nz]],
    [.59,.58,.52,1],'concrete',[[0,0],[length/7,0],[length/7,1],[0,1]]);
   shore([[x,2.65,z],[a,2.65,b],[a,-2,b],[x,-2,z]],[.64,.60,.53,1],'stone',
    [[0,0],[length/8,0],[length/8,.52],[0,.52]]);
  }
 }
}

function ferry(data,emit,tick){
 const [base,z]=geoPoint(data,40.7055,-73.9965);
 const x=base-(tick%1100)*.052;
 const hull=[[x-16,1.8,z-3],[x+13,1.8,z-3],[x+18,1.8,z],[x+12,1.8,z+3],[x-16,1.8,z+3]];
 const deck=hull.map(([x,,z])=>[x,3.5,z]);
 for(let i=0;i<hull.length;i++){
  const j=(i+1)%hull.length;
  emit([deck[i],deck[j],hull[j],hull[i]],[.81,.85,.84,1]);
 }
 for(const side of [-1,1]){
  const zz=z+side*2.3;
  emit([[x-12,6.0,zz],[x+10,6.0,zz],[x+12,3.5,zz],[x-13,3.5,zz]],[.89,.89,.81,1]);
  for(let j=0;j<8;j++){
   const l=x-11+j*2.68;
   emit([[l,5.4,zz+side*.05],[l+1.96,5.4,zz+side*.05],[l+2.02,4.4,zz+side*.05],[l,4.4,zz+side*.05]],[.085,.18,.23,1]);
  }
 }
 emit([[x-12,6,z-2.3],[x+10,6,z-2.3],[x+10,6,z+2.3],[x-12,6,z+2.3]],white);
 for(const s of [-1,1])emit([[x-15,.08,z+s*2.4],[x-63,.08,z+s*10],[x-85,.08,z+s*13],[x-17,.08,z+s*3.4]],[.79,.89,.90,.58]);
}

function dumboCorridor(camera,heading,emit,assets){
 const world=(x,y,z)=>[camera[0]+heading[1]*x+heading[0]*z,y,camera[2]-heading[0]*x+heading[1]*z];
 const q=(pts,c,m,u)=>emit(pts.map(([x,y,z])=>world(x,y+2.5,z)),c,m,u);
 for(let z=-7;z<161;z+=12){
  q([[-9,.13,z],[9,.13,z],[9,.13,z+12],[-9,.13,z+12]],[.67,.65,.61,1],'cobble',
    [[0,z/5],[3,z/5],[3,(z+12)/5],[0,(z+12)/5]]);
  for(const side of [-1,1]){
   q([[side*9,.25,z],[side*13,.25,z],[side*13,.25,z+12],[side*9,.25,z+12]],[.65,.61,.56,1],'concrete');
  }
 }
 for(const side of [-1,1])for(const [j,[start,end,h]] of [[-22,60,25],[70,115,23],[126,162,19]].entries()){
  const x=side*(11+j*.62),outside=x+side*17;
  const stone=side===1?[.68,.35,.27,1]:[.61,.52,.43,1],sill=side===1?[.62,.40,.32,1]:[.52,.46,.39,1];
  q([[x,h,start],[x,h,end],[x,.23,end],[x,.23,start]],stone,'brick-wall',[[0,0],[(end-start)/2.08,0],[(end-start)/2.08,h/2.24],[0,h/2.24]]);
  q([[x,h,end],[outside,h,end],[outside,.23,end],[x,.23,end]],sill,'brick-wall');
  for(const y of [3.10,h-1,h-.34])q([[x-side*.42,y+.20,start],[x-side*.42,y+.20,end],[x-side*.42,y,end],[x-side*.42,y,start]],sill);
  for(let z=start+2;z<end-3;z+=4.4){
   for(let y=4.5;y<h-2;y+=4.7){
    const glass=x-side*.06,width=1.63,height=2.45;
    q([[glass,y+height,z],[glass,y+height,z+width],[glass,y,z+width],[glass,y,z]],
      side===1?[.14,.20,.22,1]:[.12,.14,.17,1]);
    q([[glass-side*.03,y+.94,z+.12],[glass-side*.03,y+.94,z+width-.12],[glass-side*.03,y+.22,z+width-.12],[glass-side*.03,y+.22,z+.12]],
      [.22,.29,.33,1]);
    q([[glass,y+.04,z-.13],[glass,y+.04,z+width+.13],[glass,y-.16,z+width+.13],[glass,y-.16,z-.13]],sill);
    if(side===1&&Math.round(z)%3===0){
     q([[x-1.15,y+.78,z-.42],[x-1.15,y+.78,z+2.45],[x-1.15,y+.65,z+2.45],[x-1.15,y+.65,z-.42]],[.27,.24,.20,1]);
     q([[x-1.11,y-.29,z-.42],[x-1.11,y-.29,z+2.45],[x,y-.29,z+2.45],[x,y-.29,z-.42]],[.25,.23,.19,1]);
    }
   }
  }
 }
 // Parked traffic uses exactly the race's photographic directional sprites.
 // The popular reference view is a street canyon, not an empty river camera.
 const looks=['civic-silver','highlander-black','uptown-fit','golf-estate','executive-white'];
 for(const side of [-1,1])for(let i=0;i<5;i++){
  const z=23+i*23+(side<0?6:0),x=side*7.1;
  const yaw=Math.round(((side<0?180:0)-Math.atan2(x,z)*180/Math.PI)*0x1000000/360);
  const frame=nycCarFrame(assets.nycCars,0,yaw,0,looks[(i+(side>0?1:0))%looks.length]);
  if(!frame)continue;
  const scale=.019,w=frame.canvasWidth*scale,left=x-frame.anchorX*scale;
  const top=.15+frame.anchorY*scale,bottom=top-frame.canvasHeight*scale;
  const [u,v,r,b]=frame.uvRect;
  q([[left,top,z],[left+w,top,z],[left+w,bottom,z],[left,bottom,z]],white,frame.image.texture,
    frame.mirror?[[r,v],[u,v],[u,b],[r,b]]:[[u,v],[r,v],[r,b],[u,b]]);
 }
}

export function drawBridgeReference(renderer,data,assets,state,mode){
 if(mode==='midtown-skyline'||mode==='hudson-yards'||mode==='park-towers'){drawSkylineReference(renderer,data,assets,mode);return;}
 const {w,h,gl}=renderer,brooklyn=mode!=='manhattan-dumbo',bridge=data.bridges.find(b=>b.id===(brooklyn?'brooklyn':'manhattan'));
 const axis=bridgeAxis(data,bridge),unit=bridge.lateralUnits??52.49;
 const waterfront=mode==='brooklyn-waterfront',promenade=mode==='brooklyn-promenade',roadway=mode==='brooklyn-roadway',pier=mode==='brooklyn-pier1';
 const camStation=bridge.towerSamples[0]+(bridge.towerSamples[1]-bridge.towerSamples[0])*.51;
 const frame=bridgeFrame(bridge,camStation);
 const roadOffset=roadway?(bridgeWorldX(frame,-610)-bridgeWorldX(frame,0))/unit:0;
 const [x,z]=pier?geoPoint(data,40.70171,-74.0003):waterfront?geoPoint(data,40.70482,-73.98994):
  roadway||promenade?axis.station(camStation,roadway?roadOffset:1.68):geoPoint(data,40.702035,-73.989659);
 const [targetX,targetZ]=pier?geoPoint(data,40.70320,-73.9951):waterfront?geoPoint(data,40.70832,-74.00113):
  roadway||promenade?axis.station(bridge.towerSamples[0],roadway?roadOffset+25:-18):axis.a;
 const heading=normalized(targetX-x,targetZ-z),camera=[x,pier?14.8:waterfront?4.3:roadway?42.1:promenade?45.8:3.7,z];
 const view=bridgeWorldView(data,camera,heading,w,h,{focal:w*(pier?1.10:waterfront?1.22:roadway?.77:promenade?.83:1.65),
  horizon:h*(pier?.66:waterfront?.68:roadway?.57:promenade?.66:.80)});
 const water=[],land=[];
 const cacheKey=mode+':'+w+':'+h,store=referenceStore(data),cached=!brooklyn&&store.get(cacheKey);
 let world=cached?cached.faces:[];
 const put=(list,vertices,color,material,uvs=uv)=>{
  const clipped=clipBridgeFace(vertices.map((p,i)=>[...view.local(p),...uvs[i]]),view.near);
  if(clipped.length>=3)queueFace(list,clipped.map(view.project),color,material,clipped.map(p=>p.slice(3,5)));
 };
 const shape=(...args)=>put(world,...args);
 const tick=state.tick??0;
 gl.clearColor(.47,.68,.82,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 renderer.collectingFrame=true;
 renderer.quad([[0,0],[w,0],[w,h],[0,h]],white,bridgeSky(renderer));
 harbor(data,camera,heading,(...args)=>put(water,...args),(...args)=>put(land,...args),tick);
 if(brooklyn)drawWaterfront(data,heading,shape);
 const found=cached?cached.found:drawRiverCity(data,view,(...args)=>queueFace(world,...args),
   (id,p)=>brooklyn?id!=='empire-state':id==='empire-state'||Math.hypot(p[0][0]-camera[0],p[0][2]-camera[2])>1600);
 if(!promenade&&brooklyn)ferry(data,shape,tick);
 if(!brooklyn&&!cached)dumboCorridor(camera,heading,shape,assets);
 const station=promenade||roadway?camStation:(bridge.towerSamples[0]+bridge.towerSamples[1])*.5;
 const project=(progress,lateral,y)=>{
  const s=progress/256,frame=bridgeFrame(bridge,s);
  const axisOffset=brooklyn?bridgeWorldX(frame,lateral)-bridgeWorldX(frame,0):bridgeWorldX(frame,lateral);
  const [x,z]=axis.station(s,axisOffset/unit);
  const t=(s-bridge.towerSamples[0])/(bridge.towerSamples[1]-bridge.towerSamples[0]);
  const overWater=brooklyn?36.6:34;
  const swell=Math.max(0,1-(2*t-1)**2)*(brooklyn?3.6:4);
  const p=view.local([x,Math.max(16,overWater+swell-Math.max(0,Math.abs(t-.5)-.5)*21)+(y+bridgeDeckY(frame,lateral))/(brooklyn?unit:40),z]);
  return p[2]>view.near?view.project(p):null;
 };
 if(!cached)drawNYCBridges({bridgeProject:project,cameraProgress:station*256,architectureRange:400},data,(points,color,_,item)=>
  queueFace(world,points,color,item.material,item.uvs),
 {viewBridge:bridge.id,viewRange:[(bridge.towerSamples[0]-88)*256,(roadway?camStation-.68:bridge.towerSamples[1]+88)*256]});
 if(!brooklyn&&!cached)store.set(cacheKey,{faces:world,found});
 if(promenade){
  const cast=assets.spectatorCast?.spectators??[];
  for(const [i,[distance,side]] of [[16,1],[24,-1],[26,1],[42,-1],[55,1],[62,1],[71,-1],[82,1],[86,-1]].entries()){
   const frame=cast[(i*7)%cast.length]?.nycFrames[0],image=frame&&assets.trafficImages.get(frame.file);
   const foot=project((camStation-distance/data.metresPerSample)*256,-36+side*72,163);
   if(!foot||!image)continue;
   const metrePixels=view.focal/(foot.depth/52),height=metrePixels*(1.61+i%4*.065);
   const scale=height/frame.canvasHeight,left=foot.x-frame.anchorX*scale,right=left+frame.canvasWidth*scale;
   const top=foot.y-height,[u,v,a,b]=frame.uvRect??[0,0,1,1];
   queueFace(world,[{...foot,x:left,y:top},{...foot,x:right,y:top},{...foot,x:right},{...foot,x:left}],
     [.83,.84,.85,1],image.texture,[[u,v],[a,v],[a,b],[u,b]]);
  }
 }
 for(const list of [water,land,world]){
  list.sort((a,b)=>b.order-a.order);
  for(const {pts,color,material,map} of list){
   if(pts.every(p=>p.x<0)||pts.every(p=>p.x>w)||pts.every(p=>p.y<0)||pts.every(p=>p.y>h))continue;
   const texture=typeof material==='string'?assets.nycBridgeMaterials?.[material]?.texture:material??undefined;
   renderer.quad(pts.map(p=>[p.x,p.y]),color,texture,false,0,map,list!==water?pts.map(p=>p.depth):null);
  }
 }
 renderer.collectingFrame=false;renderer.flush();
 Object.assign(renderer.canvas.dataset,{worldProjection:'EastRiverReference',squareReferenceMode:mode,bridgeReferenceLandmarks:[...found].join(',')});
}

function drawSkylineReference(renderer,data,assets,mode){
 const {w,h,gl}=renderer,close=mode==='hudson-yards',park=mode==='park-towers',
  [x,z]=geoPoint(data,...(park?[40.7711,-73.9811]:close?[40.7495,-73.9988]:[40.75200,-74.01400])),
  [tx,tz]=geoPoint(data,...(park?[40.7652,-73.9794]:close?[40.7536,-74.0015]:[40.75945,-73.97715]));
 const heading=normalized(tx-x,tz-z),camera=[x,park?215:close?125:335,z];
 const view=bridgeWorldView(data,camera,heading,w,h,{focal:w*(park?.93:close?.95:.80),horizon:h*(park?.81:close?.70:.31)});
 gl.clearColor(.47,.68,.82,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);renderer.collectingFrame=true;
 renderer.quad([[0,0],[w,0],[w,h],[0,h]],white,bridgeSky(renderer));
 const ground=[];
 const groundFace=(vertices,color,material,uvs)=>{
  const clipped=clipBridgeFace(vertices.map((p,i)=>[...view.local(p),...uvs[i]]),view.near);
  if(clipped.length>=3)queueFace(ground,clipped.map(view.project),color,material,clipped.map(p=>p.slice(3,5)));
 };
 const water=[[-9000,0,-8000],[9000,0,-8000],[9000,0,9000],[-9000,0,9000]];
 groundFace(water,[.56,.70,.74,1],null,[[0,0],[1,0],[1,1],[0,1]]);
 const waterFaceCount=ground.length;
 const [west,north]=geoPoint(data,40.820,-74.045),[east,south]=geoPoint(data,40.700,-73.925);
 for(let i=1;i<skylineLandBands.length;i++){
  const [a,left,right]=skylineLandBands[i-1],[b,ll,rr]=skylineLandBands[i];
  const p=[[left,.1,a],[right,.1,a],[rr,.1,b],[ll,.1,b]];
  groundFace(p,[.98,.98,.96,1],'skyline-ground',p.map(([x,,z])=>[(x-west)/(east-west),(z-north)/(south-north)]));
 }
 const waterFaces=ground.splice(0,waterFaceCount);
 ground.sort((a,b)=>b.order-a.order);ground.unshift(...waterFaces);
 const savedGroundTexture=renderer.bridgeGroundTexture;
 renderer.bridgeGroundTexture=assets.nycBridgeMaterials?.['skyline-ground']?.texture;
 // Coplanar water and land use painter order. Keep reciprocal-depth UVs,
 // but do not let tiny depth-rounding differences punch water holes in land.
 gl.depthMask(false);
 for(const {pts,color,material,map} of ground){
  const texture=material?assets.nycBridgeMaterials?.[material]?.texture:undefined;
  renderer.quad(pts.map(p=>[p.x,p.y]),color,texture,false,0,map,pts.map(p=>p.depth));
 }
 renderer.collectingFrame=false;renderer.flush();gl.depthMask(true);
 renderer.bridgeGroundTexture=savedGroundTexture;renderer.collectingFrame=true;
 const cacheKey=mode+':'+w+':'+h,store=referenceStore(data),cached=store.get(cacheKey);
 const faces=cached?cached.faces:[],found=cached?cached.found:drawRiverCity(data,view,(p,c,m,u)=>queueFace(faces,p,c,m,u),
  (id,p)=>Math.hypot(p[0][0]-x,p[0][2]-z)>110);
 if(!cached){faces.sort((a,b)=>b.order-a.order);store.set(cacheKey,{faces,found});}
 for(const {pts,color,material,map} of faces){
  const texture=typeof material==='string'?assets.nycBridgeMaterials?.[material]?.texture:material??undefined;
  renderer.quad(pts.map(p=>[p.x,p.y]),color,texture,false,0,map,pts.map(p=>p.depth));
 }
 renderer.collectingFrame=false;renderer.flush();
 Object.assign(renderer.canvas.dataset,{worldProjection:'NYCSkylineReference',squareReferenceMode:mode,
  bridgeReferenceLandmarks:[...found].join(',')});
}
