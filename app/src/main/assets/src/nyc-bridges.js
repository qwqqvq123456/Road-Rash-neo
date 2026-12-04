import {bridgeRoadAt,brooklynCyclingEdge,brooklynTowerSection} from './nyc-bridge-road.js?v=1.16';
import {bridgeFrame,bridgeDeckY,bridgeLateralFromWorld} from './nyc-road-survey.js?v=1.49';
import {brooklynTower,brooklynSaddle,manhattanTower} from './nyc-bridge-structure.js?v=1.49';
// Authored bridge structure uses the original road projector and depth queue.
export const nycBridgeAt=(data,sample)=>data?.bridges?.find(b=>sample>=b.firstSample&&sample<b.lastSample);
export function nycBridgeGround(data,sample){
 const b=nycBridgeAt(data,sample);if(!b)return 0;
 const t=Math.max(0,Math.min(1,(sample-b.firstSample)/25,(b.lastSample-sample)/25));
 const grade=data.roadElevations;
 const rise=grade?grade[Math.floor(sample)]-grade[b.firstSample-40]:0;
 return -(760+rise)*t*t*(3-2*t);
}
export function nycBuildingGround(data,building){
 const samples=building.footprint.map(p=>p.progress/256),lo=Math.min(...samples),hi=Math.max(...samples);
 // A building straddling an approach cannot use only its centroid height:
 // that leaves the river-facing end suspended above the descending bank.
 let floor=0;
 for(const b of data.bridges??[]){
  if(data.loop&&data.roadElevations){
   const height=data.roadElevations,center=(lo+hi)/2;
   const from=b.firstSample-(b.id==='manhattan'?132:74),to=b.lastSample+78;
   if(b.id==='manhattan'&&lo>b.lastSample)continue; // Canal Street storefronts follow the descending sidewalk.
   if(center>=from&&center<=to){
    const shore=center<(b.firstSample+b.lastSample)/2?from:to;
    floor=Math.min(floor,height[shore]-height[Math.round(center)]);
   }
   continue;
  }
  if(hi<b.firstSample||lo>b.lastSample)continue;
  const middle=(b.firstSample+b.lastSample)/2;
  floor=Math.min(floor,nycBridgeGround(data,Math.max(lo,Math.min(hi,middle))));
 }
 return floor;
}
export function drawNYCBridges(scene,data,emit,{ground=false,surveyedBanks=false,viewBridge=null,viewRange=null}={}){
 const route=data.routeSet.variants[0],near=viewRange?.[0]??(scene.nodes?.length?scene.nodes[0].index*256+Math.max(0,18-scene.nodes[0].depth):scene.cameraProgress+32),far=viewRange?.[1]??scene.cameraProgress+(scene.architectureRange-2)*256;
 let roadSurface=false,currentBridge=null,towerDatum=false,foundations=false,towerLateral=null,physicalSteel=false;
 const frames=new Map(),frameAt=p=>{if(!frames.has(p))frames.set(p,bridgeFrame(currentBridge,p/256));return frames.get(p);};
 const worldX=(x,p)=>towerLateral?towerLateral(x):currentBridge?.id==='brooklyn'?x+680:
   towerDatum||physicalSteel||viewBridge?bridgeLateralFromWorld(frameAt(p),x):x*2;
 const project=scene.bridgeProject?(p,x,y)=>{
  const lateral=worldX(x,p),metric=(towerDatum||physicalSteel||viewBridge)&&currentBridge.id==='manhattan',
    lift=towerDatum||metric?bridgeDeckY(frameAt(p),lateral):0,
    vertical=metric?y*40/(currentBridge.lateralUnits??52.49):y;
  return scene.bridgeProject(p,lateral,vertical-lift);
 }:(p,x,y)=>scene.architecture(p,worldX(x,p)*256,y*256,route);
 // Clip in road space before projection, including the inside of a tower.
 const clip=(polygon,bound,sign,axis=0)=>{
  const out=[];for(let i=0;i<polygon.length;i++){
   const a=polygon[i],b=polygon[(i+1)%polygon.length],A=sign*(a[axis]-bound)>=0,B=sign*(b[axis]-bound)>=0;
   if(A)out.push(a);if(A!==B){const t=(bound-a[axis])/(b[axis]-a[axis]);out.push(a.map((v,j)=>v+(b[j]-v)*t));}
  }return out;
 };
 const quad=(raw,color,material=null,uvs=null)=>{
  const minP=Math.min(raw[0][0],raw[1][0],raw[2][0],raw[3][0]),maxP=Math.max(raw[0][0],raw[1][0],raw[2][0],raw[3][0]);
  if(maxP<near||minP>far)return;
  const lowY=Math.min(raw[0][2],raw[1][2],raw[2][2],raw[3][2]),highY=Math.max(raw[0][2],raw[1][2],raw[2][2],raw[3][2]);
  if(!viewBridge&&!ground&&!foundations&&highY<0)return;
  if(minP>=near&&maxP<=far&&(lowY>=0||highY<=0||viewBridge)){
    const pts=raw.map(v=>project(v[0],v[1],v[2]));
    if(pts.every(Boolean))emit(pts,color,Math.min(pts[0].depth,pts[1].depth,pts[2].depth,pts[3].depth)-256,
      {material,roadSurface,underDeck:lowY<0,uvs:uvs??[[0,0],[1,0],[1,1],[0,1]]});
    return;
  }
  const input=raw.map((v,i)=>[...v,...(uvs?.[i]??[[0,0],[1,0],[1,1],[0,1]][i])]);
  const clipped=clip(clip(input,near,1),far,-1);if(clipped.length<3)return;
  const low=Math.min(...clipped.map(p=>p[2])),high=Math.max(...clipped.map(p=>p[2]));
  const sections=!viewBridge&&low<0&&high>0?[[clip(clipped,0,1,2),false],...(foundations?[[clip(clipped,0,-1,2),true]]:[])]:[[clipped,high<=0&&low<0]];
  for(const [poly,underDeck] of sections){
   if(poly.length<3)continue;
   const points=poly.map(v=>project(...v));if(points.some(p=>!p))continue;
   const send=ids=>emit(ids.map(i=>points[i]),color,Math.min(...ids.map(i=>points[i].depth))-256,{material,roadSurface,underDeck,uvs:ids.map(i=>poly[i].slice(3,5))});
   if(points.length===4)send([0,1,2,3]);else for(let i=1;i<points.length-1;i++)send([0,i,i+1,i+1]);
  }
 };
 const beam=(a,b,width,color,material='steel')=>{
  if(!viewBridge&&!ground){
   if(a[2]<0&&b[2]<0)return;
   if((a[2]<0)!==(b[2]<0)){
    const t=-a[2]/(b[2]-a[2]),edge=a.map((v,i)=>v+(b[i]-v)*t);
    if(a[2]<0)a=edge;else b=edge;
   }
  }
  if(Math.max(a[0],b[0])<near||Math.min(a[0],b[0])>far)return;
  const origA=a,origB=b,dp=b[0]-a[0];
  if(dp){const at=p=>origA.map((v,i)=>v+(origB[i]-v)*(p-origA[0])/dp);a=at(Math.max(near,Math.min(far,a[0])));b=at(Math.max(near,Math.min(far,b[0])));}
  const A=project(...a),B=project(...b),Aw=project(a[0],a[1]+width,a[2]),Bw=project(b[0],b[1]+width,b[2]);if(!A||!B||!Aw||!Bw)return;
  const dx=B.x-A.x,dy=B.y-A.y,l=Math.hypot(dx,dy)||1;
  // Each endpoint has its OWN projected width. Reusing the near width
  // at the far end made old cables and rails into large tapering wedges.
  const wa=Math.max(.28,Math.hypot(Aw.x-A.x,Aw.y-A.y))/2,wb=Math.max(.28,Math.hypot(Bw.x-B.x,Bw.y-B.y))/2;
  const pt=(p,w,s)=>({...p,x:p.x+dy/l*w*s,y:p.y-dx/l*w*s});
  emit([pt(A,wa,1),pt(B,wb,1),pt(B,wb,-1),pt(A,wa,-1)],color,Math.min(A.depth,B.depth)-256,
   {material,underDeck:a[2]<0&&b[2]<0,uvs:[[0,0],[0,1],[1,1],[1,0]]});
  // Built-up steel has a narrow raised flange. Keep its light edge at the
  // same endpoint widths and depth as the web, rather than widening beams.
  if(material==='steel'&&width>=25&&Math.min(a[0],b[0])-near<40*256){
   emit([pt(A,wa,1),pt(B,wb,1),pt(B,wb,.68),pt(A,wa,.68)],
    color.map((v,i)=>i===3?v:Math.min(1,v*1.22)),Math.min(A.depth,B.depth)-255,
    {material:null,uvs:[[0,0],[0,1],[1,1],[1,0]]});
  }
 };
 const tone=(color,k)=>color.map((v,i)=>i===3?v:Math.min(1,v*k));
 const box=(p0,p1,x0,x1,y0,y1,color,material='steel')=>{
  const uv=width=>material==='stone'?[[0,0],[width/550,0],[width/550,(y1-y0)/475],[0,(y1-y0)/475]]:null;
  quad([[p0,x0,y1],[p0,x1,y1],[p0,x1,y0],[p0,x0,y0]],color,material,uv(x1-x0));
  if(viewBridge)quad([[p1,x1,y1],[p1,x0,y1],[p1,x0,y0],[p1,x1,y0]],tone(color,.87),material,uv(x1-x0));
  quad([[p0,x1,y1],[p1,x1,y1],[p1,x1,y0],[p0,x1,y0]],color.map((v,i)=>i===3?v:v*.70),material,uv(p1-p0));
  quad([[p1,x0,y1],[p0,x0,y1],[p0,x0,y0],[p1,x0,y0]],color.map((v,i)=>i===3?v:v*.82),material,uv(p1-p0));
  quad([[p0,x0,y1],[p1,x0,y1],[p1,x1,y1],[p0,x1,y1]],color.map((v,i)=>i===3?v:Math.min(1,v*1.12)),material);
 };
 for(const bridge of data.bridges??[]){
  if(viewBridge&&bridge.id!==viewBridge)continue;
  currentBridge=bridge;frames.clear();
  const first=bridge.firstSample*256,last=bridge.lastSample*256,apron=40;
  if(first-apron*256>far||last+apron*256<near)continue;
  // Carry the bank through the approach into the ordinary city ground.
  // Stopping exactly at the bridge endpoint left sky wedges beyond the
  // narrow native sidewalk, under buildings near the exit.
  const from=Math.max(Math.floor(near/256),bridge.firstSample-apron),to=Math.min(Math.ceil(far/256),bridge.lastSample+apron);
  const brooklyn=bridge.id==='brooklyn',steel=brooklyn?[.62,.54,.43,1]:[.47,.62,.66,1],dark=brooklyn?[.30,.27,.23,1]:[.23,.34,.40,1],pale=brooklyn?[.89,.81,.66,1]:[.72,.79,.77,1];
  const [t1,t2]=bridge.towerSamples.map(s=>s*256),H=brooklyn?brooklynSaddle:3500;
  // Suspension ends in anchorages on land. Approach viaducts have girders
  // and piers, with no dangling hangers along the entire city approach.
  const anchor1=t1-(brooklyn?66:82)*256,anchor2=t2+(brooklyn?66:82)*256;
  const low=brooklyn?640:1000;
  const cable=p=>p<t1?380+(H-380)*((p-anchor1)/(t1-anchor1))**1.35:
    p>t2?380+(H-380)*((anchor2-p)/(anchor2-t2))**1.35:low+(H-low)*(2*(p-t1)/(t2-t1)-1)**2;
  for(let i=from;i<to;){
   const nearDetail=!viewBridge&&i*256-near<28*256;
   const bay=(i-bridge.firstSample)%3===0;
   let step=nearDetail?1:Math.min(3-((i-bridge.firstSample)%3+3)%3,to-i);
   if((ground||viewBridge&&brooklyn)&&i>=bridge.firstSample&&i<bridge.lastSample)step=Math.min(step,2-i%2);
   for(const boundary of [bridge.firstSample,anchor1/256,t1/256,t2/256,anchor2/256,bridge.lastSample]){
    if(boundary>i&&boundary<i+step)step=boundary-i;
   }
   const a=i*256,b=(i+step)*256,y0=nycBridgeGround(data,i),y1=nycBridgeGround(data,i+step);
   const detail=nearDetail,suspended=a>=anchor1&&b<=anchor2;
   for(const side of [-1,1]){
    if(!ground&&(a<first||b>last))continue;
    if(ground){
     const water=a>t1-32*256&&b<t2+32*256;
     if(!viewBridge&&!surveyedBanks)quad([[b,side*1600,y1],[b,side*23000,y1],[a,side*23000,y0],[a,side*1600,y0]],water?[.34,.53,.57,1]:[.42,.43,.40,1],water?'water':'concrete',[[0,b/2048],[12,b/2048],[12,a/2048],[0,a/2048]]);
     continue;
    }
    const outer=brooklyn?side*1242-680:side*756;
    const lower=brooklyn?-158:-276,upper=brooklyn?95:97;
    const bayEnd=Math.min(last,a+768);
    if(!brooklyn&&side===1){
      // Low curb and open metalwork keep the river and city in the rider's view.
      const curb=side*614;
      if(side===1)quad([[b,curb,0],[b,curb+27,38],[a,curb+27,38],[a,curb,0]],pale,'concrete');
      for(const y of [upper,upper-46])beam([a,outer,y],[b,outer,y],brooklyn?11:13,steel);
      if(detail)for(let j=0;j<3;j++)beam([a+j*81,outer,19],[a+j*81,outer,upper],4,dark,null);
    }
    // The Brooklyn deck hangs over a low interlaced stiffening truss. The
    // Manhattan deck has a deeper, blue-painted two-level side lattice.
    for(const y of [lower,8])beam([a,outer,y],[b,outer,y],brooklyn?30:44,dark);
    if(!brooklyn)beam([a,outer,266],[b,outer,266],34,steel);
    if(bay){
      const mid=(a+bayEnd)/2;
      const top=brooklyn?7:263;
      beam([a,outer,lower],[mid,outer,top],brooklyn?17:28,steel);
      beam([mid,outer,top],[bayEnd,outer,lower],brooklyn?17:28,steel);
      beam([a,outer,top],[mid,outer,lower],brooklyn?13:21,dark);
      beam([mid,outer,lower],[bayEnd,outer,top],brooklyn?13:21,dark);
      if(detail||viewBridge)beam([a,outer,lower],[a,outer,top],brooklyn?15:23,steel);
    }

    const planes=brooklyn?(side===-1?[-1912,-855]:[-505,552]):[side*900,side*340];
    physicalSteel=!brooklyn;
    if(suspended)for(const x of planes){
      const rail=brooklyn?106:275;
      const y=cable(a),height=cable(b);
      beam([a,x,y],[b,x,height],brooklyn?19:25,dark,null);
      beam([a,x-3,y+5],[b,x-3,height+5],brooklyn?5:7,pale,null);
      if(y>rail+23&&(detail||viewBridge||bay)){
        beam([a,x,rail],[a,x,y],brooklyn?2.9:3.4,steel,null);
        if(detail)beam([a,x,rail],[a,x,rail+28],9,dark);
      }
      if(brooklyn&&i%3===0){
        const t=Math.abs(a-t1)<Math.abs(a-t2)?t1:t2;
        if(Math.abs(a-t)<10900)beam([a,x,rail],[t,x,H-37],2.8,dark,null);
      }
    }
    physicalSteel=false;
   }
   if(!ground&&viewBridge&&a>=first&&b<=last){
    const deck=(l,r,y,material,color)=>{
      quad([[a,l,y],[a,r,y],[b,r,y],[b,l,y]],color,material,
        [[l/520,a/1024],[r/520,a/1024],[r/520,b/1024],[l/520,b/1024]]);
    };
    if(!brooklyn){
      deck(-1000,1000,-72,'asphalt',[.39,.44,.44,1]);
      deck(-1000,1000,237,'steel',[.46,.53,.56,1]);
    }
    if(bay){
      for(const y of brooklyn?[-126,-55]:[-194,217])beam([a,brooklyn?-2010:-976,y],[a,brooklyn?707:976,y],34,dark);
    }
   }
   if(!ground&&!viewBridge&&!brooklyn&&a>=first&&b<=last){
    const left=-611,right=-76,ceiling=263;
    // Steel floor system over the centre lower carriageway. Longitudinal
    // stringers sit behind periodic floor beams, clear of both racing decks.
    quad([[b,left,ceiling],[b,right,ceiling],[a,right,ceiling],[a,left,ceiling]],[.39,.43,.46,1],'girder',
      [[0,b/570],[2.5,b/570],[2.5,a/570],[0,a/570]]);
    for(const x of [left+13,-526,-410,-294,-178,right-5]){
      quad([[b,x,ceiling],[a,x,ceiling],[a,x,ceiling-18],[b,x,ceiling-18]],[.19,.24,.27,1],'girder');
      quad([[b,x-8,ceiling-18],[b,x+9,ceiling-18],[a,x+9,ceiling-18],[a,x-8,ceiling-18]],
        [.35,.40,.44,1],'girder',[[0,b/800],[.2,b/800],[.2,a/800],[0,a/800]]);
    }
    if(bay){
      const p=a+46;
      quad([[a,left,ceiling-37],[a,right,ceiling-37],[a,right,ceiling],[a,left,ceiling]],[.17,.23,.27,1],'girder',
        [[0,0],[4,0],[4,1],[0,1]]);
      quad([[a,left,ceiling-37],[p,left,ceiling-37],[p,right,ceiling-37],[a,right,ceiling-37]],[.29,.33,.36,1],'girder',
        [[0,0],[0,.25],[4,.25],[4,0]]);
      beam([a,left,94],[a,left,ceiling-19],13,steel);
      beam([a,right,102],[a,right,ceiling-19],11,steel);
      if(detail){
        const far=Math.min(b,a+3*256);
        // Diaphragms and diagonal wind bracing under the floor system.
        beam([a,left+12,ceiling-45],[far,right-12,ceiling-45],8,[.31,.40,.43,1],'girder');
        beam([a,right-12,ceiling-45],[far,left+12,ceiling-45],8,[.29,.37,.41,1],'girder');
        for(const x of [left+13,right-13]){
          box(a-16,a+16,x-22,x+22,ceiling-67,ceiling-21,[.38,.48,.51,1],'steel');
        }
      }
      for(const x of [left+24,right-34])quad([[a,x,ceiling-37],[p,x,ceiling-37],[p,x+27,ceiling-37],[a,x+27,ceiling-37]],
        [.53,.58,.59,1],'steel');
    }
    quad([[b,left,32],[a,left,32],[a,left,0],[b,left,0]],[.48,.48,.45,1],'concrete',
      [[b/650,0],[a/650,0],[a/650,.22],[b/650,.22]]);
    for(const height of [39,85])beam([a,left,height],[b,left,height],8,[.33,.42,.46,1],'girder');
    if(detail||bay){
      beam([a,left,32],[a,left,92],13,[.40,.46,.48,1],'girder');
      if(bay)beam([a,left,92],[a,left,ceiling-35],17,[.32,.42,.49,1],'girder');
    }
    if(i%9===0&&detail){
      const x=-528;
      const p=a+71;
      quad([[a,x,ceiling-34],[p,x,ceiling-34],[p,x+24,ceiling-34],[a,x+24,ceiling-34]],[.78,.73,.60,1]);
    }
   }
   if(!ground&&!brooklyn&&a>=first&&b<=last){
    // Four railway tracks flank the lower-level roadway. These are scenery,
    // never extra race lanes; the existing upper/lower carriageways stay shared.
    const railCenters=[-852,-738,10,104];
    for(const center of railCenters){
      quad([[a,center-38,-18],[b,center-38,-18],[b,center+38,-18],[a,center+38,-18]],
        [.25,.28,.28,1],'girder',[[0,a/400],[0,b/400],[1,b/400],[1,a/400]]);
      for(const x of [center-17,center+17])beam([a,x,-7],[b,x,-7],3.1,[.61,.64,.62,1],null);
      if(detail||viewBridge)for(let p=a;p<b;p+=48)
        beam([p,center-33,-14],[p,center+33,-14],5.5,[.31,.28,.25,1],null);
    }
   }
   // Collision median and its tapered entry nose share the road profile.
   // Both carriageways use the SAME native y=0 road, including lane markings.
   const profile=bridgeRoadAt({bridgeSections:data.bridges},i),nextProfile=bridgeRoadAt({bridgeSections:data.bridges},i+step);
   const local=x=>brooklyn?x-680:x/2;
   if((ground&&!viewBridge||brooklyn&&viewBridge)&&profile&&nextProfile&&a>=first&&b<=last){
    roadSurface=true;
    const mix=viewBridge?1:Math.min(1,(i-bridge.firstSample+.5)/8,(bridge.lastSample-i-.5)/8);
    const deckColor=color=>mix===1?color:[color[0],color[1],color[2],mix];
    const road=(left,right,nextLeft,nextRight,color)=>{
     quad([[b,local(nextLeft),0],[b,local(nextRight),0],[a,local(right),0],[a,local(left),0]],deckColor(color),'asphalt',
       [[nextLeft/760,b/460],[nextRight/760,b/460],[right/760,a/460],[left/760,a/460]]);
    };
    const line=(left,right,half,color)=>{
     quad([[b,local(right-half),3],[b,local(right+half),3],[a,local(left+half),3],[a,local(left-half),3]],deckColor(color));
    };
    if(bridge.axes&&!brooklyn){
     // The south upper deck carries Brooklyn-bound traffic outside the race lanes.
     road(-2500,-1500,-2500,-1500,[.59,.60,.60,1]);
     if(i%4<2)line(-2000,-2000,4,[.83,.82,.78,1]);
    }
    if(brooklyn&&bridge.axes&&profile.median>=149&&nextProfile.median>=149){
     const edge=brooklynCyclingEdge(bridgeFrame(bridge,i)),nextEdge=brooklynCyclingEdge(bridgeFrame(bridge,i+step));
     if(edge>-.99*profile.median&&nextEdge>-.99*nextProfile.median)
      road(-profile.median,edge,-nextProfile.median,nextEdge,[.52,.62,.52,1]);
    }
    for(const side of [-1,1]){
     const lanes=side<0?profile.leftLanes:profile.rightLanes;
     const stripe=(p,k)=>side*(p.median+(p.halfWidth-p.median)*k/lanes);
     const shaded=bridge.axes&&!brooklyn&&side<0;
     const nearEdges=[stripe(profile,0),stripe(profile,lanes)],farEdges=[stripe(nextProfile,0),stripe(nextProfile,lanes)];
     if(side<0){nearEdges.reverse();farEdges.reverse();}
     road(...nearEdges,...farEdges,
       shaded?[.45,.46,.48,1]:[.66,.65,.63,1]);
     const paint=shaded?[.69,.70,.67,1]:[.90,.88,.81,1];
     if(i%4<2)for(let k=1;k<lanes;k++)line(stripe(profile,k),stripe(nextProfile,k),4.5,paint);
     line(stripe(profile,0)+side*7,stripe(nextProfile,0)+side*7,3,[.71,.59,.33,1]);
     line(stripe(profile,lanes)-side*10,stripe(nextProfile,lanes)-side*10,3,paint);
    }
   }
   roadSurface=false;
   if(profile&&nextProfile&&profile.median>0&&nextProfile.median>0){
    const h=(bridge.axes?48:brooklyn?190:85)*Math.min(1,profile.median/100);
    if(ground&&!brooklyn&&!bridge.axes)quad([[b,local(-nextProfile.median),h],[b,local(nextProfile.median),h],[a,local(profile.median),h],[a,local(-profile.median),h]],[.65,.65,.61,1],'concrete');
    if(!ground)for(const side of [-1,1]){
     quad([[b,local(side*nextProfile.median),0],[b,local(side*nextProfile.median),h],[a,local(side*profile.median),h],[a,local(side*profile.median),0]],[.73,.73,.69,1],'concrete');
     beam([a,local(side*profile.median),h+25],[b,local(side*nextProfile.median),h+25],8,steel);
    }
   }
   if(!ground&&brooklyn&&profile&&nextProfile&&a>=first&&b<=last){
    for(const side of [-1,1]){
     const x=local(side*profile.halfWidth),next=local(side*nextProfile.halfWidth);
     quad([[b,next,34],[a,x,34],[a,x,0],[b,next,0]],[.68,.66,.58,1],'concrete');
     for(const y of [40,92])beam([a,x,y],[b,next,y],11,dark);
     if(detail||bay||viewBridge)for(let j=0;j<step;j++){
      const f=j/step,p=a+(b-a)*f,lateral=x+(next-x)*f;
      beam([p,lateral,36],[p,lateral,93],7,steel);
     }
     // Continuous solid fascia is shared by the road and the river view.
     foundations=true;
     const l=x+side*20,n=next+side*20;
     quad([[b,n,0],[a,l,0],[a,l,-140],[b,n,-140]],[.42,.37,.30,1],'girder',
       [[0,b/640],[0,a/640],[1,a/640],[1,b/640]]);
     foundations=false;
    }
   }
   if(brooklyn&&!ground&&a>=first&&b<=last){
    // Central boardwalk is raised clear of the two roadways. The two thin
    // rails and diagonal panels below the handrail are independently modeled.
    const l=local(-143),r=local(143),y=163;
    quad([[b,l,y],[b,r,y],[a,r,y],[a,l,y]],[.89,.82,.70,1],'wood',
      [[0,b/400],[1,b/400],[1,a/400],[0,a/400]]);
    for(const x of [l,r]){
      beam([a,x,y+86],[b,x,y+86],13,steel);
      beam([a,x,y+14],[b,x,y+14],7,dark);
      if(detail||viewBridge)for(let k=0;k<3;k++){
        const p=a+(b-a)*k/3,q=p+(b-a)/3;
        beam([p,x,y+15],[q,x,y+81],3.4,dark,null);
        beam([p,x,y+81],[q,x,y+15],3.4,steel,null);
      }
    }
    if(i%14===0){
      const x=i%28===0?l:r,p=a;
      beam([p,x,y],[p,x,y+340],11,dark);
      box(p-15,p+15,x-27,x+27,y+274,y+334,[.79,.70,.49,1],'steel');
      box(p-21,p+21,x-33,x+33,y+335,y+356,dark,'steel');
      beam([p,x,y+353],[p,x,y+378],8,dark);
    }
   }
   i+=step;
  }
  if(ground){
   // Quay walls mark the river edge; the bank sits below the elevated deck.
   if(!surveyedBanks)for(const p of [t1-32*256,t2+32*256])for(const side of [-1,1]){
    for(let x=2400;x<18000;x+=1600){
     const x0=side*x,x1=side*(x+1600);
     const floor=nycBridgeGround(data,p/256);
     quad([[p,x0,floor+100],[p,x1,floor+100],[p,x1,floor],[p,x0,floor]],[.64,.63,.59,1],'stone');
    }
   }
   continue;
  }
  // Approach wing walls follow the exact same widening as the driveable
  // road. No disconnected parallel deck starts at the bridge tower.
  for(const entry of [true,false]){
   const start=entry?bridge.firstSample-40:bridge.lastSample;
   for(let n=0;n<40;n+=4){
    const a=(start+n)*256,b=(start+n+4)*256;
    const ra=bridgeRoadAt({bridgeSections:data.bridges},start+n),rb=bridgeRoadAt({bridgeSections:data.bridges},start+n+4);
    if(!ra||!rb||bridge.axes&&!ra.spread&&!rb.spread)continue;
    const local=x=>brooklyn?x-680:x/2;
    for(const side of [-1,1]){
     const x=local(side*(ra.halfWidth+100)),xx=local(side*(rb.halfWidth+100));
     const top=ra.spread*98,nextTop=rb.spread*98;
     quad([[a,x,-220],[b,xx,-220],[b,xx,nextTop],[a,x,top]],[.70,.69,.63,1],brooklyn?'stone':'concrete');
     beam([a,x,top+5],[b,xx,nextTop+5],18,pale);
     // Pick up the main truss before the street ends. Its top chord rises
     // with the ramp and meets the first full-height panel at the bridge.
     const chordX=local(side*(ra.halfWidth+100)),farChordX=local(side*(rb.halfWidth+100));
     const railA=70+480*ra.spread,railB=70+480*rb.spread;
     beam([a,chordX,railA],[b,farChordX,railB],brooklyn?22:29,steel);
     beam([a,chordX,top],[a,chordX,railA],16,dark);
     if(ra.spread>.25){
      beam([a,chordX,top],[b,farChordX,railB],brooklyn?15:19,steel);
      if(!brooklyn)beam([a,chordX,railA],[b,farChordX,nextTop],14,dark);
     }
     if(n%8===0&&ra.spread>.13){
      box(a-20,a+20,x-19,x+19,top,top+86,pale,brooklyn?'stone':'concrete');
      beam([a,x,top+86],[a,x,top+295],8,dark);
      const arm=x-side*42;
      beam([a,x,top+295],[a,arm,top+312],7,dark);
      box(a-9,a+9,arm-10,arm+10,top+299,top+313,[.92,.87,.70,1]);
     }
    }
   }
  }
  for(const p of [anchor1,anchor2]){
   if(p+600<near||p-600>far)continue;
   // Massive masonry cable seats flank each passage; the lower stepped
   // course extends out towards the unsuspended viaduct.
   for(const x of brooklyn?[-2030,735]:[-800,800]){
    for(let tier=0;tier<3;tier++){
     const width=brooklyn?175:125,half=width-tier*27,depth=560-tier*110;
     box(p-depth,p+depth,x-half,x+half,tier?155*tier:-500,155*(tier+1),pale,brooklyn?'stone':'concrete');
    }
   }
  }
  // Canal Street's limestone triumphal arch / sweeping colonnade identifies
  // the Manhattan landfall; it is NOT another steel suspension tower.
  if(!brooklyn){
   const p=last+8*256,stone=[.94,.92,.85,1];
   for(const x of [-760,760]){
    box(p-100,p+150,x-125,x+125,0,1800,stone,'stone');
    for(const y of [0,120,1480,1770])box(p-120,p+170,x-145,x+145,y,y+70,stone,'stone');
   }
   for(let x=-635;x<635;x+=63.5){
    const arch=u=>1000+600*Math.sqrt(Math.max(0,1-(u/635)**2));
    const end=x+63.5;
    quad([[p-100,x,1850],[p-100,end,1850],[p-100,end,arch(end)],[p-100,x,arch(x)]],stone,'stone');
    quad([[p-100,x,arch(x)],[p-100,end,arch(end)],[p+150,end,arch(end)],[p+150,x,arch(x)]],[.60,.59,.54,1],'stone');
   }
   box(p-120,p+170,-905,905,1850,2040,stone,'stone');
   for(const side of [-1,1])for(let k=0;k<7;k++){
    const x=side*(1050+k*180),z=p+Math.round((1-Math.cos(k/6*Math.PI/2))*1700);
    box(z-35,z+35,x-30,x+30,0,1020,stone,'stone');
    box(z-50,z+50,x-45,x+45,0,90,stone,'stone');
    box(z-55,z+55,x-50,x+50,965,1060,stone,'stone');
    if(k<6){const nx=side*(1050+(k+1)*180),nz=p+Math.round((1-Math.cos((k+1)/6*Math.PI/2))*1700);beam([z,x,1080],[nz,nx,1080],90,stone,'stone');}
   }
  }
  for(const t of [t1,t2]){
   if(t+495<near||t-495>far)continue;
   const mesh={quad,box,beam,station:t,ground:brooklyn?Math.min(-1550,nycBridgeGround(data,t/256)-520):-32*(bridge.lateralUnits??52.49),
     detail:!!viewBridge||Math.abs(t-scene.cameraProgress)<34*256};
   towerDatum=true;
   if(brooklyn){
    const {openings,outer,worldToLateral}=brooklynTowerSection(bridgeFrame(bridge,t/256),bridge.lateralUnits);
    foundations=true;
    towerLateral=worldToLateral;
    brooklynTower({...mesh,openings,outer});
    towerLateral=null;
    foundations=false;
   }else manhattanTower(mesh);
   towerDatum=false;
  }
 }
}
