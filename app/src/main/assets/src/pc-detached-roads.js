// Independent object +140/+2c header ownership (439390,43adc0).
// The expanded browser index is a chart, not source object+1c. Retain the
// source scalar through chart rebases;40a600 subtracts those source scalars.
export class PCDetachedRoadWindow {
  constructor(motion,fall,roads,{prepareRoute=null,getBike,owner=null}={}){
    this.motion=motion;this.fall=fall;this.roads=roads;this.prepareRoute=prepareRoute;
    this.getBike=getBike;this.owner=owner;this.bikeProgressBias=0;this.bikeLateralBias=0;
    this.route=null;this.installed=null;this.sampleProgress=0;this.nativeProgress=0;this.lateralBias=0;
    fall.detachedRoads=this;
  }
  release(){
    this.motion.pc_rider_clear_route?.();this.route=this.installed=null;this.fall.roadRoute=null;
    if(this.owner)this.owner.riderRoadRoute=null;
  }
  resetBikeFrame(){this.bikeProgressBias=0;this.bikeLateralBias=0;this.release();}
  bike(){
    const b=this.getBike();
    return {...b,nativeProgress:b.nativeProgress??b.progress+this.bikeProgressBias,
      nativeLateral:b.nativeLateral??b.lateral+this.bikeLateralBias};
  }
  bikeRebased(dz,dx){this.bikeProgressBias-=dz;this.bikeLateralBias-=dx;}
  ensure(route=this.getBike().roadRoute){
    if(!this.fall.fallState){
      if(this.route)this.release();
      return false;
    }
    if(!this.route){
      const m=this.motion,b=this.bike();
      this.route=route;this.sampleProgress=m.pc_rider_progress();
      //403d60 copies the bike chart, including a previous contact snapshot.
      this.nativeProgress=b.nativeProgress+this.sampleProgress-b.progress;
      this.lateralBias=b.nativeLateral-b.lateral;
      this.install(route,true);
    }
    this.sync();return true;
  }
  sync(){
    const p=this.motion.pc_rider_progress();
    this.nativeProgress+=p-this.sampleProgress;this.sampleProgress=p;
    this.fall.roadRoute=this.route;
    this.fall.riderProgress=p;this.fall.riderLateral=this.motion.pc_rider_lateral();
    if(this.owner)this.owner.riderRoadRoute=this.route;
  }
  install(route,force=false){
    if(this.installed===route&&!force)return;
    this.prepareRoute?.(route);
    const m=this.motion,g=route.runtimeGeometry??route;
    const arrays=[['route',Int8Array,route.pairs],['surface',Int32Array,g.surface],
      ['edge',Int8Array,route.runtimeEdges??route.edges],['section',Uint8Array,route.sectionKinds],
      ['height_surface',Int32Array,g.sideHeights],['edge_shape',Int32Array,route.edgeShapeBaseline],
      ['terrain',Int32Array,g.terrainBaseline],['section_data',Uint8Array,route.runtimeSectionData??route.sectionData]];
    for(const [name,Type,values] of arrays){
      const ptr=m['pc_rider_'+name+'_ptr'];
      if(!ptr)throw new Error('Missing independent rider road bank: '+name);
      new Type(m.memory.buffer,ptr(),values.length).set(values);
    }
    m.pc_rider_set_route_length(route.sampleCount);m.pc_rider_set_surface_prefix_length(route.sampleCount);
    this.installed=route;
  }
  rebase(route,dz,dx){
    this.motion.pc_rider_rebase_coordinates(dz,dx);
    this.sampleProgress+=dz;this.lateralBias-=dx;
    this.route=route;this.install(route);this.sync();
  }
  //439920 advances header using PRE-lateral integration coordinates.
  step(dt=1){
    if(!this.ensure())return;
    const m=this.motion;if(!m.pc_rider_step_begin(dt))return;this.sync();
    this.selectAfterMove(m.pc_rider_previous_progress(),m.pc_rider_previous_lateral());
    m.pc_rider_step_finish();this.sync();
  }
  selectAfterMove(previous,previousLateral){
    if(!this.roads)return;
    const m=this.motion,result=this.roads.transition(this.route,previous,m.pc_rider_progress(),previousLateral);
    if(result.route!==this.route)this.rebase(result.route,result.progressDelta,result.lateralDelta);
  }
  // Contact displacement also owns a header. Do not copy a linked bike's
  // header into a detached type8 rider after an object push.
  afterContact(previous,previousLateral){
    if(!this.ensure())return;this.selectAfterMove(previous,previousLateral);this.sync();
  }
  target(){
    this.ensure();this.sync();const b=this.bike(),m=this.motion;
    return {progress:m.pc_rider_progress()+b.nativeProgress-this.nativeProgress,
      lateral:b.nativeLateral-this.lateralBias};
  }
  mount(){
    this.sync();const b=this.bike(),m=this.motion;
    // Native40a600 changes to MntL on the source distance test. Convert
    // this render/physics chart only at that real mounting transition.
    const p=b.progress+this.nativeProgress-b.nativeProgress;
    const x=b.lateral+m.pc_rider_lateral()+this.lateralBias-b.nativeLateral;
    this.rebase(b.roadRoute,p-m.pc_rider_progress(),x-m.pc_rider_lateral());
    m.pc_rider_mount();this.sync();
  }
}
