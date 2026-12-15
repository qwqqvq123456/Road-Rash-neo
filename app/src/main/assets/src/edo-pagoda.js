// The temple court is straight and level. Keep the anchor and height of the
// original painted tower, using the central timberwork as two wall panels.
const cache=new WeakMap();
const uv=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map(([x,y])=>[x/208,y/310]);
const entry=uv(59,248,138,300),upper=uv(68,203,135,223),rafters=uv(66,235,132,248);
const vermilion=[.83,.21,.1],red=[.57,.11,.06],tile=[.21,.24,.26],gold=[1,.72,.22];
function mesh(site){
  const faces=[],vertices=[],index=new Map();
  const cos=Math.cos(.16),sin=Math.sin(.16);
  const vertex=(x,z,y)=>{
    const key=x+','+z+','+y;
    if(!index.has(key)){
      index.set(key,vertices.length);
      vertices.push([site.s+(z*cos-x*sin)/256,site.x+x*cos+z*sin,15+y*site.h/2830]);
    }
    return index.get(key);
  };
  // Only the two elevations facing the approach can ever be seen.
  for(const right of [false,true]){
    const point=(along,out,h)=>right?vertex(out,along,h):vertex(along,-out,h);
    const add=(ids,c,art)=>{
      const f=right?.74:1;
      faces.push({ids,tint:[c[0]*f,c[1]*f,c[2]*f,1],art});
    };
    const panel=(r,h,low,c,art)=>add([point(-r,r,h),point(r,r,h),point(r,r,low),point(-r,r,low)],c,art);
    panel(522,85,0,[.63,.6,.55]);
    panel(485,110,85,red);
    let base=110;
    for(const [i,h] of [620,1014,1384,1730,2055].entries()){
      const span=780-54*i,core=Math.round(.49*span);
      panel(core,h-48,base,[1.16,1.05,1],i?upper:entry);
      if(i){
        panel(core+61,base+39,base-10,vermilion);
        panel(core+63,base+43,base+34,gold);
      }
      panel(core+36,h-49,h-83,red);
      // Raised corners, tiled hip, rolled fascia and a patterned soffit.
      // Reuse the same rim points on both faces to seal the hip joint.
      const at=(t,r,y)=>point(r*t,r,y);
      const rim=t=>h+54*t**4;
      const knots=[-1,-.73,-.36,0,.36,.73,1];
      for(let j=1;j<knots.length;j++){
        const l=knots[j-1],r=knots[j];
        const band=(a,b,c,art)=>add([a(l),a(r),b(r),b(l)],c,art);
        const edge=(t,dy)=>at(t,span,rim(t)+dy);
        band(t=>at(t,i===4?42:core-48,h+(i===4?216:136)),t=>edge(t,26),tile);
        band(t=>edge(t,26),t=>edge(t,-4),[.25,.28,.3]);
        band(t=>edge(t,-4),t=>edge(t,-17),gold);
        band(t=>edge(t,-17),t=>at(t,core,h-78),[1,.82,.74],rafters);
      }
      base=h+124;
    }
    panel(63,2292,2268,tile);
    panel(23,2802,2292,gold);
    for(let i=0;i<9;i++)panel(95-6*i,2332+42*i,2312+42*i,gold);
    panel(43,2775,2730,gold);
    panel(10,2830,2802,gold);
  }
  return {faces,vertices};
}
export function drawPagoda(site,near,project,paint){
  if(near>site.s+4||near<site.s-235)return;
  if(!cache.has(site))cache.set(site,mesh(site));
  const {vertices,faces}=cache.get(site);
  const points=vertices.map(([s,x,y])=>s<near?null:project(s,x,y));
  for(const {ids,tint,art} of faces){
    const corners=ids.map(id=>points[id]);
    if(corners.every(Boolean))paint(corners,tint,art?'pagoda':null,art);
  }
}
