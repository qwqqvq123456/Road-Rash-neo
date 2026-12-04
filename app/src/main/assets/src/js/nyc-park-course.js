// The archived Broadway race uses fixed sample indices. Rebase all of its road,
// scenery and fork references together when attaching the surveyed northern leg.
export function prependParkCourse(data, north) {
  if (data.parkApproach) return data;
  const n = north.route.length, delta = n * 256, metres = data.metresPerSample;
  const route = north.route.concat(data.route);
  const [scaleX, scaleY] = north.scale;
  const gps = north.route.map(([x,z]) => [data.origin[0]+z/scaleY,data.origin[1]+x/scaleX]);
  const headings = north.route.map((_,i) => {
    const a=route[Math.max(0,i-2)], b=route[i+2];
    return Math.atan2(b[0]-a[0], b[1]-a[1]);
  });
  const headingsAt = i => headings[Math.max(0,Math.min(n-1,i))];
  const curve = headings.map((_,i) => {
    const angle=headingsAt(i+4)-headingsAt(i-4);
    return Math.round(Math.atan2(Math.sin(angle),Math.cos(angle))*256/8);
  });
  const cross = new Set(north.crossings);
  const repeat = (count,fn) => Array.from({length:count},(_,i)=>fn(i)).flat();
  for (const v of data.routeSet.variants) {
    const oldCount=v.sampleCount;
    for (const key of ['pairs','surface','widths','edges','sectionKinds','collisionMasks','sideHeights','edgeShapeBaseline','sideKeys','terrainBaseline','sectionData','sectionKeys']) {
      const stride=v[key].length/oldCount, first=v[key].slice(0,stride);
      const prefix=repeat(n,i=>{
        if(key==='pairs') return [curve[i],0];
        if(key==='edges') return [96,96];
        if(key==='surface') return [-500,500,-750,750,cross.has(i)?32:0,0];
        return first;
      });
      v[key]=prefix.concat(v[key]);
    }
    v.sampleCount+=n;
    for(const f of v.forks) f.sample+=n;
    for(const key of ['trafficLaneNodeSpans','trafficRoadNodeSpans'])
      for(const span of v[key]) { if(span[0])span[0]+=n; span[1]+=n; }
  }
  data.route=route;
  data.headings=headings.concat(data.headings);
  data.gps=gps.concat(data.gps);
  data.finishSample+=n;
  data.lengthMetres=Math.round((data.finishSample-50)*metres);
  for(const b of data.bridges){
    b.firstSample+=n;b.lastSample+=n;b.towerSamples=b.towerSamples.map(s=>s+n);
  }
  const fork=data.timesSquareFork;
  fork.startSample+=n;fork.endSample+=n;fork.gapBySample=Array(n).fill(0).concat(fork.gapBySample);
  for(const b of data.nativeBuildings){
    b.catalogEligible=Math.min(...b.footprint.map(p=>p.progress))>240*256;
    for(const p of b.footprint)p.progress+=delta;
  }
  for(const o of data.nativeFacadeOpenings){o.from+=n;o.to+=n;}
  data.nativeLandmarkZones=[[0,n-1],...data.nativeLandmarkZones.map(([a,b])=>[a+n,b+n])];
  for(const step of data.nativePlazaSteps.steps)for(const p of step.points)p[0]+=delta;
  data.timesSquareCrosswalks=data.timesSquareCrosswalks.map(s=>s+n);
  data.timesSquarePaving.first+=n;data.timesSquarePaving.last+=n;
  for(const band of data.nativeTimesCrossStreets)for(const p of band)p.progress+=delta;
  for(const records of [data.nativeTimesIntersections,data.nativeTimesTables,data.nativeTimesBollards,data.nativeDisplay.parkTrees])
    for(const p of records)p.progress+=delta;
  for(const b of data.nativePlazaBenches){b.first+=delta;b.last+=delta;}
  const display=data.nativeDisplay;
  display.facadeKeys=Array(2*n).fill(96).concat(display.facadeKeys);
  display.sourceBuildingIds=Array(2*n).fill(0).concat(display.sourceBuildingIds);
  display.crossings=[...cross,...display.crossings.map(s=>s+n)];
  const parkSide=i=>i>=45&&i<north.legs[1].end-5;
  display.parkWidths=repeat(n,i=>[parkSide(i)?8500:0,0]).concat(display.parkWidths);
  const bands=[];
  for(let i=0;i<n;i++){
    bands.push(parkSide(i)?[[910,10500]]:[],[]);
    if(parkSide(i)&&i%4===0){
      display.parkTrees.push({progress:i*256,lateral:-985-(i%7)*53});
      display.parkTrees.push({progress:(i+.5)*256,lateral:-1950-(i%9)*180});
    }
  }
  display.parkBands=bands.concat(display.parkBands);
  for(const l of data.landmarks){l.sample+=n;l.metres=Math.round((l.sample-50)*metres);}
  data.parkApproach=north;
  const stops=north.landmarks.map(([id,name,bid,leg])=>{
    const [_,x,z]=north.buildings.find(b=>b[0]===bid);
    const {start,end}=north.legs[leg];
    let sample=start;
    const distance=i=>Math.hypot(x-route[i][0],z-route[i][1]);
    for(let i=start+1;i<=end;i++)if(distance(i)<distance(sample))sample=i;
    return {id,name,en:id,position:[x,z],sample,metres:Math.round((sample-50)*metres)};
  });
  data.landmarks=stops.concat(data.landmarks).sort((a,b)=>a.sample-b.sample);
  return data;
}
