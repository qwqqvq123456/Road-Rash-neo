// Positions use the return course's Seventh Avenue chart. Keep a continuous
// walk next to the race curb and clear the side-street crossings.
export function returnPlazaStreet(data,props={},cast=null){
  const {squareCrossings:crossings,returnBroadway,returnDuffy}=data.loop??{};
  const fixtures=[],people=[];
  if(!crossings?.length)return {fixtures,people};
  const first=crossings[0],steps=crossings[4],last=crossings.at(-1);
  const route=data.routeSet.variants[0];
  const unit=256/data.metresPerSample;
  const boundaries=[returnBroadway,returnDuffy].filter(Boolean);
  const inCrossing=(s,margin)=>crossings.some(c=>Math.abs(s-c)<margin);
  const curb=(s,side)=>route.surface[Math.floor(s)*6+Number(side>0)];
  const open=(s,x,radius)=>s>=first-8&&s<last+3&&!inCrossing(s,2.3)&&
    Math.sign(x)*(x-curb(s,Math.sign(x)))>=radius+32;
  const ground=(s,side)=>route.sideHeights[Math.floor(s)*2+Number(side>0)]*256;
  const add=(s,x,fixture,radius,kind='square-reference')=>{
    if(!open(s,x,radius))return;
    const side=Math.sign(x),shape=props[fixture];
    const progress=Math.round(s*256);
    const record={...shape,id:`return-plaza-${fixture}-${progress}-${Math.round(x)}`,
      progress,lateral:Math.round(x*256),height:ground(s,side),roadRoute:route,depthPerMetre:unit,
      kind:shape?'authored-street-object':kind,fixture,side,radius,plaza:true,returnPlaza:true,
      contactShadow:!!shape,mirror:Math.round(s*5)%2===1};
    fixtures.push(record);
    return record;
  };
  const rim=(s,side,inset)=>curb(s,side)+side*inset;
  // Alternating luminaires, equipment masts and dual-arm fixtures.
  for(const [offset,side,type,inset] of [
    [-6,-1,'davit',130],[-3.4,1,'davit',135],[3.6,-1,'equipment-mast',158],
    [4.3,1,'dual',182],[9.7,-1,'dual',144],[11.7,1,'equipment-mast',166],
    [19.1,-1,'davit',153],[20.8,1,'dual',155],[26.3,-1,'dual',135],[28.7,1,'dual',145],
    [35.8,-1,'equipment-mast',170],[37.5,1,'dual',141],[43.9,-1,'dual',178],[45.1,1,'davit',143],
    [52.1,-1,'dual',149],[54.5,1,'equipment-mast',142],[60,-1,'dual',168],[61.4,1,'davit',147],
    [69,1,'dual',143],[70.8,-1,'dual',146],[76.2,-1,'dual',139],[78.2,1,'dual',148],
    [86,-1,'davit',138],[92.1,1,'dual',169],
  ]){
    const s=first+offset;
    const lamp=add(s,rim(s,side,inset),type==='equipment-mast'?type:'return-lamp',34,
      type==='equipment-mast'?'square-reference':'street-lamp');
    if(lamp&&type==='davit')lamp.plaza=false;
  }
  // Stainless posts trace the curb and stop either side of the crosswalk.
  for(const s0 of [first+4.7,first+20,first+35.5,first+51.5,steps+4.8]){
    for(const side of [-1,1])for(let j=0;j<7;j++){
      const s=s0+j*.48+(side>0?.25:0);
      add(s,rim(s,side,72),'bollard',23);
    }
  }
  for(const [offset,side,kind,inset] of [
    [-5.3,-1,'walknyc',185],[-4.6,1,'fluted-planter',305],[-2.6,1,'link',203],
    [5.7,-1,'cart',206],[7.2,-1,'fluted-planter',230],[8.6,1,'walknyc',173],
    [12.3,-1,'waste-station',172],[12.8,1,'bus-stop',192],
    [19.7,1,'link',169],[21.9,-1,'fluted-planter',223],[24.1,-1,'menu',154],
    [27.9,-1,'poster',183],[28.8,1,'cart',238],[36.9,1,'walknyc',194],
    [38.5,-1,'link',161],[42.1,1,'bus-stop',154],[44.6,-1,'waste-station',159],
    [51.2,-1,'fluted-planter',193],[52.3,1,'link',173],[56.9,-1,'walknyc',200],
    [58.7,1,'menu',167],[60.1,1,'cart',260],[68.6,1,'waste-station',158],
    [70.8,1,'fluted-planter',225],[76.7,-1,'link',160],[80.5,1,'bus-stop',170],
  ]){
    const s=first+offset;
    const fixture=kind==='waste-station'||kind==='poster';
    add(s,rim(s,side,inset),kind,['cart','fluted-planter'].includes(kind)?91:57,fixture?'plaza-fixture':'square-reference');
  }
  const permit=(s,x,radius)=>boundaries.some(({first,edges})=>{
    const band=edges[Math.floor(s)-first];
    return band&&x-radius>=band[0]&&x+radius<=band[1];
  });
  for(const [offset,x,kind] of [
    [5.5,1450,'bistro-guests'],[6.3,1020,'bistro-open'],[8.6,1340,'stone-bench'],
    [10.1,1085,'bistro-guests'],[11.2,1450,'fluted-planter'],[13.5,1080,'stone-bench'],
    [20.8,1250,'bistro-guests'],[22.3,950,'stone-bench'],[24.2,1120,'bistro-open'],
    [25.9,900,'bistro-guests'],[27.3,990,'fluted-planter'],
    [35.4,-1040,'bistro-open'],[36.5,-1220,'fluted-planter'],[37.9,-855,'stone-bench'],
    [39.3,-1245,'bistro-guests'],[40.1,-1035,'bistro-open'],[41.3,-1515,'fluted-planter'],
    [42.4,-1180,'bistro-guests'],[43.8,-1560,'stone-bench'],[44.4,-1050,'bistro-open'],
    [45.5,-1640,'cart'],[52.7,-1565,'bistro-guests'],[54.2,-1430,'bistro-open'],
    [55.3,-1935,'fluted-planter'],[57,-1730,'stone-bench'],[58.1,-2110,'bistro-guests'],
    [60.1,-2020,'bistro-open'],[61.3,-2240,'fluted-planter'],
  ]){
    const s=first+offset,radius=kind==='stone-bench'?80:106;
    if(permit(s,x,radius+22))add(s,x,kind,radius);
  }
  const castModels=cast?.spectators;
  if(!castModels?.length)return {fixtures,people};
  for(const [group,[offset,x,number]] of [
    [-5.3,820,3],[-4.2,-790,3],[4.3,930,4],[6.9,-767,3],
    [9.2,1240,4],[11.5,-795,3],[19.1,1040,3],[21.1,-797,4],
    [24.7,892,3],[27.7,-835,3],[35.5,-786,4],[38.4,-978,3],
    [41.5,-1110,4],[43.8,800,3],[45.1,-1400,4],[52.4,-1010,4],
    [54.5,-1630,4],[59,-1040,3],[61.2,840,3],
  ].entries()){
    for(let i=0;i<number;i++){
      const sample=first+offset+[-.37,.08,.62,.29][i];
      const xPos=x+[-49,39,102,-118][(i+group)%4];
      if(!open(sample,xPos,50)||Math.abs(xPos)>980&&!permit(sample,xPos,40))continue;
      if(fixtures.some(f=>Math.abs(f.progress/256-sample)<.50&&Math.abs(f.lateral/256-xPos)<f.radius+23))continue;
      people.push({id:`return-plaza-guest-${group}-${i}`,model:castModels[(group*7+i*13)%castModels.length],
        kind:'person',plaza:true,roadRoute:route,contact:{type:32},
        progress:Math.round(sample*256),lateral:Math.round(xPos*256),
        height:ground(sample,Math.sign(xPos)),heading:i%2?0x400000:-0x400000,action:'Stnd',actionTick:0});
    }
  }
  return {fixtures,people};
}
