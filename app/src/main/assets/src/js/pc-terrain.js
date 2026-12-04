// 41d6d0 has its own near-ground X projection. Using443940 for LIHR
// loses the sign-overflow guard when the other fork is far off screen.
// The original saturates that point off screen instead of wrapping it
// across the road. Preserve the source's signed32 products and gates.
export function sourceTerrainProjectionX(relativeX,scale,logicalWidth=320){
  const x=relativeX|0,product=Math.imul(x,scale),center=(logicalWidth&~1)*0x8000;
  const projected=(product+center)|0;
  if(scale<0x10000)return projected;
  if(x<0)return product<0?projected:-0x40000000;
  return projected<0?0x40000000:projected;
}

// ROADRASH.EXE 444630 / 41d6d0: the occlusion boundary is the
// cross-section's lowest visible ground, not always the asphalt center.
export function terrainClipY(node){
  const {sample,terrain,y}=node;
  if(sample.roadKind===4)return Math.max(y,...terrain.flatMap(side=>side.map(point=>point.y)));
  if([1,2,3].includes(sample.roadKind)){
    const below=[0,1].filter(side=>sample.edgeShape?.[side*3+2]<0);
    if(below.length)return Math.max(...below.map(side=>terrain[side].at(-1).y));
  }
  return y;
}

// 41c390 checks LIHR bands before issuing a CCB. A finite, non-degenerate
// quad can still face away from the camera or lie across the other road.
// Keep the original signed products of 16.16 differences shifted by12.
export function terrainBandVisible(farStart,farEnd,nearEnd,nearStart,side,{sx,sy,width,clipBottom}){
  const fixed=p=>({x:Math.round(p.x/sx*65536)|0,y:Math.round(p.y/sy*65536)|0});
  const f=fixed(farStart),q=fixed(farEnd),p=fixed(nearEnd),n=fixed(nearStart),screen=320*65536;
  if(side?(f.x>screen&&n.x>screen)||(q.x<0&&p.x<0):
    (f.x<0&&n.x<0)||(q.x>screen&&p.x>screen))return false;
  const delta=(a,b)=>(a-b)>>12,mul=Math.imul;
  const a=mul(delta(f.y,n.y),delta(p.x,n.x)),b=mul(delta(p.y,n.y),delta(f.x,n.x));
  const c=mul(delta(f.y,q.y),delta(p.x,q.x)),d=mul(delta(p.y,q.y),delta(f.x,q.x));
  if(!(side?a<b||c>d:a>b||c<d))return false;
  return [farStart,farEnd,nearEnd,nearStart].some(point=>point.y<clipBottom);
}

// 40d030 / 40dfd0 test the *unrasterized* CCB before submitting it.
// These products are signed 32-bit, after each 16.16 difference >>12.
// A floating-point triangle-area test changes the grazing-edge result.
export function sourceSlopeFaceVisible(farTop,nearTop,nearBase,farBase,side,{width,sx,sy},rising=false){
  const point=p=>({x:Math.round(p.x/sx*65536)|0,y:Math.round(p.y/sy*65536)|0});
  const f=point(farTop),n=point(nearTop),p=point(nearBase),q=point(farBase);
  const screen=320*65536;
  const delta=(a,b)=>(a-b)>>12,mul=Math.imul;
  if(rising){
    p.y=(p.y+65536)|0;q.y=(q.y+65536)|0;
    if(side?q.x<p.x:p.x<q.x)return side?q.x<screen:q.x>0;
    const a=mul(delta(p.x,n.x),delta(f.y,n.y)),b=mul(delta(p.y,n.y),delta(f.x,n.x));
    const c=mul(delta(p.x,q.x),delta(f.y,q.y)),d=mul(delta(p.y,q.y),delta(f.x,q.x));
    return side?a>b||c<d:a<b||c>d;
  }
  f.y=(f.y-0x6000)|0;n.y=(n.y-0x6000)|0;
  if(side?n.x<f.x:f.x<n.x)return side?n.x<screen:n.x>0;
  const a=mul(delta(n.y,p.y),delta(q.x,p.x)),b=mul(delta(q.y,p.y),delta(n.x,p.x));
  const c=mul(delta(q.y,f.y),delta(n.x,f.x)),d=mul(delta(n.y,f.y),delta(q.x,f.x));
  return side?a<b||c<d:a>b||c>d;
}

// Port the separate NTMR/DWDR drawing paths. Main-road back-face/crest
// rejection must never suppress these commands (43bef0). Texture order is
// the source CCB order; its U axis follows the slope's longitudinal edge.
export function slopeTerrainQuads(a,b,side,options){
  const {width,height,sx,sy,bridgeMiddleNear,bridgeMiddleFar}=options;
  if(![1,2,3].includes(a.sample.roadKind))return [];
  const near=a.terrain[side],far=b.terrain[side];
  if(near.length<3)return [];
  const nearStart=near[1],nearEnd=near[2];
  const farStart=far[1]??far[0],farEnd=far[2]??far.at(-1);
  const positive=a.sample.edgeShape[side*3+2]>0,sign=side?1:-1;
  const quads=[];
  const push=(kind,points,variant)=>quads.push({kind,corners:points.map(p=>[p.x,p.y]),variant});
  if(positive){
    // 40dfd0 has a sixty-unit near limit and expands the shared slope
    // edge by one original pixel. A LIHR neighbor contributes its first
    // band rather than indexing an unrelated third point.
    if(a.depth<61)return quads;
    const topFar=b.sample.roadKind===4?farStart:farEnd;
    const bridgePair=a.sample.roadKind===3&&b.sample.roadKind===3&&bridgeMiddleNear&&bridgeMiddleFar;
    const baseFar=bridgePair?bridgeMiddleFar:b.sample.roadKind===4?far[0]:farStart;
    const baseNear=bridgePair?bridgeMiddleNear:nearStart;
    if(sourceSlopeFaceVisible(topFar,nearEnd,baseNear,baseFar,side,options,true))push('slope',[
      topFar,{x:nearEnd.x+sign*sx,y:nearEnd.y},
      {x:baseNear.x+sign*sx,y:baseNear.y+sy},{x:baseFar.x,y:baseFar.y+sy},
    ],0);
    // 40dfd0 uses four lane widths per repeated outer ground tile.
    // Its visibility test is independent of the road's y ordering.
    if(topFar.y<nearEnd.y&&nearEnd.y>0){
      const nearStep=sign*a.scale*1000*sx,farStep=sign*b.scale*1000*sx;
      let p=nearEnd,q=topFar;
      if(nearStep===0&&farStep===0)return quads;
      for(let tile=0;tile<1024&&(side?p.x<width||q.x<width:p.x>0||q.x>0);tile++){
        const nextP={x:p.x+nearStep,y:p.y},nextQ={x:q.x+farStep,y:q.y};
        push('outer-ground',[q,nextQ,nextP,p],1);p=nextP;q=nextQ;
      }
    }
  }else{
    // 40d030 slightly overlaps the shoulder at the top of a drop.
    if(sourceSlopeFaceVisible(farStart,nearStart,nearEnd,farEnd,side,options))push('slope',[
      {x:farStart.x,y:farStart.y-3/8*sy},{x:nearStart.x,y:nearStart.y-3/8*sy},
      nearEnd,farEnd,
    ],0);
    // 40d030 -> 441870 selects GLOBAL CEL16 for the flat sea, not
    // FAM root1's positive-height plateau. Extend beyond the viewport
    // by at least 256 source pixels, exactly as the right-hand branch.
    if(farEnd.y<height&&(side?nearEnd.x<width||farEnd.x<width:nearEnd.x<0&&farEnd.x<0)){
      const edge=side?width:0;
      const extend=p=>({x:side?Math.max(edge,p.x+256*sx):Math.min(edge,p.x-256*sx),y:p.y});
      push('sea',[nearEnd,extend(nearEnd),extend(farEnd),farEnd]);
    }
    if(a.sample.roadKind===3&&bridgeMiddleNear&&bridgeMiddleFar&&
      (side?bridgeMiddleNear.x<bridgeMiddleFar.x:bridgeMiddleNear.x>=bridgeMiddleFar.x)){
      push('slope',[bridgeMiddleFar,bridgeMiddleNear,nearStart,farStart],0);
    }
  }
  return quads;
}
