const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const fallen=a=>Boolean(a.active===false||a.fallState||a.fall?.fallState||a.finished||a.removed);

// Stay on the approaching side. If the kerb blocks that side, only
// change sides while there is still enough longitudinal room to pass.
export function cityRidingSlot(actor,target,route,spacing,lockedSide=0){
  const i=clamp(target.progress>>8,0,route.sampleCount-1),surface=route.runtimeGeometry?.surface??route.surface;
  const left=(surface[i*6]+48)*256,right=(surface[i*6+1]-48)*256;
  if(target.lateral<left||target.lateral>right)return null;
  const side=lockedSide||(actor.lateral<target.lateral?-1:1);
  const x=target.lateral+side*spacing*256;
  if(x>=left&&x<=right)return x;
  if(lockedSide||Math.abs(actor.progress-target.progress)<2*256)return null;
  const opposite=target.lateral-side*spacing*256;
  return opposite>=left&&opposite<=right?opposite:null;
}

export function cityPace(actor,lateral,desired){
  const raw=actor.core.pc_race_raw_speed();
  const speed=Math.round(raw+clamp(desired-raw,-80,80));
  // A short look-ahead keeps small corrections above the steering dead zone.
  return {targetProgress:actor.progress+0x100,targetLateral:lateral,
    targetSpeed:Math.round(desired/100),setRawSpeed:speed,
    mode:speed<desired-100?1:speed>desired+100?2:0};
}

// One temporary sparring partner. The player keeps full speed/brake control;
// only the opponent eases alongside, using the normal steering integrator.
export class CityDuels {
  constructor(){this.partner=null;this.until=0;this.nextAt=180;this.cooldowns=new WeakMap();this.clock=0;}
  clear(tick){
    if(this.partner){
      this.partner.duelActive=false;this.cooldowns.set(this.partner,tick+600);
      this.partner.npc.target=null;this.partner.npc.relation=0;
    }
    this.partner=null;this.nextAt=tick+180;
  }
  slot(actor,player,route){
    return cityRidingSlot(actor,player,route,70,actor===this.partner?this.side:0);
  }
  blocked(actor,player,route,bodies){
    const x=this.slot(actor,player,route);
    if(x===null)return true;
    const left=Math.min(actor.lateral,player.lateral,x),right=Math.max(actor.lateral,player.lateral,x);
    return bodies.some(b=>b!==actor&&b!==player&&b.roadRoute===route&&
      (b.kind==='car'||b.kind==='person'||b.contact?.type===16||b.contact?.type===32)&&
      b.progress>Math.min(actor.progress,player.progress)-128&&
      b.progress<Math.max(actor.progress,player.progress)+6*256&&
      b.lateral+(b.contact?.halfWidth??64*256)+36*256>left&&
      b.lateral-(b.contact?.halfWidth??64*256)-36*256<right);
  }
  update(actors,player,route,bodies,{tick=this.clock+1,finishProgress=Infinity,raceOutcome=1}={}){
    this.clock=tick;
    for(const actor of actors)actor.duelActive=false;
    const eligible=actor=>raceOutcome===1&&!actor.isPolice&&!fallen(actor)&&!fallen(player)&&
      actor.roadRoute===route&&player.roadRoute===route&&player.rawSpeed>=3500&&
      ((actor.routeMask??3)&(player.routeMask??3)&3)&&
      finishProgress-player.progress>12*256&&this.slot(actor,player,route)!==null;
    if(this.partner&&(!eligible(this.partner)||tick>=this.until||
      Math.abs(this.partner.progress-player.progress)>6*256||
      Math.abs(this.partner.lateral-player.lateral)>260*256||
      this.blocked(this.partner,player,route,bodies)))this.clear(tick);
    if(!this.partner&&tick>=this.nextAt){
      const candidates=actors.filter(actor=>eligible(actor)&&tick>=(this.cooldowns.get(actor)??0)&&
        Math.abs(actor.progress-player.progress)<4*256&&
        Math.abs(actor.lateral-player.lateral)<200*256&&
        Math.abs(actor.rawSpeed-player.rawSpeed)<3000&&!this.blocked(actor,player,route,bodies));
      candidates.sort((a,b)=>Math.abs(a.progress-player.progress)-Math.abs(b.progress-player.progress)||a.index-b.index);
      if(candidates.length){
        const actor=candidates[0],x=this.slot(actor,player,route);
        this.side=Math.sign(x-player.lateral);this.partner=actor;this.until=tick+360;
      }
    }
    if(this.partner)this.partner.duelActive=true;
  }
  prepare(actor,player){
    if(actor!==this.partner||!player)return false;
    actor.npc.target=player;actor.npc.relation=3;
    return true;
  }
  goal(actor,player,route,decision){
    if(actor!==this.partner||!player)return decision;
    const lateral=this.slot(actor,player,route);
    if(lateral===null)return decision;
    const desired=player.rawSpeed+clamp((player.progress-actor.progress)*6,-1800,1800);
    return {...decision,...cityPace(actor,lateral,desired)};
  }
}
