// Source433bb0/433cb0/433e30/433f70/434010/434060, independent of a synth.
// This module emits a plan/state transitions only. It does NOT make MIDI
// audible or substitute Jukebox recordings/oscillators for original samples.
import {selectRaceMusic} from './pc-race-music.js?v=0.64';
export const SOURCE_MIDI_SIGNATURE=0x4953444d;
export function sourceNoveltyMusicName(name=''){
  if(typeof name!=='string')throw new TypeError('Player nickname must be a string');
  const prefix=(text)=>[...text].every((char,i)=>{
    const value=name.charCodeAt(i);return (value>=65&&value<=90?value+32:value)===char.charCodeAt(0);
  });
  return prefix('bozo')||prefix('krusty');
}
export function sourceRaceMusicVolumeWord(masterPercent=100,musicPercent=100){
  for(const value of [masterPercent,musicPercent])if(!Number.isInteger(value)||value<0||value>100)
    throw new RangeError('Source music volume percentages must be integers0..100');
  const volume=Math.trunc(Math.trunc(masterPercent*musicPercent/100)*255/100);
  return (((volume<<16)|volume)<<8)>>>0;
}
export function sourceRaceMusicPlan(manifest,course,{nickname='',awe32BanksLoaded=false,
  masterMuted=false,musicMuted=false,masterPercent=100,musicPercent=100}={}){
  //433bb0 returns before opening banks/streams when either mute byte is set.
  if(masterMuted||musicMuted)return {enabled:false,reason:'muted',selection:null};
  const novelty=sourceNoveltyMusicName(nickname);
  const selection=selectRaceMusic(manifest,course,{awe32BanksLoaded,novelty});
  const notes=manifest.files.find(file=>file.file===selection.midi)?.noteOnPrograms??[];
  const bank2=manifest.files.find(file=>file.file===selection.banks.find(bank=>bank.bank===2)?.file);
  const programs=new Set(bank2?.presets.map(p=>p.program)??[]);
  const unresolvedPresets=notes.filter(p=>!(awe32BanksLoaded&&
    ((p.channel===9&&p.bank===1&&p.program===0)||(p.bank===2&&programs.has(p.program)))))
    .map(p=>({...p}));
  return {enabled:true,novelty,selection,volumeWord:sourceRaceMusicVolumeWord(masterPercent,musicPercent),
    rendererRequired:awe32BanksLoaded?'soundfont1-and-awe32-rom':'host-general-midi',
    unresolvedPresets,audibleRendererImplemented:false};
}
function stateCopy(input){
  if(!input||!Number.isInteger(input.signature)||!Number.isInteger(input.handle)||
    !Number.isInteger(input.flags)||!Number.isInteger(input.queued)||
    !Number.isInteger(input.bufferCount)||input.bufferCount<0||input.bufferCount>65536)
    throw new TypeError('Invalid retained source MIDI state');
  return {...input,signature:input.signature>>>0,flags:input.flags|0,queued:input.queued|0};
}
const resultAt=(results,name,index)=>Array.isArray(results[name])?results[name][index]??0:results[name]??0;
function stop(state,results,calls){
  if(state.signature!==SOURCE_MIDI_SIGNATURE)return 6;
  if(!state.handle)return 7;
  state.flags|=1;calls.push('reset');
  if(resultAt(results,'reset')!==0){state.flags&=~1;return 5;}
  for(let i=0;i<state.bufferCount;i++)calls.push('unprepare:'+i);
  calls.push('close');state.handle=0;state.flags=0;return 0;
}
export function sourceMidiStop(input,results={}){
  const state=stateCopy(input),calls=[],code=stop(state,results,calls);return {code,state,calls};
}
export function sourceMidiPause(input,results={}){
  const state=stateCopy(input),calls=[];
  if(state.signature!==SOURCE_MIDI_SIGNATURE)return {code:6,state,calls};
  if(!state.handle)return {code:7,state,calls};
  if(state.flags&4)return {code:0,state,calls};
  calls.push('pause');const code=resultAt(results,'pause')===0?0:5;
  if(!code)state.flags|=4;
  return {code,state,calls};
}
export function sourceMidiStart(input,{loop=true,results={}}={}){
  const state=stateCopy(input),calls=[];
  if(state.signature!==SOURCE_MIDI_SIGNATURE)return {code:6,state,calls};
  if(state.handle&&!(state.flags&4))return {code:7,state,calls};
  const opened=!state.handle;
  const failure=()=>{if(opened&&state.handle)stop(state,results,calls);return {code:5,state,calls};};
  if(opened){
    calls.push('open');if(resultAt(results,'open')!==0)return failure();state.handle=1;
    calls.push('property');if(resultAt(results,'property')!==0)return failure();
    for(let i=0;i<state.bufferCount;i++){
      calls.push('prepare:'+i);if(resultAt(results,'prepare',i)!==0)return failure();
      calls.push('queue:'+i);if(resultAt(results,'queue',i)!==0)return failure();
      state.queued=(state.queued+1)|0;
    }
  }
  state.flags=(state.flags&~6)|(loop?2:0);
  calls.push('restart');if(resultAt(results,'restart')!==0)return failure();
  return {code:0,state,calls};
}
//434060 is retained as original bytes/assembly: onlyMOM_DONE(0x3c9)
// participates. Requeue success preserves outstanding-count; all other
// completed buffers decrement it, including explicit abort and queue failure.
export function sourceMidiBufferDone(input,{notification=0x3c9,queueResult=0}={}){
  const state=stateCopy(input),calls=[];
  if(notification!==0x3c9)return {state,calls};
  if((state.flags&2)&&!(state.flags&1)){
    calls.push('requeue');if(queueResult===0)return {state,calls};
  }
  state.queued=(state.queued-1)|0;return {state,calls};
}
