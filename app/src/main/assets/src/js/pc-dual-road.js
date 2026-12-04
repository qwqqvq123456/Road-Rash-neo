// ROADRASH.EXE 453030/453b60/454c80. The source keeps two traversal
// states only in the 81-node split/merge windows. Each branch has its own
// RNOD and local progress; unequal branch lengths are aligned at the join.
const div=(a,b)=>Math.trunc(a/b);
const point=(x,y)=>[x,y];
const copySample=s=>({...s,terrain:s.terrain?.slice(),sideKeys:s.sideKeys?.slice()});

export class PCDualRoad {
  constructor(routeSet,displayForVariant){
    this.routes=routeSet.variants;this.displayForVariant=displayForVariant;
    this.displays=new Map();this.windows=new Map();this.geometry=new Map();
  }
  display(route){
    if(!this.displays.has(route))this.displays.set(route,this.displayForVariant(route));
    return this.displays.get(route);
  }
  sample(route,index){
    const display=this.display(route);
    return display.samples[Math.max(0,Math.min(display.samples.length-1,index))];
  }
  // Return both RNOD traversals for one choice. The first common RNOD is
  // the merge anchor, independently located in each serialized route.
  topology(active,fork){
    const key=active.choices+':'+fork.choiceIndex;
    if(this.windows.has(key))return this.windows.get(key);
    const choice=fork.choiceIndex,choiceString=side=>active.choices.slice(0,choice)+side+active.choices.slice(choice+1);
    const routes=[0,1].map(side=>this.routes.find(r=>r.choices===choiceString(side)));
    if(routes.some(r=>!r))return null;
    const starts=routes.map(r=>r.forks.find(f=>f.nodeOffset===fork.nodeOffset)?.sample);
    const spans=routes.map((r,side)=>r.trafficRoadNodeSpans.filter(s=>s[0]>=starts[side]));
    const join0=spans[0].find(s=>spans[1].some(t=>t[2]===s[2]));
    if(!join0)return null;
    const join1=spans[1].find(s=>s[2]===join0[2]);
    const ends=[join0[0],join1[0]];
    const split=this.cache(routes,starts,1),merge=this.cache(routes,ends,-1);
    const topology={routes,starts,ends,split,merge,choice,nodeOffset:fork.nodeOffset,joinNode:join0[2]};
    this.windows.set(key,topology);return topology;
  }
  cache(routes,anchors,direction){
    const rows=[];let gap=0,slope=0,firstSeparated=null;
    for(let step=0;step<=81;step++){
      const indices=anchors.map(a=>a+step*direction);
      if(direction===1){
        if(step===0)slope=this.sample(routes[1],indices[1]).curvature-this.sample(routes[0],indices[0]).curvature;
        else {
          gap+=slope;
          slope+=this.sample(routes[1],indices[1]).curvature-this.sample(routes[0],indices[0]).curvature;
        }
      }else if(step){
        // 453030 backward update subtracts the old node's curvature
        // difference before subtracting the new separation slope. The
        // first crossing seeds -delta(last) and gap=delta(last).
        const previous=step===1?indices:anchors.map(a=>a-(step-1));
        const delta=this.sample(routes[1],previous[1]).curvature-this.sample(routes[0],previous[0]).curvature;
        slope-=delta;gap-=slope;
      }
      const samples=indices.map((index,side)=>this.sample(routes[side],index));
      // 453b60 adds451910(NULL) for NTMR/DWDR, but that dispatcher
      // returns zero on every branch. The threshold is only the inward
      // shoulders plus the source256-unit margin.
      const needed=(samples[0].outerRight-samples[0].innerRight)+(samples[1].innerLeft-samples[1].outerLeft)+
        256;
      if(step&&(direction<0||step<81)&&firstSeparated===null&&gap>255&&gap>=needed)
        firstSeparated=step-(direction<0?1:0);
      rows.push({gap:gap|0,gapSlope:slope|0,indices});
    }
    return {rows,firstSeparated:firstSeparated??80,direction};
  }
  at(active,index){
    let topology=null,cache=null,local=0,singleTransition=0;
    for(const fork of active.forks??[]){
      const candidate=this.topology(active,fork);if(!candidate)continue;
      const side=Number(active.choices[candidate.choice]);
      const fromStart=index-candidate.starts[side],fromEnd=candidate.ends[side]-index;
      if(fromStart===-1)singleTransition=3;
      if(fromEnd===0)singleTransition=1;
      if(fromStart>=0&&fromStart<=81){topology=candidate;cache=candidate.split;local=fromStart;break;}
      if(fromEnd>=1&&fromEnd<=81){topology=candidate;cache=candidate.merge;local=fromEnd;break;}
    }
    if(!topology){
      const display=this.display(active);
      return {index,selected:0,gap:0,gapSlope:0,transition:singleTransition,splitCount:0,
        branches:[{branch:0,route:active,index,sample:this.sample(active,index),families:display.families[index],
          offsetX:0,offsetY:0,curveDelta:0}]};
    }
    const side=Number(active.choices[topology.choice]),row=cache.rows[local];
    const currentSample=this.sample(active,index),splitCount=cache.firstSeparated-local;
    const branches=topology.routes.map((route,branch)=>{
      const sample=copySample(this.sample(route,row.indices[branch]));
      const display=this.display(route);
      return {branch,route,index:row.indices[branch],sample,families:display.families[row.indices[branch]],
        offsetX:((branch-side)*row.gap)|0,offsetY:0,
        curveDelta:sample.curvature-currentSample.curvature};
    });
    clipDualShoulders(branches[0].sample,branches[1].sample,row.gap,splitCount,cache.firstSeparated);
    return {index,selected:side,gap:row.gap,gapSlope:row.gapSlope,
      transition:cache.direction===1?(local===0?2:5):(local===1?4:6),splitCount,topology,branches};
  }
  window(active,cameraProgress,count=33){
    const base=Math.floor(cameraProgress/256);
    return Array.from({length:count},(_,i)=>this.at(active,base+i));
  }
  // Physics must consume454890's final runtime cross sections too;
  // rendering a clipped median over the old solid shoulder causes the
  // rider to bounce against a roadside that no longer exists on screen.
  // Cache a private copy once per route and preserve serialized evidence.
  runtimeGeometry(active){
    if(this.geometry.has(active))return this.geometry.get(active);
    const surface=Int32Array.from(active.surface),sideHeights=Int32Array.from(active.sideHeights),
      terrainBaseline=Int32Array.from(active.terrainBaseline),indices=new Set();
    for(const fork of active.forks??[]){
      const topology=this.topology(active,fork);if(!topology)continue;
      const side=Number(active.choices[topology.choice]);
      for(let n=0;n<=81;n++)indices.add(topology.starts[side]+n);
      for(let n=1;n<=81;n++)indices.add(topology.ends[side]-n);
    }
    const stats={windowSamples:indices.size,changedSurfaceValues:0,changedSideHeightValues:0,changedTerrainValues:0,
      copiedBytes:surface.byteLength+sideHeights.byteLength+terrainBaseline.byteLength};
    for(const index of indices){
      const row=this.at(active,index),sample=row.branches.find(b=>b.branch===row.selected).sample;
      for(const [slot,value] of [[2,sample.outerLeft],[3,sample.outerRight]]){
        if(surface[index*6+slot]!==value)stats.changedSurfaceValues++;
        surface[index*6+slot]=value;
      }
      for(const [side,value] of [[0,sample.sideHeightLeft],[1,sample.sideHeightRight]]){
        if(sideHeights[index*2+side]!==value)stats.changedSideHeightValues++;
        sideHeights[index*2+side]=value;
      }
      if(sample.terrain)for(let slot=0;slot<12;slot++){
        const value=sample.terrain[slot];
        if(terrainBaseline[index*12+slot]!==value)stats.changedTerrainValues++;
        terrainBaseline[index*12+slot]=value;
      }
    }
    const result={surface,sideHeights,terrainBaseline,stats};this.geometry.set(active,result);return result;
  }
}

//454890 modifies the two inward-facing shoulders before projection.
// The remaining outside ground keeps its original resource geometry.
export function clipDualShoulders(primary,secondary,gap,count,threshold){
  if(count>0){
    if(primary.roadKind===4||count>2){primary.sideHeightRight=0;secondary.sideHeightLeft=0;}
    if(primary.roadKind===4){
      for(let band=0;band<3;band++){
        if(primary.terrain)primary.terrain[7+band*2]=0;
        if(secondary.terrain)secondary.terrain[1+band*2]=0;
      }
    }
    let left=primary.outerRight-primary.innerRight,right=secondary.innerLeft-secondary.outerLeft;
    let factor=threshold?Math.max(0,div((threshold-count)*65536,threshold)):65536;
    if(gap<left+right){left=right=div(gap,2);factor=Math.max(factor,32768);}
    primary.outerRight=primary.innerRight+(Math.imul(left,factor)>>16);
    secondary.outerLeft=secondary.innerLeft-(Math.imul(right,factor)>>16);
    return;
  }
  if(primary.roadKind!==4||!primary.terrain||!secondary.terrain)return;
  const a=[point(primary.outerRight,0)],b=[point(secondary.outerLeft+gap,0)];
  for(let band=0;band<3;band++){
    a.push(point(primary.terrain[6+band*2],primary.terrain[7+band*2]));
    b.push(point(secondary.terrain[band*2]+gap,secondary.terrain[1+band*2]));
  }
  // Source traverses the two opposing polyline control points, then
  //454c30 takes the midpoint of the previous endpoints on primary's line.
  let ia=1,ib=1,found=false,ordered=true;
  for(let i=1;i<4;i++){
    if(found)break;
    if(a[ia][0]<b[ib][0]&&ia<3)ia++;
    found=a[ia][0]>=b[ib][0];
    if(!found&&ib<3)ib++;
  }
  if(!found)ordered=b[ib][0]<=a[ia][0];
  if(!ordered){
    //454890 +1f/+20: disjoint polylines need all three bands and
    //41d620's middle connection, rather than an extrapolated fourth band.
    primary.inwardTerrainBands=4;secondary.inwardTerrainBands=4;
    return {primaryBands:4,secondaryBands:4};
  }
  const x=div((a[ia-1][0]+b[ib-1][0])|0,2),dx=(a[ia][0]-a[ia-1][0])|0;
  const slope=dx?div(Math.imul(a[ia][1]-a[ia-1][1],65536),dx):0;
  const y=count===0?0:a[ia-1][1]+(Math.imul(x-a[ia-1][0],slope)>>16);
  for(let i=ia;i<4;i++){primary.terrain[6+(i-1)*2]=x;primary.terrain[7+(i-1)*2]=y;}
  for(let i=ib;i<4;i++){secondary.terrain[(i-1)*2]=x-gap;secondary.terrain[1+(i-1)*2]=y;}
  primary.inwardTerrainBands=ia;secondary.inwardTerrainBands=ib;
  return {primaryBands:ia,secondaryBands:ib};
}
