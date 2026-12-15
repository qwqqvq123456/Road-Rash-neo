import {createRaceLeadTone} from './pc-race-music-mix.js?v=0.64';
// Original MIDS event order and tempo, rendered in bounded PCM blocks.
// A stopped consumer does not call render(), so note/envelope phase is retained.
export function createRaceMusicTimeline(parsed,original,gm,{sampleRate=44100,loop=true,mix=null}={}){
 const events=parsed.events.filter(e=>e.kind==='midi').map(e=>({...e,frame:Math.round(e.time*sampleRate)}));
 const duration=Math.max(1,Math.ceil(parsed.duration*sampleRate));
 const fallbackGain=mix?.fallback?.gain??1;
 const fallbackTone=mix?.fallback?.lead?createRaceLeadTone(sampleRate):null;
 // Leave headroom for engine/effects and keep left/right gain linked.
 // Apply it after the original bank and browser GM voices are summed.
 const release=1-Math.exp(-1/(sampleRate*.055));
 let limiterGain=1;
 let frame=0,index=0,loops=0,midiEvents=0,fallbackNotes=0;
 return {sampleRate,duration,
  get stats(){return {frame,index,loops,midiEvents,fallbackNotes,original:original?.stats??null};},
  render(frames){
   if(!Number.isInteger(frames)||frames<0||frames>4096)throw RangeError('Music block');
   const out=new Float32Array(frames*2);let written=0;
   while(written<frames){
    while(index<events.length&&events[index].frame<=frame){
     const e=events[index++],result=original?.midi(e.status,e.data1,e.data2);
     if(!original||result?.forwardToFallback){gm?.midi(e.status,e.data1,e.data2);
      if((e.status&240)===144&&e.data2)fallbackNotes++;}
     midiEvents++;
    }
    if(frame>=duration){
     if(!loop)break;
     //434060 requeues the stream, without resetting the MIDI device.
     frame=0;index=0;loops++;continue;
    }
    const count=Math.min(frames-written,duration-frame,(events[index]?.frame??duration)-frame);
    if(count<=0)throw Error('Music timeline did not advance');
    const native=original?.render(count),fallback=gm?.render(count);
    for(let i=0;i<count*2;i++){
     const alternate=(fallback?.[i]??0)*fallbackGain;
     out[written*2+i]=(native?.[i]??0)+(fallbackTone?fallbackTone.sample(alternate,i&1):alternate);
    }
    if(mix)for(let i=written*2,end=(written+count)*2;i<end;i+=2){
     const peak=Math.max(Math.abs(out[i]),Math.abs(out[i+1]));
     limiterGain=Math.min(limiterGain+(1-limiterGain)*release,peak>.85?.85/peak:1);
     out[i]*=limiterGain;out[i+1]*=limiterGain;
    }
    written+=count;frame+=count;
   }
   return out;
  }
 };
}
