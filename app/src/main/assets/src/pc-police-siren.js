// ROADRASH.EXE 407bd0 -> 436830(event19) -> 4351f0 -> 435ae0.
// Pure native-unit mixer/sequence. The caller owns WebAudio and user gestures.
import {pcAngleOf} from './pc-rider-view.js?v=0.64';
const div=(a,b)=>Math.trunc(a/b)|0;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const PC_SIREN_FILES=['siren.wav','sirenfst.wav'];
// Source positions: progress is +1c; lateral is raw +28 (256 per road unit).
// Listener is the source camera progress/lateral, NOT pixels or screen depth.
// When routes differ, caller supplies 434f40's source lateral correction.
export function policeSirenMix(police,listener,{volumePercent=100,lateralCorrection=0,reverseStereo=false}={}){
 const silent={volume:0,gain:0,pan:0,frequency:11025};
 if(!police?.isPolice||police.removed||(police.fallState??police.fall?.fallState??0))return silent;
 const dz=(police.progress-listener.progress)|0;
 const dx=(div(police.lateral,256)-div(listener.lateral,256)+(lateralCorrection|0))|0;
 const az=Math.abs(dz),ax=Math.abs(dx);
 if(az>=0x1e00)return silent;
 const distance=az+ax-div(Math.min(az,ax),2);
 if(distance>=0x1e00)return silent;
 const p=div((0x1e00-distance)*8,256);
 const raw=div(Math.imul(p*p,0x4fff),65536);
 const volume=Math.min(0x4000,div(raw*clamp(volumePercent,0,100),100));
 if(!volume)return silent;
 let angle=pcAngleOf(dz,dx)&255;
 if(angle>0xc0)angle-=256;else if(angle>0x40)angle=0x80-angle;
 const pan=clamp(angle*98*(reverseStereo?-1:1),-10000,10000)/10000;
 // 4142c0/4141c0 pass DirectSound volume in hundredths of a decibel.
 const decibels=clamp(div(volume*10000,0x4000)-10000,-10000,0);
 return {volume,gain:10**(decibels/2000),pan,frequency:11025};
}
export class PCPoliceSiren{
 constructor(){this.reset();}
 reset(){this.phase=-1;this.ticks=0;this.releasing=false;}
 // Invoke ONCE per source sound callback, not once per render frame.
 // start is an index into PC_SIREN_FILES; initially loop that AudioBuffer.
 step(mix){
  if(!mix.volume){const stop=this.phase>=0;this.reset();return {...mix,stop};}
  if(this.phase<0){this.phase=0;this.ticks=0;return {...mix,start:0};}
  const threshold=this.phase===0?0x259:0x79;
  const releaseLoop=!this.releasing&&this.ticks>=threshold;
  this.ticks++;
  if(releaseLoop)this.releasing=true;
  return {...mix,releaseLoop};
 }
 // Disabling a loop does NOT immediately switch clips. 435ae0 waits for
 // playback to finish, then starts the other sample with a fresh clock.
 ended(){
  if(this.phase<0||!this.releasing)return null;
  this.phase=1-this.phase;this.ticks=0;this.releasing=false;
  return {start:this.phase};
 }
}
