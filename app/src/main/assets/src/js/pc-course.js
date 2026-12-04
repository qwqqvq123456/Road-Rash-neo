// Course drawing inputs from serialized CRS resources. The runtime node
// cross-section corrections are applied by export_pc_graph.py, not invented
// here. MSRR describes family residency; edge keys select actual objects.
import {sourceBarrierSource,sourceBarrierFlags} from './pc-barrier.js?v=0.64';
export function buildCourseDisplay(id,variant,scenery){
  if(scenery.course!==id)throw new Error('场景资源与赛道不匹配：'+id);
  const count=variant.sampleCount;
  if(variant.pairs.length!==count*2||variant.surface.length!==count*6)
    throw new Error('赛道节点数据长度不匹配：'+id);
  let elevation=0;
  const samples=Array.from({length:count},(_,index)=>{
    const leftRaw=variant.widths[index*2],rightRaw=variant.widths[index*2+1];
    const sample={curvature:variant.pairs[index*2],elevationDelta:variant.pairs[index*2+1],
      elevation,leftWidth:variant.widths[index*2]/256,rightWidth:variant.widths[index*2+1]/256,
      leftRaw,rightRaw,laneCenter:variant.surface[index*6]+Math.trunc(leftRaw*250/256),
      facadeKeys:[variant.edges[index*2]&255,variant.edges[index*2+1]&255],
      innerLeft:variant.surface[index*6],innerRight:variant.surface[index*6+1],
      outerLeft:variant.surface[index*6+2],outerRight:variant.surface[index*6+3],
      roadFlags:variant.surface[index*6+4],roadKind:variant.surface[index*6+5],
      sideHeightLeft:variant.sideHeights[index*2],sideHeightRight:variant.sideHeights[index*2+1],
      sectionKey:variant.sectionKeys?.[index]??0,
      sectionKind:variant.sectionKinds?.[index]??0,
      sectionData:variant.sectionData?.slice(index*4,index*4+4),
      edgeShape:variant.edgeShapeBaseline?.slice(index*6,index*6+6),
      terrain:variant.terrainBaseline?.slice(index*12,index*12+12),
      sideKeys:variant.sideKeys?.slice(index*2,index*2+2)};
    elevation+=sample.elevationDelta;
    return sample;
  });
  const families=Array.from({length:count},()=>[null,null,null,null]);
  let offset=0;
  const resident=[null,null,null,null];
  for(const segmentId of variant.segments){
    const segment=scenery.segments[segmentId];
    if(!segment)throw new Error(id+' 场景资源段缺失：'+segmentId);
    // MSRR end is the asynchronous residency/preload window, not an
    // instruction to clear the selected root pointer. 0x44ac00 reads the
    // selected root; only 0x44b060 -> 0x44aba0 replaces it on the next load.
    // In particular every terminal node (end=length-1) still has artwork.
    const loads=segment.loads.map((load,order)=>({...load,order})).sort((a,b)=>
      (a.sourceStart??a.start)-(b.sourceStart??b.start)||a.order-b.order);
    let nextLoad=0;
    for(let local=0;local<segment.length;local++){
      while(nextLoad<loads.length&&(loads[nextLoad].sourceStart??loads[nextLoad].start)<=local){
        const load=loads[nextLoad++];resident[load.group]=load.familyId;
      }
      families[offset+local]=resident.slice();
    }
    offset+=segment.length;
  }
  if(offset!==count)throw new Error(id+' 场景节点数与路线不符');
  // 0x40b8e0 invalidates <=16-unit DLBR facades in the runtime node.
  // Collision reads those runtime keys too; retain serialized `edges`
  // separately so an empty facade does not act like a solid building.
  const runtimeEdges=Int8Array.from(variant.edges);
  const runtimeSectionData=Uint8Array.from(variant.sectionData??[]);
  for(let index=0;index<count;index++){
    const sample=samples[index],source=sourceBarrierSource(sample,families[index],scenery.railSlots);
    if(source&&sample.sectionData?.length===4){
      sample.sectionData[3]=sourceBarrierFlags(sample.sectionData[3],source);
      runtimeSectionData[index*4+3]=sample.sectionData[3];
    }
  }
  for(let index=0;index<count;index++)if(samples[index].roadKind===0)
    for(const side of [0,1]){
      const key=samples[index].facadeKeys[side],family=families[index][key>>>6];
      const source=scenery.facadeSlots[family]?.[key&63];
      if(key===255||source?.sourceHeight<=16)runtimeEdges[index*2+side]=-1;
    }
  return {id,sampleCount:count,samples,families,runtimeEdges,runtimeSectionData,sourceSHA256:scenery.source.sha256};
}
