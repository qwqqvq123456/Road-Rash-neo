import {sourceProjectionPixel} from './pc-source-quantization.js?v=0.64';
// ROADRASH.EXE 44cd70 ->44ce60, after40ffc0's integer CCB conversion.
// This is the textured dispatch only. The solid0x10 path uses44d620.
// These byte tables are the supplied EXE's475628 and475638, not heuristics.
export const SOURCE_QUAD_TABLES=Object.freeze([
  Object.freeze([-1,0,-1,3,0,-1,1,-1,-1,1,-1,2,3,-1,2,-1]),
  Object.freeze([-1,1,-1,0,1,-1,2,-1,-1,2,-1,3,0,-1,3,-1]),
]);
const DEFAULT_UVS=Object.freeze([[0,0],[1,0],[1,1],[0,1]].map(Object.freeze));
const add=(a,b)=>(a+b)|0,sub=(a,b)=>(a-b)|0;
const cross=(a,b,c,d)=>add(Math.imul(a,b),Math.imul(c,d));
const middle=(a,b)=>Math.trunc(add(a,b)/2)|0;

export function sourceQuadTopology(corners){
  const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=corners;
  const d01=sub(y0,y1),d12=sub(y1,y2),d23=sub(y2,y3);
  const values=[
    cross(sub(y3,y0),sub(x1,x0),sub(x3,x0),d01),
    cross(sub(x2,x1),d01,sub(x0,x1),d12),
    cross(sub(x1,x2),d23,d12,sub(x3,x2)),
    cross(sub(y0,y3),sub(x3,x2),sub(x0,x3),d23),
  ];
  let mask=0,zero=0;
  values.forEach((v,i)=>{if(v>0)mask|=1<<i;else if(v===0)zero|=1<<i;});
  if(zero===15)return 255;
  for(let i=0;i<3;i++)mask|=((mask>>3)|(mask*2))&zero;
  return mask;
}

// Input integer source-pixel corners. The returned UV rectangle is assigned
// AFTER normalization, as44d300 does; never carry UVs along with swaps.
// flags are TADP payload+0x0c (exported sourceFlags), not CCB command flags.
export function normalizeSourceTextureQuad(corners,{flags=0,uvs=DEFAULT_UVS}={}){
  let p=corners.map(point=>point.map(v=>v|0));
  if(flags&0x10)return {corners:p,uvs:uvs.map(p=>[...p]),topology:null,flipUToggled:false,rasterMode:'solid'};
  const topology=sourceQuadTopology(p);
  let reverse=false,flipUToggled=false;
  const swap=(a,b)=>{[p[a],p[b]]=[p[b],p[a]];};
  const mid=(target,a,b)=>{p[target]=[middle(p[a][0],p[b][0]),middle(p[a][1],p[b][1])];};
  switch(topology){
    case 0:case 255:reverse=true;break;
    case 1:mid(0,3,1);reverse=true;break;
    case 2:mid(1,0,2);reverse=true;break;
    case 3:swap(2,3);break;
    case 4:mid(2,3,1);reverse=true;break;
    case 5:case 10:return null;
    case 6:swap(0,3);break;
    case 7:mid(3,0,2);break;
    case 8:mid(3,0,2);reverse=true;break;
    case 9:swap(1,2);break;
    case 11:mid(2,3,1);break;
    case 12:swap(0,1);break;
    case 13:mid(1,0,2);break;
    case 14:mid(0,3,1);break;
    case 15:break;
    default:return null;
  }
  let start;
  if(flags&4){
    start=Number(reverse);flipUToggled=reverse;
  }else if(flags&8){
    let low=Number(p[1][0]<=p[0][0]),second=Number(p[1][0]>p[0][0]);
    if(p[2][0]<p[low][0]){second=low;low=2;}
    else if(p[2][0]<p[second][0])second=2;
    if(p[3][0]<p[low][0]){second=low;low=3;}
    else if(p[3][0]<p[second][0])second=3;
    start=p[low][1]<=p[second][1]?low:second;
  }else{
    let second=Number(p[1][1]>p[0][1]),low=Number(p[1][1]<=p[0][1]);
    if(p[2][1]<p[low][1]){second=low;low=2;}
    else if(p[2][1]<p[second][1])second=2;
    if(p[3][1]<p[low][1]){second=low;low=3;}
    else if(p[3][1]<p[second][1])second=3;
    start=SOURCE_QUAD_TABLES[Number(reverse)][low+second*4];
  }
  if(reverse){
    if(start===0)swap(1,3);
    else if(start===1){swap(0,1);swap(2,3);}
    else if(start===2)swap(0,2);
    else if(start===3){swap(0,3);swap(1,2);}
  }else if(start===1||start===2||start===3)p=p.slice(start).concat(p.slice(0,start));
  let u0=uvs[0][0],u1=uvs[1][0];
  if(flipUToggled)[u0,u1]=[u1,u0];
  const v0=uvs[0][1],v1=uvs[3][1];
  return {corners:p,uvs:[[u0,v0],[u1,v0],[u1,v1],[u0,v1]],topology,flipUToggled,rasterMode:'texture'};
}

// Call on unrounded physical viewport corners, replacing rather than
// following another floor operation; floating sx multiples can divide low.
export function sourceTextureRasterQuad(corners,sx,sy,options){
  const source=corners.map(([x,y])=>[sourceProjectionPixel(x,sx),sourceProjectionPixel(y,sy)]);
  const result=normalizeSourceTextureQuad(source,options);
  return result?{...result,sourceCorners:result.corners,
    corners:result.corners.map(([x,y])=>[x*sx,y*sy])}:null;
}
