import {edoSidewalkOuter} from './edo-road-profile.js?v=city-feedback28';

// Small off-street lots between shops. The public footway runs continuously
// across the entrance; an internal aisle separates it from the parking stalls.
const stallPitch=.59,aisle=229,stallDepth=286;
export const edoParkingLots=[
  [70,1,4],[123,-1,5],[171,1,4],[257,-1,3],[330,1,4],[388,-1,3],
  [468,1,5],[523,-1,5],[598,1,3],[660,-1,4],[708,1,4],[797,-1,5],
  [891,1,4],[972,-1,3],[1040,1,4],[1147,1,4],[1202,-1,3],
  [1277,1,4],[1393,-1,3],[1479,1,4],[1535,-1,3],[1594,1,4],
  [1696,-1,3],[1780,1,4],[1938,-1,3],
].map(([start,side,stalls],i)=>{
  const inner=edoSidewalkOuter(start,side),row=start+1.12;
  return {start,end:row+stalls*stallPitch+.13,side,stalls,row,inner,outer:inner+aisle+stallDepth+20,
    paid:start<1550&&i%4!==0};
});

export function edoParkingEntranceAt(station,side,margin=0){
  return edoParkingLots.some(lot=>lot.side===side&&station>=lot.start-margin&&station<lot.start+1.06+margin);
}

export function clearEdoParkingParcels(parcels){
  for(const lot of edoParkingLots){
    for(const parcel of parcels){
      if(parcel.sign===lot.side&&parcel.start<lot.end+.12&&parcel.end>lot.start-.12)
        parcel.edge=Math.max(parcel.edge,lot.outer+95);
    }
  }
}

// Match existing multi-angle photographs to plausible local traffic. A shuffled
// deck visits every look before repeating; alternate adjacent body families so a
// whole block cannot accidentally read as the same white sedan.
const looks=[
  ['hatch','uptown-fit','metro-hatch','prius','canal-compact','soho-mini'],
  ['saloon','accord','camry-pearl','city-taupe','civic-silver','corolla-champagne','es','executive-white','executive-graphite','s-class-black'],
  ['estate','outback','outback-navy','golf-estate','lexington-wagon'],
  ['van','microvan-blue','odyssey-graphite','flatbush-minivan','greenpoint-panel'],
  ['utility','flatbed-white','forest-white','crv','highlander-black','tiguan-navy'],
  ['coupe','garnet-evo','roadster-blue','m4-grey'],
].flatMap(([family,...ids])=>ids.map(id=>({id,family})));

export function createEdoParkedCars(route,models,seed){
  const cars=[],deck=[];
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  let previous,previousFamily;
  const pick=()=>{
    if(!deck.length)deck.push(...looks);
    let i=Math.floor(random()*deck.length);
    const alternative=deck.findIndex((_,n)=>{
      const entry=deck[(i+n)%deck.length];
      return entry.id!==previous&&entry.family!==previousFamily;
    });
    if(alternative>=0)i=(i+alternative)%deck.length;
    const [look]=deck.splice(i,1);
    previous=look.id;previousFamily=look.family;
    return look.id;
  };
  function place(s,x,heading,height){
    const progress=Math.round(s*256),lateral=Math.round(x*256),sideways=Boolean(heading&0x400000);
    cars.push({id:'edo-parked-'+cars.length,kind:'car',parked:true,model:models[0],appearanceId:pick(),
      roadRoute:route,progress,previousProgress:progress,lateral,previousLateral:lateral,
      rawSpeed:0,forwardSpeed:0,lateralSpeed:0,steerState:0,height:height*256,previousHeight:height*256,
      heading,direction:heading>>>22,routeMask:3,randomBytes:[0,0,0],
      contact:{type:16,halfWidth:(sideways?118:51)*256,halfLength:sideways?51:118,
        halfHeight:0x2300,response:192,weight:20000}});
  }
  for(const lot of edoParkingLots){
    const vacant=Math.floor(random()*lot.stalls);
    for(let i=0;i<lot.stalls;i++){
      if(i===vacant)continue;
      const x=lot.side*(lot.inner+aisle+stallDepth*.52);
      const inward=(lot.side>0)===(random()<.74);
      place(lot.row+(i+.5)*stallPitch,x,inward?0x400000:0xc00000,16);
    }
  }
  // Existing Lawson forecourt bays run toward the shop, unlike the small
  // town lots. Keep its entrance, wide end bay and central view of Fuji open.
  for(const bay of [0,2,5,7])
    place(1899.04,-2539+142*bay,random()<.4?0:0x800000,9);
  return cars;
}

export function edoParkingSign(renderer){
  const tile=document.createElement('canvas');tile.width=96;tile.height=118;
  const g=tile.getContext('2d');
  g.fillStyle='#233941';g.fillRect(0,0,96,118);
  g.fillStyle='#f8d044';g.fillRect(3,3,90,86);
  g.textAlign='center';g.font='bold 77px Arial, sans-serif';g.fillStyle='#1f333c';g.fillText('P',48,73);
  g.fillStyle='#faf9e7';g.font='bold 17px sans-serif';g.fillText('24時間',48,109);
  const texture=renderer.texture(tile);renderer.setTextureDetail(texture,0,true);
  renderer.perspectiveTextures.add(texture);
  return {texture};
}

export function drawEdoParking(near,limit,project,paint){
  const white=[1,1,1,1],line=[.87,.86,.78,1],concrete=[.68,.67,.62,1];
  for(const lot of edoParkingLots){
    if(lot.end<=near||lot.start>=limit)continue;
    const {side,inner,outer,row,stalls}=lot;
    function strip(s,t,l,r,h,tint,skin=null){
      for(let a=Math.max(near,s);a<Math.min(limit,t);){
        const b=Math.min(t,limit,Math.floor(a)+1),points=[[b,l],[b,r],[a,r],[a,l]];
        paint(points.map(([z,x])=>project(z,x*side,h)),tint,skin,
          skin?points.map(([z,x])=>[x/128,z*2]):null,2);
        a=b;
      }
    }
    strip(lot.start,lot.end,inner-1,outer,16,white,'forecourt-asphalt');
    for(let i=0;i<=stalls;i++){
      const z=row+i*stallPitch;
      strip(z-.009,z+.009,inner+aisle,outer-14,17,line);
    }
    strip(row,row+stalls*stallPitch,outer-17,outer-12,17,line);
    // A low tyre stop at the back of each bay and a sign facing the street.
    for(let i=0;i<stalls;i++){
      const z=row+(i+.5)*stallPitch;
      strip(z-.15,z+.15,outer-45,outer-33,22,concrete);
    }
    const z=lot.start+1.12,x=inner+25;
    if(!lot.paid||z<near||z>=limit)continue;
    const upright=(l,r,y0,y1,color,skin)=>paint([project(z,side*l,y1),project(z,side*r,y1),
      project(z,side*r,y0),project(z,side*l,y0)],color,skin,skin?[[0,0],[1,0],[1,1],[0,1]]:null);
    upright(x-3,x+3,16,157,[.55,.54,.48,1]);
    upright(x-side*24,x+side*24,109,167,white,'coin-parking');
  }
}
