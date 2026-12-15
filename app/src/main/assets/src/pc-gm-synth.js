// Explicit browser GM host, not Creative 1MGM. No network or DOM in the renderer.
export async function createGMBackend({wasmBytes,soundFontBytes,sampleRate=44100}) {
 if(!Number.isInteger(sampleRate)||sampleRate<8000||sampleRate>192000)throw RangeError('GM sample rate');
 const {instance}=await WebAssembly.instantiate(wasmBytes,{math:{pow:Math.pow,exp:Math.exp,log:Math.log,tan:Math.tan,log10:Math.log10}});
 let core=instance.exports;
 const bytes=new Uint8Array(soundFontBytes),ptr=core.gm_alloc(bytes.length);
 if(!ptr)throw Error('GM font memory exhausted');
 new Uint8Array(core.memory.buffer,ptr,bytes.length).set(bytes);
 const presets=core.gm_init(ptr,bytes.length,sampleRate);
 if(!presets)throw Error('Browser GM SoundFont decoding failed');
 return {sampleRate,presets,
  midi(status,a=0,b=0){return core?.gm_midi(status,a,b)??0;},
  render(frames){
   if(!core||!Number.isInteger(frames)||frames<0||frames>4096)throw RangeError('GM render block');
   const pointer=core.gm_render(frames);if(!pointer)throw Error('GM render failed');
   return new Float32Array(core.memory.buffer,pointer,frames*2);
  },
  reset(){core?.gm_reset();},get voices(){return core?.gm_voices()??0;},
  dispose(){core=null;}
 };
}
