//454890 header+1f/+20 are consumed by41d500, which keeps the larger
//current/next inward band count before calling41c390. A count of4 means
//three finite LIHR bands plus the separate41d620 middle connection.
export function sourceInwardTerrainBands(node){
  const header=node.header;
  let next=node.next?.sample.inwardTerrainBands??3;
  if(header?.transition===4){
    // Last merge header: both RNOD successors reach the common node.
    //41d500 tests the primary successor for self, so the fallback is3/0.
    next=node.branch===0?3:0;
  }else if(header?.transition===5&&header.topology&&
    node.index===header.topology.starts[node.branch]+81){
    //454c80 retires the unselected branch by making its successor self.
    //The common renderer header after the81 window has no LIHR counts.
    next=node.branch===header.selected?3:0;
  }
  return Math.max(node.sample.inwardTerrainBands??3,next);
}

//41d620 takes only the *last* original LIHR control point from each road;
//it never projects an invented midpoint or extends either side to screen.
//443990(...,false) accepts the quad if its primary edge is not wholly
//right of the viewport and its secondary edge is not wholly left of it.
export function sourceDualTerrainBridge(primary,secondary,{sx,sy,width}){
  if(primary.sample.roadKind!==4||!primary.next||!secondary.next||
    sourceInwardTerrainBands(primary)<=3)return null;
  const points=[primary.next.terrain[1]?.[3],secondary.next.terrain[0]?.[3],
    secondary.terrain[0]?.[3],primary.terrain[1]?.[3]];
  if(points.some(p=>!p))return null;
  const fixed=points.map(p=>[Math.round(p.x/sx*65536)|0,Math.round(p.y/sy*65536)|0]);
  const screen=Math.round(width/sx)*65536;
  if((fixed[0][0]>=screen&&fixed[3][0]>=screen)||(fixed[1][0]<1&&fixed[2][0]<1))return null;
  return {corners:points.map(p=>[p.x,p.y]),side:1,variant:2,depth:primary.depth};
}
