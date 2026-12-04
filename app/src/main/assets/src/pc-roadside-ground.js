// Independent instance of the existing native motion port. Queries never
// move the player's/rivals' physics or reconstruct ground with a second formula.
export function nativeRoadsideGround(core,route,display){
 core.pc_motion_configure_character(0,0);core.pc_motion_set_route_length(route.sampleCount);
 const geometry=route.runtimeGeometry??route;
 for(const [field,pointer,Type]of [['pairs','route',Int8Array],['surface','surface',Int32Array],['edges','edge',Int8Array],['sideHeights','height_surface',Int32Array],['edgeShapeBaseline','edge_shape',Int32Array],['terrainBaseline','terrain',Int32Array]]){
  const values=field==='edges'?display.runtimeEdges:geometry[field]??route[field];
  new Type(core.memory.buffer,core['pc_motion_'+pointer+'_ptr'](),values.length).set(values);
 }
 core.pc_motion_set_surface_prefix_length(route.sampleCount);core.pc_motion_reset();
 return (node,lateral)=>{
  const target=node*256+128;core.pc_motion_apply_contact(target-core.pc_motion_progress(),lateral*256,0,0);core.pc_motion_height_step(1);
  return core.pc_motion_ground_height();
 };
}

export function roadsideProgressWindow(records,from,to){
 let lo=0,hi=records.length;
 while(lo<hi){const mid=(lo+hi)>>1;if(records[mid].progress<from)lo=mid+1;else hi=mid;}
 const start=lo;while(lo<records.length&&records[lo].progress<=to)lo++;
 return records.slice(start,lo);
}
