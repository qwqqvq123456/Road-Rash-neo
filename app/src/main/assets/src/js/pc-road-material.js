// Source: ROADRASH.EXE 0x43c0b0. IDs bind through 0x46dfb0 / 0x441770.
// leftRaw/rightRaw are RLAN lane widths in 8.8, not projected pixels.
export function roadLaneClass(sample, laneIndex) {
  const left = sample.leftRaw ?? sample.widths?.[0] ?? 0;
  const right = sample.rightRaw ?? sample.widths?.[1] ?? 0;
  let selected = laneIndex | 0;
  if (selected > 0) {
    const leftCeil = Math.trunc((left + 255) / 256);
    if (selected === leftCeil) selected = 2;
    else if ((left & 255) === 0 || selected > 1) {
      selected = (right & 255) === 0 ? 1 : Number(selected < Math.trunc(right / 256) + leftCeil);
    } else selected = 0;
  }
  return selected;
}

export function pickRoadMaterial(sample, laneIndex) {
  // +0x36 bit 0x20 is set only for a source race-state-dependent section.
  // Do not infer it from a visual theme or bake it across an entire course.
  const flags36 = sample.sourceFlags36 ?? 0;
  if (flags36 & 0x20) return 10;
  const lane = roadLaneClass(sample, laneIndex);
  const flags37 = sample.roadFlags ?? 0;
  if (flags37 !== 0 && !(flags37 & 0x40)) {
    if (flags37 & 0x18) return [4, 4, 5][lane];
    if (flags37 & 0x20) return 6;
  }
  return [1, 2, 3][lane];
}

// 0x43c170: build one complete texture quad per 250-unit lane per
// adjacent source-node interval. Source endpoints use ceil RLAN bounds
// (+0xd8/+0xdc), while physics edges use fractional +0xe0/+0xe4.
// `current` is the node whose flags/material 0x43c170 reads. 0x444630
// writes its +0xd8/+0xdc ceil bounds into BOTH projected endpoints when
// the farther node changes widths/center; far world X/depth still comes
// from that farther node. Reusing its lane ceil instead drops a full lane
// on width transitions. Four-pixel end expansion is
// screen space and must be applied after projection, not to world units.
export function roadLaneSegments(current, previous = current) {
  if(current.bridgeSection){
    const r=current.bridgeSection,far=previous.bridgeSection??r,segments=[];
    for(const side of [-1,1]){
      const count=side<0?r.leftLanes:r.rightLanes;
      const lo=side<0?-r.halfWidth:r.median,hi=side<0?-r.median:r.halfWidth;
      const farLo=side<0?-far.halfWidth:far.median,farHi=side<0?-far.median:far.halfWidth;
      for(let i=0;i<count;i++)segments.push({laneIndex:segments.length,celId:2,
        currentLeft:lo+(hi-lo)*i/count,currentRight:lo+(hi-lo)*(i+1)/count,
        previousLeft:farLo+(farHi-farLo)*i/count,previousRight:farLo+(farHi-farLo)*(i+1)/count,
        expandLeftPixels:i===0?2:0,expandRightPixels:i===count-1?2:0});
    }
    return segments;
  }
  const width = sample => ({
    left: sample.leftRaw ?? sample.widths?.[0] ?? 0,
    right: sample.rightRaw ?? sample.widths?.[1] ?? 0,
    center: sample.center ?? sample.laneCenter ?? 0,
  });
  const a = width(current);
  const leftCeil = Math.trunc((a.left + 255) / 256);
  const rightCeil = Math.trunc((a.right + 255) / 256);
  const count = leftCeil + rightCeil;
  return Array.from({ length: Math.max(0, count) }, (_, laneIndex) => ({
    laneIndex, celId: pickRoadMaterial(current, laneIndex),
    currentLeft: a.center + (laneIndex - leftCeil) * 250,
    currentRight: a.center + (laneIndex + 1 - leftCeil) * 250,
    previousLeft: a.center + (laneIndex - leftCeil) * 250,
    previousRight: a.center + (laneIndex + 1 - leftCeil) * 250,
    expandLeftPixels: laneIndex === 0 ? 4 : 0,
    expandRightPixels: laneIndex === count - 1 ? 4 : 0,
  }));
}
