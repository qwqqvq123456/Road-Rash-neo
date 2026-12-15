import {districtMaterials,drawStationTowers} from './edo-electric.js?v=city35';
import {drawShuto,onShuto,shutoMaterials} from './edo-shuto.js?v=city35';
import {upperMaterials} from './edo-upper-floors.js?v=arch33';
import {drawPagoda} from './edo-pagoda.js?v=arch33';
import {drawFoothills,lakeMaterials,lakeApproach,lakeBank} from './edo-lakeside.js?v=edo-lake15';
import {drawEdoRivers,edoWaterfrontAt,loadEdoRiverMaterials} from './edo-rivers.js?v=edo-rivers12b';
import {drawEdoParking,edoParkingEntranceAt,edoParkingSign} from './edo-parking.js?v=city-feedback28';
import {cornerArt,drawShibuya,shibuya,shibuyaGround} from './edo-shibuya.js?v=patrol36';
import {drawEdoParcels,edoParcels,shopTiles,wallTiles} from './edo-buildings.js?v=city35';
import {drawEdoShopfronts,loadEdoShopfrontSigns,shopfrontArt} from './edo-shopfronts.js?v=city35';
import {drawTempleMarket,templeMarketSkins} from './edo-temple-market.js?v=edo-commute9c';
import {drawEdoRail,railArt} from './edo-rail.js?v=edo-lake15';
import {edoRoadHalfWidth,edoSidewalkOuter} from './edo-road-profile.js?v=city-feedback28';
import {drawEdoPlanting,loadEdoPlantArt} from './edo-planting.js?v=city-feedback28';
import {drawEdoFurniture,drawLawsonParking,edoFixtureArt,loadEdoFurnitureMaterials} from './edo-street-furniture.js?v=city-feedback28';
import {plazaGranite} from './manhattan-native.js?v=1.35';
import {edoWalkMaterials,edoWalkSurface} from './edo-pavement.js?v=edo-street8b';
import {drawTokyoTower,drawTowerJunction,loadTowerMaterials,tokyoTower} from './edo-tower.js?v=edo-streets5';
import {edoJunctionRoad} from './nyc-road-materials.js?v=edo-rivers12';
// All distances use the same road-space projection as riders and traffic.
// Texture names index original local artwork; racing never calls a map service.
const repeatSkins=new Set([...shopTiles,...wallTiles]);
const shopSkins=['fashion','blue-glass','rail','ribbon','lawson','office','tile','electronics','hobby','media',...cornerArt,...railArt,...templeMarketSkins,...shopfrontArt,...repeatSkins];
export const edoSceneryLandmarks=[
  tokyoTower,
  {id:'mori-jp',s:510,x:-16700,h:15100},
  {id:'gate',s:1110,x:-2180,h:735},
  {id:'pagoda',s:1135,x:-2210,h:2830},
  {id:'sumida-hall',s:1366.4,x:-3420,h:3400},
  {id:'skytree-distant',s:1500,x:3700,h:14300},
];
export async function loadEdoArt(renderer){
  const names=[...new Set([...edoFixtureArt,...shopSkins,...edoSceneryLandmarks.filter(site=>site!==tokyoTower).map(site=>site.id),'fuji','funatsu-homes','lake-shore','lavender','urban-roofs','pole','signal','vendor','zelkova','hedge','sign','river-bus','river-arches','river-current'])];
  const loadImage=async name=>{
    const cutout=name==='river-bus'||name==='sumida-hall'||name==='mori-jp'||name==='skytree-distant'||name==='funatsu-homes'||name==='lake-shore'||name==='lavender';
    const image=await renderer.load('edo/'+name+'.webp',false,'1',false,cutout);
    if(!cutout)renderer.setTextureDetail(image.texture,0,true);
    if(name==='pagoda'||shopSkins.includes(name)||name==='river-arches'||name==='river-current'){
      renderer.perspectiveTextures??=new Set();
      renderer.perspectiveTextures.add(image.texture);
      if(repeatSkins.has(name)||name==='river-current'){
        const gl=renderer.gl;
        gl.bindTexture(gl.TEXTURE_2D,image.texture);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
      }
    }
    return [name,image];
  };
  const [surfaces,plants]=await Promise.all([Promise.all(names.map(loadImage)),loadEdoPlantArt(renderer)]);
  const images=Object.assign(Object.fromEntries(surfaces),plants);
  const canvas=document.createElement('canvas');canvas.width=16;canvas.height=512;
  const ctx=canvas.getContext('2d'),sky=ctx.createLinearGradient(0,0,0,512);
  sky.addColorStop(0,'#477da8');sky.addColorStop(.53,'#b9dbea');sky.addColorStop(.82,'#f8d9b9');sky.addColorStop(1,'#bac3c0');
  ctx.fillStyle=sky;ctx.fillRect(0,0,16,512);
  images.sky={texture:renderer.texture(canvas)};
  images.pavement=plazaGranite(renderer);
  images['coin-parking']=edoParkingSign(renderer);
  renderer.perspectiveTextures.add(images.pavement.texture);
  images.junction=shibuyaGround(renderer);
  const drum=document.createElement('canvas');drum.width=512;drum.height=256;
  const metal=drum.getContext('2d'),silver=metal.createLinearGradient(0,0,512,0);
  silver.addColorStop(0,'#83909a');silver.addColorStop(.47,'#e3e1dc');silver.addColorStop(1,'#868f95');
  metal.fillStyle=silver;metal.fillRect(0,0,512,256);
  for(let x=0;x<512;x+=11){metal.fillStyle='rgba(75,82,87,.23)';metal.fillRect(x,0,1,256);}
  metal.textAlign='center';metal.fillStyle='#c62d46';metal.font='italic bold 110px sans-serif';metal.fillText('109',256,153);
  metal.fillStyle='#484953';metal.font='bold 25px sans-serif';metal.fillText('S H I B U Y A',256,195);
  images.drum={texture:renderer.texture(drum)};renderer.setTextureDetail(images.drum.texture,0,true);renderer.perspectiveTextures.add(images.drum.texture);
  // The 109 tower has a tall silver skin beneath its crown. Narrow sheet
  // seams follow the drum, while the shopfront glazing stays on the podium.
  metal.fillStyle=silver;metal.fillRect(0,0,512,256);
  for(let y=0;y<256;y+=19){
    metal.fillStyle='#747e843d';metal.fillRect(0,y,512,1);
    for(let x=(y%38===0?0:21);x<512;x+=42)metal.fillRect(x,y,1,19);
  }
  images['drum-skin']={texture:renderer.texture(drum)};
  renderer.setTextureDetail(images['drum-skin'].texture,0,true);renderer.perspectiveTextures.add(images['drum-skin'].texture);
  for(const lanes of [2,4,6])images['crosswalk-'+lanes]=edoJunctionRoad(renderer,lanes);
  Object.assign(images,districtMaterials(renderer),shutoMaterials(renderer),upperMaterials(renderer),lakeMaterials(renderer),loadEdoRiverMaterials(renderer),loadTowerMaterials(renderer),edoWalkMaterials(renderer),loadEdoFurnitureMaterials(renderer),loadEdoShopfrontSigns(renderer));
  images.groundTextures=new Set(['pavement','walk-guide','walk-crossing','junction','forecourt-asphalt','river-water','river-current','crop-beds','flower-beds','lake-ripples'].map(name=>images[name].texture));
  return images;
}

const lawsonKerbDrop=s=>Math.max(0,Math.min(1,s-1895,1899-s));
// The scramble plaza is flush with the roadway. Grade both the footway
// and the ground behind it down to the shared edge at either entrance.
const plazaKerbRise=s=>Math.min(1,Math.max(0,shibuya.first-s,s-shibuya.last));
const light=[1,1,1,1],shade=[.73,.78,.83,1],sidewalk=[.55,.56,.55,1];
export function drawEdoStreet(scene,route,art,emit,tick=0){
  const station=scene.cameraProgress/256,limit=Math.min(route.sampleCount-2,station+94);
  const near=Math.max(Math.floor(station),station-.75);
  const deck=(s,x,y)=>scene.bridgeProject(Math.round(s*256),x,y);
  const project=(s,x,y)=>{
    const i=Math.floor(s);
    if(!onShuto(i)||!route.streetElevations)return deck(s,x,y);
    const height=k=>route.roadElevations[k]-route.streetElevations[k];
    return deck(s,x,y-height(i)-(s-i)*(height(i+1)-height(i)));
  };
  const paint=(corners,tint,skin,uv,layer=0)=>{
    if(corners.some(p=>!p))return;
    emit(corners,tint,art[skin]?.texture,uv,layer);
  };
  const surface=(a,b,x0,x1,y,color,layer=0,skin=null,uv=null)=>paint([project(b,x0,y),project(b,x1,y),project(a,x1,y),project(a,x0,y)],color,skin,uv,layer);
  const sprite=(id,s,x,h,base=15)=>{
    if(s<near||s>station+235)return;
    const half=h*art[id].width/art[id].height*.5;
    paint([project(s,x-half,h+base),project(s,x+half,h+base),project(s,x+half,base),project(s,x-half,base)],light,id);
  };
  // Cap each block on all sides. Clip its long face as the camera passes through its station range.
  function block(start,end,x0,x1,height,skin,endSkin=skin,base=0,sideU=[0,1],endUV,panels=1){
    if(end<=near||start>=limit)return;
    const a=Math.max(near,start),b=end,x=Math.abs(x0)<Math.abs(x1)?x0:x1;
    const whiteSide=x>0?[.92,.94,.97,1]:light;
    const front=(z,tint,face)=>paint([project(z,x0,height),project(z,x1,height),project(z,x1,base),project(z,x0,base)],tint,face,endUV);
    if(start>=near)front(start,shade,endSkin);
    front(b,shade,endSkin);
    const pitch=(end-start)/panels,u=t=>sideU[0]+(sideU[1]-sideU[0])*(x<0?t:1-t);
    for(let i=0;i<panels;i++){
      const left=start+i*pitch,right=left+pitch,z=Math.max(a,left);
      if(right<=z)continue;
      const u0=u((z-left)/pitch),u1=u(1);
      paint([project(z,x,height),project(right,x,height),project(right,x,base),project(z,x,base)],whiteSide,skin,[[u0,0],[u1,0],[u1,1],[u0,1]]);
    }
    surface(a,b,x0,x1,height,[.37,.38,.39,1]);
  }
  const lots=edoParcels(route,edoSceneryLandmarks);
  drawEdoParcels(lots,near,limit,project,paint);
  drawEdoShopfronts(lots,near,limit,project,paint);
  drawEdoRivers(near,limit,project,paint,sprite,tick,route.roadElevations);
  drawTempleMarket(near,limit,project,paint);
  drawTokyoTower(route,near,project,paint);
  drawShuto(near,limit,deck,paint);
  drawTowerJunction(near,limit,project,paint,sprite);
  drawShibuya(near,limit,project,paint,sprite,tick);
  drawStationTowers(near,limit,project,paint);
  for(let s=Math.floor(near);s<limit;s++){
    if(s>=shibuya.first&&s<shibuya.last)continue;
    const a=Math.max(near,s),b=s+1;
    const nearKerb=edoRoadHalfWidth(a),farKerb=edoRoadHalfWidth(b),crossing=edoWaterfrontAt(s);
    for(const sign of [-1,1]){
      const river=sign>0&&s>=1372&&s<1440,rural=s>1550;
      const park=sign<0&&s>423&&s<439||sign>0&&s>1360&&s<1440;
      const nearOuter=edoSidewalkOuter(a,sign),farOuter=edoSidewalkOuter(b,sign);
      const riseA=plazaKerbRise(a),riseB=plazaKerbRise(b);
      const lakeEdge=z=>sign<0&&s>=lakeApproach?lakeBank(z):8800;
      if(!crossing)paint([project(b,sign*(farOuter-40),8*riseB),project(b,sign*lakeEdge(b),8*riseB),project(a,sign*lakeEdge(a),8*riseA),project(a,sign*(nearOuter-40),8*riseA)],
        park||rural?[.36,.46,.32,1]:sidewalk,null,null,-3);
      if(river){
        surface(a,b,1000,5200,10,light,0,'river-water',[[0,b/3],[5,b/3],[5,a/3],[0,a/3]]);
        surface(a,b,5200,5460,30,[.78,.78,.72,1],0,'pavement',[[0,b],[1,b],[1,a],[0,a]]);
        paint([project(a,5200,32),project(b,5200,32),project(b,5200,9),project(a,5200,9)],[.40,.41,.38,1]);
      }
      // The two open rows connect the mountain road directly to the store lot.
      if(sign<0&&s>=1896&&s<1898)continue;
      const nearDrop=sign<0?lawsonKerbDrop(a):0,farDrop=sign<0?lawsonKerbDrop(b):0;
      const nearKerbY=edoParkingEntranceAt(a,sign)?0:16*(1-nearDrop)*riseA;
      const farKerbY=edoParkingEntranceAt(b,sign)?0:16*(1-farDrop)*riseB;
      paint([project(b,sign*farKerb,farKerbY),project(b,sign*farOuter,(16-8*farDrop)*riseB),
        project(a,sign*nearOuter,(16-8*nearDrop)*riseA),project(a,sign*nearKerb,nearKerbY)],
        light,edoWalkSurface(s,sign),[[0,0],[1,0],[1,b-a],[0,b-a]],1);
      paint([project(b,sign*farKerb,farKerbY),project(a,sign*nearKerb,nearKerbY),
        project(a,sign*nearKerb,0),project(b,sign*farKerb,0)],[.67,.66,.62,1]);
    }
    // Native road mips can drop a row when its height falls below a source
    // pixel. Continue the underlying asphalt through the full approach,
    // including the joint between the textured plaza and native lane tiles.
    paint([deck(b,-farKerb,0),deck(b,farKerb,0),deck(a,nearKerb,0),deck(a,-nearKerb,0)],
      [.29,.29,.32,1],null,null,-3);
  }
  if(near<111&&limit>106){
    // Two curved storeys and the signed crown of the corner department store.
    for(let j=0;j<10;j++){
      const corner=k=>{
        const angle=-Math.PI*.94+k*Math.PI/10;
        return [110+Math.sin(angle)*1.7,-2220+Math.cos(angle)*430];
      };
      const [a,x]=corner(j),[b,y]=corner(j+1);
      if(Math.max(a,b)<=near)continue;
      const t0=a<near?(near-a)/(b-a):0,t1=b<near?(near-a)/(b-a):1;
      const at=(t,h)=>project(a+(b-a)*t,x+(y-x)*t,h);
      for(const [base,top,skin] of [[0,300,'blue-glass'],[300,1380,'drum-skin'],[1380,1730,'drum']]){
        paint([at(t0,top),at(t1,top),at(t1,base),at(t0,base)],
          light,skin,[[(j+t0)/10,0],[(j+t1)/10,0],[(j+t1)/10,1],[(j+t0)/10,1]]);
      }
    }
  }
  drawEdoRail(near,limit,project,paint,tick,320*scene.sx);
  // Shop aprons below the Sobu line connect to the existing sidewalk.
  // The paving, bays and shop customers all use the same station datum.
  for(let s=779;s<782&&s<limit;s++){
    const a=Math.max(s,near),b=s+1;
    if(a>=b)continue;
    for(const side of [-1,1])surface(a,b,side*779,side*4700,16,[.88,.87,.84,1],0,
      'pavement',[[0,b],[15,b],[15,a],[0,a]]);
  }
  // The convenience store faces the approach across a small parking forecourt.
  drawLawsonParking(near,limit,project,paint);
  drawEdoParking(near,limit,project,paint);
  // Three-to-one storefront photograph. The return wall uses the windows and the blank fascia.
  block(1900,1903.5,-2220,-840,475,'lawson','lawson',15,[.65,.975],undefined,2);
  block(1897,1897.25,-920,-902,565,'office','office');
  block(1897,1897.25,-1005,-817,565,'lawson','lawson',510,[.97,.99],[[.33,.108],[.67,.108],[.67,.305],[.33,.305]]);
  for(const site of edoSceneryLandmarks){
    if(site.id==='pagoda')drawPagoda(site,near,project,paint);
    else if(site!==tokyoTower)sprite(site.id,site.s,site.x,site.h);
  }
  // The far-bank buildings use the same parcel geometry as the street.
  if(near<1440&&limit>1372){
    for(let s=Math.max(1372,Math.floor(near/6)*6);s<Math.min(limit,1440);s+=6){
      block(s,s+6,955,977,53,'tile');
    }
  }
  drawFoothills(near,limit,project,paint,sprite);
  // Keep surface-street props out of the ramp mouths and parapets.
  const kerbProject=(s,x,y)=>onShuto(s)?null:project(s,x,y);
  const kerbSprite=(id,s,...args)=>{if(!onShuto(s))sprite(id,s,...args);};
  drawEdoPlanting(near,limit,kerbProject,paint,kerbSprite);
  drawEdoFurniture(near,limit,kerbProject,paint,kerbSprite,320*scene.sx);
  // Leave the Lawson forecourt and the open lake view clear of wires.
  const poleSpacing=10;
  for(let s=Math.max(1570,Math.floor(near/poleSpacing)*poleSpacing);s<Math.min(limit,lakeApproach);s+=poleSpacing){
    if(s>=1880&&s<=1910)continue;
    const x=-edoSidewalkOuter(s,-1)-18;
    sprite('pole',s,x,560,8);
    if(s+poleSpacing>=lakeApproach||s===1870)continue;
    const endX=-edoSidewalkOuter(s+poleSpacing,-1)-18;
    for(let t=0;t<4;t++){
      const a=Math.max(near,s+poleSpacing*t/4),b=Math.min(limit,s+poleSpacing*(t+1)/4);
      if(b<=a)continue;
      const cable=(station,wire,thickness)=>{
        const u=(station-s)/poleSpacing;
        return project(station,x+(endX-x)*u+wire,478-26*Math.sin(u*Math.PI)+thickness);
      };
      for(const wire of [-42,40])paint([cable(a,wire,0),cable(b,wire,0),cable(b,wire,2),cable(a,wire,2)],[.25,.28,.29,1]);
    }
  }
  for(const stop of [790,1110,1420,1897])sprite('signal',stop-2,-edoRoadHalfWidth(stop-2)-25,317);
}
