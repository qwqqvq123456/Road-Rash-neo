import {EDO_DOOR_CLEAR_HEIGHT} from './edo-building-scale.js';
// Local street plan, measured in native world units about race station 96.
// Traffic follows the existing northbound race lane through the junction.
export const shibuya={first:84,last:120,center:96,edge:4864};
export const cornerArt=['qfront','station-wing','music-tower','mall-screens','station-vision','magnet','center-gai','sign-stack',
  'shibuya-bookcorner','shibuya-clinic'];
// Road paint and pedestrian routes share endpoints; x is lateral, z is forward.
const crossings=[
  {a:[-560,-590],b:[575,-590],count:16,sideView:true},
  {a:[-560,930],b:[575,930],count:16,sideView:true},
  {a:[-800,-435],b:[-704,495],count:10},
  {a:[830,-265],b:[552,730],count:10},
  {a:[596,-553],b:[-770,696],count:22},
];
const scrambleLeg=2900,scrambleOffset=530;
// Last (long diagonal) group arrives at tick 2188 of each half cycle.
// Leave a clearance interval before letting vehicles through the square.
export function shibuyaVehicleLight(tick){
  const cycle=(tick+scrambleOffset)%scrambleLeg;
  if(cycle<2220||cycle>=scrambleLeg-42)return 'red';
  return cycle<scrambleLeg-152?'green':'amber';
}
export function shibuyaGround(renderer){
  const c=document.createElement('canvas');c.width=c.height=renderer.mobileArt?1024:2048;
  const g=c.getContext('2d'),{edge,center,first,last}=shibuya;
  const bottom=(first-center)*256,top=(last-center)*256;
  g.setTransform(c.width/(2*edge),0,0,-c.height/(top-bottom),c.width/2,c.height*top/(top-bottom));
  g.fillStyle='#918d86';g.fillRect(-edge,bottom,edge*2,top-bottom);
  const line=(a,b,width,color,dash=[])=>{
    g.strokeStyle=color;g.lineWidth=width;g.setLineDash(dash);
    g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke();
  };
  for(let x=-edge;x<edge;x+=95)line([x,bottom],[x,top],3,'#817e78');
  for(let z=bottom;z<top;z+=95)line([-edge,z],[edge,z],3,'#817e78');
  const ways=[
    [[0,bottom-10],[0,top+10],1000],
    [[-edge-120,440],[0,0],940],
    [[0,0],[edge+120,1480],990],
    [[-380,190],[-edge-120,4750],710],
  ];
  for(const [a,b,w] of ways)line(a,b,w+40,'#bfbcb2');
  for(const [a,b,w] of ways)line(a,b,w,'#4c4a50');
  // A narrower tiled shopping lane splits off the western arm. Its throat
  // sits between QFRONT and the corner shops, just beyond the crosswalk.
  line([-1060,1040],[-2990,3000],488,'#bbb6ab');
  line([-1055,1042],[-2990,3000],465,'#938f86');
  for(let i=0;i<27;i++){
    const x=-1080-i*68,z=1068+i*69;
    line([x-159,z-157],[x+161,z+157],3,'#7e7b76');
  }
  // Four edge crossings and a single diagonal from the station plaza
  // to the corner facing the giant video screen.
  for(const {a,b} of crossings)line(a,b,218,'#d9d7ce',[27,28]);
  for(const [a,b] of [
    [[0,bottom],[0,-840]],[[0,1190],[0,top]], [[-edge,440],[-1080,97]],
    [[1120,333],[edge,1450]], [[-3175,3100],[-edge,4650]],
  ])line(a,b,10,'#c4a163');
  for(const x of [-250,250]){
    line([x,bottom],[x,-842],12,'#d3d1ca',[100,145]);
    line([x,1200],[x,top],12,'#d3d1ca',[100,145]);
  }
  line([-487,-849],[-20,-849],28,'#e1dfd8');
  line([20,1190],[487,1190],28,'#e1dfd8');
  // Tactile paving leads through the station forecourt to the lowered
  // kerbs. The warning pads sit outside the painted stripes.
  const tactile='#bba367';
  for(const [a,b] of [[[-640,-720],[-1900,-1080]],[[730,-674],[1250,-1150]],
    [[-726,1080],[-1320,1420]],[[710,1005],[1200,1120]]])line(a,b,17,tactile);
  for(const [a,b] of [[[-659,-796],[-677,-650]],[[730,-735],[713,-608]],
    [[-722,1015],[-739,1146]],[[693,948],[732,1082]]])line(a,b,31,tactile);
  // Fine asphalt grain also breaks up the otherwise flat oblique side arms.
  const pixels=g.getImageData(0,0,c.width,c.height);
  let seed=983;
  for(let i=0;i<pixels.data.length;i+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const n=(seed>>>28)-7;
    pixels.data[i]+=n;pixels.data[i+1]+=n;pixels.data[i+2]+=n;
  }
  g.putImageData(pixels,0,0);
  const texture=renderer.texture(c,1,1,c.width*c.height);
  renderer.setTextureDetail(texture,0,true);renderer.perspectiveTextures.add(texture);
  return {texture};
}

// Ordered from the visible front to the rear of each irregular footprint.
// Graphics have a dedicated front face; the returns use metric window tiling.
// Relative sightlines from the Hachiko approach follow Tokyu's plaza
// diagram (2018-12-20, appendix p.2). Distances fit the fictional race.
const corners=[
  {front:'qfront',side:'wired-glass',frontEdges:5,h:1855,
    plan:[[-2120,2730],[-1350,2260],[-1000,2125],[-770,2090],[-634,2120],[-565,2185],[-565,3340],[-2120,3500]]},
  {front:'shibuya-bookcorner',side:'showa-tile',h:1250,crownV:.172,
    plan:[[-2670,1455],[-1750,1330],[-2040,1660],[-2745,1810]]},
  {front:'shibuya-clinic',side:'hotel-tile',h:1475,crownV:.274,
    plan:[[-3650,1200],[-2678,1443],[-2760,1820],[-3760,1700]]},
  {front:'magnet',side:'steel',returnArt:'mall-screens',returnFace:3,h:1630,plan:[[686,1210],[2085,1550],[2085,2860],[686,2640]]},
  {front:'sign-stack',side:'stone',returnArt:'media',returnFace:3,h:1340,plan:[[625,3750],[1840,4100],[1840,5090],[625,4900]]},
  {front:'music-tower',side:'brick',h:930,plan:[[-1800,3580],[-890,3450],[-920,4220],[-1840,4390]]},
  // Two near corners look back across the scramble. Leave the diagonal
  // crossing and the western pedestrian forecourt clear.
  {front:'station-vision',side:'stone',returnArt:'fashion',returnFace:1,h:967,
    plan:[[-2820,-2110],[-1250,-2000],[-1190,-740],[-2780,-735]]},
  {front:'station-wing',side:'steel',returnArt:'station-wing',returnFace:3,h:660,plan:[[1290,-1890],[2520,-1670],[2480,-90],[1240,-365]]},
  {front:'mall-screens',side:'stone',h:1250,plan:[[2130,1570],[3110,1860],[3110,2910],[2130,2620]]},
  {front:'center-gai',side:'glazing',h:1070,plan:[[-4500,1220],[-3710,1050],[-3790,1540],[-4590,1740]]},
];
// UV heights of the actual lintels in each authored elevation, measured
// above the ground edge. The entrance crop is scaled independently of the LED.
const doorFraction={qfront:.105,'station-wing':.10,'center-gai':.147,magnet:.118,fashion:.115,
  'music-tower':.106,'mall-screens':.167,'station-vision':.083,'sign-stack':.105,media:.11,
  'shibuya-bookcorner':.115,'shibuya-clinic':.128};
const sideTint=[.80,.82,.85,1];
const faceLight=[1,1,1,1];
// The glass elevation wraps the prow of QFRONT. The lower/upper glass
// floors are separate from the Q's Eye screen, which keeps its 16:9 face.
const qfrontLobby=EDO_DOOR_CLEAR_HEIGHT*.20/doorFraction.qfront;
const qfrontBands=[[qfrontLobby,1,.80],[201,.80,.645],
  [244,.692,.521],[244,.738,.569],[244,.704,.523],[244,.675,.511],
  [518,.518,.066],[186,.14,0]];
const qfrontHeight=qfrontBands.reduce((sum,[height])=>sum+height,0);
const shopLobby=1.65*EDO_DOOR_CLEAR_HEIGHT;
const modiPlan=[[-2060,5160],[-1240,4740],[-1030,4680],[-876,4680],[-755,4735],[-695,4855],
  [-695,5770],[-2060,5870]];
for(const c of corners){
  const n=c.frontEdges??1;
  const chain=[0];
  for(let i=0;i<n;i++)chain.push(chain[i]+Math.hypot(c.plan[i+1][0]-c.plan[i][0],c.plan[i+1][1]-c.plan[i][1]));
  c.frontU=chain.map(s=>s/chain[n]);
}
// Follow the oblique pedestrian lane behind the arch. QFRONT occupies
// the nearest corner on its north side; shops begin beyond the corner.
const centerGaiRow=[
  [-1,445,890,'books','showa-tile',565,.44],[-1,914,1450,'soba','stucco',710,.66],
  [-1,1460,2080,'media-store','brick',940,.71],[-1,2105,2650,'boutique','glazing',680,.77],
  [1,475,1000,'kusuri','hotel-tile',590,.74],[1,1010,1585,'coffee','wired-glass',835,.42],
  [1,1600,2160,'izakaya','showa-tile',655,.66],[1,2180,2660,'bakery','stucco',815,.44],
];
function centerGaiEntrance(near,project,paint){
  const ground=shibuya.center+1390/256,x=-1400;
  const point=(t,y,back=0)=>project(ground+(t*.68+back*.73)/256,x+t*.73-back*.68,y);
  for(const [side,from,to,shop,wall,top,door] of centerGaiRow){
    const t=side*260,outer=t+side*335;
    const start=Math.max(from,((near-ground)*256-t*.68)/.73);
    if(start>=to)continue;
    const height=EDO_DOOR_CLEAR_HEIGHT/door;
    const bayWidth=height*(door>.5?2:1),mid=(from+to)/2;
    const u=s=>.5+side*(s-mid)/bayWidth;
    const wallFace=(a,b,lo,hi,skin,uv)=>paint([point(t,hi,a),point(t,hi,b),point(t,lo,b),point(t,lo,a)],
      faceLight,skin,uv);
    const tile=(a,b,lo,hi)=>wallFace(a,b,lo,hi,wall,
      [[(a-from)/350,1-(hi-lo)/350],[(b-from)/350,1-(hi-lo)/350],[(b-from)/350,1],[(a-from)/350,1]]);
    const a=Math.max(start,mid-bayWidth/2),b=Math.min(to,mid+bayWidth/2);
    tile(start,to,height,top);
    if(a>start)tile(start,a,0,height);
    if(b<to)tile(b,to,0,height);
    if(b>a)wallFace(a,b,0,height,shop,[[u(a),0],[u(b),0],[u(b),1],[u(a),1]]);
    if(start===from&&ground+(Math.min(outer,t)*.68+from*.73)/256>=near){
      paint([point(outer,top,from),point(t,top,from),point(t,0,from),point(outer,0,from)],sideTint,wall,
        [[0,1-top/350],[1,1-top/350],[1,1],[0,1]]);
    }
  }
  if(ground-1.5<near)return;
  const body=[.55,.57,.57,1],lit=[.79,.81,.79,1],shade=[.37,.39,.39,1];
  for(const sign of [-1,1]){
    const curve=t=>[sign*(226-137*(1-Math.cos(t))),248+139*Math.sin(t)];
    const tube=(a,b,r)=>{
      const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
      const nx=-dy*r/length,ny=dx*r/length;
      for(const [l,h,color] of [[-1,-.52,shade],[-.52,.44,body],[.44,1,lit]]){
        paint([point(a[0]+l*nx,a[1]+l*ny),point(b[0]+l*nx,b[1]+l*ny),
          point(b[0]+h*nx,b[1]+h*ny),point(a[0]+h*nx,a[1]+h*ny)],color,null);
      }
    };
    tube([sign*226,4],[sign*226,248],9);
    tube([sign*226,4],[sign*226,34],13);
    for(let i=0;i<9;i++)tube(curve(i*.147),curve((i+1)*.147),7.6);
    tube([sign*222,269],[sign*224,269],13);
  }
  paint([point(-220,272),point(220,272),point(220,222),point(-220,222)],faceLight,'shibuya-arch');
}

// MODI sits up the shopping street. Its fins and cylindrical crown stand clear
// of the glazed facade, so they turn and overlap as the player passes.
function drawModi(near,limit,project,paint){
  if(near>=119||limit<=114)return;
  const face=(a,b,lo,hi,skin,tint=faceLight,u0=0,u1=1,v0=0,v1=1)=>{
    const s0=shibuya.center+a[1]/256,s1=shibuya.center+b[1]/256;
    if(Math.max(s0,s1)<=near||Math.min(s0,s1)>=limit)return;
    const t0=s0<near?(near-s0)/(s1-s0):0,t1=s1<near?(near-s0)/(s1-s0):1;
    const at=(t,y)=>project(s0+(s1-s0)*t,a[0]+(b[0]-a[0])*t,y);
    const u=t=>u0+(u1-u0)*t;
    paint([at(t0,hi),at(t1,hi),at(t1,lo),at(t0,lo)],tint,skin,
      [[u(t0),v0],[u(t1),v0],[u(t1),v1],[u(t0),v1]]);
  };
  const podium=315,eave=1330;
  for(let i=0;i<modiPlan.length;i++){
    const a=modiPlan[i],b=modiPlan[(i+1)%modiPlan.length];
    const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
    face(a,b,-15,podium,'wired-glass',sideTint,0,length/346);
    face(a,b,podium,eave,'glazing',sideTint,0,length/335,1-(eave-podium)/335,1);
    const point=(t,out)=>[a[0]+dx*t+dz/length*out,a[1]+dz*t-dx/length*out];
    const fins=Math.max(1,Math.round(length/105));
    for(let j=0;j<fins;j++){
      const t=j/fins,w=22/length,front=point(t,9),end=point(t+w,9);
      face(front,end,podium,eave,'stone',faceLight,.35,.42,.06,2.8);
      face(end,point(t+w,0),podium,eave,null,[.46,.47,.48,1]);
    }
    face(point(0,12),point(1,12),eave-12,eave+9,null,[.70,.70,.71,1]);
    if(i===2||i===3)face(point(0,2),point(1,2),0,EDO_DOOR_CLEAR_HEIGHT/.71,'boutique');
  }
  const point=(angle,r)=>[-995+r*Math.sin(angle),4955-r*Math.cos(angle)];
  for(let i=0;i<16;i++){
    const a=-Math.PI+i*Math.PI/8,b=a+Math.PI/8;
    // The lettering occupies the arc facing the scramble.
    const u=t=>(t+Math.PI/2)/Math.PI;
    const front=Math.abs((a+b)*.5)<Math.PI/2;
    face(point(a,240),point(b,240),eave,1805,front?'shibuya-modi-crown':'steel',
      faceLight,front?u(a):0,front?u(b):.22);
    face(point(a,243),point(b,243),1805,1824,null,[.37,.40,.42,1]);
    if(i%2===0){
      face(point(a,220),point(a+.035,220),1824,1904,null,[.37,.40,.42,1]);
      face(point(a,220),point(b+Math.PI/8,220),1894,1904,null,[.50,.52,.53,1]);
    }
  }
}
// Local billboard frames run continuously around the station corner. Clip
// both faces in station space and keep a fixed UV seam as the rider passes.
function drawApproachScreens(near,limit,project,paint,tick){
  if(near>95.8||limit<87)return;
  const rim=[.13,.15,.18,1],lamp=[1,.91,.77,1],screen=[1.08,1.06,1.04,1];
  function sheet(a,b,lo,hi,color,skin,uv=[0,0,1,1]){
    const s=96+a[1]/256,t=96+b[1]/256;
    if(Math.max(s,t)<=near||Math.min(s,t)>limit)return;
    const l=s<near?(near-s)/(t-s):0,r=t<near?(near-s)/(t-s):1;
    const at=(f,y)=>project(s+(t-s)*f,a[0]+(b[0]-a[0])*f,y);
    const u=f=>uv[0]+(uv[2]-uv[0])*f;
    paint([at(l,hi),at(r,hi),at(r,lo),at(l,lo)],color,skin,
      [[u(l),uv[1]],[u(r),uv[1]],[u(r),uv[3]],[u(l),uv[3]]]);
  }
  // The station arcade and bilingual Hachiko sign stay below the screen.
  const plans=[
    [[1210,-430],[1217,-1830],[1310,-1930],[2460,-1725]],
    [[-2720,-2150],[-1300,-2055],[-1197,-1965],[-1147,-790]]
  ];
  for(const [side,plan] of plans.entries()){
    const lo=side?1194:660,hi=side?1642:1290;
    const swap=Math.floor((tick+side*142)/285)%2;
    const source=swap?'station-vision':'mall-screens';
    const crop=swap?[.015,.01,.985,.425]:[.05,.092,.93,.305];
    const second=swap?'mall-screens':'media';
    const secondCrop=swap?[.04,.335,.93,.612]:[.105,.18,.874,.554];
    for(let i=0;i<3;i++){
      const a=plan[i],b=plan[i+1];
      sheet(a,b,lo-36,lo,rim);sheet(a,b,hi,hi+29,rim);
      sheet(a,b,lo-39,lo-32,lamp);
      if(i===1){
        sheet(a,b,lo,hi,rim);
        for(let j=0;j<10;j++)sheet(a,b,lo+17+j*(hi-lo)/10,lo+23+j*(hi-lo)/10,[.96,.43,.26,1]);
      }else if(i===0)sheet(a,b,lo,hi,screen,source,crop);
      else sheet(a,b,lo,hi,screen,second,secondCrop);
    }
    // The return faces point across the intersection toward QFRONT and MAGNET.
    const back=side?[[-1147,-790],[-2780,-775]]:[[2460,-120],[1210,-430]];
    sheet(...back,lo,hi,screen,second,secondCrop);
    sheet(...back,hi,hi+29,rim);
    if(side)sheet([-2780,-775],[-2720,-2150],lo-36,hi+29,rim);
    else sheet([2460,-1725],[2460,-120],lo-36,hi+29,rim);
  }
}
export function drawShibuya(near,limit,project,paint,sprite,tick=0){
  const {center,first,last,edge}=shibuya;
  if(near>=last||limit<=first)return;
  const light=faceLight;
  const uv=(s,x)=>[(x+edge)/(edge*2),(last-s)/(last-first)];
  for(let a=Math.max(first,near);a<Math.min(limit,last);){
    const b=Math.min(Math.floor(a)+1,last);
    for(const [l,r] of [[-edge,-500],[-500,500],[500,edge]]){
      paint([project(b,l,0),project(b,r,0),project(a,r,0),project(a,l,0)],light,'junction',
        [uv(b,l),uv(b,r),uv(a,r),uv(a,l)],1);
    }
    a=b;
  }
  for(const {plan,h:referenceHeight,front,frontU,side,returnArt,returnFace,crownV} of corners){
    const h=front==='qfront'?qfrontHeight:shopLobby+(referenceHeight-188)*1.16;
    const roof=crownV?h-(h-shopLobby)*crownV/(1-1.65*doorFraction[front]):h;
    for(let k=0;k<plan.length;k++){
      const [x0,z0]=plan[k],[x1,z1]=plan[(k+1)%plan.length];
      const a=center+z0/256,b=center+z1/256;
      if(Math.max(a,b)<=near||Math.min(a,b)>=limit)continue;
      const t0=a<near?(near-a)/(b-a):0,t1=b<near?(near-a)/(b-a):1;
      const at=(t,y)=>project(a+(b-a)*t,x0+(x1-x0)*t,y);
      const width=Math.hypot(x1-x0,z1-z0);
      const panel=(from,to,base,top,skin,unit,tint)=>{
        const l=Math.max(from,t0),r=Math.min(to,t1);
        if(l>=r||top<=base)return;
        const u=t=>(t-from)*width/unit;
        const v=1-(top-base)/unit;
        paint([at(l,top),at(r,top),at(r,base),at(l,base)],tint,skin,
          [[u(l),v],[u(r),v],[u(r),1],[u(l),1]]);
      };
      const primary=k<frontU.length-1;
      if(primary||k===returnFace){
        const skin=primary?front:returnArt;
        const uStart=primary?frontU[k]:0,uEnd=primary?frontU[k+1]:1;
        const u=t=>uStart+(uEnd-uStart)*t;
        const band=(base,top,vBase,vTop,l=t0,r=t1,tint=light)=>{
          if(r>l&&top>base)paint([at(l,top),at(r,top),at(r,base),at(l,base)],tint,skin,
            [[u(l),vTop],[u(r),vTop],[u(r),vBase],[u(l),vBase]]);
        };
        if(skin==='qfront'){
          // Fit the low LED *into* the glass wall. The native road projection
          // changes scale at individual stations, so coplanar overlaid quads
          // with different diagonals can cut dark triangular holes in an ad.
          const screenLeft=.22,screenRight=.83,screenBase=565,screenTop=983;
          const l=Math.max(t0,(screenLeft-uStart)/(uEnd-uStart)),r=Math.min(t1,(screenRight-uStart)/(uEnd-uStart));
          let y=0;
          for(const [height,bottomV,topV] of qfrontBands){
            const top=y+height;
            const glass=bottomV<.75&&bottomV>.6?[.60,.67,.70,1]:light;
            if(r<=l||y>=screenTop||top<=screenBase)band(y,top,bottomV,topV,t0,t1,glass);
            else{
              const lo=Math.max(y,screenBase),hi=Math.min(top,screenTop);
              const v=h=>bottomV+(topV-bottomV)*(h-y)/height;
              band(y,lo,bottomV,v(lo),t0,t1,glass);
              band(lo,hi,v(lo),v(hi),t0,l,glass);
              band(lo,hi,v(lo),v(hi),r,t1,glass);
              band(hi,top,v(hi),topV,t0,t1,glass);
            }
            y+=height;
          }
          if(l<r){
            const v=t=>(u(t)-screenLeft)/(screenRight-screenLeft);
            paint([at(l,screenTop),at(r,screenTop),at(r,screenBase),at(l,screenBase)],faceLight,'shibuya-city-vision',
              [[v(l),0],[v(r),0],[v(r),1],[v(l),1]]);
          }
        }else{
          const split=1-1.65*doorFraction[skin];
          band(0,shopLobby,1,split);
          band(shopLobby,h,split,0);
        }
        // A short stone plinth reaches under the pavement on graded lots.
        panel(0,1,-15,0,'stone',310,sideTint);
      }else panel(0,1,-15,roof,side,350,sideTint);
      if(front==='station-wing'&&k===returnFace){
        // Wrap a slim concourse canopy around the Hachiko side, projecting
        // out toward the tactile paving. The fascia reads from north to south.
        const offset=(t,d,y)=>project(a+(b-a)*t,x0+(x1-x0)*t-d,y);
        const panel=(left,right,out,back,hi,lo,color,skin)=>{
          const l=Math.max(t0,left),r=Math.min(t1,right);
          if(r<=l)return;
          const u=t=>(t-left)/(right-left);
          paint([offset(l,out,hi),offset(r,out,hi),offset(r,back,lo),offset(l,back,lo)],color,skin,
            [[u(l),0],[u(r),0],[u(r),1],[u(l),1]]);
        };
        const zinc=[.67,.7,.69,1],dark=[.2,.25,.28,1];
        panel(.08,.94,175,0,195,189,dark);
        panel(.08,.94,175,175,211,195,zinc);
        panel(.08,.94,177,177,202,195,[.12,.48,.24,1]);
        panel(.32,.87,174,174,357,211,light,'hachiko-gate');
        for(const t of [.1,.31,.52,.73,.92]){
          panel(t,t+.014,133,133,191,0,zinc);
          panel(t,t+.006,135,135,191,0,dark);
        }
      }
      if(primary&&(front==='qfront'||front==='magnet')){
        // Follow the glass prow with a projecting zinc canopy and a
        // recessed roof terrace. Every segment shares its neighbour's edge.
        const offset=(t,d,y)=>project(a+(b-a)*t-d/256,x0+(x1-x0)*t,y);
        const strip=(d1,y1,d2,y2,c,skin,uv)=>paint([offset(t0,d1,y1),offset(t1,d1,y1),
          offset(t1,d2,y2),offset(t0,d2,y2)],c,skin,uv);
        const eave=front==='qfront'?qfrontLobby:shopLobby;
        strip(58,eave+14,58,eave,[.83,.8,.72,1]);
        strip(58,eave,0,eave-5,[.22,.25,.26,1]);
        strip(6,h,6,h-19,[.68,.68,.66,1]);
        strip(-19,h+76,-19,h,[.31,.44,.52,.75]);
        strip(-19,h+84,-19,h+76,[.77,.79,.79,1]);
        if(front==='magnet'){
          strip(-33,h+232,-33,h+88,faceLight,'station-crown',[[0,.51],[1,.51],[1,1],[0,1]]);
          for(let n=0;n<9;n++){
            const t=n/9;
            if(t<t0||t>t1)continue;
            paint([offset(t,-17,h+88),offset(t+.006,-17,h+88),offset(t+.006,-17,h),offset(t,-17,h)],[.19,.22,.23,1]);
          }
        }
      }
    }
    if(crownV){
      // The advertised top storey is a thin roof sign. Its ends and back
      // stay visible when the race camera passes the centre of the facade.
      const [a,b]=plan,dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
      const off=[-dz*39/length,dx*39/length];
      const at=(v,depth,y)=>project(center+(v[1]+off[1]*depth)/256,v[0]+off[0]*depth,y);
      const reaches=v=>center+v[1]/256>near&&center+v[1]/256<limit;
      for(const v of [a,b])if(reaches(v))paint([at(v,0,h),at(v,1,h),at(v,1,roof),at(v,0,roof)],sideTint,'steel');
      if(reaches(a)&&reaches(b))paint([at(b,1,h),at(a,1,h),at(a,1,roof),at(b,1,roof)],sideTint,'steel',
        [[0,0],[length/225,0],[length/225,(h-roof)/225],[0,(h-roof)/225]]);
      if(front==='shibuya-bookcorner'&&reaches(a)&&reaches(b)){
        const frame=(t0,t1,z,lo,hi,skin,tint)=>{const a0=[a[0]+dx*t0,a[1]+dz*t0],a1=[a[0]+dx*t1,a[1]+dz*t1];
          paint([at(a0,z,hi),at(a1,z,hi),at(a1,z,lo),at(a0,z,lo)],tint,skin);};
        const silver=[.44,.46,.47,1];
        for(const t of [-.46,-.19,.08])frame(t,t+.012,4,h-150,h+290,null,silver);
        frame(-.48,.115,4,h+59,h+315,'shibuya-roof-pair',faceLight);
      }
    }
  }
  drawApproachScreens(near,limit,project,paint,tick);
  drawModi(near,limit,project,paint);
  centerGaiEntrance(near,project,paint);
  const lightPhase=shibuyaVehicleLight(tick);
  for(const [x,z] of [[-695,-660],[735,-535],[-686,940],[710,980]]){
    const s=center+z/256;
    sprite('signal',s,x,300);
    if(s<near||lightPhase==='green')continue;
    // On the signal photograph each lamp is recessed in a black visor.
    // Change the lens alone so the housing and highlights remain intact.
    const unit=300/467;
    for(const [sourceX,cell] of [[253,0],lightPhase==='red'?[356,2]:[305,1]]){
      const cx=x+(sourceX-196)*unit,cy=15+(467-53)*unit;
      const u=cell/3;
      paint([project(s,cx-20*unit,cy+22*unit),project(s,cx+20*unit,cy+22*unit),
        project(s,cx+20*unit,cy-22*unit),project(s,cx-20*unit,cy-22*unit)],faceLight,'junction-lenses',
        [[u,0],[u+1/3,0],[u+1/3,1],[u,1]],2);
    }
  }
}
export function shibuyaSpectators(cast,roadRoute){
  const corners=[[-720,-830,-45,5],[740,-740,49,7],[-685,1100,-35,12],[740,935,44,10],[-1620,748,-49,5]];
  return corners.flatMap(([x,z,dx,dz],c)=>Array.from({length:c===2?5:4},(_,i)=>{
    const row=Math.floor(i/3),col=i%3;
    return {id:'edo-crossing-'+c+'-'+i,model:cast.spectators[(11*c+7*i+row)%cast.spectators.length],kind:'person',
      plaza:true,roadRoute,progress:Math.round((shibuya.center*256)+z+col*dz+row*53+(i*13%23)),
      lateral:(x+col*dx+Math.sign(x)*(row*53+(i*11%17)))*256,height:0,heading:0,facingMirror:x>0,
      action:'Stnd',actionTick:i*7,contact:{type:32}};
  }));
}

// Each crossing releases small groups in staggered waves from both ends. Short
// crossings clear earlier; the next release still shares one junction clock.
export function shibuyaWalkers(cast,roadRoute){
  const leg=scrambleLeg, origin=shibuya.center*256;
  let identity=0;
  return crossings.flatMap(({a,b,count,sideView},path)=>{
    const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
    return Array.from({length:count},(_,i)=>{
      const serial=identity++,reverse=i%2,rank=Math.floor(i/2);
      const lane=(reverse?-1:1)*(16+(rank*29+path*7)%75);
      const xOffset=-dz/length*lane,zOffset=dx/length*lane;
      const start=reverse?b:a,end=reverse?a:b;
      // At the kerb the following rows wait farther back on the sidewalk.
      const queue=38+Math.floor(rank/2)*49+(serial%3)*9;
      const lead=(reverse?-1:1)*queue/length;
      const x0=Math.round(start[0]+xOffset-dx*lead),x1=Math.round(end[0]+xOffset+dx*lead);
      const z0=origin+Math.round(start[1]+zOffset-dz*lead),z1=origin+Math.round(end[1]+zOffset+dz*lead);
      const steps=Math.round((length+2*queue)/(1.58+((rank+path)%4)*.06));
      const departure=Math.floor(rank/3)*208+rank%3*41+path*17+reverse*23;
      const model=sideView?cast.profiles[(i+path*3)%cast.profiles.length]:
        cast.spectators[(serial*7+path*3)%cast.spectators.length];
      return {id:'edo-scramble-walker-'+serial,model,kind:'person',plaza:true,roadRoute,
        contact:{type:32},height:0,heading:0,progress:Math.floor((z0+z1)/2),
        travel:Math.ceil(Math.abs(z1-z0)/2)+1,phase:(2*leg+scrambleOffset-departure)%(2*leg),
        crosswalk:{path,x0,x1,z0,z1,steps,leg}};
    });
  });
}
