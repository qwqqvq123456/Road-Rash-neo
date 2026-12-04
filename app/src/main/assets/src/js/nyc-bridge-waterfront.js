import {geoPoint} from './nyc-bridge-landmarks.js?v=1.52';
import {eastRiverPlaces} from './nyc-bridge-shore.js?v=1.15';

const cache=new WeakMap();
const grass=[.76,.85,.65,1], darkGrass=[.59,.71,.50,1];
const sandstone=[.80,.76,.64,1], concrete=[.72,.70,.65,1], steel=[.36,.43,.43,1];
const trees=['plane-tree','honeylocust','zelkova'];
const random=n=>{const value=Math.sin(n*274.39)*8367.3;return value-Math.floor(value);};

function waterfrontGeometry(data){
 const faces=[],planting=[];
 const face=(points,color,material,uv)=>faces.push({points,color,material,uv});
 const point=(x,z,y)=>[x,y,z];
 const areas=eastRiverPlaces.map(([kind,source,triangles])=>({kind,points:source.map(p=>geoPoint(data,...p)),triangles}));
 const strip=(a,b,width,y,color,finish)=>{
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  if(length<.08)return;
  const x=dz/length*width/2,z=-dx/length*width/2;
  face([point(a[0]+x,a[1]+z,y),point(b[0]+x,b[1]+z,y),point(b[0]-x,b[1]-z,y),point(a[0]-x,a[1]-z,y)],
    color,finish,[[0,0],[length/8,0],[length/8,1],[0,1]]);
 };
 const wall=(a,b,bottom,top,color,material)=>{
  const length=Math.hypot(a[0]-b[0],a[1]-b[1]);
  face([point(...a,top),point(...b,top),point(...b,bottom),point(...a,bottom)],color,material,
   [[0,0],[length/9,0],[length/9,(top-bottom)/8],[0,(top-bottom)/8]]);
 };
 const solid=(points,make,y,color,material)=>{
  for(const [a,b,c] of make){
   const surface=[a,b,c,c].map(i=>point(...points[i],y));
   face(surface,color,material);
  }
 };
 for(const [index,{kind,points,triangles}] of areas.entries()){
  if(kind==='path'){
   for(let i=1;i<points.length;i++)strip(points[i-1],points[i],4.3,2.95,[.72,.71,.65,1],'concrete');
   continue;
  }
  const lawn=kind==='lawn'||kind==='grove';
  const pier=['pier','dock','landing'].includes(kind);
  const carousel=kind==='carousel',house=kind==='fireboat-house';
  const roof=carousel?9.7:house?12.6:kind==='steps'?4.25:pier?3.2:2.74;
  const base=carousel||house?2.7:pier?-.8:2.46;
  const color=lawn?(kind==='grove'?darkGrass:grass):kind==='beach'?[.58,.54,.48,1]:carousel?steel:house?sandstone:concrete;
  solid(points,triangles,roof,color,lawn?'shore-grass':null);
  if(!lawn)for(let i=0;i<points.length;i++){
   const a=points[i],b=points[(i+1)%points.length];
   wall(a,b,base,roof,carousel?[.71,.83,.85,1]:house?[1.08,1.02,.92,1]:color,
     carousel?'sky-glass':house?'sky-brick':kind==='dock'?'wood':'stone');
   if(pier||carousel){
    wall(a,b,roof-.25,roof+.07,steel,'girder');
    if(pier)wall(a,b,roof+.83,roof+.94,steel);
    const length=Math.hypot(a[0]-b[0],a[1]-b[1]);
    for(let j=0;j<length;j+=pier?6:2.6){
     const f=j/length,x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f;
     wall([x-.09,z],[x+.09,z+.1],pier?roof:base,pier?roof+.92:roof,steel);
    }
   }
  }
  if(lawn){
   const center=points.reduce(([x,z],[a,b])=>[x+a/points.length,z+b/points.length],[0,0]);
   const stride=kind==='grove'?3:5;
   for(let i=0;i<points.length;i+=stride){
    const [x,z]=points[i],weight=.08+random(i+index*5)*.11;
    const height=7+random(i+index*19)*7;
    planting.push([x+(center[0]-x)*weight,z+(center[1]-z)*weight,roof+.03,height,trees[(index+i)%trees.length]]);
   }
  }
 }
 // South Street's elevated FDR structure runs behind the quays, below the bridge decks.
 const expressway=[[40.70423,-74.00572],[40.7054,-74.00365],[40.70652,-74.00189],[40.70748,-73.99966],
  [40.70846,-73.99673],[40.70910,-73.99409],[40.70971,-73.99148]].map(p=>geoPoint(data,...p));
 for(let i=1;i<expressway.length;i++){
  const a=expressway[i-1],b=expressway[i],length=Math.hypot(a[0]-b[0],a[1]-b[1]);
  strip(a,b,12,9.1,[.61,.60,.56,1],'asphalt');
  for(const side of [-1,1]){
   const x=(b[1]-a[1])/length*side*6,z=(a[0]-b[0])/length*side*6;
   wall([a[0]+x,a[1]+z],[b[0]+x,b[1]+z],8.06,9.85,concrete,'concrete');
  }
  for(let j=15;j<length;j+=23){
   const f=j/length,x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f;
   const corners=[[x-1.2,z-.9],[x+1.2,z-.9],[x+1.2,z+.9],[x-1.2,z+.9]];
   for(let k=0;k<corners.length;k++)wall(corners[k],corners[(k+1)%4],2.45,9.0,concrete,'concrete');
  }
 }
 return {faces,planting};
}

export function drawWaterfront(data,heading,emit){
 let geometry=cache.get(data);
 if(!geometry){geometry=waterfrontGeometry(data);cache.set(data,geometry);}
 for(const {points,color,material,uv} of geometry.faces)emit(points,color,material,uv);
 for(const [x,z,y,h,kind] of geometry.planting){
  const w=h*.37,dx=heading[1]*w,dz=-heading[0]*w;
  emit([[x-dx,y+h,z-dz],[x+dx,y+h,z+dz],[x+dx,y,z+dz],[x-dx,y,z-dz]],[.92,.93,.85,1],kind);
 }
}
