import {squareScreen,billboardUV,avenueCabs} from './times-square.js?v=1.12';
import {drawReferenceFixture,squareReferenceLabels} from './times-square-furnishing.js?v=1.12';
import {drawStreetLight} from './nyc-lighting.js?v=1.07';
import {drawTimesStreet,timesStreetSigns} from './manhattan-streets.js?v=1.12';
import {drawPlazaFixture,grateTexture,streetPoster} from './nyc-plaza-fixtures.js?v=1.07';
import {manhattanPedestrianAt,nycPersonFrame,reserveManhattanRaceLanes} from './manhattan-pedestrians.js?v=1.46';

const white=[1,1,1,1];
const near=2.2;
const presets={
  north:[147.3,395,100.6,-1506,.79,.677],
  'north-close':[128.7,-938,100.5,-1490,.53,.676],
  'north-night':[165.4,1260,100.6,-1506,.71,.668],
  '42nd-west':[184.2,2738,179.8,7600,.68,.59],
};
export const squareReferencePreset=name=>Object.hasOwn(presets,name);

function worldCoordinates(data,progress,lateral,height=0) {
  const s=progress/256,i=Math.floor(s),part=s-i;
  const [x,z]=data.route[i],[a,b]=data.route[i+1],yaw=data.headings[i];
  const offset=lateral*data.metresPerSample/256;
  return [x+(a-x)*part+Math.cos(yaw)*offset,height*data.metresPerSample/256,z+(b-z)*part-Math.sin(yaw)*offset];
}

function camera(data,mode,w,h) {
  const [sample,x,target,y,zoom,horizon]=presets[mode],prefix=data.parkApproach?.route.length??0;
  const [px,,pz]=mode==='42nd-west'?[-195,0,-178]:worldCoordinates(data,(sample+prefix)*256,x);
  const [tx,,tz]=mode==='42nd-west'?[-344,0,-95.5]:worldCoordinates(data,(target+prefix)*256,y);
  const d=Math.hypot(tx-px,tz-pz),dirX=(tx-px)/d,dirZ=(tz-pz)/d,eye=mode==='north-night'?2.15:1.72;
  const focal=w*zoom,centerY=h*horizon;
  const project=([x,y,z])=>{
    const depth=z*56;
    return {x:w/2+x/z*focal,y:centerY-y/z*focal,depth};
  };
  const transform=([x,y,z])=>[(x-px)*dirZ-(z-pz)*dirX,y-eye,(x-px)*dirX+(z-pz)*dirZ];
  const local=(p,x,y)=>transform(worldCoordinates(data,p,x,y));
  const point=(p,y)=>p.geo?transform([p.geo[0],y*data.metresPerSample/256,p.geo[1]]):local(p.progress,p.lateral,y);
  return {project,transform,local,point,mode,prefix,focal,horizon:centerY,cameraProgress:(sample+prefix)*256,
    direction:mode==='42nd-west'?null:-1,architecture:(p,x,y)=>{
      const v=local(p,x/256,y/256);return v[2]>=near?project(v):null;
    }};
}

function clipNear(vertices) {
  if(vertices.every(p=>p[2]>=near))return vertices;
  const out=[];
  for(const [i,a] of vertices.entries()){
    const b=vertices[(i+1)%vertices.length];
    if(a[2]>=near)out.push(a);
    if((a[2]>=near)!==(b[2]>=near)){
      const t=(near-a[2])/(b[2]-a[2]);
      out.push(a.map((v,j)=>v+(b[j]-v)*t));
    }
  }
  return out;
}

function backdrop(renderer,night){
  renderer.squareSky??={};
  if(renderer.squareSky[night])return renderer.squareSky[night];
  const canvas=document.createElement('canvas');canvas.width=4;canvas.height=512;
  const g=canvas.getContext('2d'),gradient=g.createLinearGradient(0,0,0,512);
  const stops=night?['#09111c','#1a182a','#352634']:['#298ccb','#6cb6e4','#d6e1e3'];
  stops.forEach((color,i)=>gradient.addColorStop(i*.50,color));
  g.fillStyle=gradient;g.fillRect(0,0,4,512);
  const texture=renderer.texture(canvas);renderer.setTextureDetail(texture,0,true);
  return renderer.squareSky[night]=texture;
}

function groundTexture(renderer,plaza) {
  renderer.squareGround??={};
  if(renderer.squareGround[plaza])return renderer.squareGround[plaza];
  const c=document.createElement('canvas');c.width=256;c.height=256;
  const ctx=c.getContext('2d'),pixels=ctx.createImageData(256,256);
  let seed=613;
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    const grain=seed>>>25;
    const joint=plaza&&(y%32===0||(x+(Math.floor(y/32)%2)*32)%64===0);
    const value=joint?163:plaza?221+grain*.18+(Math.floor(y/32)%4)*3:214+grain*.25;
    const i=(y*256+x)*4;
    pixels.data[i]=value;pixels.data[i+1]=value;pixels.data[i+2]=value;pixels.data[i+3]=255;
  }
  ctx.putImageData(pixels,0,0);
  const texture=renderer.texture(c);renderer.setTextureDetail(texture,0,true);
  renderer.gl.texParameteri(renderer.gl.TEXTURE_2D,renderer.gl.TEXTURE_WRAP_S,renderer.gl.REPEAT);
  renderer.gl.texParameteri(renderer.gl.TEXTURE_2D,renderer.gl.TEXTURE_WRAP_T,renderer.gl.REPEAT);
  return renderer.squareGround[plaza]=texture;
}

function cityGround(data,scene,mode,emit){
  const {prefix}=scene,route=data.routeSet.variants[0],east=data.routeSet.variants[1],north=data.timesNorthAvenue;
  const fork=data.timesSquareFork,night=mode==='north-night';
  const asphalt=night?[.188,.155,.174,1]:[.247,.251,.267,1];
  const plaza=night?[.275,.229,.250,1]:[.55,.552,.542,1];
  const marking=night?[.73,.59,.57,1]:[.86,.85,.79,1];
  const strip=(s,a,b,c,d,y,color,layer=1)=>{
    const p=[scene.local(s*256,a,y),scene.local(s*256,b,y),scene.local((s+1)*256,d,y),scene.local((s+1)*256,c,y)];
    emit(p,color,layer);
  };
  if(mode==='42nd-west'){
    const streets=data.streets.filter(s=>s.name==='West 42nd Street');
    for(const {points} of streets)for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[a,b]=points[i],dx=a-x,dz=b-z,d=Math.hypot(dx,dz);
      const p=(t,o,y)=>scene.transform([x+dx*t-dz/d*o,y,z+dz*t+dx/d*o]);
      const face=(l,r,y,color,layer)=>emit([p(0,l,y),p(0,r,y),p(1,r,y),p(1,l,y)],color,layer);
      face(-20,20,.06,plaza,0);face(-9.2,9.2,.085,asphalt,1);
      const repeats=Math.ceil(d/9);
      for(let j=0;j<repeats;j++){
        const t=j/repeats,u=Math.min(1,t+.48/repeats);
        emit([p(t,-.09,.095),p(t,.09,.095),p(u,.09,.095),p(u,-.09,.095)],[.69,.66,.38,1],2);
      }
    }
    return;
  }
  for(let s=prefix+50;s<prefix+197;s++){
    const broadway=[route.surface[s*6],route.surface[s*6+1]];
    const next=[route.surface[(s+1)*6],route.surface[(s+1)*6+1]];
    const tone=s%3===0?.985:1;
    const localPaving=[plaza[0]*tone,plaza[1]*tone,plaza[2]*tone,1];
    strip(s,-6500,-950,-6500,-950,1,localPaving,0);
    strip(s,-950,652,-950,652,1,plaza,0);
    strip(s,652,6500,652,6500,1,localPaving,0);
    strip(s,...broadway,...next,6,asphalt);
    for(const edge of [broadway[0]-25,broadway[1]+25]){
      strip(s,edge-3,edge+3,edge-3,edge+3,21,[.77,.76,.70,1],2);
    }
    if(s>=fork.startSample){
      const f=fork.gapBySample[s],g=fork.gapBySample[s+1];
      strip(s,east.surface[s*6]+f,east.surface[s*6+1]+f,east.surface[(s+1)*6]+g,east.surface[(s+1)*6+1]+g,7,asphalt);
      if(s%3!==0)strip(s,f+247,f+253,g+247,g+253,9,marking,2);
    }
    const a=north.centers[s-north.first],b=north.centers[s-north.first+1];
    if(a!=null&&b!=null){
      strip(s,a-355,a+355,b-355,b+355,9,asphalt);
      if(s%3!==0)for(const lane of [-114,114])strip(s,a+lane-3,a+lane+3,b+lane-3,b+lane+3,12,marking,2);
    }
    if(data.timesSquareCrosswalks.includes(s)){
      for(const [l,r] of [broadway,a==null?[]:[a-355,a+355]]){
        if(l==null)continue;
        for(let x=l+22;x<r-25;x+=74)strip(s,x,x+37,x,x+37,14,marking,2);
      }
    }
  }
}

function stairs(data,scene,emit){
  const at=(a,h)=>scene.local(a[0],a[1],h);
  const all=data.nativePlazaSteps.steps;
  for(const [i,{points,height}] of all.entries()){
    emit(points.map(a=>at(a,height)),[.70,.041,.079,1]);
    for(const [a,b] of [[0,3],[1,2],[3,2]])
      emit([at(points[a],height),at(points[b],height),at(points[b],all[i+1]?.height??18),at(points[a],all[i+1]?.height??18)],
        [.36,.03,.061,1]);
  }
}

export function drawSquareReference(renderer,data,assets,state,mode) {
  const {w,h,gl:g}=renderer,scene=camera(data,mode,w,h),night=mode==='north-night';
  const frame=[],ground=[[],[],[]],seen=new Set();
  const colorAt=(base,emissive=false)=>{
    if(!night||emissive)return base;
    return [base[0]*.68,base[1]*.47,base[2]*.50,base[3]];
  };
  const direct=(points,color,texture,uvs,layer=frame)=>{
    if(points.length<3||points.some(p=>!p))return;
    if(points.every(p=>p.x<0)||points.every(p=>p.x>w)||points.every(p=>p.y<0)||points.every(p=>p.y>h))return;
    const submit=(points,uv)=>layer.push({points,color,texture,uv,depth:points.reduce((sum,p)=>sum+p.depth/4,0)});
    if(points.length===4)submit(points,uvs);
    else for(let i=1;i<points.length-1;i++){
      const ids=[0,i,i+1,i+1];
      submit(ids.map(j=>points[j]),uvs&&ids.map(j=>uvs[j]));
    }
  };
  const emit=(vertices,color,texture,layer=frame)=>{
    const inside=clipNear(vertices);
    direct(inside.map(scene.project),color,texture,texture?inside.map(v=>v.slice(3,5)):undefined,layer);
  };
  const solid=(points,color,texture)=>direct(points,colorAt(color,!!texture),texture);
  g.clearColor(.13,.17,.23,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
  renderer.collectingFrame=true;
  renderer.quad([[0,0],[w,0],[w,h],[0,h]],white,backdrop(renderer,night));
  renderer.quad([[0,scene.horizon],[w,scene.horizon],[w,h],[0,h]],night?[.159,.132,.152,1]:[.53,.55,.55,1]);
  cityGround(data,scene,mode,(points,color,layer)=>{
    if(layer===2){emit(points,color,undefined,ground[layer]);return;}
    const surface=groundTexture(renderer,layer===0);
    const repeat=layer===0?5.5:7.4;
    emit(points.map(p=>[...p,p[0]/repeat,p[2]/repeat]),color,surface,ground[layer]);
  });
  const cameraStation=scene.cameraProgress/256;
  for(const building of assets.nativeBuildings){
    if(building.viewRange||!building.referenceGeography&&(building.range[1]/256<scene.prefix-38||building.range[0]/256>scene.prefix+212||
      building.footprint.every(p=>Math.abs(p.lateral)>12800)))continue;
    for(const wall of building.walls){
      const rows=([a,y,u,v])=>[...scene.point(a,y),u,v];
      const corners=[[wall.a,wall.base+wall.height+wall.roofA,wall.u0,wall.v0],
        [wall.b,wall.base+wall.height+wall.roofB,wall.u1,wall.v0],
        [wall.b,wall.base,wall.u1,wall.v1],[wall.a,wall.base,wall.u0,wall.v1]].map(rows);
      if(corners.every(p=>p[2]<near)||corners.every(p=>p[2]>1150))continue;
      const clipped=clipNear(corners);
      const projected=clipped.map(scene.project);
      if(projected.every(p=>p.x<-150)||projected.every(p=>p.x>w+150)||
        projected.every(p=>p.y<-150)||projected.every(p=>p.y>h+150))continue;
      const screen=squareScreen(wall.material,state.tick??0,assets.squareDisplays);
      const image=screen??assets.nativeBuildingImages?.[wall.material]??assets.plotFacades?.(wall.material);
      if(!image)continue;
      if(screen)seen.add(wall.material);
      const brightness=wall.light??.96;
      const redSpill=night&&wall.a.progress/256>scene.prefix+151&&wall.a.lateral>650;
      const color=screen?(night?white:[.94,.95,.97,1]):redSpill
        ?[brightness*1.06,brightness*.49,brightness*.45,1]:colorAt([brightness,brightness,brightness,1]);
      direct(projected,color,image.texture,billboardUV(wall.material,clipped.map(p=>p.slice(3,5)),image,state.tick??0));
    }
    for(const face of building.detailFaces??[]){
      const corners=face.vertices.map(p=>scene.point(p,building.baseHeight+p.height));
      if(!corners.every(p=>p[2]>390))emit(corners,colorAt(face.color));
    }
  }
  stairs(data,scene,(points,color)=>emit(points,colorAt(color)));
  renderer.timesSignTexture??=timesStreetSigns(renderer);
  renderer.squareReferenceLabels??=squareReferenceLabels(renderer);
  for(const item of assets.roadsideActors??[]){
    const z=scene.local(item.progress,item.lateral/256,0)[2];
    if(z<near||z>160||Math.abs(item.progress/256-cameraStation)>55)continue;
    if(item.kind==='square-reference')drawReferenceFixture(scene,item,solid,renderer.squareReferenceLabels);
    else if(item.kind==='street-lamp')drawStreetLight(scene,item,solid);
    else if(item.kind==='plaza-fixture'){
      renderer.grateTexture??=grateTexture(renderer);renderer.posterTexture??=streetPoster(renderer);
      drawPlazaFixture(scene,item,solid,renderer.grateTexture,renderer.posterTexture);
    }else{
      const img=assets.roadsideImages?.get(item.file);
      if(img&&item.canvasWidth&&item.canvasHeight){
        const s=scene.architecture(item.progress,item.lateral,item.height??0);
        if(s)spriteOnGround(s,img,item.canvasWidth,item.canvasHeight,item.anchorX,white,scene,direct);
      }
    }
  }
  const lanes=mode==='42nd-west'?{...scene,direction:1}:scene;
  drawTimesStreet(lanes,data,state.tick??0,(points,col,texture)=>solid(points,col,texture),renderer.timesSignTexture);
  const people=[...(assets.squarePeople??[]),...(assets.manhattanPedestrians??[]).filter(p=>
    Math.abs(p.progress/256-cameraStation)<29).map(p=>manhattanPedestrianAt(p,state.tick??0))];
  for(const person of people){
    const z=scene.local(person.progress,person.lateral/256,0)[2];
    if(z<near||z>118||!person.model.nycFrames)continue;
    const world=reserveManhattanRaceLanes(person,data),record=nycPersonFrame(world,state.tick??0);
    const p=scene.architecture(world.progress,world.lateral,world.height??0),image=assets.trafficImages.get(record.file);
    if(p&&image)spriteOnGround(p,image,record.canvasWidth,record.canvasHeight,record.anchorX,colorAt(white),scene,direct,record.uvRect);
  }
  if(mode==='42nd-west'){
    const cast=assets.spectatorCast?.spectators??[];
    for(let i=0;i<22&&cast.length;i++){
      const x=-209-i*4.9-(i%4)*1.5,approach=-266.58-(x+35.35)*.557;
      const z=approach+(i%2===0?-1:1)*(13.7+(i%3)*1.2);
      const at=scene.transform([x,.11,z]),record=cast[(i*7)%cast.length].nycFrames[0];
      const image=assets.trafficImages.get(record.file);
      if(at[2]>near&&image)spriteOnGround(scene.project(at),image,record.canvasWidth,record.canvasHeight,record.anchorX,white,scene,direct,record.uvRect);
    }
  }
  for(const cab of avenueCabs(data,assets.squareKit,state.tick??0,(cameraStation-26)*256)){
    const image=assets.roadsideImages.get(cab.file),p=scene.architecture(cab.progress,cab.lateral,cab.height);
    if(p&&p.depth>710&&image)spriteOnGround(p,image,cab.canvasWidth,cab.canvasHeight,cab.anchorX,colorAt([.95,.93,.90,1]),scene,direct,undefined,1.65);
  }
  for(const list of [...ground,frame]){
    list.sort((a,b)=>b.depth-a.depth);
    for(const {points,color,texture,uv} of list){
      renderer.quad(points.map(p=>[p.x,p.y]),color,texture,false,0,uv,list===frame?points.map(p=>p.depth):null);
    }
  }
  renderer.collectingFrame=false;renderer.flush();assets.plotFacades?.endFrame?.();
  Object.assign(renderer.canvas.dataset,{worldProjection:'TimesSquareReference',squareReferenceMode:mode,squareReferenceScreens:String(seen.size)});
}

function spriteOnGround(p,image,width,height,anchor,color,scene,emit,rect=[0,0,1,1],size=1){
  const factor=scene.focal/(p.depth/56)*.0215*size;
  const x=p.x-(anchor??width/2)*factor,y=p.y-height*factor,right=x+width*factor;
  const [a,b,c,d]=rect;
  emit([{...p,x,y},{...p,x:right,y},{...p,x:right},{...p,x}],color,image.texture,[[a,b],[c,b],[c,d],[a,d]]);
}
