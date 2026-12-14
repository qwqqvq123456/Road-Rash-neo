// A small moving window of the course in station/lateral coordinates.
// Its pixels are fixed to the street, independent of the racing camera.
import {edoFloorHeight} from './edo-building-scale.js';
import {edoRivers} from './edo-rivers.js?v=edo-rivers12b';
import {edoRailSites} from './edo-rail.js?v=edo-lake15';

const span=64,step=32,half=1536;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export async function citySky(renderer,edo){
  const sky=await renderer.load('city-light/'+(edo?'tokyo':'new-york')+'.webp',false,'sun32');
  renderer.setTextureDetail(sky.texture,0,true);
  const gl=renderer.gl;
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
  return sky;
}
export function citySkyUV(track,scene){
  const s=scene.cameraProgress/256,headings=track.edo?track.variant.skylineHeadings:track.custom.headings;
  const i=clamp(Math.floor(s),0,(headings?.length??2)-2);
  const a=headings?.[i]??0,b=headings?.[i+1]??a;
  const yaw=a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*(s-i);
  const u=.5+.075*Math.sin(yaw),horizon=90+scene.skylineLift;
  const r=320*465/(2*horizon*2560),bottom=240*465/(544*horizon);
  return [[u-r,0],[u+r,0],[u+r,bottom],[u-r,bottom]];
}

// Project a roof edge and its two vertical supports onto the street.
// Tall towers beyond the first blocks contribute to the horizon only.
export function streetCasters(edo,lots,buildings){
  const blocks=[];
  if(edo){
    for(const {start,end,sign,edge,model} of lots){
      if(sign>0||edge>2200)continue;
      for(const v of model.volumes){
        const x=-edge-v.setback*model.depth;
        blocks.push({a:start+(end-start)*v.from,b:start+(end-start)*v.to,x,h:edoFloorHeight(v.top)});
      }
    }
    // The four corners of the pedestrian scramble have bespoke meshes.
    blocks.push({a:89,b:94,x:-840,h:1560},{a:99,b:106,x:-890,h:1800});
  }else{
    for(const building of buildings){
      if(building.referenceOnly||building.geographic||!building.footprint?.length)continue;
      let a=Infinity,b=-Infinity,x=Infinity;
      for(const p of building.footprint){
        a=Math.min(a,p.progress/256);b=Math.max(b,p.progress/256);x=Math.min(x,p.lateral);
      }
      // Waterfront roofs can be below the elevated bridge deck.
      const h=building.height+(building.baseHeight??0);
      if(x<360||x>2400||b-a>38||h<=0||!Number.isFinite(a+b+x+h))continue;
      blocks.push({a,b,x,h});
    }
  }
  return blocks.sort((a,b)=>a.a-b.a);
}
function paintMap(ctx,first,blocks,assets,edo,bridges){
  const {width,height}=ctx.canvas;
  ctx.clearRect(0,0,width,height);
  ctx.save();
  ctx.scale(width/(2*half),height/(256*span));ctx.translate(half,-first*256);
  const end=first+span,sign=edo?1:-1;
  const poly=(points)=>{
    ctx.beginPath();
    for(const [x,z] of points)ctx.lineTo(x,z);
    ctx.closePath();ctx.fill();
  };
  ctx.fillStyle='#081636';
  for(const {a,b,x,h} of blocks){
    if(a>end+12)break;
    if(b<first||h<=0)continue;
    const reach=Math.min(2900,h*(edo?1.22:.74)),tx=x+sign*reach;
    if(Math.abs(x)>half+reach)continue;
    const dz=reach*.48;
    poly([[x,a*256],[x,b*256],[tx,b*256-dz],[tx,a*256-dz]]);
  }
  // Irregular overlapping leaf clusters, anchored to the actual trunks.
  const trees=edo?assets.solidFootprints:assets.roadsideActors;
  ctx.fillStyle='#122346';
  for(const item of trees??[]){
    const z=item.progress;
    if(z<first*256-400||z>end*256+700)continue;
    if(edo?item.fixture!=='tree':!/(tree|locust|zelkova)/.test(item.file??item.kind))continue;
    const x=item.lateral/256;
    if(Math.abs(x)>half)continue;
    const reach=edo?item.collisionHeight/128:475;
    poly([[x-7,z],[x+7,z],[x+sign*reach+8,z-reach*.48],[x+sign*reach-8,z-reach*.48]]);
    let seed=z|0;
    const rng=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    for(let n=0;n<34;n++){
      const theta=rng()*Math.PI*2,r=Math.sqrt(rng())*reach*.42;
      ctx.beginPath();ctx.arc(x+sign*reach+Math.sin(theta)*r,z-reach*.48+Math.cos(theta)*r*.7,12+rng()*44,0,Math.PI*2);ctx.fill();
    }
  }
  ctx.fillStyle='#020e29';
  if(edo){
    for(const {sample} of edoRailSites)ctx.fillRect(-half,(sample-1.72)*256,half*2,2.22*256);
  }else for(const bridge of bridges??[]){
    const from=Math.max(first-4,bridge.firstSample),to=Math.min(end+4,bridge.lastSample);
    if(from>=to)continue;
    // The suspension hangers and trusses cast alternating diagonal bands.
    const steel=bridge.id==='manhattan',pitch=steel?3:4;
    for(let s=bridge.firstSample+Math.ceil((from-bridge.firstSample)/pitch)*pitch;s<to;s+=pitch){
      const z=s*256;
      const beam=(x0,x1,d,w)=>poly([[x0,z],[x1,z+d],[x1,z+d+w],[x0,z+w]]);
      beam(1450,-1450,-990,steel?38:18);
      if(steel)beam(1450,-1450,-990+pitch*256,15);
    }
    for(const s of bridge.towerSamples)ctx.fillRect(-half,(s-1.18)*256,half*2,2.1*256);
  }
  // Diffuse light from the large screens at the two crossings. Break
  // the colour across the asphalt rather than showing a mirror image.
  const pools=edo?[[92,-325,'65baff'],[98,320,'ff7454'],[104,-348,'9261ff']]:
    [[803,-350,'ff8739'],[811,405,'fc514c'],[819,-355,'46aaff'],[826,350,'b376ff'],
     [4909,400,'ff7025'],[4914,-390,'ff5883'],[4920,358,'599eff']];
  for(const [s,x,rgb] of pools){
    if(s<first-6||s>end+6)continue;
    ctx.save();ctx.translate(x,s*256);ctx.scale(1,3.4);
    const spill=ctx.createRadialGradient(0,0,0,0,0,410);
    spill.addColorStop(0,'#'+rgb+'92');spill.addColorStop(.5,'#'+rgb+'48');spill.addColorStop(1,'#'+rgb+'00');
    ctx.fillStyle=spill;ctx.fillRect(-410,-410,820,820);
    ctx.restore();
  }
  ctx.restore();
}
export function streetLightMap(renderer,track,assets,scene){
  const edo=!!track.edo,source=edo?assets.edoArt:assets.nativeBuildings;
  const first=Math.floor(scene.cameraProgress/(step*256))*step;
  const cache=renderer.streetLight??={};
  if(cache.source!==source){
    cache.source=source;cache.first=null;
    cache.blocks=streetCasters(edo,assets.edoArt?.streetLots,assets.nativeBuildings);
  }
  if(cache.first===first)return cache;
  if(!cache.ctx){
    const canvas=document.createElement('canvas');
    canvas.width=renderer.mobileArt?256:512;canvas.height=renderer.mobileArt?768:1536;
    cache.ctx=canvas.getContext('2d');
  }
  paintMap(cache.ctx,first,cache.blocks,assets,edo,track.custom?.bridges);
  const gl=renderer.gl;
  if(!cache.texture)cache.texture=renderer.texture(cache.ctx.canvas,1,1,Infinity);
  else{
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,cache.texture);
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,cache.ctx.canvas);
  }
  renderer.setTextureDetail(cache.texture,0,true);
  cache.first=first;
  return cache;
}
export const streetUV=(s,x,first)=>[.5+x/(2*half),(s-first)/span];

// Wind carries petals from each planted bank. Use fractional world
// stations for parallax. All phases advance on the same clock as trains.
export function riverPetals(scene,tick,emit){
  const camera=scene.cameraProgress/256;
  for(const {first,last} of edoRivers)for(const bank of [first,last]){
    if(bank<camera-5||bank>camera+17)continue;
    for(let n=0;n<120;n++){
      const seed=(n*37273+bank*7919)%65521;
      const phase=(tick/(205+seed%107)+seed/65521)%1;
      const station=bank-4+(seed%757)/97+phase*1.4;
      const distance=station-camera;
      if(distance<.42||distance>12)continue;
      const t=seed*.2+tick*.041;
      const x=-860+phase*(1160+seed%750)+58*Math.sin(t);
      const y=26+(1-phase)*(345+seed%237)+14*Math.sin(1.7*t);
      const p=scene.bridgeProject(Math.round(station*256),x,y);
      if(!p||p.x<0||p.x>scene.sx*320||p.y<0||p.y>scene.sy*240)continue;
      const r=(2.6+seed%5*.55)*scene.sx/distance;
      const dx=Math.cos(t)*r,dy=Math.sin(t)*r,k=.15+.39*Math.abs(Math.cos(t*1.7));
      const alpha=.87*Math.min(1,phase*9,(1-phase)*9,(distance-.42)*3,(12-distance)/5);
      emit([[p.x-dx,p.y-dy],[p.x-dy*k,p.y+dx*k],[p.x+dx,p.y+dy],[p.x+dy*k,p.y-dx*k]],
        [1,.67+.08*(n%4),.83+.05*(n%4),alpha],p.depth);
    }
  }
}
