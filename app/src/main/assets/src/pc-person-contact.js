// Grounded bike/type32 contact subset: original 0x4368f0/0x436a40,
// bike low-obstacle branch 0x404c2d-0x404d86 and person callback0x440760.
// Original CANS action frame timing is retained by PCTraffic.sprite.
const mul=Math.imul,div=(a,b)=>Math.trunc((a|0)/b)|0;
const add=(a,b)=>(a+b)|0,sub=(a,b)=>(a-b)|0,abs=a=>a<0?(-a)|0:a|0;
const clamp=(a,l,h)=>Math.max(l,Math.min(h,a));
const type=b=>b.contact?.type??b.type;
const width=b=>b.contact?.halfWidth??b.halfWidth??(type(b)===4?7680:0x4000);
const length=b=>b.contact?.halfLength??b.halfLength??64;
const height=b=>b.contact?.halfHeight??b.halfHeight??8960;
const weight=b=>b.contact?.weight??b.weight??(type(b)===4?256:1800);
const forward=b=>b.forwardSpeed??b.rawSpeed;
const response=b=>b.contact?.response??192;
function moveProgress(body,delta){body.progress=add(body.progress,delta);body.progressDelta=add(body.progressDelta??0,delta);}
function personCallback(person,bike,tick){
 // 0x440760's mounted-attack predicate is not ported here; the source
 // speed predicate independently triggers Fal above1000 raw speed.
 if(person.reactionState===2)return;
 if(Math.abs(bike.rawSpeed)>1000){
  person.reactionState=2;person.hit=true;person.action='Fal';person.actionTick=tick;
  person.heading=0;person.sourceDrag=25;
  // 0x4498c0(...,0,20000,0) clamps an EXISTING speed; it does not launch
  // the pedestrian at20000. Do not invent a flight velocity.
  person.rawSpeed=Math.min(person.rawSpeed,20000);
 }else{
  person.reactionState=3;person.hit=true;person.action='Shk';person.actionTick=tick;
  person.rawSpeed=Math.max(0,div(bike.rawSpeed,16));
  person.heading=bike.rawSpeed>0?0:0x7f0000;
 }
 person.contactHit=true;
}
function bikeCallback(bike,person,z,flags){
 z=div(mul(z,response(bike)),256);
 const raw=bike.rawSpeed;
 const over=person.reactionState===2?raw>=500:raw>=2000;
 if(over){
  bike.height=add(bike.height??0,div(height(person),2));
  const impulse=mul(mul(height(person),abs(z)),2);
  bike.verticalSpeed=add(bike.verticalSpeed??0,mul(div(div(impulse,0x4000),16),4));
 }else{
  const nudge=mul(div(width(bike)+width(person),16),bike.timeStep??1);
  bike.lateral=person.lateral<bike.lateral?add(bike.lateral,nudge):sub(bike.lateral,nudge);
 }
 bike.rawSpeed=clamp(bike.rawSpeed,-1000,30000);
 bike.verticalSpeed=clamp(bike.verticalSpeed??0,-10000,0x600);
}
/** Mutates the persistent person and the ordinary grounded bike contact body.
 * Return1 handled,0 no overlap,-1 state outside this grounded subset.
 * Commit bike height/verticalSpeed and route changes through native core.
 * No original executable or game page is executed by this module. */
export function resolvePersonContact(bike,person,{tick=0}={}){
 if(type(bike)!==4||type(person)!==32||!bike.contact)return -1;
 if([bike,person].some(b=>(b.height??0)!==0||(b.previousHeight??0)!==0||b.fallState||b.fallEvent)||
  height(bike)!==8960||height(person)!==7680)return -1;
 const fields=['progress','lateral','previousProgress','previousLateral','rawSpeed','lateralSpeed'];
 if(![bike,person].every(b=>fields.every(k=>Number.isInteger(b[k])))||!Number.isInteger(bike.steerState))return -1;
 if(!((bike.routeMask??0)&(person.routeMask??0)&3)||
  abs(sub(bike.progress,person.progress))>length(bike)+length(person)||
  abs(sub(bike.lateral,person.lateral))>width(bike)+width(person))return 0;
  const [a,b]=bike.progress>=person.progress?[bike,person]:[person,bike];
  const wa=weight(a),wb=weight(b),sum=wa+wb;
  let z=0,x=0,fa=0,fb=0;
  const rel=sub(forward(a),forward(b)),display=abs((rel>>9)+(rel>>12)+(rel>>7));
  const splitA=p=>div(mul(p,wb),sum)+3,splitB=p=>div(mul(p,wa),sum)+3;
  // 0x436a40 assigns the first object's weighted impulse to the second
  // with a sign change. Preserve this source ordered asymmetry.
  const impulse=field=>div(mul(mul(sub(field(b),field(a)),wb),2),sum);
  if(abs(sub(a.previousProgress,b.previousProgress))>length(a)+length(b)){
    if(b.lateral-width(b)<a.lateral-div(width(a),2)&&a.lateral+div(width(a),2)<b.lateral+width(b)&&height(b)>0x2000)fa|=0x40;
    if(a.lateral-width(a)<b.lateral-div(width(b),2)&&b.lateral+div(width(b),2)<a.lateral+width(a)&&height(a)>0x2000)fb|=0x40;
    const penetration=length(a)+length(b)-abs(sub(a.progress,b.progress))+8;
    if(b.previousProgress<a.previousProgress){
      fa|=1;fb|=2;moveProgress(a,splitA(penetration));
      if(type(a)!==4||display<20)moveProgress(b,-splitB(penetration));
    }else{
      fa|=2;fb|=1;if(type(a)!==4||display<20)moveProgress(a,-splitA(penetration));
      moveProgress(b,splitB(penetration));
    }
    z=impulse(forward);
  }
  if(abs(sub(a.previousLateral,b.previousLateral))>width(a)+width(b)){
    const p=width(a)+width(b)-abs(sub(a.lateral,b.lateral))+0x800;
    if(b.previousLateral<a.previousLateral){fa|=4;fb|=8;a.lateral=add(a.lateral,splitA(p));b.lateral=sub(b.lateral,splitB(p));}
    else{fa|=8;fb|=4;a.lateral=sub(a.lateral,splitA(p));b.lateral=add(b.lateral,splitB(p));}
    x=impulse(b=>b.lateralSpeed);
  }
  if(!fa){
    z=impulse(forward);x=impulse(b=>b.lateralSpeed);
    if(abs(div(z,4))<abs(x)||a.lateralSpeed<=forward(a)){
      const p=width(a)+width(b)-abs(sub(a.lateral,b.lateral))+0x800;
      if(type(a)!==4){if(x<0){fa|=8;a.lateral=sub(a.lateral,splitA(p));}else{fa|=4;a.lateral=add(a.lateral,splitA(p));}}
      if(type(b)!==4){if(-x<1){fb|=8;b.lateral=sub(b.lateral,splitB(p));}else{fb|=4;b.lateral=add(b.lateral,splitB(p));}}
    }else{
      const p=length(a)+length(b)-abs(sub(a.progress,b.progress))+8;
      if(z<0){fa|=2;if(type(a)!==4||display<20)moveProgress(a,-splitA(p));}else{fa|=1;moveProgress(a,splitA(p));}
      if(-z<1){fb|=2;if(type(b)!==4||display<20)moveProgress(b,-splitB(p));}else{fb|=1;moveProgress(b,splitB(p));}
    }
  }
  for(const body of [a,b]){body.previousProgress=body.progress;body.previousLateral=body.lateral;}
  // Generic dispatcher invokes the source-order first callback before its mate.
  if(a===bike){bikeCallback(bike,person,z,fa);personCallback(person,bike,tick);}
  else{personCallback(person,bike,tick);bikeCallback(bike,person,-z,fb);}
  return 1;
}
