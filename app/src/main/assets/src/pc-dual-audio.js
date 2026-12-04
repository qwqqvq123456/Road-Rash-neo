//434f40 averages the two outer-header lateral separations.454c80 writes
// outer+24 from453030's integrated branch gap, not from road elevation.
const div=(a,b)=>Math.trunc(a/b)|0;
export function sourceGapInterpolation(gap,nextGap,fraction){
  return ((gap|0)+div(Math.imul(((nextGap|0)-(gap|0))|0,fraction&255),256))|0;
}
export function sourceHeaderAudioCorrection(actor,listener){
  const a=sourceGapInterpolation(actor.gap,actor.nextGap,actor.progress);
  const b=sourceGapInterpolation(listener.gap,listener.nextGap,listener.progress);
  return div((a+b)|0,2);
}
// Inputs keep their OWN expanded route indices, solely for querying the
// corresponding source header. This does not map actor longitudinal
// coordinates into a listener chart; callers must preserve native+1c.
export function sourceDualRoadAudioCorrection(dual,actorRoute,actorProgress,listenerRoute,listenerProgress){
  if(!dual||!actorRoute||!listenerRoute)return null;
  const header=(route,progress)=>{
    const i=progress>>8,a=dual.at(route,i),b=dual.at(route,i+1);
    return {gap:a.gap,nextGap:b.gap,progress};
  };
  return sourceHeaderAudioCorrection(header(actorRoute,actorProgress),header(listenerRoute,listenerProgress));
}
