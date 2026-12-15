// Pure bounded audio queue. Pause retains both samples and read offset.
export class RaceMusicQueue{
 constructor(){this.clear(0);}
 clear(generation){this.generation=generation;this.blocks=[];this.offset=0;this.frames=0;this.pending=0;this.ready=false;this.playing=false;}
 push(generation,pcm){
  if(generation!==this.generation)return false;
  if(!(pcm instanceof Float32Array)||pcm.length!==4096||this.blocks.length>=4)throw Error('Invalid music PCM block');
  this.pending=Math.max(0,this.pending-1);this.blocks.push(pcm);this.frames+=pcm.length/2;return true;
 }
 read(left,right){
  if(!this.playing)return;
  for(let i=0;i<left.length;i++){
   const block=this.blocks[0];if(!block)break;
   left[i]=block[this.offset++];right[i]=block[this.offset++];this.frames--;
   if(this.offset===block.length){this.blocks.shift();this.offset=0;}
  }
 }
 requestCount(){return this.ready?Math.max(0,3-this.blocks.length-this.pending):0;}
}
