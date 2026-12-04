// ROADRASH.EXE439390 updates object+140 with the current road node.
//44e710 tests that reference, then its +8/+18 neighbour before changing
//lanes. Only same-RNOD interior links are currently retained by the exporter.
const div=(a,b)=>Math.trunc(a/b)|0;
const valid=(direction,lane,left,right)=>direction===0?
  lane>=0&&lane<right:lane<0&&-lane<=left;
export function sourceTrafficLaneReference(route,progress,direction){
  const i=progress>>8;
  const span=route.trafficLaneNodeSpans?.find(([start,end])=>start<i&&i<end);
  if(!span)return null;
  const next=i+(direction===0?1:-1);
  return {index:i,neighbour:next,
    leftLanes:div(route.widths[next*2],256),rightLanes:div(route.widths[next*2+1],256)};
}
export function sourceTrafficLaneLoss(actor,route,current){
  if(valid(actor.direction,actor.lane,current.leftLanes,current.rightLanes))
    return {resolved:true,blocked:false};
  const reference=sourceTrafficLaneReference(route,actor.progress,actor.direction);
  if(!reference)return {resolved:false,blocked:false};
  const good=lane=>valid(actor.direction,lane,reference.leftLanes,reference.rightLanes);
  if(good(actor.lane))return {resolved:true,blocked:false,reference};
  const step=actor.direction===0?-1:1;
  // Preserve both native sequential attempts and its one-update stop when
  // the second test fails, even if the first attempt changed the lane.
  if(good(actor.lane+step))actor.lane+=step;
  if(good(actor.lane-step))actor.lane-=step;
  else return {resolved:true,blocked:true,reference};
  return {resolved:true,blocked:false,reference};
}
