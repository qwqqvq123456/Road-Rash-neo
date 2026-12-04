import {sourceRaceMusicPlan,sourceRaceMusicVolumeWord} from './pc-race-music-transport.js?v=0.64';
const root='/public/assets/pc/audio/';
async function read(file,json=false){
 const response=await fetch(root+file+'?v=0.64');if(!response.ok)throw Error('Race music '+response.status+' '+file);
 return json?response.json():response.arrayBuffer();
}
export class PCRaceMusicAudio{
 static async create(context,{onState=()=>{}}={}){
  if(!context.audioWorklet)throw Error('此浏览器暂不支持比赛音乐播放');
  const [manifest,gmManifest]=await Promise.all([read('race-midi/manifest.json',true),read('browser-gm/manifest.json',true),
    context.audioWorklet.addModule(new URL('./pc-race-music-worklet.js?v=0.64',import.meta.url))]);
  return new PCRaceMusicAudio(context,manifest,gmManifest,onState);
 }
 constructor(context,manifest,gmManifest,onState){
  this.context=context;this.manifest=manifest;this.gmManifest=gmManifest;this.onState=onState;
  this.generation=0;this.audible=false;this.volume=1;this.status='idle';this.source=null;
  this.output=context.createGain();this.output.gain.value=0;this.output.connect(context.destination);
  this.node=new AudioWorkletNode(context,'pc-original-race-music',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[2]});
  this.node.connect(this.output);
  this.node.onprocessorerror=()=>{this.error='比赛音乐音频处理失败';this.setStatus('error');};
  this.node.port.onmessage=({data})=>{if(data.type==='error'&&data.generation===this.generation){this.error=data.message;this.setStatus('error');}};
  this.worker=new Worker(new URL('./pc-race-music-worker.js?v=0.64',import.meta.url),{type:'module'});
  const bridge=new MessageChannel();
  this.node.port.postMessage({type:'connect',port:bridge.port1},[bridge.port1]);
  this.worker.postMessage({type:'connect',port:bridge.port2},[bridge.port2]);
  this.worker.onmessage=({data})=>{
   if(data.generation!==this.generation)return;
   if(data.type==='ready'){this.source=data.source;this.setStatus('ready');}
   if(data.type==='error'){this.error=data.message;this.setStatus('error');}
  };
  this.worker.onerror=event=>{this.error=event.message;this.setStatus('error');};
 }
 setStatus(value){this.status=value;this.onState(this.state());}
 state(){return {status:this.status,source:this.source,error:this.error??null,host:'TimGM6mb browser GM; not Creative 1MGM'};}
 setVolume(value){
  this.volume=Math.max(0,Math.min(1,Number.isFinite(value)?value:1));
  // WinMM433f70's255-step scalar, separate from the PCM summation.
  this.output.gain.setValueAtTime((sourceRaceMusicVolumeWord(100,Math.round(this.volume*100))>>>8&255)/255,this.context.currentTime);
 }
 setAudible(value){
  value=Boolean(value);if(value===this.audible)return;this.audible=value;
  this.node.port.postMessage({type:'playing',value});
 }
 stop(){
  this.generation++;this.source=null;this.error=null;
  this.node.port.postMessage({type:'clear',generation:this.generation});
  this.worker.postMessage({type:'stop',generation:this.generation});this.setStatus('idle');
 }
 async start(course,nickname=''){
  this.stop();const token=this.generation;this.setStatus('loading');
  try{
   const plan=sourceRaceMusicPlan(this.manifest,course,{nickname,awe32BanksLoaded:true});
   const [midiBytes,banks,wasmBytes,gmBytes]=await Promise.all([
    read('race-midi/'+plan.selection.midi),
    Promise.all(plan.selection.banks.map(async source=>({...source,bytes:await read('race-midi/'+source.file)}))),
    fetch('/public/pc_gm_synth.wasm?v=0.64').then(response=>{if(!response.ok)throw Error('GM synthesizer '+response.status);return response.arrayBuffer();}),
    read('browser-gm/'+this.gmManifest.file)
   ]);
   if(token!==this.generation)return;
   this.node.port.postMessage({type:'playing',value:this.audible});
   this.worker.postMessage({type:'load',generation:token,sampleRate:this.context.sampleRate,midiBytes,banks,wasmBytes,gmBytes,
    source:plan.selection.midi},[midiBytes,...banks.map(bank=>bank.bytes),wasmBytes,gmBytes]);
  }catch(error){if(token===this.generation){this.error=error.message;this.setStatus('error');}}
 }
 dispose(){this.stop();this.worker.terminate();this.node.disconnect();this.output.disconnect();}
}
