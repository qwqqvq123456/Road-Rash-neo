import {EDO_DOOR_CLEAR_HEIGHT} from './edo-building-scale.js';
// The shopping passage continues behind the gate. Its entrances face the
// pedestrian aisle. A shorter row faces the paved side of the forecourt.
export const templeMarketSkins=['merchant','noren','radio','ramen'];
const rows=[
  {start:1092.8,count:2,x:-1760,side:-1},
  {start:1100.3,count:3,x:-930,side:-1},
  {start:1091.5,count:12,x:-3210,side:-1},
  {start:1112,count:17,x:-2440,side:-1},
  {start:1112,count:16,x:-1900,side:1},
];
const pitch=1.04, roof=[.30,.32,.31,1], underEave=[.27,.20,.16,1];
const light=[1,1,1,1],sideTint=[.82,.80,.76,1];
// Height of the clear entrance and its horizontal center in each square shop plate.
const entries={merchant:[.39,.55],noren:[.37,.42],radio:[.48,.83],ramen:[.43,.51]};
const sill=16,shopTop=sill+EDO_DOOR_CLEAR_HEIGHT+42,eave=shopTop+18,ridge=shopTop+65;
const lanternUV=[[.673,.512],[.993,.512],[.993,.989],[.673,.989]];

export function edoTempleVisitors(cast,roadRoute){
  const visitors=[];
  // People approach through the gap between the planters, then disperse
  // into the aisle between the two market rows. Coordinates are in the
  // same space as the shop entrances, separate from the race lanes.
  const routes=[
    [1090.3,-870,1094.6,-1150],[1095.1,-1090,1099.1,-1378],
    [1097.4,-1380,1100.8,-1600],[1101.5,-1535,1106.1,-1890],
    [1103.2,-1770,1107.7,-2090],[1107.9,-2105,1111.1,-2210],
    [1094.6,-3060,1097.1,-2990],[1100.6,-3000,1103.2,-3065],
    [1113.2,-2315,1117.1,-2300],[1114.7,-2025,1117.6,-2045],
    [1118.4,-2170,1122.1,-2120],[1123.4,-2020,1126.6,-2030],
  ];
  for(const [index,[s0,x0,s1,x1]] of routes.entries()){
    const z0=Math.round(s0*256),z1=Math.round(s1*256);
    const steps=Math.round(Math.hypot(z1-z0,x1-x0)*(.86+index%4*.12));
    for(let j=0;j<(index%3===0?3:2);j++){
      const offset=j===1?36:j===2?-32:0,dz=j*23;
      const model=j===0&&cast.residents?.length?cast.residents[(index+2)%cast.residents.length]:
        cast.spectators[(index*7+j*3)%cast.spectators.length];
      visitors.push({id:'edo-temple-'+index+'-'+j,kind:'person',plaza:true,contact:{type:32},model,roadRoute,
        height:12*256,progress:Math.round((z0+z1)/2)+dz,travel:Math.ceil((z1-z0)/2),
        phase:index*317+j*23,crosswalk:{x0:x0+offset,x1:x1+offset,z0:z0+dz,z1:z1+dz,steps,leg:steps+90+index%3*70}});
    }
  }
  return visitors;
}

export function drawTempleMarket(near,limit,project,paint){
  for(const {start,count,x,side} of rows){
    if(start+count*pitch<=near||start>=limit)continue;
    const front=x,back=x+side*252,overhang=x-side*57;
    for(let i=Math.max(0,Math.floor((near-start)/pitch));i<count;i++){
      const s=start+i*pitch,end=s+pitch;
      if(s>=limit)break;
      const a=Math.max(near,s),u=(a-s)/pitch;
      const skin=templeMarketSkins[(i+(side>0?1:0))%templeMarketSkins.length];
      const [doorFraction,doorCenter]=entries[skin],photoHeight=EDO_DOOR_CLEAR_HEIGHT/doorFraction;
      const span=pitch*256/photoHeight,left=Math.max(0,Math.min(1-span,doorCenter-span/2));
      const v=y=>.98-(y-sill)/photoHeight;
      const shopUV=(from,to,h0,h1)=>[[from,v(h0)],[to,v(h1)],[to,.98],[from,.98]];
      paint([project(a,front,shopTop),project(end,front,shopTop),project(end,front,sill),project(a,front,sill)],
        light,skin,shopUV(left+span*u,left+span,shopTop,shopTop));
      paint([project(a,overhang,eave),project(end,overhang,eave),project(end,back,ridge),project(a,back,ridge)],roof);
      paint([project(a,overhang,eave),project(end,overhang,eave),project(end,overhang,shopTop),project(a,overhang,shopTop)],
        light,'noren',[[u,.39],[1,.39],[1,.50],[u,.50]]);
      paint([project(a,front,shopTop),project(end,front,shopTop),project(end,overhang,shopTop),project(a,overhang,shopTop)],underEave);
      // End bays open onto the passage as well as onto the forecourt.
      if(i===0&&s>=near)paint([project(s,front,shopTop),project(s,back,ridge),project(s,back,sill),project(s,front,sill)],
        sideTint,skin,shopUV(left,left+252/photoHeight,shopTop,ridge));
      if(i===count-1)paint([project(end,back,ridge),project(end,front,shopTop),project(end,front,sill),project(end,back,sill)],
        sideTint,skin,shopUV(left,left+252/photoHeight,ridge,shopTop));
      // Three red paper lanterns occupy a short bay beneath each eave.
      // The dark mounting board belongs to the stall, clear of the aisle.
      const l=s+.12,r=s+.43;
      if(l>=near)paint([project(l,overhang,shopTop),project(r,overhang,shopTop),project(r,overhang,shopTop-40),project(l,overhang,shopTop-40)],
        light,'shopkeeper',lanternUV);
      paint([project(a,back,ridge),project(end,back,ridge),project(end,back,sill),project(a,back,sill)],
        sideTint,'cedar',[[u,0],[1,0],[1,1],[u,1]]);
    }
  }
}
