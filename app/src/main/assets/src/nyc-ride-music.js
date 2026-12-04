// The race audio context is unlocked by the same gesture as the engine and siren.
export class NYCRideMusic {
  static async create(context){
    const url='/public/nyc-run/audio/open-bridge-groove.mp3';
    const response=await fetch(url);
    if(!response.ok)throw new Error('比赛录音加载失败 '+response.status);
    const buffer=await context.decodeAudioData(await response.arrayBuffer());
    return new NYCRideMusic(context,buffer);
  }
  constructor(context,buffer){
    this.context=context;this.buffer=buffer;
    this.output=context.createGain();
    this.output.connect(context.destination);
    this.stop();
  }
  state(){return {status:this.active?'ready':'idle',source:this.active?'open-bridge-groove.mp3':null};}
  setVolume(value){this.output.gain.setTargetAtTime(Math.max(0,Math.min(1,value)),this.context.currentTime,.02);}
  start(){this.stop();this.active=true;this.setAudible(this.audible);}
  setAudible(value){
    this.audible=value;
    if(value&&this.active&&!this.node){
      this.node=this.context.createBufferSource();
      this.node.buffer=this.buffer;this.node.loop=true;this.node.connect(this.output);
      this.startedAt=this.context.currentTime;
      this.node.start(0,this.offset);
    }else if(!value&&this.node){
      this.offset=(this.offset+this.context.currentTime-this.startedAt)%this.buffer.duration;
      this.node.stop();this.node.disconnect();this.node=null;
    }
  }
  stop(){
    if(this.node){this.node.stop();this.node.disconnect();this.node=null;}
    this.active=false;this.offset=0;
  }
}

// Stream the longer auction track instead of keeping its decoded PCM in memory.
export class NYCAuctionMusic {
  constructor(context){
    this.context=context;
    this.track=new Audio('/public/nyc-run/audio/tightening-call.mp3');
    this.track.preload='none';
    this.track.loop=true;
    this.output=context.createGain();
    context.createMediaElementSource(this.track).connect(this.output);
    this.output.connect(context.destination);
  }
  update(audible,volume){
    this.output.gain.setTargetAtTime(volume,this.context.currentTime,.02);
    if(!audible){this.track.pause();return;}
    if(this.context.state==='suspended')this.context.resume().catch(()=>{});
    if(this.track.paused)this.track.play().catch(error=>{
      if(error.name!=='AbortError'&&error.name!=='NotAllowedError')console.warn('拍卖配乐无法播放',error);
    });
  }
  stop(){this.track.pause();this.track.currentTime=0;}
}
