import {edoRiverAt} from './edo-rivers.js?v=edo-rivers12b';
import {edoParkingEntranceAt} from './edo-parking.js?v=city-feedback28';
import {edoRoadHalfWidth,edoSidewalkOuter} from './edo-road-profile.js?v=city-feedback28';
import {flagUV} from './edo-district-signs.js';

export const edoFixtureArt=['bus-stop','cycle-rack','post-box','park-bench'];

// Keep curb ramps, the mouths of side roads, bridge piers and the Lawson
// parking entrance clear. One station along the road is 4.8768 metres.
function hasOpening(s,side){
  return edoRiverAt(s)||edoParkingEntranceAt(s,side,.18)||s>197&&s<232||s>728&&s<760||s>89.5&&s<102||s>416&&s<424||Math.abs(s-782)<1.7||
    Math.abs(s-1445)<1.7||Math.abs(s-790)<1.3||Math.abs(s-1110)<1.6||
    Math.abs(s-1420)<1.4||side<0&&s>=1883&&s<=1908;
}
const fixtures=[];
function place(s,side,kind){
  if(!hasOpening(s,side)) fixtures.push({s,side,kind});
}
// A stop at each side of selected blocks. Opposing stops are staggered.
// A shelter sits only on the roomier urban avenues.
for(const [s,covered] of [[64,true],[153,false],[268,false],[382,true],[489,false],
  [646,true],[775,true],[881,false],[1009,true],[1100,false],[1246,false],
  [1357,true],[1516,false],[1645,false],[1818,false],[1934,false],[2080,false],[2420,false],[2670,false],[2897,false]]){
  place(s,-1,covered?'shelter':'stop');
  place(s+6,1,covered?'shelter':'stop');
}
for(const [s,side] of [[54,-1],[86,1],[122,-1],[148,1],[211,-1],[358,1],[525,1],
  [636,-1],[669,1],[713,-1],[754,-1],[785,1],[814,-1],[837,1],[882,1],[925,-1],
  [1022,1],[1061,-1],[1105,1],[1311,-1],[1397,-1],[1450,1],[1510,-1]]){
  place(s,side,'cycle-rack');
}
for(const [s,side] of [[83,-1],[128,1],[204,-1],[256,1],[410,1],[461,-1],[557,1],
  [686,1],[758,-1],[825,1],[862,-1],[915,1],[997,1],[1057,-1],[1118,1],
  [1209,-1],[1272,1],[1326,-1],[1481,1],[1560,-1],[1750,1],[1888,1]]){
  place(s,side,'vendor');
}
for(const [s,side] of [[89,1],[193,-1],[339,1],[413,-1],[551,-1],[731,-1],
  [802,1],[968,-1],[1096,1],[1162,-1],[1284,1],[1475,-1],[1665,1],[1928,-1]]){
  place(s,side,'post-box');
}
for(const [s,side] of [[131,-1],[300,1],[396,1],[431,-1],[438,-1],[535,-1],
  [1090,1],[1137,-1],[1304,1],[1340,1],[1372,1],[1401,1],[1435,1],[1530,-1],[1704,1],[2580,-1],[2750,-1],[2865,-1],[2897,-1]]){
  place(s,side,'park-bench');
}
for(const [s,side] of [[147,1],[230,-1],[393,1],[597,-1],[721,1],[851,-1],
  [986,1],[1077,-1],[1298,1],[1464,-1],[1614,1],[1785,-1]]){
  place(s,side,'sign');
}
const reserved=fixtures.slice();
const stops=reserved.filter(site=>site.kind==='stop'||site.kind==='shelter');
for(const side of [-1,1]){
  for(let s=50+(side>0?4:0),n=0;s<2930;n++){
    const rural=s>=1548;
    if(!reserved.some(site=>site.side===side&&Math.abs(site.s-s)<2))
      place(s,side,'lamp');
    s+=(rural?18:9)+(n*7+(side>0?2:5))%5;
  }
}
fixtures.sort((a,b)=>a.s-b.s);
// Each entrance cuts the rail into short sections. Precompute these gaps
// since neither the curb nor the boarding area moves during the race.
const guardSections=[];
for(let k=0;k*7<1548;k++)for(const side of [-1,1]){
  const start=k*7+(side<0?0:2.7);
  if(edoRoadHalfWidth(start)<340||side>0&&start>=1290&&start<=1440||
     hasOpening(start-1,side)||hasOpening(start+3,side)||
     stops.some(stop=>stop.side===side&&Math.abs(stop.s-start)<2.8))continue;
  for(let j=0;j<3;j++){
    const a=start+j*.55,b=a+.55;
    if(!hasOpening(a,side))guardSections.push({s:a,end:b,side});
  }
}
guardSections.sort((a,b)=>a.s-b.s);
function firstAt(list,s){
  let low=0,high=list.length;
  while(low<high){
    const middle=(low+high)>>1;
    if(list[middle].s<s)low=middle+1;
    else high=middle;
  }
  return low;
}
export function edoFixtureAtKerb(s,side,margin=1.5){
  for(let i=firstAt(fixtures,s-margin);i<fixtures.length&&fixtures[i].s<=s+margin;i++){
    if(fixtures[i].side===side)return true;
  }
  return false;
}

export function loadEdoFurnitureMaterials(renderer){
  const make=(width,height,paint)=>{
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    paint(canvas.getContext('2d'));
    const texture=renderer.texture(canvas);renderer.setTextureDetail(texture,0,true);
    renderer.perspectiveTextures.add(texture);
    return {texture};
  };
  const rail=make(256,96,g=>{
    // Tokyo metropolitan pedestrian guardpipe, with the ginkgo welded
    // into the two horizontal tubes. Transparent openings show the street.
    const line=(segments,width)=>{
      for(const [offset,ink,weight] of [[1.4,'#454e4b',1],[0,'#adb6ac',.84],[-.65,'#d7dbce',.35]]){
        g.beginPath();g.lineCap='round';g.lineJoin='round';g.lineWidth=width*weight;g.strokeStyle=ink;
        for(const [k,x,y,a,b,c,d] of segments){
          if(k==='M')g.moveTo(x,y+offset);
          if(k==='L')g.lineTo(x,y+offset);
          if(k==='C')g.bezierCurveTo(x,y+offset,a,b+offset,c,d+offset);
        }
        g.stroke();
      }
    };
    for(const y of [10,65])line([['M',0,y],['L',256,y]],5);
    for(const x of [4,252])line([['M',x,92],['L',x,6]],8);
    for(const x of [65,189]){
      line([['M',x,64],['L',x,54],['C',x-5,42,x-28,37,x-33,27],
        ['C',x-22,19,x-11,21,x,30],['C',x+11,21,x+22,19,x+33,27],
        ['C',x+28,37,x+5,42,x,54]],3.8);
    }
  });
  const contact=make(32,32,g=>{
    const gradient=g.createRadialGradient(16,16,1,16,16,15);
    gradient.addColorStop(0,'rgba(28,31,28,.52)');
    gradient.addColorStop(.6,'rgba(28,31,28,.26)');
    gradient.addColorStop(1,'rgba(28,31,28,0)');
    g.fillStyle=gradient;g.fillRect(0,0,32,32);
  });
  const asphalt=make(128,128,g=>{
    const grain=g.createImageData(128,128);
    let seed=1409;
    for(let i=0;i<grain.data.length;i+=4){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const tone=91+(seed>>>28)-8;
      grain.data[i]=tone;grain.data[i+1]=tone;
      grain.data[i+2]=tone+2;grain.data[i+3]=255;
    }
    g.putImageData(grain,0,0);
  });
  const gl=renderer.gl;
  gl.bindTexture(gl.TEXTURE_2D,asphalt.texture);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
  return {'guardpipe':rail,'fixture-contact':contact,'forecourt-asphalt':asphalt};
}

const white=[1,1,1,1],shaft=[.49,.53,.53,1],rim=[.70,.73,.72,1],dark=[.26,.30,.30,1];
const enamel=[.24,.32,.30,1],fascia=[.53,.57,.53,1],roof=[.78,.80,.75,1],lens=[.87,.88,.82,1];
const heights={'cycle-rack':58,'park-bench':46,'post-box':73,'vendor':98,'sign':235};
const widths={'cycle-rack':42,'park-bench':36,'post-box':20,'vendor':30};
const halfWidths={'cycle-rack':40,'park-bench':32,'post-box':26,'vendor':35,'sign':102};
function fixturePlacement({s,side,kind}){
  const edge=edoRoadHalfWidth(s),outer=edoSidewalkOuter(s,side);
  const atKerb=kind==='lamp'||kind==='shelter'||kind==='stop';
  const half=halfWidths[kind]??0;
  const onVerge=!atKerb&&2*half+10>outer-edge;
  const setback=kind==='sign'?80:54;
  const inside=Math.max(edge+half+6,Math.min(outer-half-4,outer-setback));
  const x=side*(atKerb?edge+23:onVerge?outer+half+10:inside);
  return {x,base:s>=84&&s<120?0:onVerge?8:16};
}
const guardLateral=(s,side)=>side*(edoRoadHalfWidth(s)+11);

export function edoFurnitureContacts(roadRoute){
  const footprint=(fixture,s,x,base,halfWidth,halfLength)=>({fixture,roadRoute,
    progress:Math.round(s*256),lateral:Math.round(x*256),height:base*256,halfWidth,halfLength});
  const contacts=fixtures.flatMap(site=>{
    const {s,side,kind}=site,{x,base}=fixturePlacement(site);
    const half=kind==='lamp'?7:widths[kind]??10;
    const size=half>10?24:7;
    const objects=[footprint(kind,s,x,base,half,size)];
    if(kind==='shelter')for(const dz of [-85,85])
      objects.push(footprint(kind,s+.79+dz/256,x+side*75,base,4,4));
    return objects;
  });
  for(const {s,end,side} of guardSections){
    const center=(s+end)/2;
    contacts.push(footprint('guardpipe',center,guardLateral(center,side),s>=84&&s<120?0:16,
      5,Math.round((end-s)*128)));
  }
  return contacts;
}

// The shop at station 1900 looks back down the approach. A car entering
// from the street crosses the dropped curb into the transverse aisle, then
// turns towards the storefront. Wheel stops protect its raised front walk.
export function drawLawsonParking(near,limit,project,paint){
  if(near>=1900||limit<=1895)return;
  const asphalt='forecourt-asphalt',paintWhite=[.87,.87,.81,1],concrete=[.73,.72,.67,1];
  const uv=(s,x)=>[x/128,(s-1895)*2];
  function strip(a,b,left,right,y,color,skin=null,layer=2){
    const start=Math.max(a,near),end=Math.min(b,limit);
    if(end<=start)return;
    paint([project(start,left,y),project(start,right,y),project(end,right,y),
      project(end,left,y)],color,skin,skin?[uv(start,left),uv(start,right),uv(end,right),uv(end,left)]:null,layer);
  }
  // Keep the surface on the road grade in each station. A single long
  // rectangle would bridge undulations and bury or float the markings.
  for(let s=1895;s<1900;s++){
    strip(s,s+1,-2820,-880,9,white,asphalt);
    if(s!==1896&&s!==1897)continue;
    const a=Math.max(near,s),b=Math.min(limit,s+1);
    if(b<=a)continue;
    const p=(z,x,h)=>project(z,-x,h);
    const kerb=edoRoadHalfWidth((a+b)/2);
    const crossSection=[[kerb,0],[kerb+45,2],[kerb+153,7],[880,9]];
    for(let i=1;i<crossSection.length;i++){
      const [left,lo]=crossSection[i-1],[right,hi]=crossSection[i];
      paint([p(a,left,lo),p(a,right,hi),p(b,right,hi),p(b,left,lo)],white,asphalt,
        [uv(a,-left),uv(a,-right),uv(b,-right),uv(b,-left)],2);
    }
  }
  // Nine regular 2.7 m bays and a wider end bay. The gap outside their
  // open ends is the driving aisle used by the entry above.
  const lines=[-2610,-2468,-2326,-2184,-2042,-1900,-1758,-1616,-1474,-1332,-1116];
  const rear=1898.54,nose=1899.62;
  for(const x of lines)strip(rear,nose,x-2.8,x+2.8,10,paintWhite,null,4);
  strip(nose-.023,nose,lines[0],lines.at(-1),10,paintWhite,null,4);
  // A raised pedestrian strip runs between the nose of each stall and the
  // door. There is no kerb or fence across the drive aisle on the right.
  strip(1899.70,1900,-2780,-880,15,concrete);
  if(1899.70>=near&&1899.70<=limit){
    const s=1899.70;
    paint([project(s,-2780,15),project(s,-880,15),project(s,-880,9),
      project(s,-2780,9)],[.52,.52,.48,1]);
  }
  if(near>1858&&near<1899.47&&limit>1899.42){
    const z=1899.42,front=Math.max(z,near),back=z+.043;
    if(front>=back)return;
    for(let i=1;i<lines.length;i++){
      const mid=(lines[i-1]+lines[i])/2;
      for(const x of [mid-36,mid+36]){
        strip(front,back,x-16,x+16,17,concrete,null,3);
        if(z<near)continue;
        const pts=(a,b,y)=>[project(z,a,y),project(z,b,y)];
        paint([...pts(x-16,x+16,17),...pts(x+18,x-18,9)],[.52,.52,.47,1],null,null,3);
      }
    }
  }
}

export function drawEdoFurniture(near,limit,project,paint,sprite,viewportWidth){
  const far=Math.min(limit,near+52);
  function slab(s,x,z0,z1,x0,x1,top,bottom,face,side,cap){
    // A horizontal cover has a visible front lip and soffit from the road.
    const y0=bottom,y1=top,a=s+z0/256,b=s+z1/256;
    if(a<near)return;
    const l=x+x0,r=x+x1,inner=Math.abs(l)<Math.abs(r)?l:r;
    paint([project(a,l,y1),project(a,r,y1),project(a,r,y0),project(a,l,y0)],face);
    paint([project(a,inner,y1),project(b,inner,y1),project(b,inner,y0),project(a,inner,y0)],side);
    const y=top>150?y0:y1;
    paint([project(a,l,y),project(a,r,y),project(b,r,y),project(b,l,y)],cap);
  }
  function drawLamp(s,x,side,base){
    const h=edoRoadHalfWidth(s)>360?383:317;
    const planar=(xy,color)=>paint(xy.map(([dx,dy])=>project(s,x+side*dx,base+dy)),color);
    planar([[-6,0],[0,0],[0,h],[-3.8,h]],shaft);
    planar([[0,0],[6,0],[3.8,h],[0,h]],rim);
    planar([[-7,0],[7,0],[6.5,23],[-6.5,23]],dark);
    planar([[-6,h-32],[-1,h-25],[-60,h+13],[-67,h+13]],shaft);
    planar([[-1,h-25],[2,h-22],[-59,h+16],[-65,h+14]],rim);
    slab(s,x, -6,6,side<0?56:-108,side<0?108:-56,base+h+15,base+h+8,shaft,dark,lens);
    // Chuo-dori's festival flags hang from the pavement side of the
    // street lights. Leave the rail crossing and the river bridge open.
    if(s>=752&&s<924&&Math.abs(s-782)>2){
      const y=base+h-84,tip=x+side*53;
      planar([[0,h-82],[56,h-82],[56,h-85],[0,h-85]],shaft);
      const left=Math.min(x+side*7,tip),right=Math.max(x+side*7,tip);
      const flag=flagUV((Math.floor(s/18)+Number(side>0))%3);
      paint([project(s,left,y),project(s,right,y),project(s+.012,right,y-67),
        project(s+.012,left,y-64)],white,'akiba-flags',flag,1);
    }
  }
  function drawStop(s,x,side,base,covered){
    sprite('bus-stop',s,x,135,base);
    if(!covered)return;
    const centre=x+side*39,roofHeight=base+138;
    // Columns along the back leave the boarding edge open. The roof is
    // 4.2 m along the sidewalk and 1.6 m deep, with a bench underneath.
    for(const dz of [-85,85]){
      const z=s+.79+dz/256,back=centre+side*36;
      slab(z,back,-4,4,-3.6,3.6,roofHeight,base,enamel,dark,fascia);
    }
    slab(s+.79,centre,-110,110,-43,43,roofHeight+8,roofHeight,fascia,enamel,roof);
    sprite('park-bench',s+.81,centre+side*6,46,base);
  }
  function contact(s,x,rx,rz,y){
    if(s-rz/256<near)return;
    paint([project(s-rz/256,x-rx,y),project(s-rz/256,x+rx,y),
      project(s+rz/256,x+rx,y),project(s+rz/256,x-rx,y)],white,'fixture-contact',null,2);
  }
  for(let i=firstAt(fixtures,near);i<fixtures.length&&fixtures[i].s<far;i++){
    const site=fixtures[i],{s,side,kind}=site,{x,base}=fixturePlacement(site);
    const foot=project(s,x,0);
    if(!foot||foot.x<-.28*viewportWidth||foot.x>1.28*viewportWidth)continue;
    if(kind==='lamp')drawLamp(s,x,side,base);
    else if(kind==='shelter'||kind==='stop')drawStop(s,x,side,base,kind==='shelter');
    else{
      if(widths[kind]&&s<near+24)contact(s,x,widths[kind]*1.25,widths[kind]*.72,base+1);
      sprite(kind,s,x,heights[kind],base);
    }
  }
  for(let i=firstAt(guardSections,near-.55);i<guardSections.length&&guardSections[i].s<far;i++){
    const {s,end:b,side}=guardSections[i],a=Math.max(s,near);
    if(a>=b)continue;
    const l=guardLateral(a,side),r=guardLateral(b,side);
    const base=s>=84&&s<120?0:16;
    paint([project(a,l,base+42),project(b,r,base+42),project(b,r,base),project(a,l,base)],white,'guardpipe');
  }
}
