import {lampSite} from './nyc-lighting.js?v=1.07';

// Samples refer to the Broadway / two bridges survey, before the park extension.
// Each row names an actual destination and groups furniture on its walking side.
const blocks=[
  {id:'herald',cast:'midtown',start:295,span:[295,324],
    walkers:[[300,1,194],[302,1,129],[303,-1,143],[304.6,1,180],[309.9,-1,133],[311,1,112],[313,1,129],[314.7,-1,155],[317,1,152],[320.8,-1,120]],
    props:[[298,1,224,'cafe'],[301.1,1,222,'cafe'],[303.7,1,235,'planter'],[310.4,1,218,'cafe'],[314,1,250,'planter'],
      [316.8,1,234,'cafe'],[321,1,238,'stone-seat'],[319.3,-1,190,'bollards']]},
  {id:'nomad',cast:'nomad',start:393,span:[398,429],
    walkers:[[402,-1,155],[405,-1,118],[406.6,1,119],[408,-1,161],[410,-1,111],[411.6,1,148],[416.5,-1,119],[417.4,1,160],[421.4,1,160],[424.7,-1,135]],
    props:[[400.2,-1,154,'bollards'],[404.1,-1,240,'planter'],[408.2,-1,185,'cafe'],[411.6,-1,234,'planter'],
      [417.3,1,246,'cafe'],[420.1,1,185,'planter'],[425.6,-1,201,'stone-seat']]},
  {id:'flatiron',cast:'flatiron',start:503,span:[507,545],
    walkers:[[511,-1,149],[513.5,-1,160],[515.1,1,152],[517.8,-1,114],[519.6,1,144],[526.2,-1,122],[528.9,-1,151],[531.9,1,124],[534.4,-1,137],[537.9,1,114]],
    props:[[510.2,-1,240,'bike-rack'],[515.3,-1,229,'umbrella'],[518.7,-1,225,'planter'],[524.9,-1,223,'umbrella'],
      [529.5,-1,224,'stone-seat'],[534.2,-1,246,'umbrella'],[538.9,1,179,'bike-rack']]},
  {id:'union',cast:'union',start:619,span:[621,650],
    walkers:[[623.8,-1,170],[625.9,1,130],[626.8,-1,151],[631.2,-1,148],[632.4,1,119],[633.8,-1,107],[635.3,1,136],[640.1,-1,128],[641.6,-1,164],[644,1,131]],
    props:[[624.9,-1,302,'market'],[626.5,-1,302,'market'],[631,-1,302,'market'],[632.7,-1,307,'market'],
      [635.5,-1,295,'market'],[640.8,-1,280,'market'],[644,1,227,'bike-rack']]},
  {id:'brooklyn',cast:'east-river',start:1741,span:[1745,1778],
    walkers:[[1750,1,139],[1752.6,1,130],[1755.2,-1,124],[1761.1,1,146],[1767.8,-1,135]],
    props:[[1751,1,126,'bollards'],[1754.3,1,172,'bike-rack'],[1757.1,1,213,'stone-seat'],[1764.5,1,135,'bollards'],[1772.4,-1,185,'bike-rack']]},
  {id:'chinatown',cast:'east-river',castOffset:5,start:2364,span:[2365,2394],
    walkers:[[2370.5,1,133],[2372.6,-1,142],[2375.4,1,115],[2378.8,-1,167],[2383,1,135]],
    props:[[2371.5,-1,229,'produce'],[2375.2,-1,242,'striped-awning'],[2377.2,-1,234,'produce'],
      [2379.5,1,237,'striped-awning'],[2382.8,-1,198,'bike-rack'],[2388.8,-1,233,'striped-awning']]},
];
const parkLength=data=>data.parkApproach?.route.length??0;
const mappedStation=(data,s)=>data.loop?data.loop.remap(s+parkLength(data)):s+parkLength(data);
const legacyStation=(data,s)=>{
  const legacy=data.loop?data.loop.legacySample(s):s;
  return legacy===null?null:legacy-parkLength(data);
};
// Plazas and sidewalk panels are separate from the lane mesh and its markings.
const paving={
  herald:[[296,305,1,309,[.60,.51,.49]],[309,323,1,323,[.65,.54,.49]]],
  nomad:[[399,412,-1,306,[.55,.54,.50]],[416,426,1,303,[.58,.55,.48]]],
  flatiron:[[509,522,-1,378,[.69,.60,.45]],[525,539,-1,342,[.68,.62,.48]]],
  union:[[621,646,-1,400,[.55,.46,.40]]],
  brooklyn:[[1747,1766,1,255,[.50,.52,.52]]],
  chinatown:[[2370,2384,-1,263,[.48,.45,.42]],[2371,2383,1,229,[.52,.47,.42]]],
};

export function neighborhoodPracticeStart(data,name) {
  const block=blocks.find(b=>b.id===name);
  return block?mappedStation(data,block.start):null;
}

export function neighborhoodAt(data,sample) {
  if(!data)return false;
  const s=legacyStation(data,sample);
  if(s===null)return false;
  return blocks.some(({span:[a,b]})=>s>=a&&s<=b);
}

export function neighborhoodFraming(data,sample) {
  if(!data)return 0;
  const s=legacyStation(data,sample);
  if(s===null)return 0;
  const block=blocks.find(({start,span})=>s>=start-18&&s<span[1]+14);
  if(!block)return 0;
  const amount=Math.min(1,(s-block.start+18)/18,(block.span[1]+14-s)/14);
  return amount*amount*(3-2*amount);
}

export function drawNeighborhoodPaving(scene,data,draw) {
  if(!data)return;
  const route=data.routeSet.variants[0],camera=scene.cameraProgress/256;
  const crossing=data.nativeDisplay.crossings;
  for(const panels of Object.values(paving))for(const [from,to,side,width,color] of panels){
    const start=mappedStation(data,from),end=mappedStation(data,to);
    if(start===null||end===null)continue;
    const first=Math.max(start,Math.ceil(camera+.1)),last=Math.min(end,Math.floor(camera)+34);
    if(first>=last)continue;
    const index=Number(side>0);
    const point=(s,offset,raise=0)=>scene.actor(s*256,(route.surface[s*6+index]+side*offset)*256,
      (route.sideHeights[s*2+index]+raise)*256,0,512,route);
    const strip=(s,inner,outer,fill,reverse=false)=>{
      const points=[point(s+1,inner,reverse?-3:0),point(s+1,outer,1),point(s,outer,1),point(s,inner,reverse?-3:0)];
      if(points.every(Boolean))draw(points,fill);
    };
    for(let s=first;s<last;s++){
      if(crossing.some(c=>Math.abs(c-s-.5)<1.5))continue;
      // One shared concrete edge, with a distinct paving tone and joints
      // inside each plaza. The kerb follows the surveyed racing surface.
      strip(s,7,24,[.57,.55,.51,1],true);
      const light=[1,.967,1.012,.985,1.018][s%5];
      strip(s,24,width,[...color.map(c=>c*light),1]);
      strip(s,122,124,[...color.map(c=>c*.80),1]);
      if(width>=300)strip(s,240,242,[...color.map(c=>c*.86),1]);
    }
  }
}

export function neighborhoodStreet(data,original) {
  const route=data.routeSet.variants[0];
  const replacements=['avenue-davit','plane-tree','honeylocust','zelkova','tree-guard'];
  const curated=original.filter(actor=>
    !neighborhoodAt(data,actor.progress/256)||!replacements.some(type=>actor.id?.startsWith(type+'-')));
  for(const {id,props,span} of blocks){
    const intervals=id==='chinatown'?[2,16,26]:id==='union'?[1,15,23]:[2,13,26];
    for(const [i,offset] of intervals.entries()){
      const s=mappedStation(data,Math.min(span[1]-1,span[0]+offset));
      if(s===null)continue;
      if(data.nativeDisplay.crossings.some(c=>Math.abs(c-s)<1.5))continue;
      curated.push(lampSite(data,s,i%2===0?-1:1,false));
    }
    for(const [i,[sample,side,offset,fixture]] of props.entries()){
      const s=mappedStation(data,sample);
      if(s===null)continue;
      const index=Math.floor(s),curb=route.surface[index*6+Number(side>0)];
      curated.push({id:id+'-'+fixture+'-'+i,kind:'neighborhood-fixture',fixture,variant:i,
        progress:Math.round(s*256),lateral:(curb+side*offset)*256,side,
        height:route.sideHeights[index*2+Number(side>0)]*256,
        depthPerMetre:256/data.metresPerSample,roadRoute:route});
    }
  }
  return curated;
}

export function neighborhoodPedestrians(data,cast) {
  const roadRoute=data.routeSet.variants[0];
  const crossings=data.nativeDisplay.crossings;
  return blocks.flatMap(({id,cast:group,castOffset=0,walkers},district)=>walkers.flatMap(([s,sign,offset],i)=>{
    const sample=mappedStation(data,s),side=sign<0?'left':'right';
    if(sample===null)return [];
    const nearCrossing=crossings.some(c=>Math.abs(c-sample)<1.1);
    const model=cast[group][castOffset+i];
    return {id:id+'-local-'+i,kind:'person',plaza:true,roadRoute,model,
      progress:Math.round(sample*256),side,offset,followCurb:true,
      gap:data.timesSquareFork.gapBySample,height:20*256,contact:{type:32},
      travel:nearCrossing||model.standingOnly||i%4===0?0:95+(i*43)%97,
      phase:179*i+district*557};
  }));
}

const charcoal=[.20,.23,.23,1],stone=[.67,.66,.60,1],wood=[.50,.33,.19,1],
  green=[.23,.34,.21,1],darkGreen=[.13,.22,.17,1],gold=[.83,.68,.37,1],
  greenPaint=[.17,.34,.31,1],cream=[.86,.81,.67,1];
const shade=(color,k)=>[...color.slice(0,3).map(value=>Math.min(1,value*k)),1];

export function drawNeighborhoodFixture(scene,record,draw) {
  const at=(x,y,z)=>scene.architecture(record.progress+Math.round(z*record.depthPerMetre),
    record.lateral+Math.round(x*91.4*256)*record.side,record.height+Math.round(y*91.4*256),record.roadRoute);
  const face=(points,color)=>{
    const projected=points.map(p=>at(...p));
    if(projected.every(Boolean))draw(projected,color);
  };
  const shell=(low,high,material)=>{
    for(let i=0;i<low.length;i++){
      const next=(i+1)%low.length;
      face([high[i],high[next],low[next],low[i]],shade(material,[.90,.76,1,.94][i%4]));
    }
    for(let i=1;i<high.length-1;i++)face([high[0],high[i],high[i+1],high[i+1]],shade(material,1.11));
  };
  const box=(x,z,w,d,y,h,c)=>{
    const ring=level=>[[x-w/2,level,z-d/2],[x+w/2,level,z-d/2],[x+w/2,level,z+d/2],[x-w/2,level,z+d/2]];
    shell(ring(y),ring(y+h),c);
  };
  const round=(x,z,w,d,y,h,c,top=1)=>{
    const ring=(level,scale)=>Array.from({length:8},(_,i)=>{
      const a=(i+.5)*Math.PI/4;
      return [x+Math.cos(a)*w*scale,level,z+Math.sin(a)*d*scale];
    });
    shell(ring(y,1),ring(y+h,top),c);
  };
  const pole=(x,z,r,y,h,c)=>round(x,z,r,r,y,h,c);
  const hoop=(x,z,c)=>{
    const p=Array.from({length:9},(_,i)=>{
      const a=Math.PI*i/8;
      return [x,z+Math.cos(a)*.31,.54+.31*Math.sin(a)];
    });
    p.unshift([x,z+.31,.04]);p.push([x,z-.31,.04]);
    for(let i=1;i<p.length;i++){
      const [u,a,b]=p[i-1],[v,d,e]=p[i];
      face([[u-.028,b,a],[v-.028,e,d],[v+.028,e,d],[u+.028,b,a]],c);
      face([[u,b-.028,a],[v,e-.028,d],[v,e+.028,d],[u,b+.028,a]],shade(c,.78));
    }
  };
  const v=record.variant;
  switch(record.fixture){
    case 'bollards':
      for(const z of [-1.17,0,1.17]){
        pole(0,z,.095,0,.77,charcoal);pole(0,z,.113,.77,.085,stone);
      }
      break;
    case 'bike-rack':
      for(const z of [-.84,0,.84])hoop(0,z,shade(charcoal,1.48));
      break;
    case 'stone-seat':
      for(const z of [-.52,.52])box(0,z,.57,.29,0,.34,stone);
      box(0,0,.64,1.69,.34,.12,stone);
      break;
    case 'planter':
      round(0,0,.58,.67,0,.52,v%2?charcoal:stone,1.19);
      round(0,0,.67,.75,.51,.076,v%2?charcoal:stone);
      for(const [i,[x,z]] of [[0,0],[-.37,-.24],[.4,-.22],[.25,.30],[-.33,.33]].entries())
        round(x,z,.25,.28,.59,.29+(i%3)*.13,i%2?green:darkGreen,.56);
      break;
    case 'cafe':
    case 'umbrella':{
      const paint=v%3===0?[.55,.28,.21,1]:greenPaint;
      pole(0,0,.055,0,.75,charcoal);round(0,0,.51,.51,.76,.04,paint);
      for(const z of [-.83,.83]){
        for(const x of [-.17,.17])box(x,z,.033,.033,0,.45,charcoal);
        box(0,z,.43,.40,.44,.039,paint);
        box(0,z+Math.sign(z)*.19,.40,.041,.49,.30,paint);
      }
      if(record.fixture==='umbrella'){
        pole(0,0,.035,.80,1.34,charcoal);
        round(0,0,1,1.12,2.02,.27,v%2?[.57,.62,.47,1]:gold,.04);
      }
      break;
    }
    case 'market':
    case 'striped-awning':{
      const market=record.fixture==='market';
      const width=market?1.55:1.21,length=market?2.20:2.08;
      const color=market?[cream,[.40,.51,.36,1],[.73,.71,.57,1]][v%3]:
        [[.63,.19,.15,1],gold,[.17,.45,.37,1]][v%3];
      for(const z of [-length*.48,length*.48])for(const x of [-width*.47,width*.47])pole(x,z,.024,0,1.95,charcoal);
      for(let i=0;i<8;i++){
        const a=length*(i/8-.5),b=a+length/8,c=!market&&i%2===0?cream:color;
        face([[-width/2,1.94,a],[-width/2,1.94,b],[0,2.39,b],[0,2.39,a]],c);
        face([[0,2.39,a],[0,2.39,b],[width/2,1.94,b],[width/2,1.94,a]],shade(c,.82));
        face([[-width/2,1.94,a],[-width/2,1.94,b],[-width/2,1.78,b],[-width/2,1.78,a]],shade(c,.88));
      }
      box(.13,0,.75,1.59,.13,.59,market?wood:charcoal);
      // falls through to produce trays inside the canopy
    }
    // fall through
    case 'produce':{
      const underCover=record.fixture!=='produce',y=underCover?.72:0;
      for(const [i,z] of [-.51,0,.51].entries()){
        box(.07,z,.68,.49,y,.12,wood);
        const color=[[.70,.25,.15,1],[.75,.51,.16,1],[.46,.60,.32,1]][(v+i)%3];
        for(const x of [-.13,.22])round(x,z,.17,.20,y+.105,.094,color,.63);
      }
      break;
    }
  }
}

export function nycCameraFraming(data,stationIndex){
    const northEnd=data?.parkApproach?.route.length??0;
    const parkLift=northEnd?26*Math.max(0,Math.min(1,(northEnd-Math.floor(stationIndex))/36)):0;
    const plaza=data?.timesSquarePaving;
    const framing=plaza?Math.max(0,Math.min(1,(stationIndex-plaza.first+46)/36,(plaza.last+22-stationIndex)/26)):0;
    const blend=framing*framing*(3-2*framing);
    const streetFraming=neighborhoodFraming(data,stationIndex);
    const bridges=data?.bridges??[];
    const bridgeFraming=Math.max(0,...bridges.map(b=>Math.max(0,Math.min(1,(stationIndex-b.firstSample+19)/34,(b.lastSample+18-stationIndex)/34))));
    const bridgeBlend=bridgeFraming*bridgeFraming*(3-2*bridgeFraming);
    const skylineLift=parkLift+18*blend+10*streetFraming+18*bridgeBlend;
    const lens=1-.145*blend-.07*streetFraming-.145*bridgeBlend;
    return {skylineLift,lens};
}
