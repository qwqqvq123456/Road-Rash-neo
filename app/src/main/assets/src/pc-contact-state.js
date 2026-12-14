// Browser/Wasm boundary for source object contact fields. Detached rider
// coordinates are never written into the owner's motorcycle object.
import {launchContactRider} from './pc-contact-fall.js?v=0.64';
import {createRiderContactState} from './pc-object-contact.js?v=city-feedback28';

//407bd0, after the NPC state/evaluation callbacks and before407f30.
// +3c recovers only toward the damaged +38 ceiling. Airborne fall1 has
// no recovery; running/mounting states take both original recovery passes.
export function recoverNpcRider(contact,fallState,timeStep=1){
  if(fallState!==1&&contact.riderHealth<contact.ceiling){
    contact.riderHealth=Math.min(contact.ceiling,contact.riderHealth+timeStep);
    if(fallState!==0)contact.riderHealth=Math.min(contact.ceiling,contact.riderHealth+timeStep);
  }
  return contact.riderHealth;
}

export function snapshotBikeContact(motion,controls,contact,fall,variant,
  {previousProgress=motion.pc_motion_progress(),previousLateral=motion.pc_motion_lateral(),
   ...extra}={}) {
  const progress=motion.pc_motion_progress();
  const sample=Math.max(0,Math.min(variant.sampleCount-1,progress>>8));
  // Every source fall entry shrinks the bike, including grip/wall entries
  // that did not pass through the JS object callback.
  contact.halfHeight=fall.fallState?2048:8960;
  return {progress,lateral:motion.pc_motion_lateral(),rawSpeed:controls.pc_race_raw_speed(),
    height:motion.pc_motion_height(),previousHeight:motion.pc_motion_previous_height(),
    verticalSpeed:motion.pc_motion_vertical_speed(),lateralSpeed:motion.pc_motion_lateral_speed(),
    forwardSpeed:controls.pc_race_raw_speed(),
    contactLateralSpeed:motion.pc_motion_contact_lateral_speed(),
    contactVerticalSpeed:motion.pc_motion_contact_vertical_speed(),
    steerState:motion.pc_motion_steer_state(),previousProgress,previousLateral,
    routeMask:variant.collisionMasks[sample],contact,fallState:fall.fallState,
    roadRoute:variant,leanAngle:motion.pc_motion_lean(),combatHitUntil:contact.combatHitUntil,
    combatStealUntil:contact.combatStealUntil,...extra};
}

export function commitBikeContact(body,motion,controls,fall) {
  motion.pc_motion_apply_contact(body.progressDelta??0,body.lateral,body.lateralSpeed,body.steerState);
  controls.pc_race_set_contact_speed(body.rawSpeed);
  launchContactRider(body,motion,fall,controls);
  motion.pc_motion_set_height_contact(body.height??0,body.verticalSpeed??0);
}

export function snapshotDetachedRider(motion,fall,variant,bikeBody) {
  if(fall.fallState!==1&&fall.fallState!==2)return null;
  variant=fall.roadRoute??variant;
  const progress=motion.pc_rider_progress();
  const sample=Math.max(0,Math.min(variant.sampleCount-1,progress>>8));
  const body={progress,lateral:motion.pc_rider_lateral(),rawSpeed:motion.pc_rider_speed(),
    forwardSpeed:motion.pc_rider_forward_speed(),lateralSpeed:motion.pc_rider_lateral_speed(),
    height:motion.pc_rider_height(),previousHeight:motion.pc_rider_previous_height(),
    verticalSpeed:motion.pc_rider_vertical_speed(),
    contactLateralSpeed:motion.pc_rider_contact_lateral_speed(),
    contactVerticalSpeed:motion.pc_rider_contact_vertical_speed(),
    previousProgress:motion.pc_rider_previous_progress(),previousLateral:motion.pc_rider_previous_lateral(),
    routeMask:variant.collisionMasks[sample],contact:createRiderContactState(),
    fallState:fall.fallState,currentAction:fall.action,bikeTimeStep:1,
    random:()=>fall.rand(),motion,fall,roadRoute:variant,isDetachedRider:true,linkedBody:bikeBody};
  bikeBody.linkedBody=body;
  return body;
}

export function commitDetachedRider(body) {
  const {motion,fall}=body;
  const previous=motion.pc_rider_progress(),previousLateral=motion.pc_rider_lateral();
  motion.pc_rider_set_contact(body.progress,body.lateral,body.rawSpeed,
    body.lateralSpeed,body.height,body.verticalSpeed);
  fall.fallState=body.fallState;
  if(Number.isInteger(body.riderAction))fall.setAction(body.riderAction);
  if(Number.isInteger(body.riderNextAction))fall.queued=body.riderNextAction;
  fall.riderProgress=body.progress;fall.riderLateral=body.lateral;
  fall.riderSpeed=body.rawSpeed;fall.riderHeight=body.height;
  fall.detachedRoads?.afterContact(previous,previousLateral);
}
