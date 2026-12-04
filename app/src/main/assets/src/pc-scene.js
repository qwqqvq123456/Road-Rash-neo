import {bridgeFrame,bridgeWorldX,bridgeDeckY} from './nyc-road-survey.js?v=1.49';
import {nycCameraFraming} from './nyc-neighborhoods.js?v=1.38';
import {cityFacadeBoundaryPart} from './pc-city-wall.js?v=0.64';
import {returnStreetView} from './nyc-return-streets.js?v=1.59';
// ROADRASH.EXE 437c30 ->443d70 ->444630, including both source
// headers in split/merge windows, and actor projection44ba40.
const trunc=Math.trunc;
const mix=(a,b,t)=>a+(b-a)*t;
import {riderViewAngles} from './pc-rider-view.js?v=0.64';
import {assignCityTileLimits} from './pc-city-ground.js?v=0.64';
import {finishSectionFlags} from './pc-finish-shadow.js?v=0.64';
import {terrainClipY,sourceTerrainProjectionX} from './pc-terrain.js?v=0.64';
import {mapResidentRoad} from './pc-resident-roads.js?v=0.64';
export class PCScene {
  constructor(exports,bytes) {
    this.core=exports;
    if(bytes.byteLength!==exports.table_bytes())throw new Error('PC 透视表长度不匹配');
    new Uint8Array(exports.memory.buffer,exports.table_ptr(),bytes.byteLength).set(new Uint8Array(bytes));
    this.table=new Uint32Array(bytes);
    this.output=new DataView(exports.memory.buffer);
  }
  scale(depth) {
    const index=(depth&~1)>>>1;
    return index<this.table.length?this.table[index]:0;
  }
  build(track,state,width,height) {
    const sx=width/320,sy=height/240;
    // 0x437c30 reads the independent rider at player+0x2fc. Mounted
    // updates mirror the bike into that object; after a fall it moves on
    // its own. Following the bike here left the flying/running rider behind.
    const detached=Boolean(state.fallState);
    const targetProgress=detached?state.rawRiderProgress:state.rawProgress;
    const targetLateral=detached?state.rawRiderLateral:state.rawLateral;
    //437c30 pulls back and rises while416010's Busted timer runs.
    const arrestElapsed=state.arrestCameraElapsed??0;
    const cameraProgress=targetProgress-0x100-Math.min(900,arrestElapsed*3);
    const base=Math.floor(cameraProgress/256),fraction=cameraProgress&255;
    const stationIndex=cameraProgress/256;
    const {skylineLift:baseLift,lens}=nycCameraFraming(track.custom,stationIndex);
    const dualRows=track.dualRoad?.window(track.variant,cameraProgress,33);
    const at=index=>track.samples[Math.max(0,Math.min(track.samples.length-1,index))];
    let curve=trunc(at(base).curvature*(256-fraction)/256),worldX=0;
    let worldY=-(Math.imul(fraction,at(base).elevationDelta)>>8);
    const nodes=[];
    for(let n=0;n<33;n++) {
      const index=base+n,rawSample=at(index),depth=256-fraction+n*256;
      const row=dualRows?.[n],selected=row?.branches.find(b=>b.branch===row.selected);
      const sample={...(selected?.sample??rawSample),sourceFlags36:finishSectionFlags(rawSample,state.raceLevel??1)};
      nodes.push({index,sample,depth,worldX,worldY,curveStep:curve,
        families:selected?.families??track.families?.[index],roadRoute:track.variant,
        branch:row?.selected??0,dual:row?.branches.length===2,header:row});
      worldX+=curve;worldY+=sample.elevationDelta;
      curve+=at(index+1).curvature;
    }
    assignCityTileLimits(nodes);
    const mappedPoints=new WeakMap();
    const roadPoint=(progress,roadRoute)=>{
      if(roadRoute&&track.variant&&roadRoute!==track.variant){
        let cache=mappedPoints.get(roadRoute);
        if(!cache){cache=new Map();mappedPoints.set(roadRoute,cache);}
        if(cache.has(progress))return cache.get(progress);
        for(const row of roadRows)for(const a of row){
          const mapped=mapResidentRoad(roadRoute,a.roadRoute,progress);
          if(!mapped||mapped.progress>>8!==a.index)continue;
          const b=a.next;if(!b)continue;
          const part=mapped.progress&255;
          const point={worldX:a.worldX+(Math.imul(b.worldX-a.worldX,part)>>8),
            worldY:a.worldY+(Math.imul(b.worldY-a.worldY,part)>>8),
            depth:a.depth+part,index:row[0].viewIndex,node:a,lateralDelta:mapped.lateralDelta};
          cache.set(progress,point);return point;
        }
        cache.set(progress,null);return null;
      }
      const index=Math.floor(progress/256)-base,part=progress&255;
      const a=nodes[index],b=nodes[index+1];
      if(!a||!b)return null;
      return {worldX:track.edo?mix(a.worldX,b.worldX,part/256):a.worldX+(Math.imul(b.worldX-a.worldX,part)>>8),
        worldY:track.edo?mix(a.worldY,b.worldY,part/256):a.worldY+(Math.imul(b.worldY-a.worldY,part)>>8),
        depth:a.depth+part,index,node:a,lateralDelta:0};
    };
    const playerNode=at(targetProgress>>8);
    // At the NYC fork the two RNODs remain half-width even where their
    // centrelines already coincide. Follow the joined avenue through the seam.
    const fork=track.custom?.timesSquareFork;
    const sample=targetProgress/256,index=Math.floor(sample);
    const split=fork&&sample>=fork.startSample&&sample<fork.endSample;
    const gap=split?mix(fork.gapBySample[index],fork.gapBySample[index+1]??0,sample-index):0;
    const center=trunc((playerNode.innerLeft+playerNode.innerRight)/2*(split?Math.min(1,gap/500):1));
    const playerX=trunc(targetLateral/256),relative=playerX-center;
    let follow=relative-trunc(relative/4);
    if(relative-follow>200)follow=relative-200;
    if(relative-follow< -200)follow=relative+200;
    // Source target+0x24 is ground world Y, not airborne +0x20. Keep
    // the original ground-relative height rather than a synthetic rise.
    const targetGround=trunc((detached?state.riderGroundHeight??0:state.bikeGroundHeight??0)/256);
    // 0x437c30 uses object+0x24 (the transverse sample from 0x439b10),
    // plus camera clearance; it never adds forward roadPoint.worldY.
    // That extra grade term lowered the camera into a descending hill,
    // exposed the clear color at the bottom and corrupted crest clipping.
    const cameraBridge=track.custom?.bridges?.find(b=>b.axes&&base>=b.firstSample-425&&base<=b.lastSample+12);
    const frames=cameraBridge?new Map():null;
    const frameAt=sample=>{
      if(!cameraBridge)return null;
      let frame=frames.get(sample);
      if(frame===undefined){frame=bridgeFrame(cameraBridge,sample);frames.set(sample,frame);}
      return frame;
    };
    const station=targetProgress/256,branch=frameAt(station);
    const branchCenter=playerX<0?-675:675;
    const anchor=branch?branchCenter*branch.mix:0;
    const relativeToBranch=playerX-anchor;
    const followX=branch?anchor+relativeToBranch-Math.max(-200,Math.min(200,relativeToBranch/4)):follow+center;
    const cameraX=Math.round(bridgeWorldX(branch,followX));
    const cameraY=Math.round(Math.max(150,targetGround+Math.min(300,150+arrestElapsed))+bridgeDeckY(branch,playerX));
    const streetLens=lens,skylineLift=baseLift;
    const streetView=returnStreetView(track.custom,stationIndex,cameraX,cameraY,{station,lateral:playerX},
      sx,sy,lens,skylineLift);
    const tangent=branch?(bridgeWorldX(frameAt(station+2),branchCenter)-bridgeWorldX(frameAt(station-2),branchCenter))/1024:0;
    // Remove only the selected ramp's heading relative to the shared route.
    // The native bend still supplies the actual street turn before the fork.
    // Edo walls are metric meshes. A pinhole lens makes their screen scale
    // proportional to the same reciprocal depth used to interpolate UVs.
    // The PC table is 0.5 at the rider (512) and about 0.25 one station
    // farther away (768). Its optical origin is one station ahead of the
    // road accumulator's origin. 256/depth matched only the rider's size:
    // it halved near-road flow and made distant traffic look too close.
    // Keep a true pinhole for straight textured walls, calibrated to those
    // native near-field scales, and share its origin with the depth buffer.
    const depthOrigin=track.edo?256:0;
    const edoScale=depth=>128*streetLens/Math.max(18,depth-depthOrigin);
    const nativeProject=(x,y,depth)=>{
      if(track.edo){
        const scale=edoScale(depth);
        return {x:(160+(x-cameraX)*scale)*sx,y:(90+skylineLift+(cameraY-y)*scale)*sy,scale};
      }
    // A separated RNOD can place scenery beyond the signed 16.16 range.
    // Keep native output in range; a wrapped outlier must remain outside
    // its true screen edge for the browser's polygon rasterizer.
      x-=tangent*(depth-256);
      const pointer=this.core.project_point(x|0,y|0,depth>>>0,cameraX,cameraY,320);
      if(!pointer)return null;
      const scale=this.scale(depth);
      const px=guard(this.output.getInt32(pointer,true),((x|0)-cameraX)*scale+0xa00000)/65536;
      const py=guard(this.output.getInt32(pointer+4,true),(cameraY-(y|0))*scale+0x5a0000)/65536;
      return {x:(160+(px-160)*lens)*sx,y:(90+skylineLift+(py-90)*lens)*sy};
    };
    const blendStreetPoint=(street,depth,native)=>{
      const t=streetView.blend;
      if(t===1)return street;
      return {x:mix(native.x,street.x,t),y:mix(native.y,street.y,t),
        eyeDepth:mix(depth,street.eyeDepth,t),rawEyeDepth:street.rawEyeDepth,
        scale:mix(native.scale??this.scale(depth)/65536*lens,street.scale,t)};
    };
    const projectWorld=(x,y,depth)=>{
      if(!streetView?.blend)return nativeProject(x,y,depth);
      const offset=(depth-nodes[0].depth)/256,i=Math.max(0,Math.min(32,Math.floor(offset)));
      const a=nodes[i],b=nodes[i+1];
      const axis=a.worldX+(b?b.worldX-a.worldX:a.curveStep)*(offset-i);
      const street=streetView.road(base+offset,x-axis,y);
      return blendStreetPoint(street,depth,streetView.blend<1?nativeProject(x,y,depth):null);
    };
    const guard=(fixed,wide)=>wide>0x7fffffff?0x40000000:wide< -0x80000000?-0x40000000:fixed;
    const project=cameraBridge?(x,y,depth)=>{
      const row=(depth-nodes[0].depth)/256;
      const frame=frameAt(base+row);
      if(frame){
        const index=Math.max(0,Math.min(32,Math.floor(row))),a=nodes[index],b=nodes[index+1];
        const axis=a.worldX+(b?b.worldX-a.worldX:a.curveStep)*(row-index);
        const lateral=x-axis;
        return projectWorld(axis+bridgeWorldX(frame,lateral),y+bridgeDeckY(frame,lateral),depth);
      }
      return projectWorld(x,y,depth);
    }:projectWorld;
    const projectNode=node=>{
      const {sample,worldX,worldY,depth}=node;
      Object.assign(node,project(worldX,worldY,depth));
      node.scale=node.scale??this.scale(depth)/65536*lens;
      node.innerLeft=project(worldX+sample.innerLeft,worldY,depth).x;
      node.innerRight=project(worldX+sample.innerRight,worldY,depth).x;
      node.outerLeft=project(worldX+sample.outerLeft,worldY+sample.sideHeightLeft,depth);
      node.outerRight=project(worldX+sample.outerRight,worldY+sample.sideHeightRight,depth);
      node.shoulderLeft=project(worldX+sample.innerLeft,worldY+sample.sideHeightLeft,depth);
      node.shoulderRight=project(worldX+sample.innerRight,worldY+sample.sideHeightRight,depth);
      node.terrain=[0,1].map(side=>{
        const outer=side?sample.outerRight:sample.outerLeft;
        const points=[project(worldX+outer,worldY,depth)];
        if(sample.roadKind===4&&sample.terrain?.length===12){
          for(let band=0;band<3;band++){
            const offset=side*6+band*2;
            const x=(worldX+sample.terrain[offset])|0;
            const point=project(x,worldY+sample.terrain[offset+1],depth);
            const scale=this.scale(depth),rx=(x-cameraX)|0;
            point.x=guard(sourceTerrainProjectionX(rx,scale),rx*scale+0xa00000)/65536*sx;
            points.push(point);
          }
        }else if([1,2,3].includes(sample.roadKind)&&sample.edgeShape?.length===6){
          const offset=side*3;
          points.push(project(worldX+sample.edgeShape[offset],worldY,depth));
          points.push(project(worldX+sample.edgeShape[offset+1],worldY+sample.edgeShape[offset+2],depth));
        }
        return points;
      });
      node.terrainClipY=terrainClipY(node);
      return node;
    };
    const roadRows=nodes.map((node,n)=>{
      node.viewIndex=n;
      const row=[projectNode(node)],header=dualRows?.[n];
      if(header?.branches.length===2)for(const branch of header.branches){
        if(branch.branch===header.selected)continue;
        row.push(projectNode({...node,index:branch.index,roadRoute:branch.route,branch:branch.branch,
          families:branch.families,sample:{...branch.sample,sourceFlags36:finishSectionFlags(branch.sample,state.raceLevel??1)},
          worldX:node.worldX+branch.offsetX,worldY:node.worldY+branch.offsetY,
          curveStep:node.curveStep+(branch.branch-header.selected)*header.gapSlope}));
      }
      return row.sort((a,b)=>a.branch-b.branch);
    });
    // Both source headers share the terrain/actor occlusion boundary.
    let clipBottom=height;
    for(const row of roadRows){
      const prior=clipBottom;clipBottom=Math.min(prior,Math.max(...row.map(n=>n.terrainClipY)));
      for(const node of row){node.clipBottom=prior;node.clipLimit=clipBottom;}
    }
    const neighbor=(node,n)=>{
      const row=roadRows[n];if(!row)return null;
      if(!node.dual||row.length===1&&node.header?.transition===4)return row.find(p=>p.roadRoute===node.roadRoute)??nodes[n];
      return row.find(p=>p.branch===node.branch&&p.header?.topology===node.header?.topology)??null;
    };
    for(let n=0;n<roadRows.length-1;n++)for(const node of roadRows[n]){
      node.next=neighbor(node,n+1);
      if(!node.next){
        // A separated other branch ends its 81-node header window. Its
        // final segment still needs a real next point on that own RNOD.
        const index=node.index+1,raw=track.dualRoad.sample(node.roadRoute,index);
        const sample={...raw,sourceFlags36:finishSectionFlags(raw,state.raceLevel??1)};
        node.next=projectNode({...node,index,sample,families:track.dualRoad.display(node.roadRoute).families[index],
          curveStep:node.curveStep+raw.curvature,depth:node.depth+256,
          worldX:node.worldX+node.curveStep,worldY:node.worldY+node.sample.elevationDelta});
      }
      node.previous=neighbor(node,n-1);node.following=neighbor(node,n+2);
      node.roadVisible=node.next.y<=node.y&&node.next.y<=node.clipLimit;
    }
    // 443d70 computes road visibility after all ground projections. A
    // lower sea/valley is part of that bound; tall scenery is dispatched
    // separately even when the main asphalt is hidden behind a crest.
    for(let index=0;index<nodes.length-1;index++){
      const a=nodes[index],b=a.next;
      a.roadVisible=b.y<=a.y&&b.y<=a.clipLimit;
    }
    for(let index=0;index<nodes.length-1;index++)for(const a of roadRows[index]){
      const b=a.next;
      a.facadeBoundary=[0,1].map(side=>{
        const key=side?'outerRight':'outerLeft',heightKey=side?'sideHeightRight':'sideHeightLeft';
        const part=cityFacadeBoundaryPart(a.sample,side);
        const x=a.worldX+a.sample[key],y=a.worldY+a.sample[heightKey];
        const depth=a.depth+part;
        const point=project(x+(Math.imul(b.worldX+b.sample[key]-x,part)>>8),
          y+(Math.imul(b.worldY+b.sample[heightKey]-y,part)>>8),depth);
        return point?{...point,scale:point.scale??this.scale(depth)/65536*lens}:null;
      });
    }
    const projectActor=(useNativeSize,limitClosePass,progress,lateral,vertical=0,flags=0,sourceSize=0x200,roadRoute)=>{
      if(!roadRoute&&progress<cameraProgress+0x12)return null;
      const road=roadPoint(progress,roadRoute);
      if(!road)return null;
      if(road.depth<0x12)return null;
      const point=project(road.worldX+trunc((lateral+road.lateralDelta)/256),road.worldY+trunc(vertical/256),road.depth);
      if(!point)return null;
      let physicalSize=sourceSize;
      if(flags&0x10000)physicalSize*=2;
      if(flags&0x20000)physicalSize*=4;
      const depth=point.eyeDepth??road.depth;
      let unit=useNativeSize||point.scale===undefined?(Math.imul(physicalSize>>6,this.scale(depth))>>2)/65536*lens:
        (physicalSize>>6)*point.scale/4;
      // Yield the view as a sprite passes the chase camera or crosses behind it.
      let nearFade=point.rawEyeDepth===undefined?1:mix(1,
        Math.max(0,Math.min(1,(point.rawEyeDepth-320)/192)),streetView.blend);
      if(limitClosePass){
        const eyeDepth=mix(road.depth,point.rawEyeDepth??road.depth,streetView?.blend??0);
        const origin=mix(depthOrigin,streetView?.depthOrigin??depthOrigin,streetView?.blend??0);
        if(eyeDepth<=origin+18)return null;
        // Limit growth while passing. Let the actual quad leave the viewport.
        // Progress relative to the player does not define the camera's edge.
        const alongside=(physicalSize>>6)*streetLens/8;
        if(alongside>0&&unit>alongside){
          const growth=unit/alongside-1;
          unit=alongside*(1+growth/(1+growth/.16));
        }
        nearFade=1;
      }
      return {...point,unitX:unit*sx,unitY:unit*sy,depth,nearFade,clipBottom:road.node.clipBottom,
        sourceNode:road.node,sourceLateral:trunc((lateral+road.lateralDelta)/256)};
    };
    const actor=projectActor.bind(null,false,false);
    // The player retains the PC pose scale. At depth 512 it coincides with
    // Edo's street projection, which scales other riders, cars and walkers.
    const rider=track.edo?projectActor.bind(null,true,false):actor;
    const passingActor=track.edo||track.custom?projectActor.bind(null,false,true):actor;
    const mountedOpponent=passingActor;
    // Manhattan's flat street and skyline continue past the native actor window.
    const bridgeRange=Math.max(0,...(track.custom?.bridges??[]).map(b=>Math.min(1,(base-b.firstSample+88)/33,(b.lastSample+40-base)/40)));
    const architectureRange=track.custom?Math.round(72+92*bridgeRange):track.edo?96:31;
    const skylineRange=track.custom?420:track.edo?246:31;
    const architectureNodes=[];
    // Extend the native perspective table from a fixed eye depth. The last
    // road row moves by a whole segment when the camera passes a station.
    const farDepth=33*256,farScale=this.scale(farDepth);
    let skyX=worldX,skyY=worldY,skyCurve=curve;
    const architecture=(progress,lateral,vertical,roadRoute)=>{
      const offset=(progress>>8)-base;
      if(offset<31||architectureRange===31)return actor(progress,lateral,vertical,0,512,roadRoute);
      if(offset>=skylineRange)return null;
      const fork=track.custom?.timesSquareFork;
      const buildNode=n=>{
        const index=base+n;
        const selected=nodes[n]??architectureNodes[n-33];
        const gap=fork?.gapBySample[index]??0;
        return {x:selected.worldX+(track.variant!==roadRoute&&track.variant?.choices==='1'?-gap:0),y:selected.worldY};
      };
      while(architectureNodes.length<=offset-32){
        const index=base+33+architectureNodes.length;
        architectureNodes.push({worldX:skyX,worldY:skyY});
        skyX+=skyCurve;skyY+=at(index).elevationDelta;skyCurve+=at(index+1).curvature;
      }
      const a=buildNode(offset),b=buildNode(offset+1),fraction=(progress&255)/256;
      const depth=nodes[0].depth+(offset+fraction)*256;
      const y=a.y+(b.y-a.y)*fraction+vertical/256;
      const street=streetView?.blend?streetView.road(progress/256,lateral/256,y):null;
      if(streetView?.blend===1)return {...street,depth:street.eyeDepth};
      const scale=track.edo?edoScale(depth):farScale/65536*Math.min(1,farDepth/depth)*lens;
      const frame=cameraBridge?frameAt(progress/256):null;
      const native=depth<=farDepth?project(a.x+Math.floor((b.x-a.x)*fraction)+trunc(lateral/256),
        a.y+Math.floor((b.y-a.y)*fraction)+trunc(vertical/256),depth):
        {x:(160+(a.x+(b.x-a.x)*fraction+bridgeWorldX(frame,lateral/256)-cameraX-tangent*(depth-256))*scale)*sx,
          y:(90+skylineLift+(cameraY-y-bridgeDeckY(frame,lateral/256))*scale)*sy,scale};
      if(!street||depth<=farDepth)return {...native,depth:native.eyeDepth??depth};
      const point=blendStreetPoint(street,depth,native);
      return {...point,depth:point.eyeDepth};
    };
    // Many steel members share one station. Reuse its road interpolation
    // and perspective scale for all four edges rather than projecting the
    // same road node and looking up its carriageway on every vertex.
    const stations=new Map();
    const bridgeProject=(progress,lateral,vertical)=>{
      const offset=(progress>>8)-base;
      if(offset<0||offset>=skylineRange)return null;
      let row=stations.get(progress);
      if(!row){
        const fraction=(progress&255)/256;
        if(offset>=32)architecture(progress,0,0,track.variant);
        const atRow=n=>nodes[n]??architectureNodes[n-33];
        const a=atRow(offset),b=atRow(offset+1);
        if(!a||!b)return null;
        const z=nodes[0].depth+(offset+fraction)*256;
        if(z<18)return null;
        const scale=track.edo?edoScale(z):(z<=farDepth?this.scale(z):farScale*farDepth/z)/65536*lens;
        row={x:a.worldX+(b.worldX-a.worldX)*fraction-cameraX-tangent*(z-256),
          y:cameraY-a.worldY-(b.worldY-a.worldY)*fraction,z,scale,frame:frameAt(progress/256)};
        stations.set(progress,row);
      }
      return {x:(160+(row.x+bridgeWorldX(row.frame,lateral))*row.scale)*sx,
        y:(90+skylineLift+(row.y-vertical-bridgeDeckY(row.frame,lateral))*row.scale)*sy,depth:row.z};
    };
    const farStreetRows=[];
    if(track.custom){
      const {routeSet,timesSquareFork:fork}=track.custom;
      const broadway=routeSet.variants[0],seventh=routeSet.variants[1];
      const section=offset=>{
        const index=base+offset;
        const gap=fork.gapBySample[index]??0;
        const point=(x,y)=>architecture(index*256,x*256,y*256,broadway);
        const primary=broadway.surface.slice(index*6,index*6+2);
        const secondary=seventh.surface.slice(index*6,index*6+2).map(x=>x+gap);
        const split=index>=fork.startSample&&index<fork.endSample;
        return {index,point,depth:nodes[0].depth+offset*256,
          primary,secondary,split};
      };
      // The native road draws its final strip through node 32. Share that
      // edge and keep the same two carriageways through the distant merge.
      let near=section(32);
      for(let offset=33;offset<architectureRange&&near.index<track.sampleCount-1;offset++){
        const far=section(offset),divided=near.split||far.split;
        const lanes=divided?[
          [...near.primary,far.primary[0],far.split?far.primary[1]:0,true],
          [near.split?near.secondary[0]:0,near.secondary[1],...far.secondary,false],
        ]:[[...near.primary,...far.primary,true]];
        if(divided&&!near.split)lanes[0][1]=0;
        if(divided&&!far.split)lanes[1][2]=0;
        const median=divided?[lanes[0][1],lanes[1][0],lanes[0][3],lanes[1][2]]:null;
        farStreetRows.push({near,far,lanes,median});
        near=far;
      }
    }
    const viewAngles=(progress,rawLateral,heading,leanAngle,objectType=8,roadRoute)=>{
      const road=roadPoint(progress,roadRoute);
      if(!road)return {viewYaw:0,leanAngle};
      const node=road.node;
      const sourceView={nodeDepth:node.depth,progressFraction:progress&255,
        nodeWorldX:node.worldX,rawLateral:rawLateral+road.lateralDelta,cameraX,nodeCurveStep:node.curveStep,
        heading,leanAngle,objectType};
      const actorStation=base+road.index+(road.depth-node.depth)/256;
      if(frameAt(actorStation)||tangent){
        // Match the lateral remap and camera tangent used to draw the
        // surveyed road. Comparing raw lane X with the remapped camera
        // would select a side-facing sprite even at the centre of the view.
        const x=trunc(sourceView.rawLateral/256);
        const laneAt=sample=>bridgeWorldX(frameAt(sample),x);
        sourceView.nodeDepth=road.depth;
        sourceView.progressFraction=0;
        sourceView.nodeWorldX=trunc(road.worldX+laneAt(actorStation)-tangent*(road.depth-256));
        sourceView.rawLateral=0;
        sourceView.nodeCurveStep=Math.round(node.curveStep+(laneAt(actorStation+1)-laneAt(actorStation-1))/2-tangent*256);
      }
      const native=riderViewAngles(sourceView);
      if(!streetView?.blend)return native;
      const yaw=streetView.actorYaw((base+road.index)+(progress&255)/256,(rawLateral+road.lateralDelta)/256,objectType)+heading;
      const delta=((Math.round(yaw-native.viewYaw)+0x800000)&0xffffff)-0x800000;
      return {...native,viewYaw:Math.round(native.viewYaw+delta*streetView.blend)};
    };
    const roadSections=roadRows.slice(0,-1).map(row=>{
      const entries=row.map(a=>({a,b:a.next,previous:a.previous,following:a.following}));
      if(row.length===1)return entries;
      const early=[0,4].includes(row[0].sample.roadKind)&&
        (row[0].header.splitCount+(row[0].header.transition===6?1:0))>0;
      const medianCap=row[0].sample.roadKind===0&&row[0].header.splitCount===0&&row[0].header.transition===5;
      //443a1e selects41d500's ordering from the camera target's source
      // route-mask when its header is dual; a single-road lookahead uses
      //4540e0's selected branch instead. Screen X is not this flag.
      const targetRow=dualRows?.[(targetProgress>>8)-base];
      const selected=targetRow?.branches.length===2?
        ((track.variant?.collisionMasks?.[targetProgress>>8]??3)&1?0:1):row[0].header.selected;
      const inward=entries.map(e=>({...e,renderRoad:false,sides:[1-e.a.branch],shouldersOnly:early,facades:!early}));
      const bridge=!early&&row[0].sample.roadKind===4?
        [{...entries[0],terrainBridge:row,renderRoad:false,sides:[]}]:[];
      return [
        ...entries.map(e=>({...e,sides:[],facades:false})),
        ...entries.map(e=>({...e,renderRoad:false,sides:[e.a.branch]})),
        ...(medianCap?[{...entries[0],medianCap:row,renderRoad:false,sides:[]}]:[]),
        ...(row[0].sample.roadKind===4?[inward[1-selected],...bridge,inward[selected]]:inward),
        ...(early?[{...entries[0],median:row,renderRoad:false,sides:[]}]:[]),
      ];
    });
    return {nodes,roadRows,roadSections,farStreetRows,actor,rider,opponent:passingActor,mountedOpponent,trafficCar:passingActor,architecture,bridgeProject,architectureRange,skylineRange,project,viewAngles,cameraProgress,cameraX,cameraY,streetView,depthOrigin,
      bridgeBranch:branch?(playerX<0?'left':'right'):null,branchHeading:tangent,skylineLift,lens,cameraTarget:detached?'rider':'mounted',sx,sy};
  }
}
