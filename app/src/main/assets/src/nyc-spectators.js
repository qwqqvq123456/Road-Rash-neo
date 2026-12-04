const groups = [
  [3.5, -1, 3], [6.5, 1, 3], [10, -1, 2], [12.6, 1, 3],
  [16, -1, 3], [21, 1, 2], [24.5, -1, 3], [28, 1, 3],
  [31.2, 1, 2], [38, 1, 3], [41.5, -1, 3], [46, 1, 3],
  [52.5, -1, 3], [57, 1, 3], [64.5, -1, 3], [69, 1, 3],
  [74, -1, 3], [79, 1, 2],
];

function atRoadside(route, sample, side, inset, model, id) {
  const index = Math.floor(sample);
  if (index < 0 || index >= route.sampleCount - 1) return null;
  const road = index * 6;
  if ((route.surface[road + 4] | route.surface[road + 10]) & 56) return null;
  const column = Number(side > 0);
  const inner = route.surface[road + column], outer = route.surface[road + 2 + column];
  const fraction = sample - index;
  const nextInner = route.surface[road + 6 + column], nextOuter = route.surface[road + 8 + column];
  const clearance = Math.min((outer - inner) * side, (nextOuter - nextInner) * side);
  if (clearance < 30) return null;
  const curb = inner + (nextInner - inner) * fraction;
  const height = route.sideHeights?.[index * 2 + column] ?? 0;
  return {
    id, model, kind: 'person', plaza: true, roadRoute: route, contact: {type: 32},
    progress: Math.round(sample * 256), lateral: Math.round((curb + side * Math.min(inset, clearance - 12)) * 256),
    height: height * 256, heading: -side * 0x400000,
    facingMirror: side > 0,
    action: 'Stnd', actionTick: 0,
  };
}

export function raceStartCrowd(route, startProgress, cast) {
  if (!cast) return [];
  const start = startProgress / 256, people = [];
  const {spectators, marshal} = cast;
  for (const side of [-1, 1]) {
    for (let group = 0; group < 3; group++) {
      for (let i = 0; i < 3; i++) {
        const sample = start + 3.3 + group * 4.45 + i * .37 + (side > 0 ? .62 : 0);
        const person = atRoadside(route, sample, side, 47 + (i % 2) * 41,
          spectators[(group * 7 + i + (side > 0 ? 17 : 0)) % spectators.length],
          'start-fan-' + side + '-' + group + '-' + i);
        if (person) people.push(person);
      }
    }
  }
  const station=start+2.5, i=Math.floor(station), blend=station-i;
  if(marshal&&i>=0&&i+1<route.sampleCount){
    const middle=n=>(route.surface[n*6]+route.surface[n*6+1])/2;
    people.push({id:'start-flag-marshal',model:marshal,kind:'person',plaza:true,roadRoute:route,
      contact:{type:32},progress:Math.round(station*256),
      lateral:Math.round((middle(i)*(1-blend)+middle(i+1)*blend)*256),height:0,
      heading:0,action:'Stnd',actionTick:0});
  }
  return people;
}

export function raceFinishCrowd(data,cast) {
  const spectators=cast?.spectators,finish=data.loop?.finish;
  if(!finish||!spectators?.length)return [];
  const route=data.routeSet.variants[0],people=[];
  for(const side of [-1,1]){
    for(let group=0;group<9;group++){
      for(let i=0;i<3;i++){
        const sample=finish-12.9+group*2.42+i*.34+(side>0?.85:0);
        const fan=atRoadside(route,sample,side,92+(i%2)*63,
          spectators[(group*5+i+(side>0?23:0))%spectators.length],'finish-fan-'+side+'-'+group+'-'+i);
        if(fan)people.push(fan);
      }
    }
  }
  return people;
}

export function returnSquareSpectators(data,cast){
  const steps=data.loop?.returnSteps,spectators=cast?.spectators;
  if(!steps?.length||!spectators?.length)return [];
  const route=data.routeSet.variants[0];
  return [2,4,7,10,13,16,19,22,25].flatMap((index,i)=>{
    const {points,height}=steps[index];
    return [0,1].map(j=>{
      const t=j*.47+.17+(i*3%5)*.038;
      const progress=(points[0][0]+points[3][0])*.5*(1-t)+(points[1][0]+points[2][0])*.5*t;
      const lateral=(points[0][1]+points[3][1])*.5*(1-t)+(points[1][1]+points[2][1])*.5*t;
      return {id:`duffy-step-${index}-${j}`,model:spectators[(i*7+j*3)%spectators.length],
        kind:'person',plaza:true,roadRoute:route,contact:{type:32},progress:Math.round(progress),lateral:Math.round(lateral*256),
        height:Math.round(height*256),heading:0x7f0000,action:'Stnd',actionTick:0};
    });
  });
}

export function timesSquareSpectators(data, cast) {
  if (!cast) return [];
  const people = [], route = data.routeSet.variants[0];
  const {first, last} = data.timesSquarePaving;
  const {timesSquareCrosswalks: crossings, timesNorthAvenue: avenue} = data;
  let personIndex = 0;
  for (const [delta, side, count] of groups) {
    // Search along the same block for a clear curb. In the north arm the
    // Seventh Avenue lanes can extend beyond Broadway's normal road edge.
    for (const adjustment of [0, .8, -.8, 1.6, -1.6, 2.4, -2.4, 3.2, -3.2]) {
      const sample = first + delta + adjustment;
      if (sample + 1 >= last || crossings.some(c => Math.abs(sample + .4 - c) < 1.9)) continue;
      const cluster = Array.from({length: count}, (_, i) => atRoadside(route, sample + i * .31, side,
        99 + (i % 2) * 48, cast.spectators[(personIndex + i) % cast.spectators.length],
        'square-fan-' + (personIndex + i)));
      if (cluster.some(person => !person || people.some(prior => prior.heading === person.heading &&
        Math.abs(prior.progress - person.progress) < 90))) continue;
      if (cluster.some(person => {
        const center = avenue?.centers[(person.progress >> 8) - avenue.first];
        return center != null && Math.abs(person.lateral / 256 - center) < 425;
      })) continue;
      people.push(...cluster);
      personIndex += count;
      break;
    }
  }
  return people;
}

export function originalStartPresentation(person, startProgress, cast, tick=0) {
  if (!cast || person.kind !== 'person' || !person.sourceRecord) return person;
  const distance = (person.originProgress ?? person.progress) - startProgress;
  if (!(distance >= -256 && distance < 20 * 256)) return person;
  const route = person.roadRoute;
  const road = (person.progress >> 8) * 6;
  const facingMirror = person.lateral / 256 > (route.surface[road] + route.surface[road + 1]) * .5;
  if(person.sourceKind!==10&&(person.sourceKind>=5||(!person.hit&&person.action!=='Stnd')))return person;
  const index=Math.floor((person.sourceRecord.sourceOffset??person.originProgress)/4)%cast.spectators.length;
  const model=person.sourceKind===10?cast.marshal:cast.spectators[index];
  if(person.hit){
    if(model.startMarshal&&!model.streetActions){
      const age=Math.max(0,tick-person.actionTick),side=facingMirror?-1:1;
      const falling=person.action==='Fal';
      return {...person,model,facingMirror,fallAge:falling?Math.min(age,79):null,fallSide:side,plaza:true,
        starterImpact:side*(falling?(model.fallFrames?0:1.4*Math.min(1,age/10)):.15*Math.sin(Math.PI*Math.min(1,age/18)*2))};
    }
    if(!model.streetActions||person.action!=='Fal')return {...person,model,facingMirror,plaza:true};
    // Native traffic keeps a fallen pedestrian down until its own state ends.
    return {...person,model,fallAge:Math.min(79,Math.max(0,tick-person.actionTick)),fallSide:facingMirror?-1:1,plaza:true};
  }
  return {...person,model,facingMirror,plaza:true};
}

export function marshalFrame(model, tick) {
  const t=Math.max(0,Math.floor(tick));
  if(!model.frameTicks)return model.nycFrames[Math.floor(t/6)%6];
  let phase=t%model.frameTicks.reduce((sum,duration)=>sum+duration,0);
  for(const [index,duration] of model.frameTicks.entries()){
    if(phase<duration)return model.nycFrames[index];
    phase-=duration;
  }
}


// The street kit also contains whole crowds painted on single cards. Give
// each onlooker their own foot position, costume and collision animation.
export function separateStreetCrowds(scenery,people,cast,busker,emptyTable){
  const props=[];
  for(const actor of scenery){
    const table=actor.fixture==='bistro-guests';
    const bench=actor.file?.startsWith('nyc-plaza103/bench-guest-');
    if(!table&&!bench&&!/^(square-group-|red-steps-|visitors-|sax-player-|cafe-pair-)/.test(actor.id??'')){
      props.push(actor);
      continue;
    }
    if(table)props.push({...actor,...emptyTable,id:actor.id.replace('bistro-guests','bistro-open'),fixture:'bistro-open'});
    const musician=actor.id.startsWith('sax-player-');
    const count=musician||bench?1:actor.id.startsWith('square-group-')?3:2;
    const first=Math.floor(actor.progress/256);
    for(let i=0;i<count;i++){
      const offset=i-(count-1)/2;
      // Guests stand clear of the chairs, and on the pavement side of a
      // stone bench. Furniture and each individual retain separate contacts.
      const x=bench?-Math.sign(actor.lateral)*42:offset*(table?176:53);
      people.push({id:actor.id+'-person-'+i,kind:'person',plaza:true,roadRoute:actor.roadRoute,
        model:musician&&busker?busker:cast[(first+i*7)%cast.length],contact:{type:32},
        progress:actor.progress+(actor.id.startsWith('red-steps-')?0:Math.round(offset*61)),
        lateral:actor.lateral+Math.round(x*256),height:actor.height,
        heading:0,action:'Stnd',actionTick:0,facingMirror:i%2===1});
    }
  }
  return props;
}
