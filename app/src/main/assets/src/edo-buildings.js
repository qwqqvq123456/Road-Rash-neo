import {fitElectricFronts,drawElectricStore} from './edo-electric.js?v=city35';
import {drawUpperFloors} from './edo-upper-floors.js?v=arch33';
import {edoRiverFrontage} from './edo-rivers.js?v=edo-rivers12b';
import {clearEdoParkingParcels} from './edo-parking.js?v=city-feedback28';
import {railParcelConflict} from './edo-rail.js?v=edo-lake15';
import {EDO_DOOR_CLEAR_HEIGHT,EDO_GROUND_FLOOR_HEIGHT as groundHeight,EDO_STOREY_PITCH as levels,edoFloorHeight} from './edo-building-scale.js';
// Length along the route is in samples (4.8768 m). Widths and heights use
// the same native units as the road, 256 units per sample.
const originalShops=['tea','coffee','workshop','bath','books','parts','cinema','bakery'];
const groundFloorShops=['izakaya','kusuri','component-shop','media-store','boutique','office-entry','soba','shutter-house'];
export const shopTiles=[...originalShops,...groundFloorShops];
export const wallTiles=['stucco','brick','steel','balconies','industrial','glazing','stone','cedar',
  'tile-mansion','showa-tile','timber-inn','wired-glass','champagne-glass','hotel-tile'];
const slab=(base,top,from=0,to=1,setback=0,depth=1,roof='flat')=>({base,top,from,to,setback,depth,roof});
const house=(id,width,depth,shop,wall,volumes)=>({id,width,depth,shop,wall,volumes});
// Each parcel has its own footprint. Upper sections recede in either street
// direction or toward the back of the lot so side streets reveal the massing.
export const edoBuildings=[
  house('tea-machiya',2.2,440,'tea','cedar',[slab(0,2,0,1,0,1,'gable')]),
  house('kissaten',2.8,540,'coffee','brick',[slab(0,1),slab(1,2,.43,1,.16,1,'lean')]),
  house('cycle-workshop',3.3,670,'workshop','steel',[slab(0,1.4,0,1,0,1,'saw')]),
  house('public-bath',4,720,'bath','stucco',[slab(0,1.5,0,1,0,.9,'gable'),slab(0,4.4,.76,.85,.91,1)]),
  house('used-bookshop',2.4,410,'books','brick',[slab(0,3),slab(3,4,.25,.82,.22,.85,'gable')]),
  house('parts-counter',1.8,510,'parts','industrial',[slab(0,4.1),slab(4.1,5,.12,.66,0,.18)]),
  house('neighbourhood-cinema',4.2,810,'cinema','brick',[slab(0,1,0,1),slab(1,2.6,.04,.96,.13,1),slab(2.6,3.2,.22,.78,.14,.35)]),
  house('corner-bakery',2.7,445,'bakery','stucco',[slab(0,1),slab(1,2,0,.72,0,.85,'hip')]),
  house('craft-house',2.1,490,'shutter-house','timber-inn',[slab(0,2,0,.65,0,1,'lean'),slab(0,1.2,.65,1,.2,1,'gable')]),
  house('loft-warehouse',4.8,830,'workshop','brick',[slab(0,2.4,0,.67,0,1,'gable'),slab(0,1.5,.67,1,.12,.94,'lean')]),
  house('gallery-terraces',3.8,720,'books','stone',[slab(0,2),slab(2,3,.13,1,.12,1),slab(3,4,.31,1,.33,1)]),
  house('walkup-court',4.4,745,'kusuri','balconies',[slab(0,4,0,.26),slab(0,3,.26,.74,.46,1),slab(0,4,.74,1)]),
  house('riverside-flats',5.2,830,'bakery','balconies',[slab(0,5),slab(5,6,.05,.83,.22,.8),slab(6,6.5,.61,.79,.38,.68)]),
  house('pencil-office',1.95,620,'coffee','champagne-glass',[slab(0,8),slab(8,9,.2,.86,.12,.73)]),
  house('audio-arcade',3.1,680,'parts','steel',[slab(0,2),slab(2,6,.08,.91,.12,1),slab(6,7,.13,.45,.12,.49)]),
  house('screen-corner',4.5,790,'cinema','showa-tile',[slab(0,3),slab(3,7,0,.68,.07,1),slab(3,5,.68,1,.21,.94)]),
  house('station-hotel',3.5,805,'coffee','stone',[slab(0,2),slab(2,10,.08,.93,.19,.87),slab(10,11,.25,.74,.28,.74,'hip')]),
  house('split-office',5.6,850,'office-entry','champagne-glass',[slab(0,2),slab(2,8,0,.45,.14,1),slab(2,6,.58,1,.06,.88)]),
  house('design-school',4.1,670,'bakery','wired-glass',[slab(0,3,0,.65,0,.93,'saw'),slab(0,5,.65,1,.16,1,'lean')]),
  house('terraced-department',5.3,890,'parts','stone',[slab(0,3),slab(3,5,.07,.91,.1,1),slab(5,7,.18,.82,.26,1),slab(7,8,.34,.71,.4,.9)]),
  house('tile-mansion',4.6,765,'office-entry','tile-mansion',[slab(0,1),slab(1,7,.04,.84,.12,1),slab(1,8,.84,1,.2,1)]),
  house('showa-tenant',2.3,535,'component-shop','showa-tile',[slab(0,5),slab(5,6,.1,.76,.18,.84)]),
  house('lattice-ryokan',3.6,610,'soba','timber-inn',[slab(0,2.4,0,.68,0,.93,'gable'),slab(0,2,.68,1,.24,1,'lean')]),
  house('radio-annex',3.2,570,'media-store','wired-glass',[slab(0,4),slab(4,6,.35,1,.15,1),slab(6,6.65,.46,.86,.2,.54)]),
  house('glass-atrium',4.7,825,'boutique','champagne-glass',[slab(0,2),slab(2,4,0,.36,.17,.94),slab(2,11,.36,1,.09,1)]),
  house('business-hotel',2.8,635,'office-entry','hotel-tile',[slab(0,1),slab(1,9,.04,.88,.08,1),slab(1,10,.88,1,0,.66)]),
  house('corner-clinic',3.8,590,'kusuri','showa-tile',[slab(0,2,0,.57,0,1),slab(0,4,.57,1,.09,1,'lean')]),
  house('narrow-izakaya',1.95,445,'izakaya','timber-inn',[slab(0,2,0,1,0,1,'gable'),slab(2,2.7,.17,.72,.3,.8,'lean')]),
];
const districts=[
  [1,6,10,13,15,16,17,19,23,24,25],
  [1,4,7,10,11,12,13,16,17,20,24,25,26],
  [2,4,5,6,9,13,14,15,18,19,21,23,25],
  [0,1,2,3,4,7,8,10,11,21,22,26,27],
  [3,4,7,10,11,12,13,16,18,20,21,25,26],
  [0,1,2,3,7,8,9,11,22,26,27],
];
export function edoArea(s){return s<230?0:s<620?1:s<945?2:s<1250?3:s<1550?4:5;}
const placements=new WeakMap();
const templeShopfronts=[0,1,2,7,8,22,27];
const junctionOrRail=(start,end)=>start<111&&end>88||railParcelConflict(start,end);
const overlaps=(a,b,c,d)=>a<d&&b>c;
function protectedFrontage(start,end,side,landmarks){
  if(side<0&&end>2480)return true;
  if(start>1980&&Math.floor((start+(side>0?14:0))/33)%5>1)return true;
  if(junctionOrRail(start,end)||overlaps(start,end,417,423))return true;
  if(side>0)return overlaps(start,end,1290,1440);
  if(overlaps(start,end,95,116)||overlaps(start,end,423,439)||overlaps(start,end,1874,1907))return true;
  return landmarks.some(site=>
    site.id==='gate'&&overlaps(start,end,site.s-23,site.s+7)||
    site.id==='pagoda'&&overlaps(start,end,site.s-4,site.s+3));
}
export function edoParcels(route,landmarks){
  if(placements.has(route))return placements.get(route);
  let seed=37591;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const lots=[],next=[0,1.25],history=[[],[]];
  while(Math.min(...next)<route.sampleCount){
    const lane=next[0]<=next[1]?0:1,sign=lane?1:-1,start=next[lane],area=edoArea(start);
    // The lane in front of the temple has low tiled shop roofs. A tall
    // apartment here makes the pagoda appear to sit directly on its roof.
    const lowFrontage=sign<0&&(start>=289&&start<=323||start>=1110&&start<1145);
    const stock=lowFrontage?templeShopfronts:districts[area];
    const choices=stock.filter(n=>!history[lane].includes(n)&&!history[1-lane].slice(-2).includes(n));
    const type=choices[Math.floor(random()*choices.length)],model=edoBuildings[type];
    const end=start+model.width*(.9+.2*random()),edge=800+Math.floor(random()*(area===5?330:140));
    next[lane]=end+.25+random()*(area===5?3.6:1.1);
    if(protectedFrontage(start,end,sign,landmarks)||area===5&&random()<.21)continue;
    history[lane].push(type);
    if(history[lane].length>3)history[lane].shift();
    const towerApproach=sign<0&&start<350&&end>289;
    const frontage=towerApproach&&start>323?edoBuildings[templeShopfronts[Math.floor(start)%templeShopfronts.length]]:model;
    lots.push({model:frontage,start,end,edge:towerApproach?edge+1240:edge,sign});
  }
  // Keep the three shops between the temple gate and the pagoda. Their
  // single-storey tiled ridges leave the upper galleries visible on approach.
  for(const lot of lots){
    if(lot.sign<0&&lot.start>=1117&&lot.end<=1131){
      lot.model={...lot.model,volumes:[slab(0,1,0,1,0,1,'hip')]};
    }
  }
  const towers=edoBuildings.filter(m=>['station-hotel','split-office','pencil-office','glass-atrium','business-hotel','tile-mansion'].includes(m.id));
  for(let start=15;start<route.sampleCount;start+=13+random()*8){
    const area=edoArea(start);
    if(area===3||area===5)continue;
    const sign=random()<.5?-1:1;
    const model=towers[Math.floor(random()*towers.length)];
    if(protectedFrontage(start,start+model.width,sign,landmarks))continue;
    lots.push({model,start,end:start+model.width,edge:2350+random()*600,sign});
  }
  // A second street encloses the temple forecourt. Keep the shop fronts
  // behind the approach walk and leave the gate opening visible from the road.
  const templeEdge=['lattice-ryokan','used-bookshop','kissaten','craft-house','corner-bakery','tea-machiya'];
  const farBank=['walkup-court','tile-mansion','showa-tenant','riverside-flats','design-school','business-hotel','gallery-terraces'];
  function addRow(first,last,sign,names,setback,gap){
    let s=first,i=0;
    while(s<last){
      const model=edoBuildings.find(m=>m.id===names[i%names.length]);
      const end=s+model.width;
      if(!railParcelConflict(s,end))lots.push({model,start:s,end,edge:setback(i),sign});
      s=end+gap(i);
      i++;
    }
  }
  addRow(1085,1112,-1,templeEdge,i=>3590+(i%3)*95,i=>i%3===1?1.05:.28);
  addRow(1115,1142,-1,['public-bath','craft-house','riverside-flats','lattice-ryokan'],
    i=>3860+i%2*230,i=>1.1+(i%3)*.35);
  // The opposite bank is built up. Across the bridge the same façades gain
  // parallax and real end walls when the camera travels along the river.
  addRow(1290,1440,1,farBank,i=>5540+(i%4)*105,i=>i%6===4?2.8:.34+i%3*.16);
  // Shiba Park is shallow from the rider's viewpoint. The next streets
  // remain visible between tree crowns, beyond the park and below the tower.
  for(const [start,edge,id] of [
    [424,3270,'showa-tenant'],[430,3850,'business-hotel'],[438,3160,'corner-clinic'],
    [446,5030,'split-office'],[454,3410,'walkup-court'],[462,5670,'station-hotel'],
    [469,3720,'tile-mansion'],[478,4960,'showa-tenant'],[489,3800,'business-hotel'],
    [511,8050,'glass-atrium'],[519,4750,'riverside-flats'],[528,7040,'terraced-department']
  ]){
    const model=edoBuildings.find(building=>building.id===id),end=start+model.width;
    const occupied=lots.some(lot=>lot.sign<0&&lot.start<end&&lot.end>start&&lot.edge<edge+model.depth&&lot.edge+lot.model.depth>edge);
    if(!occupied)lots.push({model,start,end,edge,sign:-1});
  }
  // The longitudinal quay begins after the cross-river bridge. Restore regular
  // frontage before its approach, then clear both banks and the water channel.
  addRow(1291,1321,1,farBank,i=>890+(i%3)*127,i=>.5+i%3*.4);
  addRow(1362,1369,1,farBank,i=>945+i*130,()=>.65);
  const hall=landmarks.find(site=>site.id==='sumida-hall');
  // The Asahi waterfront occupies its own parcel behind the first row.
  const onHallPlot=lot=>hall&&lot.sign<0&&lot.edge>1700&&lot.edge<5100&&
    overlaps(lot.start,lot.end,hall.s-2,hall.s+2);
  const modiPlot=lot=>lot.sign<0&&lot.edge<2060&&lot.edge+lot.model.depth>695&&
    overlaps(lot.start,lot.end,114.25,118.94);
  const streetLots=lots.filter(lot=>!edoRiverFrontage(lot.start,lot.end)&&!onHallPlot(lot)&&!modiPlot(lot));
  clearEdoParkingParcels(streetLots);
  // Chuo-dori's railway approach is a row of multistorey electronics
  // tenants; small component shops still run underneath the railway.
  // Refit the existing street parcels and retain all their side lanes.
  const stationTenants=[[-1,763,765,'showa-tenant'],[1,764,766,'screen-corner'],
    [1,773,775,'radio-annex'],[-1,776,779,'parts-counter']];
  for(const [side,from,to,id] of stationTenants){
    const lot=streetLots.find(l=>l.sign===side&&l.start>=from&&l.start<to&&l.edge<1250);
    if(lot)lot.model=edoBuildings.find(m=>m.id===id);
  }
  fitElectricFronts(streetLots);
  streetLots.sort((a,b)=>a.start-b.start);
  // A building follows a straight chord of the curved street. Accumulate the
  // same centre-line second differences as PCScene once, independently of the
  // current camera. An affine translation or heading change cancels in the chord.
  const axis=new Float64Array(route.sampleCount+1),grade=new Float64Array(axis.length);
  let heading=0;
  for(let i=0;i<route.sampleCount;i++){
    heading+=route.pairs[i*2];
    axis[i+1]=axis[i]+heading;
    grade[i+1]=route.streetElevations?.[i+1]??(grade[i]+route.pairs[i*2+1]);
  }
  for(const lot of streetLots){
    const start=lot.start,end=Math.min(route.sampleCount,lot.end);
    lot.end=end;
    const first=Math.floor(start),last=Math.ceil(end);
    const at=(table,s)=>{
      const n=Math.floor(s);
      return table[n]+(s-n)*((table[n+1]??table[n])-table[n]);
    };
    const x0=at(axis,start),x1=at(axis,end);
    lot.anchor={first,x0,dx:(x1-x0)/(end-start),axis:axis.subarray(first,last+1),
      floor:Math.min(at(grade,start),at(grade,end),...grade.subarray(first+1,last)),
      grade:grade.subarray(first,last+1)};
  }
  placements.set(route,streetLots);
  return streetLots;
}
const sunlit=[1.19,1.045,.92,1],shaded=[.74,.79,.91,1];
const white=[1,1,1,1],endTint=[.74,.77,.8,1],roofTint=[.31,.34,.36,1],roofLight=[.48,.48,.46,1];
const profiles={
  flat:[[0,0],[1,0]],gable:[[0,0],[.5,1],[1,0]],hip:[[0,0],[.33,.78],[.68,.78],[1,0]],
  lean:[[0,.85],[1,0]],saw:[[0,0],[.31,.7],[.33,0],[.65,.7],[.67,0],[1,.7]],
};
// Measured fraction of each photograph between the sill and the lintel.
// Original square plates include part of the floor above. The new wide
// plates show only the storefront. Both use the same clear door height.
const doorFractions={tea:.46,coffee:.42,workshop:.44,bath:.45,books:.44,parts:.43,cinema:.46,bakery:.44,
  izakaya:.66,kusuri:.74,'component-shop':.67,'media-store':.71,boutique:.77,'office-entry':.70,soba:.66,'shutter-house':.73};
const wideShops=new Set(groundFloorShops);
const floorLevel=16;
const stoneFascia=[.47,.46,.44,1],underEave=[.21,.20,.20,1];
const canopy={
  izakaya:[.31,.23,.19,1],soba:[.32,.26,.21,1],bakery:[.67,.52,.32,1],tea:[.37,.34,.29,1],
  'media-store':[.26,.29,.32,1],boutique:[.44,.42,.39,1],coffee:[.43,.29,.25,1]
};

export function edoParcelRise({anchor},s){
  if(!anchor)return 0;
  const n=Math.floor(s),i=n-anchor.first,from=anchor.grade[i];
  return from+(s-n)*((anchor.grade[i+1]??from)-from)-anchor.floor;
}
// A straight parcel follows the chord of its two ends. Shop fixtures must
// share its horizontal chord and level foundation on curves and gradients.
export function parcelProjection({start,anchor},projectRoad){
  if(!anchor)return projectRoad;
  return (s,x,y)=>{
    const whole=Math.floor(s),j=whole-anchor.first,t=s-whole;
    const local=table=>table[j]+t*((table[j+1]??table[j])-table[j]);
    return projectRoad(s,x+anchor.x0+(s-start)*anchor.dx-local(anchor.axis),
      y+anchor.floor-local(anchor.grade));
  };
}

export function drawEdoParcels(lots,near,limit,projectRoad,paint){
  // Lots are sorted by their first station; include the longest possible
  // frontage behind the camera to retain any wall still alongside the bike.
  let lo=0,hi=lots.length;
  while(lo<hi){const mid=(lo+hi)>>1;if(lots[mid].start<near-7)lo=mid+1;else hi=mid;}
  for(let i=lo;i<lots.length&&lots[i].start<limit;i++){
    const {model,start,end,edge,sign}=lots[i];
    if(end<=near)continue;
    const lot=lots[i],project=parcelProjection(lot,projectRoad);
    // A level storefront needs room for its door above the uphill end of
    // the pavement. Carry the extra plinth height through all upper floors.
    const grade=lot.anchor?Math.max(...lot.anchor.grade)-lot.anchor.floor:0;
    const plinth=Math.max(0,floorLevel+grade+EDO_DOOR_CLEAR_HEIGHT+1-groundHeight);
    const streetFloor=groundHeight+plinth;
    for(const v of model.volumes){
      const a=start+(end-start)*v.from,b=start+(end-start)*v.to;
      if(b<=near||a>=limit)continue;
      const x=sign*(edge+v.setback*model.depth),back=sign*(edge+v.depth*model.depth);
      const bottom=v.base?edoFloorHeight(v.base)+plinth:0,top=edoFloorHeight(v.top)+plinth,profile=profiles[v.roof];
      const rise=Math.min(128,Math.abs(back-x)*.32);
      const tiledRoof=v.roof!=='flat'&&start>=945&&start<1250;
      // One signed entrance per frontage. Wide frontages get ordinary display
      // windows on either side instead of repeating the name above every bay.
      const photoHeight=EDO_DOOR_CLEAR_HEIGHT/doorFractions[model.shop];
      const photoWidth=photoHeight*(wideShops.has(model.shop)?2:1)/256;
      const doorSpan=Math.min(b-a,photoWidth);
      const doorStart=a+(b-a-doorSpan)*.35,doorEnd=doorStart+doorSpan;
      // The wall has one level foundation at the lowest point of its lot.
      // The sill sits on the pavement at this particular entrance. Otherwise
      // a climbing pavement can cover the bottom of the door photograph.
      const sill=floorLevel+Math.max(edoParcelRise(lots[i],doorStart),edoParcelRise(lots[i],doorEnd));
      // End walls carry ordinary siding, so a second storefront never turns the corner.
      const cap=z=>{
        for(let j=1;j<profile.length;j++){
          const [u,h]=profile[j-1],[w,k]=profile[j];
          const tx=x+(back-x)*u,ty=x+(back-x)*w,lh=top+rise*h,rh=top+rise*k;
          const repeats=Math.abs(back-x)/(levels*2);
          paint([project(z,tx,lh),project(z,ty,rh),project(z,ty,bottom),project(z,tx,bottom)],
            endTint,model.wall,[[u*repeats,-(lh-bottom)/(levels*2)],[w*repeats,-(rh-bottom)/(levels*2)],[w*repeats,0],[u*repeats,0]]);
        }
      };
      if(start<near+32&&edge<1350&&start<1550&&v.roof==='flat'){
        drawUpperFloors(model,sign,a,b,x,Math.max(streetFloor,bottom),top,near,project,paint);
      }
      if(model.electric!=null&&!v.base&&a<near+72){
        drawElectricStore(lot,near,project,paint,streetFloor,top);
      }
      if(a>=near)cap(model.electric!=null&&!v.base?a+.018:a);
      cap(b);
      // Anchor UVs to the original parcel. Crossing a station or clipping
      // the near edge must never re-fit a whole image to the remaining wall.
      const band=(s,t,y0,y1,skin,unitHeight,origin=a,finish=b)=>{
        const repeats=(finish-origin)*256/unitHeight;
        const u=z=>(sign<0?(z-origin):(finish-z))/(finish-origin)*repeats;
        const vTop=-(y1-y0)/unitHeight;
        paint([project(s,x,y1),project(t,x,y1),project(t,x,y0),project(s,x,y0)],
          sign>0?sunlit:shaded,skin,[[u(s),vTop],[u(t),vTop],[u(t),0],[u(s),0]]);
      };
      for(let s=Math.max(a,near);s<b;){
        // Follow the actual road nodes through bends. Only the nearest
        // part of the street needs individual station-sized patches.
        const t=Math.min(b,Math.floor(s)+(s<near+14?1:4));
        const eave=top+rise*profile[0][1];
        if(bottom===0&&b-a>.75){
          if(s<doorStart)band(s,Math.min(t,doorStart),0,streetFloor,model.wall,levels*2);
          if(t>doorStart&&s<doorEnd){
            const l=Math.max(s,doorStart),r=Math.min(t,doorEnd);
            const lintel=Math.min(streetFloor,sill+photoHeight);
            const u=z=>.5+sign*((doorStart+doorEnd)*.5-z)/photoWidth;
            const v=1-(lintel-sill)/photoHeight;
            const face=(y0,y1)=>[project(l,x,y1),project(r,x,y1),project(r,x,y0),project(l,x,y0)];
            paint(face(0,sill),stoneFascia,null);
            paint(face(sill,lintel),sign>0?sunlit:shaded,model.shop,[[u(l),v],[u(r),v],[u(r),1],[u(l),1]]);
            if(lintel<streetFloor)paint(face(lintel,streetFloor),stoneFascia,null);
            // Narrow hoods have an underside, an edge and two end returns.
            // The extrusion stays above a pedestrian even on the curb.
            const finish=canopy[model.shop];
            if(finish){
              const ledge=sill+EDO_DOOR_CLEAR_HEIGHT+18,lip=x-sign*36;
              const over=(y,z)=>[project(l,x,y),project(r,x,y),project(r,lip,z),project(l,lip,z)];
              paint(over(ledge+10,ledge+3),finish,null);
              paint(over(ledge+2,ledge-5),underEave,null);
              paint([project(l,lip,ledge+3),project(r,lip,ledge+3),project(r,lip,ledge-5),project(l,lip,ledge-5)],finish,null);
              for(const z of [doorStart,doorEnd]){
                if(z!==l&&z!==r)continue;
                paint([project(z,x,ledge+10),project(z,lip,ledge+3),project(z,lip,ledge-5),project(z,x,ledge+2)],finish,null);
              }
            }
          }
          if(t>doorEnd)band(Math.max(s,doorEnd),t,0,streetFloor,model.wall,levels*2);
          if(eave>streetFloor)band(s,t,streetFloor,eave,model.wall,levels*2);
        }else band(s,t,bottom,eave,model.wall,levels*2);
        // A single billboard bay on the commercial strips. Its artwork is
        // square in world space even on the tapered upper volumes.
        // Akihabara tenants have individually fitted, two-sided poster bays
        // in edo-shopfronts. The Shibuya fashion banner uses its printed art.
        const area=edoArea(start),featured=area===0;
        if(featured&&((model.id==='parts-counter'&&v.base===0)||(model.id==='audio-arcade'&&v.base===2)||(model.id==='screen-corner'&&v.top===7))){
          const span=Math.min(1.85,(b-a)*.8,(top-Math.max(groundHeight,bottom))/256);
          const signStart=(a+b-span)/2,signEnd=signStart+span;
          if(span>0&&t>signStart&&s<signEnd){
            const l=Math.max(s,signStart),r=Math.min(t,signEnd),face=x-sign*5;
            const u=z=>.16+.62*(sign<0?(z-signStart)/span:(signEnd-z)/span);
            const floor=top-span*256*(.49-.035)/.62;
            paint([project(l,face,top),project(r,face,top),project(r,face,floor),project(l,face,floor)],
              white,'fashion',[[u(l),.035],[u(r),.035],[u(r),.49],[u(l),.49]],2);
          }
        }
        for(let j=1;j<profile.length;j++){
          const [u,h]=profile[j-1],[w,k]=profile[j];
          const tx=x+(back-x)*u,ty=x+(back-x)*w,lh=top+rise*h,rh=top+rise*k;
          paint([project(s,tx,lh),project(t,tx,lh),project(t,ty,rh),project(s,ty,rh)],
            tiledRoof?(h<k?sunlit:shaded):(h<k?roofLight:roofTint),tiledRoof?'kawara':null,
            tiledRoof?[[s-a,u*model.depth/256],[t-a,u*model.depth/256],[t-a,w*model.depth/256],[s-a,w*model.depth/256]]:null);
        }
        s=t;
      }
    }
  }
}
