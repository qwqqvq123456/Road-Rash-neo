import {installBridgeRoads,bridgeRoadAt} from './nyc-bridge-road.js?v=0.99';
// New bonus course; original PC championship/source assets are left intact.
export const MANHATTAN_ID='MANHATTAN';
export function installManhattanRules(manifest,rules,traffic,data){
  installBridgeRoads(data);
  // Scenic grade profile, in metres above the start. Samples are shared by
  // both routes so the Broadway fork rejoins at precisely the same level.
  const extra=(data.parkApproach?.route.length??0)*data.metresPerSample;
  const knots=[[0,0],[850,0],[1650,6],[2300,3],[3150,-3],[4000,2],[4950,-4],[5680,1]].map(([m,h])=>[m+extra,h]);
  if(extra)knots.unshift([0,0],[820,1.4],[1350,-1.3]);
  for(const bridge of data.bridges){
    const [tower1,tower2]=bridge.towerSamples,peak=bridge.id==='brooklyn'?29:32;
    for(const [sample,metres] of [[bridge.firstSample-40,-4],[tower1,peak-2],
      [(tower1+tower2)/2,peak],[tower2,peak-2],[bridge.lastSample+40,-4]])
      knots.push([(sample-50)*data.metresPerSample,metres]);
  }
  knots.push([data.lengthMetres+500,-1]);
  knots.sort((a,b)=>a[0]-b[0]);
  const heights=[];
  let section=0;
  for(let i=0;i<=data.routeSet.variants[0].sampleCount;i++){
    const distance=(i-50)*data.metresPerSample;
    while(section<knots.length-2&&distance>knots[section+1][0])section++;
    const [x,y]=knots[section],[end,z]=knots[section+1];
    const t=Math.max(0,Math.min(1,(distance-x)/(end-x)));
    heights.push(Math.round(40*(y+(z-y)*t*t*(3-2*t))));
  }
  if(data.surveyHeights){
    const values=data.surveyHeights;
    for(let i=0;i<heights.length;i++){
      const station=Math.min(i,data.route.length-1),n=station>>2,f=(station&3)/4;
      const height=data.loopHeights?.[station]??values[n]+(values[n+1]-values[n])*f;
      heights[i]=Math.round(height*40);
    }
  }
  data.roadElevations=heights;
  for(const route of data.routeSet.variants)
    for(let i=0;i<route.sampleCount;i++)route.pairs[i*2+1]=heights[i+1]-heights[i];
  installCityRaceRules(manifest,rules,traffic,data,MANHATTAN_ID,'Long Island City · Two Bridges Loop');
  if(data.timesSquarePaving)for(const route of data.routeSet.variants){
    route.plazaTraffic={first:data.timesSquarePaving.first,last:data.timesSquarePaving.last,
      fork:data.timesSquareFork.startSample,seventh:route.choices==='1'};
  }
  return data.routeSet;
}
export function installCityRaceRules(manifest,rules,traffic,data,id,name){
  const count=data.routeSet.variants[0].sampleCount,finish=data.finishSample;
  manifest.courses[id]={name,horizon:'CITY',sampleCount:count,custom:true};
  rules.courses[id]={bonus:true,completionBit:0,menuMiles:Array(5).fill(data.lengthMetres/1609.344),variants:data.routeSet.variants.map(v=>({choices:v.choices,sampleCount:count,levels:Array.from({length:5},(_,i)=>({level:i+1,finishSample:finish,finishProgress:finish*256,finishEndProgress:(finish+2)*256,distanceFromStart:(finish-50)*256}))}))};
  const city=traffic.courses.CITY;
  traffic.courses[id]={...city,course:id,segments:[{index:0,length:count,hazards:[],loads:[]}]};
}
export function manhattanDisplay(data,v=data.routeSet.variants[0]){
  return {id:MANHATTAN_ID,custom:data,sampleCount:v.sampleCount,
    samples:Array.from({length:v.sampleCount},(_,i)=>({bridgeSection:bridgeRoadAt(v,i),curvature:v.pairs[i*2],elevationDelta:v.pairs[i*2+1],elevation:data.roadElevations?.[i]??0,leftWidth:2,rightWidth:2,laneCenter:0,leftRaw:v.widths[i*2],rightRaw:v.widths[i*2+1],innerLeft:v.surface[i*6],innerRight:v.surface[i*6+1],outerLeft:v.surface[i*6+2],outerRight:v.surface[i*6+3],roadKind:0,roadFlags:v.surface[i*6+4],facadeKeys:[v.edges[i*2]&255,v.edges[i*2+1]&255],sideKeys:[192,192],sideHeightLeft:v.sideHeights[i*2],sideHeightRight:v.sideHeights[i*2+1],sourceFlags36:i>=data.finishSample&&i<data.finishSample+2?0x20:0,sectionKind:v.sectionKinds[i],sectionKey:0,sectionData:v.sectionData.slice(i*4,i*4+4)})),
    families:Array.from({length:v.sampleCount},()=>[1000,1001,1002,data.nativeShoulderFamily??null]),runtimeEdges:Int8Array.from(v.edges),runtimeSectionData:Uint8Array.from(v.sectionData)};
}
export function bonusFinish(state,place){
  return {...state,finish:{place,qualified:place<=3,result:place<=3?'Win':'Lose',resultState:place<=3?2:3},levelComplete:false,previousLevel:state.level,qualifiedCoursesMask:state.qualifiedMask??0,bonus:true};
}
export function routeLocation(data,progress,lateral=0){
  const n=Math.max(0,Math.min(data.route.length-1.001,progress/256)),i=Math.floor(n);
  const point=q=>{q=Math.max(0,Math.min(data.route.length-1.001,q));const j=Math.floor(q),t=q-j,a=data.route[j],b=data.route[j+1];return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];};
  // Interpolated centred secants avoid a new lateral normal at each sample.
  const p=point(n),a=point(n-3),b=point(n+3),dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;
  return {x:p[0]+dy/l*lateral/256*.014,z:p[1]-dx/l*lateral/256*.014,forward:[dx/l,dy/l],index:i};
}
