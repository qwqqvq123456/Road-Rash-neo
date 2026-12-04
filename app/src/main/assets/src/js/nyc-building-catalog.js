// Twenty original elevations. Selection depends on the plot, never the frame.
export const nycFacadeHash=value=>{
 let hash=2166136261;for(const c of String(value))hash=Math.imul(hash^c.charCodeAt(0),16777619);
 return hash>>>0;
};
export function nycFacadeChoice(building,catalog){
 const floors=building.stories??6;
 const choices=catalog.filter(r=>floors>18?r.floors>=11:floors<5?r.floors<=8:true);
 return choices[nycFacadeHash(building.osmId??building.id)%choices.length];
}
export async function loadNYCFacadeCatalog(renderer){
 const records=await (await fetch('/public/assets/nyc-v094/facades/manifest.json?v=0.94')).json();
 return Promise.all(records.map(async record=>({...record,image:await renderer.imageLoader.load('/public/assets/'+record.file+'?v=0.94')})));
}
export function paintNYCFacade(ctx,width,height,record,catalog){
 const item=catalog.find(r=>r.id===record.catalogId);if(!item)return false;
 const image=item.image,iw=image.naturalWidth??image.width,ih=image.naturalHeight??image.height;
 // Keep entrance/cornice at human scale; repeat upper stories instead of
 // stretching a three-storey shop over a skyscraper.
 const floors=Math.max(1,Math.min(45,record.stories??item.floors));
 const repeats=Math.max(1,Math.min(8,Math.round(record.metres/(item.bays*3.2))));
 const unit=height/(floors+.6),ground=unit*1.3,crown=unit*.3,body=height-ground-crown;
 const sourceTop=.07*ih,sourceBottom=.79*ih,sourceFloor=(sourceBottom-sourceTop)/(item.floors-1);
 for(let n=0;n<repeats;n++){
  const x=n*width/repeats,w=width/repeats;
  ctx.drawImage(image,0,0,iw,sourceTop,x,0,w,crown);
  for(let floor=0;floor<floors-1;floor++){
   const y=crown+body*floor/(floors-1),next=crown+body*(floor+1)/(floors-1);
   const row=floor%(item.floors-1);
   ctx.drawImage(image,0,sourceTop+row*sourceFloor,iw,sourceFloor,x,y,w,next-y+.25);
  }
  ctx.drawImage(image,0,sourceBottom,iw,ih-sourceBottom,x,height-ground,w,ground);
 }
 return true;
}
