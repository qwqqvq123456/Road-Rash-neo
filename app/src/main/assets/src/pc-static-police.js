// RHZD bit31=0 -> 4520d0 -> 44b980 -> FAM root4[key][0] cell2.
// These are original static scenery. No moving CAR body is substituted.
import {sourceHazardSchedule} from './pc-traffic.js?v=city-feedback28';
import {createCombatRandom} from './pc-combat.js?v=city-feedback28';
const div=(a,b)=>Math.trunc(a/b)|0;
export function parkedPoliceActors(data,trafficData,courseId,route,{level=1,random=createCombatRandom(1)}={}){
 const verified=new Set(data.records.filter(r=>r.course===courseId).map(r=>r.sourceOffset));
 const actors=[],nodeCounts=new Map();
 // 4520d0 has two static slots per node; preserve source schedule ordering.
 for(const h of sourceHazardSchedule(trafficData,courseId,route,level,random)){
  if(h.dynamic||h.familySlot===63)continue;
  const count=nodeCounts.get(h.progress)??0;nodeCounts.set(h.progress,count+1);
  if(count>=2||!verified.has(h.sourceOffset))continue;
  const modelKey=`${h.familyId}:${h.familySlot}`,model=data.models[modelKey];
  if(!model)continue;
  const index=h.progress>>8;if(index<0||index>=route.sampleCount)continue;
  const center=route.surface[index*6]+div(Math.imul(route.widths[index*2],250),256);
  actors.push({id:'parked-police-'+h.sourceOffset,kind:'parked-police',progress:h.progress+128,
   lateral:Math.imul(center+h.lateral,256),height:0,heading:0,routeMask:route.collisionMasks?.[index]??3,
   contact:{type:0},sourceRecord:h,model,mirror:!!(h.word0&0x80),collisionUnresolved:true});
 }
 return actors;
}
export function parkedPoliceSprite(actor){
 if(actor?.kind!=='parked-police')return null;
 const slot=actor.model.sourceCell,frame=actor.model.slots[slot];
 return frame?.file?{...frame,file:'../parked-police/'+frame.file,slot,sourceScale:actor.model.sourceScale,
  flags:actor.mirror?1:0,mirror:actor.mirror}:null;
}
export function parkedPoliceImageFiles(data){
 return [...new Set(Object.values(data.models).map(m=>m.slots[m.sourceCell]?.file).filter(Boolean))];
}
