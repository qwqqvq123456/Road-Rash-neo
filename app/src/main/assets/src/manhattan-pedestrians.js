import {nycBridgeAt} from './nyc-bridges.js?v=1.49';
import {bridgeRoadsideOffset} from './nyc-bridge-road.js?v=0.99';
// The PC street cast uses about 70 visible sprite units for a standing adult.
// The HD cast is authored at 80 units per 175 cm, including its action frames.
export const NYC_PEDESTRIAN_SCALE=70/80;

// Plaza pedestrians use the PC street sprites and stand on world coordinates.
const outfits = [10, 12, 103, 111, 113, 117, 118, 138];
const groups = [
  // Sample, side, lateral offsets in world units. Outer locations use the
  // local carriageway boundary, while the island uses Broadway coordinates.
  [62.8, 'left', [584, 706]],
  [69.2, 'right', [607, 701]],
  [76, 'left', [632, 705]],
  [88, 'right', [650, 712]],
  [103.5, 'left', [520, 693]],
  [107, 'right', [603, 731]],
  [112, 'left', [575, 684, 742]],
  [121, 'left', [524, 680]],
  [126, 'right', [585, 721]],
  [141.6, 'left', [558, 645, 718]],
  [145, 'left', [602, 711]],
  [148, 'left', [576, 668, 728]],
  [148, 'island', [332, 490, 641]],
  [148.9, 'right', [515, 685]],
  [150, 'island', [410, 566]],
  [154.8, 'left', [598, 736]],
  [156.3, 'island', [251, 663, 795]],
  [158.5, 'right', [631, 728]],
  [160, 'island', [297, 487, 794]],
  [164.8, 'left', [595, 732]],
  [165.3, 'island', [380, 887, 1098]],
  [170.6, 'left', [565, 602]],
  [173, 'island', [1290, 1510, 1645]],
  [177, 'right', [600, 675]],
  [181, 'left', [578, 710]],
  [188, 'right', [573, 707]],
  [192, 'right', [584, 723]],
  [197, 'left', [608, 725]],
  [220, 'left', [578, 698]],
];

export function manhattanPedestrians(data, trafficData, hd={characters:{}}) {
  const roadRoute = data.routeSet.variants[0];
  const original=groups.flatMap(([sample, side, offsets], group) => offsets.map((offset, index) => {
    const id = group * 4 + index;
    return {
      id: 'plaza-pedestrian-' + id, kind: 'person', plaza: true, roadRoute, height: 20 * 256,
      contact: {type: 32}, model: trafficData.families[outfits[(group * 3 + index) % outfits.length]][0],
      progress: Math.round((sample + (data.parkApproach?.route.length??0) + index * .24) * 256), offset, side,
      gap: data.timesSquareFork.gapBySample,
      travel: (group + index) % 4 === 0 ? 0 : 108 + id % 43,
      phase: id * 131,
    };
  }));
  const models=['orange-pack','tourist','black-blazer','commuter','local','courier','officer'].map(name=>hd.characters[name]).filter(Boolean);
  if(!models.length)return original;
  // Retain the original crowd placement with consistently authored HD people.
  const contemporary=['red-hoodie','denim-camera','varsity','black-blazer','orange-pack'].map(name=>hd.characters[name]).filter(Boolean);
  original.forEach((person,i)=>{
    person.model=models[i%models.length];
    if(contemporary.length&&(!person.travel||i%3===0)){
      person.model=contemporary[(i+Math.floor(i/6))%contemporary.length];
      if(person.model.standingOnly)person.travel=0;
    }
  });
  const added=[];
  for(let sample=66,id=0;sample<data.finishSample-5;sample+=9,id++){
    if(nycBridgeAt(data,sample)||roadRoute.surface[sample*6+4]&32)continue;
    for(const side of id%3?['left','right']:['left'])added.push({
      id:'nyc-person-'+id+'-'+side,kind:'person',plaza:true,roadRoute,height:20*256,
      contact:{type:32},model:models[(id+(side==='right'?1:0))%models.length],
      progress:sample*256,offset:590+id%4*32,side,gap:data.timesSquareFork.gapBySample,
      travel:id%4===0?0:70+id%35,phase:id*97,
    });
  }
  // Onlookers gather beside the existing plazas, leaving a walking aisle
  // alongside the kerb. Their poses (camera, map, sax) read at game scale.
  const spectators=contemporary;
  const plazaFeatures=new Map([[4,'barista'],[18,'photographer'],[12,'purple-busker']]);
  for(const [i,person] of original.entries()){
    if(!spectators.length||person.side==='island'||i%3===2)continue;
    const model=hd.characters[plazaFeatures.get(i)]??spectators[(i+Math.floor(i/6)+2)%spectators.length];
    added.push({...person,id:'plaza-spectator-'+i,model,
      progress:person.progress+Math.round((.56+(i%5)*.13)*256),offset:Math.min(720,person.offset+46),travel:0});
  }
  const walkers=['emerald-shell','coffee-denim','plum-cardigan','downtown-walker','matcha-walker','office-commuter','orange-pack','tourist']
    .map(id=>hd.characters[id]).filter(m=>m&&!m.standingOnly);
  if(walkers.length)for(const [s,kind,side,id] of data.curbSites??[]){
    const count=kind==='subway'?5:kind==='shelter'?4:kind==='signal'?2:3;
    for(let j=0;j<count;j++){
      const position=s-2.8+j*1.25,offset=kind==='subway'?615+j%2*58:623+j%3*43;
      added.push({id:'sidewalk-'+id+'-'+j,kind:'person',plaza:true,roadRoute,height:20*256,
        contact:{type:32},model:walkers[(id+j*3)%walkers.length],progress:Math.round(position*256),
        offset,side:side<0?'left':'right',gap:data.timesSquareFork.gapBySample,
        travel:j===1&&kind==='shelter'?0:165+(id+j*37)%190,phase:(id%508)+j*83});
    }
  }
  const longitudinal=Object.values(hd.characters).filter(model=>model.longitudinal);
  if(longitudinal.length){
    // Walkers in the same aisle pass in opposite directions. Their sprite
    // orientation is derived from the sign of their actual displacement.
    for(const [i,person] of [...original,...added].entries()){
      if(!person.travel)continue;
      person.model=longitudinal[(i*7+Math.floor(i/13))%longitudinal.length];
      person.travel=person.side==='island'?160:320+(i*109)%360;
      person.phase=(i*883)%3200;
    }
    const fork=data.timesSquareFork;
    for(let s=fork.startSample-45;s<fork.endSample+9;s+=2){
      const n=s-fork.startSample+45;
      for(const [aisle,side] of ['left','right','island'].entries()){
        const gap=fork.gapBySample[s]??0;
        if(side==='island'&&gap<520)continue;
        const j=n+aisle*13, model=longitudinal[(n*7+aisle*3)%longitudinal.length];
        added.push({id:'broadway-plaza-'+s+'-'+aisle,kind:'person',plaza:true,roadRoute,
          model,height:20*256,contact:{type:32},side,gap:fork.gapBySample,
          progress:Math.round((s+.16*aisle+.14*(j%3))*256),
          offset:side==='island'?gap*(.34+.08*(j%4)):553+(j*37)%135,
          travel:side==='island'?92:225+j%161,phase:j*851});
      }
    }
    // Stagger independent walkers across the paved Broadway blocks. Leave a
    // central event aisle and clear both Seventh Avenue and the cross streets.
    const paving=data.timesSquarePaving;
    if(paving)for(let i=0,s=paving.first+1.5;s<paving.last-2;i++,s+=1.13){
      if(data.timesSquareCrosswalks.some(c=>Math.abs(c-s)<1.7))continue;
      const n=s-paving.first, index=Math.floor(s);
      const signed=n<35?(i%3===0?-1:1)*(190+(i*91)%243):
        i%3===0?-(275+(i*47)%165):Math.min((fork.gapBySample[index]??0)-150,120+(i*89)%970);
      if(n>=35&&signed>-175&&(fork.gapBySample[index]??0)<680)continue;
      const travel=120+(i*31)%150;
      added.push({id:'bowtie-walker-'+i,kind:'person',plaza:true,roadRoute,model:longitudinal[(i*13+7)%longitudinal.length],
        height:20*256,contact:{type:32},side:'island',gap:fork.gapBySample,offset:signed,progress:Math.round(s*256),
        travel,phase:i*641});
    }
    const signals=data.nativeTimesIntersections.filter(j=>j.center===0);
    for(const [i,junction] of signals.entries()){
      const nearSquare=['W 46 St','W 47 St'].includes(junction.street);
      const count=nearSquare?8:2*Number(i%4===2);
      for(let n=0;n<count;n++){
        const side=n%2===0?'left':'right';
        // Keep the animated groups next to the junction, on its sidewalks.
        added.push({id:'kerb-walker-'+i+'-'+n,kind:'person',plaza:true,roadRoute,contact:{type:32},
          model:longitudinal[(i*11+n)%longitudinal.length],height:20*256,
          progress:junction.progress+(n<4?-1010:920)+(n%4)*113,side,offset:622+(n%4)*23,
          gap:fork.gapBySample,travel:85+(n%3)*19,phase:i*173+n*193});
      }
    }
  }
  const marshal=hd.characters.marshal;
  if(marshal)added.push({id:'nyc-start-marshal',kind:'person',plaza:true,roadRoute,height:20*256,
    contact:{type:32},model:marshal,progress:Math.round(51.8*256),offset:510,side:'left',
    gap:data.timesSquareFork.gapBySample,travel:0,phase:0});
  const population=[...original,...added];
  // Deal the combined cast in street order. Adjacent blocks see different
  // people, and all fifty new identities get real placements on the course.
  const cast=longitudinal.slice();
  if(cast.length&&cast.some(model=>model.heightCm)){
    let seed=271021;
    for(let i=cast.length-1;i>0;i--){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const j=seed%(i+1);
      [cast[i],cast[j]]=[cast[j],cast[i]];
    }
    const alongStreet=population.filter(p=>p.travel&&p.model.longitudinal).sort((a,b)=>a.progress-b.progress);
    alongStreet.forEach((p,i)=>{p.model=cast[i%cast.length];});
  }
  const avenue=data.timesNorthAvenue;
  if(avenue)for(const person of population){
    const s=person.progress/256;
    if(s>=avenue.first-3&&s<=avenue.last+3)person.northAvenue=avenue;
  }
  return population;
}

export function streetReferenceCast(data,cast,walkers,extraWalkers=[]){
  const route=data.routeSet.variants[0],gap=data.timesSquareFork.gapBySample;
  const out=[];
  const locals=[walkers.coat,walkers.briefcase,...extraWalkers];
  const neighborhoods=[cast.classic,cast.office,cast.downtown,cast.midtown,cast.front,cast.fashion];
  for(let i=0;i<Math.max(...neighborhoods.map(group=>group.length));i++){
    for(const group of neighborhoods)if(group[i])locals.push(group[i]);
  }
  const groups={locals,students:[walkers.student,...cast.students],dogs:[walkers.dog,...cast.dogs]};
  const next={locals:0,students:0,dogs:0};
  for(let sample=59,i=0;sample<data.finishSample-8;sample+=12,i++){
    if(nycBridgeAt(data,sample)||(route.surface[sample*6+4]&56))continue;
    const park=sample<data.parkApproach.route.length||sample>data.loop.park;
    const role=park&&i%2===0?'dogs':i%5===2?'students':'locals';
    const models=groups[role],model=models[next[role]++%models.length];
    out.push({id:'street-walker-'+sample,kind:'person',animal:role==='dogs',plaza:true,model,side:i%2?'right':'left',
      progress:sample*256,height:20*256,roadRoute:route,contact:{type:32},followCurb:true,
      offset:112+i%5*16,gap,travel:150+i%7*14,phase:i*113});
  }
  return out;
}

export function manhattanPedestrianFiles(people) {
  const files = new Set();
  for (const {model} of people) {
    if(model.nycFrames){
      for(const frame of model.nycFrames)files.add(frame.file);
      if(model.streetActions)files.add(model.streetActions[0].file);
      for(const frame of model.fallFrames??[])files.add(frame.file);
      continue;
    }
    for (const {tag, slots} of model.groups) {
      if (tag !== 'Stnd' && !tag.startsWith('Mov') && !tag.startsWith('Fal')) continue;
      for (const slot of slots) {
        const {file} = model.slots[slot];
        if (file) files.add(file);
      }
    }
  }
  return files;
}

export function manhattanPedestrianAt(person, tick) {
  if(person.crosswalk){
    const {x0,x1,z0,z1,steps,leg}=person.crosswalk;
    const elapsed=(tick+person.phase)%(2*leg);
    const returning=elapsed>=leg, step=elapsed%leg;
    const fraction=Math.min(step/steps,1), t=returning?1-fraction:fraction;
    return {...person,progress:Math.round(z0+(z1-z0)*t),lateral:Math.round((x0+(x1-x0)*t)*256),
      onFootRoute:true,towardCamera:returning?(z1>z0):(z1<z0),
      facingMirror:Boolean(person.model.profileStride)&&(returning?(x1>x0):(x1<x0)),action:step<steps?'Mov':'Stnd',actionTick:tick-step};
  }
  const {travel, phase, side, offset, gap} = person;
  const leg = travel * 2;
  const rest = 80;
  const elapsed = travel ? (tick + phase) % ((leg + rest) * 2) : 0;
  const returning = elapsed >= leg + rest;
  const step = elapsed % (leg + rest);
  const shift = Number(returning) * 2 - 1;
  const walking = travel > 0 && step < leg;
  const progress = person.progress + shift * (travel - Math.min(step, leg));
  const curb = gap[progress >> 8] + ((gap[(progress >> 8) + 1] - gap[progress >> 8]) * (progress & 255) >> 8);
  let x = side === 'left' ? -offset : side === 'right' ? curb + offset : offset;
  let height=person.height;
  if(person.followCurb){
    const right=Number(side==='right'),i=progress>>8,t=(progress&255)/256;
    const {surface,sideHeights}=person.roadRoute;
    const edge=surface[i*6+right]*(1-t)+surface[(i+1)*6+right]*t;
    x=edge+(right?offset:-offset);
    height=Math.round((sideHeights[i*2+right]*(1-t)+sideHeights[(i+1)*2+right]*t)*256);
  }
  const avenue=person.northAvenue;
  if(avenue&&progress>=avenue.first*256&&progress<avenue.last*256){
    const j=(progress>>8)-avenue.first;
    const a=avenue.centers[j],b=avenue.centers[j+1];
    if(a!=null&&b!=null){
      const center=a+(b-a)*(progress&255)/256;
      if(x>=center-405&&x<center+405)x=center+405+(phase%47);
    }
  }else if(side==='island'&&curb>0&&x>0){
    x=Math.min(x,Math.max(-130,curb-120));
  }
  // The native walk cells are a left profile and its mirror.
  const heading = (returning !== (side === 'left') ? 1 : -1) * 0x400000;
  const {model, roadRoute, contact, kind, plaza} = person;
  return {model,roadRoute,height,contact,kind,plaza,progress,lateral:bridgeRoadsideOffset(roadRoute,progress,x*256),heading,
    side,phase,onFootRoute:travel>0,towardCamera:returning,action:walking?'Mov':'Stnd',actionTick:tick-step};
}

// Authored Manhattan people use Broadway's road chart. Keep them clear of
// both race branches and the separate northern Seventh Avenue car lanes.
export function reserveManhattanRaceLanes(world,data) {
  if(!data||world.kind!=='person'||(data.id==='EDO'&&world.crosswalk))return world;
  const [broadway,seventh]=data.routeSet.variants;
  if(world.roadRoute!==broadway)return world;
  const i=world.progress>>8,part=(world.progress&255)/256;
  if(i<0||i>=broadway.sampleCount-1||nycBridgeAt(data,i))return world;
  const lerp=(a,b)=>a+(b-a)*part;
  const streetEdges=road=>[0,1].map(j=>lerp(road.surface[i*6+j],road.surface[(i+1)*6+j]));
  const streets=[streetEdges(broadway)];
  const fork=data.timesSquareFork;
  if(seventh&&i>=fork.startSample-1&&i<fork.endSample){
    const gap=lerp(fork.gapBySample[i],fork.gapBySample[i+1]);
    streets.push(streetEdges(seventh).map(x=>x+gap));
  }
  const avenue=data.timesNorthAvenue;
  const n=i-(avenue?.first??0),a=avenue?.centers[n],b=avenue?.centers[n+1];
  if(a!=null&&b!=null){
    const center=lerp(a,b);
    streets.push([center-355,center+355]);
  }
  const x=world.lateral/256,margin=61;
  if(streets.every(([l,r])=>x<=l-margin||x>=r+margin))return world;
  const spread=7+(world.phase??0)%46;
  const sides=streets.flatMap(([l,r])=>[l-margin-spread,r+margin+spread])
    .filter(v=>streets.every(([l,r])=>v<=l-margin||v>=r+margin));
  const preferred=world.side==='left'?Math.min(...sides):world.side==='right'?Math.max(...sides):null;
  const lateral=preferred??sides.reduce((near,p)=>Math.abs(p-x)<Math.abs(near-x)?p:near);
  return {...world,lateral:Math.round(lateral*256)};
}

export function pedestrianFallFrame(frames,age,side,offset=0){
 const pose=age<7?0:age<18?1:age<80?2:age<97?3:0;
 return {...frames[offset+pose],mirror:side<0};
}

// Native logical sizes/foot anchors are independent of the HD bitmap size.
export function nycPersonFrame(actor,tick){
 const frames=actor.model.nycFrames;
 const actions=actor.model.streetActions??(actor.model.fallStart!=null?frames:null);
 if(actions){
  const view=actor.towardCamera?0:4,age=actor.fallAge;
  if(age!=null&&age<104){
   return pedestrianFallFrame(actions,age,actor.fallSide,8);
  }
  if(actor.model.profileStride){
   const count=actor.model.profileStride;
   return frames[actor.action==='Mov'?Math.floor(Math.max(0,tick-actor.actionTick)/11)%count:count];
  }
  if(actor.action==='Mov'||actor.onFootRoute||actions===frames){
   const frame=actor.action==='Mov'?Math.floor(Math.max(0,tick-actor.actionTick)/16)%4:0;
   return actions[view+frame];
  }
 }
 if(actor.model.longitudinal){
  const count=actor.model.stridesPerView??2;
  const ticks=actor.model.strideFrameTicks??16;
  const frame=actor.action==='Mov'?Math.floor(Math.max(0,tick-actor.actionTick)/ticks)%count:0;
  return frames[(actor.towardCamera?0:count)+frame];
 }

 if(actor.model.standingOnly)return frames[0];
 if(actor.model.frontStride){
  const frame=actor.action==='Mov'?frames[Math.floor((tick-actor.actionTick)/16)%2]:frames[2]??frames[0];
  return {...frame,mirror:actor.heading<0};
 }
 if(actor.model.walkCycleLength){
  const count=actor.model.walkCycleLength;
  if(actor.action!=='Mov')return frames[count];
  return {...frames[Math.floor((tick-actor.actionTick)/8)%count],mirror:actor.heading<0};
 }
 if(actor.model.marshal){
  return frames[Math.floor(tick/3)%frames.length];
 }
 const walking=actor.action==='Mov',index=walking?Math.floor(tick/7)%6:actor.lateral>0?6:7;
 return {...frames[index],mirror:walking&&actor.heading<0};
}
