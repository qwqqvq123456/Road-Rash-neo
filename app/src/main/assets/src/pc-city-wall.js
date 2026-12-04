// City facade placement helpers shared by the scene and renderer.
export function cityFacadeBoundaryPart(sample,side){
 const inner=side?sample.innerRight:sample.innerLeft;
 const outer=side?sample.outerRight:sample.outerLeft;
 const extent=Math.abs(outer-inner);
 return sample.roadFlags&8?256-extent:extent;
}

export function* cityCrossFacadeTiles(maximum,lookup,limit){
 let remaining=0,slot=maximum,previous=-1;
 for(let tile=0;tile<limit;tile++){
  if(remaining===0){
   remaining=tile===0?4:2;
   slot=tile===0||maximum===0?maximum:previous===0?maximum:0;
   if((lookup(slot)?.sourceHeight??0)<32)slot=slot>0?slot-1:maximum;
   previous=slot;
  }
  const face=lookup(slot);
  if(!face)break;
  yield face;
  remaining--;
 }
}
