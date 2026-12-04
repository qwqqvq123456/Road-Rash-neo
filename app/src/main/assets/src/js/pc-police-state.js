// Source-only single-player arrest gate: 0x407860 / 0x407f30 / 0x416010.
// The caller must pass the actual unique police slot, not any ordinary rival.
export const PC_BUSTED_RESULT=4,PC_BUSTED_DELAY=180;
export function policeArrestCandidate(player,police){
 if(!player||!police?.isPolice||police.removed||police.fallState||police.fall?.fallState)return false;
 if((player.sourceMode??0)!==0||player.finished||player.bikeFinished)return false;
 if(!((player.routeMask??3)&(police.routeMask??3)&3))return false;
 // 405990 returns the SPEC-equipped motorcycle. Its +2fc points to the
 // independent rider; the rider's +1c4 points back to that motorcycle.
 // 407f30 therefore reads speed from the player's BIKE but position from
 // its RIDER. These must not silently fall back to the old reversed pair.
 if(![player.bikeRawSpeed,player.riderProgress,police.progress,police.rawSpeed].every(Number.isInteger))return false;
 const speed=player.bikeRawSpeed|0,fall=player.fallState|0;
 if(fall===2?Math.abs(speed)>=1800:speed>=300)return false;
 return Math.abs((police.progress|0)-(player.riderProgress|0))<512&&
  Math.abs((police.rawSpeed|0)-speed)<5000;
}
// 416010 rejects a new result when its timer or immediate-result flag is set.
// This owns only that latch/timer; no fine, movie, or career mutation is invented.
export class PCPoliceArrest {
 constructor(){this.reset();}
 reset(){this.triggered=false;this.remaining=0;this.ready=false;}
 get cameraElapsed(){return this.triggered?PC_BUSTED_DELAY-this.remaining:0;}
 step(player,police,{timeStep=1,resultPending=false}={}){
  if(this.ready)return false;
  if(this.triggered){this.remaining=Math.max(0,this.remaining-timeStep);this.ready=this.remaining===0;return this.ready;}
  if(!resultPending&&policeArrestCandidate(player,police)){
   this.triggered=true;this.remaining=PC_BUSTED_DELAY;
  }
  return false;
 }
}
//434941 bypasses player input while40adb0 requests the normal full brake.
//Clear the analog selectors as well: neutral digital axes alone do not
//disable the separate raw steering branch in pc_motion_player_steer.
export function penaltyControlInput(input,pending){
 return pending?{...input,turn:0,lean:0,throttle:false,brake:true,analogEnabled:false,
  throttleRaw:-1,steerRaw:0,nitro:false,dismount:false,uiMask:0}:input;
}
// Cop/player relationship writes at 406b80. Rank is native zero-based.
export function policePlayerRelationship(level,playerRank){
 const l=Math.max(0,Math.min(4,(level|0)-1)),adjust=playerRank<4?4-playerRank:0;
 const score=(16-adjust)*2000-l*3000;
 return {copTowardPlayer:(16-adjust)*4000-l*6000,
  playerTowardCop:score+Math.trunc(score/2)};
}
