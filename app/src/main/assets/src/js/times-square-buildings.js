// Footprints have already been projected into race coordinates. Interpolate in
// the archived street frontage so moving the starting line also moves the towers.
const mix=(a,b,t)=>({
  progress:a.progress+(b.progress-a.progress)*t,
  lateral:a.lateral+(b.lateral-a.lateral)*t,
});
const length=(a,b)=>Math.hypot(b.lateral-a.lateral,b.progress-a.progress);

function tier(building,id,footprint,bottom,top,materials) {
  return {...building,id,footprint,baseHeight:building.baseHeight+bottom,height:top-bottom,
    plotSide:0,skyline:true,wallBands:{},wallMaterials:materials,
    wallGroups:footprint.map((_,i)=>i)};
}

function marquis(building,metresPerSample) {
  const p=building.footprint;
  // Turn the single LED canvas around both street corners. The UV interval
  // follows arc length on the actual wall, including the two short returns.
  const corner=(prev,c,next)=>{
    const a=mix(c,prev,192/length(c,prev)),b=mix(c,next,192/length(c,next));
    return Array.from({length:7},(_,i)=>{
      const t=i/6;return mix(mix(a,c,t),mix(c,b,t),t);
    });
  };
  const northBend=corner(p[8],p[9],p[0]),southBend=corner(p[9],p[0],p[1]);
  const bendToBend=[...northBend,...southBend];
  const centerLength=bendToBend.slice(1).reduce((sum,b,i)=>sum+length(bendToBend[i],b),0);
  // Vornado gives 330 linear feet for the complete LED canvas. Fit the two
  // returns into the side streets without widening Broadway's mapped frontage.
  const returnLength=(330*.3048*256/metresPerSample-centerLength)/2;
  const northEdge=mix(northBend[0],p[8],returnLength/length(northBend[0],p[8]));
  const southEdge=mix(southBend.at(-1),p[1],returnLength/length(southBend.at(-1),p[1]));
  const face=[northEdge,...bendToBend,southEdge];
  const footprint=[...face,...p.slice(1,9)];
  const distances=face.slice(1).map((b,i)=>length(face[i],b));
  const total=distances.reduce((a,b)=>a+b,0);
  const casing='one-times-frame';
  const shell=footprint.map((_,i)=>i<distances.length?casing:building.wallMaterials[i-distances.length]);
  const podium=tier(building,building.id,footprint,0,1440,shell);
  podium.plotSide=building.plotSide;
  podium.skyline=false;
  let offset=0;
  distances.forEach((d,i)=>{
    const interval=[offset/total,(offset+d)/total];
    const flat=i===northBend.length;
    podium.wallBands[i]=[
      flat?{bottom:0,top:280,opening:true}:{bottom:0,top:280,material:'marriott-46th'},
      {bottom:300,top:405,material:'marriott-lower-screen',photoSpan:interval},
      {bottom:428,top:1408,material:'marriott-screen',photoSpan:interval},
    ];
    offset+=d;
  });
  podium.wallBands[footprint.length-1]=[{bottom:0,top:780,material:'marriott-46th'}];
  // Local u runs from W 46th to W 45th. Depth goes from Broadway
  // towards the rear of the block. Two guestroom wings enclose the atrium.
  const depth=(u,v)=>mix(mix(p[9],p[0],u),mix(p[8],p[1],u),v);
  const box=(start,end,front,back)=>[depth(start,front),depth(end,front),depth(end,back),depth(start,back)];
  const wing=(id,start,end)=>{
    const ring=box(start,end,.11,.89);
    return {...tier(building,id,ring,1440,6840,ring.map(()=>'marquis-room-bays')),
      facadeRepeat:{bay:1150,rows:8.2}};
  };
  const center=box(.43,.57,.28,.81);
  const core=tier(building,'marquis-atrium',center,1440,6750,center.map(()=>'skywalk-service'));
  const roof=[0,1,2,3,4,5,6,7,8,9,10,11].map(i=>{
    const angle=i*Math.PI/6;
    return depth(.5+Math.cos(angle)*.185,.59+Math.sin(angle)*.19);
  });
  const a=northBend.at(-1),b=southBend[0];
  const street=(u,recess)=>{
    const point=mix(a,b,u);
    return {progress:point.progress-(b.lateral-a.lateral)*recess/length(a,b),
      lateral:point.lateral+(b.progress-a.progress)*recess/length(a,b)};
  };
  const shops=[];
  // Recesses use the two reveals and rear glazing as actual separate planes.
  // The joining piers and warm soffit strips stay at the sidewalk line.
  for(const [i,[start,end,depth,skin]] of [
    [0,.19,35,'denim'],[.19,.36,58,'window'],[.36,.51,112,'lobby'],
    [.51,.69,40,'denim'],[.69,.83,100,'lobby'],[.83,1,42,'window']
  ].entries()){
    const edge=start+.003,stop=end-.003;
    const plan=[street(edge,0),street(edge,depth),street(stop,depth),street(stop,0)];
    const bay=tier(building,'marquis-bay-'+i,plan,0,280,['skywalk-steel','marquis-'+skin,'skywalk-steel',casing]);
    bay.skyline=false;
    bay.wallBands[3]=[{opening:true,bottom:0,top:280}];
    bay.detailFaces=[];
    const lid=(u0,u1,d0,d1,height,color)=>{
      const ring=[street(u0,d0),street(u1,d0),street(u1,d1),street(u0,d1)];
      bay.detailFaces.push({vertices:ring.map(p=>({...p,height})),color});
    };
    lid(edge,stop,0,depth,280,[.19,.16,.13,1]);
    lid(edge,stop,0,depth,1,[.38,.36,.33,1]);
    lid(edge+.003,stop-.003,depth*.32,depth*.32+6,278,[1,.83,.57,1]);
    shops.push(bay);
    const pier=[street(start,0),street(edge,-2),street(edge,depth),street(start,depth)];
    shops.push({...tier(building,'marquis-mullion-'+i,pier,0,280,pier.map(()=>'skywalk-steel')),skyline:false});
  }
  return [podium,...shops,wing('marquis-46th-wing',.015,.435),wing('marquis-45th-wing',.565,.985),core,
    tier(building,'marquis-rooftop',roof,6750,7000,roof.map(()=>'skywalk-side'))];
}

function tsx(building) {
  const podium={...building,height:1830,wallBands:{...building.wallBands,
    2:building.wallBands[2].filter(b=>b.bottom<1830)}};
  const p=building.footprint;
  // The street-level theatre and the LED corner share their original
  // footprint. The hotel's glazed slab rises behind the display structure.
  const north=mix(p[1],p[7],.19),south=mix(p[3],p[4],.12);
  const ring=[north,mix(p[2],north,.13),south,mix(p[5],p[6],.16),mix(p[7],p[6],.12)];
  const tower=tier(building,'tsx-hotel',ring,1830,7092,ring.map(()=>'tsx-hotel-windows'));
  tower.facadeRepeat={bay:1100,rows:7.6};
  // Project the W 47th entrance canopy and double-faced blade off its own
  // wall. Face 1 runs along the theatre entrance in the archived footprint.
  const a=p[1],b=p[2],width=length(a,b);
  let dx=(b.progress-a.progress)/width,dz=(a.lateral-b.lateral)/width;
  const inside=p[4];
  if(dx*(inside.lateral-a.lateral)+dz*(inside.progress-a.progress)>0){dx=-dx;dz=-dz;}
  const at=(u,projection)=>{
    const point=mix(a,b,u);
    return {progress:point.progress+dz*projection,lateral:point.lateral+dx*projection};
  };
  const canopy=[at(.12,0),at(.94,0),at(.94,104),at(.12,104)];
  const blade=[at(.17,3),at(.19,3),at(.19,92),at(.17,92)];
  const entrance=tier(building,'palace-entrance',canopy,185,242,['one-times-frame','one-times-frame','palace-canopy','one-times-frame']);
  entrance.detailFaces=[{vertices:canopy.map(p=>({...p,height:0})),color:[.39,.28,.17,1]}];
  const lightStrip=(u0,u1,d0,d1)=>{
    const points=[at(u0,d0),at(u1,d0),at(u1,d1),at(u0,d1)];
    entrance.detailFaces.push({vertices:points.map(p=>({...p,height:-1})),color:[1,.81,.47,1]});
  };
  for(const projection of [12,52,92])lightStrip(.125,.935,projection,projection+4);
  for(let i=0;i<=8;i++)lightStrip(.13+i*.099,.135+i*.099,9,97);
  openPalaceStage(podium);
  return [podium,tower,entrance,
    tier(building,'palace-blade',blade,244,1050,['one-times-frame','palace-blade','one-times-frame','palace-blade'])];
}

function wallFace(building, index) {
  const ring=building.footprint;
  const area=ring.reduce((sum,a,i)=>{
    const b=ring[(i+1)%ring.length];
    return sum+a.lateral*b.progress-b.lateral*a.progress;
  },0);
  const a=ring[index],b=ring[(index+1)%ring.length],span=length(a,b),sign=Math.sign(area);
  return (t,depth,height)=>{
    const point=mix(a,b,t);
    return {progress:point.progress-sign*(b.lateral-a.lateral)*depth/span,
      lateral:point.lateral+sign*(b.progress-a.progress)*depth/span,height};
  };
}

export function squareStreetfront(building) {
  if(building.id==='return-266034080'){
    const wallBands=Object.fromEntries(Object.entries(building.wallBands??{}).map(([edge,bands])=>[edge,bands.map(band=>
      band.material==='3-times-reuters'?{...band,material:'return-reuters-glass'}:band)]));
    return {...building,wallBands};
  }
  const police=building.id==='return-258646143';
  const paramount=building.id==='return-266149373'||building.id==='266149373';
  if(!police&&!paramount)return building;
  const ink=[.17,.21,.23,1],stone=[.67,.64,.57,1],trim=[.36,.36,.34,1],blue=[.16,.27,.35,1];
  const wallBands={...building.wallBands},detailFaces=[];
  const atEdge=(edge,design)=>{
    const at=wallFace(building,edge);
    const face=(points,color)=>detailFaces.push({vertices:points.map(p=>at(...p)),color});
    const strip=(a,b,low,top,depth,color)=>face([[a,depth,low],[b,depth,low],[b,depth,top],[a,depth,top]],color);
    const slab=(a,b,low,top,depth,color)=>{
      strip(a,b,low,top,depth,color);
      face([[a,1,top],[a,depth,top],[b,depth,top],[b,1,top]],stone);
      face([[a,1,low],[a,depth,low],[b,depth,low],[b,1,low]],trim);
      face([[a,1,low],[a,depth,low],[a,depth,top],[a,1,top]],trim);
      face([[b,1,low],[b,depth,low],[b,depth,top],[b,1,top]],trim);
    };
    design(strip,slab);
  };
  if(police){
    for(const edge of [0,1,2,3])atEdge(edge,(strip,slab)=>{
      strip(0,1,9,168,2,edge%2?stone:[.40,.44,.47,1]);
      slab(0,1,214,237,16,ink);
      slab(0,1,12,31,9,trim);
      const bays=edge%2?3:6;
      for(let i=0;i<bays;i++){
        const a=(i+.12)/bays,b=(i+.91)/bays;
        strip(a,b,37,157,4,blue);
        strip(a+.012,b-.01,61,146,5,i%2?[.31,.43,.49,1]:[.23,.34,.40,1]);
        strip(a,b,71,77,6,trim);
        slab(a,a+.012,33,163,9,stone);
      }
      if(edge===1||edge===2)wallBands[edge]=[{bottom:170,top:207,span:[.08,.92],material:'return-nypd-sign'}];
    });
    detailFaces.push({vertices:building.footprint.map(p=>({...p,height:237})),color:[.31,.34,.35,1]});
    return {...building,wallBands,detailFaces};
  }
  wallBands[2]=[{bottom:0,top:1166,material:'return-paramount-broadway'}];
  wallBands[3]=[{bottom:0,top:1166,material:'return-paramount-side'}];
  for(const [edge,bays] of [[2,10],[3,7]])atEdge(edge,(strip,slab)=>{
    for(let i=0;i<bays;i++){
      const l=i/bays,r=(i+1)/bays;
      for(const y of [189,440,699,958,1158])slab(l,r,y,y+12,13,stone);
      slab(l,l+.012,21,1160,12,stone);
    }
    if(edge===2){
      slab(.07,.36,119,149,65,ink);
      slab(.08,.35,146,158,59,[.73,.52,.21,1]);
      for(let i=0;i<13;i++){
        const t=.083+i*.0205;
        strip(t,t+.006,124,129,66,[.96,.78,.40,1]);
      }
    }
  });
  return {...building,wallBands,detailFaces};
}

export function returnFacadeMaterials(renderer){
  const make=(width,height,paint)=>{
    const c=document.createElement('canvas');c.width=width;c.height=height;
    paint(c.getContext('2d'));
    const texture=renderer.texture(c);renderer.setTextureDetail(texture,0,true);
    return {texture,width,height,indexed:false};
  };
  const facade=(bays,glazed=false)=>make(1200,600,g=>{
    const fill=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};
    fill(0,0,1200,600,glazed?'#273f4e':'#a59c88');
    const width=1200/bays;
    const floors=glazed?10:5,storey=600/floors;
    for(let i=0;i<bays;i++){
      const x=i*width,pier=glazed?.06:.12;
      fill(x,0,width*pier,600,glazed?'#8c9ba0':'#c3b59b');
      fill(x+width*pier,0,3,600,'#383936');
      for(let row=0;row<floors;row++){
        const y=row*storey,glass=g.createLinearGradient(x,y,x+width,y+storey);
        glass.addColorStop(0,glazed?'#3b5365':'#242c30');
        glass.addColorStop(.55,(i+row)%4===0?'#596c71':'#344957');
        glass.addColorStop(1,'#1c262e');
        fill(x+width*.16,y+storey*.13,width*.72,storey*.69,glass);
        fill(x+width*.50,y+storey*.12,glazed?2:5,storey*.73,'#828279');
        fill(x+width*.16,y+storey*.49,width*.72,3,'#727774');
        fill(x,y+storey*.87,width,5,glazed?'#8f9b9d':'#c4b9a0');
        fill(x,y+storey*.91,width,3,'#53514c');
        if(!glazed&&row===4){
          fill(x+width*.21,y+storey*.53,width*.22,3,'#c9a47c');
          fill(x+width*.61,y+storey*.32,width*.15,18,i%2?'#765744':'#8b846d');
        }
      }
    }
    if(bays===10&&!glazed){
      fill(96,506,293,23,'#302720');
      g.fillStyle='#f5d58d';g.font='bold 17px Arial';g.textAlign='center';
      g.fillText('HARD ROCK CAFE',242,523);
    }
  });
  return {
    'return-paramount-broadway':facade(10),'return-paramount-side':facade(7),'return-reuters-glass':facade(12,true),
    'return-nypd-sign':make(512,86,g=>{
      g.fillStyle='#152c4a';g.fillRect(0,0,512,86);
      g.fillStyle='#e8e8de';g.textBaseline='middle';
      g.font='bold 44px Arial';g.fillText('LIC PD',29,44,150);
      g.font='bold 18px Arial';g.fillText('TIMES SQUARE',195,30);
      g.fillText('SUBSTATION',195,55);
    }),
  };
}

function openPalaceStage(podium) {
  const panel=podium.wallBands[2][0];
  const l=.27,r=.70,bottom=366,top=782;
  const [u0,u1]=panel.photoSpan;
  const cut=(a,b,low,high)=>({...panel,span:[a,b],bottom:low,top:high,
    photoSpan:[u0+(u1-u0)*a,u0+(u1-u0)*b],
    photoHeightSpan:[(panel.top-high)/(panel.top-panel.bottom),(panel.top-low)/(panel.top-panel.bottom)]});
  podium.wallBands[2]=[
    cut(0,l,panel.bottom,panel.top),cut(r,1,panel.bottom,panel.top),
    cut(l,r,panel.bottom,bottom),cut(l,r,top,panel.top),{span:[l,r],bottom,top,opening:true},
  ];
  const at=wallFace(podium,2),faces=[];
  const add=(coordinates,color)=>faces.push({vertices:coordinates.map(p=>at(...p)),color});
  // Recess, canopy and cantilever are separate surfaces with their own depth.
  const rear=-207,edge=112,ink=[.085,.103,.139,1],steel=[.22,.35,.44,1];
  add([[l,rear,top],[r,rear,top],[r,rear,bottom],[l,rear,bottom]],[.115,.129,.20,1]);
  add([[l,0,top],[l,rear,top],[l,rear,bottom],[l,0,bottom]],ink);
  add([[r,rear,top],[r,0,top],[r,0,bottom],[r,rear,bottom]],ink);
  add([[l,rear,top],[r,rear,top],[r,36,top],[l,36,top]],steel);
  add([[l,rear,bottom],[r,rear,bottom],[r,edge,bottom],[l,edge,bottom]],[.40,.37,.37,1]);
  add([[l,edge,bottom],[r,edge,bottom],[r,edge,bottom-41],[l,edge,bottom-41]],[.10,.13,.18,1]);
  add([[l,0,bottom-41],[r,0,bottom-41],[r,edge,bottom-41],[l,edge,bottom-41]],ink);
  // Alternating light strips read like a deep theatre aperture at racing distance.
  for(let i=0;i<9;i++){
    const u=l+.032+i*.043;
    const color=i%3===0?[.91,.27,.70,1]:[.22,.62,.90,1];
    add([[u,rear+3,top-59],[u+.012,rear+3,top-59],[u+.012,rear+3,bottom+61],[u,rear+3,bottom+61]],color);
    add([[u,-42,top-3],[u+.014,-42,top-3],[u+.014,12,top-3],[u,12,top-3]],[.93,.77,.57,1]);
  }
  add([[l,edge+1,bottom-10],[r,edge+1,bottom-10],[r,edge+1,bottom-19],[l,edge+1,bottom-19]],[.28,.67,.90,1]);
  podium.detailFaces=faces;
}

function bertelsmann(building) {
  const p=building.footprint;
  const center=p.reduce((c,v)=>({
    progress:c.progress+v.progress/p.length,lateral:c.lateral+v.lateral/p.length,
  }),{progress:0,lateral:0});
  const panels=building.wallBands[6].filter(b=>b.bottom===250);
  const podium=streetFrontDetails({...building,wallBands:{...building.wallBands,
    6:building.wallBands[6].filter(b=>b.bottom!==250)},broadwayDisplays:panels});
  const outline=(size,shift=0)=>p.map(v=>mix(center,v,size)).map(v=>({...v,lateral:v.lateral+shift}));
  const part=(suffix,ring,bottom,top,mat)=>{
    const block=tier(building,'bertelsmann-'+suffix,ring,bottom,top,ring.map(()=>mat));
    block.facadeRepeat={bay:590,rows:Math.max(.55,(top-bottom)/1000)};
    return block;
  };
  const upper=outline(.69,-130),crown=outline(.47,-35);
  const anchor=mix(upper[6],upper[7],.42);
  const tip=outline(.15).map(v=>({...v,progress:v.progress+anchor.progress-center.progress,
    lateral:v.lateral+anchor.lateral-center.lateral}));
  return [podium,...broadwayDisplayCabinets(podium),part('shaft',outline(.83,-160),3300,5740,'bertelsmann-blue'),
    part('setback',upper,5740,6910,'bertelsmann-blue'),
    part('crown',crown,6910,7590,'bertelsmann-pale'),
    part('spire-foot',tip,6890,7840,'bertelsmann-pale'),
    part('spire',tip.map(v=>mix(anchor,v,.43)),7840,8932,'bertelsmann-pale')];
}

export function broadwayDisplayCabinets(building){
  // Two screen cabinets project from the podium above the Disney store.
  const at=wallFace(building,6);
  const prefix=building.id.startsWith('return-')?'return-':'';
  return building.broadwayDisplays.map(({bottom,top,span:[start,end],material},i)=>{
    const a=start+.006,b=end-.006,depth=i===0?52:42;
    const ring=[at(a,depth),at(b,depth),at(b,0),at(a,0)];
    const cabinet=tier(building,prefix+'1540-screen-cabinet-'+i,ring,bottom,top,ring.map(()=>'one-times-frame'));
    cabinet.detailFaces=undefined;
    cabinet.wallBands[0]=[{bottom:9,top:top-bottom-9,span:[.008,.992],material}];
    return cabinet;
  });
}

function millerVestibule(building) {
  const detailFaces=[];
  const at=wallFace(building,1);
  const add=(corners,color)=>detailFaces.push({vertices:corners.map(p=>at(...p)),color});
  // The limestone side facing W 46th remains distinct beneath the media sleeve.
  const stone=[.73,.68,.60,1],shadow=[.43,.37,.32,1];
  for(const y of [161,325,483]){
    add([[.03,5,y],[.58,5,y],[.58,31,y],[.03,31,y]],stone);
    add([[.03,31,y],[.58,31,y],[.58,31,y-18],[.03,31,y-18]],shadow);
  }
  for(const mid of [.09,.225,.36,.495]){
    const left=mid-.044,right=mid+.044;
    add([[left,6,300],[right,6,300],[right,6,171],[left,6,171]],shadow);
    add([[left,16,288],[left+.009,16,288],[left+.009,16,174],[left,16,174]],stone);
    add([[right-.009,16,288],[right,16,288],[right,16,174],[right-.009,16,174]],stone);
    add([[left,16,288],[mid,16,310],[right,16,288],[mid,16,291]],stone);
  }
  return {...building,detailFaces};
}

function glassWalk(building) {
  const p=building.footprint,top=building.height;
  // Keep the sightline through the visitor deck. Thin metal cap rails and
  // spaced mullions stand on the existing cantilevered slab.
  const parts=[tier(building,'skywalk-top-rail',p,top-9,top,p.map(()=>'skywalk-steel'))];
  for(const side of [0,2]){
    const a=p[side],b=p[(side+1)%4];
    for(const t of [.012,.34,.66,.985]){
      const point=mix(a,b,t);
      const post=[[-4,-4],[-4,4],[4,4],[4,-4]].map(([x,z])=>({
        progress:point.progress+z,lateral:point.lateral+x}));
      parts.push(tier(building,'skywalk-post-'+side+'-'+t,post,0,top-9,post.map(()=>'skywalk-steel')));
    }
  }
  return parts;
}

// The cantilevered screens have a shallow cabinet and a deeper open service
// frame. Through the frame the rider sees the tower glazing instead of a box.
function mediaCabinet(building) {
  const [a,b,c,d]=building.footprint;
  const cabinet={...building,footprint:[a,mix(a,b,.22),mix(d,c,.22),d],detailFaces:[]};
  for(const [front,back] of [[a,b],[d,c]]){
    const at=(fraction,height)=>({...mix(front,back,fraction),height});
    const stepCount=Math.ceil(building.height/270);
    for(let n=0;n<stepCount;n++){
      const y=building.height*n/stepCount,top=building.height*(n+1)/stepCount;
      cabinet.detailFaces.push(
        {vertices:[at(.2,y),at(1,y),at(1,y+9),at(.2,y+9)],color:[.23,.27,.29,1]},
        {vertices:[at(.22,y),at(.22,y+13),at(.99,top),at(.99,top-13)],color:[.33,.37,.38,1]});
    }
  }
  return cabinet;
}

function oneTimesTower(building) {
  const bands={...building.wallBands};
  // Broadway's east face has its own measured 44 by 149 foot vertical screen.
  // The three north-facing media cassettes remain independent of this panel.
  bands[4]=[...bands[4],{material:'one-times-east',bottom:438,top:2254,span:[.045,.62]}];
  const tower={...building,wallBands:bands,roofOffsets:[-168,-152,-185,80,-248,-212]};
  const at=wallFace(tower,3),detailFaces=[];
  const add=(corners,color)=>detailFaces.push({vertices:corners.map(p=>at(...p)),color});
  // Dark glass and extruded metal mullions separate the crown from the LED.
  for(const x of [.025,.22,.41,.60,.79,.975]){
    add([[x,8,5180-x*274],[x+.007,8,5180-x*274],[x+.007,8,4854],[x,8,4854]],[.25,.42,.49,1]);
  }
  for(const y of [4877,4975,5072]){
    const end=Math.min(.99,(5180-y)/274);
    add([[.015,8,y],[end,8,y],[end,8,y-7],[.015,8,y-7]],[.23,.37,.44,1]);
  }
  return {...tower,detailFaces};
}

function streetFrontDetails(building) {
  const ring = building.footprint;
  const area = ring.reduce((sum, a, i) => {
    const b = ring[(i + 1) % ring.length];
    return sum + a.lateral * b.progress - b.lateral * a.progress;
  }, 0);
  const direction = Math.sign(area);
  const detailFaces = [...(building.detailFaces ?? [])];
  for (const [i, a] of ring.entries()) {
    const b = ring[(i + 1) % ring.length];
    const span = length(a, b);
    if (span < 32) continue;
    const at = (t, depth, height) => {
      const point = mix(a, b, t);
      return {
        progress: point.progress - direction * (b.lateral - a.lateral) * depth / span,
        lateral: point.lateral + direction * (b.progress - a.progress) * depth / span,
        height,
      };
    };
    const band = building.wallBands?.[i] ?? [];
    for (const panel of [band].flat()) {
      if (panel.opening || panel.bottom < 180 || panel.top - panel.bottom < 90 ||
        !/(?:-led|-screen|nasdaq)$/.test(panel.material)) continue;
      const [l,r] = panel.span ?? [0,1], y = panel.bottom;
      const d = 13, trim = 7;
      detailFaces.push(
        {vertices:[at(l,0,y),at(r,0,y),at(r,d,y),at(l,d,y)],color:[.09,.10,.12,1]},
        {vertices:[at(l,d,y),at(r,d,y),at(r,d,y-trim),at(l,d,y-trim)],color:[.18,.20,.23,1]},
        {vertices:[at(l,d,y-trim),at(r,d,y-trim),at(r,0,y-trim),at(l,0,y-trim)],color:[.08,.09,.10,1]});
    }
    // A slightly raised metal sill makes the shop glazing readable
    // under a bright screen. World depth provides the turning parallax.
    for (const panel of [band].flat()) {
      if (panel.bottom !== 0 || panel.top < 145 || !panel.span || panel.opening) continue;
      const [l,r] = panel.span, s = Math.min(.015, 14 / span);
      if (r - l < s * 3) continue;
      detailFaces.push(
        {vertices:[at(l+s,0,12),at(r-s,0,12),at(r-s,10,12),at(l+s,10,12)],color:[.32,.31,.29,1]},
        {vertices:[at(l+s,10,12),at(r-s,10,12),at(r-s,10,3),at(l+s,10,3)],color:[.20,.20,.19,1]});
    }
  }
  return {...building, detailFaces};
}

export function squareArchitecture(buildings,metresPerSample,paving) {
  const architecture=buildings.flatMap(building=>{
    // Keep every piece of the landmark in the same distance class. Drawing
    // just the tower or just its media can erase the recognisable silhouette.
    if(building.osmId===266170825){
      const landmark={...building,skyline:true};
      if(building.id==='one-times-square')return oneTimesTower(landmark);
      if(['1475-portrait-media','1475-middle-media','1475-top-media'].includes(building.id))
        return mediaCabinet(landmark);
      if(building.id==='1475-skywalk-glass')return glassWalk(landmark);
      return landmark;
    }
    if(building.osmId===109285745){
      if(building.id==='7-times-crown')return {...building,skyline:true,baseHeight:8732};
      const top=tier(building,'7-times-upper-curtain',building.footprint,5900,8712,
        building.footprint.map(()=>'bertelsmann-blue'));
      top.facadeRepeat={bay:830,rows:2.65};
      return [{...building,skyline:true},top];
    }
    if(building.osmId===86121620){
      if(building.id==='151-w42-upper')return {...building,skyline:true,height:6040};
      if(building.id==='151-w42-crown')return {...building,skyline:true,baseHeight:9360};
      if(building.id==='151-w42-antenna')return {...building,skyline:true,baseHeight:9900,height:3748};
      return {...building,skyline:true};
    }
    if(building.osmId===266149373){
      // The clock, spire and tall glass neighbour frame the LED tower from W 47th.
      return {...building,skyline:true};
    }
    if(building.id==='163474780')return marquis(building,metresPerSample);
    if(building.id==='266170615')return tsx(building);
    if(building.id==='137716320')return bertelsmann(building);
    if(building.id==='266170624')return millerVestibule(building);
    if(['266170839','266149362'].includes(building.id))return streetFrontDetails(building);
    return [building];
  });
  if(!paving)return architecture;
  // The daylight side of the street and the shaded return should read
  // distinctly, even where the same glass wraps a corner.
  return architecture.map(building=>building.footprint.some(p=>
    p.progress>=(paving.first-28)*256&&p.progress<=(paving.last+23)*256&&Math.abs(p.lateral)<4400)
      ?{...building,squareExposure:true}:building);
}

export function drawSquareDetails(scene,building,emit) {
  const near=scene.cameraProgress+18;
  for(const {vertices,color} of building.detailFaces){
    if(vertices.every(p=>p.progress<near))continue;
    let polygon=vertices;
    if(vertices.some(p=>p.progress<near)){
      polygon=[];
      for(const [i,a] of vertices.entries()){
        const b=vertices[(i+1)%vertices.length];
        if(a.progress>=near)polygon.push(a);
        if((a.progress>=near)!==(b.progress>=near)){
          const t=(near-a.progress)/(b.progress-a.progress);
          polygon.push({...mix(a,b,t),height:a.height+(b.height-a.height)*t});
        }
      }
    }
    const points=polygon.map(p=>scene.architecture(p.progress,p.lateral*256,(building.baseHeight+p.height)*256,building.roadRoute));
    if(points.length<3||points.some(p=>!p))continue;
    if(points.length===4)emit(points,color);
    else for(let i=1;i<points.length-1;i++)emit([points[0],points[i],points[i+1],points[i+1]],color);
  }
}
