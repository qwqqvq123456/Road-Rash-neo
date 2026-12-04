import {flatironBuilding} from './nyc-flatiron.js?v=1.18';
import {empireStateSite,empireStateTiers,empireTextureScale} from './nyc-empire.js?v=1.19';
import {geoPoint} from './nyc-bridge-landmarks.js?v=1.52';
// Surveyed OSM footprints; separately authored massing for major towers.
// Heights remain metres in this catalogue, converted once to PC road units.
const profiles={
 86121621:{name:'Bank of America Tower',height:366,form:'curtain',tone:[199,20,52],tiers:[[0,33,1],[33,194,.79],[194,235,.69,.04],[235,265,.57,.08],[265,287,.35,.14],[287,366,.018,.22]],slopingTier:3},
 265302059:{name:'Bush Tower',height:132,form:'artdeco',tone:[28,19,43],tiers:[[0,22,1],[22,101,.75],[101,117,.67],[117,126,.53],[126,132,.41]]},
 628329219:{name:'Marble Collegiate Church',height:36.6,form:'limestone',tone:[34,16,63],tiers:[[0,15,1],[15,22,.34,-.23],[22,27,.24,-.23],[27,32,.15,-.23],[32,36.6,.06,-.23]]},
 575213527:{name:'New York City Hall',height:36.6,form:'limestone',tone:[35,17,71],tiers:[[0,15,1],[15,18,.94],[18,21,.46],[21,28,.15],[28,32,.12],[32,35,.085],[35,36.6,.04]]},
 575213948:{name:'Tweed Courthouse',height:25,form:'limestone',tone:[38,11,68],tiers:[[0,6,1],[6,20,.98],[20,22,1],[22,25,.84]]},
 34633854:{name:'Empire State Building',height:443.2,form:'limestone',tone:[38,12,64],tiers:[[0,60,1],[60,92,.80],[92,260,.54],[260,320,.40],[320,381,.24],[381,419,.09],[419,443.2,.018]]},
 265302075:{name:'1407 Broadway',height:165,form:'ribbon',tone:[36,9,52],tiers:[[0,45,1],[45,90,.84],[90,125,.67],[125,158,.51],[158,165,.4]],estimate:'43 storeys; massing height estimated'},
 265302172:{name:'1400 Broadway',height:139,form:'artdeco',tone:[32,19,56],tiers:[[0,40,1],[40,78,.82],[78,110,.66],[110,139,.48]],estimate:'37 storeys; massing height estimated'},
 75363809:{name:'Woolworth Building',height:241,form:'limestone',tone:[39,12,66],tiers:[[0,105,1],[105,165,.49],[165,196,.38],[196,218,.27],[218,235,.17],[235,241,.06]]},
 264768910:{name:'One Madison',height:188,form:'curtain',tone:[32,14,32],tiers:[[0,28,1],[28,65,.72],[65,90,.83],[90,116,.72],[116,145,.86],[145,188,.72]]},
 264768930:{name:'45 East 22nd Street',height:237,form:'curtain',tone:[204,22,48],tiers:[[0,32,.56],[32,110,.68],[110,160,.80],[160,201,.91],[201,237,1]]},
 261499928:{name:'56 Leonard',height:250,form:'balconies',tone:[205,13,56],tiers:Array.from({length:12},(_,i)=>[i*250/12,(i+1)*250/12,.64+(i*7%5)*.065,(i%3-1)*.12])},
 788269399:{name:'Ritz-Carlton NoMad',height:176.8,form:'fins',tone:[34,16,42],tiers:[[0,20,1],[20,156,.62],[156,176.8,.50]]},
 541143884:{name:'Virgin Hotel NoMad',height:145.085,form:'curtain',tone:[210,18,40],tiers:[[0,24,1],[24,135,.65],[135,145.085,.60]]},
 289884123:{name:'33 Thomas Street',height:170,form:'fins',tone:[33,7,47],tiers:[[0,24,1],[24,158,.91],[158,170,.85]]},
};
export function nycHighrises(data){
 const route=data.route,unit=256/data.metresPerSample,chosen=new Set(),towers=[];
 const surveyedDetour=new Set(data.loop?data.nativeBuildings.filter(b=>b.id.startsWith('loop-brooklyn-')).map(b=>b.osmId):[]);
 const roadPoint=(point,start,end,legacy)=>{
  let best=null;
  for(let i=start;i<end;i++){
   if(legacy&&data.loop&&(data.loop.legacySample(i)===null||data.loop.legacySample(i+1)===null))continue;
   const [a,b]=[route[i],route[i+1]],dx=b[0]-a[0],dy=b[1]-a[1],ll=dx*dx+dy*dy;
   if(!ll)continue;
   const t=Math.max(0,Math.min(1,((point[0]-a[0])*dx+(point[1]-a[1])*dy)/ll));
   const x=point[0]-a[0]-t*dx,y=point[1]-a[1]-t*dy,d=x*x+y*y;
   if(!best||d<best.distance)best={progress:(i+t)*256,lateral:(x*dy-y*dx)/Math.sqrt(ll)*unit,distance:d};
  }return best;
 };
 const sources=data.buildings.map(source=>({source,inbound:false}));
 const empire=data.loop&&data.buildings.find(b=>b.id===34633854);
 if(empire)sources.push({source:empire,inbound:true});
 for(const {source,inbound} of sources){
  const spec=profiles[source.id],height=spec?.height??source.height;
  if(height<100&&!spec)continue;
  const project=inbound?point=>roadPoint(point,data.loop.returnStart,data.loop.square[0],false):
   point=>roadPoint(point,data.parkApproach?.route.length??0,route.length-1,true);
  const center=project(source.center);
  if(center.progress<((data.parkApproach?.route.length??0)+240)*256&&!spec||center.distance>650**2)continue;
  if(data.loop&&center.progress/256>=data.loop.brooklyn[1]-12&&surveyedDetour.has(source.id))continue;
  if(source===empire){
   const station=Math.floor(center.progress/256);
   const a=route[station-2],b=route[station+2],angle=Math.atan2(b[0]-a[0],b[1]-a[1]);
   const ex=Math.sin(angle),ez=Math.cos(angle),side=Math.sign(center.lateral)||1;
   const [x,z]=geoPoint(data,...empireStateSite);
   const actual=project([x,z]);
   const tiers=empireStateTiers(x,z);
   const along=([u,v])=>actual.progress+((u-x)*ex+(v-z)*ez)*unit;
   const across=([u,v])=>actual.lateral+((u-x)*ez-(v-z)*ex)*unit;
   const nearest=Math.min(...tiers.flatMap(part=>part.outline.map(p=>side*across(p))));
   const setback=side*Math.max(0,850-nearest);
   for(const {id,bottom,top,material,outline} of tiers){
    const [bay,row]=empireTextureScale[material];
    towers.push({
     id:`highrise-${inbound?'return-':''}${source.id}-${id}`,osmId:source.id,name:spec.name,
     baseHeight:20+bottom*40,height:(top-bottom)*40,stories:Math.max(1,Math.round((top-bottom)/4)),
     footprint:outline.map(p=>({progress:along(p),lateral:across(p)+setback})),
     distant:true,skyline:true,plotSide:0,landmarkFacade:true,facadeStyle:'stone',
     elevation:['limestone',...spec.tone,3],
     wallMaterials:outline.map(()=>material),wallGroups:outline.map((_,i)=>i),wallBands:{},
     facadeRepeat:{bay:bay*unit,rows:(top-bottom)/row},
     source:'Empire State Building, NYC LPC designation',
    });
   }
   chosen.add(source.id);
   continue;
  }
  let footprint=source.polygon.map(project).map(({progress,lateral})=>({progress,lateral}));
  // Keep surveyed setbacks but clear the broadened event roadway.
  const side=center.lateral<0?-1:1,edge=850;
  const nearest=Math.min(...footprint.map(p=>side*p.lateral));
  if(nearest<edge)footprint=footprint.map(p=>({...p,lateral:p.lateral+side*(edge-nearest)}));
  const cx=footprint.reduce((s,p)=>s+p.lateral,0)/footprint.length,cp=footprint.reduce((s,p)=>s+p.progress,0)/footprint.length;
  // Simplify large survey polygons to four fixed walls for distant towers;
  // preserve each actual frontage extent, rather than arbitrary block sizes.
  const x0=Math.min(...footprint.map(p=>p.lateral)),x1=Math.max(...footprint.map(p=>p.lateral));
  const p0=Math.min(...footprint.map(p=>p.progress)),p1=Math.max(...footprint.map(p=>p.progress));
  if(data.loop&&(p1-p0<128||p1-p0>92*256||!inbound&&
    (data.loop.legacySample(p0/256)===null||data.loop.legacySample(p1/256)===null)))continue;
  chosen.add(source.id);
  footprint=[{progress:p0,lateral:x0},{progress:p0,lateral:x1},{progress:p1,lateral:x1},{progress:p1,lateral:x0}];
  const tiers=spec?.tiers??[[0,height,1]],form=spec?.form??(source.material===2?'curtain':'artdeco'),tone=spec?.tone??[38,12,55];
  for(const [i,[bottom,top,scale,offset=0]] of tiers.entries()){
   const id=`highrise-${inbound?'return-':''}${source.id}-${i}`;
   towers.push({id,osmId:source.id,name:spec?.name??source.name,baseHeight:20+bottom*40,height:(top-bottom)*40,
    roofOffsets:spec?.slopingTier===i?[0,0,540,540]:undefined,
    stories:Math.max(1,Math.round((top-bottom)/3.7)),distant:true,skyline:true,plotSide:0,
    landmarkFacade:Boolean(spec),elevation:[form,...tone,3],facadeStyle:form==='curtain'?'glass':'stone',
    footprint:footprint.map(p=>({progress:cp+(p.progress-cp)*scale,lateral:cx+(p.lateral-cx)*scale+offset*(x1-x0)})),
    wallMaterials:[0,1,2,3].map(n=>'plot-'+id+'-'+n),wallGroups:[0,1,2,3],wallBands:{},
    source:'OSM mapped footprint; dedicated massing; '+(spec?.estimate??'source height')});
  }
 }
 const streetBuildings=data.nativeBuildings.filter(b=>!chosen.has(b.osmId)||b.id.startsWith('loop-')||b.id.startsWith('return-')).flatMap(b=>
   b.osmId===264768896?flatironBuilding(data,b):[b]);
 return {buildings:[...streetBuildings,...towers],towerCount:chosen.size};
}
