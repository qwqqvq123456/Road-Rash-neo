// ROADRASH.EXE 0x454240 / 0x40690e / 0x434853 / 0x442e10.
export const PC_FINISH_STOP_SPEED=300;
export const PC_FINISH_RESULT_DELAY=180;

// Runtime sectionData kind 7 is the original RSEC kind 6 + 1.
// All nodes covered by the current level's finish interval use CEL 10.
export function finishSectionFlags(sample,level) {
  const kind=sample.sectionKind??sample.section?.[0];
  const key=sample.sectionKey??sample.section?.[1];
  return (sample.sourceFlags36??0)|(kind===7&&key===level?0x20:0);
}

// Crossing records place immediately; result display waits until braking
// reduces speed below 300, followed by the original 180 logical ticks.
export class PCFinishSequence {
  constructor(){this.reset();}
  reset(){this.crossed=false;this.place=null;this.resultTicks=null;this.ready=false;}
  cross(place){
    if(this.crossed)return false;
    if(!Number.isInteger(place)||place<1)throw new RangeError('Invalid finish place');
    this.crossed=true;this.place=place;return true;
  }
  controls(input){return this.crossed?{...input,throttle:0,brake:1,steer:0,punch:0,kick:0}:input;}
  tick(rawSpeed,timeStep=1){
    if(!this.crossed||this.ready)return this.ready;
    if(this.resultTicks!==null){
      this.resultTicks=Math.max(0,this.resultTicks-timeStep);
      this.ready=this.resultTicks===0;
    }else if(rawSpeed<PC_FINISH_STOP_SPEED)this.resultTicks=PC_FINISH_RESULT_DELAY;
    return this.ready;
  }
}

// 0x4463e0 selects the same CANS cell in ANIM 3 and resets residual roll.
// The caller projects at ground height, before adding actor airborne height.
// Shadow visibility bypasses the rider's hill-bottom clipping (param7=0).
export function riderShadowGeometry(shadows,slot,point,flags=0,set='rider') {
  const source=shadows?.sets?.[set]?.slots?.[slot];
  if(!source?.file||!point)return null;
  const a=source.anchor,mirror=Boolean(flags&1);
  const x=point.x-(mirror?a.width-a.x:a.x)*point.unitX;
  const y=point.y-a.y*point.unitY;
  const width=a.width*point.unitX,height=a.height*point.unitY;
  return {slot,file:source.file,points:[[x,y],[x+width,y],[x+width,y+height],[x,y+height]],
    uvs:mirror?[[1,0],[0,0],[0,1],[1,1]]:[[0,0],[1,0],[1,1],[0,1]]};
}
