import {resolveBikeContact,resolveRiderContact} from './pc-object-contact.js?v=city-feedback28';
import {resolveVehicleContact,vehicleContactBounds} from './pc-vehicle-contact.js?v=city-feedback28';
import {resolvePersonContact} from './pc-person-contact.js?v=0.64';
import {contactRoadView} from './pc-contact-roads.js?v=0.64';

// A close pass can cross an entire contact footprint during one physics tick.
// Return the first shared position interval in the same road coordinates.
function sweptOverlap(a,b,length,width){
  let entry=0,exit=1;
  for(const [current,previous,half] of [['progress','previousProgress',length],['lateral','previousLateral',width]]){
    const start=a[previous]-b[previous],end=a[current]-b[current],delta=end-start;
    if(!delta){if(Math.abs(start)>half)return null;continue;}
    const low=(-half-start)/delta,high=(half-start)/delta;
    entry=Math.max(entry,Math.min(low,high));exit=Math.min(exit,Math.max(low,high));
    if(entry>exit)return null;
  }
  return entry;
}
function atContact(body,t){
  const at={...body};
  for(const [current,previous] of [['progress','previousProgress'],['lateral','previousLateral'],['height','previousHeight']]){
    const end=body[current]??0,start=body[previous]??end;
    at[current]=Math.round(start+(end-start)*t);
  }
  at.progressDelta=(body.progressDelta??0)+at.progress-body.progress;
  return at;
}

/** One source progress-ordered pass. Each body retains its own contact
 * type and writeback target; mount-state objects have no active body. */
export function resolveRaceContacts(bikes,riders,world,{tick=0,onPlayerKnockdown=null,city=false}={}) {
  const contacts=[...bikes.filter(b=>b.fallState!==3),...riders,...world]
    .sort((a,b)=>b.progress-a.progress);
  for(let i=0;i<contacts.length;i++)for(let j=i+1;j<contacts.length;j++){
    let a=contacts[i];const originalB=contacts[j],projection=contactRoadView(originalB,a.roadRoute);
    if(!projection)continue;
    let b=projection.body;
    // Different expanded routes need not have the same global-index order.
    const ta=a.contact?.type,tb=b.contact?.type;
    if(ta!==4&&ta!==8&&tb!==4&&tb!==8)continue;
    const vehiclePair=city&&(ta===4&&tb===16||ta===16&&tb===4);
    const bounds=body=>vehiclePair?vehicleContactBounds(body,true):
      {halfLength:body.contact?.halfLength??64,halfWidth:body.contact?.halfWidth??7680};
    const ba=bounds(a),bb=bounds(b);
    const length=ba.halfLength+bb.halfLength,width=ba.halfWidth+bb.halfWidth;
    const separated=Math.abs(a.progress-b.progress)>length||city&&Math.abs(a.lateral-b.lateral)>width;
    let swept=null;
    if(separated){
      if(!city||Math.abs(a.previousProgress-b.previousProgress)>length&&
        Math.sign(a.progress-b.progress)===Math.sign(a.previousProgress-b.previousProgress)&&
        Math.abs(a.progress-b.progress)>length)continue;
      const t=sweptOverlap(a,b,length,width);
      if(t===null||t===0||a.linkedBody===b||b.linkedBody===a)continue;
      const atA=atContact(a,t),atB=atContact(b,t);
      swept=[[a,atA],[b,atB]];
      a=atA;b=atB;
    }
    if(a.progress<b.progress)[a,b]=[b,a];
    const front=a.contact?.type,back=b.contact?.type;
    let handled=-1;
    if(front===4&&back===4){
      const player=a.isPlayer?a:b.isPlayer?b:null;
      const opponent=player===a?b:a;
      const canKnockDown=onPlayerKnockdown&&player&&!player.fallState&&!player.fallEvent&&
        !opponent.fallState&&!opponent.fallEvent;
      handled=resolveBikeContact(a,b);
      if(canKnockDown&&handled===1&&opponent.fallEvent)onPlayerKnockdown(opponent);
    }
    else if((front===8&&(back===4||back===8||back===16))||(back===8&&(front===4||front===16)))
      handled=resolveRiderContact(a,b);
    else if(front===4||back===4){
      const bike=front===4?a:b,other=bike===a?b:a;
      handled=other.contact?.type===16?resolveVehicleContact(bike,other,{city}):
        other.contact?.type===32?resolvePersonContact(bike,other,{tick}):-1;
    }
    if(handled===1){
      a.touched=true;b.touched=true;
      for(const [original,at] of swept??[])Object.assign(original,at);
    }
    projection.commit();
  }
}
