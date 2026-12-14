// Mounted local rider combat, ROADRASH.EXE 0x434660 / 0x409400..0x409c80.
// Initial inventory and mounted weapon grabs are source-derived below.
import {beginContactFall} from './pc-contact-fall.js?v=0.64';
import {selectRidingCell} from './rider-pose.js?v=0.64';
const div=(a,b)=>Math.trunc(a/b),mul=Math.imul;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

export function sourceInitialWeapon(data,character,level=0) {
  return data.combatProfiles[character].initialWeapons[clamp(level|0,0,4)];
}
// The source's Visual C++ rand algorithm; the original shared seed/call
// ordering is not yet reproduced, so callers may inject their source RNG.
export function createCombatRandom(seed=1) {
  let state=seed>>>0;
  return ()=>{state=(mul(state,0x343fd)+0x269ec3)>>>0;return (state>>>16)&0x7fff;};
}
export function selectCombatTarget(actor,targets,type=null,right=null) {
  // 0x409400 -> 0x449c80/0x449ce0: nearest compatible rider in the
  // progress-sorted list, before the separate attack reach predicate.
  return targets.filter(t=>t!==actor&&!t.fallState&&!t.fallEvent&&
    (t.routeMask&actor.routeMask&3)&&Math.abs(t.progress-actor.progress)<0x1e0&&
    (type===null||combatReach(actor,t,right??(t.lateral>actor.lateral),type)))
    .sort((a,b)=>Math.abs(a.progress-actor.progress)-Math.abs(b.progress-actor.progress)||
      a.progress-b.progress)[0]??null;
}
export const combatLateralReach=type=>(type===1?7:type===2?8:5)*0x1000;
export const combatForwardReach=actor=>actor.cityContact?(actor.contact?.halfLength??64)+32:64;
export function combatReach(actor,target,right,type) {
  // 0x409c10: strict inequalities, raw 8.8 forward and raw lateral/height.
  return Boolean(target&&(target.lateral>actor.lateral)===right&&
    Math.abs(actor.progress-target.progress)<combatForwardReach(actor)&&
    Math.abs(actor.lateral-target.lateral)<combatLateralReach(type)&&
    Math.abs((actor.height??0)-(target.height??0))<0x3000);
}
export function combatDamage(data,actor,type,character=0) {
  // 0x409ad0 reads profile +30 strength, +34 capacity, +38 current ceiling.
  const profile=data.combatProfiles[character];
  const strength=Math.max(div(profile.strength,2),
    (mul(div(actor.contact.ceiling*256,profile.capacity),profile.strength)>>8));
  return div(mul(data.combatTables.damageMultiplier[type],strength),256);
}
function hitResponse(data,actor,target,type,right,tick,level,character) {
  const c=target.contact;
  if(tick<=(target.combatHitUntil??-1))return false;
  const severity=combatDamage(data,actor,type,character);
  const bikeDamage=type===3?div(severity,4)+1:0;
  c.ceiling=Math.max(div(c.capacity,2),c.ceiling-severity*4);
  c.riderHealth=Math.max(0,c.riderHealth-severity*64);
  c.bikeHealth=Math.max(0,c.bikeHealth-bikeDamage);
  // 0x4096f0: contact damage gate is per target, using source level 0..4.
  target.combatHitUntil=tick+(5-level)*6;
  const event=bikeDamage===0?4:5;
  if(c.riderHealth===0||c.bikeHealth===0) {
    beginContactFall(target,event);
  } else if(event===4)target.combatHitAction=9;
  // 0x409bd0: forward velocity exchange applies only lower attack variants.
  const lower=actor.combatAction===data.combatTables.left[4+type]||
    actor.combatAction===data.combatTables.right[4+type];
  if(lower){target.rawSpeed-=300;actor.rawSpeed+=300;}
  target.steerState=clamp(target.steerState+(right?3000:-3000),
    -0x2e00,0x2e00);
  actor.steerState=clamp(actor.steerState+(right?-1000:1000),-0x2e00,0x2e00);
  return {target,severity,bikeDamage,event};
}

export class PCCombat {
  constructor(data,{character=0,weapon=0,random=null}={}) {
    this.data=data;this.character=character;this.random=random??createCombatRandom(1+character);
    this.relationships=data.combatProfiles[character].relationships.map(row=>row.slice());
    // Per-race, per-attacker memory. Personality anger also changes on
    // attempted swings, so it cannot identify who actually struck a cop.
    this.attackedBy=new WeakSet();
    this.relationDeadline=60;this.lastRelationTick=0;this.reset(weapon);
  }
  reset(weapon=0) {
    this.weapon=weapon;this.action=-1;this.frame=0;this.deadline=-1;
    this.type=0;this.right=false;this.done=true;
  }
  get active(){return !this.done;}
  start(type,right,tick,alternate=false) {
    if(this.active)return false;
    this.type=type;this.right=right;this.swingStarted=tick;
    this.action=this.data.combatTables[right?'right':'left'][type+(alternate?4:0)];
    this.frame=0;this.deadline=tick+this.rows[0].durationTicks;this.done=false;
    return true;
  }
  get rows(){return this.data.combatActions[String(this.action)]??[];}
  /** Source 0x408ad0 -> 0x4092e0 -> 0x409460 mounted attack subset.
   * actor.onRoad must be supplied for class-2 aggression; playerRank is
   * source zero-based rank. Global chase/avoid decisions remain external.
   */
  aiInput(actor,targets,level,tick,{playerRank=15}={}) {
    if(this.active||actor.fallState||actor.fallEvent||tick%4!==0)return {};
    const profile=this.data.combatProfiles[this.character];
    // Police-specific arrest/attack restrictions are not generalized.
    if(this.character===15)return {};
    const target=selectCombatTarget(actor,targets);
    if(!target)return {};
    const targetCharacter=target.combat?.character??target.character;
    const relationIndex=this.data.combatProfiles[targetCharacter]?.relationshipIndex;
    if(!(relationIndex>=0&&relationIndex<10))return {};
    const relation=this.relationships[relationIndex];
    const score=relation[1]-relation[0]+relation[2];
    const rankPenalty=playerRank<4?4-playerRank:0;
    const threshold=(16-rankPenalty)*1000-clamp(level|0,0,4)*1500;
    if(score<threshold||(score<threshold*2&&actor.onRoad!==true))return {};
    if(tick<=(actor.combatHitUntil??0)||tick<=(target.combatHitUntil??0))return {};
    const predicted=((actor.rawSpeed-target.rawSpeed)>>4)-target.progress+actor.progress;
    if(Math.abs(predicted)>=profile.attackRange*16||
       Math.abs(actor.lateral-target.lateral)>=profile.attackRange*8192)return {};
    if((this.random()&255)>=this.data.combatTables.aiAttackChance[clamp(level|0,0,4)]*4)return {};
    const kick=this.random()%profile.kickDivisor===0;
    return {punch:!kick,kick,alternate:!kick&&this.random()%profile.alternateDivisor===0};
  }
  recordEvent(other,event) {
    // 0x408d50: event0 threat, event2 hit and the reciprocal event3/4
    // update the original three-component relationship row.
    if(!other)return;
    const index=this.data.combatProfiles[other.character]?.relationshipIndex;
    if(!(index>=0&&index<10))return;
    const delta=this.data.combatProfiles[this.character].relationshipEvents[event];
    for(let i=0;i<3;i++)this.relationships[index][i]=clamp(this.relationships[index][i]+delta[i],
      -0x100000,0x100000);
  }
  decayRelationships(tick) {
    // 0x4082f0 applies one source decay step per 60 logical ticks.
    const profile=this.data.combatProfiles[this.character];
    if(tick<this.lastRelationTick)this.relationDeadline=tick+60;
    this.lastRelationTick=tick;
    while(tick>=this.relationDeadline) {
      for(let row=0;row<10;row++)for(let i=0;i<3;i++) {
        const value=this.relationships[row][i],base=(this.relationshipBaselines??profile.relationshipBaselines)[row][i];
        this.relationships[row][i]=value<base?Math.min(base,value+profile.relationshipDecay[i]):
          Math.max(base,value-profile.relationshipDecay[i]);
      }
      this.relationDeadline+=60;
    }
  }
  react(tick) {
    // 0x4052c0 event 4 selects mounted Hit0 -> Hit1 action 9.
    this.action=9;this.type=-1;this.frame=0;this.done=false;
    this.deadline=tick+this.rows[0].durationTicks;
  }
  pose({viewYaw=0,leanAngle=0}={}) {
    if(!this.active)return null;
    const row=this.rows[this.frame];
    const view={...this.data,ridingActions:{[this.action]:row}};
    return selectRidingCell(view,this.action,{viewYaw,leanAngle});
  }
  advance(tick) {
    // 0x43ae90 advances at most one source descriptor per object tick.
    if(!this.active||tick<this.deadline)return;
    const row=this.rows[this.frame];
    if((row.control&15)===0&&this.frame+1<this.rows.length) {
      this.frame++;this.deadline+=this.rows[this.frame].durationTicks;
    } else this.done=true;
  }
  /** Actor/targets use pc-object-contact body fields. Mutated hit targets
   * must be written back by the owner, like resolved bike contacts. Call
   * once per original 60Hz logic tick, before updating action animation.
   * Inputs: punch, kick, alternate. No pause key or UI handling is performed here.
   * Return {pose,hits,affected,weaponTransfers}; this also writes actor.combatAction for visibility.
   */
  tick(input,actor,targets,tick,level=0) {
    if(actor.fallState||actor.fallEvent){this.reset(this.weapon);return {pose:null,hits:[],affected:[],weaponTransfers:[],attackSound:null};}
    this.decayRelationships(tick);
    let target=selectCombatTarget(actor,targets);
    if(!this.active&&(input.punch||input.kick)) {
      if(actor.cityContact)target=selectCombatTarget(actor,targets,input.kick?3:this.weapon)??target;
      const right=input.aimRight??(target?target.lateral>actor.lateral:(actor.leanAngle??0)>=0);
      this.start(input.kick?3:this.weapon,right,tick,Boolean(input.alternate));
      if(target?.combat){target.combat.recordEvent(this,0);this.recordEvent(target.combat,3);}
    }
    if(actor.cityContact&&this.active&&this.type>=0)
      target=selectCombatTarget(actor,targets,this.type,this.right)??target;
    actor.combatAction=this.active?this.action:-1;
    const pose=this.pose({viewYaw:actor.viewYaw??0,leanAngle:actor.leanAngle??0});
    // Snapshot4096f0's descriptor before advance() changes its phase.
    // The caller maps it to sound IDs; combat never imports WebAudio.
    const attackSound=this.active&&this.type>=0&&pose?{type:this.type,frame:this.frame,
      flags:pose.flags??0,playerInvolved:Boolean(actor.isPlayer||target?.isPlayer)}:null;
    const hits=[],affected=[],weaponTransfers=[];
    // 0x4096f0 uses current CANS attribute flags or source phase 2. A new
    // action is not an immediate hit: normal Pu attacks open on final row.
    if(this.active&&this.type>=0&&pose&&((pose.flags&0x600000)!==0||this.frame===2)&&
       combatReach(actor,target,this.right,this.type)&&target.contact) {
      const defender=target.combat;
      // 0x4097c0..0x4098e5: an unarmed strike can take a weapon from a
      // currently attacking opponent before normal damage is considered.
      if(this.type===0&&defender?.active&&defender.type>0&&defender.type<3&&
         defender.frame<2&&tick>(target.combatStealUntil??0)&&
         (this.random()&3)===3) {
        const weapon=defender.weapon;
        defender.attackedBy?.add(this);
        this.weapon=weapon;defender.weapon=0;
        actor.weapon=weapon;target.weapon=0;
        actor.combatStealUntil=tick+300;
        const stealRight=defender.action===this.data.combatTables.left[defender.type]||
          defender.action===this.data.combatTables.left[4+defender.type];
        let action=this.data.combatTables.steal[weapon+(stealRight?4:0)];
        if(!this.data.combatActions[action])action=this.data.combatTables.actionFallbacks[action];
        this.action=action;this.type=weapon;this.frame=0;this.done=false;
        this.deadline=tick+this.rows[0].durationTicks;
        defender.reset(0);
        weaponTransfers.push({from:target,to:actor,weapon});affected.push(actor,target);
        return {pose:this.pose({viewYaw:actor.viewYaw??0,leanAngle:actor.leanAngle??0}),
          hits,affected,weaponTransfers,attackSound};
      }
      const hit=hitResponse(this.data,actor,target,this.type,this.right,tick,
        clamp(level|0,0,4),this.character);
      if(hit){
        target.combat?.attackedBy?.add(this);
        hits.push(hit);affected.push(target,actor);
        target.combat?.recordEvent(this,2);this.recordEvent(target.combat,4);
      }
      // 0x4099fb is outside the per-target damage cooldown gate: kicks
      // continue pushing sideways throughout their source hit window.
      if(this.type===3) {
        target.steerState=clamp(target.steerState+(this.right?8000:-8000),
          -0x2e00,0x2e00);
        if(!affected.includes(target))affected.push(target);
      }
    }
    this.advance(tick);
    return {pose,hits,affected,weaponTransfers,attackSound};
  }
}

export function combatSpriteSlots(data) {
  return [...new Set(Object.values(data.combatActions).flatMap(rows=>
    rows.flatMap(row=>data.groups.slice(row.group,row.group+row.groupCount).flatMap(g=>g.slots))))];
}
