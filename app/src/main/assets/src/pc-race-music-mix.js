// Browser mix for the original per-course AWE32 arrangements. MIDI channel
// indices are zero-based; the samples, events and pitches stay as authored.
const db=value=>10**(value/20);
const role=(level,lead=false)=>Object.freeze({gain:db(level),lead});
const drum=role(-3.5),bass=role(-4.5),rhythm=role(-2.5),organ=role(1.5,true);
const melody=role(3,true);
const profiles=Object.freeze({
 'sbkgrng1.mid':{channels:{1:bass,2:melody,4:melody,9:drum},fallback:organ},
 'sbkgrng2.mid':{channels:{1:bass,5:melody,9:drum}},
 'sbkgrng3.mid':{channels:{1:bass,3:melody,5:rhythm,6:rhythm,9:drum},fallback:drum},
 'sbkgrng4.mid':{channels:{1:bass,3:bass,4:rhythm,6:melody,7:melody,8:melody,9:drum}},
 'sbkgrng5.mid':{channels:{0:bass,1:bass,3:rhythm,4:rhythm,5:melody,6:melody,9:drum},fallback:drum},
});
export const raceMusicMix=source=>Object.hasOwn(profiles,source)?profiles[source]:null;

function peaking(sampleRate,hz,q,level){
 const omega=2*Math.PI*hz/sampleRate,alpha=Math.sin(omega)/(2*q),a=db(level/2);
 const a0=1+alpha/a,b0=(1+alpha*a)/a0,b1=-2*Math.cos(omega)/a0;
 const b2=(1-alpha*a)/a0,a2=(1-alpha/a)/a0;
 const z1=[0,0],z2=[0,0];
 return {
  sample(x,side){
   const y=b0*x+z1[side];
   z1[side]=b1*(x-y)+z2[side];z2[side]=b2*x-a2*y;
   return y;
  },
  reset(){z1.fill(0);z2.fill(0);}
 };
}

// Keep the melody forward through the middle of the spectrum rather
// than boosting the whole top end. Leave its bottom octave and air intact.
export function createRaceLeadTone(sampleRate){
 const body=peaking(sampleRate,250,.85,-2.5);
 const presence=peaking(sampleRate,1050,.9,1.4);
 const edge=peaking(sampleRate,3200,.85,-3.0);
 return {
  sample(x,side){return edge.sample(presence.sample(body.sample(x,side),side),side);},
  reset(){body.reset();presence.reset();edge.reset();}
 };
}
