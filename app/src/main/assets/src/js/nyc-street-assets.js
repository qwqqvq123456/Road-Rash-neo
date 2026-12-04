import {nycBridgeAt} from './nyc-bridges.js?v=1.49';
// Only original photographic assets enter this list. Reference-folder cutouts
// are deliberately excluded; moving traffic retains the native angle frames.
export function nycStreetAssets(data,manifest){
 const route=data.routeSet.variants[0],result=[];
 const records=manifest.records.filter(r=>r.file.startsWith('nyc-v094/'));
 for(let s=70,n=0;s<data.finishSample-5;s+=13,n++){
  if(nycBridgeAt(data,s)||route.surface[s*6+4]&32||!records.length)continue;
  const record=records[n%records.length],side=n%2?1:-1;
  const gap=data.timesSquareFork.gapBySample[s]??0,offset=record.id==='bench'?700:635;
  result.push({...record,id:`nyc-original-${record.id}-${s}`,progress:s*256,
   lateral:(side<0?-offset:offset+gap)*256,height:20*256,roadRoute:route,kind:'authored-street-object'});
 }
 return result;
}

export function installCurbSites(data,sites) {
 const recorded=data.nativeTimesIntersections.slice();
 const activeFork=data.timesSquareFork;
 data.curbSites=sites;
 for(const [sample,kind,,id,street] of sites){
   if(kind!=='signal'||sample>=activeFork.startSample-3&&sample<=activeFork.endSample+3)continue;
   const progress=sample*256;
   if(recorded.some(signal=>Math.abs(signal.progress-progress)<6*256))continue;
   data.nativeTimesIntersections.push({street,progress,center:0,eastCurb:-615,westCurb:620,approach:210,phaseOffset:id%1560});
 }
}

export function curbsideScenery(data,kit) {
 const byId=new Map(kit.records.map(r=>[r.id,r])),route=data.routeSet.variants[0];
 const props=[];
 const place=(s,side,kind,offset)=>{
   const record=byId.get(kind),gap=data.timesSquareFork.gapBySample[Math.floor(s)]??0;
   props.push({...record,progress:Math.round(s*256),lateral:(side*offset+(side>0?gap:0))*256,
     height:20*256,roadRoute:route,kind:'authored-street-object'});
 };
 for(const [s,kind,side] of data.curbSites){
   if(kind!=='signal')place(s,side,kind,kind==='subway'?765:715);
 }
 // Movable carts at the park gates and plazas, delivery bikes by storefronts.
 for(const [id,side] of [['deutsche-center',-1],['plaza-hotel',-1],['times',1],['herald',-1],['flatiron',1],['union',-1],['city-hall',1]]){
   const landmark=data.landmarks.find(l=>l.id===id);
   if(landmark)place(landmark.sample+2.7,side,'cart',705);
 }
 for(const [i,[s,kind,side]] of data.curbSites.entries())
   if(kind==='signal'&&i%4===1)place(s+3.1,-side,'cargo',670);
 return props;
}
