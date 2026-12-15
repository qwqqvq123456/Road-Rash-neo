import {shuto,onShuto,shutoLift} from './edo-shuto.js?v=city35';
import {edoRivers,edoRiverAt} from './edo-rivers.js?v=edo-rivers12b';
import {edoRoadHalfWidth,edoRoadSection,edoSidewalkOuter} from './edo-road-profile.js?v=city-feedback28';
import {edoFixtureAtKerb} from './edo-street-furniture.js?v=city-feedback28';
import {edoPavementPlantBounds} from './edo-planting.js?v=city-feedback28';
export {NYC_PEDESTRIAN_SCALE as edoPedestrianScale} from './manhattan-pedestrians.js?v=edo-scramble3';
// A fictional point-to-point itinerary. Station spacing matches the PC motion core.
import {edoFinish as finishSample,lakeApproach} from './edo-lakeside.js?v=edo-lake15';
export const EDO_ID='EDO';
export const edoStops=[
  {id:'shibuya',name:'涩谷十字路口',sample:96},
  {id:'tower',name:'东京塔',sample:420},
  {id:'akihabara',name:'秋叶原电器街',sample:790},
  {id:'asakusa',name:'浅草寺 · 雷门',sample:1110},
  {id:'skytree',name:'东京晴空塔',sample:1420},
  {id:'lawson',name:'富士山 · 罗森',sample:1900},
  {id:'oishi',name:'河口湖 · 大石公园',sample:2910},
];
const landmarkApproaches={shibuya:9,tower:124,akihabara:19,asakusa:19,skytree:97,lawson:14,oishi:34};
export function edoPracticeStart(practice){
  if(practice==='shuto-entry')return shuto.first;
  if(practice==='shuto')return shuto.first+31;
  if(practice==='akiba-central')return 754;
  if(practice==='shibuya-skyline')return 79;
  if(practice==='shibuya-crossing')return 93.25;
  if(practice==='shibuya-cars')return 117;
  if(practice==='funatsu')return 2010;
  if(practice==='mori')return 298;
  if(practice==='tower-junction')return 406;
  if(practice==='office-street')return 517;
  if(practice==='station-street')return 607;
  if(practice==='akihabara-east')return 885;
  if(practice==='skytree-rail')return 1426;
  if(practice==='city-bends')return 516;
  if(practice==='foothill-bends')return 1622;
  const river=edoRivers.find(site=>site.id===practice);
  if(river)return river.first-5;
  const stop=edoStops.find(site=>site.id===practice);
  return stop?Math.max(50,stop.sample-landmarkApproaches[stop.id]):null;
}
const metresPerSample=4.8768;
export const edoKm=((finishSample-50)*metresPerSample/1000).toFixed(1);
export function edoDistrict(s){
  if(s<230)return '涩谷';
  if(s<360)return '六本木 · 麻布台';
  if(s<620)return '芝公园';
  if(s<945)return '秋叶原';
  if(s<1250)return '浅草';
  if(onShuto(s))return '首都高 6号 · 向岛线';
  if(s<1550)return '隅田川 · 押上';
  if(s>=2480)return '河口湖北岸';
  if(s>=1840)return '船津 · 河口湖';
  return '富士山麓';
}
export function edoStatus(progress){
  const s=progress/256,river=edoRiverAt(s)??edoRivers.find(site=>s<site.first&&s>=site.first-12);
  if(river){
    const distance=Math.ceil((river.first-s)*metresPerSample);
    return river.name+' ／ '+river.bridge+(distance>0?'　'+distance+' m':'');
  }
  const next=edoStops.find(point=>point.sample>s)??{sample:finishSample,name:'湖畔终点'};
  return edoDistrict(s)+' ／ '+next.name+'　'+Math.max(0,Math.round((next.sample-s)*metresPerSample))+' m';
}
// Give residential blocks, city bypasses and the mountain road different
// corner rhythms. The main crossings, bridges and landmark approaches
// have their own straight sections.
const bends=[
  [141,169,16],[175,206,-15],[234,292,-9],                  // Shibuya to Roppongi
  [455,521,6],[527,566,-18],[574,609,16],                  // Tokyo Tower sightline and office blocks
  [640,682,-14],[687,724,13],[821,868,-17],[906,951,15],   // Kanda and Akihabara
  [974,1025,-11],[1155,1205,-13],[1240,1290,12],           // Asakusa approaches
  [1455,1520,6],[1526,1568,-16],[1574,1614,16],           // Skytree sightline and foothill approach
  [1644,1688,-19],[1696,1738,18],[1745,1788,-16],[1795,1837,14],
  [1945,1989,-14],[2018,2062,16],[2069,2110,-15],[2142,2195,13],
  [2214,2254,-18],[2264,2314,17],[2344,2392,-15],[2400,2450,14],
  [2494,2544,-8],[2602,2653,10],[2696,2744,-9],[2804,2858,8], // North shore
];
function curvature(s){
  const turn=bends.find(([a,b])=>s>=a&&s<=b);
  return turn?Math.round(turn[2]*Math.sin(Math.PI*(s-turn[0])/(turn[1]-turn[0]))):0;
}
// Grade is encoded as a signed rise per 4.8768 m station. Crest and sag
// curves join smoothly, including the return to level beside the lake.
const gradePoints=[
  [0,0],[111,0],[146,225],[178,40],[196,-225],[225,-205],[258,120],[295,70],[340,70],
  [361,-155],[407,45],[447,45],[479,-150],[517,130],[546,310],[579,5],[610,-260],
  [654,175],[689,175],[731,25],[792,25],[829,275],[865,55],[905,-180],[942,45],
  [974,250],[1012,15],[1080,30],[1143,30],[1180,265],[1210,95],[1250,-125],[1310,0],
  [1450,0],[1490,260],[1538,-40],[1566,120],[1605,425],[1644,1050],[1677,420],
  [1708,-80],[1750,-595],[1784,40],[1825,470],[1860,0],[1920,0],
  [1970,355],[2025,-95],[2070,350],[2110,-310],[2150,180],[2192,780],
  [2232,240],[2268,-460],[2315,-185],[2370,240],[2420,350],[2480,0],
];
function edoElevations(count){
  let section=0;
  return Array.from({length:count+1},(_,s)=>{
    if(s>=lakeApproach)return 0;
    while(s>gradePoints[section+1][0])section++;
    const [start,low]=gradePoints[section],[end,high]=gradePoints[section+1];
    const t=(s-start)/(end-start);
    return Math.round(low+(high-low)*t*t*(3-2*t));
  });
}
export function drawEdoItinerary(canvas){
  const points=[];
  let x=0,y=0,heading=0;
  for(let s=50;s<=finishSample;s++){
    heading+=Math.atan(curvature(s)/256);
    x+=Math.cos(heading);y+=Math.sin(heading);points.push([x,y]);
  }
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  const left=Math.min(...xs),top=Math.min(...ys),dx=Math.max(...xs)-left,dy=Math.max(...ys)-top;
  const {width,height}=canvas,g=canvas.getContext('2d'),scale=Math.min((width-66)/dx,(height-56)/dy);
  const onMap=([u,v])=>[(width-dx*scale)/2+(u-left)*scale,(height-dy*scale)/2+(v-top)*scale];
  g.fillStyle='#15232b';g.fillRect(0,0,width,height);
  g.strokeStyle='#263842';g.lineWidth=1;g.beginPath();
  for(let i=0;i<width;i+=32){g.moveTo(i,0);g.lineTo(i,height);}
  for(let i=0;i<height;i+=32){g.moveTo(0,i);g.lineTo(width,i);}
  g.stroke();
  for(const river of edoRivers){
    const i=Math.round((river.first+river.last)/2)-50;
    const [x,y]=onMap(points[i]),next=onMap(points[i+1]);
    const tx=next[0]-x,ty=next[1]-y,span=19/Math.hypot(tx,ty);
    g.strokeStyle='#64b8d3';g.lineWidth=Math.max(4,(river.last-river.first)*scale);
    g.beginPath();g.moveTo(x-ty*span,y+tx*span);g.lineTo(x+ty*span,y-tx*span);g.stroke();
  }
  g.beginPath();points.forEach((p,i)=>{const [x,y]=onMap(p);if(i)g.lineTo(x,y);else g.moveTo(x,y);});
  g.strokeStyle='#d1ed71';g.lineWidth=5;g.lineJoin='round';g.stroke();
  g.textAlign='center';g.textBaseline='middle';g.font='bold 16px sans-serif';
  edoStops.forEach((site,i)=>{
    const [x,y]=onMap(points[site.sample-50]);
    g.beginPath();g.arc(x,y,12,0,2*Math.PI);g.fillStyle='#edf7da';g.fill();
    g.fillStyle='#14212b';g.fillText(i+1,x,y+.7);
  });
}
export function createEdoCourse(){
  const count=finishSample+120,fill=(n,val)=>Array(n).fill(val);
  const repeat=values=>Array.from({length:count},()=>values).flat();
  // Uniform metric stations also select the city curve response in every
  // player/NPC core. Without them Edo used the classic centrifugal impulse
  // despite its camera already following the street, pushing bikes a lane
  // sideways on a gentle bend. 4096 preserves the 4.8768 m station length.
  const route={choices:'0',edoTraffic:true,sampleCount:count,stationLengths:fill(count,4096),pairs:[],surface:[],
    widths:[],edges:fill(count*2,-1),sectionKinds:fill(count,0),collisionMasks:fill(count,3),
    sideHeights:fill(count*2,20),edgeShapeBaseline:fill(count*6,0),sideKeys:fill(count*2,192),
    terrainBaseline:fill(count*12,0),sectionData:repeat([0,2,45,0]),sectionKeys:fill(count,0),
    forks:[],segments:[0],trafficLaneNodeSpans:[[0,count,0]],trafficRoadNodeSpans:[[0,count,85000]]};
  const streetElevations=edoElevations(count);
  const roadElevations=streetElevations.map((y,i)=>y+shutoLift(i));
  route.streetElevations=streetElevations;
  route.roadElevations=roadElevations;
  route.skylineHeadings=[0];
  for(let s=0;s<count;s++){
    const {halfWidth}=edoRoadSection(s);
    if(onShuto(s)){
      // Native edge contact uses the same inside faces for bikes and fallen
      // riders. A non-negative edge byte disables the fractional verge offset.
      route.surface.push(-halfWidth,halfWidth,-shuto.edge,shuto.edge,0,0);
      route.edges[2*s]=route.edges[2*s+1]=0;
    }else route.surface.push(-halfWidth,halfWidth,-Math.round(edoSidewalkOuter(s,-1)),Math.round(edoSidewalkOuter(s,1)),0,0);
    // PC motion and fork calculations encode physical widths in 250-unit lanes.
    const width=Math.ceil(halfWidth*256/250);
    route.widths.push(width,width);
    const bend=curvature(s);
    route.pairs.push(bend,roadElevations[s+1]-roadElevations[s]);
    route.skylineHeadings.push(route.skylineHeadings[s]+Math.atan(bend/256));
  }
  return {id:EDO_ID,finishSample,metresPerSample,lengthMetres:(finishSample-50)*metresPerSample,
    roadElevations,landmarks:edoStops,rivers:edoRivers,bridges:[],routeSet:{id:EDO_ID,variants:[route]}};
}
export function edoLootSites(data){
  const roadRoute=data.routeSet.variants[0];
  return edoStops.filter(site=>site.id!=='oishi').map(({sample},i)=>({roadRoute,progress:(sample+7)*256,
    lateral:(i%2?125:-125)*256,size:['small','medium','large'][i%3],special:i===5}));
}

export function edoWalkOffset(station,fraction,side){
  const kerb=edoRoadHalfWidth(station);
  return Math.round(kerb+(edoSidewalkOuter(station,side)-kerb)*fraction);
}
export function edoResidentCast(catalog){
  return Object.values(catalog).map(model=>{
    const f=model.nycFrames;
    const streetActions=[f[0],f[1],f[0],f[1],f[2],f[3],f[2],f[3],f[8],f[4],f[9],f[5]];
    return {...model,nycFrames:[f[10]],streetActions,
      profile:{...model,profileStride:4,nycFrames:[f[6],f[11],f[7],f[11],f[12]],streetActions}};
  });
}
// Each pavement has its own stream. Distances are in 4.8768 m road samples.
// Gaps at the scramble and Akabanebashi correspond to actual side streets;
// the dedicated scramble population fills its five crossings and waiting pads.
const pavementBlocks=[
  [48,91,'station'],[102.5,156,'station'],[156,230,'office'],
  [230,364,'neighbourhood'],[364,417.45,'office'],[422.55,548,'office'],
  [548,619,'neighbourhood'],[619,744,'office'],[744,861,'station'],
  [861,959,'office'],[959,1150,'arcade'],[1150,1250,'neighbourhood'],
  [1250,1375,'river'],[1375,1460,'station'],[1460,1550,'office'],
  [1550,1610,'village'],[1610,1835,'foothills'],[1835,1950,'village'],
  [1950,2190,'village'],[2190,2490,'foothills'],[2490,2820,'foothills'],[2820,2930,'village'],
];
const footTraffic={
  // Average distance between groups on ONE pavement, maximum party and
  // share of adults drawing from the briefcase/commuter backpack cast.
  station:{pitch:3.45,party:4,commuters:.67},office:{pitch:4.05,party:3,commuters:.74},
  arcade:{pitch:3.75,party:4,commuters:.49},neighbourhood:{pitch:5.25,party:3,commuters:.55},
  river:{pitch:5.65,party:3,commuters:.48},village:{pitch:6.3,party:2,commuters:.33},
  foothills:{pitch:9.7,party:2,commuters:.16},
};

function walkLine(station,side,lane){
  const kerb=edoRoadHalfWidth(station),width=edoSidewalkOuter(station,side)-kerb;
  // QFRONT's curved prow encroaches closest to the western kerb. The
  // narrow passage beyond the scramble is single-file, outside the wall.
  if(station>=102&&station<116.5)return side*(kerb+(side<0?31:84)+lane*5);
  if(width<165||station>=1883&&station<=1915)return side*(kerb+24+lane*8);
  // Tree beds sit near the kerb, with vending machines, entrance racks and
  // flower pots at the outer edge. Put both streams in the walking corridor.
  const inside=Math.min(103,width*.44),outside=Math.max(inside,width-85);
  return side*(kerb+inside+(outside-inside)*lane);
}

// The foothill sidewalk is only 1.7 m wide. Give a party one continuous
// stretch between lamp posts and bus stops, including room for its last walker.
function clearFoothillPath(start,end,side){
  let first=start,best=[start,start];
  const blocked=edoPavementPlantBounds(start-.08,end+.08,side)
    .filter(plant=>plant.inner-edoRoadHalfWidth((plant.first+plant.last)/2)<48)
    .map(plant=>[plant.first-.08,plant.last+.08]);
  for(let s=Math.ceil(start-.7);s<=end+.7;s++){
    if(edoFixtureAtKerb(s,side,.01))blocked.push([s-.7,s+.7]);
  }
  for(const [a,b] of blocked.sort((x,y)=>x[0]-y[0])){
    const limit=Math.max(first,Math.min(end,a));
    if(limit-first>best[1]-best[0])best=[first,limit];
    first=Math.max(first,b);
  }
  return end-first>best[1]-best[0]?[first,end]:best;
}

export function edoSidewalkWalkers(cast,route){
  const people=[];
  let seed=0xe809bf13;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const recent=[];
  function pick(pool){
    const start=Math.floor(random()*pool.length);
    // Rotate past the last few identities seen on either pavement, even when
    // a commuter also belongs to the general street cast.
    for(let i=0;i<pool.length;i++){
      const model=pool[(start+i)%pool.length];
      if(recent.includes(model.id)&&i+1<pool.length)continue;
      recent.push(model.id);
      if(recent.length>5)recent.shift();
      return model;
    }
  }
  let serial=0;
  for(const [first,last,kind] of pavementBlocks){
    const {pitch,party,commuters}=footTraffic[kind];
    const cursors=[first+random()*.55,first+.35+random()*.65];
    while(Math.min(...cursors)<last-1){
      const index=cursors[0]<cursors[1]?0:1,side=index===0?-1:1;
      let start=cursors[index],end=Math.min(last,start+pitch*(.73+random()*.55));
      cursors[index]=end;
      // The scramble plaza is flush with the carriageway. Its neighbours
      // have a raised sidewalk; feet stay at the height of their own block.
      for(const boundary of [84,116.5,120]){
        if(start>=boundary||end<=boundary)continue;
        if(end-boundary>boundary-start)start=boundary;
        else end=boundary;
      }
      if(end>1558){
        [start,end]=clearFoothillPath(start,end,side);
        if(end-start<1)continue;
      }
      const middle=(start+end)/2;
      // The kerb drop at the store is an active driveway. Pedestrians wait
      // on its edges and the store forecourt has a separately placed crowd.
      if(side<0&&start<1898.4&&end>1895.6)continue;
      const narrow=Math.abs(walkLine(middle,side,1)-walkLine(middle,side,0))<34;
      const population=1+Math.floor(random()*party),lane=.13+random()*.62;
      const length=end-start;
      const movingTime=Math.round((length-.60)*256/(1.02+random()*.35));
      const leg=movingTime+Math.round(50+random()*180),phase=Math.floor(random()*leg*2);
      const neighbourhoodResident=cast.residents?.length&&serial%6===0;
      for(let i=0;i<population;i++){
        const model=i===0&&neighbourhoodResident?pick(cast.residents):
          pick(cast.commuters?.length&&random()<commuters?cast.commuters:cast.spectators);
        // Two abreast in town, single file through narrow passages. The
        // pauses and both directions of travel are shared within each party.
        const stagger=i*(narrow?.18:.11),z0=Math.round((start+.10+stagger)*256);
        const z1=Math.max(z0+8,Math.round((end-.55+stagger)*256));
        const row=Math.min(.96,lane+i%2*.24+random()*.04);
        const x0=Math.round(walkLine(z0/256,side,row)),x1=Math.round(walkLine(z1/256,side,row));
        const offset=middle<1548?Math.round([0,.21,.77,1.19][i]*leg):i*3;
        people.push({id:'edo-pavement-'+people.length,kind:'person',plaza:true,contact:{type:32},
          model,roadRoute:route,height:middle>=84&&middle<120?0:16*256,side:side<0?'left':'right',
          progress:Math.floor((z0+z1)/2),travel:Math.ceil((z1-z0)/2),
          phase:phase+offset,
          crosswalk:{x0,x1,z0,z1,steps:movingTime,leg}});
      }
      serial++;
    }
  }
  // Walking past a party at the shops, the camera can see only about 15 m
  // of the opposite curb at readable size. Give each block through traffic:
  // independent walkers spread along a whole shop row rather than queued
  // at a single depth. Bus stops and lamp posts separate the walking runs.
  for(const side of [-1,1]){
    for(const [first,last] of [[48,84],[120,417.45],[422.55,1548]]){
      let start=first;
      while(start<last-1){
        let end=Math.min(last,start+8+random()*3);
        let next=end;
        for(let s=Math.ceil(start-.48);s<end+.48;s++){
          if(s+.48<=start+.001||!edoFixtureAtKerb(s,side,.01))continue;
          end=Math.max(start,s-.48);
          next=s+.48;
          break;
        }
        const span=end-start,steps=Math.round(span*256/(1.05+random()*.29));
        if(span>=.9){
          const leg=steps+32,count=Math.max(1,Math.ceil(span*2/2.6));
          const phase=Math.floor(random()*leg*2);
          const firstKerb=edoRoadHalfWidth(start),lastKerb=edoRoadHalfWidth(end);
          // The arcade at the station and the entrance to the river walk
          // feed the outer pavement of two broad avenues.
          const busyEntrance=side<0&&end>783&&start<802||side>0&&end>1283&&start<1310;
          const planted=edoPavementPlantBounds(start-.08,end+.08,side)
            .some(p=>p.inner-edoRoadHalfWidth((p.first+p.last)/2)<85);
          let bend=0;
          let outerClearance=Math.min(edoSidewalkOuter(start,side)-firstKerb,edoSidewalkOuter(end,side)-lastKerb)-16;
          for(let s=Math.ceil(start);s<end;s++){
            const straight=firstKerb+(lastKerb-firstKerb)*(s-start)/span;
            bend=Math.max(bend,edoRoadHalfWidth(s)-straight);
            outerClearance=Math.min(outerClearance,edoSidewalkOuter(s,side)-straight-16);
          }
          for(let i=0;i<count;i++){
            const lane=Math.min(outerClearance,bend+(planted?103+(i%3)*15+random()*10:i%3===0?75+random()*17:29+random()*10));
            const x0=Math.round(side*(firstKerb+lane)),x1=Math.round(side*(lastKerb+lane));
            const z0=Math.ceil(start*256),z1=Math.ceil(end*256)-1;
            const model=pick(cast.commuters?.length&&random()<.73?cast.commuters:cast.spectators);
            const walker={id:'edo-pavement-'+people.length,kind:'person',plaza:true,contact:{type:32},model,
              roadRoute:route,height:16*256,side:side<0?'left':'right',
              progress:Math.floor((z0+z1)/2),travel:Math.ceil((z1-z0)/2),
              phase:Math.round(phase+(i+random()*.16)*leg*2/count),
              crosswalk:{x0,x1,z0,z1,steps,leg}};
            people.push(walker);
            if(busyEntrance&&i%2===0){
              const pool=cast.commuters?.length?cast.commuters:cast.spectators;
              people.push({...walker,id:'edo-pavement-'+people.length,model:pool[(Math.floor(start)+i)%pool.length],
                phase:walker.phase+Math.round(leg/count)});
            }
          }
        }
        start=next;
      }
    }
  }
  // In the electric town, passers-by leave the kerb and browse the stalls
  // below the viaduct. These paths run across the forecourt in front of
  // the shelves, outside both the traffic lanes and the bridge piers.
  if(cast.residents?.length){
    for(const side of [-1,1]){
      for(let bay=0;bay<5;bay++){
        const z0=Math.round((780.42-bay%2*.40)*256),z1=z0+14;
        const x=side*(930+bay*168),steps=174+bay*21;
        const model=cast.residents[(bay+(side>0?1:2))%cast.residents.length].profile;
        people.push({id:'edo-rail-shop-'+side+'-'+bay,kind:'person',plaza:true,contact:{type:32},
          model,roadRoute:route,height:16*256,progress:z0+7,travel:7,phase:bay*93+(side+1)*31,
          crosswalk:{z0,z1,x0:x,x1:x+side*(85+bay*9),steps,leg:steps+280}});
      }
    }
  }
  return people;
}
