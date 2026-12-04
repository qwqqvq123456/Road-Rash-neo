import {pcAngleOf} from './pc-rider-view.js?v=0.64';

// ROADRASH.EXE 475768 quarter wave, shared with pc_motion_tables_generated.h.
// 449880 supplies whole-byte angles, so only every 16th entry and its
// reflected partner survive the 44f510 lookup and signed /256 in 439920.
const sineLo=new Int16Array([
 0,6,12,18,25,31,37,43,49,56,62,68,74,80,86,92,
 97,103,109,115,120,126,131,136,142,147,152,157,162,167,171,176,
 181,185,189,193,197,201,205,209,212,216,219,222,225,228,231,234,
 236,238,241,243,244,246,248,249,251,252,253,254,254,255,255,255,
]);
const sineHi=new Int16Array([
 256,255,255,255,254,254,253,252,251,249,248,246,244,242,240,238,
 236,233,231,228,225,222,219,216,212,209,205,201,197,193,189,185,
 180,176,171,166,162,157,152,147,141,136,131,125,120,114,109,103,
 97,91,85,79,73,67,61,55,49,43,37,30,24,18,12,5,
]);

const div=(a,b)=>Math.trunc(a/b)|0;
function component(angle){
 const index=angle&63;
 switch((angle&255)>>6){
  case 0:return sineLo[index];
  case 1:return sineHi[index];
  case 2:return -sineLo[index];
  default:return -sineHi[index];
 }
}

// 44e710 -> 449880/4498c0 -> CAR motion 43adc0 -> 4390c0/439920.
// +1dc is a steering error, not a distance to move. CAR uses +150=50,
// and its ordinary +160 is zero (43adc0 skips the type-16 ground solve).
// This is the one-tick ordinary motion path without pending edge impulses.
export function longitudinalCarStep(actor,wantedLateral,decision){
 const error=(wantedLateral-actor.lateral)|0,old=actor.steeringError??0;
 const steeringError=decision.laneChange?(old+div(error-old,2))|0:error;
 const angle=pcAngleOf(actor.direction===2?-800:800,steeringError>>8);
 const heading=(angle<<16)<<8>>8;
 const commanded=Math.min(decision.targetMPH*100,actor.rawSpeed+decision.acceleration);
 const resistance=Math.imul(50,Math.abs(commanded)>>10)>>8;
 const rawSpeed=commanded-resistance<1?0:commanded-resistance;
 const forwardSpeed=angle===0?rawSpeed:div(Math.imul(component(angle+64),rawSpeed),256);
 const lateralSpeed=angle===0?0:div(Math.imul(component(angle),rawSpeed),256);
 const progressStep=(forwardSpeed*2+resistance)>>9;
 return {steeringError,heading,rawSpeed,forwardSpeed,lateralSpeed,progressStep};
}
