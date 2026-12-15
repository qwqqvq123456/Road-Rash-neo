// Street-visible Central Park edge: a walking path, planted verge and staggered
// canopy. Keep this on the mapped park side; do not fill city blocks with grass.
const treeNames=['plane-tree','honeylocust','zelkova'];
const noise=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};

export function installBrooklynParkBands(data){
  const unit=256/data.metresPerSample;
  for(let s=data.loop.brooklyn[0];s<data.bridges[1].firstSample;s++){
    const p=data.route[s],a=data.route[s-1],b=data.route[s+1],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const ux=(b[0]-a[0])/length,uz=(b[1]-a[1])/length,bands=[[],[]];
    for(const polygon of data.parks){
      const intersections=[];
      for(let i=0;i<polygon.length;i++){
        const a=polygon[i],b=polygon[(i+1)%polygon.length];
        const A=(a[0]-p[0])*ux+(a[1]-p[1])*uz,B=(b[0]-p[0])*ux+(b[1]-p[1])*uz;
        if((A<=0)===(B<=0)||Math.abs(A-B)<1e-8)continue;
        const t=-A/(B-A),x=a[0]+(b[0]-a[0])*t-p[0],z=a[1]+(b[1]-a[1])*t-p[1];
        intersections.push((x*uz-z*ux)*unit);
      }
      intersections.sort((a,b)=>a-b);
      for(let i=0;i+1<intersections.length;i+=2){
        const left=intersections[i],right=intersections[i+1];
        if(left< -930&&right<0&&right> -9000)bands[0].push([Math.max(930,-right),Math.min(10500,-left)]);
        if(right>930&&left>0&&left<9000)bands[1].push([Math.max(930,left),Math.min(10500,right)]);
      }
    }
    for(const side of [0,1])if(bands[side].length)data.nativeDisplay.parkBands[s*2+side]=bands[side];
  }
  return data;
}

// The L'OR Porch plot anchors the park on the right of the northbound
// Sixth Avenue return. Keep the two paths and the central entrance clear.
function bryantFrontage(data){
  const porch=data.nativeBuildings?.find(b=>b.osmId===702073749);
  if(!porch)return null;
  const anchor=Math.round(porch.footprint[0].progress/256);
  return {first:anchor-9,last:anchor+21,entry:anchor+5};
}

export function parkLandscapeActors(data,kit){
  const end=data.parkApproach.legs[1].end-5,route=data.routeSet.variants[0],actors=[];
  const add=(name,s,x,mirror=false)=>{
    const art=kit.props[name];if(!art)return;
    actors.push({...art,id:'park-landscape-'+name+'-'+s,kind:'authored-street-object',
      progress:Math.round(s*256),lateral:Math.round(x*256),height:20*256,roadRoute:route,mirror});
  };
  const crossing=s=>data.parkApproach.crossings.some(n=>Math.abs(s-n)<3);
  for(let s=61,n=0;s<end;s+=6.1,n++){
    if(crossing(s))continue;
    // Three irregular depths leave openings to the lawns and path.
    for(let layer=0;layer<3;layer++){
      const at=s+noise(n*9+layer)*3.3;
      const x=-1180-layer*1450-noise(n*5+layer)*900;
      if(layer===0&&n%4===0)continue;
      add(treeNames[(n+layer)%3],at,x,noise(n+layer)>.5);
    }
    if(n%4===1){
      add('bench-guest-'+n%3,s,-1155,true);
      add('potted-grass',s+1.6,-1000);
    }
    if(n%9===2)add('potted-yew',s+.8,-1350);
  }
  // Cadman Plaza West faces the memorial lawn. Preserve the opening
  // on its cross axis and the break at Tillary Street.
  for(let s=2412;s<2505;s+=3.35){
    if(Math.abs(s-2452)<5||Math.abs(s-2489)<3.5)continue;
    add(treeNames[Math.floor(s)%3],s,-955-noise(s)*140,s%2<1);
    add(treeNames[Math.floor(s+1)%3],s+.94,-1840-noise(s+2)*680);
  }
  // Keep the steps and portico visible across the open Court Street plaza.
  for(let s=2533;s<2576;s+=3.8){
    add(treeNames[Math.floor(s)%3],s,-2430-noise(s)*570);
    if(s<2560)add(treeNames[Math.floor(s+2)%3],s+.6,-1120-noise(s)*140,true);
  }
  for(let s=data.loop.brooklyn[0]+3;s<data.bridges[1].firstSample-10;s+=7){
    for(const side of [0,1])for(const [from,to] of data.nativeDisplay.parkBands[s*2+side]??[]){
      const left=Math.max(930,from),right=Math.min(10500,to);
      if(right-left<300)continue;
      for(let i=0;i<2;i++)add(treeNames[(s+i)%3],s+i*1.3,(side?1:-1)*(left+70+(right-left-150)*noise(s+i)));
    }
  }
  const bryant=bryantFrontage(data);
  if(bryant){
    for(let n=0;n<11;n++){
      const s=bryant.first+1+n*2.66;
      if(Math.abs(s-bryant.entry)>1.8){
        add(treeNames[n%3],s,1090+noise(n)*115,n%2===0);
        if(n%3===1)add('bench-guest-'+n%3,s+.6,923);
      }
      add(treeNames[(n+2)%3],s+.35,2440+noise(n+13)*340,n%2===1);
      add(treeNames[(n+1)%3],s+.68,4300+noise(n+4)*480);
    }
  }
  return actors;
}

export function drawParkLandscape(scene,data,emit,grass,walk){
  if(!data?.parkApproach||!grass)return;
  const end=data.parkApproach.legs[1].end-5;
  const near=Math.max(51,Math.floor(scene.cameraProgress/256)),far=Math.min(end,near+70);
  if(near>=2412-45&&near<2505){
    for(let s=Math.max(2412,near);s<Math.min(2505,near+45);s++){
      if(Math.abs(s-2489)<3)continue;
      for(const [a,b,path] of [[655,773,true],[773,1480,false],[1480,1720,true],[1720,2980,false],[2980,6500,false]]){
        const quad=[[s+1,-a],[s+1,-b],[s,-b],[s,-a]];
        const pts=quad.map(([z,x])=>scene.architecture(z*256,x*256,20*256,data.routeSet.variants[0]));
        const paved=path||Math.abs(s-2452)<1.6;
        if(pts.every(Boolean))emit(pts,paved?[.89,.86,.82,1]:[.65,.89,.64,1],
          paved?walk?.texture:grass.texture,quad.map(([z,x])=>[x/640,z/4]));
      }
    }
  }
  if(near>=2533-45&&near<2578){
    for(let s=Math.max(2533,near);s<Math.min(2578,near+45);s++){
      for(const [a,b] of [[742,2250],[2250,5300]]){
        const quad=[[s+1,-a],[s+1,-b],[s,-b],[s,-a]];
        const pts=quad.map(([z,x])=>scene.architecture(z*256,x*256,20*256,data.routeSet.variants[0]));
        const lawn=a===2250&&s<2575&&s%12>1;
        if(pts.every(Boolean))emit(pts,lawn?[.65,.87,.64,1]:[.96,.9,.82,1],
          lawn?grass.texture:walk?.texture,quad.map(([z,x])=>[x/640,z/4]));
      }
    }
  }
  if(near>=end){
    const bryant=data.bryantFrontage??=bryantFrontage(data);
    if(!bryant||near>bryant.last||near+52<bryant.first)return;
    const edges=[807,1320,1530,2890,3250,7100];
    for(let s=Math.max(near,bryant.first);s<bryant.last;s++){
      for(let j=0;j<edges.length-1;j++){
        const left=edges[j],right=edges[j+1];
        const strip=[[s+1,left],[s+1,right],[s,right],[s,left]];
        const pts=strip.map(([z,x])=>scene.architecture(z*256,x*256,20*256,data.routeSet.variants[0]));
        if(!pts.every(Boolean))continue;
        const path=j===1||j===3||Math.abs(s+.5-bryant.entry)<1.1;
        emit(pts,path?[.88,.83,.74,1]:[.64,.89,.63,1],path?walk?.texture:grass.texture,
          strip.map(([z,x])=>[x/650,z/4]));
      }
    }
    return;
  }
  const route=data.routeSet.variants[0];
  // Use the same one-station strips as the roadway so each slope and crest
  // sorts against the corresponding sidewalk, including the far street rows.
  const routePoint=(s,x,height)=>scene.architecture(s*256,x*256,height*256,route);
  const edgeRow=s=>{
    const drift=115*Math.sin(s*.036)+55*Math.cos(s*.071);
    return [-930,-1080+drift*.15,-1260+drift*.15,-2900+drift,-3150+drift,-8600]
      .map(x=>({point:routePoint(s,x,20),uv:[x/620,s/4]}));
  };
  let next=edgeRow(near);
  for(let s=near;s<far;s++){
    const start=next;
    next=edgeRow(s+1);
    if(data.parkApproach.crossings.some(n=>s<n+2&&s+1>n-2))continue;
    for(let i=0;i<5;i++){
      const corners=[next[i],next[i+1],start[i+1],start[i]];
      if(!corners.every(c=>c.point))continue;
      const path=i===1||i===3;
      emit(corners.map(c=>c.point),path?[.74,.70,.59,1]:[.70,.90,.65,1],
        path?walk?.texture:grass.texture,corners.map(c=>c.uv));
    }
    if(s%9<3){
      const height=24+noise(s-s%9)*7;
      const bed=[[s+1,-1420],[s+1,-1850],[s,-1850],[s,-1420]];
      const points=bed.map(([station,x])=>routePoint(station,x,height));
      if(points.every(Boolean))emit(points,[.42,.65,.42,1],grass.texture,bed.map(([station,x])=>[x/620,station/4]));
    }
  }
}
