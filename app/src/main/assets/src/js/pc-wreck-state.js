//40a600: the player at a destroyed bike, Sprk37 after its first loop.
//416010(5,0xb4) latches the result before returning to menu/career code.
export const PC_WRECK_RESULT=5,PC_WRECK_DELAY=180;
//40a600 compares original object+1c, not different expanded route indices.
// target() expresses that source difference in the rider's existing chart.
export function wreckProgressFields(motion,fall,detachedRoads){
 const bikeProgress=motion.pc_motion_progress();
 if(!fall.fallState)return {bikeProgress,riderProgress:bikeProgress};
 if(detachedRoads?.ensure())return {bikeProgress:detachedRoads.target().progress,riderProgress:motion.pc_rider_progress()};
 return {bikeProgress,riderProgress:motion.pc_rider_progress()};
}
export function wreckCandidate(player){
 if(!player||player.finished||(player.sourceMode??0)!==0)return false;
 return player.bikeHealth===0&&player.fallState===2&&player.action===37&&player.loops>=1&&
  Number.isInteger(player.bikeProgress)&&Number.isInteger(player.riderProgress)&&
  Math.abs((player.bikeProgress-player.riderProgress)|0)<0x50;
}
export class PCWreckSequence {
 constructor(){this.reset();}
 reset(){this.triggered=false;this.remaining=0;this.ready=false;}
 step(player,{timeStep=1,resultPending=false}={}){
  if(this.triggered){this.remaining=Math.max(0,this.remaining-timeStep);this.ready=this.remaining===0;return this.ready;}
  if(!resultPending&&wreckCandidate(player)){this.triggered=true;this.remaining=PC_WRECK_DELAY;}
  return false;
 }
}
