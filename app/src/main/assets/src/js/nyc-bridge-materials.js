import {landmarkFinishes} from './nyc-landmark-materials.js?v=1.49';
import {empireFinishes} from './nyc-empire.js?v=1.19';

// Deterministic code-native steel/concrete/water finishes. Stone is a
// generated photographic material; all are fixed world-space surfaces.
export async function nycBridgeMaterials(renderer){
 const make=(kind,w,h)=>{
  const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');
  const im=ctx.createImageData(w,h);let seed=9137;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;const noise=(seed>>>24)/255-.5;
   const n=(y*w+x)*4;
   let shade;
   if(kind==='steel')shade=185+noise*14+30*Math.cos(x/w*Math.PI*2)-32*(x<7||x>w-8);
   else if(kind==='asphalt')shade=148+noise*31+8*Math.sin(x*.029+y*.011)+5*Math.sin(x*.069-y*.10);
   else if(kind==='copper')shade=194+noise*15+11*Math.cos(x*.24+y*.11)-38*(x%16<2)-20*((y+(Math.floor(x/16)%2)*20)%40<2);
   else if(kind==='cobble'){
    const row=Math.floor(y/18),column=Math.floor((x+(row%2)*19)/38);
    const joint=y%18<2||(x+(row%2)*19)%38<2;
    shade=joint?112+noise*9:184+noise*20+12*Math.sin(column*6.2+row*3.7);
   }
   else if(kind==='girder')shade=191+noise*24+14*Math.sin(x*.057)-20*Math.sin(y*.024+x*.014)**6;
   else if(kind==='shore-grass')shade=185+noise*41+18*Math.sin(x*.071-y*.042)+9*Math.sin(x*.153+y*.127);
   else if(kind==='wood')shade=124+noise*21+17*Math.sin(x*.031+y*.8)+12*Math.sin(y*.36)-33*(y%19<2);
   else if(kind==='brick-wall'){
    const course=Math.floor(y/9),joint=y%9<1||(x+(course%2)*13)%26<1;
    shade=joint?165:203+noise*20+5*Math.sin(Math.floor((x+(course%2)*13)/26)*2.2+course);
   }
   else shade=194+noise*30-18*Math.exp(-y/20)+6*Math.sin(x*.13+y*.15);
   im.data[n]=im.data[n+1]=im.data[n+2]=Math.max(0,Math.min(255,shade));im.data[n+3]=255;
  }
  ctx.putImageData(im,0,0);
  if(kind==='steel')for(let y=18;y<h;y+=48)for(const x of [13,w-13]){
   ctx.fillStyle='#353b3d';ctx.beginPath();ctx.arc(x,y+1,4,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#c0c7c6';ctx.beginPath();ctx.arc(x-1,y-1,2.5,0,Math.PI*2);ctx.fill();
  }
  const texture=renderer.texture(c);renderer.setTextureDetail(texture,0);return {texture};
 };
 const finishes=['spruce','ink','brick','masonry','residential'];
 const [stone,water,cityGround,...facades]=await Promise.all([
  ...['granite','water'].map(name=>renderer.load('nyc-bridges113/'+name+'.webp',false,'1.13')),
  renderer.load('nyc-bridges114/city-ground.webp',false,'1.14'),
  ...finishes.map(name=>renderer.load('nyc-bridges114/'+name+'.webp',false,'1.14')),
 ]);
 const result={stone,water,steel:make('steel',64,256),concrete:make('concrete',128,256),wood:make('wood',128,256),
  asphalt:make('asphalt',256,256),cobble:make('cobble',256,256),girder:make('girder',256,256),archStone:make('concrete',128,256),'brick-wall':make('brick-wall',208,252)};
 result['skyline-ground']=await renderer.load('nyc-skyline148/ground.webp',false,'1.48');
 renderer.perspectiveTextures??=new Set();
 for(const name of ['30-front','30-upper','10-front','10-atrium']){
  const image=await renderer.load('nyc-hudson149/'+name+'.webp',false,'1.49');
  result['model-'+name]=image;renderer.perspectiveTextures.add(image.texture);
 }
 await Promise.all(['park-bronze','park-blue','park-ribbon','park-silver'].map(async panel=>{
  const image=await renderer.load('nyc-towers151/'+panel+'.webp',false,'1.51b');
  result['sky-'+panel]=image;renderer.perspectiveTextures.add(image.texture);
 }));
 result['sky-copper']=make('copper',64,160);
 result['shore-grass']=make('shore-grass',128,128);
 for(const [i,finish] of finishes.entries())result['sky-'+finish]=facades[i];
 for(const [name,image] of Object.entries(landmarkFinishes(renderer)))result['sky-'+name]=image;
 for(const name of ['glass','office','stone'])result['sky-'+name]=result['sky-city-'+name];
 for(const [name,image] of Object.entries(empireFinishes(renderer)))result['sky-'+name]=image;
 for(const [name,image] of Object.entries(result)){
  const g=renderer.gl;renderer.setTextureDetail(image.texture,0,true);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.REPEAT);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,name.startsWith('sky-park-')?g.MIRRORED_REPEAT:g.REPEAT);
 }
 renderer.setTextureDetail(cityGround.texture,0,true);
 result['city-ground']=cityGround;
 await Promise.all(['gothic','rockefeller','nouvel'].map(async name=>{
  const image=await renderer.load('nyc-facades153/'+name+'.webp',false,'1.53');
  renderer.setTextureDetail(image.texture,0,true);
  renderer.gl.texParameteri(renderer.gl.TEXTURE_2D,renderer.gl.TEXTURE_WRAP_S,renderer.gl.REPEAT);
  renderer.gl.texParameteri(renderer.gl.TEXTURE_2D,renderer.gl.TEXTURE_WRAP_T,renderer.gl.REPEAT);
  renderer.perspectiveTextures.add(image.texture);
  result['sky-'+name]=image;
 }));
 const treeNames=['plane-tree','honeylocust','zelkova'];
 const trees=await Promise.all(treeNames.map(name=>renderer.load('nyc-plaza103/'+name+'.webp',false,'1.03')));
 for(const [index,tree] of trees.entries()){
  renderer.setTextureDetail(tree.texture,0,true);
  result[treeNames[index]]=tree;
 }
 return result;
}
