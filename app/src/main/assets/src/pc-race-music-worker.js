import {parseMids} from './pc-race-music.js?v=0.64';
import {parseSf1} from './pc-sf1.js?v=0.64';
import {createSf1Synth} from './pc-race-synth.js?v=0.64';
import {createGMBackend} from './pc-gm-synth.js?v=0.64';
import {createRaceMusicTimeline} from './pc-race-music-timeline.js?v=0.64';
import {raceMusicMix} from './pc-race-music-mix.js?v=0.64';
let port=null,generation=0,timeline=null,gmPromise=null;
let renderedFrames=0,renderMilliseconds=0,renderCalls=0;
const send=value=>port?.postMessage(value);
function render(request){
 if(request.generation!==generation||!timeline)return;
 try{
  const started=performance.now(),pcm=timeline.render(2048);
  renderMilliseconds+=performance.now()-started;renderedFrames+=2048;renderCalls++;
  port.postMessage({type:'pcm',generation,pcm},[pcm.buffer]);
 }catch(error){timeline=null;const status={type:'error',generation,message:error.message};self.postMessage(status);send(status);}
}
self.onmessage=async({data})=>{
 if(data.type==='connect'){
  port=data.port;port.onmessage=({data})=>{if(data.type==='render')render(data);};port.start();return;
 }
 if(data.type==='inspect'){self.postMessage({type:'diagnostics',requestId:data.requestId,generation,renderedFrames,renderMilliseconds,renderCalls,timeline:timeline?.stats??null});return;}
 if((data.type==='stop'||data.type==='load')&&data.generation<generation)return;
 if(data.type==='stop'){generation=data.generation;timeline=null;return;}
 if(data.type!=='load')return;
 generation=data.generation;timeline=null;renderedFrames=0;renderMilliseconds=0;renderCalls=0;const token=generation;
 try{
  if(!gmPromise)gmPromise=createGMBackend({wasmBytes:data.wasmBytes,soundFontBytes:data.gmBytes,sampleRate:data.sampleRate})
    .catch(error=>{gmPromise=null;throw error;});
  const gm=await gmPromise;if(token!==generation)return;gm.reset();
  const banks=data.banks.map(({bytes,bank})=>parseSf1(bytes,{bank}));
  const mix=raceMusicMix(data.source);
  const original=banks.length?createSf1Synth({sampleRate:data.sampleRate,banks,mix}):null;
  const parsed=parseMids(data.midiBytes);
  timeline=createRaceMusicTimeline(parsed,original,gm,{sampleRate:data.sampleRate,mix});
  const status={type:'ready',generation,duration:parsed.duration,source:data.source};
  self.postMessage(status);send(status);
 }catch(error){if(token===generation){const status={type:'error',generation,message:error.message};self.postMessage(status);send(status);}}
};
