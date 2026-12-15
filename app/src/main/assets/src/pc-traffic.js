import {bridgeRoadAt,bridgeTrafficLanes,bridgeTrafficTarget,opposingTrafficOnRaceRamp} from './nyc-bridge-road.js?v=1.18';
// Original CAR/RHZD traffic subset. Source functions and limits are documented
// in analysis/pc/evidence/pc-traffic-and-people-port.md. All positions use the
// same original integer fields as bikes; no display-space placement is used.
import {selectRidingCell} from './rider-pose.js?v=0.64';
import {createCombatRandom} from './pc-combat.js?v=city-feedback28';
import {PCCrossTraffic,attachCrossCar,stepCrossCar} from './pc-cross-traffic.js?v=city-feedback28';
import {longitudinalCarStep} from './pc-car-motion.js?v=0.64';
import {trafficCarDecision,trafficNode} from './pc-car-follow.js?v=city-feedback28';
import {edoRoadHalfWidth,edoTrafficTarget} from './edo-road-profile.js?v=city-feedback28';
import {createEdoTrafficFleet} from './edo-traffic-fleet.js?v=city-feedback28';
import {PCResidentRoads,mapResidentRoad} from './pc-resident-roads.js?v=0.64';
import {nycCarContact} from './nyc-car-art.js?v=city-feedback28';
const div=(a,b)=>Math.trunc(a/b)|0,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function nodeAt(route,p) {
 const i=clamp(p>>8,0,route.sampleCount-1),b=i*6;
 if(route.edoTraffic)return {...trafficNode(route,p),outerLeft:route.surface[b+2],outerRight:route.surface[b+3]};
 const bridge=bridgeRoadAt(route,p/256),lanes=bridge?bridgeTrafficLanes(route,bridge):null;
 return {index:i,center:(route.surface[b]+div(Math.imul(route.widths[i*2],250),256))|0,
  leftLanes:lanes?.leftLanes??div(route.widths[i*2],256),rightLanes:lanes?.rightLanes??div(route.widths[i*2+1],256),
  left:route.surface[b],right:route.surface[b+1],outerLeft:route.surface[b+2],outerRight:route.surface[b+3]};
}
export function sourceTrafficContact(kind='car',crossing=false) {
 return kind==='car'?{type:16,halfWidth:crossing?0xa000:0x4000,halfLength:64,
  halfHeight:0x2300,response:192,weight:1800}:
  {type:32,halfWidth:0x1000,halfLength:16,halfHeight:0x1e00,response:192,weight:100};
}
// 0x451ee0/0x451fc0. The caller may inject a captured original RNG stream.
// The default preserves the source LCG algorithm, not its unresolved global
// seed/call history. The data's original record offsets remain attached.
export function sourceHazardSchedule(data,courseId,route,level=1,random=createCombatRandom(1)) {
 let base=0;const result=[],course=data.courses[courseId];
 for(const segmentId of route.segments) {
  const seg=course.segments[segmentId];let position=0;
  for(const h of seg.hazards) {
   position+=h.interval;
   const local=position+random()%(h.jitter*2+1),level0=level-1;
   const effectiveLevel=h.dynamic&&h.kind>=11?level0-4:level0;
   if(h.level&&level0!==h.level-1)continue;
   if(h.probability+effectiveLevel<random()%10)continue;
   const groups=[null,null,null,null];
   for(const l of seg.loads)if(l.position<=local)groups[l.group]=l.action===1?l.familyId:null;
   const familyId=groups[h.group],model=data.families[String(familyId)]?.[h.familySlot];
   result.push({...h,segmentId,localSample:local,progress:(base+local)*256+(h.dynamic?h.fraction:0),familyId,model});
  }
  base+=seg.length;
 }
 return result.sort((a,b)=>a.progress-b.progress);
}
function spriteFromGroup(model,tag,viewYaw,baseCell=0) {
 const group=model?.groups?.findIndex(g=>g.tag===tag);
 if(group===undefined||group<0)return null;
 const g=model.groups[group];
 const cell=selectRidingCell({groups:model.groups,ridingActions:{0:{group,groupCount:1,cell:baseCell,tag}}},0,{viewYaw,leanAngle:0});
 const image=model.slots[cell?.slot];
 return image?.file&&Number.isFinite(image.anchorX)&&Number.isFinite(image.anchorY)?
  {...cell,...image,model,groupDuration:g.durationTicks,sourceScale:0x200}:null;
}
function animatedTag(model,prefix,tick,loop=true) {
 const groups=model?.groups?.filter(g=>g.tag.startsWith(prefix))??[];
 if(!groups.length)return model?.groups?.some(g=>g.tag==='Stnd')?'Stnd':model?.groups?.[0]?.tag;
 const period=groups.reduce((s,g)=>s+Math.max(1,g.durationTicks),0);
 let t=loop?((tick%period)+period)%period:clamp(tick,0,period-1);
 for(const g of groups){t-=Math.max(1,g.durationTicks);if(t<0)return g.tag;}
 return groups[0].tag;
}
export function plazaAllowsCar(route,progress,direction){
 const zone=route.plazaTraffic, sample=progress/256;
 if(!zone||direction%2||sample<zone.first||sample>=zone.last)return true;
 return sample>=zone.fork&&zone.seventh&&direction===0;
}
export class PCTraffic {
 constructor(data,courseId,route,{level=1,random=createCombatRandom(1),routeSet=null,startProgress=0x3200,appearanceSeed}={}) {
  this.data=data;this.courseId=courseId;this.route=route;this.course=data.courses[courseId];this.random=random;
  if(route.edoTraffic)this.edoVehicle=createEdoTrafficFleet(appearanceSeed??Math.floor(Math.random()*0x100000000));
  this.actors=[];this.policeTriggers=[];this.nextId=0;this.startProgress=startProgress;this.previousProgress=startProgress;
  this.playerProgressBias=0;this.playerLateralBias=0;
  // 0x44db80/0x44dd00: -25 then 6, integer conversion through /256.
  this.opposingCountdown=div(2500*6*60,256);this.forwardCountdown=0;
  this.backCountdown=-this.opposingCountdown;this.interval=this.opposingCountdown;
  this.cityTraffic=courseId==='MANHATTAN'||Boolean(route.edoTraffic);
  if(this.cityTraffic){
    this.interval=Math.round(this.interval*1.65);
    this.opposingCountdown=this.interval;this.backCountdown=-this.interval;
  }
  this.processedHazards=new Set();this.tickCount=0;
  this.residentRoads=routeSet?new PCResidentRoads(routeSet):null;
  this.routeSignals=new Map();
  const allRoute={segments:this.course.segments.map(s=>s.index)};
  this.sourceHazards=sourceHazardSchedule(data,courseId,allRoute,level,random);
  this.setRoute(route);
 }
 setRoute(route){
  const oldRoute=this.route,oldSignals=this.crossTraffic;
  if(oldRoute!==route&&Number.isInteger(this.previousProgress)){
   //44dd90 consumes travel, not the shift between expanded route charts.
   const mapped=mapResidentRoad(oldRoute,route,this.previousProgress);
   if(mapped){
    this.playerProgressBias-=mapped.progress-this.previousProgress;
    this.playerLateralBias-=mapped.lateralDelta;
   }
   this.previousProgress=mapped?.progress??null;
  }
  this.route=route;let base=0;this.hazards=[];
  if(this.residentRoads){
   if(!this.routeSignals.has(route))this.routeSignals.set(route,new PCCrossTraffic(route,{random:this.random}));
   this.crossTraffic=this.routeSignals.get(route);
   this.crossTraffic.inheritShared(oldSignals,p=>mapResidentRoad(oldRoute,route,p)?.progress??null);
   this.syncResidentRoads();
  }else if(this.crossTraffic)this.crossTraffic.setRoute(route);
  else this.crossTraffic=new PCCrossTraffic(route,{random:this.random});
  for(const segmentId of route.segments){
   for(const h of this.sourceHazards??[])if(h.segmentId===segmentId&&!this.processedHazards.has(h.sourceOffset))
    this.hazards.push({...h,progress:(base+h.localSample)*256+h.fraction});
   base+=this.course.segments[segmentId].length;
  }
  this.hazards.sort((a,b)=>a.progress-b.progress);this.hazardCursor=0;
 }
 spawnCar(direction,lane,progress) {
  if(!plazaAllowsCar(this.route,progress,direction))return null;
  const mask=direction===0?0x100000:direction===2?0x80000:0x40000;
  const candidates=this.course.models.slice(0,-1).filter(m=>!(m.directionFlags&0x1c0000)||(m.directionFlags&mask));
  if(!candidates.length)return null;
  const model=candidates[this.random()%candidates.length];
  //44db80 allocates sixteen 0x210-byte CAR records;44df60 rolls the
  //model before allocation, and rolls the per-car fields only on success.
  if(this.actors.filter(a=>a.kind==='car'&&!a.remove).length>=(this.cityTraffic?10:16))return null;
  if(this.cityTraffic&&!(direction&1)&&this.actors.some(a=>a.kind==='car'&&!a.remove&&
    a.roadRoute===this.route&&!(a.direction&1)&&Math.abs(a.progress-progress)<6*256&&
    (a.direction===direction||nodeAt(this.route,progress).leftLanes===1)))return null;
  const node=nodeAt(this.route,progress),multiplier=(this.random()&127)+192;
  const lateral=this.route.edoTraffic?edoTrafficTarget(progress/256,lane):
   bridgeTrafficTarget(this.route,progress,lane)??Math.imul(node.center+lane*250+125,256);
  // 0x44df60 consumes three extra per-car bytes before its instance id.
  const randomBytes=[this.random()&255,this.random()&255,this.random()&255];
  const actor={id:'car-'+this.nextId++,kind:'car',model,direction,lane,progress,
   lateral,previousProgress:progress,previousLateral:lateral,rawSpeed:0,lateralSpeed:0,
   steerState:0,height:0,previousHeight:0,routeMask:3,multiplier,randomBytes,
   forwardSpeed:0,npcWidth:0x8000,stopTicks:0,contactHit:false,
   audioNativeProgressBias:this.playerProgressBias,audioNativeLateralBias:this.playerLateralBias,
   contact:sourceTrafficContact('car',Boolean(direction&1)),stopUntil:0,heading:direction===2?0x7f0000:0};
  if(this.edoVehicle){
    actor.contact.halfLength=115;
    actor.appearanceId=this.edoVehicle(direction,progress/256);
    if(actor.appearanceId==='edo-city-bus'){
      actor.contact={...actor.contact,halfWidth:82*256,halfLength:Math.round(10.5/4.8768*128),halfHeight:105*256,weight:10800};
      actor.npcWidth=actor.contact.halfWidth*2;
      actor.multiplier=Math.min(actor.multiplier,208);
    }
  }else if(this.courseId==='MANHATTAN'){
    actor.contact.halfLength=115;
    const dimensions=nycCarContact(model.index,randomBytes[0],actor.contact);
    if(dimensions!==actor.contact){
      // Long buses belong to longitudinal traffic, not compact cross-street births.
      if(direction&1)actor.appearanceId='transit';
      else{actor.contact=dimensions;actor.npcWidth=dimensions.halfWidth*2;actor.multiplier=Math.min(actor.multiplier,208);}
    }
  }
  actor.roadRoute=this.route;this.actors.push(actor);return actor;
 }
 spawnHazard(h,playerProgress) {
  if(!h.dynamic)return;
  if(h.kind>=11){this.policeTriggers.push({...h,triggerProgress:playerProgress});return;}
  if(!h.model)return;
  const node=nodeAt(this.route,h.progress),spread=h.lateralJitter*4;
  const placedLateral=Math.imul(node.center+h.lateral,256)-spread*2+this.random()%(spread*4+1);
  const gridMarshal=h.kind===10&&h.progress>=this.startProgress-256&&h.progress<this.startProgress+20*256;
  const lateral=gridMarshal?(node.left+node.right)*128:placedLateral;
  const actor={id:'person-'+this.nextId++,kind:'person',sourceKind:h.kind,model:h.model,sourceRecord:h,
   progress:h.progress,lateral,previousProgress:h.progress,previousLateral:lateral,originProgress:h.progress,
   rawSpeed:0,lateralSpeed:0,steerState:0,height:0,previousHeight:0,routeMask:3,
   direction:lateral<0?1:3,heading:lateral<0?0x400000:-0x400000,
   activationProgress:playerProgress+this.random()%0x4fb1,action:'Stnd',actionTick:0,
   contact:sourceTrafficContact('person'),npcWidth:0x2000,hit:false,
   audioNativeProgressBias:this.playerProgressBias,audioNativeLateralBias:this.playerLateralBias};
  actor.roadRoute=this.route;this.actors.push(actor);
 }
 // One original60-Hz logical tick. Optional bodies are native-unit bike
 // snapshots for449e60/44a070, not renderer positions or scripted traffic.
 tick(playerProgress,tick=this.tickCount+1,{bodies=[]}={}) {
  this.tickCount=tick;const delta=this.previousProgress===null?0:playerProgress-this.previousProgress;this.previousProgress=playerProgress;
  const far=playerProgress+0x4f00,back=playerProgress-0x2f00;
  //44dd90 passes longitudinal births to44df60 at offset0 in a header;
  //438930 adds that offset to the aligned header's source+8 progress.
  const farNode=far&~255,backNode=back&~255;
  while(this.hazardCursor<this.hazards.length&&this.hazards[this.hazardCursor].progress<=far) {
   const h=this.hazards[this.hazardCursor++];this.processedHazards.add(h.sourceOffset);
   if(h.progress>=playerProgress-0x3000)this.spawnHazard(h,playerProgress);
  }
  this.opposingCountdown-=div(2500,256)+delta;
  if(this.opposingCountdown<0){const n=nodeAt(this.route,farNode);if(n.leftLanes>0&&!opposingTrafficOnRaceRamp(this.route,farNode,2))
    this.spawnCar(2,-1-this.random()%n.leftLanes,farNode);this.opposingCountdown+=this.interval;}
  this.forwardCountdown+=div(2500,256)-delta;
  if(this.forwardCountdown<0){const n=nodeAt(this.route,farNode);if(n.rightLanes>0)this.spawnCar(0,this.random()%n.rightLanes,farNode);this.forwardCountdown+=this.interval;}
  else this.forwardCountdown=Math.min(this.forwardCountdown,this.interval*2);
  this.backCountdown+=div(2500,256)-delta;
  if(this.backCountdown>0){const n=nodeAt(this.route,backNode);if(n.rightLanes>0)this.spawnCar(0,this.random()%n.rightLanes,backNode);this.backCountdown-=this.interval;}
  else this.backCountdown=Math.max(this.backCountdown,-this.interval*2);
  for(const request of this.crossTraffic.tick(playerProgress,tick)){
   const car=this.spawnCar(request.direction,request.lane,request.progress);
   if(car)attachCrossCar(car,request);
  }
  if(this.residentRoads)for(const [road,signals]of this.routeSignals)
   if(road!==this.route&&this.actors.some(actor=>actor.roadRoute===road))signals.advanceResident();
  for(const a of this.actors) {
   const road=this.residentRoads?(a.roadRoute??this.route):this.route;
   const localBodies=this.residentRoads?this.residentRoads.bodies(a,this.actors,bodies,this.route):[...this.actors,...bodies];
   a.previousProgress=a.progress;a.previousLateral=a.lateral;a.previousHeight=a.height;
   a.previousForwardSpeed=a.forwardSpeed??0;
   if(a.kind==='car') {
    if(opposingTrafficOnRaceRamp(road,a.progress,a.direction)){a.remove=true;continue;}
    if(a.crossing){
     if(!stepCrossCar(a,road,{bodies:localBodies}))a.remove=true;
     // Browser lifetime only: native active-node reclamation is not closed.
     // This is far beyond the opening; it is not a source finish threshold.
     if(Math.abs(a.lateral-nodeAt(road,a.progress).center*256)>0x200000)a.remove=true;
     continue;
    }
    const n=nodeAt(road,a.progress);
    if(a.stopTicks>0)a.stopTicks--;
    const signals=this.residentRoads?this.routeSignals.get(road):this.crossTraffic;
    a.light=a.light??signals?.longitudinalLight(a)??null;
    const decision=trafficCarDecision(a,localBodies,road,{light:a.light});
    a.trafficDecision=decision;
    if(road.edoTraffic){
      // A bus needs to start merging before its outside lane tapers away.
      const ahead=nodeAt(road,a.progress+(a.direction===0?1:-1)*8*256);
      a.lane=clamp(a.lane,-ahead.leftLanes,ahead.rightLanes-1);
    }
    const deckTarget=bridgeTrafficTarget(road,a.progress,a.lane);
    const wanted=road.edoTraffic?edoTrafficTarget(a.progress/256,a.lane):
      deckTarget??Math.imul(n.center+a.lane*250+125,256);
    const steeringTarget=deckTarget!=null&&road.lowerDeckApproach!=null
      ?a.lateral+clamp(wanted-a.lateral,-212*256,212*256):wanted;
    const {progressStep,...motion}=longitudinalCarStep(a,steeringTarget,decision);
    Object.assign(a,motion);
    a.progress+=progressStep;
    if(deckTarget!=null&&road.lowerDeckApproach!=null&&a.lane>=2&&!bridgeRoadAt(road,a.progress/256)){
     const {rightLanes}=nodeAt(road,a.progress);
     a.lane%=Math.max(1,rightLanes);
    }
    const change=this.residentRoads?.transition(road,a.previousProgress,a.progress,a.previousLateral);
    if(change&&change.route!==road){
     const dz=change.progressDelta,dx=change.lateralDelta;
     a.progress+=dz;a.previousProgress+=dz;a.lateral+=dx;a.previousLateral+=dx;
     a.audioNativeProgressBias=(a.audioNativeProgressBias??0)-dz;
     a.audioNativeLateralBias=(a.audioNativeLateralBias??0)-dx;
     a.roadRoute=change.route;a.light=null;a.passedLight=null;
    }
    a.lateral+=a.lateralSpeed;
    if(road.edoTraffic){
      const edge=Math.round((edoRoadHalfWidth(a.progress/256)-1)*256)-a.contact.halfWidth;
      const inside=clamp(a.lateral,-edge,edge);
      if(inside!==a.lateral){
        a.lateral=inside;
        a.lateralSpeed=inside-a.previousLateral;
      }
    }
   }else if(!a.hit) {
    const walking=[5,6,7].includes(a.sourceKind)&&(!this.residentRoads||a.roadRoute===this.route)&&playerProgress>a.activationProgress;
    a.action=a.sourceKind===10?'Flg':walking?(a.model.groups.some(g=>g.tag==='Mov1')?'Mov':'Fst'):'Stnd';
    a.lateralSpeed=walking?(a.direction===1?400:-400):0;
    a.lateral+=a.lateralSpeed;a.rawSpeed=walking?400:0;
    a.forwardSpeed=0;
   }else if(a.reactionState===3) {
    const period=a.model.groups.filter(g=>g.tag.startsWith('Shk')).reduce((n,g)=>n+Math.max(1,g.durationTicks),0);
    if(tick-a.actionTick>=period){a.hit=false;a.reactionState=0;a.rawSpeed=0;a.lateralSpeed=0;a.action='Stnd';}
   }
  }
  this.syncResidentRoads();
  for(const actor of this.actors){
   const road=this.residentRoads?(actor.roadRoute??this.route):this.route;
   actor.routeMask=road.collisionMasks?.[Math.max(0,Math.min(road.sampleCount-1,actor.progress>>8))]??3;
  }
  this.actors=this.actors.filter(a=>{
   const road=a.roadRoute??this.route;
   //A private RNOD cannot be subtracted from another expanded index.
   //Compare the retained native +1c scalars until the headers rejoin.
   const relative=road===this.route?a.progress-playerProgress:
    a.progress+(a.audioNativeProgressBias??0)-playerProgress-this.playerProgressBias;
   return !a.remove&&(a.kind!=='car'||a.crossing||plazaAllowsCar(road,a.progress,a.direction))&&relative>=-0x3000&&relative<0x5000&&a.progress>=0&&a.progress<road.sampleCount*256;
  });
  return this.actors;
 }
 syncResidentRoads(){
  if(this.residentRoads)for(const actor of this.actors){
   const from=actor.roadRoute,light=actor.crossing?actor.light:null;
   if(this.residentRoads.rebase(actor,this.route)&&from!==this.route&&light){
    actor.light=this.crossTraffic.residentLight(light,p=>mapResidentRoad(from,this.route,p)?.progress??null);
    actor.sourceSection=actor.light?.section??null;
   }
  }
 }
 objects(){return this.residentRoads?this.actors.filter(a=>a.roadRoute===this.route):this.actors;}
 // Rendering can see both source headers at a fork. Physics still uses
 // objects() to keep incompatible private RNOD contacts apart.
 renderObjects(){return this.actors;}
 consumePoliceTriggers(){const events=this.policeTriggers;this.policeTriggers=[];return events;}
 contact(actor,tick=this.tickCount) {
  if(actor.kind==='car'){actor.contactHit=true;if((actor.direction&1)&&actor.stopTicks===0)actor.stopTicks=240;return;}
  actor.hit=true;actor.action='Fal';actor.actionTick=tick;actor.rawSpeed=0;actor.lateralSpeed=0;
 }
 sprite(actor,{viewYaw=0,tick=this.tickCount,distance=0}={}) {
  if(actor.kind==='car') {
   const tag=distance>0xa00?'Car2':distance>0x500?'Car1':'Cars';
   const sprite=spriteFromGroup(actor.model,tag,viewYaw);
   return sprite?{...sprite,sourceScale:0x500}:null;
  }
  const tag=actor.action==='Stnd'?'Stnd':animatedTag(actor.model,actor.action,tick-actor.actionTick,actor.action!=='Fal');
  return spriteFromGroup(actor.model,tag,viewYaw);
 }
}
export function trafficImageFiles(data,courseId) {
 const files=new Set(),course=data.courses[courseId];
 const add=model=>{for(const s of model?.slots??[])if(s.file)files.add(s.file);};
 for(const m of course.models)add(m);add(data.police);
 for(const model of trafficHazardModels(data,courseId))add(model);
 return [...files];
}

export function trafficHazardModels(data,courseId) {
 const models=new Set(),course=data.courses[courseId];
 for(const seg of course.segments)for(const h of seg.hazards)if(h.dynamic&&h.kind<11)
  for(const l of seg.loads)if(l.action===1&&l.group===h.group){
   const model=data.families[String(l.familyId)]?.[h.familySlot];
   if(model)models.add(model);
  }
 return models;
}

// 0x4409e0 consumes the first random value for the chase range and the
// second for the position. The first field is retained for 0x406b80's
// multiplayer message; single player uses only the node lookup.
export function createPoliceSpawn(event,playerProgress,route,{random=createCombatRandom(1),level=1}={}) {
 if(!event?.dynamic||event.kind<11)throw new TypeError('Original RHZD police trigger required');
 const chaseRange=(random()%129+512)*16;
 const ahead=div((random()%129+512)*16,256);
 const progress=((playerProgress>>8)+ahead)*256,node=nodeAt(route,progress);
 return {character:15,sourceMode:2,progress,lateral:node.center*256,rawSpeed:0,
  chaseRange,level,sourceSPECByte:[4,0,13,6,9][clamp(level-1,0,4)],sourceRecord:event};
}
export function policeSprite(data,{viewYaw=0,rawSpeed=0,action='Ride',tick=0,cell=0}={}) {
 const tag=action==='Ride'&&rawSpeed<300?'Stop':action;
 return spriteFromGroup(data.police,tag,viewYaw,cell);
}
