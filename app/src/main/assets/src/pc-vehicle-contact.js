// Grounded bike/type16 car contact from ROADRASH.EXE 0x436a40 ->
// 0x4049c0 / 0x4052c0 and traffic callback 0x44efa0. Bike/bike keeps its
// existing independently checked module. Airborne and detached objects are
// intentionally excluded from this grounded subset.
import {beginContactFall} from './pc-contact-fall.js?v=0.64';
import {vehicleSoundEvents} from './pc-effects-audio.js?v=city-feedback28';
import {createCombatRandom} from './pc-combat.js?v=city-feedback28';
const contactSoundRandom=createCombatRandom(1);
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
// The photographed car sprites include mirrors and transparent margins.
// Keep their core bodies solid while giving city passes a small tolerance.
export function vehicleContactBounds(body,city=false){
 const car=type(body)===16;
 return {halfWidth:Math.round(width(body)*(city?(car ? .86 : .85):1)),
  halfLength:Math.round(length(body)*(city?(car ? .92 : .90):1))};
}
function moveProgress(body,delta){body.progress=add(body.progress,delta);body.progressDelta=add(body.progressDelta??0,delta);}
function bikeCallback(b,other,z,x,flags){
  const sound=vehicleSoundEvents(z,x,{isPlayer:b.isPlayer===true,fallState:b.fallState||b.fallEvent||0,
    random:b.soundRandom??contactSoundRandom});
  if(sound.length)(b.soundEvents??=[]).push(...sound.map(eventId=>({eventId})));
  // Type16 front contact is event2 (solid vehicle), NOT bike event1.
  const event=flags&0x40?2:3;
  const severity=add(abs(z),abs(x))>>10;
  z=div(mul(z,response(b)),256);x=div(mul(x,response(b)),256);
  const oldSide=b.lateralSpeed,c=b.contact;
  const amount=event===2?div(mul(severity,7),4):div(severity,8);
  c.ceiling=Math.max(div(c.capacity,2),sub(c.ceiling,mul(amount,4)));
  c.riderHealth=Math.max(0,sub(c.riderHealth,mul(amount,64)));
  c.bikeHealth=Math.max(0,sub(c.bikeHealth,amount));
  if(!c.riderHealth||!c.bikeHealth)beginContactFall(b,event);
  if(x&&!b.fallEvent)b.steerState=clamp(add(b.steerState,div(mul(c.steeringGain,x),256)),-0x2e00,0x2e00);
  const fell=Boolean(b.fallEvent);
  if(event===2){
    if(fell)b.rawSpeed=add(b.rawSpeed,z);
    else if(sub(b.rawSpeed,forward(other))<0x1771)b.rawSpeed=add(b.rawSpeed,z);
    else beginContactFall(b,event,true);
  }else if(fell)b.verticalSpeed=add(b.verticalSpeed??0,div(abs(z),256));
  else{
    const amount=div(abs(z),2);
    b.lateralSpeed=other.lateral<b.lateral?add(Math.max(0,b.lateralSpeed),amount):sub(Math.min(0,b.lateralSpeed),amount);
    b.rawSpeed=Math.max(0,sub(b.rawSpeed,div(abs(z),4)));
  }
  const nudge=mul(div(width(b)+width(other),16),b.timeStep??1);
  b.lateral=other.lateral<b.lateral?add(b.lateral,nudge):sub(b.lateral,nudge);
  if(!b.fallEvent&&oldSide!==b.lateralSpeed)b.steerState=clamp(add(b.steerState,
    div(mul(mul(c.steeringGain,sub(b.lateralSpeed,oldSide)),2),256)),-0x2e00,0x2e00);
  b.rawSpeed=clamp(b.rawSpeed,-1000,30000);b.verticalSpeed=clamp(b.verticalSpeed??0,-10000,0x600);
}
export function trafficContactCallback(car,other){
  // REA byte evidence 0x44efa0, 147 bytes. No impulse integration in this
  // callback: flags a hit; only perpendicular traffic starts a stop timer.
  car.contactHit=true;
  if(((car.direction??0)&1)&&!(car.stopTicks??0))car.stopTicks=(type(other)&0xc)?240:60;
}
/** Mutates grounded bike/car integer bodies. Return 0 no overlap, 1 handled,
 * -1 unsupported. Car needs direction, stopTicks, forwardSpeed, lateralSpeed,
 * contact halfWidth/halfLength/halfHeight/weight; rawSpeed is magnitude +ec.
 * Commit progressDelta and positions to source route integrators; commit car
 * contactHit/stopTicks to its traffic object. Once per unordered pair. */
export function resolveVehicleContact(bike,car,{city=false}={}){
  if(type(bike)!==4||type(car)!==16||!bike.contact)return -1;
  if([bike,car].some(b=>b.fallState||b.fallEvent)||height(bike)!==8960)return -1;
  if(city){
    const bikeBase=bike.height??0,carBase=car.height??0;
    if(bikeBase>carBase+2*height(car)||carBase>bikeBase+2*height(bike))return 0;
  }else if([bike,car].some(b=>(b.height??0)!==0||(b.previousHeight??0)!==0)||height(car)!==8960)return -1;
  const fields=['progress','lateral','previousProgress','previousLateral','rawSpeed','lateralSpeed'];
  if(![bike,car].every(b=>fields.every(k=>Number.isInteger(b[k])))||!Number.isInteger(bike.steerState))return -1;
  const bikeBounds=vehicleContactBounds(bike,city),carBounds=vehicleContactBounds(car,city);
  if(!((bike.routeMask??0)&(car.routeMask??0)&3)||
    abs(sub(bike.progress,car.progress))>bikeBounds.halfLength+carBounds.halfLength||
    abs(sub(bike.lateral,car.lateral))>bikeBounds.halfWidth+carBounds.halfWidth)return 0;
  const contactWidth=body=>body===bike?bikeBounds.halfWidth:carBounds.halfWidth;
  const contactLength=body=>body===bike?bikeBounds.halfLength:carBounds.halfLength;
  const [a,b]=bike.progress>=car.progress?[bike,car]:[car,bike];
  const wa=weight(a),wb=weight(b),sum=wa+wb;
  let z=0,x=0,fa=0,fb=0;
  const rel=sub(forward(a),forward(b)),display=abs((rel>>9)+(rel>>12)+(rel>>7));
  const splitA=p=>div(mul(p,wb),sum)+3,splitB=p=>div(mul(p,wa),sum)+3;
  // 0x436a40 assigns the first object's weighted impulse to the second
  // with a sign change. Preserve this source ordered asymmetry.
  const impulse=field=>div(mul(mul(sub(field(b),field(a)),wb),2),sum);
  if(abs(sub(a.previousProgress,b.previousProgress))>contactLength(a)+contactLength(b)){
    if(b.lateral-contactWidth(b)<a.lateral-div(contactWidth(a),2)&&a.lateral+div(contactWidth(a),2)<b.lateral+contactWidth(b)&&height(b)>0x2000)fa|=0x40;
    if(a.lateral-contactWidth(a)<b.lateral-div(contactWidth(b),2)&&b.lateral+div(contactWidth(b),2)<a.lateral+contactWidth(a)&&height(a)>0x2000)fb|=0x40;
    const penetration=contactLength(a)+contactLength(b)-abs(sub(a.progress,b.progress))+8;
    if(b.previousProgress<a.previousProgress){
      fa|=1;fb|=2;moveProgress(a,splitA(penetration));
      if(type(a)!==4||display<20)moveProgress(b,-splitB(penetration));
    }else{
      fa|=2;fb|=1;if(type(a)!==4||display<20)moveProgress(a,-splitA(penetration));
      moveProgress(b,splitB(penetration));
    }
    z=impulse(forward);
  }
  if(abs(sub(a.previousLateral,b.previousLateral))>contactWidth(a)+contactWidth(b)){
    const p=contactWidth(a)+contactWidth(b)-abs(sub(a.lateral,b.lateral))+0x800;
    if(b.previousLateral<a.previousLateral){fa|=4;fb|=8;a.lateral=add(a.lateral,splitA(p));b.lateral=sub(b.lateral,splitB(p));}
    else{fa|=8;fb|=4;a.lateral=sub(a.lateral,splitA(p));b.lateral=add(b.lateral,splitB(p));}
    x=impulse(b=>b.lateralSpeed);
  }
  if(!fa){
    z=impulse(forward);x=impulse(b=>b.lateralSpeed);
    if(abs(div(z,4))<abs(x)||a.lateralSpeed<=forward(a)){
      const p=contactWidth(a)+contactWidth(b)-abs(sub(a.lateral,b.lateral))+0x800;
      if(type(a)!==4){if(x<0){fa|=8;a.lateral=sub(a.lateral,splitA(p));}else{fa|=4;a.lateral=add(a.lateral,splitA(p));}}
      if(type(b)!==4){if(-x<1){fb|=8;b.lateral=sub(b.lateral,splitB(p));}else{fb|=4;b.lateral=add(b.lateral,splitB(p));}}
    }else{
      const p=contactLength(a)+contactLength(b)-abs(sub(a.progress,b.progress))+8;
      if(z<0){fa|=2;if(type(a)!==4||display<20)moveProgress(a,-splitA(p));}else{fa|=1;moveProgress(a,splitA(p));}
      if(-z<1){fb|=2;if(type(b)!==4||display<20)moveProgress(b,-splitB(p));}else{fb|=1;moveProgress(b,splitB(p));}
    }
  }
  // Snapshot generic separation before either type-specific callback.
  for(const body of [a,b]){body.previousProgress=body.progress;body.previousLateral=body.lateral;}
  if(a===bike){bikeCallback(a,b,z,x,fa);trafficContactCallback(b,a);}
  else{trafficContactCallback(a,b);bikeCallback(b,a,-z,-x,fb);}
  return 1;
}
