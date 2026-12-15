// SoundFont 1 RIFF reader. SF1 generator units are not SoundFont 2 units.
// Conversion facts cross-checked against Creative SF1TO2 FAQ and TiMidity's
// sbkconv.c/sfitem.c. No original executable or native music DLL is executed.
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const signed = v => v > 32767 ? v - 65536 : v;
const id = (v, o) => String.fromCharCode(...v.subarray(o, o + 4));
const name = (v, o, n) => new TextDecoder('windows-1252').decode(v.subarray(o,o+n)).replace(/\0.*$/s, '').trimEnd();
function chunks(bytes, start, end, out = {}) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let o = start; o + 8 <= end;) {
    const size = view.getUint32(o+4,true), next = o+8+size;
    if (next > end) throw new Error('Truncated SoundFont chunk');
    const key = id(bytes,o);
    if (key === 'LIST') chunks(bytes,o+12,next,out);
    else out[key] = bytes.subarray(o+8,next);
    o = next + (size & 1);
  }
  return out;
}
function records(bytes, size, get) {
  if (!bytes || bytes.length % size) throw new Error('Malformed SoundFont record table');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return Array.from({length:bytes.length/size}, (_,i)=>get(view,i*size,bytes));
}
function range(g, op) { const v=g.get(op); return v===undefined?[0,127]:[v&255,v>>>8]; }
function merge(global, local) { return new Map([...global,...local]); }
function layerZones(headers, bags, gens, terminal) {
  return headers.slice(0,-1).map((h,i)=>{
    let global = new Map(); const zones=[];
    for(let b=h.bag;b<headers[i+1].bag;b++) {
      if(!bags[b+1]) throw new Error('SoundFont bag index out of bounds');
      const local=new Map();
      for(let g=bags[b].gen;g<bags[b+1].gen;g++) {
        if(!gens[g]) throw new Error('SoundFont generator index out of bounds');
        local.set(gens[g].op,gens[g].amount);
      }
      if(!local.has(terminal)) global=merge(global,local);
      else zones.push(merge(global,local));
    }
    return zones;
  });
}
function ms(g,op,fallback=1) { return Math.max(0,g.has(op)?signed(g.get(op)):fallback)/1000; }
function value(g,op,fallback=0) { return g.has(op)?signed(g.get(op)):fallback; }
function envelope(g, offset) {
  const sustain=value(g,offset+4,127);
  return {delay:ms(g,offset),attack:ms(g,offset+1),hold:ms(g,offset+2),decay:ms(g,offset+3),
    sustain:offset===33?(sustain>=96?1:10**(-((2000-21*sustain)/2)/200)):(sustain>=96?1:sustain/96),
    release:Math.max(.001,ms(g,offset+5)),holdKeyScale:value(g,offset+6)*5.55,decayKeyScale:value(g,offset+7)*5.55};
}

/** parseSf1(bytes,{bank}) returns {presets,samples,resolve(request)}.
 * bank is the AWE download slot (1 drums / 2 instruments), not phdr bank 128.
 * resolve returns original PCM zones only; [] requests an explicit host ROM/GM fallback.
 */
export function parseSf1(input,{bank}={}) {
  const bytes=input instanceof Uint8Array?input:new Uint8Array(input);
  if(id(bytes,0)!=='RIFF'||id(bytes,8)!=='sfbk') throw new Error('Not a SoundFont bank');
  const c=chunks(bytes,12,bytes.length);
  if(!c.ifil||new DataView(c.ifil.buffer,c.ifil.byteOffset).getUint16(0,true)!==1) throw new Error('Expected SoundFont 1');
  const ph=records(c.phdr,38,(v,o,b)=>({name:name(b,o,20),program:v.getUint16(o+20,true),bank:v.getUint16(o+22,true),bag:v.getUint16(o+24,true)}));
  const ih=records(c.inst,22,(v,o,b)=>({name:name(b,o,20),bag:v.getUint16(o+20,true)}));
  const getBags=b=>records(b,4,(v,o)=>({gen:v.getUint16(o,true),mod:v.getUint16(o+2,true)}));
  const getGens=b=>records(b,4,(v,o)=>({op:v.getUint16(o,true),amount:v.getUint16(o+2,true)}));
  const pz=layerZones(ph,getBags(c.pbag),getGens(c.pgen),41), iz=layerZones(ih,getBags(c.ibag),getGens(c.igen),53);
  const raw=records(c.smpl,2,(v,o)=>v.getInt16(o,true)/32768), pcm=Float32Array.from(raw);
  let inRom=true;
  const samples=records(c.shdr,16,(v,o)=>{
    const start=v.getUint32(o,true),end=v.getUint32(o+4,true);
    if(start===0) inRom=false;
    return {name:c.snam?name(c.snam,o/16*20,20):'',start,end,loopStart:v.getUint32(o+8,true),loopEnd:v.getUint32(o+12,true),rom:inRom};
  });
  const presets=ph.slice(0,-1).map((p,pi)=>{
    const zones=[];
    for(const pg of pz[pi]) for(const ig of iz[pg.get(41)]??[]) {
      // Preset generators add to instrument parameters; ranges intersect.
      const g=new Map(ig);
      for(const [op,v] of pg) {
        if(op===41||op===43||op===44)continue;
        g.set(op,(value(ig,op)+signed(v))&65535);
      }
      const sample=samples[g.get(53)]; if(!sample||sample.rom)continue;
      const kr=range(ig,43),pr=range(pg,43),vr=range(ig,44),pv=range(pg,44);
      const start=sample.start+value(g,0)+32768*value(g,4),end=sample.end+value(g,1)+32768*value(g,12);
      if(start<0||end>pcm.length||end<=start)throw new Error('SoundFont sample bounds invalid');
      const pitch=value(g,55,6000), rounded=Math.round(pitch/100);
      const cutoff=value(g,8,127),gain=value(g,48,127);
      const env=envelope(g,33),modEnv=envelope(g,25);
      const loopStart=sample.loopStart+value(g,2)+32768*value(g,45),loopEnd=sample.loopEnd+value(g,3)+32768*value(g,50);
      zones.push({sample:pcm,sampleName:sample.name,sampleRate:44100,start,end,
        loopStart:clamp(loopStart,start,end),loopEnd:clamp(loopEnd,start,end),loopMode:value(g,54)&3,
        rootKey:value(g,58,rounded),tuneCents:rounded*100-pitch+100*value(g,51)+value(g,52),scaleTuning:value(g,56)?50:100,
        keyLow:Math.max(kr[0],pr[0]),keyHigh:Math.min(kr[1],pr[1]),velLow:Math.max(vr[0],pv[0]),velHigh:Math.min(vr[1],pv[1]),
        fixedKey:g.has(46)?value(g,46):null,fixedVelocity:g.has(47)?value(g,47):null,
        gain:gain<=0?0:(gain/127)**10,pan:clamp(value(g,17,64)/63.5-1,-1,1),...env,modEnv,
        filterHz:8.176*2**((cutoff===127?14400:59*cutoff+4366)/1200),filterQ:10**(value(g,9)*1.5/200),
        modEnvToFilterCents:7200*value(g,11)/64,modEnvToPitchCents:600*value(g,7)/64,
        lfoDelay:ms(g,21),lfoHz:value(g,22,65)?2**((1200*Math.log2(value(g,22,65))-7925)/1200)*8.176:4.7,
        lfoPitchCents:600*value(g,5)/64,lfoFilterCents:3600*value(g,10)/64,lfoVolumeDb:12*value(g,13)/64,
        vibratoDelay:ms(g,23),vibratoHz:value(g,24,64)?2**((1200*Math.log2(value(g,24,64))-7925)/1200)*8.176:0,
        vibratoCents:600*value(g,6)/64,chorus:value(g,15)/256,reverb:value(g,16)/256,exclusiveClass:value(g,57),
        generators:Object.fromEntries(g)});
    }
    return {...p,bank:bank??p.bank,zones};
  });
  return {version:1,hasPreset(request){return presets.some(p=>p.bank===request.bank&&p.program===request.program);},romName:c.irom?name(c.irom,0,c.irom.length):'',presets,samples,
    resolve(request) {
      const p=presets.find(p=>p.bank===request.bank&&p.program===request.program);
      return (p?.zones??[]).filter(z=>request.key>=z.keyLow&&request.key<=z.keyHigh&&request.velocity>=z.velLow&&request.velocity<=z.velHigh);
    }};
}
