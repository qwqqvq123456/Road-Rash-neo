import {EDO_DOOR_CLEAR_HEIGHT} from './edo-building-scale.js';
// The fixed-tick clock is 60 Hz. Track samples are 4.8768 m with 256 native units per sample.
const unitsPerMetre=256/4.8768,carPitch=20*unitsPerMetre,extent=5600;
const silver=[.89,.9,.91,1],steel=[.28,.32,.32,1],under=[.21,.23,.24,1];
const concreteSide=[.46,.47,.45,1],white=[1,1,1,1];
const sideTint=[.88,.86,.82,1];
const tenantDoors={'component-shop':.67,'media-store':.71,radio:.48,ramen:.43,'shutter-house':.73,books:.44,kusuri:.74};
export const railArt=['sobu-side','sobu-cab','tobu-side','tobu-cab','rail-concrete'];
export const edoRailSites=[
  {id:'sobu',sample:782,cars:10,kph:48,height:394,bridge:'rail'},
  {id:'tobu',sample:1445,cars:6,kph:39,height:442,bridge:null},
];
export const railParcelConflict=(start,end)=>edoRailSites.some(site=>start<site.sample+1.13&&end>site.sample-1.13);

// Run all the way off the viaduct before the next service enters from that end.
export function railCarsAt(site,tick){
  const cars=[],speed=site.kph/3.6*unitsPerMetre/60;
  const routeLength=extent*2+site.cars*carPitch+3000;
  for(const direction of [1,-1]){
    // Opposite leading cabs enter the street opening at different times.
    // Reverse the leading service at Oshiage so a flying visit sees both directions.
    const first=direction===(site.id==='sobu'?1:-1);
    const offset=extent-speed*200-(first?0:1450);
    const distance=((tick*speed+offset)%routeLength+routeLength)%routeLength;
    for(let i=0;i<site.cars;i++){
      const center=direction*(-extent+distance-i*carPitch-carPitch/2);
      const x0=center-carPitch*.493,x1=center+carPitch*.493;
      if(x0>=extent||x1<=-extent)continue;
      cars.push({x0,x1,direction,cabLeft:i===(direction>0?site.cars-1:0),
        cabRight:i===(direction>0?0:site.cars-1)});
    }
  }
  return cars;
}

export function drawEdoRail(near,limit,project,paint,tick,viewportWidth){
  for(const site of edoRailSites){
    if(site.sample+1.08<=near||site.sample-1.08>=limit)continue;
    const s=site.sample,deck=site.height;
    const nearZ=Math.max(near,s-1.06),farZ=s+1.06;
    // Slice at the near plane in station space. Trim the lateral ends where the approach leaves the set.
    const face=(z,x0,x1,base,top,tint,skin=null,u0=0,u1=1,v0=0,v1=1)=>{
      if(z<near)return;
      const l=Math.max(-extent,x0),r=Math.min(extent,x1);
      if(l>=r)return;
      const u=x=>u0+(u1-u0)*(x-x0)/(x1-x0);
      const a=project(z,l,top),b=project(z,r,top);
      if(!a||!b||a.x<0&&b.x<0||a.x>viewportWidth&&b.x>viewportWidth)return;
      paint([a,b,project(z,r,base),project(z,l,base)],tint,skin,[[u(l),v0],[u(r),v0],[u(r),v1],[u(l),v1]]);
    };
    const cap=(x,z0,z1,base,top,tint,skin=null)=>{
      if(x<=-extent||x>=extent||z1<=near)return;
      const a=Math.max(near,z0);
      paint([project(a,x,top),project(z1,x,top),project(z1,x,base),project(a,x,base)],tint,skin);
    };
    const deckPlane=(x0,x1,z0,z1,y,tint)=>{
      if(z1<=near)return;
      const a=Math.max(near,z0),l=Math.max(-extent,x0),r=Math.min(extent,x1);
      if(r<=l)return;
      paint([project(z1,l,y),project(z1,r,y),project(a,r,y),project(a,l,y)],tint);
    };
    // Four street-side piers and the approach bents hold a continuous double-track deck.
    for(const x of [-4850,-2820,-800,800,2820,4850]){
      const l=x-45,r=x+45,z0=s-.89,z1=s+.89;
      face(z0,l,r,10,deck-58,white,'rail-concrete');
      cap(x<0?r:l,z0,z1,10,deck-58,[.83,.84,.83,1],'rail-concrete');
      face(z0-.06,l-23,r+23,deck-93,deck-55,[.52,.53,.51,1]);
    }
    if(site.id==='sobu'){
      // The rail deck spans the boulevard. Outboard of the pavements,
      // small tenants occupy its underside, with a service passage
      // between blocks. Windows and counters stay below the girders.
      const shops=['component-shop','media-store','radio','ramen','shutter-house','books','kusuri','radio'];
      for(const side of [-1,1]){
        for(let i=0;i<8;i++){
          const inner=1000+i*425+(i>=4?280:0),outer=inner+420;
          const left=side<0?-outer:inner,right=side<0?-inner:outer;
          const skin=shops[side<0?i:7-i],front=s-.81,top=deck-74;
          const sill=16,photoHeight=EDO_DOOR_CLEAR_HEIGHT/tenantDoors[skin];
          const fascia=Math.min(top-13,sill+photoHeight*.98),vTop=Math.max(0,.98-(fascia-sill)/photoHeight);
          face(front,left,right,sill,fascia,sideTint,skin,0,1,vTop,.98);
          face(front,left,right,fascia,top,concreteSide,'rail-concrete');
          face(front-.015,left+7,right-7,fascia,fascia+8,steel);
          if(!i||i===4)cap(side*inner,front,s+.85,sill,top,concreteSide,'rail-concrete');
        }
      }
      // On the station side the market opens under the span. The old sign
      // sits over the shop doors, well below the rail track's parapet.
      face(s-.94,1000,1530,deck-137,deck-52,white,'radio-market');
    }
    deckPlane(-extent,extent,nearZ,farZ,deck-62,under);
    for(let x=-extent;x<extent;x+=320){
      const right=Math.min(x+320,extent);
      face(s-1.06,x,right,deck-62,deck+3,site.bridge?white:[.94,.95,.95,1],site.bridge??'rail-concrete');
    }
    face(s-1.062,-extent,extent,deck+3,deck+9,site.bridge?steel:concreteSide);
    deckPlane(-extent,extent,nearZ,farZ,deck,[.36,.34,.32,1]);
    for(const offset of [-.53,.53]){
      for(const rail of [-.15,.15]){
        const z=s+offset+rail;
        face(z,-extent,extent,deck,deck+6,steel);
        deckPlane(-extent,extent,z,z+.018,deck+6,silver);
      }
    }
    // The mast and contact wires occupy their own depth, in front of or behind a passing consist.
    for(const x of [-4090,-2045,0,2045,4090]){
      const z=s+1.01,y=deck+292;
      face(z,x-6,x+6,deck,y,steel);
      cap(x,z-1.74,z,y-7,y,steel);
      if(site.id==='sobu'){
        // Steel portals span both tracks. Looking along the street the
        // crossbeams recede in depth, with both feet on the viaduct.
        const front=s-1.015;
        face(front,x-5,x+5,deck,y,steel);
        cap(x,front,z,y-24,y-20,steel);
        for(const wire of [-.53,.53]){
          face(s+wire,x-5,x+5,y-14,y-1,[.73,.75,.7,1]);
        }
      }
    }
    for(const off of [-.53,.53]){
      face(s+off,-extent,extent,deck+275,deck+278,steel);
      if(site.id==='sobu'){
        const z=s+off;
        face(z,-extent,extent,deck+287,deck+289,steel);
        for(let x=-5100;x<=5100;x+=510)face(z,x-1.5,x+1.5,deck+277,deck+288,steel);
      }
    }
    for(const car of railCarsAt(site,tick)){
      const {x0,x1,direction,cabLeft,cabRight}=car;
      const z=s+direction*.53,z0=z-.295,z1=z+.295;
      if(z1<=near)continue;
      const body=deck+49,eave=deck+188;
      face(z0,x0,x1,body,eave,white,site.id+'-side');
      const carEnd=x0+x1<0?x1:x0;
      const isCab=carEnd===x1?cabRight:cabLeft;
      cap(carEnd,z0,z1,body,eave,isCab?white:steel,isCab?site.id+'-cab':null);
      deckPlane(x0,x1,z0,z1,eave,silver);
      const mid=(x0+x1)/2;
      // Rooftop HVAC, underframe and bogies are separate from the carbody so daylight shows below the sill.
      face(z0+.055,mid-126,mid+126,eave,eave+16,[.63,.66,.65,1]);
      face(z0+.045,x0+100,x1-98,deck+25,body,under);
      for(const ax of [x0+133,x1-133])face(z0+.04,ax-57,ax+57,deck+6,body,steel);
    }
  }
}
