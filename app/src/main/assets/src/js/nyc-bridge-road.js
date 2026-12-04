// One road-space cross-section shared by physics, traffic and drawing.
// Surveyed Manhattan uses distinct upper and lower roads. Archived courses
// retain their original cross-sections when survey axes are unavailable.
import {bridgeWorldX} from './nyc-road-survey.js?v=1.49';

const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const bridgeWidth=1200, bridgeMedian=150;
const brooklynArchEdge=bridgeWidth+28;
const lowerDeckMergeStart=78, lowerDeckMergeEnd=10;
const lowerDeckMix=(entry,sample)=>ease((sample-entry+lowerDeckMergeStart)/(lowerDeckMergeStart-lowerDeckMergeEnd));
const lowerDeckLaneShift=(lateral,amount)=>(-260-.57*lateral)*amount;

export function opposingTrafficOnRaceRamp(route,progress,direction){
 const entry=route.lowerDeckApproach,sample=progress/256;
 return direction===2&&entry!=null&&sample>entry-lowerDeckMergeStart-4&&sample<entry+3;
}

// The current Manhattan-bound carriageway is one lane narrower, but both
// stone openings span the original carriageways. The cycling strip uses the
// remainder on the inside of the two-lane roadway.
export function brooklynCyclingEdge(frame){
 const left=bridgeWorldX(frame,-bridgeMedian),right=bridgeWorldX(frame,bridgeMedian);
 const extra=bridgeWorldX(frame,brooklynArchEdge)-right-(left-bridgeWorldX(frame,-brooklynArchEdge));
 return -bridgeMedian+2*bridgeMedian*Math.min(1,Math.max(0,extra)/(right-left));
}

export function brooklynTowerSection(frame,unit=52.49){
 const axis=(bridgeWorldX(frame,-brooklynArchEdge)+bridgeWorldX(frame,brooklynArchEdge))/2;
 const half=frame?20.4*unit:brooklynArchEdge+320;
 const worldToLateral=target=>{
  let lo=-2500,hi=2500;
  for(let i=0;i<22;i++){
   const middle=(lo+hi)/2;
   if(bridgeWorldX(frame,middle)<target)lo=middle;else hi=middle;
  }
  return (lo+hi)/2;
 };
 return {
  openings:[[-brooklynArchEdge,brooklynCyclingEdge(frame)],[bridgeMedian,brooklynArchEdge]]
   .map(pair=>pair.map(x=>bridgeWorldX(frame,x))),
  outer:[axis-half,axis+half],worldToLateral,
 };
}
export function bridgeRoadAt(route,sample){
 const bridge=route.bridgeSections?.find(b=>sample>=b.firstSample-40&&sample<=b.lastSample+40);
 if(!bridge)return null;
 const surveyed=Boolean(bridge.axes);
 if(surveyed&&(sample<=bridge.firstSample-10||sample>=bridge.lastSample+10))return null;
 const spread=surveyed?ease(Math.min((sample-bridge.firstSample+10)/18,(bridge.lastSample+10-sample)/18)):ease(Math.min((sample-bridge.firstSample+40)/40,(bridge.lastSample+40-sample)/40));
 const median=bridgeMedian*ease(Math.min((sample-bridge.firstSample)/8,(bridge.lastSample-sample)/8));
 return {bridge,spread,median,halfWidth:500+(bridgeWidth-500)*spread,leftLanes:bridge.id==='brooklyn'?2:3,rightLanes:surveyed&&bridge.id==='manhattan'?2:3};
}
export function installBridgeRoads(data){
 for(const route of data.routeSet.variants){
  route.bridgeSections=data.bridges;
  for(let i=0;i<route.sampleCount;i++){
   const road=bridgeRoadAt(route,i);if(!road)continue;
   const w=Math.round(road.halfWidth),base=i*6;
   route.surface.splice(base,4,-w,w,-w-110,w+110);
   route.widths.splice(i*2,2,Math.round(w*256/250),Math.round(w*256/250));
   route.sideHeights.splice(i*2,2,0,0);
  }
 }
}
export function bridgeTrafficTarget(route,progress,lane){
 const sample=progress/256,road=bridgeRoadAt(route,sample);
 if(!road){
   const entry=route.lowerDeckApproach;
   if(entry==null||lane<0||sample<=entry-lowerDeckMergeStart||sample>=entry-lowerDeckMergeEnd)return null;
   const x=lane*250+125;
   return Math.round((x+lowerDeckLaneShift(x,lowerDeckMix(entry,sample)))*256);
 }
 if(road.bridge.axes&&road.bridge.id==='manhattan'){
   const loop=route.lowerDeckApproach!=null;
   const laneCentre=(loop&&lane>=0?lane%2:lane)*250+125;
   const entering=loop&&lane>=0&&sample<road.bridge.firstSample+18;
   const ordinary=entering?laneCentre+lowerDeckLaneShift(laneCentre,1):laneCentre;
   const width=road.halfWidth-road.median;
   const target=lane<0?-2000+(Math.abs(lane)%2? -255:255):
     loop?(lane<3?-road.median-width*(lane+.5)/3:road.median+width*(lane-2.5)/2):
     lane%2===0?road.median+width*(.25+.5*((lane>>1)%2)):
     -road.median-width*(((lane>>1)%3+.5)/3);
   return Math.round((ordinary+(target-ordinary)*road.spread)*256);
 }
 const side=lane<0?-1:1,count=side<0?road.leftLanes:road.rightLanes;
 const number=(lane<0?-lane-1:lane)%count;
 const inner=road.median+45,outer=road.halfWidth-70;
 const bridgeTarget=side*(inner+(number+.5)*(outer-inner)/count);
 const ordinary=lane*250+125;
 return Math.round((ordinary+(bridgeTarget-ordinary)*road.spread)*256);
}
export function bridgeTrafficLanes(route,road){
 return route.lowerDeckApproach!=null&&road.bridge.id==='manhattan'
   ?{leftLanes:2,rightLanes:5}:{leftLanes:road.leftLanes,rightLanes:road.rightLanes};
}
export function bridgeContact(route,progress,lateral,previousLateral=lateral){
 const road=bridgeRoadAt(route,progress/256);if(!road)return lateral;
 const margin=road.bridge.id==='brooklyn'?75:55,outer=(road.halfWidth-margin)*256,inner=(road.median+margin)*256;
 if(road.median<1)return Math.round(Math.max(-outer,Math.min(outer,lateral)));
 const side=previousLateral<0?-1:1;
 return Math.round(side*Math.max(inner,Math.min(outer,side*lateral)));
}
export function constrainBridgeBike(motion,route,previousLateral,previousProgress){
 const current=motion.pc_motion_lateral(),progress=motion.pc_motion_progress();
 let target=current,sideAtFork=previousLateral;
 if(previousProgress!=null){
   const entry=route.lowerDeckApproach;
   if(entry!=null&&progress>(entry-lowerDeckMergeStart)*256&&previousProgress<(entry-lowerDeckMergeEnd)*256&&progress>previousProgress){
     // The race route takes the lower roadway ramp. Carry every bike's lane
     // position into the taper before the two deck carriages separate.
     const mix=p=>lowerDeckMix(entry,p/256);
     const old=mix(previousProgress),next=mix(progress);
     const lane=(previousLateral/256+260*old)/(1-.57*old);
     target+=Math.round(lowerDeckLaneShift(lane,next-old)*256);
     sideAtFork=target;
   }
   const before=bridgeRoadAt(route,previousProgress/256),after=bridgeRoadAt(route,progress/256);
   if(after?.bridge.axes&&before?.bridge===after.bridge&&before.spread!==after.spread){
     // Preserve lane position while the approach divides; steering still adds its
     // ordinary tick displacement. Once the deck is parallel there is no carry.
     const side=Math.sign(sideAtFork)||1;
     const position=(Math.abs(previousLateral)/256-before.median)/(before.halfWidth-before.median);
     const anchor=after.median+Math.max(0,Math.min(1,position))*(after.halfWidth-after.median);
     target+=Math.round(side*anchor*256)-previousLateral;
   }
 }
 const next=bridgeContact(route,progress,target,sideAtFork);
 if(next!==current){
   // Carry the lane with the ramp without cancelling the rider's steering.
   const guided=next===target;
   motion.pc_motion_apply_contact(0,next,guided?(motion.pc_motion_lateral_speed?.()??0):0,
     guided?(motion.pc_motion_steer_state?.()??0):0);
 }
 return next!==current;
}
export function constrainBridgeRider(motion,route,fall){
 if(!fall?.fallState)return false;
 const current=motion.pc_rider_lateral(),next=bridgeContact(route,motion.pc_rider_progress(),current,motion.pc_rider_previous_lateral());
 if(next===current)return false;
 motion.pc_rider_set_contact(motion.pc_rider_progress(),next,motion.pc_rider_speed(),0,motion.pc_rider_height(),motion.pc_rider_vertical_speed());
 fall.riderLateral=next;
 return true;
}
export function bridgeRoadsideOffset(route,progress,lateral){
 const road=bridgeRoadAt(route,progress/256);
 return road?lateral+Math.sign(lateral)*(road.halfWidth-500)*256:lateral;
}
export function clearBridgeApproachBuilding(route,building){
 const points=building.footprint,lo=Math.floor(Math.min(...points.map(p=>p.progress))/256),hi=Math.ceil(Math.max(...points.map(p=>p.progress))/256);
 let width=0;
 for(let i=lo;i<=hi;i++)width=Math.max(width,bridgeRoadAt(route,i)?.halfWidth??0);
 if(!width)return building;
 const side=points.reduce((sum,p)=>sum+p.lateral,0)<0?-1:1;
 const nearest=Math.min(...points.map(p=>p.lateral*side)),shift=Math.max(0,width+230-nearest);
 return shift?{...building,footprint:points.map(p=>({...p,lateral:p.lateral+side*shift}))}:building;
}
