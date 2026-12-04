//403040/424080 original Track0..13. Browser transport for menu preview.
// MediaElement streams original PCM; no course mapping or substitute songs.
export class PCJukebox {
 constructor(manifest,{createAudio=()=>new Audio(),onEnded=()=>{}}={}){
  this.tracks=manifest.tracks;this.createAudio=createAudio;this.onEnded=onEnded;this.index=0;this.generation=0;
  this.muted=false;this.volume=1;this.playing=false;
 }
 select(index){
  if(!Number.isInteger(index)||!this.tracks.some(t=>t.index===index))throw new RangeError('Invalid original Jukebox track');
  if(index!==this.index)this.stop();this.index=index;return this.tracks.find(t=>t.index===index);
 }
 setMix(sound,volume=1){this.muted=!sound;this.volume=Math.max(0,Math.min(1,volume));
  if(this.audio){this.audio.muted=this.muted;this.audio.volume=this.volume;}}
 async play(){
  this.stop();const generation=this.generation;
  const track=this.tracks.find(t=>t.index===this.index),node=this.audio=this.createAudio();
  node.preload='metadata';node.src='/public/assets/pc/audio/music/'+track.file;node.loop=false;
  node.muted=this.muted;node.volume=this.volume;
  node.onended=()=>{if(this.audio===node){this.playing=false;this.onEnded();}};
  try{await node.play();if(this.generation!==generation)return false;this.playing=true;return true;}
  catch(error){if(this.generation!==generation)return false;this.stop();throw error;}
 }
 stop(){
  this.generation++;this.playing=false;
  if(this.audio){const node=this.audio;this.audio=null;node.onended=null;node.pause();node.removeAttribute('src');node.load();}
 }
}
