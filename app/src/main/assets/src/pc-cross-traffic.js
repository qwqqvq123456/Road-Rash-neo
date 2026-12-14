// Original RSEC traffic-light controller -> cross-street vehicle requests.
// ROADRASH.EXE 0x41eca0 / 0x41ef60 / 0x41f040 -> 0x44df60.
// Uses source sectionData intervals, not invented periodic intersections.
import {createCombatRandom} from './pc-combat.js?v=city-feedback28';
import {trafficCarDecision} from './pc-car-follow.js?v=city-feedback28';
const div=(a,b)=>Math.trunc(a/b)|0,mul=Math.imul,clamp=(a,b,c)=>Math.max(b,Math.min(c,a));
const sectionKey=section=>[section.start,section.end,...section.bytes,section.routeMask??3].join(':');
function nodeAt(route,progress){
 const i=clamp(progress>>8,0,route.sampleCount-1),b=i*6;
 return {index:i,left:route.surface[b],right:route.surface[b+1],
  center:route.surface[b]+div(mul(route.widths[i*2],250),256),outerLeft:route.surface[b+2],outerRight:route.surface[b+3],flags:route.surface[b+4],kind:route.surface[b+5]};
}
export function sourceIntersections(route){
 const result=[],data=route.sectionData??[];
 for(let i=0;i<route.sampleCount;){
  const bytes=data.slice(i*4,i*4+4),roadKind=nodeAt(route,i*256).kind;
  const routeMask=route.collisionMasks?.[i]??3;let j=i+1;
  while(j<route.sampleCount&&data.slice(j*4,j*4+4).every((v,k)=>v===bytes[k])&&
   nodeAt(route,j*256).kind===roadKind&&(route.collisionMasks?.[j]??3)===routeMask)j++;
  if(bytes.length===4&&bytes[0]>=1&&bytes[0]<=3&&bytes[1]>0){
   const section={start:i*256,end:(j-1)*256,kind:bytes[0],lanes:bytes[1],bytes};
   //454c80 makes separate low-bit1/2 road nodes while453030 state+1c
   //is2.41eca0's special condition additionally requires LIHR kind4.
   //LIHR on an ordinary joined road uses the ordinary controller.
   if(roadKind===4)Object.assign(section,{roadKind,routeMask,specialFork:routeMask===1||routeMask===2});
   else if(routeMask!==3)section.routeMask=routeMask;
   result.push(section);
  }
  i=j;
 }
 return result;
}
function controller(section,route){
 //41eca0: only a two-road LIHR controller with RSEC byte3==0 has
 //75/0/240 timings. Its byte3!=0 variant keeps600/180/780 but still
 //has no cross-axis lights. In particular LIHR alone is insufficient.
 const make=direction=>{
  const progress=(direction===1||direction===2)?section.start+0xb0:section.end-256+0x50;
  const node=nodeAt(route,progress),next=nodeAt(route,progress+256),right=direction===0||direction===1;
  const center=div((right?node.right:node.left)+(right?node.outerRight:node.outerLeft),2);
  const nextCenter=div((right?next.right:next.left)+(right?next.outerRight:next.outerLeft),2);
  return {direction,section,phase:(~direction&1)*2,elapsed:780,progress,
   lateral:mul(center,256)+div(mul(mul(nextCenter-center,256),progress&255),256)};
 };
 return {section,durations:section.specialFork&&section.bytes[3]===0?[75,0,240]:[600,180,780],lights:
  [...(div(route.widths[(section.end>>8)*2+1],256)>0?[make(0)]:[]),
   ...(div(route.widths[(section.start>>8)*2],256)>0?[make(2)]:[]),
   ...(!section.specialFork?(section.kind===1?[make(1),make(3)]:[make(section.kind===2?3:1)]):[])]};
}
export class PCCrossTraffic{
 constructor(route,{random=createCombatRandom(1)}={}){this.random=random;this.active=new Map();this.setRoute(route);}
 setRoute(route){
  this.route=route;this.sections=sourceIntersections(route);
  //Keep elapsed phases of unchanged source sections, discard controllers
  //belonging to the route that the player has just left.
  const retained=new Set(this.sections.map(sectionKey));
  for(const key of this.active.keys())if(!retained.has(key))this.active.delete(key);
 }
 inheritShared(other,mapProgress){
  if(!other||other===this)return;
  for(const old of other.active.values()){
   const start=mapProgress(old.section.start),end=mapProgress(old.section.end);
   if(start==null||end==null)continue;
   const section=this.sections.find(s=>s.start===start&&s.end===end&&
    s.bytes.every((b,i)=>b===old.section.bytes[i])&&
    (s.routeMask??3)===(old.section.routeMask??3));
   if(!section)continue;
   const current=this.active.get(sectionKey(section))??controller(section,this.route);
   for(const light of current.lights){
    const previous=old.lights.find(l=>l.direction===light.direction);
    if(previous){light.elapsed=previous.elapsed;light.phase=previous.phase;}
   }
   this.active.set(sectionKey(section),current);
  }
 }
 residentLight(light,mapProgress){
  if(!light?.section)return null;
  const start=mapProgress(light.section.start),end=mapProgress(light.section.end);
  if(start==null||end==null)return null;
  const matching=[...this.active.values()].find(c=>c.section.start===start&&c.section.end===end&&
   c.section.bytes.every((b,i)=>b===light.section.bytes[i])&&
   (c.section.routeMask??3)===(light.section.routeMask??3));
  return matching?.lights.find(l=>l.direction===light.direction)??null;
 }
 tick(playerProgress,tick,{near=playerProgress-0x2f00,far=playerProgress+0x4f00}={}){
  const requests=[];
  for(const section of this.sections){
   const key=sectionKey(section);
   if(section.start>far||section.end<near)continue;
   let c=this.active.get(key);
   if(!c){c=controller(section,this.route);this.active.set(key,c);}
   for(const light of c.lights){
    light.elapsed++;
    if(light.progress<near+0x100||light.progress>far-0x200)continue;
    while(c.durations[light.phase]<light.elapsed){
     light.elapsed-=c.durations[light.phase];light.phase=(light.phase+1)%3;
     if(light.phase!==0||!(tick&8)||!(light.direction&1))continue;
     const width=section.kind===1?div(section.lanes,2):section.lanes;
     if(width<1)continue;
     let lane=this.random()%width;
     if(section.kind===1&&light.direction===3)lane+=width;
     const progress=section.start+(lane+1)*256+0x80,node=nodeAt(this.route,progress);
     requests.push({direction:light.direction,lane,progress,
      lateral:(light.direction===3?0x78000:-0x78000)+node.center,
      crossing:true,sourceSection:section,light,modelMask:0x40000});
    }
   }
  }
  return requests;
 }
 longitudinalLight(actor){
  if(actor.direction&1)return actor.light??null;
  //449ce0 forward signal lookup uses the same direction and route axis.
  const speed=(actor.rawSpeed>>9)+(actor.rawSpeed>>12)+(actor.rawSpeed>>7);
  const window=(Math.max(20,(speed*3)|0)*2+128)*16;
  const candidates=[...this.active.values()].flatMap(c=>c.lights).filter(l=>l.direction===actor.direction&&l!==actor.passedLight)
   .map(light=>({light,gap:actor.direction===0?light.progress-actor.progress:actor.progress-light.progress}))
   .filter(v=>v.gap>=0&&v.gap<window).sort((a,b)=>a.gap-b.gap);
  return candidates[0]?.light??null;
 }
 // Registered signals on a retained off-camera route still use the source
 //phase counters. This does not create new controllers or crossing cars.
 advanceResident(){
  for(const controller of this.active.values())for(const light of controller.lights){
   light.elapsed++;
   while(controller.durations[light.phase]<light.elapsed){
    light.elapsed-=controller.durations[light.phase];light.phase=(light.phase+1)%3;
   }
  }
 }
}
/** Attach a source request to the car produced by world.spawnCar(dir,lane,p).
 * Keep the normal 44df60 model filter; City POLICES0 is a legal index7
 * cross-traffic candidate. The final CAR entry alone is source-excluded. */
export function attachCrossCar(actor,request){
 Object.assign(actor,request,{previousProgress:request.progress,previousLateral:request.lateral,
  heading:request.direction===1?0x400000:-0x400000,forwardSpeed:0,lateralSpeed:0,rawSpeed:0});
 actor.contact.halfWidth=0xa000;return actor;
}
/** 0x44e710 cross-axis light/stop subset -> 0x449880/0x4498c0.
 * Called once instead of generic longitudinal car movement. Return false
 * when the original cross-street opening has been left; caller removes it.
 * Shared449a80 obstruction decisions now also apply; fork outer exits
 * remain separate. */
export function stepCrossCar(actor,route,{maximumMPH=25,bodies=[]}={}){
 if(!actor.crossing||!(actor.direction&1))return false;
 const node=nodeAt(route,actor.progress);
 if(!(node.flags&0x20))return false;
 if(actor.stopTicks>0)actor.stopTicks--;
 const decision=trafficCarDecision(actor,bodies,route,{maximumMPH,light:actor.light});
 actor.trafficDecision=decision;
 actor.rawSpeed=Math.max(0,Math.min(decision.targetMPH*100,actor.rawSpeed+decision.acceleration));
 actor.forwardSpeed=0;actor.lateralSpeed=actor.direction===1?actor.rawSpeed:-actor.rawSpeed;
 actor.lateral+=actor.lateralSpeed;
 return true;
}
