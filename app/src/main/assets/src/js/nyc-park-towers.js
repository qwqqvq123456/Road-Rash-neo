// NYC Building Footprints BIN, material and crown profile. Each tier ends at a
// fraction of the roof height. Width and depth follow the Manhattan street grid.
const towers = {
  1028637:['达科他公寓',50.9,'chateau',34,[[.70,1,1],[.86,.96,.96],[.94,.86,.84],[1,.14,.22,-.36,.28,.70],[1,.14,.22,.36,.28,.70]]],
  1028636:['圣雷莫公寓',102.4,'limestone',38,[[.59,1,1],[.66,.94,.89],[.87,.43,.31,0,-.25],[.87,.43,.31,0,.25,.66],[.96,.29,.23,0,-.25,.87],[.96,.29,.23,0,.25,.87],[1,.14,.13,0,-.25,.96],[1,.14,.13,0,.25,.96]]],
  1028618:['Majestic 公寓',109.4,'artdeco',34,[[.53,1,1],[.66,.89,.83],
    [.92,.25,.52,-.30,.13,.53],[1,.21,.45,-.30,.13],[.92,.25,.52,.30,.13,.53],[1,.21,.45,.30,.13]]],
  1076225:['Century 公寓',105.2,'artdeco',33,[[.53,1,1],[.67,.91,.86],
    [.95,.22,.58,-.31,.10,.53],[1,.20,.52,-.31,.10],[.95,.22,.58,.31,.10,.53],[1,.20,.52,.31,.10]]],
  1026318:['哥伦布圆环双塔',229,'curtain',210,[[.20,1,1],[.91,.64,.27,0,-.28],[1,.54,.24,0,-.28],[.91,.64,.27,0,.28,.20],[1,.54,.24,0,.28]]],
  1090180:['中央公园塔',472.4,'curtain',207,[[.09,1,1],[.19,.39,.69,-.20],[.67,.73,.60,-.03],[.94,.68,.53,-.005],[1,.60,.48,.035]]],
  1023728:['施坦威大厦',435.3,'fins',33,[[.14,1,1],[.60,.62,.64,0,.08],[.68,.62,.57,0,.115],[.75,.62,.50,0,.15],
    [.81,.62,.43,0,.185],[.86,.62,.36,0,.22],[.90,.62,.29,0,.255],[.94,.62,.22,0,.29],
    [.97,.62,.15,0,.325],[.99,.62,.09,0,.355],[1,.62,.045,0,.3775]]],
  1088565:['One57',306.1,'curtain',208,[[.18,1,1],[.34,.85,.83,.02,.085],[.52,.68,.67,.04,.165],[.89,.63,.57,.055,.215],[1,.59,.53,.065,.235]]],
  1090184:['中央公园南街220号',290,'limestone',39,[[.22,1,1],[.63,.56,.60],[.86,.50,.55],[.97,.43,.48],[1,.36,.41]]],
  1084455:['卡内基音乐厅大厦',230.7,'brick',17,[[.13,1,1],[.77,.86,.7],[.96,.83,.67],[1,.73,.64]]],
  1085969:['大都会大厦',218,'curtain',218,[[.14,1,1],[1,.77,.7]]],
  1035071:['索洛大厦',210,'ribbon',215,[[.07,1,1],[.12,1,.93],[.18,1,.84],[.28,1,.75],[1,1,.68]]],
  1036082:['通用汽车大厦',215,'fins',38,[[.04,1,1],[.97,.93,.88],[1,.86,.81]]],
  1035253:['广场酒店',86,'limestone',36,[[.72,1,1],[.84,.96,.94],[.94,.89,.84],[1,.77,.70]]],
  1023760:['埃塞克斯大厦',140,'artdeco',33,[[.49,1,1],[.66,.84,.82],[.81,.65,.70],[.96,.43,.56],[1,.34,.50]]],
  1040751:['雪莉荷兰酒店',171,'terracotta',27,[[.34,1,1],[.52,.70,.71],[.79,.41,.49],[.91,.33,.4],[.97,.2,.24],[1,.06,.07]]],
  1035053:['皇冠大厦',127,'limestone',37,[[.68,1,1],[.83,.81,.8],[.92,.55,.55],[.98,.31,.31],[1,.12,.12]]],
};

const namedSkin={1090180:0,1088565:1,1085969:1,1026318:0,1023728:2,1090184:3,
  1035071:1,1036082:3,1035253:3,1023760:3,1040751:3,1035053:3};

// The full-height panel maps each contain roughly 65 floors. Both renderers use metric UVs.
export const parkTowerPanelSize={'park-silver':[17,268],'park-ribbon':[35,250],'park-blue':[39,250],'park-bronze':[9,290]};
function towerPanel(bin,face){
 if(bin===1090180)return 'park-silver';
 if(bin===1088565)return face%2?'park-blue':'park-ribbon';
 if(bin===1023728)return face%2?'park-bronze':'park-silver';
 return null;
}

// Daylight exposure of the four grid-facing elevations (south, east, north, west).
// Use the same glass response in the geographic skyline and along the course.
const facadeExposure={
  1090180:[[1.11,1.06,.92],[.79,.91,.87],[1.27,1.08,.93],[.48,.70,.75]],
  1023728:[[.85,.90,.87],[1.17,1.08,.96],[.69,.80,.80],[1.15,1.08,.98]],
  1088565:[[.95,1.00,.95],[.66,.80,.85],[.88,.94,.92],[.66,.82,.85]],
};
const rectangle=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]];
// One57's stepped curtain wall rolls over in section. Subdivide the two
// returns so the curved crown has the same profile at street and skyline distances.
const curvedCrown=[...rectangle.slice(0,2),[.5,.10],[.5,.26],[.5,.39],[.5,.47],
 ...rectangle.slice(2),[-.5,.47],[-.5,.39],[-.5,.26],[-.5,.10]];
const crownFace=i=>i===0?0:i===6?2:i<6?1:3;
const elevationIndex=(edge,curved)=>curved?(crownFace(edge)+2)%4:edge;
const crownDrop=z=>-8*(1-Math.sqrt(Math.max(0,1-Math.max(0,(z-.10)/.40)**2)));
const parkSkylineBins=new Set([1090180,1023728,1088565,1090184]);
export const isParkSkylineTower=bin=>parkSkylineBins.has(bin);
export const parkSkylineVisible=(data,sample)=>Boolean(data?.loop&&data.parkApproach&&
  sample<data.parkApproach.legs[0].end+25);

export function parkSkylineTiers({buildings,grid:[u,v]},includeAll=false){
  const result=[];
  for(const [bin,x,z,width,depth] of buildings){
    if(!(includeAll?towers[bin]:isParkSkylineTower(bin)))continue;
    const [,height,finish,,tiers]=towers[bin];
    let previous=0;
    for(const [index,[top,w,d,shiftW=0,shiftD=0,bottom=previous]] of tiers.entries()){
      const crown=bin===1088565&&index>0;
      const plan=crown?curvedCrown.map(([x,z])=>[-x,-z]):rectangle;
      const outline=plan.map(([a,b])=>{
        const east=(a*w+shiftW)*width,north=(b*d+shiftD)*depth;
        return [x+u*east-v*north,z+v*east+u*north];
      });
      const material=finish==='limestone'?'stone':index===0?'office':
        bin===1023728?'park-bronze':bin===1088565?'park-blue':isParkSkylineTower(bin)?'park-silver':
          ({brick:'brick',terracotta:'masonry',artdeco:'stone',chateau:'stone',ribbon:'glass',fins:'stone',curtain:'glass'}[finish]??'stone');
      result.push({bin,outline,bottom:bottom*height,top:top*height,material,
        faceLight:facadeExposure[bin]&&plan.map((_,k)=>facadeExposure[bin][elevationIndex(k,crown)]),
        faceMaterials:outline.map((_,face)=>towerPanel(bin,crown?crownFace(face):face)??material),
        roofOffsets:crown?plan.map(([,z])=>crownDrop(-z)):undefined});
      previous=top;
    }
  }
  return result;
}

// The original PC street curves in camera space. Subtract that bend from each
// straight street's fixed building planes, including the view past its corner.
function streetFrame(pairs, start, end, anchor) {
  const offsets=Array.from({length:end-start+1},()=>[0,0]);
  let bend=0;
  for(let i=anchor;i<end;i++){
    offsets[i+1-start][0]=offsets[i-start][0]+bend;
    bend+=pairs[(i+1)*2];
  }
  bend=0;
  for(let i=anchor-1;i>=start;i--){
    bend-=pairs[(i+1)*2];
    offsets[i-start][0]=offsets[i+1-start][0]-bend;
  }
  return {first:start,offsets};
}

function nearestFrontage(route,x,z,first,last){
  let best=null;
  for(let i=first;i<last;i++){
    const a=route[i],b=route[i+1],dx=b[0]-a[0],dz=b[1]-a[1],length=dx*dx+dz*dz;
    if(!length)continue;
    const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/length));
    const px=a[0]+dx*t,pz=a[1]+dz*t,squared=(px-x)**2+(pz-z)**2;
    if(!best||squared<best.squared)best={sample:i+t,x:px,z:pz,squared};
  }
  const n=Math.floor(best.sample),a=route[Math.max(first,n-2)],b=route[Math.min(last,n+3)];
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz)||1;
  return {...best,ux:dx/length,uz:dz/length};
}

export function parkBuildings(data, skyline=[]) {
  const north=data.parkApproach, result=[];
  if(!north)return result;
  const unit=256/data.metresPerSample, v=data.routeSet.variants[0];
  const surveyed=[...north.buildings,...skyline];
  const infill=new Set(skyline.map(b=>b[0]));
  const loop=data.loop;
  const charts=loop?[
    {start:0,end:north.route.length-1,view:[0,north.route.length+26]},
    {start:loop.park,end:data.route.length-1,view:[loop.park-12,data.route.length]},
  ]:north.legs;
  for(const [segment,leg] of charts.entries()){
    const a=data.route[leg.start+3], b=data.route[leg.end-3];
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const ux=(b[0]-a[0])/length,uz=(b[1]-a[1])/length;
    const along=(x,z)=>(x-a[0])*ux+(z-a[1])*uz;
    const across=(x,z)=>(x-a[0])*uz-(z-a[1])*ux;
    const gridDot=ux*north.grid[0]+uz*north.grid[1], gridCross=uz*north.grid[0]-ux*north.grid[1];
    const frame=loop?null:streetFrame(v.pairs,0,leg.end+420,(leg.start+leg.end)>>1);
    for(const [bin,x,z,width,depth,surveyHeight] of surveyed){
      const spec=towers[bin],height=spec?.[1]??surveyHeight;
      const reach=spec?1270:height>=140?1250:height>=85?850:height>=53?470:height>=26?190:130;
      const frontage=loop?nearestFrontage(data.route,x,z,leg.start,leg.end):null;
      const side=frontage?(x-frontage.x)*frontage.uz-(z-frontage.z)*frontage.ux:across(x,z);
      const distance=frontage?(x-frontage.x)*frontage.ux+(z-frontage.z)*frontage.uz:along(x,z);
      if(frontage){
        if(frontage.squared>reach**2||distance< -Math.max(width,depth)||distance>reach)continue;
        if(segment===1&&(side>=0||Math.abs(side)>108))continue;
        if(segment===0&&!spec&&frontage.sample===leg.end&&distance>18)continue;
      }else if(distance< -Math.max(width,depth)||distance>length+reach||Math.abs(side)>reach)continue;
      const dot=frontage?frontage.ux*north.grid[0]+frontage.uz*north.grid[1]:gridDot;
      const cross=frontage?frontage.uz*north.grid[0]-frontage.ux*north.grid[1]:gridCross;
      const sideRadius=(Math.abs(cross)*width+Math.abs(dot)*depth)/2;
      const streetFront=frontage||distance<length+20;
      const setback=streetFront?Math.sign(side||1)*Math.max(0,sideRadius+(frontage?18:16)-Math.abs(side)):0;
      const material=spec?.[2]??(height>=142?(bin%4?'curtain':'fins'):bin%3?'brick':'limestone');
      const hue=spec?.[3]??(height>=100?194+bin%20:20+bin%20);
      const tiers=spec?.[4]??(height>85&&bin%5===1?
        [[.925,1,1],[1,.76,.68,0,.03]]:[[1,1,1]]);
      let base=0;
      for(const [i,[top,w,d,shiftW=0,shiftD=0,bottom=base]] of tiers.entries()){
        base=bottom;
        const crown=bin===1088565&&i>0;
        const plan=crown?curvedCrown.map(([x,z])=>[-x,-z]):rectangle;
        const footprint=plan.map(([s,t])=>{
          const du=(s*w+shiftW)*width,dv=(t*d+shiftD)*depth;
          return {progress:(frontage?.sample??leg.start+3)*256+(distance+du*dot-dv*cross)*unit,
            lateral:(side+setback+du*cross+dv*dot)*unit};
        });
        const stories=Math.max(1,Math.round((top-base)*height/3.8));
        const key=spec?'park-'+bin+'-'+i:'park-block-'+(bin%19)+'-'+Math.min(8,Math.ceil(stories/5));
        const id=(loop&&segment===1?'finish-':'')+'north-'+segment+'-'+bin+'-'+i;
        // Sample a continuous wall elevation across setbacks. A reflected cloud
        // or neighbour occupies one part of the tower and keeps its world height.
        const upper=spec?namedSkin[bin]:[3,0,3,1,2,3,1][bin%7];
        const fullWall=upper!==undefined && (spec||height>66||infill.has(bin)&&Math.abs(side)>160) &&
          !(bin===1035253&&i>=2||bin===1023760&&i===4);
        const skinAt=face=>bin===1023728&&face%2===0?0:upper;
        const tierSkin=height<120&&(bin%4===0||Math.abs(side)<90)?3:upper;
        const brickApartment=bin===1028618||bin===1076225;
        const panel=towerPanel(bin,0);
        const surfaces=plan.map((_,k)=>towerPanel(bin,crown?crownFace(k):k)??(brickApartment?'majestic-brick':
          fullWall?'park-skin-'+(spec?skinAt(k):tierSkin):'plot-'+key+'-'+(k%2)));
        const dakotaRoof=bin===1028637&&i===2;
        result.push({id,osmId:bin,name:spec?.[0],footprint,baseHeight:20+base*height*unit,
          height:(top-base)*height*unit,stories,elevation:[material,hue,material==='curtain'?25:15,material==='fins'?56:50,3],
          wallMaterials:surfaces,wallGroups:plan.map((_,k)=>k),
          surveyWalls:panel?footprint.map((a,k)=>{
            const b=footprint[(k+1)%footprint.length],material=surfaces[k];
            const [pitch,rise]=parkTowerPanelSize[material];
            // Anchor texture phase across the collinear strips of a curved return.
            const along=point=>Math.abs(b.lateral-a.lateral)>Math.abs(b.progress-a.progress)?point.lateral:point.progress;
            return {material,light:facadeExposure[bin][elevationIndex(k,crown)],u0:along(a)/(unit*pitch),u1:along(b)/(unit*pitch),v0:-top*height/rise,v1:-base*height/rise};
          }):undefined,
          facadeRepeat:brickApartment?{bay:unit*12,rows:stories/5}:undefined,
          skinRange:fullWall&&!panel?[base,top,Math.min(1,height/135),.07*(bin%4)]:undefined,
          landmarkFacade:!!spec,catalogEligible:!spec,facadeStyle:material==='curtain'?'glass':'stone',
          distant:true,skyline:!!spec||height>=53,plotSide:0,rigidBlock:frame,
          viewRange:leg.view??[segment===0?0:leg.start,leg.end],parkBIN:bin,parkTier:i,
          roofOffsets:dakotaRoof?[0,84,84,0]:crown?plan.map(([,z])=>crownDrop(-z)*unit):undefined});
        base=top;
      }
    }
  }
  return result;
}

// Upper floors repeat real-scale bays; a change in tower setback should never
// introduce another row of shopfronts half way up the building.
export function paintParkTower(ctx,width,height,record,cladding) {
  const {bin,tier,face}=record.parkTower;
  const glass=[1090180,1088565,1085969,1026318].includes(bin)||(bin===1023728&&face===0);
  const bronze=bin===1023728&&!glass, brick=bin===1084455;
  const historicWest=[1028637,1028636,1028618,1076225].includes(bin);
  const roof=(bin===1035253||bin===1028637)&&tier>=2;
  const rows=Math.max(1,record.stories),cols=Math.max(2,Math.round(record.metres/(bronze?1.3:glass?1.9:3.2)));
  const bay=width/cols, floor=height/rows;
  const fill=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  fill(0,0,width,height,roof?'#4a5558':bronze?'#bd9f79':brick?'#955e4c':glass?'#7594a5':
    bin===1028637?'#b48e64':historicWest?'#baa47d':'#c7b8a4');
  if(historicWest&&!roof){
    for(let y=1,row=0;y<height;y+=4,row++){
      fill(0,y,width,.7,'rgba(63,44,33,.22)');
      for(let x=(row%2)*5;x<width;x+=10)fill(x,y,.65,4,'rgba(75,53,39,.17)');
    }
  }
  for(let c=0;c<cols;c++){
    const x=c*bay;
    if(glass){
      const shade=6*Math.sin(c*.32+face)+3*Math.cos(c*.59+tier*.18);
      const grad=ctx.createLinearGradient(0,0,width*.12,height);
      const saturation=bin===1088565?33:bin===1085969?15:22;
      grad.addColorStop(0,`hsl(202,${saturation}%,${62+shade}%)`);
      grad.addColorStop(.56,`hsl(204,${saturation}%,${51+shade}%)`);
      grad.addColorStop(1,`hsl(208,${saturation}%,${38+shade}%)`);
      fill(x,0,bay+.4,height,grad);
      fill(x,0,Math.max(.65,bay*.07),height,'rgba(207,221,225,.64)');
    }
    for(let r=0;r<rows;r++){
      const y=r*floor,variation=(c*23+r*17+c*r)%31;
      if(glass){
        if(variation<6)fill(x+1,y,bay-1,floor,variation<2?'rgba(201,216,221,.18)':'rgba(26,49,61,.14)');
        fill(x,y+floor*.83,bay,Math.max(.7,floor*.10),'rgba(50,72,83,.62)');
      }else{
        const pane=bronze?.39:roof?.34:.56;
        fill(x+bay*(1-pane)*.5,y+floor*.16,bay*pane,floor*.66,variation<5?'#77848a':'#3d505a');
        fill(x+bay*(1-pane)*.5,y+floor*.78,bay*pane,Math.max(.8,floor*.065),'#a59e90');
        if(!roof)fill(x,y+floor*.93,bay,Math.max(.65,floor*.07),bronze?'#99846b':'#a39b90');
      }
    }
    if(bronze)fill(x,0,bay*.16,height,'#decbb0');
  }
  if(cladding&&!roof&&!brick&&!historicWest){
    const kind=bronze||record.elevation[0]==='fins'&&bin!==1036082?'bronze-fins'
      :glass||record.elevation[0]==='curtain'||record.elevation[0]==='ribbon'?
        (bin===1085969||bin===1035071||face&&bin!==1088565?'blue-glass':'silver-glass'):'limestone';
    const image=cladding[kind];
    const tileW=width/Math.max(1,Math.round(record.metres/(kind==='limestone'?19:15)));
    const tileH=height*5/Math.max(1,record.stories);
    ctx.save();
    for(let r=0,y=height-tileH;y> -tileH-.01;y-=tileH,r++){
      for(let c=0,x=0;x<width-.01;x+=tileW,c++){
        ctx.save();
        const flip=(c+r+face)%2;
        ctx.translate(x+(flip?tileW:0),y);ctx.scale(flip?-1:1,1);
        ctx.drawImage(image,0,0,tileW+.35,tileH+.35);ctx.restore();
      }
    }
    // Face-scale reflected sky and shadow span the glass panes across each tier.
    const wash=ctx.createLinearGradient(0,0,width,height);
    wash.addColorStop(0,face?'rgba(31,43,54,.17)':'rgba(232,234,227,.12)');
    wash.addColorStop(1,face?'rgba(29,39,50,.29)':'rgba(47,55,61,.09)');
    ctx.fillStyle=wash;ctx.fillRect(0,0,width,height);ctx.restore();
  }
  if(bin===1023760&&tier===4&&face===0){
    ctx.fillStyle='#8d3636';ctx.font='bold '+Math.round(height*.36)+'px sans-serif';
    ctx.textAlign='center';ctx.fillText('ESSEX HOUSE',width/2,height*.62,width*.96);
  }
}
