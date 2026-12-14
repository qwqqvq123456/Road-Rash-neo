// ROADRASH.EXE 407bd0 -> 408ad0/4082f0 -> 409ca0/409f70.
// Dedicated local cop dispatch; ordinary NPC rubber-band pacing is not used.
import {PC_NPC_DATA} from './pc-npc-data.js?v=0.64';
import {npcSpeed,npcDriveMode,npcCruiseTarget,npcAvoidTarget,npcRelationship} from './pc-npc.js?v=city-npc29';
import {cityPace,cityRidingSlot} from './city-duels.js?v=city-npc29';
import {combatLateralReach,combatForwardReach,createCombatRandom} from './pc-combat.js?v=city-feedback28';
import {policePlayerRelationship} from './pc-police-state.js?v=0.64';
const div=(a,b)=>Math.trunc(a/b)|0;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const fallOf=a=>a.fallState??a.fall?.fallState??0;
function nodeAt(variant,progress){
 const index=clamp(progress>>8,0,variant.sampleCount-1),base=index*6;
 return {center:variant.surface[base]+div(Math.imul(variant.widths[index*2],250),256),
  left:variant.surface[base],right:variant.surface[base+1],rightWidth:variant.widths[index*2+1]};
}
function onRightRoad(actor,variant){
 const n=nodeAt(variant,actor.progress),raw=actor.lateral-n.center*256;
 const lane=div(div(raw,256),250)-Number(raw<0);
 return lane>=0&&lane<div(n.rightWidth,256);
}
// 408cd0/449ce0 searches the first rider on each side, allowing cops to
// select riders on the shoulder. 4082f0 rejects the selected inactive/Busted
// target afterwards, rather than finding another rider on that side.
export function policeSelectTarget(actor,bodies,data,level,playerRank,raceOutcome=1){
 const compatible=bodies.filter(b=>b!==actor&&Number.isInteger(b.character)&&
  ((b.routeMask??3)&(actor.routeMask??3)&3)&&Math.abs(b.progress-actor.progress)<0x5000);
 const front=compatible.filter(b=>b.progress>actor.progress).sort((a,b)=>a.progress-b.progress)[0];
 const rear=compatible.filter(b=>b.progress<=actor.progress).sort((a,b)=>b.progress-a.progress)[0];
 const choices=[front,rear].filter(Boolean).map(body=>({body,
  relation:npcRelationship(actor,body,data,level,playerRank)})).sort((a,b)=>
  b.relation-a.relation||Math.abs(a.body.progress-actor.progress)-Math.abs(b.body.progress-actor.progress));
 const choice=choices[0];
 if(!choice||choice.body.active===false||choice.body.removed||
  (choice.body.isPlayer&&raceOutcome===4))return {target:null,relation:0,front,rear};
 return {target:choice.body,relation:choice.relation,front,rear};
}

// City checkpoint officers pursue the nearest racer. Dispatched wanted
// units are assigned to the player who triggered that call.
function cityPatrolTarget(actor,bodies,raceOutcome){
 let target=null,best=Infinity;
 for(const rider of bodies){
  if(rider===actor||rider.isPolice||rider.finished||rider.removed||rider.active===false||
     !(rider.isPlayer||Number.isInteger(rider.index)&&rider.combat)||
     (rider.isPlayer&&raceOutcome!==1)||(actor.wantedUnit&&!rider.isPlayer)||
     !((actor.routeMask??3)&(rider.routeMask??3)&3))continue;
  const gap=Math.abs(rider.progress-actor.progress);
  if(gap>=0x5000||(!rider.isPlayer&&fallOf(rider)))continue;
  // Include separation across lanes. A bike level with the patrol on
  // the far side of a boulevard should not hide a reachable opponent.
  const dx=(rider.lateral-actor.lateral)/256;
  const distance=Math.hypot(gap,dx);
  const score=distance-(actor.combat?.attackedBy?.has(rider.combat)?128:0);
  if(score<best){best=score;target=rider;}
 }
 return target;
}
// 449a80 uses500 for a cop and160 for an ordinary rider. Both clamp to
// five source speed units per callback. These are source target units, not MPH.
export function policeChaseSpeed(speed,maximum,minimum,targetProgress,progress,targetSpeed){
 let gap=((targetProgress-progress)>>4)+1;
 let result=gap>500?maximum:gap< -500?minimum:
  clamp((gap<0?div(gap,8):gap)+targetSpeed,minimum,maximum);
 return clamp(result,speed-5,speed+5);
}
export function policeChaseTarget(actor,target,variant,{maximum,minimum=0,laneChoice=0,lateralOffset=0,bodies=[],patrol=false}={}){
 let goal=npcCruiseTarget(actor,variant,laneChoice,lateralOffset,maximum);
 if(!target)return goal;
 const delta=target.progress-actor.progress,gap=Math.abs(delta)>>4;
 if(delta>0&&gap>500)return goal;
 const avoid=npcAvoidTarget(actor,bodies,variant,target,goal);
 if(avoid)return avoid;
 // City roads have different traffic sides and changing widths. Approach
 // alongside the rider early enough to avoid crossing through their bike.
 if(patrol&&!fallOf(target)&&target.rawSpeed>=3500&&Math.abs(delta)<10*256){
  const lateral=cityRidingSlot(actor,target,variant,82);
  if(lateral!==null){
   const desired=clamp(target.rawSpeed+clamp(delta*6,-2600,2600),0,maximum*100);
   return cityPace(actor,lateral,desired);
  }
  if(Math.abs(delta)<2*256)goal.targetLateral=actor.lateral;
  return goal;
 }
 if((gap<<4)<(actor.contact?.halfLength??64)*4){
  let offset=Math.min(28000,gap*0x1000+14000);
  const node=nodeAt(variant,target.progress),raw=target.lateral-node.center*256+offset;
  const lane=div(div(raw,256),250)-Number(raw<0);
  if(target.lateral<actor.lateral&&lane>=0&&lane<div(node.rightWidth,256))offset=-offset;
  goal.targetProgress=target.progress+0x3c0;goal.targetLateral=target.lateral-offset;
 }
 const raw=actor.core.pc_race_raw_speed();
 const targetRaw=(target.sourceMode===1||target.sourceMode===2)?target.rawSpeed:
  (target.forwardSpeed??target.rawSpeed??0);
 goal.targetSpeed=policeChaseSpeed(npcSpeed(raw),maximum,minimum,
  target.progress,actor.progress,npcSpeed(targetRaw));
 if(Math.abs(targetRaw-raw)<2000&&(gap<<4)<(actor.contact?.halfLength??64)*4&&raw>4000){
  goal.setRawSpeed=Math.imul(goal.targetSpeed,100);
 }else if(fallOf(target)===1)goal.targetSpeed=0;
 else if(fallOf(target)!==0)goal.targetSpeed=Math.min(goal.targetSpeed,20);
 return goal;
}
// Classic 4092e0 uses relationship anger. City patrols may initiate a
// swing against their current pursuit target. Both require a club.
export function policeAttackReady(actor,target,data,level,tick,random,timeStep=1,cityPursuit=false){
 if(!target||actor.combat?.active||fallOf(actor)||actor.combat?.weapon!==1)return false;
 if(cityPursuit){
  if(!target.combat||target.isPolice||target.finished||target.removed||target.active===false||fallOf(target)||
     !((actor.routeMask??3)&(target.routeMask??3)&3))return false;
 }else{
  const index=data.combatProfiles[target.character]?.relationshipIndex;
  const row=actor.combat.relationships[index];
  const baseline=(actor.combat.relationshipBaselines??data.combatProfiles[15].relationshipBaselines)[index];
  if(!row||!baseline||(!(actor.wantedUnit&&target.isPlayer)&&row[1]<=baseline[1]))return false;
 }
 if(tick<=(actor.combatHitUntil??actor.contact?.combatHitUntil??0)||
    tick<=(target.combatHitUntil??target.contact?.combatHitUntil??0))return false;
 const range=data.combatProfiles[15].attackRange;
 const predicted=((actor.core.pc_race_raw_speed()-(target.rawSpeed??0))>>4)-target.progress+actor.progress;
 if(cityPursuit){
  // Commit only inside club reach, with room for the wind-up. Contact
  // still tests the actual pose and position on the impact frame.
  const reach=combatForwardReach({cityContact:true,contact:actor.contact});
  if(Math.abs(actor.progress-target.progress)>=reach||Math.abs(predicted)>=reach||
    Math.abs(actor.lateral-target.lateral)>=combatLateralReach(1))return false;
 }else if(Math.abs(predicted)>=range*16||Math.abs(actor.lateral-target.lateral)>=range*0x2000)return false;
 const chance=data.combatTables.aiAttackChance[clamp(level,0,4)]*timeStep;
 return (random()&255)<chance;
}
export class PCPolicePursuit {
 constructor(data,character=15,level=0,lateralOffset=0,{random=null,patrol=false}={}){
  this.data=data;this.character=15;this.level=clamp(level|0,0,4);
  this.random=random??createCombatRandom(16);this.laneChoice=this.random()%3;
  this.lateralOffset=lateralOffset;this.patrol=patrol;this.lookElapsed=0;this.nextSwing=0;
  this.minimum=PC_NPC_DATA.profiles[15].minimumSpeeds[this.level];
  this.maximum=PC_NPC_DATA.profiles[15].maximumSpeeds[this.level];
  this.state=1;this.stateTicks=0;this.target=null;this.relation=0;this.elapsed=0;this.tick=0;
 }
 initialize(actor,player,playerRank){
  if(this.initialized||!player)return;
  this.initialized=true;
  const index=this.data.combatProfiles[player.character]?.relationshipIndex;
  const baselines=this.data.combatProfiles[15].relationshipBaselines.map(row=>row.slice());
  if(index>=0&&index<10){
   const scores=policePlayerRelationship(this.level+1,playerRank);
   actor.combat.relationships[index][2]=scores.copTowardPlayer;baselines[index][2]=scores.copTowardPlayer;
   if(player.combat){
    const copIndex=this.data.combatProfiles[15].relationshipIndex;
    const playerProfile=this.data.combatProfiles[player.character];
    const playerBaselines=(player.combat.relationshipBaselines??playerProfile.relationshipBaselines).map(row=>row.slice());
    player.combat.relationships[copIndex][2]=scores.playerTowardCop;
    playerBaselines[copIndex][2]=scores.playerTowardCop;
    player.combat.relationshipBaselines=playerBaselines;
   }
  }
  // PCCombat.decayRelationships must use this per-instance baseline when
  // provided. Do not edit the shared action-data profile used by other races.
  actor.combat.relationshipBaselines=baselines;
 }
 step(actor,bodies,variant,{playerRank=14,raceOutcome=1,timeStep=1,tick=this.tick}={}){
  this.initialize(actor,bodies.find(b=>b.isPlayer),playerRank);
  if(this.patrol&&this.target&&(this.target.finished||this.target.active===false||this.target.removed||
     (!this.target.isPlayer&&fallOf(this.target))||
     (actor.wantedUnit&&!this.target.isPlayer)||(this.target.isPlayer&&raceOutcome!==1))){
   this.target=null;this.relation=0;
  }
  const before=this.state,target=this.target;
  const ownFall=fallOf(actor),busy=actor.combat?.active;
  let attack=false;
  if(ownFall)this.state=ownFall===2||ownFall===3?8:9;
  else if(!target||target.removed)this.state=1;
  else if(!busy){
   attack=(!this.patrol||tick>=this.nextSwing)&&policeAttackReady(actor,target,this.data,this.level,tick,this.random,timeStep,this.patrol);
   if(attack){
    this.state=3;
    if(this.patrol)this.nextSwing=tick+90;
   }else if(this.relation===3)this.state=4;
   else if(this.relation===1)this.state=actor.progress+(actor.contact?.halfLength??64)<
    target.progress-(target.contact?.halfLength??64)?2:1;
   else if(this.relation===2){
    const gap=actor.progress-(actor.contact?.halfLength??64)-target.progress-(target.contact?.halfLength??64);
    this.state=onRightRoad(target,variant)&&gap>0&&gap<240&&Math.abs(actor.lateral-target.lateral)<0x8000?5:1;
   }
  }
  this.stateTicks=before===this.state?this.stateTicks+timeStep:0;
  let goal=npcCruiseTarget(actor,variant,this.laneChoice,this.lateralOffset,this.maximum);
  if(this.state===3||this.state===4)goal=policeChaseTarget(actor,target,variant,
   {maximum:this.maximum,minimum:this.minimum,laneChoice:this.laneChoice,lateralOffset:this.lateralOffset,bodies,patrol:this.patrol});
  else {
   const avoid=npcAvoidTarget(actor,bodies,variant,target,goal);
   if(avoid)goal=avoid;
   else if(this.state===5&&target)goal.targetLateral=target.lateral;
  }
  const effective=goal.setRawSpeed??actor.core.pc_race_raw_speed();
  goal.mode=npcDriveMode(effective,goal.targetSpeed,actor.motion.pc_motion_slip_amount());
  goal.npcState=this.state;goal.attackInput=attack?{punch:true}:{};
  this.attackInput=goal.attackInput;this.targetProgress=goal.targetProgress;
  this.targetLateral=goal.targetLateral;this.targetSpeed=goal.targetSpeed;
  // Original ordering: run the selected state, then accumulate188 and run
  // 4082f0 at60. The new target/speed ceiling takes effect next callback.
  this.elapsed+=timeStep;this.tick+=timeStep;
  while(this.elapsed>=60){
   this.elapsed-=60;this.maximum--;
   if(this.maximum<50)this.maximum=PC_NPC_DATA.profiles[15].maximumSpeeds[this.level];
  }
  this.lookElapsed+=timeStep;
  const lookTicks=this.patrol?15:60;
  if(this.lookElapsed>=lookTicks){
   this.lookElapsed%=lookTicks;
   if(this.patrol){
    if(!busy&&!attack){
     this.target=cityPatrolTarget(actor,bodies,raceOutcome);
     this.relation=this.target?3:0;
    }
   }else{
    const selected=policeSelectTarget(actor,bodies,this.data,this.level,playerRank,raceOutcome);
    this.target=selected.target;this.relation=selected.relation;
   }
  }
  return goal;
 }
}

// 445a60 builds each rider's descriptors against its own CANS resource.
// Cop ClL/ClR timing and angle cells differ from Bob; retain LOCOP metadata.
// Only mounted Hit and club actions are needed by this cop dispatch.
export function createPoliceCombatData(riderData,trafficData){
 const groups=trafficData.police.groups,combatActions={};
 for(const action of [9,16,17]){
  const rows=riderData.combatActions[action];
  combatActions[action]=rows.map(row=>{
   const index=groups.findIndex(group=>group.tag===row.tag);
   if(index<0)throw new Error('Missing source cop CANS '+row.tag);
   return {...row,group:index,groupCount:1,durationTicks:groups[index].durationTicks};
  });
 }
 // Source action fallback table maps lower-club18/19 to16/17.
 combatActions[18]=combatActions[16];combatActions[19]=combatActions[17];
 return {...riderData,groups,combatActions};
}
