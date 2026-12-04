// RSEC5 rails: ROADRASH.EXE443c00 ->41c200 ->44ac00(root6).
// These are finite source quads, separate from the root3 bridge geometry.
export function sourceBarrierFlags(flags,source){
  return source?((flags&3)|(source.worldHeight&0xfc))&255:flags&255;
}

export function sourceBarrierSource(sample,families,railSlots){
  if(sample.sectionKind!==5)return null;
  const key=sample.sectionKey;
  if(key==null||key===255)return null;
  const family=families?.[key>>>6];
  return railSlots?.[family]?.[key&63]??null;
}

// Literal byte tables at473528/473530/473538, selected by443c00.
// Codes0/2/4 are actor regions;1/3 are left/right rail commands.
export function sourceBarrierDrawOrder(node,width){
  const middle=width/2;
  return node.outerLeft.x>=middle?[4,3,2,1,0]:
    node.outerRight.x<=middle?[0,1,2,3,4]:[0,1,4,3,2];
}

export function sourceBarrierActorOrder(node,worldLateral,width){
  //438610's lower bound is inclusive, upper bound exclusive. Its caller
  // supplies world lateral after signed division toward zero, not >>8.
  const region=worldLateral<node.sample.outerLeft?0:
    worldLateral<node.sample.outerRight?2:4;
  return sourceBarrierDrawOrder(node,width).indexOf(region);
}

export function sourceBarrierQuads(a,b,side,scene,source){
  const sample=a.sample,flags=sample.sectionFlags??sample.sectionData?.[3]??0;
  if(sample.sectionKind!==5||!(flags&(1<<side))||!source?.worldHeight)return [];
  const rawInset=sample.sectionInset??sample.sectionData?.[2]??0;
  const inset=((rawInset<<24)>>24)*(side?1:-1);
  const nearOuter=side?a.outerRight:a.outerLeft,farOuter=side?b.outerRight:b.outerLeft;
  const nearX=nearOuter.x+inset*a.scale*scene.sx;
  // Source41c200's merge case reads this node's inner coordinate at
  // the far origin, rather than using the far node's outer + inset.
  const farX=a.header?.transition===4?
    scene.project(b.worldX+(side?sample.innerRight:sample.innerLeft),b.worldY,b.depth).x:
    farOuter.x+inset*b.scale*scene.sx;
  const width=scene.width??320*scene.sx;
  if((nearX>width&&farX>width)||(nearX<0&&farX<0))return [];
  const nearY=nearOuter.y,farY=farOuter.y,height=source.worldHeight;
  const shadeIndex=side?(nearX<=farX?0x10:0x1f):(farX<=nearX?0x10:0x1f);
  return [{side,sourceHeight:height,sectionFlags:sourceBarrierFlags(flags,source),shadeIndex,
    //443c00 interleaves each rail with the three lateral actor regions.
    actorBoundary:side?'right':'left',depth:a.depth-256,
    corners:[[nearX,nearY-height*a.scale*scene.sy],[farX,farY-height*b.scale*scene.sy],
      [farX,farY],[nearX,nearY]]}];
}
