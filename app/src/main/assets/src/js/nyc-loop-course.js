import {broadwayDisplayCabinets,squareStreetfront} from './times-square-buildings.js?v=1.21';

// Join two mapped street routes to the existing course after applying the
// original roadbed survey. All resident road variants use the same stations.
const ROAD_TABLES={
  pairs:[0,0],surface:[],widths:[],edges:[96,96],sectionKinds:[0],collisionMasks:[3],
  sideHeights:[18,18],edgeShapeBaseline:[0,0,0,0,0,0],sideKeys:[192,192],
  terrainBaseline:Array(12).fill(0),sectionData:[0,2,45,0],sectionKeys:[0],
};
const wrap=theta=>Math.atan2(Math.sin(theta),Math.cos(theta));
const pointDistance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const ease=f=>{
  const t=Math.max(0,Math.min(1,f));
  return t*t*(3-2*t);
};

function roadChart(route,first,last,unit){
  const along=(p,index)=>{
    const a=route[Math.max(first,index-2)],b=route[Math.min(last,index+2)],center=route[index];
    const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz)||1;
    const x=p[0]-center[0],z=p[1]-center[1];
    return {progress:index*256+unit*(x*dx+z*dz)/length,lateral:unit*(x*dz-z*dx)/length};
  };
  return {
    seek(point){
      let station=first,distance=Infinity;
      for(let i=first;i<=last;i++){
        const d=pointDistance(route[i],point);
        if(d<distance){station=i;distance=d;}
      }
      return {station,distance};
    },
    along,
  };
}

function oldWorld(route,point,unit){
  const s=point.progress/256,index=Math.max(0,Math.min(route.length-2,Math.floor(s)));
  const a=route[index],b=route[index+1],f=s-index;
  const p=route[Math.max(0,index-2)],q=route[Math.min(route.length-1,index+3)];
  const dx=q[0]-p[0],dz=q[1]-p[1],length=Math.hypot(dx,dz)||1,offset=point.lateral/unit;
  return [a[0]+f*(b[0]-a[0])+dz*offset/length,a[1]+f*(b[1]-a[1])-dx*offset/length];
}

function returnSquareBuildings(data,oldRoute,buildings,unit,first,last){
  const projection=roadChart(data.route,first-22,last+24,unit),out=[];
  const plaza=data.timesSquarePaving;
  for(const b of buildings){
    if(b.referenceOnly||b.id.startsWith('1540-screen-cabinet-')||b.footprint.length<3||
       !b.footprint.some(p=>p.progress/256>=plaza.first-5&&p.progress/256<=plaza.last+12))continue;
    const geographic=p=>p.geo??oldWorld(oldRoute,p,unit);
    const world=b.footprint.map(geographic);
    const center=world.reduce((p,q)=>[p[0]+q[0]/world.length,p[1]+q[1]/world.length],[0,0]);
    const {station,distance}=projection.seek(center);
    if(distance>110)continue;
    const convert=p=>({...p,...projection.along(geographic(p),station)});
    const footprint=b.footprint.map(convert),side=Math.sign(projection.along(center,station).lateral)||1;
    const clearance=570,nearest=Math.min(...footprint.map(p=>side*p.lateral));
    if(nearest<clearance-165)continue;
    const shift=side*Math.max(0,clearance-nearest);
    const push=p=>({...p,lateral:p.lateral+shift});
    out.push({...b,id:'return-'+b.id,footprint:footprint.map(push),plotSide:0,distant:true,rigidBlock:undefined,
      viewRange:undefined,
      detailFaces:b.detailFaces?.map(face=>({...face,vertices:face.vertices.map(convert).map(push)})),
    });
  }
  const hotel=out.find(b=>b.id==='return-266149351');
  let addedSeventhSigns=false;
  if(data.squareLandmarkPlans&&hotel){
    for(const size of ['tall','low']){
      const id='return-duffy-seventh-'+size;
      if(out.some(b=>b.id===id))continue;
      const other=out.find(b=>b.id==='return-duffy-broadway-'+size);
      if(!other)continue;
      const edge=Math.max(...other.footprint.map(p=>p.lateral));
      const footprint=other.footprint.map(p=>({...p,lateral:p.lateral-edge-605}));
      const wallBands=Object.fromEntries(Object.entries(other.wallBands).map(([edge,bands])=>
        [edge,bands.map(b=>({...b,material:b.material?.replace('duffy-broadway-','duffy-seventh-')}))]));
      out.push({...other,id,footprint,wallBands});
      addedSeventhSigns=true;
    }
  }
  const signs=out.filter(b=>b.osmId===266149351&&
    (b.id.startsWith('return-duffy-')||['return-two-times-steel-grillage','return-summit-supports'].includes(b.id)));
  if(hotel&&signs.length){
    // The curved hotel corner projects in front of the media cabinets from
    // Seventh Avenue. Keep their south faces out in front of that corner.
    const south=Math.min(...hotel.footprint.map(p=>p.progress));
    const edge=Math.max(...signs.flatMap(b=>b.footprint.slice(0,2).map(p=>p.progress)));
    const shift=Math.max(0,edge-south+114);
    const screenFront=Math.max(...signs.filter(b=>b.id.startsWith('return-duffy-'))
      .map(b=>(b.footprint[0].progress+b.footprint[1].progress)*.5));
    for(const b of signs){
      const centerStack=addedSeventhSigns&&!/^return-duffy-(broadway|seventh)-/.test(b.id);
      const [a,c]=b.footprint;
      // All LED cabinets face along Seventh Avenue. Keep the deck and
      // casing at the same angle without changing the setback of each screen.
      const slope=b.id.startsWith('return-duffy-')?(c.progress-a.progress)/(c.lateral-a.lateral):0;
      const middle=(a.lateral+c.lateral)/2;
      const setback=b.id==='return-two-times-steel-grillage'?
        Math.max(0,screenFront+42-Math.min(...b.footprint.map(p=>p.progress))):0;
      const move=p=>({...p,progress:p.progress-shift+setback-slope*(p.lateral-middle),
        lateral:centerStack?-1555+(p.lateral+1504)*.56:p.lateral});
      b.footprint=b.footprint.map(move);
      b.detailFaces=b.detailFaces?.map(face=>({...face,vertices:face.vertices.map(move)}));
    }
  }
  return out.flatMap(building=>building.broadwayDisplays?[building,...broadwayDisplayCabinets(building)]:
    [squareStreetfront(building)]);
}

function northboundSquare(inbound,square){
  const {first,last,route,streets,widths,crossings,buildings}=square;
  const shift=route.length-(last-first+1);
  const splice=(old,replacement)=>old.slice(0,first).concat(replacement,old.slice(last+1));
  return {...inbound,route:splice(inbound.route,route),streets:splice(inbound.streets,streets),
    widths:splice(inbound.widths,widths),
    crossings:inbound.crossings.filter(s=>s<first).concat(crossings.map(s=>first+s),
      inbound.crossings.filter(s=>s>last).map(s=>s+shift)),
    buildings:inbound.buildings.flatMap(([id,height,side,points,name])=>{
      if(points.every(([s])=>s<first))return [[id,height,side,points,name]];
      if(points.every(([s])=>s>last))return [[id,height,side,points.map(([s,x])=>[s+shift,x]),name]];
      return [];
    }).concat(buildings.map(([id,height,side,points,name])=>[id,height,side,points.map(([s,x])=>[s+first,x]),name])),
    square:square.square.map(s=>first+s),park:inbound.park+shift,finish:inbound.finish+shift,
  };
}

function duffySteps(data,plan,station,unit){
  const chart=roadChart(data.route,station-12,station+12,unit);
  const [backRight,backLeft,frontLeft,frontRight]=plan.map(p=>chart.along(p,station));
  const mix=(a,b,t)=>[a.progress+(b.progress-a.progress)*t,a.lateral+(b.lateral-a.lateral)*t];
  return Array.from({length:27},(_,i)=>({height:20+(27-i)*7.4,points:[
    mix(backRight,frontRight,i/27),mix(backLeft,frontLeft,i/27),
    mix(backLeft,frontLeft,(i+1)/27),mix(backRight,frontRight,(i+1)/27),
  ]}));
}

function returnPlazaPaving(data,plan,station,unit,{side=-1,firstAllowed=-Infinity,lastAllowed=Infinity}={}){
  const chart=roadChart(data.route,station-24,station+20,unit);
  const points=plan.map(p=>chart.along(p,station));
  const first=Math.max(firstAllowed,Math.ceil(Math.min(...points.map(p=>p.progress))/256));
  const last=Math.min(lastAllowed,Math.floor(Math.max(...points.map(p=>p.progress))/256));
  const edges=Array.from({length:last-first+1},(_,i)=>{
    const s=(first+i)*256,crossings=[];
    for(const [j,a] of points.entries()){
      const b=points[(j+1)%points.length];
      if((a.progress>s)===(b.progress>s))continue;
      const t=(s-a.progress)/(b.progress-a.progress);
      crossings.push(side*(a.lateral+(b.lateral-a.lateral)*t));
    }
    if(crossings.length<2)return null;
    const inner=Math.max(554,Math.min(...crossings)),outer=Math.max(...crossings);
    if(outer-inner<=38)return null;
    return side<0?[-outer,-inner]:[inner,outer];
  });
  return {first,edges};
}

function mappedBuildings(records,start,label,exclude=()=>false,skylineSpan=null){
  const styles=['stone','brick','stone','glass','stone','brick'];
  return records.filter(([id,,side,points])=>!exclude(id,side,points)).map(([id,metres,side,points,name])=>{
    // A unique low-cost facade uses the existing district catalogue.
    const plot='loop-'+label+'-'+id;
    const footprint=points.map(([p,lateral])=>({progress:(start+p)*256,lateral}));
    return {id:plot,name,osmId:id,footprint,baseHeight:18,height:metres*40,stories:Math.max(2,Math.round(metres/3.5)),
      plotSide:0,distant:metres>35,
      skyline:metres>=50&&Boolean(skylineSpan&&points.some(([p])=>p+start>=skylineSpan[0]&&p+start<=skylineSpan[1])),
      catalogEligible:true,facadeStyle:styles[id%styles.length],
      wallGroups:footprint.map((_,i)=>i),wallMaterials:footprint.map((_,i)=>'plot-'+plot+'-'+i),wallBands:{}};
  });
}

export function installNYCLoop(data,addition,returnSquare=null){
  const {brooklyn}=addition,inbound=returnSquare?northboundSquare(addition.return,returnSquare):addition.return;
  const {cut:a,resume:b}=brooklyn,c=inbound.cut;
  const oldRoute=data.route,oldLength=oldRoute.length,oldBuildings=data.nativeBuildings;
  const inserted=brooklyn.route.length-2,shift=inserted-(b-a-1),returnStart=c+shift;
  const start=50,finish=returnStart+inbound.finish;
  if(!(a>data.bridges[0].towerSamples[1]&&a<b&&b<c&&c<oldLength)
     ||pointDistance(oldRoute[a],brooklyn.route[0])>.3||pointDistance(oldRoute[b],brooklyn.route.at(-1))>.3
     ||pointDistance(oldRoute[c],inbound.route[0])>.3||pointDistance(oldRoute[start],inbound.route[inbound.finish])>.001)
    throw new Error('长岛市环线与现有路线测点不匹配');
  const remap=s=>s<=a?s:s>=b&&s<=c?s+shift:null;
  const remapPoint=p=>{
    const s=remap(p.progress/256);
    return s===null?null:{...p,progress:s*256};
  };
  const roadJoin=(old,prefix,suffix)=>old.slice(0,a+1).concat(prefix,old.slice(b,c+1),suffix);
  data.route=roadJoin(oldRoute,brooklyn.route.slice(1,-1),inbound.route.slice(1));
  data.route[finish]=[...data.route[start]];
  const [sx,sz]=data.parkApproach.scale,[lat,lon]=data.origin;
  data.gps=data.route.map(([x,z])=>[lat+z/sz,lon+x/sx]);
  const count=data.route.length;
  const newHeadings=data.route.map((_,i)=>{
    const p=data.route[Math.max(0,i-2)],q=data.route[Math.min(count-1,i+2)];
    return Math.atan2(q[0]-p[0],q[1]-p[1]);
  });
  const headings=roadJoin(data.headings,brooklyn.route.slice(1,-1).map(()=>0),inbound.route.slice(1).map(()=>0));
  const fresh=i=>i>a-6&&i<b+shift+6||i>returnStart-6;
  data.headings=headings.map((v,i)=>fresh(i)?newHeadings[i]:v);

  const brookX=new Set(brooklyn.crossings.map(s=>a+s)),retX=new Set(inbound.crossings.map(s=>returnStart+s));
  const squares=[...inbound.square.map(s=>returnStart+s)];
  const park=returnStart+inbound.park;
  const legacyFirstHeight=data.surveyHeights;
  const oldHeight=i=>{
    const row=i>>2,mix=(i-row*4)/4;
    return legacyFirstHeight[row]+(legacyFirstHeight[row+1]-legacyFirstHeight[row])*mix;
  };
  const parkEnd=data.parkApproach.legs[0].end-1;
  const parkHeight=i=>oldHeight(Math.max(0,Math.min(parkEnd,start+finish-i)));
  const returnHeight=i=>{
    const exit=oldHeight(c)+(oldHeight(c)-oldHeight(c-1))*(i-returnStart);
    return 2+(exit-2)*(1-ease((i-returnStart)/65))+
      (parkHeight(i)-2)*ease((i-park+115)/130);
  };
  const rampSpan=brooklyn.exitOffset+66;
  const surveyed=Array.from({length:oldLength},(_,i)=>oldHeight(i));
  const bridgeStartHeight=oldHeight(a),bridgeEndHeight=oldHeight(b);
  const approachSlope=oldHeight(a)-oldHeight(a-1),mergeSlope=oldHeight(b+1)-oldHeight(b);
  const rampHeight=(i,length)=>2+(bridgeStartHeight+approachSlope*i-2)*(1-ease(i/rampSpan))
    +(bridgeEndHeight-mergeSlope*(length-i)-2)*(1-ease((length-i)/50));
  data.loopHeights=roadJoin(surveyed,brooklyn.route.slice(1,-1).map((_,i)=>rampHeight(i+1,brooklyn.route.length-1)),
    inbound.route.slice(1).map((_,i)=>returnHeight(returnStart+i+1)));

  data.finishSample=finish;
  data.lengthMetres=Math.round((finish-start)*data.metresPerSample);
  for(const variant of data.routeSet.variants){
    const oldPairs=variant.pairs;
    const startWidth=variant.surface[start*6+1];
    for(const [key,blank] of Object.entries(ROAD_TABLES)){
      const table=variant[key],stride=table.length/oldLength;
      const make=(s,width)=>{
        if(key==='surface')return [-width,width,-width-245,width+245,brookX.has(s)||retX.has(s)?32:0,0];
        if(key==='widths')return Array(2).fill(Math.round(width*256/250));
        return blank;
      };
      const chunk=(widths,offset)=>widths.flatMap((width,i)=>{
        // Both finish tiles and their far endpoint share the same four lanes.
        // A one-unit widening here would round up to two extra textured lanes.
        const s=offset+i,mix=ease(Math.max(0,Math.abs(s-finish)-2)/8);
        return make(s,Math.round(startWidth+(width-startWidth)*mix));
      });
      variant[key]=table.slice(0,(a+1)*stride).concat(chunk(brooklyn.widths.slice(1,-1),a+1),
        table.slice(b*stride,(c+1)*stride),chunk(inbound.widths.slice(1),returnStart+1));
    }
    for(let i=0;i<count-1;i++)if(fresh(i)){
      const curve=wrap(newHeadings[i+1]-newHeadings[i]);
      variant.pairs[i*2]=Math.max(-92,Math.min(92,Math.round(Math.tan(curve)*256)));
    }
    for(let i=finish;i<=finish+1;i++)variant.sectionData.splice(i*4,4,7,1,45,0);
    variant.sampleCount=count;
    variant.lowerDeckApproach=data.bridges[1].firstSample+shift;
    for(const map of [variant.trafficLaneNodeSpans,variant.trafficRoadNodeSpans])map.at(-1)[1]=count;
    if(variant.pairs.length!==oldPairs.length+(count-oldLength)*2)throw new Error('长岛市路段样本与转向表长度不一致');
  }
  const [stone,steel]=data.bridges;
  stone.lastSample=a+brooklyn.exitOffset;
  stone.exit=data.gps[stone.lastSample];
  stone.axes=stone.axes.slice(0,stone.lastSample-stone.firstSample+1);
  steel.firstSample+=shift;steel.lastSample+=shift;steel.towerSamples=steel.towerSamples.map(s=>s+shift);
  for(const l of data.landmarks){
    const s=remap(l.sample);if(s!==null)l.sample=s;
    l.metres=Math.round((l.sample-start)*data.metresPerSample);
  }
  const namedPlaces=[
    ['cadman-loop','布鲁克林 · 卡德曼广场',a+brooklyn.streets.findIndex(n=>n==='Cadman Plaza West')],
    ['atlantic-loop','大西洋大道',a+brooklyn.streets.findIndex(n=>n==='Atlantic Avenue')],
    ['dean-loop','博鲁姆山 · 迪恩街',a+brooklyn.streets.findIndex(n=>n==='Dean Street')],
    ['times-return','时代广场 · 第二次经过',squares[1]],
    ['park-finish','中央公园 · 冲线',finish],
  ];
  for(const [id,name,sample] of namedPlaces)data.landmarks.push({id,name,en:id,position:data.route[sample],sample,metres:Math.round((sample-start)*data.metresPerSample)});
  const empire=data.landmarks.find(l=>l.id==='empire');
  if(empire){
    const {station}=roadChart(data.route,returnStart,squares[0],256/data.metresPerSample).seek(empire.position);
    data.landmarks.push({...empire,id:'empire-return',name:'帝国大厦 · 第五大道',sample:station,
      metres:Math.round((station-start)*data.metresPerSample)});
  }
  data.landmarks.sort((p,q)=>p.sample-q.sample);

  const copyLegacyBuilding=b=>{
    const footprint=b.footprint.map(remapPoint);
    if(footprint.some(p=>!p))return [];
    const original=b.footprint[0].progress/256,change=remap(original)-original;
    if(b.footprint.some(p=>Math.abs(remap(p.progress/256)-p.progress/256-change)>1e-7))return [];
    const detailFaces=b.detailFaces?.map(face=>({...face,vertices:face.vertices.map(remapPoint)})).filter(face=>face.vertices.every(Boolean));
    const viewRange=b.viewRange?.map(remap);
    if(viewRange?.some(n=>n===null))return [];
    const rigidBlock=b.rigidBlock&&{...b.rigidBlock,first:b.rigidBlock.first+change};
    return [{...b,footprint,detailFaces,viewRange,rigidBlock}];
  };
  const extraTimes=returnSquareBuildings(data,oldRoute,oldBuildings,256/data.metresPerSample,squares[0],squares[2]);
  const timesIds=new Set(extraTimes.map(b=>b.osmId).filter(Boolean));
  data.nativeBuildings=[
    ...oldBuildings.flatMap(copyLegacyBuilding).map(squareStreetfront),
    ...mappedBuildings(brooklyn.buildings,a,'brooklyn'),
    ...mappedBuildings(inbound.buildings,returnStart,'return',(id,side,points)=>
      (returnSquare&&data.squareLandmarkPlans&&id===266151941)||
      (side<0&&points.every(([p,x])=>returnStart+p>=park+9&&x>=-5300))||
      (timesIds.has(id)&&points.some(([p])=>returnStart+p>=squares[0]-22&&returnStart+p<=squares[2]+24)),
      returnSquare?[squares[0]-80,squares[0]+8]:null),
    ...extraTimes,
  ];
  const display=data.nativeDisplay;
  const newRegion=Array.from({length:inserted},(_,i)=>a+i+1);
  const lastRegion=inbound.route.slice(1).map((_,i)=>returnStart+i+1);
  const pairs=(old,initial,next)=>old.slice(0,(a+1)*2).concat(newRegion.flatMap(initial),
    old.slice(b*2,(c+1)*2),lastRegion.flatMap(next));
  display.facadeKeys=pairs(display.facadeKeys,()=>[96,96],()=>[96,96]);
  display.sourceBuildingIds=pairs(display.sourceBuildingIds,()=>[0,0],()=>[0,0]);
  const cadman=data.landmarks.find(l=>l.id==='cadman-loop').sample;
  const cadmanPark=i=>i>=cadman+7&&i<cadman+80;
  display.parkWidths=pairs(display.parkWidths,i=>[cadmanPark(i)?2150:0,0],i=>[0,i>=park?8500:0]);
  display.parkBands=pairs(display.parkBands,i=>[cadmanPark(i)?[[720,2150]]:[],[]],i=>[[],i>=park?[[910,10500]]:[]]);
  display.parkTrees=display.parkTrees.map(remapPoint).filter(Boolean);
  for(let i=cadman+7;i<cadman+79;i+=5){
    display.parkTrees.push({progress:i*256,lateral:-1030-(i%7)*85});
    display.parkTrees.push({progress:(i+.7)*256,lateral:-1750-(i%9)*105});
  }
  for(let i=park+4;i<count-1;i+=4){
    display.parkTrees.push({progress:i*256,lateral:985+(i%7)*52});
    display.parkTrees.push({progress:(i+.55)*256,lateral:1690+(i%9)*185});
  }
  display.crossings=[...display.crossings.map(remap).filter(s=>s!==null),...brookX,...retX].sort((l,r)=>l-r);
  data.nativeLandmarkZones=data.nativeLandmarkZones.flatMap(([first,last])=>
    [[first,Math.min(last,a)],[Math.max(first,b),Math.min(last,c)]].filter(([x,y])=>x<=y).map(([x,y])=>[remap(x),remap(y)]));
  data.nativeLandmarkZones.push([a+brooklyn.exitOffset,steel.firstSample-1],[returnStart,count-1]);
  data.timesSquareFork.gapBySample=roadJoin(data.timesSquareFork.gapBySample,newRegion.map(()=>0),lastRegion.map(()=>0));
  data.nativeFacadeOpenings=data.nativeFacadeOpenings.flatMap(o=>{
    const from=remap(o.from),to=remap(o.to);
    return from===null||to===null?[]:[{...o,from,to}];
  });
  const returnSignals=[squares[0],park-2,finish].map(s=>[s,s===finish?'W 72nd St':inbound.streets[s-returnStart]]);
  const flatiron=data.landmarks.find(l=>l.id==='flatiron');
  const lafayetteView=returnStart+inbound.streets.lastIndexOf('Lafayette Street')-1;
  const returnSteps=returnSquare?duffySteps(data,returnSquare.steps,squares[1],256/data.metresPerSample):[];
  const returnDuffy=returnSquare?.duffy?returnPlazaPaving(data,returnSquare.duffy,squares[1],256/data.metresPerSample):null;
  const squareCrossings=returnSquare?.crossings.slice(3,10).map(i=>returnStart+returnSquare.first+i)??[];
  returnSignals.push(...squareCrossings.map((s,i)=>[s,i===0?'W 43rd St':`W ${43+i}th St`]));
  if(!squareCrossings.length)returnSignals.push([squares[1],'W 42nd St'],[squares[2],'8th Avenue']);
  const returnBroadway=returnSquare?.broadway?returnPlazaPaving(data,returnSquare.broadway,squareCrossings[2],
    256/data.metresPerSample,{side:1,firstAllowed:squareCrossings[0]+4,lastAllowed:squareCrossings[3]}):null;
  const entryView=returnSquare?returnStart+returnSquare.first+returnSquare.southApproach:squares[1]-12;
  data.loop={
    start,finish,brooklyn:[a+brooklyn.exitOffset,steel.firstSample],returnStart,square:squares,park,
    remap,legacySample:s=>s<=a?s:s<b+shift||s>returnStart?null:s-shift,
    practice:{'seventh-merge':data.timesSquareFork.endSample-14,'steel-exit':steel.lastSample-26,
      'brooklyn-approach':stone.firstSample-175,'brooklyn-loop':cadman+9,'times-square-return':entryView,'loop-finish':finish-20,
      ...(returnSquare?{'times-square-steps':squares[1]-12,'times-square-turn':squareCrossings[0]-4,
        'times-square-plaza':squareCrossings[2]-1}:{}),
      ...(data.squareLandmarkPlans?{'times-square-clock':data.landmarks.find(l=>l.id==='times').sample-18}:{}),
      'flatiron-approach':flatiron.sample-46,'empire-sightline':lafayetteView},
    street:s=>s>a&&s<steel.firstSample?brooklyn.streets[Math.floor(s)-a]:
      s>=returnStart?inbound.streets[Math.floor(s)-returnStart]:null,
    curbSites:returnSignals.map(([s,street],i)=>[s,'signal',i%2?1:-1,901001+i,street]),
    squareBuildings:extraTimes.length,returnSteps,returnDuffy,returnBroadway,squareCrossings,
  };
  return data;
}

export function drawLoopGate(scene,data,emit){
  const loop=data?.loop;
  if(!loop)return;
  const route=data.routeSet.variants[0],camera=scene.cameraProgress/256;
  const colors=[[.075,.079,.081,1],[.91,.90,.86,1]],columns=12,rows=3,length=190;
  // The finish uses the native per-lane material on two road segments.
  const station=loop.start;
  if(station<camera-1||station>camera+29)return;
  const left=route.surface[station*6]+5,right=route.surface[station*6+1]-5;
  const point=(col,row)=>scene.actor(Math.round(station*256+(row/rows-.5)*length),
    Math.round((left+col*(right-left)/columns)*256),3*256,0,512,route);
  const vertices=Array.from({length:rows+1},(_,row)=>Array.from({length:columns+1},(_,col)=>point(col,row)));
  for(let r=0;r<rows;r++)for(let c=0;c<columns;c++){
    const face=[vertices[r+1][c],vertices[r+1][c+1],vertices[r][c+1],vertices[r][c]];
    if(face.every(Boolean))emit(face,colors[(r+c)%2]);
  }
}
