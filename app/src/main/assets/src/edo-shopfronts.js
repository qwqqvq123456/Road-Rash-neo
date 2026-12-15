import {edoArea,edoParcelRise,parcelProjection} from './edo-buildings.js?v=city35';
import {EDO_DOOR_CLEAR_HEIGHT,EDO_GROUND_FLOOR_HEIGHT,edoFloorHeight} from './edo-building-scale.js';
import {edoRoadHalfWidth,edoSidewalkOuter} from './edo-road-profile.js?v=city-feedback28';
import {edoFixtureAtKerb} from './edo-street-furniture.js?v=city-feedback28';
import {edoPavementPlantBounds} from './edo-planting.js?v=city-feedback28';

import {districtSignMaterials,tenantUV} from './edo-district-signs.js?v=edo-street13';

export const shopfrontArt=['shopkeeper'];

const signboards=[
  ['電子部品','パーツ','#952a23','#fff0d5'],['音響専門','オーディオ','#284767','#f3e8cc'],
  ['江戸商会','商店街','#ede3cd','#333f52'],['甘味処','あさくさ','#d0be94','#634335'],
];
// Only the printed rectangles of the local artwork, measured on the plates.
// Glass, neighbouring stores, pavement and painted upper floors stay out.
const label=(skin,l,t,r,b)=>({skin,uv:[[l,t],[r,t],[r,b],[l,b]],aspect:(r-l)/(b-t)});
const campaigns=[
  [label('hobby',.154,.205,.80,.583),label('hobby',.155,.019,.799,.177)],
  [label('electronics',.128,.265,.853,.435),label('electronics',.13,.025,.859,.195)],
  [label('media',.153,.215,.871,.541),label('radio',.044,.126,.951,.333)],
  [label('center-gai',.283,.357,.814,.592),label('center-gai',.052,.659,.240,.776)],
  [label('sign-stack',.228,.056,.944,.302),label('sign-stack',.171,.775,.929,.835)],
  [label('electronics',.127,.448,.849,.718),label('parts',.062,.244,.770,.389)],
];
const advertisingBuildings=new Set(['parts-counter','showa-tenant','radio-annex','audio-arcade','pencil-office',
  'terraced-department','screen-corner','neighbourhood-cinema','loft-warehouse','design-school']);
const bladeUV=signboards.map((_,i)=>[[(i+.02)/4,.01],[(i+.98)/4,.01],[(i+.98)/4,.99],[(i+.02)/4,.99]]);
export function loadEdoShopfrontSigns(renderer){
  const canvas=document.createElement('canvas');canvas.width=384;canvas.height=384;
  const ctx=canvas.getContext('2d');
  for(const [i,[name,foot,background,ink]] of signboards.entries()){
    const x=i*96;
    ctx.fillStyle='#4e5354';ctx.fillRect(x,0,96,384);
    ctx.fillStyle=background;ctx.fillRect(x+3,3,90,378);
    const gloss=ctx.createLinearGradient(x,0,x+96,0);gloss.addColorStop(0,'#0002');
    gloss.addColorStop(.18,'#fff1');gloss.addColorStop(.8,'#fff0');gloss.addColorStop(1,'#0003');
    ctx.fillStyle=gloss;ctx.fillRect(x+3,3,90,378);
    ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='bold 64px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif';
    [...name].forEach((letter,j)=>ctx.fillText(letter,x+48,48+(j+.5)*252/name.length,82));
    ctx.fillRect(x+12,325,72,2);
    ctx.font='bold 15px sans-serif';ctx.fillText(foot,x+48,348,76);
  }
  const texture=renderer.texture(canvas);renderer.setTextureDetail(texture,0,true);
  renderer.perspectiveTextures.add(texture);
  return {'merchant-blades':{texture},...districtSignMaterials(renderer)};
}

// Original photographic plate. Keep a margin inside each of the six cells
// so oblique filtering cannot borrow a bright pixel from the next display.
const atlasUV=(column,row,left=0,top=0,right=1,bottom=1)=>{
  const u=x=>(column+.018+.964*x)/3,v=y=>(row+.018+.964*y)/2;
  return [[u(left),v(top)],[u(right),v(top)],[u(right),v(bottom)],[u(left),v(bottom)]];
};
const trays=[atlasUV(0,0),atlasUV(1,0),atlasUV(0,1),atlasUV(1,1)];
const trayEnds=trays.map(uv=>[[uv[0][0],uv[0][1]],
  [uv[0][0]+.095,uv[1][1]],[uv[0][0]+.095,uv[2][1]],[uv[3][0],uv[3][1]]]);
const directory=atlasUV(2,0);
const lanterns=atlasUV(2,1);
const shopNames=[atlasUV(2,0,.25,.032,.985,.21),atlasUV(2,0,.26,.278,.985,.46),
  atlasUV(2,0,.26,.52,.985,.70),atlasUV(2,0,.26,.76,.985,.94)];
const metal=[.34,.37,.38,1],wood=[.36,.24,.17,1],white=[1,1,1,1],
  shaded=[.76,.76,.73,1],dark=[.22,.22,.21,1],lip=[.66,.63,.57,1];
const electricFabrics=[[.62,.17,.12,1],[.21,.33,.45,1],[.69,.61,.42,1],[.29,.34,.3,1]];
const arcadeFabrics=[[.37,.22,.18,1],[.33,.37,.32,1],[.30,.32,.35,1],[.52,.39,.27,1]];
const food=new Set(['bakery','tea','soba','izakaya','coffee']);
const electronics=new Set(['parts','component-shop','media-store','workshop']);
const retail=new Set(['books','boutique','cinema','kusuri']);
const configurations=new WeakMap();

function shopsFor(lots){
  if(configurations.has(lots))return configurations.get(lots);
  const shops=[],lastMediaStation=[-100,-100],campaignNumber=[0,0];
  // The camera retailer and its red marquee belong to one side of the
  // railway district. The opposite row sells media, music and games.
  const postersBySide=[[0,1,5],[2,3,4]];
  const tenantBySide=[[3,1,4],[0,2,5]],lastTenant=[-100,-100],tenantIndex=[0,0];
  for(const lot of lots){
    if(lot.edge>=1250||lot.end-lot.start<1.05)continue;
    const area=edoArea(lot.start),name=lot.model.shop;
    const seed=(Math.imul(Math.floor(lot.start*97)+13*lot.sign,2654435761)>>>12);
    const market=area===2||area===3;
    const isFood=food.has(name),isElectronic=electronics.has(name);
    if(!(isFood||isElectronic||retail.has(name))||(!market&&seed%(area===5?7:4)!==0))continue;
    const bay=lot.model.volumes.filter(section=>section.base===0&&section.setback===0)
      .sort((a,b)=>(b.to-b.from)-(a.to-a.from))[0];
    if(!bay)continue;
    const span=lot.end-lot.start,start=lot.start+span*bay.from,end=lot.start+span*bay.to;
    if(end-start<1.1)continue;
    const electric=area===2&&(isElectronic||!isFood&&seed%3!==0);
    const traditional=area===3&&(isFood||name==='books');
    const rackSkin=electric?seed%2:isFood?3:2;
    const mount=bay.from+(bay.to-bay.from)*.15;
    const mountFloors=Math.max(...lot.model.volumes.filter(v=>v.from<=mount&&mount<=v.to&&v.setback<.03).map(v=>v.top));
    const roof=edoFloorHeight(mountFloors);
    const capRoof=edoFloorHeight(bay.top),lane=lot.sign>0?1:0;
    let campaign=null;
    if(lot.model.electric==null&&area===2&&advertisingBuildings.has(lot.model.id)&&capRoof>=edoFloorHeight(2)-5&&start-lastMediaStation[lane]>4.8){
      const posters=postersBySide[lane];
      campaign=campaigns[posters[campaignNumber[lane]++%posters.length]];
      lastMediaStation[lane]=start;
    }
    let tenant=null;
    if(lot.model.electric==null&&start>=752&&start<925&&electric&&capRoof>edoFloorHeight(2.8)&&start-lastTenant[lane]>6.4){
      tenant=tenantBySide[lane][tenantIndex[lane]++%3];lastTenant[lane]=start;
    }
    shops.push({lot,start,end,seed,electric,traditional,rackSkin,roof,capRoof,campaign,tenant,
      hasRack:electric||traditional||isFood&&seed%2===0,
      blade:lot.model.electric==null&&(electric||market&&seed%3===0),awning:electric||traditional||isFood});
  }
  shops.sort((a,b)=>a.start-b.start);
  configurations.set(lots,shops);
  return shops;
}

// People waiting at an office entrance and customers looking into a shop
// stay on the frontage side of the through traffic. Anchor them to an
// actual shop bay, including the offset of its wall on a bend.
export function edoFrontagePeople(lots,cast,roadRoute){
  const counters=new Map(shopsFor(lots).filter(shop=>shop.hasRack).map(shop=>[shop.lot,shop]));
  const waiting=[],next=[104,112];
  for(const lot of lots){
    const {start,end,edge,sign,model}=lot,lane=Number(sign>0),counter=counters.get(lot);
    if(start<next[lane]||start>=1548||edge>950||(!counter&&model.shop!=='office-entry'))continue;
    const s=counter?counter.start+(counter.end-counter.start)*.79:start+(end-start)*.35;
    if(edoFixtureAtKerb(s,sign,.9))continue;
    const wall=parcelProjection(lot,(station,x)=>Math.abs(x))(s,sign*edge,0);
    const outside=edoSidewalkOuter(s,sign);
    const x=Math.min(outside-26,wall-(counter?107:70));
    if(x<edoRoadHalfWidth(s)+62||wall-x>185)continue;
    if(edoPavementPlantBounds(s-.06,s+.23,sign).some(p=>p.outer>=x-26&&p.inner<=x+8))continue;
    const i=waiting.length,z=Math.round(s*256);
    const add=(who,station,offset,mirror)=>waiting.push({id:'edo-frontage-'+waiting.length,kind:'person',
      model:who,plaza:true,roadRoute,progress:station,lateral:Math.round(sign*offset*256),
      height:16*256,heading:0,action:'Stnd',actionTick:0,contact:{type:32},facingMirror:mirror});
    const profile=cast.profiles[i%cast.profiles.length];
    add(counter?profile:cast.commuters[i%cast.commuters.length],z,x,sign<0);
    if(!counter&&i%3!==1)add(profile,z+42,x-18,sign>0);
    next[lane]=s+9+(i*7)%13;
  }
  return waiting;
}

export function drawEdoShopfronts(lots,near,limit,projectRoad,paint){
  const shops=shopsFor(lots),horizon=Math.min(limit,near+54);
  let lo=0,hi=shops.length;
  while(lo<hi){const mid=(lo+hi)>>1;if(shops[mid].start<near-6)lo=mid+1;else hi=mid;}
  for(let i=lo;i<shops.length&&shops[i].start<horizon;i++){
    const {lot,start,end,seed,electric,traditional,rackSkin,roof,capRoof,campaign,tenant,hasRack,blade,awning}=shops[i];
    if(end<=near)continue;
    const along=parcelProjection(lot,projectRoad);
    // x is the overhang towards the kerb. The original door is at 0; even
    // the deepest fitting occupies less than 1.7 m of the merchant's edge.
    const p=(s,x,h)=>along(s,lot.sign*(lot.edge-x),h);
    const side=(a,b,x,low,high,color,uv=null,skin='shopkeeper')=>{
      if(b<=near||b<=a)return;
      if(a<near){
        const keep=(b-near)/(b-a);
        if(uv){
          const u=lot.sign<0?uv[1][0]+keep*(uv[0][0]-uv[1][0]):uv[0][0]+keep*(uv[1][0]-uv[0][0]);
          uv=lot.sign<0?[[u,uv[0][1]],uv[1],uv[2],[u,uv[3][1]]]:[uv[0],[u,uv[1][1]],[u,uv[2][1]],uv[3]];
        }
        a=near;
      }
      const l=lot.sign<0?a:b,r=lot.sign<0?b:a;
      paint([p(l,x,high),p(r,x,high),p(r,x,low),p(l,x,low)],color,uv?skin:null,uv);
    };
    const endFace=(s,x,y,low,high,color,uv=null,skin='shopkeeper',layer=0)=>{
      if(s<near)return;
      const l=lot.sign<0?x:y,r=lot.sign<0?y:x;
      paint([p(s,l,high),p(s,r,high),p(s,r,low),p(s,l,low)],color,uv?skin:null,uv,layer);
    };
    const surface=(a,b,x,y,innerHeight,outerHeight,color)=>{
      a=Math.max(near,a);
      if(b>a)paint([p(a,x,innerHeight),p(b,x,innerHeight),p(b,y,outerHeight),p(a,y,outerHeight)],color,null);
    };
    const length=end-start,place=f=>start+length*f;
    const head=16+Math.max(edoParcelRise(lot,start),edoParcelRise(lot,end))+EDO_DOOR_CLEAR_HEIGHT;
    const fabric=(electric?electricFabrics:arcadeFabrics)[seed%4];
    if(tenant!==null){
      // Mount a multi-floor tenant sign on the exposed approach wall.
      // A narrow parcel that already has a poster uses its long street face.
      const low=EDO_GROUND_FLOOR_HEIGHT+28,high=Math.min(capRoof-13,low+880);
      const width=(high-low)/4,outer=campaign?-Math.min(lot.model.depth*.8,550)-10:-12;
      const inner=outer-width;
      if(-inner<lot.model.depth-2){
        endFace(start,inner-4,outer+4,low-4,high+4,metal,null,null,1);
        endFace(start,inner,outer,low,high,white,tenantUV(tenant),'akiba-tenants',2);
      }else{
        const b=place(.965),a=b-width/256;
        side(a,b,12,low,high,white,tenantUV(tenant),'akiba-tenants');
      }
    }
    if(campaign){
      const [poster,header]=campaign;
      // A second-floor media bay runs across the exposed return and wraps
      // the corner. The rider sees its end before drawing level with it.
      const bottom=EDO_GROUND_FLOOR_HEIGHT+43,available=capRoof-14-bottom;
      const width=Math.min(lot.model.depth*.78,530,(available-5)/(1/poster.aspect+1/header.aspect));
      const deck=bottom+width/poster.aspect,top=deck+5+width/header.aspect;
      const front=-8,back=front-width;
      endFace(start,back-4,front+4,bottom-4,top+4,metal,null,null,1);
      endFace(start,back,front,bottom,deck,white,poster.uv,poster.skin,2);
      endFace(start,back,front,deck+5,top,white,header.uv,header.skin,2);
      const a=place(.018),b=Math.min(place(.94),a+width/256);
      const cityWidth=(b-a)*256,cityDeck=bottom+cityWidth/poster.aspect;
      side(a,b,9,bottom-4,cityDeck+7,metal);
      side(a,b,11,bottom,cityDeck,white,poster.uv,poster.skin);
      side(a,b,10,cityDeck+5,cityDeck+5+cityWidth/header.aspect,white,header.uv,header.skin);
    }
    if(blade){
      const s=place(.15),width=electric?69:51,base=Math.min(roof-40,head+(electric?44:21));
      const cap=Math.min(roof-6,base+4*(width-12));
      const tall=cap-base>1.8*(width-12);
      const uv=tall?bladeUV[electric?seed%2:traditional?3:2]:electric?directory:shopNames[seed%4];
      const skin=tall?'merchant-blades':'shopkeeper';
      // Visible from the incoming traffic: two-sided, perpendicular tenant
      // sign on a short wall bracket, clear of heads and the entrance.
      surface(s,s+.045,0,13,cap-8,cap-8,metal);
      endFace(s,12,width,base,cap,white,uv,skin);
      side(s,s+.055,width,base,cap,metal);
      endFace(s+.055,12,width,base,cap,shaded,uv,skin);
    }
    if(electric&&roof>EDO_GROUND_FLOOR_HEIGHT+60&&seed%3!==0){
      const a=place(.22),b=Math.min(place(.94),a+.95);
      const base=EDO_GROUND_FLOOR_HEIGHT-1;
      side(a,b,6,base,base+40,white,shopNames[seed%4]);
      endFace(a,0,6,base,base+40,metal);
    }
    if(awning){
      const a=place(.17),b=Math.min(place(.93),a+(traditional?2.2:1.75));
      const reach=traditional?75:63,high=Math.min(roof-5,head+(traditional?63:48)),low=high-15;
      // At shutter height the deck projects into space. A fabric valance
      // and the shaded underside make its depth legible from the saddle.
      surface(a,b,2,reach,high,low,fabric);
      surface(a,b,2,reach,high-5,low-5,dark);
      side(a,b,reach,low-10,low,fabric);
      endFace(a,4,reach,low-7,low,fabric);
      if(traditional&&a<near+29&&low-42>=head){
        // Real chochin are roughly head-width. Hang small groups at each
        // end of the eave, clear of the shop door and its opening height.
        for(const z of [a+.07,b-.32])side(z,z+.25,reach-3,low-42,low,white,lanterns);
      }
    }
    if(!hasRack||start>near+33)continue;
    // The doorway is offset 35% into the bay. The stock sits in the last
    // bay, leaving the actual entrance and the pedestrian passage free.
    const b=place(.94),a=b-Math.min(.62,length*.28),outer=electric?67:58;
    const base=16+Math.max(edoParcelRise(lot,a),edoParcelRise(lot,b)),top=base+(electric?66:49);
    const rackFrame=electric?metal:wood;
    side(a,b,outer,base+5,top,white,trays[rackSkin]);
    endFace(a,24,outer,base+5,top,shaded,trayEnds[rackSkin]);
    surface(a,b,24,outer,top,top,rackFrame);
    side(a,b,outer+1,top-2,top,lip);
    side(a,b,outer,base,base+5,rackFrame);
  }
}
