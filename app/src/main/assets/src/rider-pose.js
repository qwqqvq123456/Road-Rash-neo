// Ordinary mounted-rider decisions: ROADRASH.EXE 0x407f30.
// Inputs retain source field names where the full physical meaning has not
// been established. In particular object+0x100 is NOT pc_motion_pitch().
export function selectRidingAction({rawSpeed, acceleration, physicsFlags=0,
  motionF4=0, motion100=0, previousAction=2}) {
  if(![-1,2,3,4,8].includes(previousAction))return previousAction;
  if(rawSpeed<300)return 8;                    // Stop
  if(rawSpeed<0x708 && acceleration>30)return 4; // Whee, accelerating launch
  if(!(physicsFlags&0x20) || motionF4>99) {
    if(motion100< -0x1000 || rawSpeed>=0x251d)return 3; // Tuck
  }
  return 2; // Ride
}

const div=(a,b)=>Math.trunc(a/b);
const signedByte=value=>(value<<24)>>24;
const normalizeAngle=value=>value>0x7effff?value-0xff0000:value;

// 0x40b200 constructs the descriptor's two angle spans from RTTA bits.
// One turn uses 0x1000000 source angle units. This is metadata decoding,
// not a visual steering-to-image approximation.
function angleSpan(flags,firstBit,weights) {
  let total=0;
  for(let i=0;i<weights.length;i++)if(flags&(1<<(firstBit+i)))total+=weights[i];
  return ((total>>16)*2)&255;
}

// 0x43af60 after 0x413ae0 has supplied camera-relative yaw and body lean.
// Callers with an incomplete camera may pass zero yaw explicitly, but must
// not describe that input as the original camera transform.
export function selectRidingCell(data,action,{viewYaw=0,leanAngle=0}={}) {
  const descriptor=data.ridingActions?.[String(action)];
  if(!descriptor)return null;
  const first=data.groups[descriptor.group];
  const firstFlags=first.flags[0];
  const twoDimensions=Boolean(firstFlags&0xf800);
  const yawCount=twoDimensions?descriptor.groupCount:first.slots.length;
  const yawSpan=angleSpan(firstFlags,5,
    [0x2aaaa,0x55555,0xaaaaa,0x155555,0x2aaaaa,0x400000]);
  const leanSpan=angleSpan(firstFlags,11,
    [0x2aaaa,0x55555,0xaaaaa,0x155555,0x200000]);
  let yaw=normalizeAngle(viewYaw+(firstFlags&8?0x7f0000:0));
  const lean=normalizeAngle(leanAngle);
  let yawIndex=0;
  if(yawSpan) {
    if(yawSpan<250) {
      const slope=div((signedByte(yawCount&0xfe)<<12),yawSpan);
      yawIndex=(div(Math.imul(slope,yawSpan*128+div(yaw,256)),16)+0x8000)>>16;
    } else {
      yawIndex=div(Math.imul(yaw+0x800000,signedByte(yawCount)),256)>>16;
    }
    yawIndex=Math.max(0,Math.min(yawCount-1,yawIndex));
  }
  let groupIndex=descriptor.group,cell=descriptor.cell;
  if(twoDimensions) {
    groupIndex+=yawIndex;
    if(first.slots.length>=2) {
      const step=div(leanSpan<<16,first.slots.length);
      if(step)cell+=Math.max(0,Math.min(first.slots.length-1,
        signedByte(div(leanSpan*0x8000+lean,step))));
    }
  } else cell+=yawIndex;
  const group=data.groups[groupIndex];
  if(!group || cell>=group.slots.length)return null;
  const flags=group.flags[cell];
  // 0x43af60 stores an additional sprite rotation in object +0xbc.
  // Repeated Tuck cells deliberately share the bitmap; omitting this
  // value makes small physical lean entirely invisible. The original
  // x86 at 0x43b15b clamps this encoded subtraction to [-7,7] *without*
  // an angle-unit shift; preserve that behavior rather than correcting it.
  let encodedLean=0;
  if(twoDimensions&&first.slots.length>=2) {
    for(let bit=11;bit<=15;bit++)if(flags&(1<<bit))
      encodedLean+=[0x2aaaa,0x55555,0xaaaaa,0x155555,0x200000][bit-11];
    encodedLean=Math.max(-7,Math.min(7,encodedLean));
    if(flags&0x10)encodedLean=-encodedLean;
  }
  const residualLean=lean-encodedLean;
  return {action,tag:descriptor.tag,group:groupIndex,cell,
    slot:group.slots[cell],flags,mirror:Boolean(flags&1),residualLean};
}

// The mounted-rider draw callback 0x4463e0 limits residual roll only when
// |drawn heading +0x68| exceeds 0x0e0000. The shadow resets it separately.
export function mountedResidualLean(cell,heading) {
  if(!cell)return 0;
  return Math.abs(heading)>0xe0000?
    Math.max(-0x50000,Math.min(0x50000,cell.residualLean)):cell.residualLean;
}
