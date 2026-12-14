// Authored street objects use race coordinates: 8.8 lateral, route progress longitudinal.
import {contactRoadView} from './pc-contact-roads.js?v=0.64';
import {combatForwardReach,combatLateralReach} from './pc-combat.js?v=city-feedback28';
import {contactFixedObstacle} from './pc-object-contact.js?v=city-feedback28';
import {manhattanPedestrianAt,reserveManhattanRaceLanes} from './manhattan-pedestrians.js?v=edo-scramble3';

import {resolvePersonContact} from './pc-person-contact.js?v=0.64';
import {sourceTrafficContact} from './pc-traffic.js?v=city-feedback28';

const personContact=sourceTrafficContact('person');
function radiusOf(actor,type){
  return type==='person'?personContact.halfWidth/256:actor.halfWidth??(type==='plant'?27:Math.min(actor.radius??27,72));
}
const bucketSize=8*256;

// Both streets share the same longitudinal stations, while each fork has
// a private native road node. The plaza cast is authored in Broadway's
// coordinates, including people standing at the Seventh Avenue curb.
function streetContactView(data,bike,route){
  const view=contactRoadView(bike,route);
  if(view)return view;
  const fork=data?.timesSquareFork,roads=data?.routeSet.variants;
  const sample=bike.progress>>8;
  if(!fork||route!==roads[0]||bike.roadRoute!==roads[1]||
     sample<fork.startSample||sample>=fork.endSample)return null;
  return {body:bike,fork,commit(){}};
}
function inBikeChart(world,view){
  if(!view.fork)return world;
  const i=world.progress>>8,fraction=world.progress&255;
  const a=view.fork.gapBySample[i]??0,b=view.fork.gapBySample[i+1]??0;
  return {...world,lateral:world.lateral-(a*256+(b-a)*fraction)};
}

function category(actor){
  const name=[actor.fixture,actor.id,actor.file].join(' ');
  if(/grating|crosswalk|manhole/.test(name))return null;
  if(actor.kind==='person'||/square-group|red-steps|visitors|sax-player|cafe-pair/.test(name))return 'person';
  if(/tree|honeylocust|zelkova|potted|planter|shrub|hedge/.test(name))return 'plant';
  return 'fixture';
}

// Intersection of the bike's swept rectangle with the object's footprint.
function crossing(body,world,radius,type){
  const halfLength=world.halfLength??(type==='person'?personContact.halfLength:28);
  let entry=0,exit=1,forwardEntry=false;
  for(const [start,end,center,half,longitudinal] of [
    [body.previousProgress,body.progress,world.progress,body.contact.halfLength+halfLength,true],
    [body.previousLateral,body.lateral,world.lateral,body.contact.halfWidth+radius*256,false],
  ]){
    if(end===start){if(Math.abs(start-center)>half)return null;continue;}
    const a=(center-half-start)/(end-start),b=(center+half-start)/(end-start);
    const near=Math.min(a,b);
    if(near>=entry){entry=near;forwardEntry=longitudinal;}
    exit=Math.min(exit,Math.max(a,b));
    if(entry>exit)return null;
  }
  const height=body.previousHeight+(body.height-body.previousHeight)*entry;
  const clearance=height-(world.height??0);
  if(world.collisionHeight!=null){
    if(clearance>world.collisionHeight||clearance+2*(body.contact.halfHeight??8960)<0)return null;
  }else if(Math.abs(clearance)>=12544||type==='person'&&clearance>=personContact.halfHeight)return null;
  const x=body.previousLateral+(body.lateral-body.previousLateral)*entry;
  // A 12-unit tree trunk is narrower than half the bike's contact box.
  // Requiring the whole bike centre section inside it made a frontal hit
  // impossible. Test central overlap even for a narrow solid trunk.
  const core=Math.max(radius*256-body.contact.halfWidth/2,Math.min(radius*256,body.contact.halfWidth/2));
  const frontal=forwardEntry&&Math.abs(x-world.lateral)<core;
  return {t:entry,frontal,forwardEntry,x};
}

// Evaluate the PC callback at first contact. A fast bike can cross the whole
// footprint between samples. Commit the separated position into the motion core.
function contactPerson(bike,world,hit,tick){
  // Sidewalk entry can already have lifted the suspension. Resolve on the
  // pedestrian's local plane, preserving a larger existing wheel impulse.
  const routeMask=bike.routeMask??3;
  const at={...bike,progress:Math.round(bike.previousProgress+(bike.progress-bike.previousProgress)*hit.t),
    lateral:Math.round(hit.x),height:0,previousHeight:0,verticalSpeed:0,lateralSpeed:bike.lateralSpeed??0,
    steerState:bike.steerState??0,routeMask};
  const person={contact:personContact,progress:world.progress,previousProgress:world.progress,
    lateral:world.lateral,previousLateral:world.lateral,rawSpeed:0,lateralSpeed:0,routeMask};
  if(resolvePersonContact(at,person,{tick})!==1)return null;
  bike.progressDelta=(bike.progressDelta??0)+at.progress-bike.progress;
  bike.progress=at.progress;
  bike.lateral=at.lateral;
  if(at.height>0){
    bike.height=Math.max(bike.height??0,(world.height??0)+at.height);
    bike.verticalSpeed=Math.max(bike.verticalSpeed??0,at.verticalSpeed);
  }
  bike.rawSpeed=at.rawSpeed;
  if(bike.isPlayer)(bike.soundEvents??=[]).push({eventId:1});
  return person.action;
}

export class NYCRoadsideContacts{
  constructor(data,assets){
    this.data=data;this.roads=new Map();this.hits=new Map();this.walkDelays=new WeakMap();
    const place=(actor,moving=false)=>{
      const type=category(actor);if(!type||!actor.roadRoute)return;
      const travel=moving?actor.travel??0:actor.halfLength??0;
      const entry={actor,type,moving};
      let road=this.roads.get(actor.roadRoute);
      if(!road)this.roads.set(actor.roadRoute,road=new Map());
      for(let n=Math.floor((actor.progress-travel)/bucketSize);n<=Math.floor((actor.progress+travel)/bucketSize);n++){
        let list=road.get(n);if(!list)road.set(n,list=[]);
        list.push(entry);
      }
    };
    for(const actor of [...assets.roadsideActors,...assets.squarePeople,...assets.startCrowd,...(assets.solidFootprints??[])])place(actor);
    for(const actor of assets.manhattanPedestrians)place(actor,true);
  }
  movingPeopleInView(route,from,to){
    const first=Math.floor(from/bucketSize),last=Math.floor(to/bucketSize),cached=this.walkerWindow;
    if(cached?.route===route&&cached.first===first&&cached.last===last)return cached.people;
    const index=this.roads.get(route),actors=new Set();
    if(index)for(let n=first;n<=last;n++){
      for(const entry of index.get(n)??[])if(entry.moving)actors.add(entry.actor);
    }
    const people=[...actors];
    this.walkerWindow={route,first,last,people};
    return people;
  }
  world(actor,moving,tick){
    const hit=this.hits.get(actor);
    if(hit?.type==='person'&&tick<hit.tick+hit.duration){
      const fallAge=Math.max(0,tick-hit.tick);
      if(hit.action==='Shk')return {...hit.world,action:'Shk',actionTick:hit.tick};
      return {...hit.world,action:hit.nativeFall?'Fal':'Stnd',actionTick:hit.tick,
        fallAge,fallSide:hit.side};
    }
    if(actor.model?.startMarshal)return actor;
    if(!moving)return reserveManhattanRaceLanes(actor,this.data);
    const delay=this.walkDelays.get(actor)??0;
    const world=manhattanPedestrianAt(actor,tick-delay);
    world.actionTick+=delay;
    return reserveManhattanRaceLanes(world,this.data);
  }
  angle(actor,tick){
    const hit=this.hits.get(actor);if(!hit)return 0;
    const t=Math.max(0,tick-hit.tick);
    if(t>=hit.duration)return 0;
    if(hit.action==='Shk')return actor.model?.nycFrames?hit.side*.15*Math.sin(Math.PI*2*t/hit.duration):0;
    if(hit.nativeFall||actor.model?.fallFrames||actor.model?.streetActions||actor.model?.fallStart!=null)return 0;
    if(hit.type==='person')return hit.side*1.40*Math.min(1,t/10)*Math.min(1,Math.max(0,110-t)/26);
    const strength=hit.type==='plant'?.20:.095;
    return t>=35?0:hit.side*strength*Math.sin(t*.4)*Math.exp(-t/10);
  }
  pedestrianTarget(body,tick,type,right=null){
    if(body.fallState||body.fallEvent)return null;
    const reach=combatLateralReach(type);
    let best=null;
    for(const [route,index] of this.roads){
      const view=streetContactView(this.data,body,route);
      if(!view)continue;
      const bike=view.body;
      // Aim ahead during wind-up, but a strike must meet the pedestrian
      // during the active frame, on the correct side of the moving bike.
      const from=bike.previousProgress,to=bike.progress;
      const prediction=right===null?Math.max(0,to-from)*8:0;
      const reachZ=combatForwardReach(bike);
      const lo=Math.min(from,to)-reachZ,hi=Math.max(from,to)+prediction+reachZ;
      for(let key=Math.floor(lo/bucketSize);key<=Math.floor(hi/bucketSize);key++){
        for(const {actor,type:kind,moving} of index.get(key)??[]){
          if(kind!=='person'||actor.animal)continue;
          const hit=this.hits.get(actor);
          if(hit&&hit.action!=='Shk')continue;
          const world=this.world(actor,moving,tick);
          if(world.progress<=lo||world.progress>=hi)continue;
          const t=to===from?1:Math.max(0,Math.min(1,(world.progress-from)/(to-from)));
          const lateral=bike.previousLateral+(bike.lateral-bike.previousLateral)*t;
          const dx=inBikeChart(world,view).lateral-lateral;
          const height=bike.previousHeight+(bike.height-bike.previousHeight)*t;
          if(Math.abs(dx)>=reach||Math.abs(height-(world.height??0))>=0x3000||
            (right!==null&&(dx>0)!==right))continue;
          const distance=Math.abs(world.progress-to)+Math.abs(dx)/256;
          if(!best||distance<best.distance)best={actor,world,right:dx>0,distance};
        }
      }
    }
    return best;
  }
  strike(body,tick,swing,combat){
    if(!swing||!((swing.flags&0x600000)||swing.frame===2)||
      this.lastSwing===combat.swingStarted)return false;
    const target=this.pedestrianTarget(body,tick,swing.type,combat.right);
    if(!target)return false;
    this.lastSwing=combat.swingStarted;
    this.markPersonHit(target.actor,target.world,tick,target.right?1:-1,body.contact,'Fal');
    return true;
  }
  markPersonHit(actor,world,tick,side,owner,action){
    const duration=action==='Shk'?18:110;
    const nativeFall=world.model?.groups?.some(group=>group.tag==='Fal1');
    const previous=this.hits.get(actor);
    const remaining=previous?Math.max(0,previous.tick+previous.duration-tick):0;
    this.hits.set(actor,{type:'person',world,tick,side,owner,nativeFall,action,duration});
    if(actor.travel)this.walkDelays.set(actor,(this.walkDelays.get(actor)??0)+duration-remaining);
  }
  resolve(bodies,tick){
    for(const [actor,hit] of this.hits)if(tick-hit.tick>=hit.duration)this.hits.delete(actor);
    for(const body of bodies){
      if(body.fallState||body.fallEvent||(Math.abs(body.rawSpeed)<60&&Math.abs(body.lateralSpeed??0)<60))continue;
      for(const [route,index] of this.roads){
        const view=streetContactView(this.data,body,route);if(!view)continue;
        const bike=view.body,lo=Math.min(bike.progress,bike.previousProgress),hi=Math.max(bike.progress,bike.previousProgress);
        const candidates=new Set();
        for(let i=Math.floor((lo-96)/bucketSize);i<=Math.floor((hi+96)/bucketSize);i++)
          for(const item of index.get(i)??[])candidates.add(item);
        let first=null;
        for(const {actor,type,moving} of candidates){
          const old=this.hits.get(actor);
          if(old&&(type==='person'||(old.owner===body.contact&&tick-old.tick<18)))continue;
          const world=this.world(actor,moving,tick);
          const local=inBikeChart(world,view);
          const radius=radiusOf(actor,type),hit=crossing(bike,local,radius,type);
          if(hit&&(!first||hit.t<first.t))first={actor,type,world,local,radius,...hit};
        }
        if(!first)continue;
        const {actor,type,world,local,radius,frontal,forwardEntry,x}=first;
        const side=x<local.lateral?-1:1;
        if(type==='person'){
          const action=contactPerson(bike,local,first,tick);
          if(!action)continue;
          this.markPersonHit(actor,world,tick,-side,body.contact,action);
        }else{
          const impactProgress=Math.round(bike.previousProgress+(bike.progress-bike.previousProgress)*first.t);
          bike.progressDelta=(bike.progressDelta??0)+impactProgress-bike.progress;
          bike.progress=impactProgress;bike.lateral=Math.round(x);
          const hardSide=actor.fixture==='tree'&&Math.abs(bike.contactLateralSpeed??bike.lateralSpeed??0)>=6000;
          contactFixedObstacle(bike,local.lateral,radius*256,frontal||hardSide,forwardEntry);
          if(!bike.fallEvent)bike.lateral=local.lateral+side*(bike.contact.halfWidth+(radius+1)*256);
          this.hits.set(actor,{type,world,tick,side:-side,owner:body.contact,duration:110});
        }
        bike.touched=true;view.commit();break;
      }
    }
  }
}

// Rotate a cutout at the contact point of its feet or trunk with the pavement.
export function impactCorners(corners,foot,angle){
  if(!angle)return corners;
  const c=Math.cos(angle),s=Math.sin(angle);
  return corners.map(([x,y])=>[foot.x+(x-foot.x)*c-(y-foot.y)*s,foot.y+(x-foot.x)*s+(y-foot.y)*c]);
}
