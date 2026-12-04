// WebAudio output only. Distances, decibel conversion and callback clocks
// come from the separate source-derived siren controller.
import {PCPoliceSiren,PC_SIREN_FILES,policeSirenMix} from './pc-police-siren.js?v=0.64';
export class PCPoliceAudio {
  static async create(context,read=async file=>{
    const response=await fetch('/public/assets/pc/audio/'+file+'?v=0.64');
    if(!response.ok)throw new Error('PC audio '+response.status);
    return response.arrayBuffer();
  }){
    const buffers=await Promise.all(PC_SIREN_FILES.map(async file=>context.decodeAudioData(await read(file))));
    return new PCPoliceAudio(context,buffers);
  }
  constructor(context,buffers){
    this.context=context;this.buffers=buffers;this.sequence=new PCPoliceSiren();
    this.output=context.createGain();this.panner=context.createStereoPanner();
    this.output.connect(this.panner);this.panner.connect(context.destination);
    this.audible=true;this.volume=1;this.mix={volume:0,gain:0,pan:0};this.output.gain.value=0;
  }
  start(index){
    this.stopNode();
    const node=this.context.createBufferSource();node.buffer=this.buffers[index];
    node.loop=true;node.connect(this.output);this.node=node;
    node.onended=()=>{
      if(this.node!==node)return;
      this.node=null;node.disconnect();
      const change=this.sequence.ended();if(change)this.start(change.start);
    };
    node.start();
  }
  stopNode(){
    if(!this.node)return;
    const node=this.node;this.node=null;node.onended=null;node.stop();node.disconnect();
  }
  reset(){this.sequence.reset();this.stopNode();this.mix={volume:0,gain:0,pan:0};this.applyMix();}
  setAudible(value){this.audible=Boolean(value);this.applyMix();}
  setVolume(value){this.volume=Math.max(0,Math.min(1,Number.isFinite(value)?value:1));this.applyMix();}
  applyMix(){
    this.output.gain.value=this.audible?this.mix.gain*this.volume:0;
    this.panner.pan.value=this.mix.pan;
  }
  tick(police,listener){
    this.mix=policeSirenMix(police?.hasRoad===false?null:police,listener,
      {lateralCorrection:police?.lateralCorrection??0});
    const change=this.sequence.step(this.mix);
    if(change.stop)this.stopNode();
    if(change.start!==undefined)this.start(change.start);
    if(change.releaseLoop&&this.node)this.node.loop=false;
    this.applyMix();return change;
  }
}
