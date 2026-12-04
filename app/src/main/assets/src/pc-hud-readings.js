//4468e0 digital/analog speed,446880 RPM needle,446c30 original GDI geometry.
const div=(a,b)=>Math.trunc(a/b)|0;
export function sourceSpeedMPH(rawSpeed){
  const speed=rawSpeed|0;return Math.max(0,(speed>>12)+(speed>>7)+(speed>>9));
}
// Edo stations are metric. Sample the displayed position in wall time so
// the speedometer follows the distance the player actually sees covered.
export class RoadSpeedometer {
  constructor(){this.samples=[];this.mph=0;}
  reset(keepReading=false){
    this.samples.length=0;
    if(!keepReading)this.mph=0;
  }
  update(time,progress,metresPerSample){
    const samples=this.samples;
    const previous=samples.at(-1);
    if(previous?.time>=time)this.reset();
    samples.push({time,progress});
    // Average quantized progress across about a tenth of a second. At low
    // frame rates the last two frames already span more than that.
    while(samples.length>2&&time-samples[1].time>=100)samples.shift();
    const first=samples[0],duration=time-first.time;
    if(!duration)return this.mph;
    const metres=(progress-first.progress)*metresPerSample/256;
    this.mph=Math.max(0,Math.round(metres*1000/(duration*.44704)));
    return this.mph;
  }
}
export function sourceSpeedKPH(rawSpeed){
  const speed=rawSpeed|0;
  return Math.max(0,div(((speed&0xfffff0ff)>>8)+((speed&0xffffff87)>>3)+((speed&0xfffffe1f)>>5),10));
}
export function sourceSpeedNeedleAngle(rawSpeed){
  const speed=rawSpeed|0;
  const sum=(((speed&0xfffff001)>>1)+Math.imul(speed&0xffffff80,16)+Math.imul(speed&0xfffffe00,4))|0;
  const angle=div(sum,200);return angle<1024?angle+3072:angle-1024;
}
export function sourceRPMNeedleAngle(rawRPM){
  const angle=div(rawRPM|0,44);return angle<1024?angle+3072:angle-1024;
}
// These require native object+44 and rider+1f8-derived gap, respectively.
// They do not establish that browser expanded route indices are those fields.
export function sourceOdometerTenths(sourceDistance,metric=false){
  const distance=sourceDistance|0;
  return (metric?div(((distance>>5)-400)|0,165):div(((distance>>8)-50)|0,33))&255;
}
export function sourceGapThousandths(sourceDifference,metric=false){
  const difference=sourceDifference|0,sign=difference>>31;
  const magnitude=((difference^sign)-sign)|0;
  return div(Math.imul(magnitude,1000)>>4,metric?3279:5280);
}
//438550 takes linked rider+1f8 (remaining distance), in slot1..15 order.
//A rear rider replaces the nearest front rider only when less than half
//as far away. Do not filter independent paths by chart compatibility.
export function sourceHUDRiderNeighbors(playerRemaining,candidates){
  let ahead=null,behind=null,aheadDistance=0x20000000,behindDistance=0x20000000;
  for(const candidate of candidates){
    if(!candidate)continue;
    const delta=((playerRemaining|0)-(candidate.remainingDistance|0))|0;
    if(delta<0){const distance=(-delta)|0;if(distance<behindDistance){behind=candidate;behindDistance=distance;}}
    else if(delta<aheadDistance){ahead=candidate;aheadDistance=delta;}
  }
  return {ahead,behind,...(Math.imul(behindDistance,2)<aheadDistance?
    {candidate:behind,gapRaw:behindDistance}:{candidate:ahead,gapRaw:(-aheadDistance)|0})};
}
export function sourceHUDNearestRider(playerRemaining,candidates){
  const {candidate,gapRaw}=sourceHUDRiderNeighbors(playerRemaining,candidates);
  return {candidate,gapRaw};
}
export const SOURCE_NEEDLE_COLOR=Object.freeze([0x72/255,0x11/255,0x08/255,1]);
// Raw PE tables474f90/474fa4 with hi-res stride2*0xdc. Radius values are
//16.16. Native44f510 returns16.16 sin/cos; GDI uses signed product high32.
const layouts={
  high:{rpm:[388,441,0x1c0000,0x140000],speed:[250,449,0x2c0000,0x1c0000]},
  low:{rpm:[194,220,0x120000,0xc0000],speed:[124,224,0x160000,0x120000]},
};
export function sourceHUDNeedles(core,{rawSpeed=0,rawRPM=0x2000,roadSpeedMPH},{highRes=true}={}){
  const layout=layouts[highRes?'high':'low'];
  // The needle's original table expects the raw speed units.
  const needleSpeed=roadSpeedMPH==null?rawSpeed:Math.round(roadSpeedMPH*4096/41);
  return [['speed',sourceSpeedNeedleAngle(needleSpeed)],['rpm',sourceRPMNeedleAngle(rawRPM)]].map(([kind,angle])=>{
    const [x,y,rx,ry]=layout[kind];
    const sine=core.pc_motion_sine(angle),cosine=core.pc_motion_cosine(angle);
    return {kind,angle,start:[x,y],end:[x+Math.floor(sine*rx/0x100000000),y-Math.floor(cosine*ry/0x100000000)],
      width:highRes?3:2,color:SOURCE_NEEDLE_COLOR};
  });
}
// Browser stroke adaptation only; native integer endpoints remain unchanged.
export function sourceHUDNeedleQuad(line,sx=1,sy=1){
  const [[x,y],[endX,endY]]=[line.start,line.end],dx=endX-x,dy=endY-y;
  const length=Math.hypot(dx,dy);if(!length)return null;
  const nx=-dy/length*line.width/2,ny=dx/length*line.width/2;
  return [[x+nx,y+ny],[endX+nx,endY+ny],[endX-nx,endY-ny],[x-nx,y-ny]].map(([a,b])=>[a*sx,b*sy]);
}

// 446b00 / 446b40 / 446b80: native 0..31 meter level.
export function sourceHUDMeterLevel(value,max){
  return value>0&&max>1?Math.max(0,Math.min(31,1+Math.trunc((value-1)*30/(max-1)))):0;
}
// 44ca50: source RECTs decoded at the actual BltFast call sites.
// The caller draws the colour first, paints missing health black from
// the top, then 44c9c0 lays the colour-keyed dashboard over all meters.
export function sourceHUDMeterBlits({player,bike,opponent},{highRes=true}={}){
  const result=[];
  const blit=(x,y,left,top,right,bottom)=>{
    if(right>left&&bottom>top)result.push({x,y,left,top,right,bottom});
  };
  function vertical(x,y,level){
    if(highRes){
      blit(x,y,11,0,62,31);
      blit(x,y,11,32,62,63-level);
    }else{
      blit(x,y,6,0,31,15);
      blit(x,y,6,16,31,31-(level>>1));
    }
  }
  vertical(highRes?134:66,highRes?424:211,player);
  if(highRes){
    blit(292,380,62,16,126,34);
    blit(293,381,62,0,62+bike*2,16);
  }else{
    blit(146,190,31,8,64,18);
    blit(147,191,31,0,31+bike,8);
  }
  if(opponent!=null)vertical(highRes?456:228,highRes?424:211,opponent);
  return result;
}
