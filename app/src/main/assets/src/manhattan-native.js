import {nycBridgeAt} from './nyc-bridges.js?v=1.49';
// Artwork adapter only. Road/camera/traffic/shadows remain the original PC path.
export function manhattanNativeArtwork(renderer,data,facade,city,horizon){
 const facadeTextures=[];
 for(let material=0;material<16;material++){
  const quadrant=material>>2,column=material&3,sw=facade.width/2,sh=facade.height/2;
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=1024;
  canvas.getContext('2d').drawImage(facade,(quadrant%2)*sw+column*sw/4,Math.floor(quadrant/2)*sh,sw/4,sh,0,0,256,1024);
  const texture=renderer.texture(canvas);renderer.setTextureDetail?.(texture,0,true);facadeTextures.push({texture,width:256,height:1024,indexed:false});
 }
 const facades=new Map();
 for(let key=0;key<96;key++){
  const family=1000+(key>>6),slot=key&63;
  if(!facades.has(family))facades.set(family,new Map());
  facades.get(family).set(slot,{...facadeTextures[key%16],sourceHeight:data.nativeDisplay.heightLevels[Math.floor(key/16)],firstIndexZero:false});
 }
 facades.get(1001).set(32,{...facadeTextures[0],sourceHeight:0,firstIndexZero:false});
 const shoulder=Object.entries(city.metadata.shoulderSlots).find(([,slots])=>slots[0]?.[0]?.file&&slots[0]?.[1]?.file);
 if(!shoulder)throw Error('缺少原版都市人行道资源');
 data.nativeShoulderFamily=Number(shoulder[0]);
 return {...city,facades,mountain:horizon,plazaPaving:plazaGranite(renderer)};
}

export function plazaGranite(renderer){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=256;
 const ctx=canvas.getContext('2d');
 let seed=934;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 // Long granite flags run with Broadway. A light stainless-steel disk catches
 // daylight occasionally among the two related grey stone tones.
 for(let row=0;row<4;row++){
   for(let col=-1;col<9;col++){
     const x=col*32+(row%2)*16, y=row*64, grey=130+Math.floor(random()*12);
     ctx.fillStyle='rgb('+[grey,grey+1,grey+1].join(',')+')';ctx.fillRect(x,y,32,64);
     ctx.fillStyle='rgba(41,43,46,.42)';ctx.fillRect(x,y,1,64);ctx.fillRect(x,y,32,1);
   }
 }
 for(let i=0;i<11000;i++){
   ctx.fillStyle=random()<.5?'rgba(238,232,223,.07)':'rgba(22,23,25,.09)';
   ctx.fillRect(random()*256,random()*256,1,1);
 }
 for(const [x,y] of [[14,97],[153,224]]){
   ctx.fillStyle='#848991';ctx.beginPath();ctx.arc(x,y,1.3,0,2*Math.PI);ctx.fill();
 }
 const texture=renderer.texture(canvas);
 renderer.setTextureDetail?.(texture,0,true);
 const gl=renderer.gl;
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
 // The seat side is cut from a dark slab with a much finer aggregate than the paving flags.
 const stone=document.createElement('canvas');stone.width=stone.height=128;
 const g=stone.getContext('2d'),pixels=g.createImageData(128,128);
 for(let i=0;i<pixels.data.length;i+=4){
   const v=91+Math.floor(random()*40)+(random()<.07?30:0);
   pixels.data.set([v,v+1,v+2,255],i);
 }
 g.putImageData(pixels,0,0);
 const benchTexture=renderer.texture(stone);renderer.setTextureDetail?.(benchTexture,0,true);
 return {texture,benchTexture};
}

export function manhattanLandmarkActors(data,metadata){
 return data.landmarks.filter(l=>l.id!=='times'&&metadata[l.id]).map(l=>{
  const p=data.route[l.sample],yaw=data.headings[l.sample],dx=l.position[0]-p[0],dz=l.position[1]-p[1];
  const side=dx*Math.cos(yaw)-dz*Math.sin(yaw)<0?-1:1;
  const image=metadata[l.id],fork=data.timesSquareFork;
  const lateral=l.id==='times'&&fork?fork.gapBySample[l.sample]*128:side*(780+image.worldWidth/2)*256;
  return {...image,id:'landmark-'+l.id,kind:'landmark',progress:l.sample*256,lateral,height:20*256,anchorX:.5,roadRoute:data.routeSet.variants[0]};
 });
}

// Use the current curb kit and avenue trees on both sides of the fork.
export function manhattanStreetActors(data,kit,trees){
 const actors=[];
 const add=(name,index,lateral,forceBranch)=>{
  if(nycBridgeAt(data,index)||data.routeSet.variants[0].surface[index*6+4])return;
  const fork=data.timesSquareFork,branch=forceBranch??(fork&&index>=fork.startSample&&index<fork.endSample&&lateral>0?1:0);
  const prop=kit.props[name]??trees.props[name];
  actors.push({...prop,progress:index*256,lateral:lateral*256,height:20*256,
   roadRoute:data.routeSet.variants[branch],kind:'authored-street-object',id:`nyc-${name}-${index}-${lateral}`});
 };
 const tree=(name,i,lateral,branch)=>{
   if(data.timesSquarePaving&&i>=data.timesSquarePaving.first-18&&i<=data.timesSquarePaving.last)return;
   add(name,i,lateral,branch);
 };
 const shift=data.parkApproach?.route.length??0;
 for(let i=58;i<data.finishSample-4;i+=18){
  if(i>=96+shift&&i<=186+shift)continue;
  tree(i%36===22?'plane-tree':'honeylocust',i,-650);tree('zelkova',i+3,650);
 }
 for(const [i,planting] of (data.nativeDisplay.parkTrees??[]).entries()){
  tree(['plane-tree','honeylocust','zelkova'][i%3],Math.round(planting.progress/256),planting.lateral,0);
 }
 const street=['hydrant','mailbox','bench','kiosk','newsbox','bin'];
 for(let i=62,n=0;i<data.finishSample-4;i+=11,n++){
  const plaza=data.timesSquarePaving;
  if(plaza&&i>=plaza.first&&i<plaza.last&&street[n%street.length]==='bench')continue;
  add(street[n%street.length],i,n%2?-670:670);
 }
 // Plaza pedestrians and race traffic remain separate. Keep the street
 // fixtures on the east storefront edge from the fork to MarketSite.
 for(const [i,index] of [103,108,121,129,139,145,155,160,165,174,180].entries()){
  add(i%3===0?'hydrant':i%3===1?'newsbox':'mailbox',index+shift,-650,0);
 }
 return actors;
}

export function manhattanNativeStatus(data,state){
 const distance=Math.max(0,Math.min(data.lengthMetres,(state.rawProgress/256-50)*data.metresPerSample));
 const next=data.landmarks.find(l=>l.metres>distance+12)??data.landmarks.at(-1);
 const fork=data.timesSquareFork,index=state.rawProgress/256;
 const bridge=nycBridgeAt(data,index);
 const street=data.parkApproach?.legs.find(leg=>index<leg.end);
 const loop=data.loop,loopStreet=loop?.street(index);
 const district=loop&&index>=loop.square[0]&&index<=loop.square[2]?'TIMES SQUARE / 回程':
   loop&&index>=loop.finish-22?'CENTRAL PARK / 终点':loopStreet?.toUpperCase();
 const name=street?street.street.toUpperCase():bridge?bridge.name.toUpperCase():district||
   (index>data.bridges?.[1]?.lastSample?'CANAL STREET':index>data.bridges?.[0]?.lastSample?'BROOKLYN':
     fork&&index>=fork.startSample&&index<fork.endSample&&state.roadRoute?.choices==='1'?'7TH AVENUE':'BROADWAY');
 if(bridge?.axes){
   const left=(state.fallState?state.rawRiderLateral:state.rawLateral)<0;
   const deck=bridge.id==='manhattan'?(left?'下层 · 3 车道 · 往曼哈顿':'北上层 · 2 车道 · 往曼哈顿'):
     (left?'机动车道 · 逆行':'机动车道 · 往布鲁克林');
   return `${name} / ${distance.toFixed(0)} m · ${deck}`;
 }
 return `${name} / ${distance.toFixed(0)} m · ${next.name} ${Math.max(0,next.metres-distance).toFixed(0)} m`;
}
