// Native435e60 loops,4349c0 pitch and434ce0 player engine output.
// Physical input stays in original integer units; this never drives the bike.
import {pcAngleOf} from './pc-rider-view.js?v=0.64';
const div=(a,b)=>Math.trunc(a/b)|0,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function sourceEnginePitch(previous,actor,ratio){
 let {rpm=0x2000,lastSpeed=0,amplitude=0}=previous;
 const speed=actor.rawSpeed|0;
 if(lastSpeed!==speed||speed===0){
  if((actor.height|0)<=100||speed===0){
   lastSpeed=speed;
   const desired=(div(Math.imul(ratio,speed),256)+0x2000)|0;
   rpm=!(actor.fallState|0)||rpm<=0x2000?clamp(desired,rpm-0x2000,rpm+0x2000):(rpm-0x1000)|0;
  }else rpm=Math.min(0xffff,(rpm+0x1000)|0);
  amplitude=0x9ffe;
 }
 return {rpm,lastSpeed,amplitude};
}
export function sourceEngineSpatial(actor,listener){
 const dz=((actor.progress|0)-(listener.progress|0))|0;
 const dx=(div(actor.lateral|0,256)-div(listener.lateral|0,256)+(actor.lateralCorrection??0))|0;
 const z=Math.abs(dz),x=Math.abs(dx),distance=z-div(Math.min(z,x),2)+x;
 if(z>=0x1e00||distance>=0x1e00||actor.hasRoad===false)return {doppler:256,volume:0,pan:0};
 const scalar=div((0x1e00-distance)*8,256),volume=div(Math.imul(scalar,scalar),256);
 const forward=actor.forwardSpeed??actor.rawSpeed??0,listenerForward=listener.forwardSpeed??0;
 const relative=dz<0?forward-listenerForward:listenerForward-forward;
 const denominator=0x13b00-relative;
 const doppler=denominator?div(0x13b0000,denominator):256;
 let angle=dz<0x300?(pcAngleOf(dz,dx)&255):(actor.soundAngle??0)>>>24;
 if(angle>0xc0)angle-=0x100;else if(angle>0x40)angle=0x80-angle;
 return {doppler,volume,pan:angle*0x62};
}
export function sourceEnginePlaybackCommand(file,requestedFrequency,volume,pan){
 const frequency=clamp(requestedFrequency,100,100000);
 const db=clamp(div(Math.imul(volume,10000),0x4000)-10000,-10000,0);
 return {file,frequency,volume,db,gain:10**(db/2000),pan:clamp(pan,-10000,10000)/10000,playing:db>=-8999};
}
export function sourceEngineCommand(pitch,mix,file,enginePercent){
 const frequency=div(Math.imul(mix.doppler,pitch.rpm),512);
 const volume=Math.imul(div(Math.imul(pitch.amplitude,mix.volume),0xef10),enginePercent|0);
 return sourceEnginePlaybackCommand(file,frequency,volume,mix.pan);
}
export class PCEngineController{
 constructor(manifest,specId=1){this.manifest=manifest;this.configure(specId);}
 configure(specId){
  if(!Number.isInteger(specId)||specId<1||specId>15)throw RangeError('Invalid original engine SPEC');
  this.specId=specId;this.reset();
 }
 reset(){this.pitch={rpm:0x2000,lastSpeed:0,amplitude:0};this.tunnel=false;this.last=null;}
 step(actor,listener,{enginePercent}={}){
  const gear=clamp(actor.gear|0,0,6),ratio=this.manifest.gearPitchRatios[this.specId-1][gear];
  this.pitch=sourceEnginePitch(this.pitch,actor,ratio);
  const mix=sourceEngineSpatial(actor,listener);
  const percent=enginePercent??this.manifest.sourceMixTable[div(this.manifest.defaultMaster*this.manifest.defaultPlayerEngine,100)];
  const file=actor.nitro?'engnitro.wav':this.tunnel?'engtunne.wav':this.manifest.familyBySpec[this.specId-1];
  this.last={...sourceEngineCommand(this.pitch,mix,file,percent),rpm:this.pitch.rpm};
  //434c40 runs before434a80 writes the tunnel byte. Keep the prior
  // callback flag instead of anticipating a section transition.
  if(actor.effectsMuted!==true)this.tunnel=actor.roadKind===3;
  return this.last;
 }
}
export class PCEngineAudio{
 static async create(context,read=async file=>{
  const response=await fetch('/public/assets/pc/audio/'+file+'?v=0.64');if(!response.ok)throw Error('PC engine '+response.status+' '+file);
  return file.endsWith('.json')?response.json():response.arrayBuffer();
 }){
  const manifest=await read('engine-manifest.json');
  const buffers=new Map(await Promise.all(manifest.files.map(async source=>[source.file,await context.decodeAudioData(await read(source.file))])));
  return new PCEngineAudio(context,buffers,manifest);
 }
 constructor(context,buffers,manifest){
  this.context=context;this.buffers=buffers;this.manifest=manifest;
  this.controller=new PCEngineController(manifest);this.audible=true;this.volume=1;this.phases=new Map();
  this.output=context.createGain();this.output.connect(context.destination);
 }
 configure(specId){this.stopAll();this.phases.clear();this.controller.configure(specId);}
 reset(){this.stopAll();this.phases.clear();this.controller.reset();}
 setAudible(value){this.audible=Boolean(value);if(!this.audible)this.stopAll();this.applyVolume();}
 setVolume(value){this.volume=clamp(Number.isFinite(value)?value:1,0,1);this.applyVolume();}
 applyVolume(){this.output.gain.value=this.audible?this.volume:0;}
 advancePhase(){
  if(!this.voice)return;
  const {file,rate,at}=this.voice,source=this.manifest.files.find(o=>o.file===file);
  this.phases.set(file,((this.phases.get(file)??0)+(this.context.currentTime-at)*rate)%source.samples);
  this.voice.at=this.context.currentTime;
 }
 stopAll(){
  if(!this.voice)return;this.advancePhase();
  const {node,gain,panner}=this.voice;this.voice=null;node.stop();node.disconnect();gain.disconnect();panner.disconnect();
 }
 tick(actor,listener,options){
  const command=this.controller.step({...actor,effectsMuted:actor.effectsMuted??!this.audible},listener,options);
  return this.playCommand(command);
 }
 //435030/435090 share4141c0's host playback adapter, but do not run the
 // player's SPEC/tunnel controller. Each nearby source slot owns a voice.
 playCommand(command){
  if(!this.audible||this.volume===0||!command.playing){this.stopAll();return command;}
  const source=this.manifest.files.find(o=>o.file===command.file);
  if(this.voice?.file!==command.file){
   this.stopAll();
   const node=this.context.createBufferSource(),gain=this.context.createGain(),panner=this.context.createStereoPanner();
   node.buffer=this.buffers.get(command.file);node.loop=true;node.connect(gain);gain.connect(panner);panner.connect(this.output);
   // decodeAudioData resamples to context rate; preserve native Hertz.
   node.playbackRate.value=command.frequency/source.sampleRate;gain.gain.value=command.gain;panner.pan.value=command.pan;
   this.voice={file:command.file,node,gain,panner,rate:command.frequency,at:this.context.currentTime};
   node.start(0,(this.phases.get(command.file)??0)/source.sampleRate);
  }else{
   this.advancePhase();this.voice.rate=command.frequency;
   // Update the current mix without passing an explicit timestamp to WXAudio.
   this.voice.node.playbackRate.value=command.frequency/source.sampleRate;
   this.voice.gain.gain.value=command.gain;
   this.voice.panner.pan.value=command.pan;
  }
  return command;
 }
}
