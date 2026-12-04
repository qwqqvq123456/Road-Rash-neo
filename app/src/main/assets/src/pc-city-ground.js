import {sourceProjectionPixel} from './pc-source-quantization.js?v=0.64';
// ROADRASH.EXE 0x43bef0 dispatches these independently of facade drawing.
// Coordinates use the same source perspective table as the main road.
export const CITY_GROUND_COLORS=Object.freeze({
  0x4d:Object.freeze([97/255,104/255,130/255,1]),
  0xfd:Object.freeze([24/255,24/255,24/255,1]),
});

// 0x443a00 resets the reference; 0x444630 updates it while projecting
// near-to-far. 0x43b940 then chooses eight or sixteen transverse tiles.
// This uses the active route's sample index; the second projected fork is
// still outside the current scene implementation.
export function assignCityTileLimits(nodes){
  let reference=-1;
  for(const node of nodes){
    const {roadKind,roadFlags}=node.sample;
    if(roadKind===4&&reference<0)reference=0;
    if(roadKind===0&&reference===0){
      if(roadFlags===0)reference=1;
      else if(roadFlags&16)reference=node.index;
    }
  }
  for(const node of nodes)node.cityTileLimit=node.sample.roadKind===0&&reference<node.index?8:16;
  return reference;
}

// 0x40b8e0 changes height <=16 to zero and the runtime key to 0xff.
// Missing family metadata remains unknown rather than becoming a fake gap.
export function cityFacadeHeight(source,key){
  if(key===255)return 0;
  if(source?.sourceHeight==null)return undefined;
  return source.sourceHeight<=16?0:source.sourceHeight;
}

// 0x40ffc0 converts all eight 16.16 CCB corner coordinates before
// 0x44d300/0x44ce60 rasterize. Standard mode shifts by16; doubled mode
// shifts by15 and clears bit0, which is the same source-pixel lattice
// after viewport scaling. Preserve narrow real faces; only collinear
// source corners have no area. A screen-width threshold is not equivalent.
export function sourceWorldRasterQuad(corners,sx,sy){
  const raster=corners.map(([x,y])=>[sourceProjectionPixel(x,sx)*sx,sourceProjectionPixel(y,sy)*sy]);
  const area=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  return area(raster[0],raster[1],raster[2])===0&&area(raster[0],raster[2],raster[3])===0?null:raster;
}
export const cityFacadeRasterQuad=sourceWorldRasterQuad;

// 0x40cbb0 compares b.+74 with a.+84, not the raw PGLC heights.
// 0x444630 assigns +74 at the partial depth for a flags16 row and
// assigns +84 at the partial depth for a flags8 row. Interior cross-road
// rows don't produce these facade projection fields.
export function cityFacadeFront(a,b,following,side,{sx,sy,width,nearHeight,farHeight}){
  if(a.sample.roadFlags&8||b.sample.roadKind!==0||b.sample.roadFlags&32||!(farHeight>0))return null;
  const nearScale=b.sample.roadFlags&16?b.facadeBoundary?.[side]?.scale:b.scale;
  const farScale=b.sample.roadFlags&8?b.facadeBoundary?.[side]?.scale:following?.scale;
  if(nearScale==null||farScale==null)return null;
  const near=farHeight*nearScale,far=farHeight*farScale;
  const current=(nearHeight??0)*b.scale;
  if(near<=current)return null;
  const {x,y}=side?b.outerRight:b.outerLeft;
  if(side?x>=width:x<0)return null;
  const half=n=>Math.trunc(n*32768)/65536;
  const size=(half(near)+half(far))*sx;
  if(size===0)return null;
  const outer=x+(side?size:-size),top=y-near*sy;
  return [[x,top],[outer,top],[outer,y],[x,y]];
}

export function cityGroundQuads(a,b,side,{sx,sy,width,height,previous,emptyFacade=false,facadeHeight,facadeTransparent=false}={}){
  if(a.sample.roadKind!==0)return [];
  const quads=[],sign=side?1:-1,flags=a.sample.roadFlags;
  const outer=node=>side?node.outerRight:node.outerLeft;
  const visible=(far0,far1,near0,near1)=>
    Math.min(far0,far1,near0,near1)<width&&Math.max(far0,far1,near0,near1)>0;
  const tileLimit=a.cityTileLimit??16;
  const emit=(far0,far1,farY,near0,near1,nearY,material)=>{
    if(!visible(far0,far1,near0,near1))return;
    quads.push({...material,corners:[[far0,farY],[far1,farY],[near1,nearY],[near0,nearY]]});
  };
  if(flags&32){
    // 0x43b970: the street continues beyond the inner driving boundary.
    // First 512-unit strip is CEL7, subsequent strips use the section type.
    const farStep=sign*b.scale*512*sx,nearStep=sign*a.scale*512*sx;
    let far=side?b.innerRight:b.innerLeft,near=side?a.innerRight:a.innerLeft;
    const kind=flags&7,continuation=8+(kind?kind-1:0);
    for(let tile=0;tile<tileLimit;tile++){
      if(tile&&(side?far-farStep>=width:far<=0))break;
      emit(far,far+farStep,b.y,near,near+nearStep,a.y,
        {kind:'cross-road',celId:tile===0?7:continuation});
      far+=farStep;near+=nearStep;
    }
    return quads;
  }
  if(flags&24){
    if((flags&16)&&outer(a).y<height){
      // 0x40bde0's final branch closes the whole inner-to-outer shoulder
      // at the junction exit. The along-road rim and 0x40ba10's outer
      // extension leave this transverse face open without this command.
      const inner=side?a.innerRight:a.innerLeft,edge=outer(a);
      quads.push({kind:'junction-curb-cap',sideVariant:1,
        corners:[[inner,edge.y],[edge.x,edge.y],[edge.x,a.y],[inner,a.y]]});
    }
    // 0x40ba10: root5 columns2/3, not the ordinary shoulder columns0/1.
    const boundary=a.facadeBoundary?.[side];
    if(boundary){
      const far=flags&8?outer(b):boundary,near=flags&8?boundary:outer(a);
      // The exterior tile row ends partway along the regular sidewalk's
      // outer edge. Quantizing that T-junction independently can separate
      // the edges by a raster column. Close just the exposed triangle
      // with the same 0x4d underfill as the adjoining junction.
      const aEdge=outer(a),bEdge=outer(b);
      const [ax,ay,bx,by,jx,jy]=[aEdge,bEdge,boundary].flatMap(({x,y})=>
        [sourceProjectionPixel(x,sx),sourceProjectionPixel(y,sy)]);
      if(ay>by&&by<=jy&&jy<=ay&&sign*((jx-ax)*(ay-by)-(bx-ax)*(ay-jy))>0){
        quads.push({kind:'sidewalk-join',colorIndex:0x4d,corners:[
          [bEdge.x,bEdge.y],[boundary.x,boundary.y],[aEdge.x,aEdge.y],[aEdge.x,aEdge.y]]});
      }
      const farScale=flags&8?b.scale:boundary.scale,nearScale=flags&8?boundary.scale:a.scale;
      const farWidth=farScale*256*sx,nearWidth=nearScale*256*sx;
      let far0=far.x-(side?0:farWidth),near0=near.x-(side?0:nearWidth);
      if((flags&8)&&boundary.y<height&&previous){
        // Source palette0x4d underfill reaches the previous projected row.
        const edge=outer(a),prior=outer(previous);
        quads.push({kind:'corner-underfill',colorIndex:0x4d,corners:side?
          [[boundary.x,boundary.y],[width,boundary.y],[width,prior.y],[edge.x,prior.y]]:
          [[0,boundary.y],[boundary.x,boundary.y],[edge.x,prior.y],[0,prior.y]]});
      }
      for(let tile=0;tile<16;tile++){
        if(side?far0>=width:far0+farWidth<=0)break;
        if(!(flags&8))quads.push({kind:'cross-curb',sideVariant:3,
          corners:[[near0,near.y],[near0+nearWidth,near.y],[near0+nearWidth,a.y],[near0,a.y]]});
        emit(far0,far0+farWidth,far.y,near0,near0+nearWidth,near.y,
          {kind:'cross-sidewalk',sideVariant:2});
        far0+=sign*farWidth;near0+=sign*nearWidth;
      }
    }
  }
  // 0x40c770 calls 0x40c930 for both real and zero-height facades.
  // Keeping only its zero-height case exposes the skyline beside sloping
  // and recessed building segments. Heights belong to this selected node,
  // not the next node's (possibly different) building family.
  const sourceHeight=facadeHeight??(emptyFacade?0:undefined);
  if(sourceHeight!==undefined&&(!(flags&16)||sourceHeight>0||b.sample.roadKind===0)){
    quads.push(...cityFacadeBacking(a,b,side,{sx,sy,width,sourceHeight,facadeTransparent}));
  }
  return quads;
}

// 0x40c930, using projected +0x70/74/80/84 and +0xa0/a4.
// This is a bounded palette-0xfd occlusion face, never a screen-wide patch.
export function cityFacadeBacking(a,b,side,{sx=1,sy=1,width,sourceHeight,facadeTransparent=false}={}){
  const outer=node=>side?node.outerRight:node.outerLeft;
  const flags=a.sample.roadFlags,sign=side?1:-1;
  if(flags&32||sourceHeight===undefined)return [];
  let near=outer(a),far=outer(b);
  if(sourceHeight===0){
    if(near.y<=far.y||(side?near.x<=far.x:far.x<=near.x)||(side?far.x>=width:far.x<=0))return [];
    if(side?near.x>width:near.x<0){
      const edge=side?width:0;
      near={x:edge,y:far.y+(near.y-far.y)*(edge-far.x)/(near.x-far.x)};
    }
    return [{kind:'facade-gap-underfill',colorIndex:0xfd,
      corners:[[far.x,far.y],[far.x,far.y],[near.x,near.y],[near.x,far.y]]}];
  }
  const boundary=a.facadeBoundary?.[side];
  if((flags&24)&&!boundary)return [];
  if(flags&8)far=boundary;
  else if(flags&16)near=boundary;
  const nearScale=flags&16?boundary.scale:a.scale,farScale=flags&8?boundary.scale:b.scale;
  let nearHeight=sourceHeight*nearScale*sy,farHeight=sourceHeight*farScale*sy;
  // Source +0x90 comes from 0x450ab0 testing the first texture index.
  // It is independent of TADP's transparent sampler bit.
  if(facadeTransparent){nearHeight*=13/16;farHeight*=13/16;}
  const nearTop=near.y-nearHeight,farTop=far.y-farHeight;
  if(farTop>=nearTop||(side?near.x<=far.x:far.x<=near.x)||
    (near.x>width&&far.x>width)||(near.x<0&&far.x<0))return [];
  const nearWidth=sign*sourceHeight*nearScale*sx/2,farWidth=sign*sourceHeight*farScale*sx/2;
  return [{kind:'facade-backing',colorIndex:0xfd,corners:
    [[far.x,farTop],[near.x,nearTop],[near.x+nearWidth,nearTop],[far.x+farWidth,farTop]]}];
}
