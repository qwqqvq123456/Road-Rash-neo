const mean=ring=>ring.reduce(([x,z],[a,b])=>[x+a/ring.length,z+b/ring.length],[0,0]);

function surveyChart(data,site){
  const first=data.timesSquarePaving.first-19,last=data.timesSquarePaving.last+20;
  const nearest=data.route.slice(first,last).reduce((index,point,i)=>{
    const distance=([x,z])=>(x-site[0])**2+(z-site[1])**2;
    return distance(point)<distance(data.route[index])?first+i:index;
  },first);
  const origin=data.route[nearest],a=data.route[nearest-4],b=data.route[nearest+4];
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const ux=(b[0]-a[0])/length,uz=(b[1]-a[1])/length,unit=256/data.metresPerSample;
  return ([x,z])=>({geo:[x,z],progress:nearest*256+((x-origin[0])*ux+(z-origin[1])*uz)*unit,
    lateral:((x-origin[0])*uz-(z-origin[1])*ux)*unit});
}

const podium=(building,height)=>{
  const wallBands=Object.fromEntries(Object.entries(building.wallBands??{}).map(([edge,bands])=>
    [edge,bands.filter(p=>p.bottom<height).map(p=>({...p,top:Math.min(p.top,height)}))]));
  return {...building,height,wallBands,stories:Math.round(height/155),landmarkFacade:true};
};

function part(source,id,footprint,bottom,top,material,repeat){
  return {...source,id,footprint,baseHeight:20+bottom*40,height:(top-bottom)*40,plotSide:0,wallBands:{},
    wallMaterials:footprint.map(()=>material),wallGroups:footprint.map((_,i)=>i),landmarkFacade:true,
    distant:true,skyline:true,squareExposure:true,roofOffsets:undefined,detailFaces:undefined,
    facadeRepeat:repeat?{bay:repeat[0],rows:repeat[1]}:undefined};
}

export function installSquareLandmarks(data,plans){
  data.squareLandmarkPlans=plans;
  const astor=data.nativeBuildings.find(b=>b.id==='157835453');
  const paramount=data.nativeBuildings.find(b=>b.id==='266149373');
  const astorChart=surveyChart(data,mean(plans['astor-shaft']));
  const clockPlan=plans['paramount-clock'],[cx,cz]=mean(clockPlan),paramountChart=surveyChart(data,[cx,cz]);
  if(!astor||!paramount)return;
  const astorParts=[
    ['astor-shaft',30,205,'astor-aluminum',[1090,16]],
    ['astor-crown',205,216,'astor-drum',[780,1]],
    ...['southeast','southwest','northeast','northwest'].map(side=>[`astor-${side}-fin`,188,227,'astor-metal',[650,1]]),
  ];
  const dx=clockPlan[1][0]-clockPlan[0][0],dz=clockPlan[1][1]-clockPlan[0][1],length=Math.hypot(dx,dz);
  const basis=(x,z)=>[cx+(dx*x-dz*z)/length,cz+(dz*x+dx*z)/length];
  const rectangle=(w,d,offset=0)=>[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(([x,z])=>basis(w*x+offset,d*z));
  const clock=[
    ['shaft',38,66,43,41,-14,'paramount-limestone'],
    ['setback',66,74,39,37,-12,'paramount-limestone'],
    ['upper-setback',74,82,34,34,-9.5,'paramount-limestone'],
    ['step-4',82,90,29,30,-7,'paramount-limestone'],
    ['step-5',90,98,24,25,-4.5,'paramount-limestone'],
    ['clock-shoulders',98,105,18,20,0,'paramount-limestone'],
    ['clock',105,112.5,10,15.4,0,'paramount-clock'],
    ['clock-cap',112.5,114,9.4,10.6,0,'paramount-cap'],
    ['globe-pedestal',114,115.4,4.1,4.1,0,'paramount-globe'],
  ].map(([name,bottom,top,w,d,offset,skin])=>
    part(paramount,'paramount-'+name,(name==='clock'?clockPlan:rectangle(w,d,offset)).map(paramountChart),
      bottom,top,skin));
  const ring=r=>Array.from({length:12},(_,i)=>basis(r*Math.cos(i*Math.PI/6),r*Math.sin(i*Math.PI/6)));
  // Three curved belts read as the glass globe above its copper pedestal.
  for(const [i,[bottom,top,lower,upper]] of [[115.1,116.2,1.6,2.65],[116.2,118.8,2.65,2.65],[118.8,120.6,2.65,.74]].entries()){
    const band=part(paramount,'paramount-globe-'+i,ring(lower).map(paramountChart),bottom,top,'paramount-globe');
    const cap=ring(upper).map(paramountChart);
    band.detailFaces=cap.map((p,k)=>{
      const j=(k+1)%cap.length,h=band.height;
      return {vertices:[{...band.footprint[k],height:0},{...band.footprint[j],height:0},
        {...cap[j],height:h},{...p,height:h}],color:[[.27,.31,.29,1],[.37,.42,.37,1],[.45,.48,.39,1]][k%3]};
    });
    band.wallBands=Object.fromEntries(cap.map((_,k)=>[k,[{bottom:0,top:band.height,opening:true}]]));
    clock.push(band);
  }
  const genuineClock=clock.find(b=>b.id==='paramount-clock');
  genuineClock.wallMaterials=['paramount-clock-side','paramount-clock','paramount-clock-side','paramount-clock'];
  data.nativeBuildings=data.nativeBuildings.flatMap(b=>{
    if(b===astor)return [podium(astor,1340),...astorParts.map(([id,bottom,top,skin,repeat])=>
      part(astor,id,plans[id].map(astorChart),bottom,top,skin,repeat))];
    if(b===paramount)return [podium(paramount,1540),...clock];
    if(b.id.startsWith('paramount-')&&b.osmId===paramount.osmId)return [];
    return [b];
  });
}
