// The Akiba street guide gives the order of the districts. Stations are
// fitted to the race's condensed blocks between Manseibashi and Suehirocho.
// Side, street parcel, storeys, podium lettering, blade, enamel, ink, poster.
export const electricFronts=[
  [-1,753.5,8,'EDION','エディオン','#163d88','#ffe063','media'],
  [ 1,757.6,5,'オノデン','オノデン','#f6e2ba','#d33327','electronics'],
  [-1,761.7,7,'LAOX','ラオックス','#f9f4e5','#da251e','media'],
  [ 1,764.8,10,'秋葉原ラジオ会館','ラジオ会館','#ffcd27','#a1251b','hobby'],
  [-1,770.2,8,'Sofmap','ソフマップ','#1154ac','#ffffff','mall-screens'],
  [ 1,775.1,7,'GiGO','ゲーム','#0878bb','#f6ecdc','hobby'],
  [ 1,783.9,4,'秋葉原ラジオセンター','電子部品','#f0e6d3','#a0271e','electronics'],
  [-1,786.5,6,'ツクモ','パソコン','#148866','#fff9e7','electronics'],
  [-1,790.6,8,'Sofmap','ソフマップ','#135da6','#ffffff','media'],
  [ 1,791.0,8,'ビックカメラ','ビックカメラ','#c91321','#fff6db','electronics'],
  [ 1,805.1,8,'animate','アニメイト','#0076a7','#ffe44f','hobby'],
  [-1,807.4,9,'AKIBA','アキバ','#27293c','#ffbf3b','mall-screens'],
  [ 1,818.1,8,'ドン・キホーテ','ドンキ','#222129','#ffda21','sign-stack']
];
const white=[1,1,1,1],cool=[.77,.82,.91,1],steel=[.26,.29,.34,1];
const rect=(a,b,c,d)=>[[a,b],[c,b],[c,d],[a,d]];
const crops={
  electronics:[.16,.27,.85,.44],media:[.15,.22,.85,.56],hobby:[.16,.21,.80,.58],
  'mall-screens':[.15,.38,.91,.61],'sign-stack':[.14,.04,.85,.30]
};
export function fitElectricFronts(lots){
  for(const [id,[sign,s,floors]] of electricFronts.entries()){
    const lot=lots.find(l=>l.sign===sign&&l.edge<1250&&Math.abs(l.start-s)<.15);
    if(!lot)continue;
    const stepped=id===3||id===8||id===11;
    const base={base:0,top:floors,from:0,to:1,setback:0,depth:1,roof:'flat'};
    const volumes=stepped?[{...base,top:floors-1},{...base,base:floors-1,from:.1,to:.89,setback:.13}]:[base];
    lot.model={...lot.model,electric:id,volumes,wall:id%3?'showa-tile':'wired-glass',
      shop:[3,5,10,12].includes(id)?'media-store':'component-shop'};
  }
}

function canvasTexture(renderer,w,h,paint){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  paint(canvas.getContext('2d'));
  const texture=renderer.texture(canvas);
  renderer.setTextureDetail(texture,0,true);renderer.perspectiveTextures.add(texture);
  return {texture};
}
function label(g,name,x,y,w,h,bg,ink,size){
  g.fillStyle=bg;g.fillRect(x,y,w,h);
  g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';
  g.font='900 '+size+'px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif';
  g.fillText(name,x+w/2,y+h*.525,w*.91);
}
export function districtMaterials(renderer){
  const images={};
  for(const [i,[,,floors,name,blade,enamel,ink]] of electricFronts.entries()){
    images['electric-'+i]=canvasTexture(renderer,512,768,g=>{
      // One sheet per tenant: a roof box, a projecting blade and a directory.
      label(g,name,0,0,512,119,enamel,ink,85);
      const dark=i%2?'#262830':'#253346';
      g.fillStyle='#393d40';g.fillRect(0,119,512,649);
      g.fillStyle=enamel;g.fillRect(4,124,124,640);
      const letters=[...blade],dy=570/letters.length;
      letters.forEach((ch,k)=>label(g,ch,8,130+k*dy,116,dy+1,enamel,ink,Math.min(dy,106)));
      label(g,'AKIBA',8,702,116,58,ink,enamel,30);
      const words=['AUDIO   音響','PC   パソコン','GAMES   ゲーム','CAMERA   カメラ','HOBBY   模型','PARTS   部品'];
      for(let j=0;j<4;j++){
        const y=124+88*j;
        label(g,Math.min(floors,5)-j+'F',136,y,69,84,enamel,ink,40);
        label(g,words[(i+j)%words.length],206,y,306,84,j%2?'#eae8dc':dark,j%2?dark:'#ece9d9',37);
      }
      label(g,'秋葉原',137,478,375,100,dark,'#fbf6ed',68);
      label(g,name,137,578,375,115,enamel,ink,78);
      label(g,'電 気 街   •   AKIHABARA',137,693,375,75,dark,'#efeee6',28);
      for(let y=0;y<768;y+=4){g.fillStyle='#17203213';g.fillRect(0,y,512,1);}
    });
  }
  images['hachiko-gate']=canvasTexture(renderer,1024,192,g=>{
    const paper='#f7f6ec',ink='#22272a',green='#20874b';
    label(g,'JR',0,0,162,192,paper,green,125);
    label(g,'渋谷駅',162,0,426,115,paper,ink,102);
    label(g,'Shibuya Station',162,115,426,77,paper,ink,48);
    label(g,'ハチ公口',588,0,436,115,green,paper,82);
    label(g,'Hachiko Exit',588,115,436,77,green,paper,47);
    g.fillStyle=green;g.fillRect(0,182,1024,10);
  });
  images['station-crown']=canvasTexture(renderer,1024,256,g=>{
    label(g,'SHIBUYA  SKY',0,0,1024,128,'#233745','#fff8e6',102);
    label(g,'MAGNET  by  SHIBUYA109',0,128,1024,128,'#211f26','#fff9ef',88);
  });
  images['city-glass']=canvasTexture(renderer,512,1024,g=>{
    const grad=g.createLinearGradient(0,0,240,1024);
    grad.addColorStop(0,'#9bb5c5');grad.addColorStop(.42,'#ecd1bc');grad.addColorStop(.56,'#526d83');grad.addColorStop(1,'#303e50');
    g.fillStyle=grad;g.fillRect(0,0,512,1024);
    for(let j=0;j<32;j++)for(let i=0;i<24;i++){
      const x=i*512/24,y=j*32;
      g.fillStyle=(j*11+i*17)%29<3?'#ffedcd72':i%7<4?'#11314753':'#37618066';
      g.fillRect(x,y,22,32);g.fillStyle='#263743a6';g.fillRect(x,y+26,22,6);g.fillRect(x,y,2,32);
      g.fillStyle='#e6e8dc99';g.fillRect(x+2,y,1,32);g.fillRect(x,y,22,1);
    }
  });
  return images;
}

export function drawElectricStore(lot,near,project,paint,low,top){
  const {model,start,end,edge,sign}=lot,id=model.electric;
  const [,,,,,,,art]=electricFronts[id],skin='electric-'+id;
  const p=(u,d,y)=>project(start+(end-start)*u,sign*(edge-d),y);
  const face=(l,r,d,base,high,texture,box,tint=white)=>{
    const a=Math.max(l,(near-start)/(end-start));
    if(a>=r)return;
    const [x,y,z,w]=box;
    const u=t=>x+(z-x)*(sign<0?(t-l)/(r-l):(r-t)/(r-l));
    paint([p(a,d,high),p(r,d,high),p(r,d,base),p(a,d,base)],tint,texture,rect(u(a),y,u(r),w));
  };
  const endFace=(u,l,r,base,high,texture,box,tint=white)=>{
    if(start+(end-start)*u<near)return;
    if(sign>0)[l,r]=[r,l];
    paint([p(u,l,high),p(u,r,high),p(u,r,base),p(u,l,base)],tint,texture,rect(...box));
  };
  const roof=[.003,.002,.997,.152],blade=[.01,.164,.247,.99],directory=[.269,.163,.994,.614];
  const whole=[0,0,1,1],mid=low+(top-low)*.51;
  const band=Math.min(183,(end-start)*50);
  face(0,1,15,top-band,top,skin,roof);
  face(.02,.98,13,mid,top-band-5,art,crops[art]);
  if(id%3===0)face(.02,.98,13,low+84,mid-7,skin,directory,cool);
  else if(id%3===1)face(.54,.975,13,low+84,mid-7,skin,directory,cool);
  face(0,1,16,low-10,low+84,skin,roof);
  const dark=id===3?white:cool;
  endFace(0,-model.depth*.96,0,top-151,top,skin,roof,white);
  endFace(0,-model.depth*.96,0,mid,top-155,art,crops[art],dark);
  if(id===3||id===9||id===10)endFace(0,-model.depth*.96,0,low+4,mid-4,skin,directory,cool);
  else endFace(0,-model.depth*.94,-model.depth*.57,low+4,mid-4,skin,directory,cool);
  // Metal brackets, printed blade and a cap projecting beyond the main wall.
  const high=top-(id%2?198:40),base=Math.max(low+89,high-795);
  endFace(.055,18,155,base,high,skin,blade);
  face(.055,.095,155,base,high,null,whole,steel);
  for(const h of [base+20,high-20])endFace(.055,0,19,h-9,h,null,whole,steel);
  if(id===1||id===3||id===4||id===9||id===12){
    const cap=top+204;
    for(const d of [-65,-model.depth*.82])endFace(.07,d-10,d+10,top,cap,null,whole,steel);
    endFace(.07,-model.depth*.94,-12,top+32,cap,skin,roof);
    face(.07,.87,-12,top+32,cap,skin,roof,cool);
  }
}

// A second row of large station buildings behind the smaller street parcels.
// The station-side tower has a chamfered corner, observation level and rail.
export function drawStationTowers(near,limit,project,paint){
  const tower=(s,x,width,depth,base,top,sky)=>{
    if(s>limit||s+depth<near)return;
    const plan=[[x,s+.7],[x+274,s],[x+width,s],[x+width,s+depth],[x,s+depth]];
    for(const i of [0,1,4]){
      const [a,p]=plan[i],[b,q]=plan[(i+1)%plan.length];
      if(Math.min(p,q)<near)continue;
      const wall=(y,h,c,id,v0=0,v1=1)=>paint([project(p,a,h),project(q,b,h),project(q,b,y),project(p,a,y)],c,id,rect(0,v0,i===0?.17:1,v1));
      wall(base,top, i===1?white:i===4?cool:[1.18,1.12,1,1],'city-glass');
      wall(top,top+49,steel);
      for(const y of [base+650,top-207])wall(y,y+33,rim);
      if(sky&&i===1)wall(top+49,top+279,white,'station-crown',0,.49);
      if(base)wall(0,base,steel,'wired-glass',0,3);
    }
  };
  const rim=[.77,.79,.8,1];
  tower(89,2740,2920,10,0,12020,true);
  tower(787,3520,1660,6,0,7660,false);
  tower(801,3440,2320,17,740,5220,false);
}
