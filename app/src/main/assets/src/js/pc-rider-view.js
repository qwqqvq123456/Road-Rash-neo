// ROADRASH.EXE 0x444630 -> 0x413ae0 -> 0x43af60. These are source
// integer angles, where one revolution is 256 << 16, not radians.
const div=(a,b)=>Math.trunc(a/b)|0;
const abs=value=>value<0?(-value)|0:value;
const signedAngle=value=>value>0x800000?(value-0x1000000)|0:value;

// 0x44f5a0: piecewise-linear, eight-octant angle calculation. Preserve
// signed low-32-bit products rather than substituting Math.atan2.
export function pcAngleOf(x,y) {
  x|=0;y|=0;
  if(!x&&!y)return 0;
  const ax=abs(x),ay=abs(y);
  const octant=(x<0?1:0)|(y<0?2:0)|(ax<ay?4:0);
  if(octant<4) {
    const q=div(Math.imul(ay,32),ax);
    return [q,128-q,-q,q-128][octant];
  }
  const q=div(Math.imul(ax,32),ay);
  return [64-q,64+q,q-64,-64-q][octant-4];
}

// node* arguments refer to the projected road node that contains the
// actor, BEFORE interpolating the low-byte progress. nodeCurveStep is the
// accumulated horizontal step from that node to the next, not the raw
// sample curvature. heading/leanAngle are drawn object +0x68/+0x6c.
// Callers currently using physical +0x5c/+0x60 must label the missing
// draw interpolation separately; no visual steering gain is added here.
export function riderViewAngles({nodeDepth,progressFraction=0,nodeWorldX,
  rawLateral,cameraX,nodeCurveStep,heading=0,leanAngle=0,objectType=4}) {
  const depth=((nodeDepth|0)+(progressFraction&255))|0;
  const viewDepth=objectType===8?Math.imul(depth,2):depth;
  const relativeX=((nodeWorldX|0)+div(rawLateral|0,256)-(cameraX|0))|0;
  const sightYaw=signedAngle(pcAngleOf(viewDepth,relativeX)<<16);
  const roadYaw=signedAngle(pcAngleOf(0x1000000,(nodeCurveStep|0)<<16)<<16);
  return {viewYaw:((roadYaw-sightYaw)+(heading|0))|0,
    leanAngle:leanAngle|0,sightYaw,roadYaw};
}

// 0x450ad0: normalize the source angle, (angle << 4) >> 16, then
// 0x44f510's source-table sine/cosine. Apply to logical image offsets
// from the mirrored ANIM anchor BEFORE the viewport's sx/sy scaling:
//   dx' = cos * dx - sin * dy; dy' = sin * dx + cos * dy.
// Positive angle is clockwise in screen coordinates (positive y down).
export function riderSpriteRotation(core,sourceAngle) {
  let angle=sourceAngle|0;
  if(angle>=0x800000)angle-=0x1000000;
  const tableAngle=(angle<<4)>>16;
  return {sin:core.pc_motion_sine(tableAngle)/65536,
    cos:core.pc_motion_cosine(tableAngle)/65536};
}
