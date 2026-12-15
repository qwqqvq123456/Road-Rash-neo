// Opponent object layer: ordinary source NPC road following and continuous
// target steering. Full police/network dispatch remains separate.
import {RiderFall} from './rider-fall.js?v=anim40';
import {createBikeContactState} from './pc-object-contact.js?v=city-feedback28';
import {PCCombat,sourceInitialWeapon} from './pc-combat.js?v=city-feedback28';
import {commitBikeContact,recoverNpcRider} from './pc-contact-state.js?v=city-feedback28';
import {PCNPC} from './pc-npc.js?v=city-npc29';
import {PCPolicePursuit,createPoliceCombatData} from './pc-police-pursuit.js?v=city-npc29';
import {PCResidentRoads,mapResidentRoad} from './pc-resident-roads.js?v=0.64';
import {PCDetachedRoadWindow} from './pc-detached-roads.js?v=0.64';
import {opponentRiderRemap} from './pc-rider-colors.js?v=0.64';
import {constrainBridgeBike} from './nyc-bridge-road.js?v=1.18';
import {CityDuels} from './city-duels.js?v=city-npc29';
const NAMES=['Jon','Sam','Mike','Pearl','Jim','Rhonda','Bose','Cydney'];

export class Rivals {
  static async create(wasmBytes,motionBytes,actionData,trafficData) {
    const modules=await Promise.all([WebAssembly.compile(wasmBytes),WebAssembly.compile(motionBytes)]);
    const allocate=()=>({control:new WebAssembly.Instance(modules[0]).exports,
      motion:new WebAssembly.Instance(modules[1]).exports});
    const field=new Rivals(Array.from({length:15},allocate),actionData,trafficData);
    field.allocatePoliceCore=allocate;
    return field;
  }
  constructor(cores,actionData,trafficData) {this.cores=cores;this.actionData=actionData;
    this.policeActionData=trafficData?createPoliceCombatData(actionData,trafficData):null;this.reset();}
  reset({level=1,cityRace=false,grid,excludeCharacter=-1,characters=[],playerSpecId=1,
    relationshipState=this.relationshipState??null}={}) {
    this.relationshipState=relationshipState;
    this.variant=null;this.roads=null;this.prepareRoute=null;this.finishForRoute=null;this.police=[];this.level=level;this.cityRace=cityRace;
    this.duels=cityRace?new CityDuels():null;
    this.items=this.cores.slice(0,14).map(({control:core,motion},index)=>{
      const character=(index+1)%16;
      core.pc_configure_npc(character,level-1);
      core.pc_race_reset();
      motion.pc_motion_configure_npc(character,level-1);motion.pc_motion_reset();
      const start=grid?.[index];
      const named=characters.find(entry=>entry.profileIndex===character);
      const combat=new PCCombat(this.actionData,{character,weapon:sourceInitialWeapon(this.actionData,character,level-1)});
      this.relationshipState?.bind(combat);
      return {index,cityRace,name:named?.displayName??named?.name??NAMES[index%NAMES.length],core,motion,character,
        contact:createBikeContactState(character,core.pc_character_spec(character,level-1)),
        fall:new RiderFall(this.actionData,{recoveryTicks:cityRace?120:0}),
        combat,
        progress:start?.progress??0x3200,raceProgress:start?.progress??0x3200,
        lateral:start?.lateralOffset??16384,sourceGrid:Boolean(start),
        targetLateral:start?.lateralOffset??16384,
        npc:new PCNPC(this.actionData,character,level-1,start?.lateralOffset??16384,{lookTicks:cityRace?24:60}),
        remap:opponentRiderRemap(character,playerSpecId)};
    }).filter(rival=>rival.character!==excludeCharacter);
  }
  get actors(){return [...this.items,...this.police];}
  setNativeRelationships(session){
    if(session!==null&&(!session||typeof session.bind!=='function'||typeof session.snapshot!=='function'))
      throw new TypeError('Invalid original relationship session');
    this.relationshipState=session;
    for(const actor of this.actors)session?.bind(actor.combat);
  }
  setRoads(routeSet,{prepareRoute=null,finishForRoute=null}={}){
    this.roads=new PCResidentRoads(routeSet);this.prepareRoute=prepareRoute;this.finishForRoute=finishForRoute;
  }
  detachedWindow(rival){
    if(!rival.detachedRoads)rival.detachedRoads=new PCDetachedRoadWindow(rival.motion,rival.fall,this.roads,
      {prepareRoute:this.prepareRoute,owner:rival,getBike:()=>({roadRoute:rival.roadRoute,
        progress:rival.motion.pc_motion_progress(),lateral:rival.motion.pc_motion_lateral(),nativeProgress:rival.raceProgress})});
    return rival.detachedRoads;
  }
  installActorRoute(rival,variant,initial=false){
    if(this.roads)this.detachedWindow(rival).ensure(rival.installedRoute??rival.roadRoute??variant);
    if(rival.installedRoute===variant&&!initial)return;
    this.prepareRoute?.(variant);
    const m=rival.motion;
    const geometry=variant.runtimeGeometry??variant;
    const metrics=m.pc_motion_metric_ptr(Number(Boolean(variant.stationLengths)));
    if(variant.stationLengths)new Uint16Array(m.memory.buffer,metrics,variant.stationLengths.length).set(variant.stationLengths);
    new Int8Array(m.memory.buffer,m.pc_motion_route_ptr(),variant.pairs.length).set(variant.pairs);
    m.pc_motion_set_route_length(variant.sampleCount);
    new Int32Array(m.memory.buffer,m.pc_motion_surface_ptr(),variant.surface.length).set(geometry.surface);
    new Int8Array(m.memory.buffer,m.pc_motion_edge_ptr(),variant.edges.length).set(variant.runtimeEdges??variant.edges);
    new Uint8Array(m.memory.buffer,m.pc_motion_section_ptr(),variant.sectionKinds.length).set(variant.sectionKinds);
    new Int32Array(m.memory.buffer,m.pc_motion_height_surface_ptr(),variant.sideHeights.length).set(geometry.sideHeights);
    new Int32Array(m.memory.buffer,m.pc_motion_edge_shape_ptr(),variant.edgeShapeBaseline.length).set(variant.edgeShapeBaseline);
    new Int32Array(m.memory.buffer,m.pc_motion_terrain_ptr(),variant.terrainBaseline.length).set(geometry.terrainBaseline);
    new Uint8Array(m.memory.buffer,m.pc_motion_section_data_ptr(),variant.sectionData.length).set(variant.runtimeSectionData??variant.sectionData);
    m.pc_motion_set_surface_prefix_length(variant.sampleCount);
    rival.installedRoute=variant;
    if(initial){
      const sample=Math.max(0,Math.min(variant.sampleCount-1,rival.progress>>8));
      if(rival.sourceGrid){
        rival.lateral+=Math.trunc((variant.surface[sample*6]+variant.surface[sample*6+1])/2)*256;
        rival.targetLateral=rival.lateral;
      }
      m.pc_motion_apply_contact(rival.progress-m.pc_motion_progress(),rival.lateral,0,0);
      rival.routeMask=variant.collisionMasks[sample];
      rival.roadRoute=variant;
    }
  }
  // Switch serialized coordinate frames only on a shared source RNOD.
  // The detached rider retains its independent bank and RNOD even when
  // only the motorcycle can map to the observer's shared join.
  rebaseActor(rival,variant){
    const from=rival.roadRoute;
    if(from===variant)return true;
    const mapped=mapResidentRoad(from,variant,rival.progress);
    if(!mapped)return false;
    const m=rival.motion;
    const detached=this.detachedWindow(rival);detached.ensure(from);
    if(!m.pc_motion_rebase_coordinates)
      throw new Error('Missing Wasm coordinate-only RNOD rebase export');
    const dz=mapped.progress-rival.progress,dx=mapped.lateralDelta;
    this.roads.rebase(rival,variant);
    m.pc_motion_rebase_coordinates(dz,dx);
    detached.bikeRebased(dz,dx);
    for(const cache of [rival,rival.npc]){
      if(Number.isInteger(cache.targetProgress))cache.targetProgress+=dz;
      if(Number.isInteger(cache.targetLateral))cache.targetLateral+=dx;
    }
    rival.routeMask=variant.collisionMasks?.[rival.progress>>8]??3;
    this.installActorRoute(rival,variant);return true;
  }
  installRoute(variant){
    for(const rival of this.actors){
      if(!rival.roadRoute)this.installActorRoute(rival,variant,true);
      else if(this.roads)this.rebaseActor(rival,variant);
      // Callers without a route graph retain the old single-route API.
      else if(rival.roadRoute!==variant){rival.roadRoute=variant;this.installActorRoute(rival,variant);}
    }
    this.variant=variant;
  }
  selectUpcomingFork(rival,speed,acceleration){
    if(!this.roads)return;
    const local=((Math.imul(speed,2)-acceleration)>>1)|0;
    const delta=(local+(local<0?255:0))>>8;
    const result=this.roads.transition(rival.roadRoute,rival.progress,rival.progress+delta,rival.lateral);
    this.installActorTransition(rival,result);
  }
  installActorTransition(rival,{route,progressDelta:dz,lateralDelta:dx}){
    if(route===rival.roadRoute)return;
    const detached=this.detachedWindow(rival);detached.ensure(rival.roadRoute);
    if(dz||dx){
      rival.motion.pc_motion_rebase_coordinates(dz,dx);detached.bikeRebased(dz,dx);
      for(const field of ['progress','previousProgress'])if(Number.isInteger(rival[field]))rival[field]+=dz;
      for(const field of ['lateral','previousLateral'])if(Number.isInteger(rival[field]))rival[field]+=dx;
      for(const cache of [rival,rival.npc]){
        if(Number.isInteger(cache.targetProgress))cache.targetProgress+=dz;
        if(Number.isInteger(cache.targetLateral))cache.targetLateral+=dx;
      }
    }
    rival.roadRoute=route;this.installActorRoute(rival,route);
  }
  // The caller supplies the pursuit spawn. The original traffic path uses
  // RHZD events; the Manhattan loot run uses its single Brooklyn trigger.
  spawnPolice(spawn,{level=this.level,wanted=false,slotId}={}){
    if(!spawn||!Number.isInteger(spawn.progress)||!Number.isInteger(spawn.lateral))return null;
    const limit=this.cityRace&&wanted?2:1;
    if(this.police.length>=limit)return null;
    const used=slot=>this.police.some(officer=>officer.index===slot+1);
    const slot=slotId===16&&limit===2&&!used(15)?15:used(14)?15:14;
    const reserved=this.cores[slot]??(this.cores[slot]=this.allocatePoliceCore?.());
    if(!reserved)return null;
    if(!this.policeActionData)throw new Error('Missing original police CANS action data');
    const {control:core,motion}=reserved,character=15;
    core.pc_configure_npc(character,level-1);core.pc_race_reset();
    motion.pc_motion_configure_npc(character,level-1);motion.pc_motion_reset();
    const node=this.variant?Math.max(0,Math.min(this.variant.sampleCount-1,spawn.progress>>8)):0;
    const center=this.variant?Math.trunc((this.variant.surface[node*6]+this.variant.surface[node*6+1])/2)*256:0;
    const combat=new PCCombat(this.cityRace?this.actionData:this.policeActionData,{character,weapon:sourceInitialWeapon(this.actionData,character,level-1)});
    this.relationshipState?.bind(combat);
    const police={index:slot+1,isPolice:true,cityRace:this.cityRace,wantedUnit:wanted,name:'Police',character,core,motion,sourceSpawn:spawn,
      progress:spawn.progress,raceProgress:spawn.progress,lateral:spawn.lateral,previousProgress:spawn.progress,previousLateral:spawn.lateral,
      sourceGrid:false,rawSpeed:0,remap:15,
      contact:createBikeContactState(character,core.pc_character_spec(character,level-1)),
      fall:new RiderFall(this.actionData,{recoveryTicks:this.cityRace?120:0}),
      combat,
      npc:new PCPolicePursuit(this.actionData,character,level-1,spawn.lateral-center,{patrol:this.cityRace})};
    if(this.cityRace)core.pc_race_set_contact_speed(spawn.rawSpeed??0);
    this.police.push(police);
    if(this.variant)this.installActorRoute(police,this.variant,true);
    return police;
  }
  tick(playerProgress,playerLateral,variant,{playerSpeed=0,playerRank=14,playerCharacter=0,playerFallState=0,playerRiderProgress=playerProgress,
    playerRiderLateral=playerLateral,playerRiderSpeed=playerSpeed,playerRiderForwardSpeed=playerRiderSpeed,playerRiderRoadRoute=variant,finishProgress=Infinity,trafficBodies=[],raceOutcome=1,playerCombat=null,playerContact=null,sourceTick=null,pursuit=null}={}) {
    this.installRoute(variant);
    const all=this.actors;
    const playerTargetProgress=playerFallState?playerRiderProgress:playerProgress;
    const playerSample=Math.max(0,Math.min(variant.sampleCount-1,playerProgress>>8));
    // 4082f0's pacing and return-to-bike slowdown read DAT4642d8, the
    // player's motorcycle. Police target search follows the rider instead.
    const player=Object.assign(this.playerBody??={}, {progress:playerProgress,lateral:playerLateral,
      rawSpeed:playerSpeed,character:playerCharacter,isPlayer:true,routeMask:variant.collisionMasks[playerSample],
      fallState:playerFallState,finished:this.cityRace&&raceOutcome!==1,combat:playerCombat,contact:playerContact,roadRoute:variant,riderRoadRoute:playerRiderRoadRoute,
      riderProgress:playerFallState?playerRiderProgress:playerProgress,
      riderLateral:playerFallState?playerRiderLateral:playerLateral,
      riderSpeed:playerFallState?playerRiderSpeed:playerSpeed});
    for(const item of all)item.rawSpeed=item.core.pc_race_raw_speed();
    const bodies=[player,...all,...trafficBodies];
    if(!pursuit)this.duels?.update(all,player,variant,trafficBodies,{tick:sourceTick??this.duels.clock+1,finishProgress,raceOutcome});
    // Source police searches type8 riders. A fallen target must remain a
    // live object as it slides/runs independently of its motorcycle.
    const riderSample=Math.max(0,Math.min(playerRiderRoadRoute.sampleCount-1,playerTargetProgress>>8));
    const pursuitPlayer=Object.assign(this.pursuitPlayerBody??={},player,
      {progress:playerTargetProgress,lateral:playerFallState?playerRiderLateral:playerLateral,
       rawSpeed:playerFallState?playerRiderSpeed:playerSpeed,
       forwardSpeed:playerFallState?playerRiderForwardSpeed:playerSpeed,roadRoute:playerRiderRoadRoute,
       routeMask:playerRiderRoadRoute.collisionMasks[riderSample]});
    const pursuitBodies=[pursuitPlayer,...all.map(r=>{
      if(r.isPolice)return r;
      if(!r.pursuitBody)r.pursuitBody=Object.create(r,{
        progress:{get:()=>r.fall.fallState?r.motion.pc_rider_progress():r.progress},
        lateral:{get:()=>r.fall.fallState?r.motion.pc_rider_lateral():r.lateral},
        rawSpeed:{get:()=>r.fall.fallState?r.motion.pc_rider_speed():r.core.pc_race_raw_speed()},
        forwardSpeed:{get:()=>r.fall.fallState?r.motion.pc_rider_forward_speed():r.core.pc_race_raw_speed()},
        roadRoute:{get:()=>r.fall.fallState?(r.riderRoadRoute??r.roadRoute):r.roadRoute},
        routeMask:{get:()=>r.fall.fallState?(r.riderRoadRoute??r.roadRoute).collisionMasks?.[r.motion.pc_rider_progress()>>8]??3:r.routeMask}
      });
      return r.pursuitBody;
    }),...trafficBodies];
    for(const rival of all) {
      rival.previousProgress=rival.progress;rival.previousLateral=rival.lateral;
      let actorRoute=rival.roadRoute??variant;
      const localBodies=this.roads?this.roads.bodies(rival,[],rival.isPolice?pursuitBodies:bodies,variant):
        (rival.isPolice?pursuitBodies:bodies);
      //4082f0's cached target is a live pointer. Discard it only when its
      // source RNOD is no longer reachable from this observer's road.
      if(this.roads&&rival.npc.target){
        rival.npc.target=this.roads.project(rival,rival.npc.target,variant);
        if(!rival.npc.target){rival.npc.relation=0;rival.npc.nearestFront=null;rival.npc.nearestRear=null;}
      }
      const localFinish=this.finishForRoute?.(actorRoute)??finishProgress;
      const m=rival.motion;
      let sourceSpeed=rival.core.pc_race_raw_speed();
      if(!rival.isPolice&&!rival.finished&&rival.progress>=localFinish) {
        rival.finished=true;rival.core.pc_race_set_finished(1);
      }
      const localPlayer=localBodies.find(body=>body.isPlayer);
      if(!pursuit)this.duels?.prepare(rival,localPlayer);
      let decision=rival.finished?{targetProgress:rival.progress+0x3c0,
        targetLateral:rival.lateral,targetSpeed:0,mode:2}:
        rival.npc.step(rival,localBodies,actorRoute,{playerRank,raceOutcome,tick:sourceTick??rival.tick??0});
      decision=pursuit?pursuit.goal(rival,localPlayer,actorRoute,localBodies,decision):
        this.duels?.goal(rival,localPlayer,actorRoute,decision)??decision;
      if(Number.isInteger(decision.setRawSpeed)){rival.core.pc_race_set_contact_speed(decision.setRawSpeed);sourceSpeed=decision.setRawSpeed;}
      if(rival.pulledOver){
        const i=(rival.progress>>8)*6,surface=actorRoute.surface;
        const left=surface[i],right=surface[i+1];
        decision.targetLateral=(rival.lateral<(left+right)*128?left+54:right-54)*256;
      }
      rival.policeAttackInput=rival.isPolice?decision.attackInput:{};
      rival.npcAttackInput=rival.isPolice?{}:(decision.attackInput??{});
      if(decision.attackTarget)rival.attackTarget=decision.attackTarget;
      rival.targetLateral=decision.targetLateral;rival.targetSpeed=decision.targetSpeed;
      const throttle=Number(decision.mode===1),brake=Number(decision.mode===2);
      const cls=Math.max(0,m.pc_motion_surface_class());
      const priorFall=rival.fall.fallState;
      rival.core.pc_race_set_surface_load(m.pc_motion_surface_load());
      let speed,gripFall=0;
      if(!priorFall){
        if(rival.finished&&!rival.pulledOver)m.pc_motion_steer(0,sourceSpeed,1);
        else m.pc_motion_npc_steer(decision.targetProgress,decision.targetLateral,sourceSpeed,1);
        const effect=m.pc_motion_grip(sourceSpeed,1,cls);
        gripFall=m.pc_motion_grip_fall_event();
        rival.core.pc_race_apply_grip_penalty(m.pc_motion_grip_penalty());
        speed=rival.core.pc_race_tick(throttle,brake,1,cls,effect);
      }else speed=rival.core.pc_race_fall_tick(1,cls);
      const net=rival.core.pc_race_net_acceleration();
      this.selectUpcomingFork(rival,speed,net);
      actorRoute=rival.roadRoute??variant;
      m.pc_motion_advance(speed,net,1);
      if(actorRoute.bridgeSections)constrainBridgeBike(m,actorRoute,rival.previousLateral,rival.previousProgress);
      m.pc_motion_set_fall_state(rival.fall.fallState);
      const edgeEvent=m.pc_motion_edge_collision(),wallFall=edgeEvent===2||edgeEvent===4;
      if(edgeEvent===4)rival.core.pc_race_set_contact_speed(0);
      if(edgeEvent===3)m.pc_rider_begin_barrier();
      const heightFall=m.pc_motion_height_step(1);
      rival.progress=m.pc_motion_progress();rival.lateral=m.pc_motion_lateral();
      rival.raceProgress=(rival.raceProgress??rival.previousProgress)+rival.progress-rival.previousProgress;
      if(!rival.isPolice&&!rival.finished&&rival.progress>=(this.finishForRoute?.(actorRoute)??localFinish)){
        rival.finished=true;rival.core.pc_race_set_finished(1);
      }
      if((wallFall||edgeEvent===3||gripFall||heightFall)&&rival.fall.enter(edgeEvent===3?3:6,rival.progress,rival.lateral)){
        const slipping=wallFall||edgeEvent===3?0:Number(Boolean(gripFall));
        if(edgeEvent===3){/* Preserves the native incoming barrier snapshot. */}
        else if(wallFall)m.pc_rider_begin_wall();
        else if(slipping)m.pc_rider_begin(speed,1);
        else if(heightFall){
          m.pc_rider_begin_contact(speed,0,m.pc_motion_vertical_speed()-0x50,m.pc_motion_previous_height());
          m.pc_motion_set_height_contact(m.pc_motion_height(),m.pc_motion_vertical_speed()+0x50);
        }else m.pc_rider_begin_contact(speed,0,0x50,m.pc_motion_height());
        rival.core.pc_race_fall_begin(slipping);
        m.pc_motion_clear_fall_steer();
      }
      rival.rawSpeed=rival.core.pc_race_raw_speed();
      const sample=Math.max(0,Math.min(actorRoute.sampleCount-1,rival.progress>>8));
      rival.routeMask=actorRoute.collisionMasks[sample];
      m.pc_motion_set_fall_state(rival.fall.fallState);
      recoverNpcRider(rival.contact,rival.fall.fallState);
      rival.fall.tick((rival.tick=(rival.tick??0)+1),m,rival.progress,rival.lateral,rival.core.pc_race_raw_speed(),
        {mask:0,enabled:false,bikeCondition:rival.contact.bikeHealth,detachedRoads:this.roads?this.detachedWindow(rival):null});
      //40a600's mounting gate changes both object+28 values. Publish the
      // actual bike immediately rather than one stale pre-MntL side value.
      rival.progress=m.pc_motion_progress();rival.lateral=m.pc_motion_lateral();
      if(priorFall===3&&!rival.fall.fallState){
        rival.core.pc_race_fall_end();rival.contact.halfHeight=8960;
      }
    }
  }
  applyContact(rival,body){
    const previous=rival.progress,previousLateral=rival.lateral;
    commitBikeContact(body,rival.motion,rival.core,rival.fall);
    rival.progress=rival.motion.pc_motion_progress();rival.lateral=rival.motion.pc_motion_lateral();
    rival.raceProgress=(rival.raceProgress??previous)+rival.progress-previous;
    if(this.roads){
      this.installActorTransition(rival,this.roads.transition(rival.roadRoute,previous,rival.progress,previousLateral));
      rival.routeMask=rival.roadRoute.collisionMasks?.[rival.progress>>8]??3;
    }
  }

  //407550 compares+1c on a shared road, and accumulated negative
  //distance(+1f8, updated by406890) when the source low route bits differ.
  progressInPlayerRoad(item,playerRoute=this.variant){
    const mapped=mapResidentRoad(item.roadRoute??playerRoute,playerRoute,item.progress);
    return mapped?.progress??item.raceProgress??item.progress;
  }
  rankingProgress(item,playerMask,playerRoute=this.variant){
    if(playerMask&(item.routeMask??3)&3)return this.progressInPlayerRoad(item,playerRoute);
    return item.raceProgress??item.progress;
  }
  rank(playerProgress,playerRoute=this.variant) {
    const playerMask=playerRoute?.collisionMasks?.[playerProgress>>8]??3;
    return 1+this.items.filter(item=>this.rankingProgress(item,playerMask,playerRoute)>playerProgress).length;
  }
  visible(playerProgress,playerRoute=this.variant) {
    if(this.roads){
      //PCScene's dual-header culler owns view eligibility. A private RNOD
      // cannot be rejected against the player's unrelated serialized index.
      return this.actors;
    }
    const inView=progress=>progress>playerProgress-256&&progress<playerProgress+32*256;
    return this.actors.filter(item=>inView(item.progress)||
      (item.fall.fallState&&inView(item.motion.pc_rider_progress())))
      .sort((a,b)=>b.progress-a.progress);
  }
  nearest(playerProgress,playerRoute=this.variant) {
    return this.items.map(item=>({item,mapped:mapResidentRoad(item.roadRoute??playerRoute,playerRoute,item.progress)}))
      .filter(entry=>entry.mapped).sort((a,b)=>Math.abs(a.mapped.progress-playerProgress)-
        Math.abs(b.mapped.progress-playerProgress)).slice(0,2).map(entry=>entry.item);
  }
}
