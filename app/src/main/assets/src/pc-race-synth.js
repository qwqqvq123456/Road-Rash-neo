import {parseSf1} from './pc-sf1.js?v=0.64';
import {createRaceLeadTone} from './pc-race-music-mix.js?v=0.64';
// CPU PCM sampler for the shipped SF1 music banks. Browser scheduling is separate:
// not calling render() pauses sample positions, envelopes, delay buffers and LFOs.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const channel=()=>({bank:0,program:0,volume:100/127,expression:1,pan:0,bend:0,bendRange:2,sustain:false,mod:0,rpnMSB:127,rpnLSB:127});
function envLevel(env,t,key,releaseAt=null,releaseLevel=0) {
  if(releaseAt!==null) return t-releaseAt>=env.release?0:releaseLevel*Math.exp(-7*(t-releaseAt)/env.release);
  let at=t-(env.delay??0); if(at<0)return 0;
  if(at<env.attack)return env.attack?at/env.attack:1; at-=env.attack;
  const hold=(env.hold??0)*2**(((env.holdKeyScale??0)*(60-key))/1200);
  if(at<hold)return 1; at-=hold;
  const decay=(env.decay??.001)*2**(((env.decayKeyScale??0)*(60-key))/1200);
  if(at<decay) return env.sustain+(1-env.sustain)*Math.exp(-7*at/decay);
  return env.sustain;
}
function lowpass(hz,q,sr) {
  const omega=2*Math.PI*clamp(hz,20,sr*.46)/sr,cos=Math.cos(omega),sin=Math.sin(omega),alpha=sin/(2*clamp(q,.5,12)),d=1+alpha;
  return [(1-cos)/2/d,(1-cos)/d,(1-cos)/2/d,-2*cos/d,(1-alpha)/d];
}
/** resolveZones({channel,bank,program,key,velocity}) -> PCM zone array.
 * midi returns {forwardToFallback}; controllers/programs always forward, while
 * notes forward only when no original zone covers that note. Note-off routing
 * remembers the corresponding note-on, even after bank/program changes.
 */
export function createRaceSampleSynth({sampleRate=44100,resolveZones,hasPreset=()=>false,maxVoices=96,mix=null}={}) {
  if(typeof resolveZones!=='function')throw new TypeError('resolveZones required');
  const channels=Array.from({length:16},channel),voices=[],routes=new Map();
  const leadTone=mix&&createRaceLeadTone(sampleRate);
  const delays=[.0297,.0371,.0411,.0437].map((s,i)=>({buffer:new Float32Array(Math.ceil(s*sampleRate)),index:0,feedback:.69+i*.025,damp:0}));
  const chorusBuffer=new Float32Array(Math.ceil(.05*sampleRate)); let chorusIndex=0,frame=0;
  let missingNotes=0,originalNotes=0,stolenVoices=0;
  function release(v) {
    if(v.releaseAt!==null)return;
    v.releaseLevel=envLevel(v.zone,v.age,v.key);v.modReleaseLevel=envLevel(v.zone.modEnv??v.zone,v.age,v.key);
    v.releaseAt=v.age;
  }
  function noteOff(ch,key) {
    const id=ch*128+key,queue=routes.get(id),entry=queue?.shift();
    if(!queue?.length)routes.delete(id);
    if(!entry)return {forwardToFallback:true};
    for(const v of entry.voices) {
      v.keyDown=false;
      if(!channels[ch].sustain)release(v);
    }
    return {forwardToFallback:entry.fallback};
  }
  function noteOn(ch,key,velocity) {
    const state=channels[ch];const zones=resolveZones({channel:ch,bank:state.bank,program:state.program,key,velocity})??[];
    const created=[];
    for(const zone of zones) {
      if(!zone.sample||zone.end<=zone.start||!zone.sampleRate)continue;
      if(zone.exclusiveClass) for(const v of voices) if(v.ch===ch&&v.zone.exclusiveClass===zone.exclusiveClass) { v.finished=true; }
      const live=voices.filter(v=>!v.finished);
      if(live.length>=maxVoices) {
        const victim=live.find(v=>v.releaseAt!==null)??live[0];victim.finished=true;stolenVoices++;
      }
      const actualKey=zone.fixedKey??key,vel=zone.fixedVelocity??velocity;
      const voice={ch,key:actualKey,midiKey:key,velocity:vel/127,zone,pos:zone.start,age:0,keyDown:true,releaseAt:null,releaseLevel:0,modReleaseLevel:0,finished:false,
        x1:0,x2:0,y1:0,y2:0,coefs:lowpass(zone.filterHz??20000,zone.filterQ??.707,sampleRate)};
      voices.push(voice);created.push(voice);
    }
    const fallback=created.length===0&&(!hasPreset({channel:ch,...state})||(ch===9&&state.bank>=1));
    if(fallback)missingNotes++;else originalNotes++;
    const id=ch*128+key;if(!routes.has(id))routes.set(id,[]);routes.get(id).push({fallback,voices:created});
    return {forwardToFallback:fallback};
  }
  function midi(status,d1=0,d2=0) {
    const ch=status&15,kind=status&240,state=channels[ch];
    if(kind===144)return d2?noteOn(ch,d1,d2):noteOff(ch,d1);
    if(kind===128)return noteOff(ch,d1);
    if(kind===192)state.program=d1;
    if(kind===224)state.bend=((d2<<7|d1)-8192)/8192;
    if(kind===176) {
      if(d1===0)state.bank=d2;
      if(d1===7)state.volume=d2/127;
      if(d1===11)state.expression=d2/127;
      if(d1===10)state.pan=d2/63.5-1;
      if(d1===1)state.mod=d2/127;
      if(d1===101)state.rpnMSB=d2;
      if(d1===100)state.rpnLSB=d2;
      if(d1===6&&state.rpnMSB===0&&state.rpnLSB===0)state.bendRange=d2;
      if(d1===64) {
        state.sustain=d2>=64;
        if(!state.sustain)for(const v of voices)if(v.ch===ch&&!v.keyDown)release(v);
      }
      if(d1===120||d1===123) {
        for(const v of voices)if(v.ch===ch){v.keyDown=false;if(d1===120)v.finished=true;else if(!state.sustain)release(v);}
        // Keep note routes until note-offs: a late note-off must not reach a
        // fallback note started later on another bank with the same key.
      }
      if(d1===121) {
        const bank=state.bank,program=state.program;Object.assign(state,channel(),{bank,program});
        for(const v of voices)if(v.ch===ch&&!v.keyDown)release(v);
      }
    }
    return {forwardToFallback:true};
  }
  function render(frames) {
    if(!Number.isInteger(frames)||frames<0)throw new RangeError('Invalid PCM frame count');
    const out=new Float32Array(frames*2),wet=new Float32Array(frames),chorusSend=new Float32Array(frames),dt=1/sampleRate;
    const lead=leadTone&&new Float32Array(frames*2);
    for(const v of voices) {
      if(v.finished)continue;const z=v.zone,c=channels[v.ch];
      const voiceMix=mix?.channels[v.ch],bus=voiceMix?.lead?lead:out;
      const pan=clamp((z.pan??0)+c.pan,-1,1),left=Math.cos((pan+1)*Math.PI/4),right=Math.sin((pan+1)*Math.PI/4);
      const amp=(z.gain??1)*(v.velocity**2)*(c.volume*c.expression)**2*(voiceMix?.gain??1);
      const baseStep=z.sampleRate/sampleRate*2**(((v.key-(z.rootKey??60))*(z.scaleTuning??100)+(z.tuneCents??0)+c.bend*c.bendRange*100)/1200);
      let step=baseStep,coefs=v.coefs;
      for(let i=0;i<frames;i++) {
        if(v.pos>=z.end||v.age>(v.releaseAt??Infinity)+(z.release??.1)) {v.finished=true;break;}
        if((i&31)===0) {
          const modEnv=envLevel(z.modEnv??z,v.age,v.key,v.releaseAt,v.modReleaseLevel);
          const lfo=v.age>=(z.lfoDelay??0)?Math.sin(2*Math.PI*(z.lfoHz??0)*v.age):0;
          const vib=v.age>=(z.vibratoDelay??0)?Math.sin(2*Math.PI*(z.vibratoHz??0)*v.age):0;
          step=baseStep*2**((modEnv*(z.modEnvToPitchCents??0)+lfo*((z.lfoPitchCents??0)+c.mod*50)+vib*(z.vibratoCents??0))/1200);
          coefs=lowpass((z.filterHz??20000)*2**((modEnv*(z.modEnvToFilterCents??0)+lfo*(z.lfoFilterCents??0))/1200),z.filterQ??.707,sampleRate);
        }
        const index=Math.floor(v.pos),fraction=v.pos-index;
        const looping=z.loopMode===1||(z.loopMode===3&&v.releaseAt===null);
        const next=looping&&index+1>=z.loopEnd?z.loopStart:Math.min(index+1,z.end-1);
        const input=z.sample[index]+fraction*(z.sample[next]-z.sample[index]);
        const filtered=coefs[0]*input+coefs[1]*v.x1+coefs[2]*v.x2-coefs[3]*v.y1-coefs[4]*v.y2;
        v.x2=v.x1;v.x1=input;v.y2=v.y1;v.y1=filtered;
        const envelope=envLevel(z,v.age,v.key,v.releaseAt,v.releaseLevel);
        const tremolo=(z.lfoVolumeDb??0)?10**(-Math.abs(z.lfoVolumeDb*Math.sin(2*Math.PI*(z.lfoHz??0)*v.age))/20):1;
        const value=filtered*amp*envelope*tremolo*.28;
        bus[i*2]+=value*left;bus[i*2+1]+=value*right;
        wet[i]+=value*(z.reverb??0);chorusSend[i]+=value*(z.chorus??0);
        v.pos+=step;v.age+=dt;
        if(looping&&z.loopEnd>z.loopStart&&v.pos>=z.loopEnd) v.pos=z.loopStart+(v.pos-z.loopStart)%(z.loopEnd-z.loopStart);
      }
      v.coefs=coefs;
    }
    // Low-cost chorus and a damped four-comb room. These model the send buses,
    // not the undocumented EMU8000 hardware's exact effect algorithms.
    for(let i=0;i<frames;i++) {
      if(leadTone){
        out[2*i]+=leadTone.sample(lead[2*i],0);out[2*i+1]+=leadTone.sample(lead[2*i+1],1);
      }
      const delay=sampleRate*(.018+.003*Math.sin(2*Math.PI*.7*(frame+i)/sampleRate));
      const read=(chorusIndex-Math.floor(delay)+chorusBuffer.length)%chorusBuffer.length;
      const chorus=chorusBuffer[read];chorusBuffer[chorusIndex]=chorusSend[i];chorusIndex=(chorusIndex+1)%chorusBuffer.length;
      out[2*i]+=chorus*.45;out[2*i+1]-=chorus*.45;
      for(let j=0;j<delays.length;j++) {
        const d=delays[j],x=d.buffer[d.index];d.damp=.78*x+.22*d.damp;d.buffer[d.index]=wet[i]+d.damp*d.feedback;d.index=(d.index+1)%d.buffer.length;
        out[2*i+(j&1)]+=x*.23;
      }
    }
    frame+=frames;
    for(let i=voices.length-1;i>=0;i--)if(voices[i].finished)voices.splice(i,1);
    return out;
  }
  function reset() {
    voices.length=0;routes.clear();channels.forEach(c=>Object.assign(c,channel()));
    delays.forEach(d=>{d.buffer.fill(0);d.index=0;d.damp=0;});chorusBuffer.fill(0);chorusIndex=0;frame=0;
    leadTone?.reset();
  }
  return {midi,render,reset,get stats(){return {activeVoices:voices.length,originalNotes,missingNotes,stolenVoices,frame};}};
}

/** Convenience constructor for the original AWE download banks. */
export function createSf1Synth({sampleRate=44100,banks=[],maxVoices=96,mix=null}={}) {
  const parsed=banks.map(bank=>bank.resolve?bank:parseSf1(bank.bytes??bank.data,{bank:bank.bank}));
  return createRaceSampleSynth({sampleRate,maxVoices,mix,
    resolveZones:r=>parsed.flatMap(bank=>bank.resolve(r)),
    hasPreset:r=>parsed.some(bank=>bank.hasPreset(r))});
}
