//4350e0 chooses two source bike4/car16 objects around the player in the
//progress-ordered list.434fd0 drives two fixed EngOther/Engcar11 pairs.
//Callers must put actors in the listener's RNOD frame; private-road spatial
//correction434f40 is explicit input, never guessed from serialized indices.
import {PCEngineAudio,sourceEnginePitch,sourceEngineSpatial,sourceEngineCommand,sourceEnginePlaybackCommand} from './pc-engine-audio.js?v=0.64';
const div=(a,b)=>Math.trunc(a/b)|0;
const typeOf=a=>a.contact?.type??a.type??0;

export function sourceNearbyEngineSelection(player,actors,listenerProgress){
 const ordered=[player,...actors.filter(a=>a!==player)].sort((a,b)=>b.progress-a.progress);
 const index=ordered.indexOf(player);let front=index-1,back=index;
 let frontDone=false,backDone=false,first=null,second=null,nearest=0x1e00,nextNearest=0x1e00;
 for(;;){
  back++;
  let previousNearest;
  for(;;){
   if(frontDone&&backDone)return [first,second];
   previousNearest=nearest;
   if(front<0||frontDone)frontDone=true;
   else{
    const actor=ordered[front],distance=Math.abs(((actor.progress|0)-(listenerProgress|0))|0),type=typeOf(actor);
    if(type===4||type===16){
     if(distance<nearest){second=first;first=actor;previousNearest=distance;nextNearest=nearest;}
     else if(nextNearest<=distance)frontDone=true;
     else{second=actor;nextNearest=distance;}
    }
    front--;
   }
   nearest=previousNearest;
   if(back<ordered.length&&!backDone)break;
   backDone=true;
  }
  const actor=ordered[back],distance=Math.abs(((actor.progress|0)-(listenerProgress|0))|0),type=typeOf(actor);
  if(type===4||type===16){
   if(distance<previousNearest){second=first;first=actor;nearest=distance;nextNearest=previousNearest;}
   else if(distance<nextNearest){second=actor;nextNearest=distance;}
   // This is the original front flag, including the apparent asymmetry.
   else frontDone=true;
  }
 }
}
export function sourceNearbyCarCommand(mix,file,percent){
 const frequency=Math.imul(mix.doppler,59);
 const volume=Math.imul(div(Math.imul(mix.volume,0x4fff),0x6400),percent|0);
 return sourceEnginePlaybackCommand(file,frequency,volume,mix.pan);
}
export class PCNearbyEngineController{
 constructor(engineManifest,nearbyManifest){this.engineManifest=engineManifest;this.manifest=nearbyManifest;this.reset();}
 reset(){this.pitches=new WeakMap();this.last=[{action:'stop'},{action:'stop'}];}
 step(player,actors,listener,{enginePercent}={}){
  const percent=enginePercent??this.engineManifest.sourceMixTable[div(this.engineManifest.defaultMaster*this.manifest.defaultOtherEngine,100)];
  this.last=sourceNearbyEngineSelection(player,actors,listener.progress).map(actor=>{
   if(!actor)return {action:'stop'};
   const mix=sourceEngineSpatial(actor,listener);
   //434fd0 issues no4141c0/stop request for spatial volume0. Preserve
   //that held handle state; it is not the player's always-updated path.
   if(mix.volume===0)return {action:'hold',actor,mix};
   if(typeOf(actor)===16)return {action:'play',actor,command:sourceNearbyCarCommand(mix,this.manifest.carFile,percent)};
   const key=actor.owner??actor,specId=actor.specId;
   if(!Number.isInteger(specId)||specId<1||specId>15)throw RangeError('Nearby bike needs its original SPEC id');
   const gear=Math.max(0,Math.min(6,actor.gear|0)),ratio=this.engineManifest.gearPitchRatios[specId-1][gear];
   const previous=this.pitches.get(key)??{rpm:0x2000,lastSpeed:0,amplitude:0};
   const pitch=sourceEnginePitch(previous,actor,ratio);this.pitches.set(key,pitch);
   return {action:'play',actor,command:sourceEngineCommand(pitch,mix,this.manifest.bikeFile,percent)};
  });
  return this.last;
 }
}
export class PCNearbyEngineAudio{
 static async create(context,playerEngine,read=async file=>{
  const response=await fetch('/public/assets/pc/audio/'+file+'?v=0.64');if(!response.ok)throw Error('PC nearby engine '+response.status+' '+file);
  return file.endsWith('.json')?response.json():response.arrayBuffer();
 }){
  const manifest=await read('nearby-engine-manifest.json');
  const buffers=new Map(playerEngine.buffers);
  await Promise.all(manifest.files.map(async source=>buffers.set(source.file,await context.decodeAudioData(await read(source.file)))));
  return new PCNearbyEngineAudio(context,buffers,playerEngine.manifest,manifest);
 }
 constructor(context,buffers,engineManifest,manifest){
  this.controller=new PCNearbyEngineController(engineManifest,manifest);
  const all={...engineManifest,files:[...engineManifest.files,...manifest.files]};
  this.voices=[new PCEngineAudio(context,buffers,all),new PCEngineAudio(context,buffers,all)];this.audible=true;
 }
 reset(){this.controller.reset();for(const voice of this.voices)voice.reset();}
 setVolume(value){for(const voice of this.voices)voice.setVolume(value);}
 setAudible(value){this.audible=Boolean(value);for(const voice of this.voices)voice.setAudible(value);}
 stopAll(){for(const voice of this.voices)voice.stopAll();}
 tick(player,actors,listener,options){
  if(!this.audible){this.stopAll();return this.controller.last;}
  const requests=this.controller.step(player,actors,listener,options);
  requests.forEach((request,i)=>{
   if(request.action==='stop')this.voices[i].stopAll();
   else if(request.action==='play')this.voices[i].playCommand(request.command);
  });
  return requests;
 }
}
