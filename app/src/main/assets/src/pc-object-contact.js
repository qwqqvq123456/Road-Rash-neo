// ROADRASH.EXE 0x4368f0/0x436a40, bike callback4049c0 and rider4046b0.
// Native integer world coordinates, descriptor bounds and source callback order.
import {beginContactFall as beginFall} from './pc-contact-fall.js?v=0.64';
import {trafficContactCallback} from './pc-vehicle-contact.js?v=city-feedback28';
import {vehicleSoundEvents} from './pc-effects-audio.js?v=city-feedback28';
import {createCombatRandom} from './pc-combat.js?v=city-feedback28';
const contactSoundRandom=createCombatRandom(1);
const PROFILE_CAPACITY=[2500,3000,2000,2500,2500,3500,3500,4000,3000,2200,1600,2000,1800,2500,2000,2200];
const SPEC_CONTACT_GAIN=[196,196,256,196,256,196,196,128,128,128,128,64,128,256,196];
const SPEC_BIKE_HEALTH=[160,142,90,160,128,320,160,256,196,196,160,396,256,160,128];
const mul=Math.imul,div=(a,b)=>Math.trunc((a|0)/b)|0;
const add=(a,b)=>(a+b)|0,sub=(a,b)=>(a-b)|0,abs=a=>a<0?(-a)|0:a|0;
const clamp=(a,l,h)=>Math.max(l,Math.min(h,a));
const type=b=>b.contact.type,width=b=>b.contact.halfWidth??7680;
const length=b=>b.contact.halfLength??64,height=b=>b.contact.halfHeight;
const weight=b=>b.contact.weight??256,forward=b=>b.forwardSpeed??b.rawSpeed;
const vertical=b=>b.verticalSpeed??0;
const limitSteer=v=>clamp(v,-0x2e00,0x2e00);
export function createBikeContactState(character,specId){
 if(!Number.isInteger(character)||character<0||character>=16||!Number.isInteger(specId)||specId<1||specId>15)
  throw new RangeError('PC contact character/SPEC outside source tables');
 return {type:4,halfWidth:7680,halfLength:64,halfHeight:8960,weight:256,response:192,clearance:1024,
  capacity:PROFILE_CAPACITY[character],ceiling:PROFILE_CAPACITY[character],riderHealth:PROFILE_CAPACITY[character],
  bikeHealth:SPEC_BIKE_HEALTH[specId-1],steeringGain:SPEC_CONTACT_GAIN[specId-1]};
}
// Descriptor463b40 +44..58 (player463c10 has the same bounds/callback).
export function createRiderContactState(){
 return {type:8,halfWidth:6400,halfLength:16,halfHeight:7680,weight:25,response:192};
}
function moveProgress(b,d){b.progress=add(b.progress,d);b.progressDelta=add(b.progressDelta??0,d);}
function damage(body,other,severity,event,x){
 const c=body.contact;
 let rider=severity,bike=severity;
 if(type(other)&12){rider=0;bike=div(severity,16);}
 if(event===2){rider=div(mul(rider,7),4);bike=div(mul(bike,7),4);}
 else if(event===3){rider=div(rider,8);bike=div(bike,8);}
 c.ceiling=Math.max(div(c.capacity,2),sub(c.ceiling,mul(rider,4)));
 c.riderHealth=Math.max(0,sub(c.riderHealth,mul(rider,64)));
 c.bikeHealth=Math.max(0,sub(c.bikeHealth,bike));
 if(c.riderHealth===0||c.bikeHealth===0)beginFall(body,event);
 if(x!==0&&!body.fallState&&!body.fallEvent)
  body.steerState=limitSteer(add(body.steerState,div(mul(c.steeringGain,x),256)));
 return Boolean(body.fallState||body.fallEvent);
}
function bikeCallback(body,other,z,x,y,flags,otherForward){
 const sounds=vehicleSoundEvents(z,x,{isPlayer:body.isPlayer===true,
  fallState:body.fallState||body.fallEvent||0,random:body.soundRandom??contactSoundRandom});
 if(sounds.length)(body.soundEvents??=[]).push(...sounds.map(eventId=>({eventId})));
 const oldSide=body.lateralSpeed;
 let event=6,fell=false;
 const severity=add(add(abs(z),abs(x)),abs(y))>>10;
 const response=body.contact.response??192;
 z=div(mul(z,response),256);x=div(mul(x,response),256);
 if(body.fallState||body.fallEvent){
  // 404f43: a loose motorcycle receives a vertical kick, not new rider damage.
  body.verticalSpeed=add(vertical(body),0x150);
 }else{
  event=height(other)<0x2000?0:!(flags&0x40)?3:
   height(other)<0x2800&&!(type(other)&0x10)?1:2;
  if(event===0){
   if(body.rawSpeed<300&&flags===0x20){moveProgress(body,mul(body.timeStep??1,2));event=6;}
   else if(body.rawSpeed<(type(other)===32&&other.reactionState!==2?2000:500))event=6;
   if(event===0){
    body.height=add(body.height??0,div(height(other),2));
    const product=mul(mul(height(other),abs(z)),2);
    body.verticalSpeed=add(vertical(body),mul(div(div(product,0x4000),16),4));
   }
  }else{
   fell=damage(body,other,severity,event,x);
   if(event===1||event===2){
    if(fell){if(event===2)body.rawSpeed=add(body.rawSpeed,z);}
    else if(sub(body.rawSpeed,otherForward)<0x1771)body.rawSpeed=add(body.rawSpeed,z);
    else beginFall(body,event,true);
   }else if(fell)body.verticalSpeed=add(vertical(body),div(abs(z),256));
   else{
    const amount=div(abs(z),2);
    body.lateralSpeed=other.lateral<body.lateral?add(Math.max(0,body.lateralSpeed),amount):
     sub(Math.min(0,body.lateralSpeed),amount);
    body.rawSpeed=Math.max(0,sub(body.rawSpeed,div(abs(z),4)));
   }
  }
 }
 if(event!==0){
  const nudge=mul(div(width(body)+width(other),16),body.timeStep??1);
  body.lateral=other.lateral<body.lateral?add(body.lateral,nudge):sub(body.lateral,nudge);
 }
 if(!fell&&oldSide!==body.lateralSpeed){
  const reaction=mul(mul(body.contact.steeringGain,sub(body.lateralSpeed,oldSide)),2);
  body.steerState=limitSteer(add(body.steerState,div(reaction,256)));
 }
 body.rawSpeed=clamp(body.rawSpeed,-1000,30000);
 body.verticalSpeed=clamp(vertical(body),-10000,0x600);
}
// Use the original mounted-bike callback after an authored fixed obstacle
// has been hit. Only the obstacle footprint and its sweep are NYC-specific.
export function contactFixedObstacle(bike,lateral,halfWidth,frontal,forwardEntry){
 const other={lateral,contact:{type:1,halfWidth,halfHeight:0x3000}};
 const z=forwardEntry?-forward(bike):0;
 const x=-(bike.contactLateralSpeed??bike.lateralSpeed??0);
 bikeCallback(bike,other,z,x,0,frontal?0x40:0,0);
}
let randomState=1;
function sourceRandom(){randomState=(mul(randomState,0x343fd)+0x269ec3)>>>0;return (randomState>>>16)&0x7fff;}
function riderCallback(body,other,random){
 // Linked bike pairs are normally excluded by436a40; preserve callback gate too.
 if(type(other)===2||(body.linkedBody===other&&other.rawSpeed<10&&(other.height??0)===0))return;
 if(body.fallState!==2||other.rawSpeed>0x6a3){
  if(type(other)&0x15)body.height=mul(height(other),2);
  body.height=Math.min(0x5000,body.height??0);
  const speed=abs(body.rawSpeed);
  body.verticalSpeed=speed<501?0:add(abs(div(vertical(body),2)),div(speed,16));
  body.rawSpeed=sub(body.rawSpeed,div(body.rawSpeed,4));
  if(body.currentAction!==33&&body.currentAction!==29){body.riderAction=28;body.riderNextAction=28;}
  body.verticalSpeed=Math.min(0x150,body.verticalSpeed);
  if(body.fallState===2&&other.rawSpeed>0x6a4){
   body.rawSpeed=add(body.rawSpeed,div(other.rawSpeed,4));body.fallState=1;
   body.riderAction=34;body.riderNextAction=38;
  }
 }
 if(vertical(body)<3000){
  const nudge=mul(div(width(body)+width(other),16),body.bikeTimeStep??body.timeStep??1);
  body.lateral=other.lateral<body.lateral?add(body.lateral,nudge):sub(body.lateral,nudge);
  moveProgress(body,(random()%0x21)-0x10);
 }
 body.rawSpeed=clamp(body.rawSpeed,-2000,30000);body.verticalSpeed=clamp(vertical(body),-10000,10000);
 body.contactHit=true;
}
// Full three-axis source separation. Bounds are intervals [height,height+2*h].
// Previous positions select the entered axis. Impulses use pre-step projected
// velocity (+108/10c/110), not pixel movement or on-screen speed.
function resolvePair(a,b,random){
 if(a===b)return 0;
 if(a.progress<b.progress)return resolvePair(b,a,random);
 if(!a.contact||!b.contact||![a,b].every(v=>Number.isInteger(v.routeMask)))return -1;
 if(a.linkedBody===b||b.linkedBody===a)return 0;
 if(![a,b].every(v=>['progress','lateral','previousProgress','previousLateral','rawSpeed','lateralSpeed'].every(k=>Number.isInteger(v[k]))))return -1;
 if(!(a.routeMask&b.routeMask&3)||abs(sub(a.progress,b.progress))>length(a)+length(b)||
  abs(sub(a.lateral,b.lateral))>width(a)+width(b)||
  abs(add(sub(a.height??0,b.height??0),sub(height(a),height(b))))>height(a)+height(b))return 0;
 const wa=weight(a),wb=weight(b),sum=wa+wb;
 const splitA=p=>div(mul(p,wb),sum)+3,splitB=p=>div(mul(p,wa),sum)+3;
 const impulse=get=>type(b)===1?mul(sub(get(b),get(a)),div(wb*2,sum)):
  div(mul(mul(sub(get(b),get(a)),wb),2),sum);
 const forwardA=forward(a),forwardB=forward(b);
 const rel=sub(forwardA,forwardB),display=abs((rel>>9)+(rel>>12)+(rel>>7));
 let z=0,x=0,y=0,fa=0,fb=0;
 const low=()=>height(a)<div(height(b),2)&&(a.height??0)===0?1:
  height(b)<div(height(a),2)&&(b.height??0)===0?2:0;
 const liftHigh=(which)=>{
  const p=height(a)+height(b)-abs(add(sub(a.height??0,b.height??0),sub(height(a),height(b))))+0x800;
  const high=which===1?b:a;high.height=add(high.height??0,p+3);
 };
 if(abs(sub(a.previousProgress,b.previousProgress))>length(a)+length(b)){
  const l=low();
  if(b.lateral-width(b)<a.lateral-div(width(a),2)&&a.lateral+div(width(a),2)<b.lateral+width(b)&&height(b)>0x2000)fa|=0x40;
  if(a.lateral-width(a)<b.lateral-div(width(b),2)&&b.lateral+div(width(b),2)<a.lateral+width(a)&&height(a)>0x2000)fb|=0x40;
  const p=length(a)+length(b)-abs(sub(a.progress,b.progress))+8;
  if(l)liftHigh(l);
  if(b.previousProgress<a.previousProgress){
   fa|=1;fb|=2;if(!l){moveProgress(a,splitA(p));if(type(a)!==4||display<20)moveProgress(b,-splitB(p));}
  }else{fa|=2;fb|=1;if(!l){if(type(a)!==4||display<20)moveProgress(a,-splitA(p));moveProgress(b,splitB(p));}}
  z=impulse(forward);
 }
 if(abs(sub(a.previousLateral,b.previousLateral))>width(a)+width(b)){
  const p=width(a)+width(b)-abs(sub(a.lateral,b.lateral))+0x800;
  if(b.previousLateral<a.previousLateral){fa|=4;fb|=8;a.lateral=add(a.lateral,splitA(p));b.lateral=sub(b.lateral,splitB(p));}
  else{fa|=8;fb|=4;a.lateral=sub(a.lateral,splitA(p));b.lateral=add(b.lateral,splitB(p));}
  x=impulse(v=>v.contactLateralSpeed??v.lateralSpeed);
 }
 if(abs(add(sub(a.previousHeight??0,b.previousHeight??0),sub(height(a),height(b))))>height(a)+height(b)){
  const p=height(a)+height(b)-abs(add(sub(a.height??0,b.height??0),sub(height(a),height(b))))+0x800;
  if((b.previousHeight??0)<(a.previousHeight??0)){
   fa|=0x20;fb=(fb&~0x40)|0x10;a.height=add(a.height??0,splitA(p));b.height=sub(b.height??0,splitB(p));
   if(b.height<0){a.height=sub(a.height,b.height);b.height=0;}
  }else{
   fa=(fa&~0x40)|0x10;fb|=0x20;a.height=sub(a.height??0,splitA(p));b.height=add(b.height??0,splitB(p));
   if(a.height<0){b.height=sub(b.height,a.height);a.height=0;}
  }
  y=impulse(v=>v.contactVerticalSpeed??vertical(v));
 }
 if(!fa){
  const l=low();if(l)liftHigh(l);
  else{
   z=impulse(forward);x=impulse(v=>v.contactLateralSpeed??v.lateralSpeed);
   if(abs(div(z,4))<abs(x)||(a.contactLateralSpeed??a.lateralSpeed)<=forward(a)){
    const p=width(a)+width(b)-abs(sub(a.lateral,b.lateral))+0x800;
    if(type(a)!==4){if(x<0){fa|=8;a.lateral=sub(a.lateral,splitA(p));}else{fa|=4;a.lateral=add(a.lateral,splitA(p));}}
    if(type(b)!==4){if(-x<1){fb|=8;b.lateral=sub(b.lateral,splitB(p));}else{fb|=4;b.lateral=add(b.lateral,splitB(p));}}
   }else{
    const p=length(a)+length(b)-abs(sub(a.progress,b.progress))+8;
    if(z<0){fa|=2;if(type(a)!==4||display<20)moveProgress(a,-splitA(p));}else{fa|=1;moveProgress(a,splitA(p));}
    if(-z<1){fb|=2;if(type(b)!==4||display<20)moveProgress(b,-splitB(p));}else{fb|=1;moveProgress(b,splitB(p));}
   }
  }
 }
 for(const body of [a,b]){body.previousProgress=body.progress;body.previousLateral=body.lateral;body.previousHeight=body.height??0;body.contactHit=true;}
 const callback=(v,o,z,x,y,f,of)=>{
  if(type(v)===4)bikeCallback(v,o,z,x,y,f,of);
  else if(type(v)===8)riderCallback(v,o,v.random??random);
  else if(type(v)===16)trafficContactCallback(v,o);
 };
 callback(a,b,z,x,y,fa,forwardB);callback(b,a,-z,-x,-y,fb,forwardA);
 return 1;
}
/** Mounted/loose motorcycle pairs; mutates positions, height, velocity and
 * contact state. Returns1 handled,0 no overlap,-1 invalid/unsupported types. */
export function resolveBikeContact(a,b){
 if(a.contact?.type!==4||b.contact?.type!==4)return -1;
 return resolvePair(a,b,sourceRandom);
}
/** Detached rider8 vs motorcycle4, rider8 or traffic16. Set linkedBody to the associated
 * native bike/rider body to exclude self-pairs. riderAction/riderNextAction and
 * fallState changes must be committed to RiderFall, not just its Wasm physics.
 * Pass random from that rider's source LCG to retain its action RNG sequence. */
export function resolveRiderContact(a,b,{random=sourceRandom}={}){
 if(![4,8,16].includes(a.contact?.type)||![4,8,16].includes(b.contact?.type)||
  (a.contact.type!==8&&b.contact.type!==8))return -1;
 return resolvePair(a,b,random);
}
