// Original4347fc..434936 player input subset. These are native command
// bits after keyboard/joystick merge, not browser key codes.
export function sourcePlayerExtraInput(mask){
  mask=mask|0;
  return {turn:(mask&4)?-1:(mask&0x200)?1:0,
    lean:(mask&0x400)?1:(mask&8)?-1:0,dismount:Boolean(mask&0x100)};
}
export function sourceCanDismount({requested=false,fallState=0,rawSpeed=0,
  keyboardDisabled=false,raceActive=true}={}){
  return Boolean(requested&&!keyboardDisabled&&raceActive&&fallState===0&&rawSpeed<1000);
}
export function applyPlayerDismount({fall,core,rawSpeed,requested,
  keyboardDisabled=false,raceActive=true}){
  if(!sourceCanDismount({requested,fallState:fall.fallState,rawSpeed,keyboardDisabled,raceActive})||
     !core.pc_motion_player_dismount(rawSpeed))return false;
  //43482a selects and queues Run38 directly after403d60(event6).
  fall.fallState=2;fall.event=6;fall.setAction(38);fall.queued=38;
  fall.riderProgress=core.pc_rider_progress();fall.riderLateral=core.pc_rider_lateral();
  fall.riderSpeed=core.pc_rider_speed();fall.riderHeight=core.pc_rider_height();
  fall.riderHeading=core.pc_rider_heading();
  return true;
}
