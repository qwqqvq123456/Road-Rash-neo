// ROADRASH.EXE 0x449a80 / 0x449c30 / 0x449ce0 / 0x449da0 /
// 0x44a070 -> 0x44e710. Integer traffic decisions, independent of rendering.
import {npcSpeed} from './pc-npc.js?v=city-feedback28';
import {sourceTrafficLaneLoss} from './pc-traffic-lane-reference.js?v=0.64';
import {bridgeRoadAt,bridgeTrafficLanes,bridgeTrafficTarget} from './nyc-bridge-road.js?v=1.18';
import {edoRoadSection} from './edo-road-profile.js?v=city-feedback28';
const div=(a,b)=>Math.trunc(a/b)|0,mul=Math.imul,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function trafficAxisGap(a,b,direction=a.direction){
 return direction===0?(b.progress-a.progress)>>4:direction===2?(a.progress-b.progress)>>4:
 direction===1?(b.lateral-a.lateral)>>12:(a.lateral-b.lateral)>>12;
}
// Direction3 deliberately shares target-self lateral difference in449a80,
// unlike the signed distance449c30; preserving that distinction matters.
export function trafficFollowSpeed(a,speed,maximum,minimum,b,targetSpeed,delta,window,bias,direction=a.direction){
 let gap=direction===0?(b.progress-a.progress)>>4:direction===2?(a.progress-b.progress)>>4:
 (b.lateral-a.lateral)>>12;
 gap=(gap+bias)|0;
 let result=gap>window?maximum:gap< -window?minimum:
 clamp((gap<0?div(gap,8):gap)+targetSpeed,minimum,maximum);
 return clamp(result,speed-delta,speed+delta);
}
export function trafficNode(route,progress){
 const index=clamp(progress>>8,0,route.sampleCount-1),b=index*6;
 if(route.edoTraffic){
  const {openLanes,laneWidth}=edoRoadSection(index);
  return {index,center:0,left:route.surface[b],right:route.surface[b+1],leftLanes:openLanes,rightLanes:openLanes,laneWidth};
 }
 const bridge=route.lowerDeckApproach!=null?bridgeRoadAt(route,progress/256):null;
 const lanes=bridge?bridgeTrafficLanes(route,bridge):null;
 const merging=!bridge&&route.lowerDeckApproach!=null&&bridgeTrafficTarget(route,progress,0)!=null;
 return {index,center:route.surface[b]+div(mul(route.widths[index*2],250),256),
 left:route.surface[b],right:route.surface[b+1],
 leftLanes:lanes?.leftLanes??div(route.widths[index*2],256),
 rightLanes:lanes?.rightLanes??div(route.widths[index*2+1],256),bridge,merging};
}
export function trafficLane(body,route){
 const node=trafficNode(route,body.progress);
 if(route.edoTraffic)return Math.floor(-body.lateral/(256*node.laneWidth));
 if(node.bridge||node.merging){
  let lane=0,distance=Infinity;
  for(let i=node.merging?0:-node.leftLanes;i<node.rightLanes;i++){
   const error=Math.abs(body.lateral-bridgeTrafficTarget(route,body.progress,i));
   if(error<distance){lane=i;distance=error;}
  }
  return lane;
 }
 const relative=(body.lateral-mul(node.center,256))|0;
 return div(div(relative,256),250)-Number(relative<0);
}
export function trafficObstruction(actor,bodies,route,range){
 const crossing=Boolean(actor.direction&1),node=actor.progress>>8;
 return bodies.filter(b=>b!==actor&&!b.remove&&((b.routeMask??3)&(actor.routeMask??3)&3)&&
 ((b.contact?.type??(b.kind==='car'?16:8))&0x3f)&&
 (crossing?((b.progress>>8)===node&&Math.abs(b.progress-actor.progress)<128):trafficLane(b,route)===actor.lane))
 .map(body=>({body,gap:trafficAxisGap(actor,body)}))
 .filter(({body,gap})=>gap>=0&&(crossing||Math.abs(body.progress-actor.progress)<range))
 .sort((a,b)=>a.gap-b.gap)[0]??null;
}
export function trafficCarDecision(actor,bodies,route,{maximumMPH=25,light=null}={}){
 const speed=npcSpeed(actor.rawSpeed),maximum=mul(maximumMPH,actor.multiplier)>>8;
 const speedWindow=mul(speed,0x300)>>8,minimumWindow=speedWindow<21?20:speedWindow;
 let window=minimumWindow*2,target=maximum,gapLimit=1000,laneChange=false,blocked=false,emergency=false;
 const found=trafficObstruction(actor,bodies,route,minimumWindow<<5);
 if(found){
  const other=found.body;gapLimit=found.gap;
  if(gapLimit<div(minimumWindow*3,2)&&!(other.contact?.type&16)){
   const n=trafficNode(route,actor.progress);
   if(!n.bridge&&!n.merging&&actor.direction===0&&(other.forwardSpeed??other.rawSpeed??0)<(actor.forwardSpeed??actor.rawSpeed)){
    if(actor.lane!==0){actor.lane--;laneChange=true;}
    else if(n.rightLanes>=2){actor.lane=1;laneChange=true;}
   }else if(!n.bridge&&!n.merging&&actor.direction===2&&!((other.contact?.type??8)&12)){
    if(actor.lane< -1){actor.lane++;laneChange=true;}
    else if(-actor.lane<n.leftLanes){actor.lane--;laneChange=true;}
   }
  }
  if(!laneChange&&gapLimit<window){
   const axis=actor.direction&1?(other.lateralSpeed??0):(other.forwardSpeed??other.rawSpeed??0);
   const otherSpeed=actor.direction>=2?-axis:axis;
   target=trafficFollowSpeed(actor,speed,maximum,0,other,npcSpeed(otherSpeed),300,window,-minimumWindow);
   blocked=true;
  }
 }
 //44e710 first checks cached RNOD and its directional neighbour. The
 //export only resolves interior links, leaving split/merge endpoints open.
 if(!(actor.direction&1)){
  const n=trafficNode(route,actor.progress),valid=actor.direction===0?
   actor.lane>=0&&actor.lane<n.rightLanes:actor.lane<0&&-actor.lane<=n.leftLanes;
  if(!valid&&route.edoTraffic){
   actor.lane=actor.direction===0?n.rightLanes-1:-n.leftLanes;
   laneChange=true;
  }else if(!valid){
   const loss=sourceTrafficLaneLoss(actor,route,n);
   if(loss.resolved){if(loss.blocked){target=0;gapLimit=0;blocked=true;}}
   else{const step=actor.direction===0?-1:1,proposed=actor.lane+step;
    const good=actor.direction===0?proposed>=0&&proposed<n.rightLanes:proposed<0&&-proposed<=n.leftLanes;
    if(good)actor.lane=proposed;else{target=0;gapLimit=0;blocked=true;}
   }
  }
 }
 if(light&&target>0){
  const n=trafficNode(route,actor.progress),half=actor.direction&1?actor.contact.halfWidth:actor.contact.halfLength;
  let gap,extent;
  if(actor.direction===0){const line=light.section.start+0xa0;gap=(line-actor.progress-half)>>4;extent=(light.progress-line+half)>>4;}
  else if(actor.direction===2){const line=light.section.end-0xa0;gap=(actor.progress-line-half)>>4;extent=(line-light.progress+half)>>4;}
  else if(actor.direction===1){const line=n.left-0x60;gap=(mul(line,256)-actor.lateral-half)>>12;extent=((half>>8)+div(light.lateral,256)-line)>>4;}
  else{const line=n.right+0x60;gap=(actor.lateral-mul(line,256)-half)>>12;extent=((half>>8)-div(light.lateral,256)+line)>>4;}
  if(gap<=gapLimit){
   if(gap< -6&&gap<=-extent){actor.light=null;actor.passedLight=light;}
   else if(light.phase===1||light.phase===2){
    const threshold=light.phase===2?-6:speedWindow;window=Math.max(window,25);
    if(gap>threshold){
     if(gap<window){target=0;if(gap>0){
      target=trafficFollowSpeed(actor,speed,maximum,0,light,0,300,window,-extent);
      while(mul(gap,0x1000)<mul(target,100)&&target>0)target=div(target,2);
     }}
    }else if(!blocked)emergency=true;
   }
  }
 }
 if(actor.stopTicks>0)target=0;
 target=Math.max(target,0);if(emergency)target=mul(target,2);
 const acceleration=mul(actor.multiplier,(speed<div(target,2)||emergency)?36:18)>>8;
 return {targetMPH:target,acceleration,laneChange,blocked,emergency,obstructionId:found?.body.id??null};
}
