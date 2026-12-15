// Twenty original elevations. Selection depends on the plot, never the frame.
export const nycFacadeHash=value=>{
 let hash=2166136261;for(const c of String(value))hash=Math.imul(hash^c.charCodeAt(0),16777619);
 return hash>>>0;
};
// Match the elevation profile first. The survey's coarser material class
// covers blocks that have no assigned architectural profile.
const families={
 'brick-fireescape':[2,10],brownstone:[1,18,2,11,20],castiron:[3,6,14],
 loft:[14,3,4,20],warehouse:[4,19,14],terracotta:[6,9,13,15],
 brick:[1,2,4,10,18,20],stone:[3,6,9,11,13,15],limestone:[9,11,15,6],
 artdeco:[5,13,9],fins:[5,13,12],ribbon:[12,19],balconies:[16,18],
 concrete:[19,12,16,15],glass:[7,8,17,16],curtain:[7,8,17],
};
export function nycFacadeChoice(building,catalog){
 const floors=building.stories??6;
 const style=building.elevation?.[0]??building.facadeStyle;
 const compatible=families[style];
 const heightPool=catalog.filter(r=>floors>18?r.floors>=11:floors<5?r.floors<=8:true);
 const preferred=compatible?heightPool.filter(r=>compatible.includes(parseInt(r.id,10))):[];
 // Modern curtain walls also occur on low storefronts. The shader already
 // crops the office plate to the number of storeys on that plot.
 const fallback=floors<5&&compatible&&!preferred.length?catalog.filter(r=>compatible.includes(parseInt(r.id,10))):[];
 const choices=preferred.length?preferred:fallback.length?fallback:heightPool.length?heightPool:catalog;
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
