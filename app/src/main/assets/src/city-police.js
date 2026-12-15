import {cityPace,cityRidingSlot} from './city-duels.js?v=city-npc29';
import {combatReach} from './pc-combat.js?v=city-feedback28';

const duration=120*60,quota=5;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

// Check the whole lane change against the approaching road and traffic.
// Forward coordinates use samples, lateral coordinates use road units (both 8.8).
function clearPath(actor,player,route,bodies,x){
  const surface=route.runtimeGeometry?.surface??route.surface;
  for(let i=actor.progress>>8;i<=Math.min(route.sampleCount-1,(actor.progress>>8)+6);i++){
    if(x<(surface[i*6]+48)*256||x>(surface[i*6+1]-48)*256)return false;
  }
  const left=Math.min(actor.lateral,x),right=Math.max(actor.lateral,x);
  return !bodies.some(b=>{
    if(b===actor||b===player||b.removed||b.active===false||!((b.routeMask??3)&(actor.routeMask??3)&3))return false;
    const dz=b.progress-actor.progress;
    const traffic=b.kind==='car'||b.kind==='person'||[16,32].includes(b.contact?.type);
    const width=(b.contact?.halfWidth??(traffic?64:30)*256)+34*256;
    return dz> -160&&dz<(traffic?6*256:320)&&b.lateral+width>left&&b.lateral-width<right;
  });
}

// Only the marked rider gets a pursuit plan. All motion still passes through
// the normal steering, grip, collision and combat simulation.
export class CityPolice {
  constructor(metresPerSample){
    this.scale=metresPerSample/256;
    this.ticks=0;this.caught=new Set();this.knockdowns=new Set();
    this.notice=0;this.result=null;this.distance=null;this.side=0;this.health=null;
    this.inRange=false;this.focus(null);
  }
  focus(index){
    this.target=index;this.phase='chase';this.until=0;this.lane=null;
  }
  // Called only by player hits and direct player/bike contacts. The contact
  // snapshot can precede writeback, so verify the dismount in step().
  playerKnockdown(body){
    const r=body.rival;
    if(body.fallEvent&&r&&!r.isPolice&&!r.finished&&!this.result)this.knockdowns.add(r);
  }
  goal(actor,player,route,bodies,decision){
    if(actor.index!==this.target||actor.isPolice||actor.finished||actor.fall.fallState||!player)return decision;
    const dz=(actor.progress-player.progress)*this.scale;
    if(!this.inRange||player.fallState||player.rawSpeed<2750||dz< -7||dz>13||
       !((actor.routeMask??3)&(player.routeMask??3)&3)){
      this.focus(this.target);return decision;
    }
    const t=this.ticks,style=actor.index%3;
    const drive={...decision,attackInput:{},attackTarget:null};
    const safe=x=>x!=null&&clearPath(actor,player,route,bodies,x);
    const side=Math.sign(actor.lateral-player.lateral)||(style===1?-1:1);
    const pace=(x,speed)=>({...drive,...cityPace(actor,x,clamp(speed,2800,14800))});
    // Commit to one side during a counter. A player who moves away can
    // dodge it. Even after a miss there is time to close in before the sprint.
    if(t>=this.until){
      if(this.phase==='warning'||this.phase==='counter'){
        this.phase='recover';this.until=t+72;
      }else if(this.phase==='recover')this.phase='chase';
      else if(this.phase==='escape')this.phase='run';
    }
    if(this.phase==='run'&&t>=this.counterAt&&Math.abs(dz)<6&&
       Math.abs(actor.lateral-player.lateral)<260*256&&safe(cityRidingSlot(actor,player,route,70,side))){
      this.phase='warning';this.counterSide=side;this.windup=t+32;
      this.until=t+94;this.lane=null;this.startHealth=actor.contact.riderHealth;
    }
    if(['warning','counter','recover'].includes(this.phase)){
      const x=cityRidingSlot(actor,player,route,70,this.counterSide);
      // Break off under sustained hits. A late sidestep also defeats the lunge.
      const hurt=this.startHealth-actor.contact.riderHealth>=actor.contact.capacity*.25;
      const missed=this.phase==='warning'&&t>=this.windup&&Math.abs(actor.lateral-player.lateral)>140*256;
      if(!hurt&&!missed&&safe(x)&&side===this.counterSide&&Math.abs(dz)<8){
        const aim=pace(x,player.rawSpeed+clamp((player.progress-actor.progress)*7,-1600,1600));
        if(this.phase==='warning'&&t>=this.windup&&player.combat&&!actor.combat.active&&
           combatReach({...actor,cityContact:true},player,player.lateral>actor.lateral,actor.combat.weapon)){
          this.phase='counter';this.until=t+28;
          aim.attackInput={punch:true};aim.attackTarget=player.combat;
        }
        return aim;
      }
      this.phase='chase';
    }
    if(this.phase==='chase'||(this.phase==='run'&&t>=this.until+96)){
      this.phase='escape';this.until=t+40+style*8;
      this.counterAt=this.until+16;
      // Prefer open space away from the patrol bike. Never cut through it.
      this.lane=null;
      for(const offset of [side*150,-side*150,side*84,-side*84]){
        const x=actor.lateral+offset*256;
        if(Math.abs(dz)<4&&(x-player.lateral)*side<65*256)continue;
        if(safe(x)){this.lane=x;break;}
      }
    }
    const lane=this.lane??actor.lateral;
    if(!safe(lane)){
      this.lane=null;
      return drive; // give native obstacle avoidance priority
    }
    // Sprint in short bursts. Ease off once clear so the player can catch up.
    const boost=this.phase==='escape'&&dz<10?1100+style*200:clamp(-dz*155,-1350,950);
    return pace(lane,player.rawSpeed+boost);
  }
  step(player,racers){
    if(this.result)return this.result;
    this.ticks++;
    if(this.notice)this.notice--;
    for(const r of this.knockdowns){
      if(!r.fall.fallState||this.caught.has(r.index)||!racers.includes(r))continue;
      this.caught.add(r.index);
      r.pulledOver=true;r.finished=true;r.core.pc_race_set_finished(1);
      this.notice=72;
    }
    this.knockdowns.clear();
    let best=null,score=Infinity;
    const mask=player.route.collisionMasks?.[player.progress>>8]??3;
    for(const r of racers){
      if(r.finished||r.isPolice||this.caught.has(r.index)||r.fall.fallState||r.roadRoute!==player.route||
         !((r.routeMask??3)&mask&3))continue;
      const dz=(r.progress-player.progress)*this.scale;
      const dx=(r.lateral-player.lateral)*this.scale/256;
      const close=dz>=-6&&dz<=12&&Math.abs(dx)<=6;
      const weight=Math.hypot(dz,dx*1.6)+(close?0:15)+(dz< -6?35:0)-
        (r.index===this.target&&close?16:0);
      if(weight<score){score=weight;best={r,close,dz,dx};}
    }
    const next=best?.r.index??null;
    this.inRange=Boolean(best?.close&&!player.fallen&&player.speed>2750);
    if(this.target!==next||!this.inRange)this.focus(next);
    this.distance=best?Math.round(best.dz):null;
    this.side=best?Math.round(best.dx):0;
    const c=best?.r.contact;
    this.health=c?.capacity?clamp(c.riderHealth/c.capacity,0,1):null;
    if(this.caught.size>=quota)this.result='success';
    else if(this.ticks>=duration)this.result='timeout';
    else if(player.progress>=player.finish)this.result='end';
    return this.result;
  }
  snapshot(){
    return {count:this.caught.size,quota,target:this.target,health:this.health,side:this.side,
      phase:this.phase,inRange:this.inRange,distance:this.distance,
      seconds:Math.ceil((duration-this.ticks)/60),result:this.result,notice:this.notice};
  }
}
export function policeGuidance(p){
  if(p.phase==='warning')return p.side<0?'⚠ 左侧目标准备反击':p.side>0?'⚠ 右侧目标准备反击':'⚠ 目标准备反击';
  if(p.phase==='counter')return '⚠ 目标反击中';
  if(p.notice)return '击倒截停  ·  追击下一辆';
  if(p.phase==='recover')return '反击结束  ·  贴近还击';
  if(p.distance==null)return '追上车队  ·  击倒才算截停';
  if(p.distance< -2)return '目标在后方  ·  '+(-p.distance)+' m';
  if(Math.abs(p.side)>2&&p.distance<12)return p.side<0?'← 靠近左侧目标':'靠近右侧目标 →';
  if(p.inRange&&Math.abs(p.distance)<=2)return '并排攻击  ·  击倒截停';
  return (p.phase==='escape'?'目标加速逃离':'追上标记')+'  ·  '+Math.max(0,p.distance)+' m';
}
