// Ordinary mounted NPC road following from ROADRASH.EXE 0x409000,
// 0x409020, 0x4090a0, 0x4091f0, 0x409ca0 and 0x409f70.
// No random lane hopping: target nodes, lane centers and speed limits are
// source fields. Mounted state dispatch follows408ad0/407bd0; detached
// recovery is owned by RiderFall, and police/network authority remain separate.
import {PC_NPC_DATA} from './pc-npc-data.js?v=0.64';
import {createCombatRandom} from './pc-combat.js?v=city-feedback28';
import {pcAngleOf} from './pc-rider-view.js?v=0.64';
import {edoRoadSection,edoTrafficTarget} from './edo-road-profile.js?v=city-feedback28';
const div=(a,b)=>Math.trunc(a/b)|0,mul=Math.imul;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const npcSpeed=value=>(value>>12)+(value>>7)+(value>>9);
export function npcDriveMode(rawSpeed,targetSpeed,slipAmount=0) {
  const speed=npcSpeed(rawSpeed);
  return speed<targetSpeed&&(slipAmount<41||speed<div(targetSpeed,2))?1:speed>targetSpeed?2:0;
}
export function npcCurveSpeed(maximum,curve) {
  const magnitude=Math.abs(curve);
  if(magnitude<=0x30000)return maximum;
  const reduced=maximum-div(maximum,4),half=div(reduced,2);
  return (reduced-(mul(div(half<<8,0x600),magnitude>>8)>>8)+half)|0;
}
function nodeAt(variant,progress) {
  const index=clamp(progress>>8,0,variant.sampleCount-1),base=index*6;
  const surface=(variant.runtimeGeometry??variant).surface;
  const rightWidth=variant.widths[index*2+1],leftWidth=variant.widths[index*2];
  return {index,left:surface[base],right:surface[base+1],
    leftWidth,rightWidth,outerLeft:surface[base+2],outerRight:surface[base+3],
    center:surface[base]+div(mul(leftWidth,250),256)};
}
//408cd0 scans type8 rider objects, then returns their +1c4 bike pointer.
// Keep the search position separate from the later bike chase position.
export function npcRiderSearchPosition(body){
  if(!(body.fall?.fallState??body.fallState??0))return {progress:body.progress,lateral:body.lateral};
  return {progress:body.riderProgress??body.motion?.pc_rider_progress?.()??body.progress,
    lateral:body.riderLateral??body.motion?.pc_rider_lateral?.()??body.lateral};
}
//4091f0 uses the NEXT road node's lane center and eight-node angle.
function npcLaneTarget(actor,variant,laneChoice,lateralOffset,maximum){
  const m=actor.motion,node=nodeAt(variant,actor.progress+256);
  if(variant.edoTraffic){
    const station=(actor.progress+256)/256,{openLanes,laneWidth}=edoRoadSection(station);
    const lane=Math.round(clamp(laneChoice,0,2)*(openLanes-1)/2);
    const drift=clamp(lateralOffset/6,-laneWidth*48,laneWidth*48);
    return {targetProgress:actor.progress+0x3c0,targetLateral:edoTrafficTarget(station,lane)+Math.round(drift),
      targetSpeed:npcCurveSpeed(maximum,m.pc_motion_average_curve(actor.progress+0x800,4))};
  }
  const lanes=div(node.rightWidth,256);
  const lane=laneChoice===1?div(lanes-1,2):laneChoice===2?Math.abs(lanes-1):0;
  const curvature=m.pc_motion_average_curve(actor.progress+256,8);
  return {targetProgress:actor.progress+0x3c0,
    targetLateral:div(curvature,8)+mul(node.center+mul(lane,250),256)+lateralOffset,
    targetSpeed:npcCurveSpeed(maximum,m.pc_motion_average_curve(actor.progress+0x800,4))};
}
export function npcCruiseTarget(actor,variant,laneChoice,lateralOffset,maximum) {
  const m=actor.motion,target=npcLaneTarget(actor,variant,laneChoice,lateralOffset,maximum);
  if(variant.edoTraffic)return target;
  //4090a0's bend bias reads the CURRENT node, separately from091f0.
  const curvature=m.pc_motion_average_curve(actor.progress,8);
  if(Math.abs(curvature)>=0x30000&&npcSpeed(actor.core.pc_race_raw_speed())>=div(target.targetSpeed,2)) {
    const here=nodeAt(variant,actor.progress),half=mul(div(here.rightWidth,2),256);
    const bias=(mul(div(Math.min(Math.abs(curvature),0x60000)<<8,0x60000),half)>>8)*(curvature<0?-1:1);
    target.targetLateral=(bias+mul(here.left+here.leftWidth,256)+half)|0;
    target.targetLateral=curvature<1?Math.min(actor.lateral,target.targetLateral):Math.max(actor.lateral,target.targetLateral);
  }
  return target;
}
export function npcRelationship(actor,target,data,level,playerRank) {
  const index=data.combatProfiles[target.character]?.relationshipIndex;
  const row=actor.combat.relationships[index];
  const score=row?(row[1]-row[0])+row[2]:0;
  const rankAdjustment=playerRank<4?4-playerRank:0;
  return score<(16-rankAdjustment)*1000-level*1500?1:
    score>=(16-rankAdjustment)*2000-level*3000?3:2;
}
// 0x449a80 with the source chase call's constants (5,160,1,0).
export function npcChaseSpeed(actorSpeed,maximum,minimum,targetProgress,progress,targetSpeed) {
  let gap=((targetProgress-progress)>>4)+1;
  let result=gap>160?maximum:gap< -160?minimum:
    clamp((gap<0?div(gap,8):gap)+targetSpeed,minimum,maximum);
  return clamp(result,actorSpeed-5,actorSpeed+5);
}
// 0x4082f0: level-specific profile ceiling followed by nearby-rider/player
// pacing. This is a target for source throttle/braking, not a hard SPEC cap.
export function npcPacedMaximum(base,level,actor,player,front,rear,relation=0) {
  let maximum=base;
  if(player&&(front===player||rear===player)) {
    const index=clamp((actor.progress-player.progress)>>8,-9,10)+9;
    maximum=div(mul(PC_NPC_DATA.playerPacing[index]+100,maximum),100);
  } else if(relation===3)maximum+=div(maximum,8);
  else if(!front&&!rear)maximum=player&&actor.progress>player.progress?
    div(mul((level+0x2c)*2,maximum),100):maximum+div(maximum,4);
  else if(!front)maximum+=div(maximum,16);
  else if(!rear)maximum=div(mul(level+0x5e,maximum),100);
  // With neighbours on BOTH sides the source slows a leader, rather than
  // always adding 1/32. Signed division of (level-6)/2 truncates toward zero.
  else maximum=player&&actor.progress>player.progress?
    div(mul(div(level-6,2)+100,maximum),100):maximum+div(maximum,32);
  if(player&&(player.fallState??player.fall?.fallState??0)!==0&&
    Math.abs(actor.progress-player.progress)>0xa00) {
    if(level===3)maximum=div(mul(maximum,3),4);
    else if(level!==4)maximum=div(maximum,2);
  }
  return maximum;
}
//44a110 returns the source avoidance width, independently of the contact
//box (a fallen bike's contact box shrinks, this width does not).
const obstacleType=b=>b.contact?.type??b.type??(b.kind==='car'?16:b.kind==='person'?32:4);
export const npcObjectWidth=b=>{
  const type=obstacleType(b);
  return type===16?0x8000:type===1||type===2?0x2000:
    type===4||type===8||type===32?0x3000:0x1000;
};
//449fe0 points from object+1c to object+1c. Progress is8.8 while
//lateral is16.16, so only the latter is divided by256 before44f5a0.
export function npcRelativeAngle(actor,other){
  const angle=(pcAngleOf((other.progress-actor.progress)|0,div((other.lateral-actor.lateral)|0,256))&255)<<16;
  return angle>=0x800000?angle-0x1000000:angle;
}
//449e90 ->449e60(mode0) ->449ce0: preserve the progress-ordered scan.
//The960-unit range belongs to each cursor search, not an absolute bound
//from the original actor. Only classic races stop at an off-line body.
export function npcObstruction(actor,bodies,primaryTarget=null){
  const candidates=bodies.filter(b=>b!==actor&&b.progress>=actor.progress)
    .sort((a,b)=>a.progress-b.progress);
  const low=actor.lateral-0x6000,high=low+0xc000;
  const speed=actor.forwardSpeed??actor.core?.pc_race_raw_speed()??actor.rawSpeed??0;
  let cursor=actor.progress,selected=null,bestTime=151;
  for(const body of candidates){
    if(body.progress-cursor>=0x960)break;
    const type=obstacleType(body);
    if(!(type&0x3f)||!((body.routeMask??3)&(actor.routeMask??3)&3))continue;
    cursor=body.progress;
    if(body===actor.linkedBody||actor.cityRace&&body===primaryTarget)continue;
    const width=npcObjectWidth(body),left=body.lateral-div(width,2);
    if(left+width<=low||high<=left){
      // An adjacent lane or a parked car must not hide a blocker ahead.
      if(actor.cityRace)continue;
      break;
    }
    const relative=(speed-((type&0x3c)?(body.forwardSpeed??body.rawSpeed??0):0))|0;
    if(actor.cityRace&&relative<=0)continue;
    if(selected&&!((relative>0&&actor.progress<body.progress)||(relative<0&&body.progress<actor.progress)))continue;
    if(relative===0){selected={body,width,time:0x7fffffff};bestTime=0x7fffffff;continue;}
    const time=div(mul(Math.abs(actor.progress-body.progress),256),Math.abs(relative));
    if(time<=150&&time<bestTime){selected={body,width,time};bestTime=time;}
  }
  return selected;
}
//408e40 chooses a legal side from the obstacle's lane, then writes the
//source speed branches. The close/angled case retains NPC+19c; it must
//not rehalve the speed each callback or use progress distance as an angle.
export function npcAvoidTarget(actor,bodies,variant,primaryTarget,target) {
  const threat=npcObstruction(actor,bodies,primaryTarget);
  if(!threat||threat.body===primaryTarget)return null;
  const other=threat.body,node=nodeAt(variant,other.progress);
  let offset=div(npcObjectWidth(actor)+threat.width,2)+0x5000;
  if(actor.lateral<=other.lateral)offset=-offset;
  const rawLane=other.lateral-node.center*256+offset;
  if(actor.cityRace||variant.edoTraffic){
    const x=other.lateral+offset;
    if(x<(node.left+36)*256||x>(node.right-36)*256)offset=-offset;
  }else{
    const lane=(div(div(rawLane,256),250)-Number(rawLane<0))<<24>>24;
    if(lane>=div(node.rightWidth,256)||lane< -div(node.leftWidth,256))offset=-offset;
  }
  let targetSpeed=actor.npc?.targetSpeed??target.targetSpeed;
  if(threat.time>36&&Math.abs(actor.progress-other.progress)>799) {
    targetSpeed=target.targetSpeed;
    if(threat.time<75)targetSpeed-=div(targetSpeed,4);
  }else if(Math.abs(npcRelativeAngle(actor,other))<15)targetSpeed=div(target.targetSpeed,2);
  return {targetProgress:other.progress+0x3c0,targetLateral:other.lateral+offset,targetSpeed};
}
const fallOf=actor=>actor.fallState??actor.fall?.fallState??0;
const unavailable=b=>b.removed||b.finished||b.active===false||fallOf(b);
const rawOf=actor=>actor.core?.pc_race_raw_speed()??actor.rawSpeed??0;
const attacking=actor=>Boolean(actor.combat?.active&&actor.combat.type>=0);
const halfLength=actor=>actor.contact?.halfLength??64;
//408ad0's relation2 predicates are lane tests on the right carriageway,
//not the broader DLBR interval used by408cd0's neighbour search.
export function npcOnRightRoad(actor,variant){
  const node=nodeAt(variant,actor.progress),raw=actor.lateral-node.center*256;
  if(variant.edoTraffic)return raw<=0&&raw>=node.left*256;
  const lane=div(div(raw,256),250)-Number(raw<0);
  return lane>=0&&lane<div(node.rightWidth,256);
}
function riderState(actor){
  const motion=actor.motion;
  return fallOf(actor)&&motion?.pc_rider_progress?
    {progress:motion.pc_rider_progress(),lateral:motion.pc_rider_lateral(),rawSpeed:motion.pc_rider_speed()}:
    {progress:actor.riderProgress??actor.progress,lateral:actor.riderLateral??actor.lateral,
      rawSpeed:actor.riderSpeed??rawOf(actor)};
}
//4092e0 consumes one byte per eligible callback, with source elapsed18.
//It is not a four-tick polling gate with a multiplied probability.
export function npcAttackReady(actor,target,data,level,tick,random,timeStep=1){
  if(!target||attacking(actor)||fallOf(actor))return false;
  if(tick<=(actor.combatHitUntil??actor.contact?.combatHitUntil??0)||
    tick<=(target.combatHitUntil??target.contact?.combatHitUntil??0))return false;
  const range=data.combatProfiles[actor.character].attackRange,other=riderState(target);
  const predicted=(((rawOf(actor)-other.rawSpeed)|0)>>4)-other.progress+actor.progress;
  if(Math.abs(predicted)>=range*16||Math.abs(actor.lateral-other.lateral)>=range*0x2000)return false;
  return (random()&255)<data.combatTables.aiAttackChance[clamp(level|0,0,4)]*timeStep;
}
//408ad0 ->408df0. An active attack preserves the existing state; own
//falling/sliding/running takes precedence. State6/7 are external follow
//commands, not selectable personality states in this ordinary dispatch.
export function npcSelectState(actor,target,relation,variant,{state=1,attackReady=()=>false}={}){
  const fall=fallOf(actor);
  if(fall)return fall===2||fall===3?8:9;
  if(!target||target.removed||target.active===false)return 1;
  if(attacking(actor))return state;
  if(relation===1)return actor.progress+halfLength(actor)<target.progress-halfLength(target)?2:1;
  if(relation===2){
    if(npcOnRightRoad(actor,variant)&&attackReady())return 3;
    const gap=actor.progress-halfLength(actor)-target.progress-halfLength(target);
    return npcOnRightRoad(target,variant)&&gap>0&&gap<240&&
      Math.abs(actor.lateral-target.lateral)<0x8000?5:1;
  }
  if(relation===3)return attackReady()?3:4;
  return state;
}
//409ca0 ordinary chase: unlike cruise, the source also aligns near-equal
//raw speeds after reaching four own half-lengths. Target+108 is signed
//forward velocity for local actors, +ec for network-controlled modes1/2.
export function npcChaseTarget(actor,chase,variant,{maximum,minimum,laneChoice=0,lateralOffset=0,bodies=[]}={}){
  const goal=npcCruiseTarget(actor,variant,laneChoice,lateralOffset,maximum);
  if(!chase)return goal;
  const delta=chase.progress-actor.progress,gap=Math.abs(delta)>>4;
  if(delta>0&&gap>160)return goal;
  const avoid=npcAvoidTarget(actor,bodies,variant,chase,goal);
  if(avoid)return avoid;
  const nearby=(gap<<4)<halfLength(actor)*4;
  if(nearby){
    let offset=Math.min(28000,gap*0x1000+14000);
    const node=nodeAt(variant,chase.progress),raw=chase.lateral-node.center*256+offset;
    const lane=div(div(raw,256),250)-Number(raw<0);
    const inside=variant.edoTraffic?raw<0&&raw>=node.left*256:lane>=0&&lane<div(node.rightWidth,256);
    if(chase.lateral<actor.lateral&&inside)offset=-offset;
    goal.targetProgress=chase.progress+0x3c0;goal.targetLateral=chase.lateral-offset;
  }
  const sourceSpeed=rawOf(actor),targetRaw=chase.sourceMode===1||chase.sourceMode===2?
    rawOf(chase):(chase.forwardSpeed??rawOf(chase));
  goal.targetSpeed=npcChaseSpeed(npcSpeed(sourceSpeed),maximum,minimum,
    chase.progress,actor.progress,npcSpeed(targetRaw));
  if(Math.abs(targetRaw-sourceSpeed)<2000&&nearby&&sourceSpeed>4000)
    goal.setRawSpeed=mul(goal.targetSpeed,100);
  return goal;
}
export class PCNPC {
  constructor(data,character,level,lateralOffset=16384,{random=null,lookTicks=60}={}) {
    this.data=data;this.character=character;this.level=clamp(level|0,0,4);
    this.random=random??createCombatRandom(character+1);
    //405990 ->407990: one rand()%3 choice at spawn, not every few frames.
    this.laneChoice=this.random()%3;this.lateralOffset=lateralOffset;
    const profile=PC_NPC_DATA.profiles[character];
    this.minimum=profile.minimumSpeeds[this.level];this.maximum=profile.maximumSpeeds[this.level];
    //Generic clones+1bc are perturbed once by4078f0, rand()%13-6.
    if(character>=9&&character<15)this.maximum+=this.random()%13-6;
    this.state=1;this.stateTicks=0;this.stateElapsed=new Int32Array(10);
    this.target=null;this.relation=0;this.elapsed=0;this.tick=0;
    this.pacedMaximum=this.maximum;this.lookTicks=lookTicks;this.lookElapsed=0;
  }
  evaluate(actor,bodies,variant,playerRank){
    //408cd0 accepts riders in DLBR's OUTER edges, including the shoulder.
    const origin=npcRiderSearchPosition(actor),compatible=bodies.filter(b=>b!==actor&&Number.isInteger(b.character)&&
        (!actor.cityRace||!unavailable(b)))
      .map(body=>({body,position:npcRiderSearchPosition(body)})).filter(({body,position:p})=>
        ((variant.collisionMasks?.[p.progress>>8]??body.routeMask??3)&
          (variant.collisionMasks?.[origin.progress>>8]??actor.routeMask??3)&3)&&
        Math.abs(p.progress-origin.progress)<0xa00&&nodeAt(variant,p.progress).outerLeft<(p.lateral>>8)&&
        (p.lateral>>8)<nodeAt(variant,p.progress).outerRight);
    const front=compatible.filter(e=>e.position.progress>origin.progress)
      .sort((a,b)=>a.position.progress-b.position.progress)[0]?.body;
    const rear=compatible.filter(e=>e.position.progress<=origin.progress)
      .sort((a,b)=>b.position.progress-a.position.progress)[0]?.body;
    this.nearestFront=front;this.nearestRear=rear;
    const choices=[front,rear].filter(Boolean).map(body=>({body,
      relation:npcRelationship(actor,body,this.data,this.level,playerRank)})).sort((a,b)=>
      b.relation-a.relation||Math.abs(a.body.progress-actor.progress)-Math.abs(b.body.progress-actor.progress)||
      Number(a.body===rear)-Number(b.body===rear));
    this.target=choices[0]?.body??null;this.relation=choices[0]?.relation??0;
    this.pacedMaximum=npcPacedMaximum(this.maximum,this.level,actor,bodies.find(b=>b.isPlayer),
      front,rear,this.relation);
  }
  step(actor,bodies,variant,{playerRank=14,timeStep=1,tick=this.tick}={}) {
    if(actor.cityRace&&this.target&&unavailable(this.target)){
      this.target=null;this.relation=0;
    }
    const oldState=this.state,target=this.target;
    this.state=npcSelectState(actor,target,this.relation,variant,{state:this.state,
      attackReady:()=>npcAttackReady(actor,target,this.data,this.level,tick,this.random,timeStep)});
    if(oldState!==this.state){
      this.stateElapsed[this.state]=0;
      if(this.state===8||this.state===9||!target||target.removed||target.active===false)this.target=null;
    }
    const maximum=this.pacedMaximum;
    let goal=npcCruiseTarget(actor,variant,this.laneChoice,this.lateralOffset,maximum);
    let attackInput={};
    if(this.state===3||this.state===4){
      goal=npcChaseTarget(actor,target,variant,{maximum,minimum:this.minimum,
        laneChoice:this.laneChoice,lateralOffset:this.lateralOffset,bodies});
      //409460 first chases, then starts exactly one kick/weapon variant.
      //409510 treats attack actions as busy; a mounted Hit9 is not one.
      if(this.state===3&&!attacking(actor)&&target){
        const profile=this.data.combatProfiles[this.character];
        const kick=this.random()%profile.kickDivisor===0;
        attackInput={punch:!kick,kick,alternate:!kick&&this.random()%profile.alternateDivisor===0};
      }
    }else if(this.state!==8&&this.state!==9){
      const avoid=npcAvoidTarget(actor,bodies,variant,target,goal);
      if(avoid)goal=avoid;
      //40a4f0 uses091f0 (lane target), then only follows the rear target
      //laterally when that lane lies within0x8fff; otherwise normal cruise.
      else if(this.state===5&&target){
        const laneGoal=npcLaneTarget(actor,variant,this.laneChoice,this.lateralOffset,maximum);
        if(Math.abs(laneGoal.targetLateral-target.lateral)<=0x8fff)goal={...laneGoal,targetLateral:target.lateral};
      }
    }
    const effective=goal.setRawSpeed??rawOf(actor);
    this.stateElapsed[this.state]+=timeStep;this.stateTicks=this.stateElapsed[this.state];
    this.targetProgress=goal.targetProgress;this.targetLateral=goal.targetLateral;this.targetSpeed=goal.targetSpeed;
    goal.mode=npcDriveMode(effective,goal.targetSpeed,actor.motion.pc_motion_slip_amount());
    // evaluate() may pick a different rider later in this same tick.
    if(actor.cityRace&&(attackInput.punch||attackInput.kick))goal.attackTarget=target.combat;
    goal.npcState=this.state;goal.attackInput=attackInput;this.attackInput=attackInput;
    //407bd0 runs selected state BEFORE accumulating188/4082f0. Newly
    //evaluated neighbour and speed ceiling take effect on the next callback.
    this.elapsed+=timeStep;this.tick=tick+timeStep;
    if(this.elapsed>=60){
      actor.combat?.decayRelationships?.(this.tick);
      this.elapsed%=60;
    }
    this.lookElapsed+=timeStep;
    if(this.lookElapsed>=this.lookTicks){
      this.evaluate(actor,bodies,variant,playerRank);this.lookElapsed%=this.lookTicks;
    }
    return goal;
  }
}
