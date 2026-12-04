// Original4180b0 selection, after410160/40ffc0 screen quantization.
// Only native TADP/CEL mip chains: never generate or blur new mip pixels.
import {sourceProjectionPixel} from './pc-source-quantization.js?v=0.64';
function axisMip(screenExtent,textureExtent,mipCount){
  let level=0;
  while(level+1<mipCount&&screenExtent<(textureExtent>>>1)){
    textureExtent>>>=1;level++;
  }
  return level;
}
export function sourceMaterialMip(corners320,{width,height,levels,hiRes=true}={}){
  if(!Array.isArray(corners320)||corners320.length!==4||
     corners320.some(p=>!Array.isArray(p)||p.length!==2||p.some(v=>!Number.isInteger(v))))
    throw new TypeError('Need four original320 integer corners');
  if(!Number.isInteger(width)||width<2||width>32768||!Number.isInteger(height)||height<2||height>32768||
     !Number.isInteger(levels)||levels<1||levels>12)
    throw new TypeError('Need original TADP width/height/mip count');
  const multiplier=hiRes?2:1;
  const nativeCorners=corners320.map(p=>p.map(v=>Math.imul(v,multiplier)));
  const xs=nativeCorners.map(p=>p[0]),ys=nativeCorners.map(p=>p[1]);
  const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
  //4180b0 rejects a horizontal quad before selecting a mip.
  if(minY===maxY)return null;
  const extentX=(maxX-minX+1)>>>0,extentY=(maxY-minY+1)>>>0;
  const xLevel=axisMip(extentX,width,levels),yLevel=axisMip(extentY,height,levels);
  const level=Math.min(xLevel,yLevel),mipWidth=Math.max(1,width>>>level),mipHeight=Math.max(1,height>>>level);
  //44d300 first uses min+1/max-1;4180b0 shifts ushort UV coordinates.
  const uvBounds={u0:(1>>>level)/mipWidth,u1:((width-2)>>>level)/mipWidth,
    v0:(1>>>level)/mipHeight,v1:((height-2)>>>level)/mipHeight};
  return {level,xLevel,yLevel,nativeCorners,nativeBounds:{minX,maxX,minY,maxY},
    extentX,extentY,width:mipWidth,height:mipHeight,uvBounds};
}
// Pass unrounded physical corners BEFORE44ce60 topology changes. scene.sx/sy
// convert the browser viewport to the source320 projection; nativeHiRes is
// the original640 option, independently of browser DPR/HD presentation.
export function sourceViewportMaterialMip(corners,sx,sy,metadata,{hiRes=true}={}){
  if(!(Number.isFinite(sx)&&sx>0&&Number.isFinite(sy)&&sy>0))throw new TypeError('Invalid source projection scale');
  const width=metadata.width??metadata.levels?.[0]?.width;
  const height=metadata.height??metadata.levels?.[0]?.height;
  const levels=Array.isArray(metadata.levels)?metadata.levels.length:metadata.levels;
  return sourceMaterialMip(corners.map(([x,y])=>[sourceProjectionPixel(x,sx),sourceProjectionPixel(y,sy)]),{width,height,levels,hiRes});
}
export function sourceMaterialMipUvs(uvs,plan){
  if(!plan)return null;
  const {u0,u1,v0,v1}=plan.uvBounds;
  return uvs.map(([u,v])=>[u0+u*(u1-u0),v0+v*(v1-v0)]);
}
