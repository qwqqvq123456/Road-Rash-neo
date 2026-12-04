//433bb0/434500 choose these original music streams, never engine loops.
//Only parse/select here: host MIDI instruments and SoundFont1 rendering are
//not replaced by oscillators, unrelated samples, or the recorded RRA songs.
const COURSES=['CITY','HIWAY','MEDLY','NAPA','CANYN'];
export function selectRaceMusic(manifest,course,{awe32BanksLoaded=false,novelty=false}={}){
 if(novelty)return {midi:manifest.novelty.midi,banks:awe32BanksLoaded?
  [{bank:1,file:'rrdrums.sbk'},{bank:2,file:manifest.novelty.awe32InstrumentBank}]:[],loop:true};
 if(!COURSES.includes(course)||!manifest.courses[course])throw new RangeError('Unknown source music course');
 const selected=manifest.courses[course];
 return {midi:awe32BanksLoaded?selected.awe32Midi:selected.standardMidi,
  banks:awe32BanksLoaded?selected.awe32Banks.map(p=>({...p})):[],loop:true};
}
const tag=(d,o)=>String.fromCharCode(...new Uint8Array(d.buffer,d.byteOffset+o,4));
export function parseMids(input){
 const bytes=input instanceof Uint8Array?input:new Uint8Array(input);
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 const u32=o=>d.getUint32(o,true),fail=()=>{throw new Error('Invalid source RIFF MIDS stream');};
 if(d.byteLength<44||tag(d,0)!=='RIFF'||tag(d,8)!=='MIDS'||u32(4)+8!==d.byteLength)fail();
 if(tag(d,12)!=='fmt '||u32(16)<12||20+u32(16)+12>d.byteLength)fail();
 const division=u32(20),maximumBuffer=u32(24),flags=u32(28);
 if(!division||division>32767||!maximumBuffer||flags!==0)throw Error('Unsupported source MIDS division/flags');
 const dataOffset=20+u32(16);if(tag(d,dataOffset)!=='data')fail();
 const end=dataOffset+8+u32(dataOffset+4);if(end!==d.byteLength)fail();
 const count=u32(dataOffset+8);if(!count||count>65536)fail();
 let pos=dataOffset+12,tick=0,time=0,tempo=500000;
 const events=[],buffers=[];
 for(let i=0;i<count;i++){
  if(pos+8>end)fail();
  const sourceStartTick=u32(pos),length=u32(pos+4);pos+=8;
  if(length>maximumBuffer||length%12||pos+length>end)fail();
  buffers.push({sourceStartTick,accumulatedStartTick:tick,bytes:length});
  const stop=pos+length;
  while(pos<stop){
   const delta=u32(pos),streamId=u32(pos+4),word=u32(pos+8);pos+=12;
   tick+=delta;time+=delta*tempo/division/1000000;
   const kind=word>>>24;
   if(kind===1){const next=word&0xffffff;if(!next)fail();events.push({kind:'tempo',tick,time,streamId,microsecondsPerQuarter:next});tempo=next;}
   else if(kind===0){
    const status=word&255,data1=word>>>8&255,data2=word>>>16&255;
    if(status<0x80||status>=0xf0||data1>127||((status&0xf0)!==0xc0&&(status&0xf0)!==0xd0&&data2>127))fail();
    events.push({kind:'midi',tick,time,streamId,status,data1,data2});
   }else throw Error('Unsupported MIDS event type '+kind);
  }
 }
 if(pos!==end)fail();
 return {division,maximumBuffer,flags,buffers,events,ticks:tick,duration:time};
}
