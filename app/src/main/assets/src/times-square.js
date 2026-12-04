import {northSquareCampaign} from './times-square-north.js?v=1.12';

// Seventh Avenue passes east of the Broadway pedestrian space north of W 45th.
// Intersect the archived street polylines with each Broadway cross section.
export function timesNorthAvenue(data) {
  const first=data.timesSquarePaving.first-14, last=data.timesSquareFork.startSample;
  const streets=data.streets.filter(s=>s.name==='7th Avenue');
  const centers=[];
  for(let s=first;s<=last;s++){
    const [x,y]=data.route[s], yaw=data.headings[s], sin=Math.sin(yaw), cos=Math.cos(yaw);
    let nearest=Infinity;
    for(const {points} of streets){
      for(let i=1;i<points.length;i++){
        const [ax,ay]=points[i-1], [bx,by]=points[i];
        const a=(ax-x)*sin+(ay-y)*cos, b=(bx-x)*sin+(by-y)*cos;
        if(a*b>0||a===b)continue;
        const t=a/(a-b), across=(ax+t*(bx-ax)-x)*cos-(ay+t*(by-ay)-y)*sin;
        if(Math.abs(across)<Math.abs(nearest))nearest=across;
      }
    }
    centers.push(Number.isFinite(nearest)?nearest*256/data.metresPerSample:null);
  }
  return {first,last,centers};
}

export function drawNorthAvenue(scene,data,surface) {
  const avenue=data.timesNorthAvenue;
  if(!avenue)return;
  const route=data.routeSet.variants[0];
  for(let s=Math.max(avenue.first,Math.floor(scene.cameraProgress/256));s<Math.min(avenue.last,scene.cameraProgress/256+31);s++){
    const i=s-avenue.first, a=avenue.centers[i], b=avenue.centers[i+1];
    if(a==null||b==null)continue;
    const near=Math.max(s*256,scene.cameraProgress+36),far=(s+1)*256;
    if(near>=far)continue;
    const t=(near/256-s),center=a+(b-a)*t;
    const point=(p,x,y)=>scene.architecture(p,x*256,y*256,route);
    const strip=(left,right,y,color)=>{
      const points=[point(far,b+left,y),point(far,b+right,y),point(near,center+right,y),point(near,center+left,y)];
      if(points.every(Boolean))surface(points,color);
    };
    strip(-355,355,21,[.235,.244,.262,1]);
    if(data.timesSquareCrosswalks.some(c=>Math.abs(c-s)<2))continue;
    for(const x of [-117,117])if(s%3!==0)strip(x-3,x+3,22,[.73,.74,.72,1]);
    strip(349,355,22,[.66,.65,.60,1]);
  }
}

const exhibits=[
  // The first three groups occupy Duffy Square near the ticket booth.
  [2.5,-1560,1],[3.2,-867,0],[9.1,-1030,2],[11.3,-530,3],
  [14.1,390,5],[19.8,-602,4],[22.5,392,0],[26.3,326,2],[29.2,487,3],
  [38.2,-373,1],[40.7,934,5],[45.4,380,4],[48.1,700,2],
  [55.5,496,3],[59.1,840,0],[63.2,1080,1],[67,875,4],
  [71.4,910,2],[76.6,-355,0],[80.5,930,3],[83.3,1430,5],
];

export function squareGatherings(data,kit) {
  const first=data.timesSquarePaving.first;
  const result=exhibits.map(([delta,x,index],i)=>{
    const shape=kit.groups[index];
    return {...shape,id:'square-group-'+i,kind:'authored-street-object',contactShadow:true,
      progress:Math.round((first+delta)*256),lateral:x*256,height:20*256,roadRoute:data.routeSet.variants[0]};
  });
  const steps=data.nativePlazaSteps?.steps;
  if(steps?.length){
    for(const [row,group] of [[3,1],[15,2]]){
      const tread=steps[row],points=tread.points;
      result.push({...kit.groups[group],id:'red-steps-'+row,kind:'authored-street-object',
        progress:Math.round((points[0][0]+points[2][0])/2),lateral:(points[0][1]+points[2][1])*128,
        height:tread.height*256,roadRoute:data.routeSet.variants[0]});
    }
  }
  return result;
}

// Install campaigns only on surveyed advertising faces. Each screen has its
// own dwell time, with the venue's permanent signage underneath.
const programs={
  'marriott-screen':[7,6,745], 'ae-broadway-led':[1,9,897],
  'morgan-main-screen':[4,1,961],
  'one-times-portrait':[12,12,1000], 'one-times-middle':[11,9,739], 'one-times-top':[10,8,661],
  'tsx-palace-screen':[0,1,877], 'tsx-crown-screen':[8,10,1093],
  'edition-times-screen':[9,10,1147], '1530-gap-screen':[10,8,1013],
  '1500-studio-led':[3,2,823], '4-times-nasdaq':[3,1,971],
  'equity-broadway-screen':[9,11,787], '1540-broadway-screen':[4,0,1109],
  '1500-south-led':[2,5,829], '1530-old-navy-screen':[9,11,683],
  '1530-mcd-led':[3,5,1257], '1557-broadway-led':[2,5,921], 'imiller-corner-led':[3,6,991],
};
export function squareScreen(material,tick,displays) {
  const campaign=northSquareCampaign(material,tick,displays?.repertoire);
  if(campaign)return campaign;
  const axis=displays?.oneTimes?.[material];
  if(axis){
    // Keep the flagship portrait for the first full view from W 47th.
    const alternate=Math.floor(tick/950)%2;
    return axis[alternate]??axis[0];
  }
  const program=programs[material];
  if(!program||!displays)return null;
  const [first,second,duration]=program;
  return displays[Math.floor((tick+first*83)/duration)%2===0?first:second];
}

export function oneTimesMedia(renderer, artwork, displays) {
  const build=(width,height,draw)=>{
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d');
    draw(ctx,width,height);
    const texture=renderer.texture(canvas);
    renderer.setTextureDetail(texture,0,true);
    return {texture,width,height,motion:0};
  };
  const type=(ctx,label,y,size,color,x)=>{
    ctx.fillStyle=color;
    ctx.font='900 '+size+'px Arial, sans-serif';
    ctx.textAlign='center';
    ctx.fillText(label,x,y);
  };
  const primary=build(480,2140,(ctx,w,h)=>{
    ctx.fillStyle='#f6f1e4';ctx.fillRect(0,0,w,h);
    const ratio=Math.max(w/artwork.width,(h-610)/artwork.height);
    const imageWidth=artwork.width*ratio, imageHeight=artwork.height*ratio;
    ctx.drawImage(artwork,(w-imageWidth)/2,366,imageWidth,imageHeight);
    ctx.fillStyle='#f6f1e4';ctx.fillRect(0,0,w,382);
    type(ctx,'FORM',157,122,'#161c26',w/2);
    type(ctx,'IN',237,72,'#df5028',w/2);
    type(ctx,'MOTION',328,96,'#161c26',w/2);
    ctx.fillStyle='#101723';ctx.fillRect(0,h-255,w,255);
    type(ctx,'LONG ISLAND CITY',h-108,43,'#fff8e8',w/2);
    type(ctx,'DESIGN WEEK',h-54,33,'#ff9568',w/2);
  });
  const upper=build(500,540,(ctx,w,h)=>{
    ctx.fillStyle='#12192c';ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#9cebf0';ctx.lineWidth=14;
    for(let i=0;i<3;i++){
      ctx.beginPath();ctx.ellipse(w*.5,222,135-i*18,91+i*22,-.56+i*.56,0,2*Math.PI);ctx.stroke();
    }
    type(ctx,'TIMES SQUARE',440,50,'#e7f7f6',w/2);
  });
  const middle=build(480,510,(ctx,w,h)=>{
    ctx.fillStyle='#da3321';ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#f66142';ctx.fillRect(0,0,w,32);ctx.fillRect(0,h-32,w,32);
    type(ctx,'LIGHT',216,107,'#fff7e9',w/2);
    type(ctx,'UP LIC',340,96,'#fff7e9',w/2);
  });
  return {
    'one-times-portrait':[primary,displays[12]],
    'one-times-east':[primary,displays[12]],
    'one-times-top':[upper,displays[10]],
    'one-times-middle':[middle,displays[9]],
  };
}

// Project the west frontage toward Broadway for a consistent afternoon light.
// Scan the ground once when loading. Taking the union prevents overlapping
// building shadows from painting a black seam into the plaza.
export function plazaShade(data) {
  const first=data.timesSquarePaving.first-12,last=data.timesSquarePaving.last+5;
  const rows=Array.from({length:last-first+1},()=>[]);
  for(const building of data.nativeBuildings){
    if(building.baseHeight>30||building.height<550)continue;
    const footprint=building.footprint;
    if(!footprint.every(p=>p.lateral>0)||!footprint.some(p=>p.lateral<3600&&p.progress>=(first-16)*256&&p.progress<=(last+16)*256))continue;
    const dx=-building.height*.62,dz=building.height*.24;
    const outline=footprint.map(({progress:p,lateral:x})=>[p,x]);
    const shadow=outline.map(([p,x])=>[p+dz,x+dx]);
    const faces=[outline,shadow,...outline.map((a,i)=>[a,outline[(i+1)%outline.length],shadow[(i+1)%outline.length],shadow[i]])];
    for(let s=first;s<=last;s++){
      const xs=[];
      for(const face of faces)for(let i=0;i<face.length;i++){
        const [a,x]=face[i],[b,y]=face[(i+1)%face.length];
        if(s*256>=Math.min(a,b)&&s*256<Math.max(a,b))xs.push(x+(y-x)*(s*256-a)/(b-a));
      }
      if(xs.length)rows[s-first].push([Math.min(...xs),Math.max(...xs)]);
    }
  }
  return {first,rows:rows.map(row=>{
    const cover=[];
    for(const interval of row.sort((a,b)=>a[0]-b[0])){
      const prior=cover.at(-1);
      if(prior&&interval[0]<=prior[1])prior[1]=Math.max(prior[1],interval[1]);
      else cover.push(interval);
    }
    return cover;
  })};
}

export function drawPlazaShade(scene,data,surface) {
  const shade=data.plazaShade;
  if(!shade)return;
  const route=data.routeSet.variants[0];
  for(let i=Math.max(0,Math.floor(scene.cameraProgress/256)-shade.first);i<shade.rows.length-1&&i+shade.first<scene.cameraProgress/256+32;i++){
    const start=(i+shade.first)*256, near=Math.max(scene.cameraProgress+36,start), far=start+256;
    if(near>=far)continue;
    for(const [l,r] of shade.rows[i]){
      const next=shade.rows[i+1].find(([a,b])=>b>l&&a<r)??[l,r];
      const t=(near-start)/256;
      const at=(p,x)=>scene.architecture(p,x*256,22*256,route);
      const points=[at(far,next[0]),at(far,next[1]),at(near,r+(next[1]-r)*t),at(near,l+(next[0]-l)*t)];
      if(points.every(Boolean))surface(points,[.08,.105,.16,.23]);
    }
  }
}

// The north arm is background traffic beyond the pedestrian event corridor.
// Cab progress follows the measured avenue as its centre moves toward W 45th.
export function avenueCabs(data,kit,tick,camera) {
  const avenue=data.timesNorthAvenue;
  if(!avenue||!kit?.cabs||camera/256<avenue.first-32||camera/256>avenue.last)return [];
  const result=[], span=avenue.last-avenue.first-7;
  for(let i=0;i<6;i++){
    const sample=avenue.first+(i*7.43+tick*(.023+i%2*.005))%span;
    const j=Math.floor(sample-avenue.first),fraction=sample%1;
    const a=avenue.centers[j],b=avenue.centers[j+1];
    if(a==null||b==null)continue;
    const x=a+(b-a)*fraction+[190,-180,0][i%3];
    const shape=kit.cabs[i%kit.cabs.length];
    result.push({...shape,progress:Math.round(sample*256),lateral:x*256,height:22*256,
      roadRoute:data.routeSet.variants[0],contactShadow:true,kind:'avenue-cab'});
  }
  return result;
}

const screenAspect={
  'marriott-screen':4.1,'ae-broadway-led':2.07,'morgan-main-screen':2.66,
  '1500-south-led':3.06,'1530-old-navy-screen':1.05,'1530-mcd-led':1.93,
  '1557-broadway-led':2.86,'imiller-corner-led':2.01,
};

export function billboardUV(material,uvs,image,tick){
  if(material==='marriott-lower-screen'){
    const scroll=(tick%4500)/4500;
    return uvs.map(([u,v])=>[u+scroll,v]);
  }
  const target=screenAspect[material];
  if(!target)return uvs;
  const source=image.width/image.height;
  const sx=Math.min(1,target/source),sy=Math.min(1,source/target);
  return uvs.map(([u,v])=>[(1-sx)*.5+u*sx,(1-sy)*.5+v*sy]);
}

export function theatreRibbon(renderer){
  const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=64;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#101720';ctx.fillRect(0,0,canvas.width,canvas.height);
  const listings=[['VELVET HOUR','MUSICAL  /  8 PM'],['CRIMSON FOLD','DANCE  /  7 PM'],
    ['LUNAR RIDGE','PREMIERE  /  9 PM'],['NIGHT RELAY','LATE SHOW  /  10 PM']];
  listings.forEach(([name,time],i)=>{
    const x=i*512+12;
    ctx.fillStyle='#ff7150';ctx.fillRect(x,18,5,28);
    ctx.fillStyle='#fff1db';ctx.font='bold 27px sans-serif';ctx.fillText(name,x+20,42);
    ctx.fillStyle='#e4b599';ctx.font='18px sans-serif';ctx.fillText(time,x+259,40);
  });
  const texture=renderer.texture(canvas);
  renderer.setTextureDetail(texture,0,true);
  renderer.gl.texParameteri(renderer.gl.TEXTURE_2D,renderer.gl.TEXTURE_WRAP_S,renderer.gl.REPEAT);
  return {texture,width:canvas.width,height:canvas.height};
}
