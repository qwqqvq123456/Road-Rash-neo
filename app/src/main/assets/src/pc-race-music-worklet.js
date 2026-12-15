import {RaceMusicQueue} from './pc-race-music-queue.js?v=0.64';
class OriginalRaceMusicProcessor extends AudioWorkletProcessor{
 constructor(){
  super();this.queue=new RaceMusicQueue();this.bridge=null;this.diagnostics=false;this.nonzeroFrames=0;this.peak=0;
  this.port.onmessage=({data})=>{
   if(data.type==='connect'){
    this.bridge=data.port;this.bridge.onmessage=({data})=>{
     if(data.generation!==this.queue.generation)return;
     if(data.type==='ready')this.queue.ready=true;
     if(data.type==='error'){this.queue.clear(data.generation);this.port.postMessage(data);return;}
     if(data.type==='pcm'){try{this.queue.push(data.generation,data.pcm);}catch(error){this.queue.clear(data.generation);this.port.postMessage({type:'error',generation:data.generation,message:error.message});return;}}
     this.request();
    };this.bridge.start();
   }else if(data.type==='clear'){this.queue.clear(data.generation);this.nonzeroFrames=0;this.peak=0;}
   else if(data.type==='diagnostics')this.diagnostics=Boolean(data.value);
   else if(data.type==='inspect')this.port.postMessage({type:'diagnostics',requestId:data.requestId,generation:this.queue.generation,frames:this.queue.frames,offset:this.queue.offset,pending:this.queue.pending,blocks:this.queue.blocks.length,playing:this.queue.playing,ready:this.queue.ready,nonzeroFrames:this.nonzeroFrames,peak:this.peak});
   else if(data.type==='playing')this.queue.playing=Boolean(data.value);
  };
 }
 request(){
  if(!this.bridge)return;
  for(let i=this.queue.requestCount();i>0;i--){this.queue.pending++;
   this.bridge.postMessage({type:'render',generation:this.queue.generation});}
 }
 process(_inputs,outputs){
  const [left,right]=outputs[0];this.queue.read(left,right);
  if(this.diagnostics)for(let i=0;i<left.length;i++){const peak=Math.max(Math.abs(left[i]),Math.abs(right[i]));if(peak>0)this.nonzeroFrames++;this.peak=Math.max(this.peak,peak);}
  this.request();return true;
 }
}
registerProcessor('pc-original-race-music',OriginalRaceMusicProcessor);
