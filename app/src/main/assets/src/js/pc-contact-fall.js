// ROADRASH.EXE 0x403d60: detach from the pre-impact bike snapshot, then
// apply the two velocity vectors independently. SPEC +8 supplies +0x16c.
export function beginContactFall(body,event,special=false) {
  if(body.fallState||body.fallEvent)return false;
  const riderVelocityDelta=special?[0,0,0x200]:
    event===4?[-80,0,0]:[-256,0,0x700];
  const bikeVelocityDelta=special?[0,0,0x100]:
    event===4?[0,0,0]:[0,0,0x400];
  const riderSnapshot={progress:body.progress,lateral:body.lateral,
    rawSpeed:body.rawSpeed,lateralSpeed:body.lateralSpeed??0,
    verticalSpeed:body.verticalSpeed??0,height:body.height??0};
  body.fallLaunch={riderVelocityDelta,bikeVelocityDelta,riderSnapshot};
  body.fallEvent=event;body.steerState=0;
  body.height=((body.height??0)+(body.contact.clearance??1024))|0;
  body.contact.halfHeight=2048;
  body.rawSpeed=(body.rawSpeed+bikeVelocityDelta[0])|0;
  body.lateralSpeed=((body.lateralSpeed??0)+bikeVelocityDelta[1])|0;
  body.verticalSpeed=((body.verticalSpeed??0)+bikeVelocityDelta[2])|0;
  return true;
}

/** Commit the detached rider to its own Wasm object. The bike may have
 * received further callback movement since 0x403d60 copied the rider. */
export function launchContactRider(body,motion,fall,controls) {
  if(!body.fallEvent||!fall.enter(body.fallEvent,body.progress,body.lateral))return false;
  const launch=body.fallLaunch,s=launch.riderSnapshot,
    vector=launch.riderVelocityDelta;
  motion.pc_rider_begin_contact(s.rawSpeed,vector[0],
    (s.verticalSpeed+vector[2])|0,s.height);
  motion.pc_rider_set_contact(s.progress,s.lateral,
    (s.rawSpeed+vector[0])|0,(s.lateralSpeed+vector[1])|0,
    (s.height+0x4b00)|0,(s.verticalSpeed+vector[2])|0);
  controls.pc_race_fall_begin(0);motion.pc_motion_clear_fall_steer();
  return true;
}
