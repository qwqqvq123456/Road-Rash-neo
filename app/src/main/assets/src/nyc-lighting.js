// Full-size Davit pole: 30 ft high, 8 ft outreach, 22 in transformer base.
// A 1.75 m pedestrian occupies about 160 projection units at source scale.
const unitsPerMetre=160/1.75;
const daylight=[.37,.42,.45,1], highlight=[.49,.55,.57,1], shadow=[.245,.28,.30,1];
const parkMetal=[.14,.18,.165,1], parkLit=[.28,.33,.30,1];

export function lampSite(data,s,side,park){
  const fork=data.timesSquareFork, gap=fork.gapBySample[s]??0;
  const branch=side>0&&gap>0?1:0, route=data.routeSet.variants[branch];
  const roadEdge=route.surface[s*6+(side>0?1:0)],outer=route.surface[s*6+(side>0?3:2)];
  // Between the kerb and outer sidewalk edge, including narrow ramp shoulders.
  let x=roadEdge+side*Math.min(park?142:72,Math.abs(outer-roadEdge)*.68);
  const avenue=data.timesNorthAvenue, center=avenue?.centers[s-avenue.first];
  if(center!=null&&Math.abs(x-center)<395)x=center+side*414;
  const plaza=s>=data.timesSquarePaving.first-2&&s<=data.timesSquarePaving.last;
  return {plaza,id:(park?'park-acorn':'avenue-davit')+'-'+s,kind:'street-lamp',park,side,
    progress:s*256,lateral:x*256,height:route.sideHeights[s*2+(side>0?1:0)]*256,roadRoute:route,
    depthPerMetre:256/data.metresPerSample};
}

export function drawStreetLight(scene,record,draw){
  const {height,lateral,progress,roadRoute,side,park}=record;
  const point=(x,y,z=0)=>scene.architecture(progress+Math.round(z*(record.depthPerMetre??unitsPerMetre)),
    lateral+Math.round(x*unitsPerMetre*256),height+Math.round(y*unitsPerMetre*256),roadRoute);
  const face=(vertices,color)=>{if(vertices.every(Boolean))draw(vertices,color);};
  const ring=(y,r)=>Array.from({length:6},(_,i)=>{
    const a=i*Math.PI/3;return point(r*Math.cos(a),y,r*Math.sin(a));
  });
  const skin=(a,b,colors)=>{
    for(let i=3;i<6;i++){const j=(i+1)%6;face([b[i],b[j],a[j],a[i]],colors[i-3]);}
  };
  const colors=park?[parkMetal,parkLit,parkMetal]:[shadow,highlight,daylight];
  // Base flange sits flush with the paving; the bolts and shaft rise from it.
  const r=park?.23:.32;
  face([point(-r,.004,-r),point(r,.004,-r),point(r+.13,.004,r+.09),point(-r+.09,.004,r+.09)],[.18,.19,.19,.42]);
  let lower=ring(-.02,park?.21:.285);
  for(const [y,r] of (park?[[.08,.21],[.44,.13],[.56,.085],[3.52,.045],[3.65,.12]]:
      [[.075,.285],[.10,.25],[.69,.20],[.79,.12],[7.85,.068]])){
    const upper=ring(y,r);skin(lower,upper,colors);lower=upper;
  }
  if(park){
    const globe=[[3.72,.13],[3.89,.255],[4.13,.22],[4.28,.13]];
    for(const [y,r] of globe){const upper=ring(y,r);skin(lower,upper,[[.69,.69,.58,1],[.88,.86,.73,1],[.78,.78,.67,1]]);lower=upper;}
    const cap=ring(4.32,.16);skin(lower,cap,colors);skin(cap,ring(4.48,.018),colors);return;
  }
  if(record.plaza){
    // The plaza poles in the street photographs fork into two shallow
    // swept blades, mounted above a separate equipment collar.
    const section=(x,y,r)=>[point(x,y+r,-r),point(x,y+r,r),point(x,y-r,r),point(x,y-r,-r)];
    for(const sign of [-1,1]){
      const sweep=[[0,7.82,.078],[.35,8.05,.066],[.85,8.25,.061],[1.52,8.40,.055],[2.25,8.48,.047],[2.91,8.49,.035],[3.36,8.45,.013]];
      for(let i=1;i<sweep.length;i++){
        const [x,y,r]=sweep[i-1],[u,v,q]=sweep[i];
        const a=section(sign*x,y,r),b=section(sign*u,v,q);
        face([a[0],b[0],b[3],a[3]],daylight);
        face([a[3],b[3],b[2],a[2]],shadow);
      }
      const tip=(x,y,z)=>point(sign*x,y,z);
      face([tip(2.87,8.54,-.11),tip(3.44,8.48,-.08),tip(3.48,8.35,-.07),tip(2.89,8.38,-.115)],shadow);
      face([tip(2.89,8.38,-.115),tip(3.48,8.35,-.07),tip(3.48,8.35,.07),tip(2.89,8.38,.115)],highlight);
      face([tip(3.02,8.37,-.079),tip(3.40,8.341,-.049),tip(3.40,8.341,.049),tip(3.02,8.37,.079)],[.86,.88,.79,1]);
    }
    const collar=ring(6.05,.16);skin(collar,ring(6.37,.16),colors);
    skin(ring(6.37,.16),ring(6.44,.08),colors);
    face([point(-.078,.74,-.213),point(.078,.74,-.213),point(.078,.4,-.243),point(-.078,.4,-.243)],shadow);
    return;
  }
  const arm=[[0,7.85],[.07,8.25],[.23,8.56],[.48,8.80],[.81,8.98],[1.21,9.10],[1.66,9.14],[2.10,9.12]];
  for(let i=1;i<arm.length;i++){
    const [a,b]=arm[i-1],[c,d]=arm[i],dx=-(c-a)*side,dy=d-b,len=Math.hypot(dx,dy);
    const r=.068-(i-1)*.004, nx=dy/len*r,ny=-dx/len*r;
    const ax=-side*a,bx=-side*c;
    face([point(ax-nx,b-ny),point(bx-nx,d-ny),point(bx+nx,d+ny),point(ax+nx,b+ny)],daylight);
  }
  const tip=(x,y,z)=>point(-side*x,y,z);
  face([tip(1.97,9.14,.08),tip(2.36,9.14,.135),tip(2.59,9.06,.06),tip(2.05,9.02,.08)],highlight);
  face([tip(1.97,9.14,-.08),tip(2.36,9.14,-.135),tip(2.59,9.06,-.06),tip(2.05,9.02,-.08)],shadow);
  face([tip(2.05,9.02,-.08),tip(2.59,9.06,-.06),tip(2.59,9.06,.06),tip(2.05,9.02,.08)],[.79,.81,.75,1]);
}
