import {nycBridgeAt} from './nyc-bridges.js?v=1.49';
// Times Square furniture is placed in road space and sorted with the City render queue.
export function drawManhattanStreetlamps(scene, data, surface) {
  const route = data.routeSet.variants[0];
  const start = Math.max(0,Math.ceil((scene.cameraProgress/256-55)/9));
  const end = Math.min(data.finishSample-3,scene.cameraProgress/256+36);
  for(let i=start, sample=55+start*9;sample<end;sample+=9,i++){
    if(nycBridgeAt(data,sample)||(sample-66+36)%36<6)continue;
    const side=i%2?1:-1;
    const nearJunction=data.nativeTimesIntersections.some(({progress})=>Math.abs(progress-sample*256)<560);
    if(nearJunction||route.surface[sample*6+4]&32)continue;
    const curb=side===1?620+data.timesSquareFork.gapBySample[sample]:-610;
    const p=sample*256;
    const point=(x,y,z=0)=>scene.architecture(p+z,x*256,y*256,route);
    const draw=(points,color)=>{
      if(points.every(Boolean))surface(points,color,undefined,Math.min(...points.map(p=>p.depth)));
    };
    const post=(bottom,top,foot,head,color)=>draw([
      point(curb-head,top),point(curb+head,top),point(curb+foot,bottom),point(curb-foot,bottom)],color);
    const arm=[
      [curb,395,5],[curb-side*23,443,4.6],[curb-side*63,474,4.0],
      [curb-side*116,489,3.5],[curb-side*166,487,3.1],[curb-side*201,474,2.8],
    ];
    post(20,38,16,12,[.36,.39,.40,1]);
    post(38,103,10,9,[.46,.49,.51,1]);
    post(103,415,8.5,4.6,[.50,.54,.56,1]);
    draw([point(curb-2,417,-1),point(curb+.8,417,-1),point(curb+1,40,-1),point(curb-3,40,-1)],[.67,.70,.71,1]);
    post(54,83,2,2,[.27,.29,.30,1]);
    for(let k=1;k<arm.length;k++){
      const [x,y,a]=arm[k-1],[u,v,b]=arm[k];
      draw([point(x,y+a),point(u,v+b),point(u,v-b),point(x,y-a)],[.50,.55,.58,1]);
    }
    const lamp=curb-side*201;
    draw([point(lamp-side*21,480,-15),point(lamp+side*12,480,-15),
      point(lamp+side*17,473,-15),point(lamp-side*28,470,-15)],[.34,.39,.42,1]);
    draw([point(lamp-side*24,470,-16),point(lamp+side*11,473,-16),
      point(lamp+side*7,468,-16),point(lamp-side*20,466,-16)],[.83,.83,.70,1]);
  }
}

function signalCorner(route,progress,side){
  let station=progress+side*320;
  for(let i=0;i<8;i++,station+=side*128){
    const k=Math.floor(station/256);
    if(!(route.surface[k*6+4]&56)&&!(route.surface[(k+1)*6+4]&56))break;
  }
  return station;
}

export function referenceSignals(data,art){
  const route=data.routeSet.variants[0],signals=[];
  for(const junction of data.nativeTimesIntersections){
    if(!junction.street||junction.street==='W 47 St')continue;
    const progress=signalCorner(route,junction.progress,1);
    const sample=progress>>8;
    if(sample<1||sample>=route.sampleCount-1||nycBridgeAt(data,sample))continue;
    junction.referenceMast=true;
    signals.push({...art,id:'junction-mast-'+progress,kind:'signal-mast',roadRoute:route,progress,
      lateral:junction.westCurb*256,height:20*256,street:junction.street,phaseOffset:junction.phaseOffset});
  }
  return signals;
}

export function drawTimesStreet(scene, data, tick, surface, paint, referenceMasts=false) {
  const route = data.routeSet.variants[0];
  const project = (progress, x, y) => scene.architecture(progress, x * 256, y * 256, route);
  const silver = [.39, .43, .45, 1], litSteel = [.55, .58, .60, 1];
  const yellow = [.89, .62, .18, 1], yellowSide = [.57, .37, .095, 1];
  const dark = [.11, .105, .09, 1], greenSign = [.10, .32, .25, 1];
  const lamps = [[1, .18, .055, 1], [1, .64, .09, 1], [.12, .83, .49, 1]];
  const lensRadius=.1524*256/data.metresPerSample;
  const directionToStreet=scene.direction??1;
  let count = 0;

  for (const {progress, lateral} of data.nativeTimesBollards ?? []) {
    const distance=(progress-scene.cameraProgress)*directionToStreet;
    if(distance<48||distance>31*256)continue;
    const ring=(y,r)=>Array.from({length:8},(_,i)=>{
      const a=(i+.5)*Math.PI/4;
      return project(progress+Math.sin(a)*r*.6,lateral+Math.cos(a)*r,y);
    });
    let lower=ring(20,9);
    for(const [y,r] of [[27,7.6],[62,7.6],[66,5.8],[67,4.8]]){
      const upper=ring(y,r);
      for(let i=0;i<8;i++){
        const k=(i+1)%8,a=upper[i],corners=[a,upper[k],lower[k],lower[i]];
        if(corners.every(Boolean))surface(corners,i%3===1?litSteel:silver,undefined,a.depth);
      }
      lower=upper;
    }
    const center=project(progress,lateral,67);
    for(let i=0;i<8&&center;i+=2){
      const corners=[center,lower[i],lower[i+1],lower[(i+2)%8]];
      if(corners.every(Boolean))surface(corners,litSteel,undefined,center.depth);
    }
  }

  for (const junction of data.nativeTimesIntersections) {
    const {progress, eastCurb, westCurb, approach, street, phaseOffset} = junction;
    const distance = (progress - scene.cameraProgress)*directionToStreet;
    if (distance < 90 || distance > 57 * 256) continue;
    // The zebra bands end at +245 / -207. Mount each mast beyond them
    // on a closed sidewalk segment rather than in the side street opening.
    const far=signalCorner(route,progress,1),near=signalCorner(route,progress,-1);
    const point = (p,x,y) => project((p>0?far-103:near+110)+p,x,y);
    const phase = (tick + phaseOffset) % 1560;
    const active = phase < 780 ? 0 : phase < 1380 ? 2 : 1;
    const atDepth = (points, color, texture) => {
      if (points.some(p => !p)) return;
      surface(points, color, texture, Math.min(...points.map(p => p.depth)));
    };
    const face = (p, left, right, bottom, top, color, texture) =>
      atDepth([point(p, left, top), point(p, right, top),
        point(p, right, bottom), point(p, left, bottom)], color, texture);
    const line = (p, x, y, q, u, v, radius, color) => {
      const a = point(p, x, y), b = point(q, u, v), edge = point(p, x + radius, y);
      if (!a || !b || !edge) return;
      const span = Math.hypot(b.x - a.x, b.y - a.y);
      if (span < .01) return;
      const weight = Math.max(.38, Math.min(8, Math.abs(edge.x - a.x)));
      const nx = (b.y - a.y) / span * weight, ny = (a.x - b.x) / span * weight;
      const shifted = (p, sign) => ({x:p.x + nx * sign, y:p.y + ny * sign, depth:p.depth});
      atDepth([shifted(a, 1), shifted(b, 1), shifted(b, -1), shifted(a, -1)], color);
    };
    const armTube=(start,end,baseRadius,tipRadius)=>{
      const [p,x,y]=start,[q,u,v]=end,length=Math.hypot(u-x,v-y);
      const nx=(v-y)/length,ny=(x-u)/length;
      const section=(station,lateral,height,radius)=>Array.from({length:6},(_,i)=>{
        const angle=i*Math.PI/3,r=radius*Math.cos(angle);
        return point(station+.64*radius*Math.sin(angle),lateral+nx*r,height+ny*r);
      });
      const a=section(p,x,y,baseRadius),b=section(q,u,v,tipRadius);
      const steel=[silver,litSteel,[.49,.51,.51,1],[.32,.35,.36,1]];
      for(let i=0;i<6;i++){
        const j=(i+1)%6;
        atDepth([a[i],b[i],b[j],a[j]],steel[i%4]);
      }
    };
    const solid = (p,x,w,d,lo,hi,color,sideColor) => {
      face(p-d,x-w,x+w,lo,hi,color);
      for(const side of [-1,1]){
        const z=x+w*side;
        atDepth([point(p-d,z,hi),point(p+d,z,hi),point(p+d,z,lo),point(p-d,z,lo)],sideColor);
      }
      atDepth([point(p-d,x-w,hi),point(p-d,x+w,hi),point(p+d,x+w,hi),point(p+d,x-w,hi)],sideColor);
    };
    const lens = (p,x,y,r,color,segments) => {
      const ring=Array.from({length:segments},(_,i)=>{
        const a=(i+.5)*Math.PI*2/segments;
        return point(p,x+Math.cos(a)*r,y+Math.sin(a)*r);
      });
      const center=point(p,x,y);
      for(let i=0;i<segments;i+=2)
        atDepth([center,ring[i],ring[(i+1)%segments],ring[(i+2)%segments]],color);
    };
    const signal = (p, x, top) => {
      const sections=distance<16*256?16:8;
      const nose=d=>p-d*directionToStreet;
      // Three separate cast housings share a thin rear mounting rail.
      // The amber rim is visible around each lens and along each curved side.
      line(p+3,x,top,p+3,x,top-68,2.3,yellowSide);
      for (let i = 0; i < 3; i++) {
        const y = top - 11 - 24 * i;
        const profile=(angle,radius,depth)=>point(depth,x+Math.cos(angle)*radius,y+Math.sin(angle)*radius);
        for(let j=0;j<sections;j++){
          const a=j*Math.PI*2/sections,b=(j+1)*Math.PI*2/sections;
          atDepth([profile(a,9.7,nose(-4)),profile(b,9.7,nose(-4)),profile(b,11.4,nose(4)),profile(a,11.4,nose(4))],
            Math.sin((a+b)/2)>.25?yellow:yellowSide);
        }
        lens(nose(4.5),x,y,11.2,yellow,sections);
        lens(nose(5),x,y,9.4,[.075,.071,.062,1],sections);
        lens(nose(6),x,y,lensRadius,i===active?lamps[i]:[.116,.115,.09,1],sections);
        if(i===active){
          const shine=i===2?[.43,1,.69,.66]:i===0?[1,.51,.28,.66]:[1,.83,.39,.66];
          lens(nose(7),x-1.2,y+1.5,3.9,shine,8);
        }else if(sections===16){
          lens(nose(6.5),x-1,y+1.2,2.6,[.24,.23,.18,.51],8);
        }
        const hood = (step, front) => {
          const angle=-.1+(Math.PI+.2)*step/8;
          const depth=nose(front?8+9*Math.pow(Math.max(0,Math.sin(angle)),.52):4.7);
          return profile(angle,front?10.6:10.1,depth);
        };
        for(let j=0;j<8;j++)
          atDepth([hood(j,false),hood(j+1,false),hood(j+1,true),hood(j,true)],
            j>=2&&j<=4?[.21,.192,.15,1]:[.083,.078,.068,1]);
      }
    };

    // Opposite corners. The west pole cantilevers over the avenue, while
    // the east side has a shorter curbside head and the crossing controls.
    const main = westCurb, arm = approach;
    // NYC M-2A mast, transformer base, arm tie and a suspended tunnel-visor head.
    const footing=(p,x)=>{
      const pad=[[-10,-10],[10,-10],[10,10],[-10,10]];
      const top=pad.map(([dx,dz])=>point(p+dz,x+dx,26));
      const base=pad.map(([dx,dz])=>point(p+dz,x+dx,19));
      atDepth(top,litSteel);atDepth([top[0],top[1],base[1],base[0]],silver);
    };
    const mast=(p,x,top)=>{
      footing(p,x);
      const points=(y,r)=>Array.from({length:8},(_,i)=>{
        const a=(i+.5)*Math.PI/4;
        return point(p+Math.sin(a)*r,x+Math.cos(a)*r,y);
      });
      const paintRows=[[.30,.33,.34,1],silver,litSteel,[.46,.49,.49,1]];
      let bottom=points(26,9.8);
      for(const [y,r] of [[58,8.4],[67,5.9],[top,3.9]]){
        const cap=points(y,r);
        for(let i=0;i<8;i++){
          const j=(i+1)%8;
          atDepth([cap[i],cap[j],bottom[j],bottom[i]],paintRows[i%4]);
        }
        bottom=cap;
      }
      face(p-10,x-4,x+4,31,48,[.27,.29,.29,1]);
    };
    const direction=Math.sign(main-arm)||1;
    const bend=arm+(main-arm)*.38;
    const cityLight=street==='W 47 St';
    const armTip=cityLight?371:326;
    if(!(referenceMasts&&junction.referenceMast)){
      mast(103,main,cityLight?449:371);
      // The long arm at W 47th flares upward from the pole. The shorter
      // installations align more closely with their street name blades.
      armTube([103,main,cityLight?278:350],[90,bend,cityLight?350:333],3.3,2.7);
      armTube([90,bend,cityLight?350:333],[76,arm,armTip],2.7,2.15);
      line(103,main,cityLight?395:365,78,arm+direction*40,armTip+5,1.35,[.26,.30,.30,1]);
      line(76,arm,armTip,76,arm,armTip-12,2.0,dark);
      signal(75,arm,armTip-12);
      if(cityLight){
        const sweep=[[0,445,3.6],[22,465,3.2],[52,477,2.9],[87,485,2.5],[119,487,1.9],[153,486,1.6]];
        for(let i=0;i<sweep.length-1;i++){
          const [x,y,r]=sweep[i],[u,v,t]=sweep[i+1];
          armTube([103,main-direction*x,y],[103,main-direction*u,v],r,t);
        }
        const tip=main-direction*149;
        solid(103,tip,11,3.4,482,487,silver,dark);
        face(99,tip-8,tip+8,482,484,[.86,.83,.69,1]);
      }
      if(street){
        const signX=arm+direction*115;
        line(80,signX,330,80,signX,305,2.1,dark);
        face(77,signX-55,signX+55,288,309,greenSign,paint(street).texture);
      }

    }
    const curb=eastCurb;
    mast(-110,curb,338);
    const shortArm=curb+Math.sign(approach-curb)*70;
    armTube([-110,curb,319],[-111,shortArm,312],2.85,2.0);
    line(-111,shortArm,312,-112,shortArm,301,2.7,dark);
    signal(-113,shortArm,301);
    face(-123,curb-42,curb+42,185,205,dark,paint('ONE WAY').texture);
    const crossingTime=Math.ceil((780-phase)/60);
    const pedestrian=active!==0?'HAND':crossingTime>7?'WALK':'HAND '+crossingTime;
    solid(-116,curb,20,4,126,157,yellow,yellowSide);
    face(-121,curb-18,curb+18,128,155,dark,paint(pedestrian).texture);
    solid(-114,curb,4.1,3,92,101,[.62,.53,.36,1],dark);
    count++;
  }
  return count;
}

export function timesStreetSigns(renderer) {
  const textures = new Map();
  return text => {
    if (textures.has(text)) return textures.get(text);
    const icon = text === 'WALK' || text.startsWith('HAND');
    const canvas = document.createElement('canvas');
    canvas.width = icon ? 112 : 256;
    canvas.height = 72;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = icon ? '#1d1c1c' : text === 'ONE WAY' ? '#e7e7de' : '#18523f';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (icon) {
      ctx.fillStyle='#2d2824';ctx.fillRect(61,4,3,64);
      ctx.fillStyle = text === 'WALK' ? '#f5f7e8' : '#ff7430';
      if (text.startsWith('HAND')) {
        for (let i = 0; i < 4; i++) ctx.fillRect(21 + i * 7, 15 + (i % 2) * 4, 5, 28);
        ctx.fillRect(20, 35, 28, 20);
        ctx.fillRect(14, 37, 10, 8);
        if(text.length>4){
          ctx.fillStyle='#ff852e';ctx.font='bold 39px monospace';ctx.textAlign='center';
          ctx.fillText(text.slice(5),87,52);
        }
      } else {
        ctx.beginPath();
        ctx.arc(32, 14, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = ctx.fillStyle;
        ctx.lineWidth = 7;
        for (const [[x, y], [u, v]] of [[[32, 23],[29, 42]],[[29,42],[18,58]],[[29,42],[43,56]],
          [[31,26],[44,36]],[[31,26],[17,37]]]) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(u, v);
          ctx.stroke();
        }
      }
    } else {
      const oneWay = text === 'ONE WAY';
      ctx.strokeStyle = oneWay ? '#202124' : '#a9c6b2';
      ctx.lineWidth = 4;
      ctx.strokeRect(4, 4, 248, 64);
      if (oneWay) {
        ctx.fillStyle = '#202124';
        ctx.beginPath();
        for (const [x,y] of [[13,36],[64,10],[64,20],[241,20],[241,53],[64,53],[64,62]]) ctx.lineTo(x,y);
        ctx.fill();
      }
      ctx.fillStyle = '#f4f3e8';
      ctx.font = oneWay ? 'bold 31px sans-serif' : 'bold 43px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, oneWay ? 145 : 128, 37);
    }
    const sign = {texture:renderer.texture(canvas)};
    renderer.setTextureDetail(sign.texture,0,true);
    textures.set(text, sign);
    return sign;
  };
}
