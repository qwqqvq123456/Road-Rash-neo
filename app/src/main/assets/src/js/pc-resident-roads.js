// Source RNOD identity / local8.8 progress, from4387a0 and439390.
// This adapter retains independent traffic paths. It does not reproduce the
//81-node dual-header builder or invent434f40's cross-road projection.
const div=(a,b)=>Math.trunc(a/b)|0;
const center=(route,i)=>route.surface[i*6]+div(Math.imul(route.widths[i*2],250),256);
export function residentRoadNode(route,progress){
  const i=progress>>8;
  const span=route.trafficRoadNodeSpans?.find(([start,end])=>start<=i&&i<end);
  return span?{span,id:span[2],local:progress-span[0]*256}:null;
}
export function mapResidentRoad(from,to,progress){
  if(from===to)return {progress,lateralDelta:0};
  const source=residentRoadNode(from,progress);
  if(!source)return null;
  const target=to.trafficRoadNodeSpans?.find(span=>span[2]===source.id);
  if(!target)return null;
  const p=target[0]*256+source.local;
  return {progress:p,lateralDelta:(center(to,p>>8)-center(from,progress>>8))*256};
}
export class PCResidentRoads {
  constructor(routeSet){this.routes=routeSet.variants;this.views=new WeakMap();this.merges=new WeakMap();}
 //439390 selects from the PRE-integration lateral position. The same
 // selector is used before Wasm consumes the successor RPTH sample.
 selectRoute(route,previous,next,lateral){
  if(!route||next<=previous)return route;
  for(const fork of route.forks??[]){
   const boundary=fork.sample*256;
   if(previous>=boundary||next<boundary)continue;
   const side=(lateral>>8)<fork.threshold?0:1;
   const choices=route.choices.slice(0,fork.choiceIndex)+side+route.choices.slice(fork.choiceIndex+1);
   return this.routes.find(r=>r.choices===choices)??route;
  }
  return route;
 }
 //439390 has a distinct predecessor branch on reverse crossings. The
 // join RNOD is shared; translate there BEFORE entering its private
 // predecessor, retaining the exact integrated local displacement.
 transition(route,previous,next,lateral){
  let chosen=this.selectRoute(route,previous,next,lateral);
  if(next<previous){
   let joins=this.merges.get(route);
   if(!joins){
    joins=[];
    for(const fork of route.forks??[]){
     const choices=route.choices.slice(0,fork.choiceIndex)+'0'+route.choices.slice(fork.choiceIndex+1);
     const primary=this.routes.find(r=>r.choices===choices);if(!primary)continue;
     const otherChoices=choices.slice(0,fork.choiceIndex)+'1'+choices.slice(fork.choiceIndex+1);
     const secondary=this.routes.find(r=>r.choices===otherChoices);if(!secondary)continue;
     const a=primary.trafficRoadNodeSpans.filter(s=>s[0]>=primary.forks.find(f=>f.nodeOffset===fork.nodeOffset).sample);
     const b=secondary.trafficRoadNodeSpans.filter(s=>s[0]>=secondary.forks.find(f=>f.nodeOffset===fork.nodeOffset).sample);
     const join=a.find(s=>b.some(t=>t[2]===s[2]));if(!join)continue;
     const own=route.trafficRoadNodeSpans.find(s=>s[2]===join[2]);if(!own)continue;
     joins.push({fork,primary,secondary,boundary:own[0]*256,threshold:primary.surface[(join[0]-1)*6+1]});
    }
    this.merges.set(route,joins);
   }
   for(const join of joins){
    if(previous<join.boundary||next>=join.boundary)continue;
    const anchor=mapResidentRoad(route,join.primary,previous);if(!anchor)continue;
    chosen=((lateral+anchor.lateralDelta)>>8)<join.threshold?join.primary:join.secondary;
    break;
   }
  }
  if(chosen===route)return {route,progressDelta:0,lateralDelta:0};
  const mapped=mapResidentRoad(route,chosen,previous);
  if(!mapped)return {route,progressDelta:0,lateralDelta:0};
  return {route:chosen,progressDelta:mapped.progress-previous,lateralDelta:mapped.lateralDelta};
 }
  //439390's forward split selects using current lateral and the primary
  //successor's innerRight. This is the same already recovered player gate.
  advance(actor,previous){
  actor.roadRoute=this.selectRoute(actor.roadRoute,previous,actor.progress,actor.lateral);
 }
 // Live per-observer views:4082f0 retains target pointers for60 callbacks.
 // A spread copy silently freezes their progress/speed until the next scan.
 project(actor,body,externalRoute){
  if(body===actor)return actor;
  const source=body.sourceBody??body;
  const from=()=>source.roadRoute??externalRoute, to=()=>actor.roadRoute;
  const mapped=()=>mapResidentRoad(from(),to(),source.progress);
  if(!mapped())return null;
  let cache=this.views.get(actor);if(!cache){cache=new WeakMap();this.views.set(actor,cache);}
  let view=cache.get(source);if(view)return view;
  const location=()=>mapped()??{progress:source.progress,lateralDelta:0};
  const detached=()=>Boolean(source.fall?.fallState??source.fallState??0);
  const riderProgress=()=>detached()?(source.motion?.pc_rider_progress?.()??source.riderProgress??source.progress):source.progress;
  const riderLateral=()=>detached()?(source.motion?.pc_rider_lateral?.()??source.riderLateral??source.lateral):source.lateral;
  const riderLocation=()=>mapResidentRoad(source.riderRoadRoute??source.fall?.roadRoute??from(),to(),riderProgress());
  const motion=source.motion?Object.create(source.motion,{
   pc_rider_progress:{value:()=>riderLocation()?.progress??0x7fffffff},
   pc_rider_lateral:{value:()=>
    riderLateral()+(riderLocation()?.lateralDelta??0)}
  }):undefined;
  view=Object.create(source,{
   sourceBody:{value:source},roadRoute:{get:to},
   //4082f0 keeps the pointer until its next scan; state dispatch must see
   // it become inactive as soon as its RNOD leaves this observer's road.
   active:{get:()=>Boolean(mapped())&&source.active!==false&&!source.removed},
   progress:{get:()=>location().progress},
   lateral:{get:()=>source.lateral+location().lateralDelta},
   riderProgress:{get:()=>riderLocation()?.progress??0x7fffffff},
   riderLateral:{get:()=>
    riderLateral()+(riderLocation()?.lateralDelta??location().lateralDelta)},
   routeMask:{get:()=>to().collisionMasks?.[location().progress>>8]??3},
   ...(motion?{motion:{value:motion}}:{})
  });
  cache.set(source,view);return view;
 }
 rebase(actor,route){
    const from=actor.roadRoute??route;
    if(from===route){actor.roadRoute=route;return true;}
    const mapped=mapResidentRoad(from,route,actor.progress);
    if(!mapped)return false;
    const dz=mapped.progress-actor.progress;
    // Audio retains native object+1c/+28 across changes of expanded chart.
    // These are independent of PCDetachedRoadWindow's motorcycle biases.
    actor.audioNativeProgressBias=((actor.audioNativeProgressBias??0)-dz)|0;
    actor.audioNativeLateralBias=((actor.audioNativeLateralBias??0)-mapped.lateralDelta)|0;
    for(const field of ['progress','previousProgress','originProgress','activationProgress'])
      if(Number.isInteger(actor[field]))actor[field]+=dz;
    actor.lateral+=mapped.lateralDelta;
    if(Number.isInteger(actor.previousLateral))actor.previousLateral+=mapped.lateralDelta;
    if(from!==route){actor.light=null;actor.passedLight=null;}
    actor.roadRoute=route;return true;
  }
  // Obstruction scans are read-only. Keep the real actor itself, and map
  // other compatible references without writing into their own road state.
  bodies(actor,actors,external,externalRoute){
  return [...actors,...external].map(body=>this.project(actor,body,body.roadRoute??externalRoute)).filter(Boolean);
 }
}
