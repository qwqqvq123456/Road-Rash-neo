// Visual replacements for the City CAR slots inherited by the NYC route.
// Slots keep their original forward, opposing and crossing eligibility.
import {nycFleetExpansion,nycExpandedVehicle} from './nyc-fleet-expansion.js?v=1.47';
import {edoFleetDefaults,edoFallbackVehicle} from './edo-traffic-fleet.js?v=city-feedback28';
const models=[
  'accord','camry-cab','accord','suburban','rav4-cab','accord',
  'suburban','interceptor','accord','rav4-cab','camry-cab','accord',
];
const baseDirectory='nyc-cars131',extraDirectory='nyc-cars132-views';
// Use a byte already rolled for this car when it spawned. The look stays
// with the actor through turns, stops and changes in render order.
const bodyStyles={
  accord:['accord','prius','model3','es','outback','crv',
    'union-liftback','orchard-fastback','canal-compact','soho-mini','lexington-wagon','riverside-estate',
    'park-avenue-limo','queens-towncar','essex-electric'],
  suburban:['suburban','wrangler','transit','f150','outback','crv',
    'bowery-crossover','hudson-4x4','bronx-utility','red-hook-singlecab','greenpoint-panel','midtown-shuttle','chelsea-delivery','flatbush-minivan'],
  'camry-cab':['camry-cab','sienna-cab','nv200-cab','uptown-hybrid-cab','borough-access-cab'],
  'rav4-cab':['rav4-cab','sienna-cab','nv200-cab','uptown-hybrid-cab','borough-access-cab'],
};
const fleetDirectory='nyc-cars133';
const sports=['bleecker-coupe','garnet-evo'];
for(const [id,sheet,,,category] of nycFleetExpansion){
  if(category==='bus')continue;
  if(sheet==='city-sports'||id.startsWith('aventador-')){sports.push(id);continue;}
  if(category==='taxi')for(const name of ['camry-cab','rav4-cab'])bodyStyles[name].push(id);
  else bodyStyles[category==='car'?'accord':'suburban'].push(id);
}
export function nycCarStyle(modelIndex,appearance=0){
 const original=models[modelIndex],pool=bodyStyles[original];
 if(original==='accord'&&appearance>=256-sports.length)return sports[255-appearance];
 return pool?pool[appearance%pool.length]:original;
}
export function nycCarContact(modelIndex,appearance,original){
 const spec=nycExpandedVehicle.get(nycCarStyle(modelIndex,appearance));
 return spec?.category==='bus'?{...original,halfWidth:0x5c00,
   halfLength:Math.round(spec.length/4.8768*128),halfHeight:0x5200,weight:12500}:original;
}
const turn=0x1000000;
const bodyScale=0x140;
const baseAngles=[0,45,90,135,180];
const angleUnits=degrees=>Math.round(degrees*turn/360);

function atlasViews(frames,image){
  return frames.flatMap((frame,i)=>{
    const degrees=frame.angle??baseAngles[i];
    const angle=angleUnits(degrees),view={...frame,image,angle,mirror:false};
    return [45,90,135].includes(degrees)?[view,{...view,angle:-angle,mirror:true}]:[view];
  });
}

// The packing tool puts equal padding above the roof and below the tyres.
// Target roof heights in the NYC scene. A standing original rider is ~126 units.
// Width and the wheel-to-road anchor follow the same scale at every heading.
const roofHeightByModel=new Map([
  [82,'aventador-grey aventador-white aventador-black aventador-orange aventador-red aventador-blue aventador-lime'],
  [91,'garnet-evo gt3-red roadster-blue bleecker-coupe'],
  [99,'m4-grey orchard-fastback model3'],
  [104,'accord camry-cab prius es union-liftback canal-compact park-avenue-limo queens-towncar essex-electric uptown-hybrid-cab city-taupe corolla-champagne camry-pearl civic-silver executive-graphite executive-white s-class-black'],
  [110,'uptown-fit metro-hatch golf-estate lexington-wagon riverside-estate soho-mini'],
  [117,'outback outback-navy rav4-cab crv bowery-crossover forest-white tiguan-navy'],
  [126,'wrangler sienna-cab flatbush-minivan odyssey-graphite highlander-cab highlander-black q7-navy interceptor'],
  [135,'suburban f150 hudson-4x4 bronx-utility red-hook-singlecab microvan-blue flatbed-white nv200-cab borough-access-cab'],
  [151,'greenpoint-panel'],
  [176,'transit midtown-shuttle sprinter-panel'],
  [195,'chelsea-delivery'],
  [125,'edo-jpn-taxi'],
  [210,'edo-city-bus'],
].flatMap(([height,ids])=>ids.split(' ').map(id=>[id,height])));

function calibrate(views,id){
  for(const view of views){
    view.angle=(view.angle+turn)%turn;
    const pad=view.height-view.ground;
    view.bodyHeight=view.height-2*pad;
    view.bodyWidth=view.width-2*(view.paddingX??pad);
  }
  views.sort((a,b)=>a.angle-b.angle);
  const roofHeight=roofHeightByModel.get(id);
  const meanHeight=(views[0].bodyHeight+views[views.length/2].bodyHeight)/2;
  for(const view of views)view.paintScale=roofHeight?roofHeight/(meanHeight*bodyScale/256):1;
  return views;
}

export async function loadNYCCarArt(renderer,get,{edo=false}={}){
  const [original,additional,expansion,city,reference,edoVehicles]=await Promise.all([
    get(`/public/assets/${baseDirectory}/manifest.json`),
    get(`/public/assets/${extraDirectory}/manifest.json`),
    get(`/public/assets/${fleetDirectory}/manifest.json`),
    get('/public/assets/nyc-cars143/manifest.json'),
    get('/public/assets/nyc-cars147/manifest.json?v=1.51'),
    edo?get('/public/assets/edo-vehicles/manifest.json?v=edo-fleet13'):null,
  ]);
  const load=async(directory,file,version)=>{
    const image=await renderer.load(`${directory}/${file}`,false,version);
    renderer.setTextureDetail(image.texture,0,true);
    return image;
  };
  const loaders=new Map();
  for(const [id,car] of Object.entries(original)){
    const extra=additional[id];
    loaders.set(id,async()=>{
      const [image,extraImage]=await Promise.all([
        load(baseDirectory,car.file,'1.31'),load(extraDirectory,extra.file,'1.32'),
      ]);
      return calibrate([...atlasViews(car.frames,image),...atlasViews(extra.frames,extraImage)],id);
    });
  }
  for(const [catalog,directory,version] of [[expansion,fleetDirectory,'1.33'],[city,'nyc-cars143','1.43'],[reference,'nyc-cars147','1.51'],[edoVehicles??{},'edo-vehicles','edo-fleet13']]){
    for(const [id,car] of Object.entries(catalog)){
      if(nycExpandedVehicle.get(id)?.category==='bus')continue;
      loaders.set(id,async()=>calibrate(atlasViews(car.frames,await load(directory,car.file,version)),id));
    }
  }
  if(!renderer.mobileArt)return Object.fromEntries(await Promise.all([...loaders].map(async([id,read])=>[id,await read()])));

  // Always have a matching body type ready for an oncoming car. Less common
  // paintwork streams when visible and is reused while the car is in view.
  const baseIds=edo?edoFleetDefaults:[...new Set(models)];
  const basic=Object.fromEntries(await Promise.all(baseIds.map(async id=>[id,await loaders.get(id)()])));
  const visible=new Map(),pending=new Set(),retryAfter=new Map();
  return {get(id,originalId){
    if(basic[id])return basic[id];
    const ready=visible.get(id);
    if(ready){visible.delete(id);visible.set(id,ready);return ready;}
    if(loaders.has(id)&&pending.size<2&&!pending.has(id)&&Date.now()>=(retryAfter.get(id)??0)){
      pending.add(id);
      loaders.get(id)().then(views=>{
        visible.set(id,views);
        if(visible.size>12){
          const [oldest,oldViews]=visible.entries().next().value;
          visible.delete(oldest);
          for(const texture of new Set(oldViews.map(view=>view.image.texture))){
            renderer.textureDetails.delete(texture);renderer.gl.deleteTexture(texture);
          }
        }
      }).catch(()=>retryAfter.set(id,Date.now()+30000)).finally(()=>pending.delete(id));
    }
    return basic[edo?edoFallbackVehicle(id):originalId];
  }};
}

export function nycCarFrame(fleet,modelIndex,viewYaw,appearance=0,appearanceId=null){
  const original=models[modelIndex];
  const id=appearanceId??nycCarStyle(modelIndex,appearance);
  const views=fleet?.get?fleet.get(id,original):fleet?.[id]??fleet?.[original];
  if(!views)return null;
  const yaw=viewYaw&(turn-1);
  const next=views.findIndex(v=>v.angle>yaw);
  const right=views[next<0?0:next],left=views[next<0?views.length-1:next-1];
  const arc=(right.angle-left.angle+turn)%turn;
  const t=(yaw-left.angle)/arc;
  const frame=t<.5?left:right;
  // Choose the painted view at the midpoint, but project a continuous body
  // envelope. Cropped transparent margins must never count as car height.
  const facing=(1-Math.cos(yaw*2*Math.PI/turn))/2;
  const front=views[views.length/2],rear=views[0];
  const height=rear.bodyHeight+(front.bodyHeight-rear.bodyHeight)*facing;
  const leftAspect=left.bodyWidth/left.bodyHeight,rightAspect=right.bodyWidth/right.bodyHeight;
  const width=height*(leftAspect+(rightAspect-leftAspect)*t);
  const sx=width/frame.bodyWidth*frame.paintScale,sy=height/frame.bodyHeight*frame.paintScale;
  return {image:frame.image,uvRect:frame.uv,sourceScale:bodyScale,
    canvasWidth:frame.width*sx,canvasHeight:frame.height*sy,
    anchorX:frame.width*sx*.5,anchorY:frame.ground*sy,mirror:frame.mirror};
}
