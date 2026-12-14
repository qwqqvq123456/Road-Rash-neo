// ROADRASH.EXE4351f0 discrete events,435e60 resource handles,4142c0 playback.
// No synthesized engine or replacement music. Ordinary effects are centered;
// native event16/17 spatial loops and the existing event19 siren are separate.
import {createCombatRandom} from './pc-combat.js?v=city-feedback28';
export const PC_EFFECT_EVENTS=Object.freeze({0:'crashlit.wav',1:'crashmed.wav',2:'crashhar.wav',
 3:['gruntm1_.wav','gruntf1_.wav'],4:['gruntm2_.wav','gruntf2_.wav'],5:['gruntm3_.wav','gruntf3_.wav'],
 6:'swishcha.wav',7:'swishgen.wav',8:'chainimp.wav',9:'clubimpa.wav',10:'kick_mw4.wav',
 11:'punchhea.wav',12:'footstep.wav',13:'skidonnr.wav',20:'bounce.wav'});
export const PC_EFFECT_FILES=Object.freeze([...new Set([...Object.values(PC_EFFECT_EVENTS).flat(),'m_yeah.wav','f_yeah.wav'])]);
// All20 original WAVs are11025Hz. decodeAudioData resamples to the
// browser context rate, so buffer.sampleRate is not the native pitch base.
export const PC_EFFECT_SOURCE_RATE=11025;
const div=(a,b)=>Math.trunc(a/b),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const sourceFemaleVoice=menuId=>[3,5,6].includes(menuId);
export function effectCommand(event,{menuId=1,volumePercent=100,random,finishLatched=false}={}){
 let file=PC_EFFECT_EVENTS[event];if(!file||((event===6||event===7)&&finishLatched))return null;
 if(Array.isArray(file))file=file[Number(sourceFemaleVoice(menuId))];
 const percent=clamp(volumePercent|0,0,100);let frequency,volume;
 if(event===12){frequency=11025;volume=div((random()%0x4b1)+0x4bc8,100)*percent;}
 else if(event===13||event===20){frequency=random()%0xbb9+0x214d;volume=percent*0x96;}
 else{frequency=random()%0xbb9+0x214d;volume=div(random()%0x1001+0x3fff,100)*percent;}
 return command(file,volume,frequency);
}
function command(file,volume,frequency){
 const db=clamp(div(volume*10000,0x4000)-10000,-10000,0);
 return {file,volume,frequency,pan:0,gain:10**(db/2000)};
}
//409ad0 emits impacts only when either participant is the player.
export function combatHitEffect(type,tick,playerInvolved){
 return playerInvolved?[11,9,8,10+(tick&1)][type]??null:null;
}
//4096f0 emits armed swings before reach, on each eligible callback. The
//native sample's busy gate suppresses repeated starts while it is playing.
export function combatSwingEffect(type,playerInvolved,poseFlags,frame){
 return playerInvolved&&((poseFlags&0x600000)!==0||frame===2)?type===1?7:type===2?6:null:null;
}
//4049c0's player impact sounds use the pre-response weighted impulses.
//Return queue IDs only: they are distinct from damage/fall event numbers.
export function vehicleSoundEvents(forwardImpulse,lateralImpulse,{isPlayer=false,fallState=0,random}={}){
 if(!isPlayer||fallState)return [];
 const z=Math.abs(forwardImpulse),x=Math.abs(lateralImpulse);
 if(z<2001&&x<1001)return [];
 return z<6001?[random()%2+3,random()%2]:[random()%2+4,random()%2+1];
}
export class PCEffectsAudio{
 static async create(context,read=async file=>{
  const r=await fetch('/public/assets/pc/audio/'+file+'?v=0.64');if(!r.ok)throw Error('PC effects '+r.status+' '+file);return r.arrayBuffer();
 }){
  const buffers=new Map(await Promise.all(PC_EFFECT_FILES.map(async file=>[file,await context.decodeAudioData(await read(file))])));
  return new PCEffectsAudio(context,buffers);
 }
 constructor(context,buffers,{random=createCombatRandom(1)}={}){
  this.context=context;this.buffers=buffers;this.random=random;this.output=context.createGain();this.output.connect(context.destination);
  this.audible=true;this.volumePercent=100;this.menuId=1;this.voices=new Map();this.queue=[];this.finishLatched=false;
 }
 setAudible(value){this.audible=Boolean(value);this.output.gain.value=this.audible?1:0;}
 setVolume(value){this.volumePercent=Math.round(clamp(Number.isFinite(value)?value:1,0,1)*100);}
 setCharacter(menuId){this.menuId=menuId|0;}
 enqueue(event){if(!this.audible||this.queue.length>=10||PC_EFFECT_EVENTS[event]===undefined)return false;this.queue.push(event);return true;}
 flush(){const events=this.queue.splice(0);return events.map(event=>this.play(event)).filter(Boolean);}
 play(event){
  if(!this.audible)return null;
  const c=effectCommand(event,{menuId:this.menuId,volumePercent:this.volumePercent,random:this.random,finishLatched:this.finishLatched});
  return c&&this.playCommand(c);
 }
 playEvent(event,{menuId=this.menuId}={}){
  if(!this.audible)return null;
  const c=effectCommand(event,{menuId,volumePercent:this.volumePercent,random:this.random,finishLatched:this.finishLatched});
  return c&&this.playCommand(c);
 }
 playCommand(c){
  if(!this.audible||this.voices.has(c.file))return null;
  const buffer=this.buffers.get(c.file);if(!buffer)return null;
  const node=this.context.createBufferSource(),gain=this.context.createGain();node.buffer=buffer;node.loop=false;
  node.playbackRate.value=clamp(c.frequency,100,100000)/PC_EFFECT_SOURCE_RATE;gain.gain.value=c.gain;
  node.connect(gain);gain.connect(this.output);this.voices.set(c.file,{node,gain});
  node.onended=()=>{if(this.voices.get(c.file)?.node===node)this.voices.delete(c.file);node.disconnect();gain.disconnect();};node.start();return c;
 }
 finish(){
  if(this.finishLatched)return null;this.finishLatched=true;
  return this.playCommand(command(sourceFemaleVoice(this.menuId)?'f_yeah.wav':'m_yeah.wav',this.volumePercent*0xcc,11025));
 }
 stopAll(){
  this.queue.length=0;
  for(const {node,gain}of this.voices.values()){node.onended=null;node.stop();node.disconnect();gain.disconnect();}this.voices.clear();
 }
 reset(){this.stopAll();this.finishLatched=false;}
}
