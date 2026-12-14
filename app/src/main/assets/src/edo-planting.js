import {edoRiverAt} from './edo-rivers.js?v=edo-rivers12b';
import {edoParkingEntranceAt} from './edo-parking.js?v=city-feedback28';
import {edoRoadHalfWidth,edoSidewalkOuter} from './edo-road-profile.js?v=city-feedback28';
import {edoFixtureAtKerb} from './edo-street-furniture.js?v=city-feedback28';

const sharedPlants=['plane-tree','potted-grass','potted-serviceberry','potted-yew'];
export async function loadEdoPlantArt(renderer){
  const paths=[...sharedPlants.map(name=>['nyc-plaza103',name]),['edo','sakura-a'],['edo','sakura-b']];
  const plants=await Promise.all(paths.map(async ([folder,name])=>
    [name,await renderer.load(folder+'/'+name+'.webp',false,'1',false,true)]));
  return Object.fromEntries(plants);
}

// One sample is 4.8768 m. Keep the intersection approaches and the space
// beneath both viaducts clear. Shiba Park has its own surveyed tree line.
const blocks=[
  {from:48,to:230,spacing:5.8,trees:['zelkova'],height:285,pots:true},
  {from:230,to:620,spacing:4.3,trees:['zelkova','plane-tree'],height:362,beds:true},
  {from:620,to:945,spacing:6.1,trees:['zelkova'],height:275,pots:true},
  {from:945,to:1250,spacing:5.4,trees:['plane-tree'],height:290,pots:true},
  {from:1250,to:1550,spacing:5.1,trees:['zelkova','plane-tree'],height:338,beds:true},
  {from:1550,to:2930,spacing:7.4,trees:['zelkova'],height:304,beds:true},
];
const gaps=[[187,236],[720,763],[84,120],[407,440],[779,785],[786,794],[1106,1114],[1417,1423],[1442,1448],[1893,1906]];
const quietCorner=s=>gaps.some(([a,b])=>s>=a&&s<=b);
const seedAt=i=>{
  const n=Math.imul(i^0x1f43,0x45d9f3b);
  return (n^(n>>>16))>>>0;
};
const byStation=[];
const treeWellHalfWidth=34,treeWellHalfLength=.15,hedgeHalfWidth=20;
const hedgeHalfLength=h=>h*(566/205)/512;
const plantBounds=[];
function place(s,side,skin,inset,h){
  if(edoRiverAt(s)||edoParkingEntranceAt(s,side,.35)||edoFixtureAtKerb(s,side,1.45))return;
  const x=side*(inset<0?edoSidewalkOuter(s,side)+inset:edoRoadHalfWidth(s)+inset);
  (byStation[Math.floor(s)]??=[]).push({s,x,h,skin});
  const tree=skin==='zelkova'||skin==='plane-tree',hedge=skin==='hedge';
  const width=tree?treeWellHalfWidth:hedge?hedgeHalfWidth:17;
  const length=tree?treeWellHalfLength:hedge?hedgeHalfLength(h):.095;
  (plantBounds[Math.floor(s)]??=[]).push({side,first:s-length,last:s+length,inner:Math.abs(x)-width,outer:Math.abs(x)+width});
}
export function edoPavementPlantBounds(first,last,side){
  const bounds=[];
  for(let n=Math.floor(first-1);n<=Math.floor(last+1);n++){
    for(const plant of plantBounds[n]??[])
      if(plant.side===side&&plant.last>=first&&plant.first<=last)bounds.push(plant);
  }
  return bounds;
}
for(const block of blocks){
  for(const side of [-1,1]){
    for(let i=0;;i++){
      const seed=seedAt(block.from+i*11+side),part=(seed%13)/17;
      const s=block.from+i*block.spacing+(side>0?block.spacing*.42:0)+part;
      if(s>block.to-1)break;
      if(quietCorner(s)||s>=2480&&side<0&&i%5!==0)continue;
      // Low planting preserves views to Kaminarimon on the left, the
      // tower from the river, the Fuji skyline and the store forecourt.
      const view=side<0&&s>=289&&s<=323||side<0&&s>=1080&&s<=1137||side>0&&s>=1388&&s<=1438||
        s>=1852&&s<=1909;
      if(view){
        if(side<0&&s>1880)continue;
        place(s,side,'hedge',54,35+seed%9);
        continue;
      }
      // The shopping streets have clipped trees alternating with small
      // shopfront containers. Park and riverside runs have mature rows.
      if(!block.pots||i%3!==1){
        const skin=block.trees[Math.floor(i/5)%block.trees.length];
        place(s,side,skin,58,block.height+seed%64);
      }
      const next=s+block.spacing*.52;
      if(next>=block.to||quietCorner(next))continue;
      if(block.beds&&i%3!==2)place(next,side,'hedge',53,38+seed%10);
      if(block.pots&&i%2===1){
        const pot=sharedPlants[1+seed%3];
        const h=pot==='potted-serviceberry'?100:pot==='potted-yew'?78:49;
        place(next,side,pot,-35,h+seed%13);
      }
    }
  }
}
// The low street tree is just beyond the northeast waiting pad. Pots on
// the narrow approaches leave the shop signs and the diagonal crossing open.
for(const [s,side,skin,h] of [[87,-1,'potted-serviceberry',106],[89.6,-1,'potted-grass',58],
  [101.12,1,'zelkova',192],[103.7,1,'potted-yew',90],[105.7,1,'potted-grass',59],[112.4,-1,'potted-grass',55]]){
  place(s,side,skin,48,h);
}

// Fan the forecourt out behind the sidewalk. The approach runs from the
// street to the middle opening of the gate at x=-2180. Preserve a full
// six metres of walking space between the two groups of planting beds.
const gateWalk=s=>-780-1400*(s-1090)/20;
const templeBeds=[
  [1093,-1305,'potted-serviceberry',116],[1096.6,-1830,'zelkova',212],
  [1099.4,-1080,'potted-serviceberry',115],[1102.6,-2270,'potted-yew',90],
  [1104.4,-1310,'zelkova',174],[1107.3,-2740,'zelkova',235],
  [1108.3,-1220,'potted-grass',70],
];
export function edoPlantContacts(roadRoute){
  const footprint=(fixture,s,x,base,halfWidth,halfLength)=>({fixture,roadRoute,
    progress:Math.round(s*256),lateral:Math.round(x*256),height:base*256,halfWidth,halfLength});
  const contacts=byStation.flat().map(({s,x,h,skin})=>{
    const tree=skin==='zelkova'||skin==='plane-tree',hedge=skin==='hedge';
    return {...footprint(tree?'tree':hedge?'hedge':'planter',s,x,16,tree?12:hedge?hedgeHalfWidth:17,
      hedge?Math.round(hedgeHalfLength(h)*256):tree?14:24),
      ...(tree?{collisionHeight:Math.max(120,Math.round(h*.55))*256}:{})};
  });
  for(const [s,x] of templeBeds)contacts.push(footprint('planter',s,x,14,70,179));
  return contacts;
}
function drawGateForecourt(near,limit,project,paint,sprite){
  if(near>1111||limit<1082)return;
  const bedColor=[.34,.36,.28,1],stone=[.64,.62,.55,1];
  for(let s=Math.max(1082,Math.floor(near));s<Math.min(1111,limit);s++){
    const a=Math.max(near,s),b=s+1;
    const tile=(leftA,rightA,leftB,rightB,h,tint)=>{
      const points=[[b,leftB],[b,rightB],[a,rightA],[a,leftA]];
      paint(points.map(([z,x])=>project(z,x,h)),tint,'pavement',
        points.map(([z,x])=>[x/260,z*256/260]),1);
    };
    tile(-3640,-edoSidewalkOuter(a,-1)+4,-3640,-edoSidewalkOuter(b,-1)+4,10,[.94,.91,.85,1]);
    if(s<1090)continue;
    const edge=(z,side)=>Math.min(-edoSidewalkOuter(z,-1),gateWalk(z)+side*165);
    tile(edge(a,-1),edge(a,1),edge(b,-1),edge(b,1),12,[1.16,1.13,1.02,1]);
  }
  for(const [s,x,skin,h] of templeBeds){
    if(s+.7<=near||s-.7>=limit)continue;
    const left=x-70,right=x+70,a=Math.max(near,s-.7),b=s+.7;
    const slab=(l,r,start,end,y,tint)=>paint([project(end,l,y),project(end,r,y),
      project(start,r,y),project(start,l,y)],tint,null,null,2);
    slab(left,right,a,b,14,stone);
    if(b-.045>a+.045)slab(left+11,right-11,a+.045,b-.045,16,bedColor);
    if(skin==='zelkova'){
      sprite(skin,s,x,h,16);
      sprite('hedge',s-.43,x+6,32,16);
    }else{
      sprite('hedge',s-.36,x,41,16);
      sprite(skin,s+.19,x+20,h,16);
    }
  }
}

export function drawEdoPlanting(near,limit,project,paint,sprite){
  drawGateForecourt(near,limit,project,paint,sprite);
  const base=16,white=[1,1,1,1];
  for(let i=Math.max(0,Math.floor(near-.3));i<=Math.floor(limit);i++){
    for(const {s,x,h,skin} of byStation[i]??[]){
      if(s>=limit||skin!=='hedge'&&s<near)continue;
      if(skin!=='hedge'){
        if((skin==='zelkova'||skin==='plane-tree')&&s>near+.16&&s<near+30){
          // A small soil well locates the trunk on the paved surface.
          paint([project(s+treeWellHalfLength,x-treeWellHalfWidth,base+1),project(s+treeWellHalfLength,x+treeWellHalfWidth,base+1),
            project(s-treeWellHalfLength,x+treeWellHalfWidth,base+1),project(s-treeWellHalfLength,x-treeWellHalfWidth,base+1)],[.34,.31,.25,1]);
        }
        sprite(skin,s,x,h,base);
        continue;
      }
      // Fit the long flowering face along the street. The cropped return
      // and leafy upper surface give the bed depth when the bike passes.
      const front=x-Math.sign(x)*hedgeHalfWidth,back=x+Math.sign(x)*hedgeHalfWidth;
      const length=2*hedgeHalfLength(h),end=s+length/2,start=Math.max(near,s-length/2),top=base+h;
      if(start>=end)continue;
      const clip=(start-s+length/2)/length;
      const corners=(a,b,x0,x1,y)=>[project(b,x0,y),project(b,x1,y),project(a,x1,y),project(a,x0,y)];
      paint([project(start,front,top),project(end,front,top),project(end,front,base),project(start,front,base)],
        white,'hedge',[[clip,0],[1,0],[1,1],[clip,1]]);
      paint(corners(start,end,front,back,top-4),[.90,.96,.85,1],'hedge',
        [[.86,.25],[.86,.57],[.16+.70*clip,.57],[.16+.70*clip,.25]]);
      if(start>near)paint([project(start,back,top-2),project(start,front,top-2),
        project(start,front,base),project(start,back,base)],[.78,.83,.74,1],'hedge',[[.48,0],[.66,0],[.66,1],[.48,1]]);
    }
  }
}
