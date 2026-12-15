// Street details are attached to a surveyed edge. The race uses different
// horizontal and vertical scales, so heights are in native facade units.
import {nycFacadeHash} from './nyc-building-catalog.js?v=arch33';
const cache=new WeakMap();
const scale=(rgb,f)=>[rgb[0]*f,rgb[1]*f,rgb[2]*f,1];
const metal=[.17,.19,.2],stone=[.73,.68,.60],wood=[.53,.34,.20];
const fabrics=[[.47,.115,.087],[.095,.25,.20],[.13,.18,.24],[.56,.34,.14]];
function streetEdge(plot){
  const points=plot.footprint;
  const winding=Math.sign(points.reduce((s,p,i)=>{
    const q=points[(i+1)%points.length];return s+p.lateral*q.progress-q.lateral*p.progress;
  },0));
  let best;
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length],dz=b.progress-a.progress,dx=b.lateral-a.lateral;
    const width=Math.hypot(dx,dz),side=Math.sign(a.lateral);
    if(width<215||width>4000||side!==Math.sign(b.lateral)||Math.min(Math.abs(a.lateral),Math.abs(b.lateral))<735)continue;
    if(!plot.wallMaterials[i].startsWith('plot-')||plot.wallBands?.[i]||side*winding*dz>-.78*width)continue;
    const distance=Math.abs(a.lateral+b.lateral)/2;
    if(distance>1530||best&&distance>=best.distance)continue;
    best={distance,side,width,at:(u,height,depth=0)=>({
      progress:a.progress+dz*u-winding*dx/width*depth,
      lateral:a.lateral+dx*u+winding*dz/width*depth,height
    })};
  }
  return best;
}

function tank(add,center,roof,r){
  const ring=(i,h,radius)=>({lateral:center.lateral+Math.cos(i*Math.PI/5)*radius,
    progress:center.progress+Math.sin(i*Math.PI/5)*radius,height:roof+h});
  const base=123,top=base+r*1.63;
  for(let i=0;i<10;i++){
    const side=(low,high,a,b,c)=>add([ring(i,high,b),ring(i+1,high,b),ring(i+1,low,a),ring(i,low,a)],c);
    const light=.61+.55*Math.max(0,Math.cos((i+.5)*Math.PI/5+.57));
    side(base,top,r,r,scale(wood,light));
    for(const h of [base,base+50,top-16])side(h,h+6,r+2,r+2,scale(metal,light));
    side(top,top+60,r+10,4,scale([.39,.4,.38],light));
  }
  const legs=[1,4,6,9];
  add(legs.map(i=>ring(i,base,r)),scale(wood,.45));
  for(const [j,i] of legs.entries()){
    add([ring(i,base,r*.88),ring(i,base,r*.74),ring(i,-4,r*.74),ring(i,-4,r*.88)],scale(metal,.85));
    const leg=(n,y)=>ring(n,y,r*.84);
    add([leg(i,base),leg(i,base-11),leg(legs[(j+1)%4],0),leg(legs[(j+1)%4],11)],scale(metal,1));
  }
}
// A narrow run of iron landings and flights, built in the local coordinates
// of the wall. Keep the bottom platform over the storefront lintel.
function fireEscape(add,at,width,stories,pitch,shop,shade){
  const dark=scale(metal,shade*.51),rim=scale(metal,shade*1.15);
  const half=Math.min(.32,139/width),l=.5-half,r=.5+half;
  const bar=(a,b,y,z,d,t,c)=>add([at(a,y,d),at(b,z,d),at(b,z-t,d),at(a,y-t,d)],c);
  for(let i=0;i<stories-1;i++){
    const h=shop+pitch*i+9;
    add([at(l,h,0),at(r,h,0),at(r,h,61),at(l,h,61)],dark);
    bar(l,r,h,h,61,8,dark);
    bar(l,r,h+49,h+49,61,5,rim);
    for(const u of [l,r])add([at(u,h+49,0),at(u,h+49,61),at(u,h+44,61),at(u,h+44,0)],rim);
    for(let j=0;j<=6;j++){
      const a=l+(r-l)*j/6;
      bar(a-2/width,a+2/width,h+49,h+49,61,50,dark);
    }
    if(i){
      const a=i%2?l:r,b=i%2?r:l;
      bar(a,b,h,h-pitch,36,12,dark);
      bar(a,b,h+40,h+40-pitch,37,5,rim);
    }
  }
}
function build(plot){
  const edge=streetEdge(plot);
  if(!edge)return null;
  const {at,width,side}=edge,roof=plot.height,seed=nycFacadeHash(plot.osmId??plot.id);
  const style=plot.elevation?.[0]??plot.facadeStyle;
  const glass=['ribbon','glass','curtain','fins','balconies'].includes(style);
  const iron=style==='castiron'||style==='loft'||style==='warehouse';
  const cornice=glass?metal:iron?[.42,.44,.4]:stone;
  const detailFaces=[],shade=side>0?.77:1;
  const add=(vertices,color)=>detailFaces.push({vertices,color});
  // Follow the wall's station seams so long cornices stay flush on a curve.
  const strip=(left,right,y,d,low,out,colour)=>{
    const dz=at(1,0).progress-at(0,0).progress,first=at(0,0).progress;
    for(let u=left;u<right-1e-8;){
      const s=(first+u*dz)/256;
      const seam=dz>0?Math.floor(s+.00001)+1:Math.ceil(s-.00001)-1;
      const v=Math.min(right,(seam*256-first)/dz);
      add([at(u,y,d),at(v,y,d),at(v,low,out),at(u,low,out)],colour);
      u=v;
    }
  };
  const white=scale(cornice,shade);
  strip(0,1,roof+6,26,roof-12,26,white);
  strip(0,1,roof-12,26,roof-22,0,scale(cornice,.43*shade));
  if(!glass)strip(0,1,roof-28,14,roof-34,14,scale(cornice,.77*shade));
  const corniceCount=detailFaces.length;
  const shop=roof*1.3/(plot.stories+.6);
  if(shop>=122&&shop<305){
    strip(0,1,shop+6,15,shop-4,15,white);
    strip(0,1,shop-4,15,shop-10,0,scale(cornice,.38));
    if(seed%5<2&&width>280&&plot.stories<=12){
      const bays=Math.max(1,Math.round(width/540)),fabric=glass?metal:fabrics[(seed>>>3)%4];
      for(let j=0;j<bays;j++){
        const a=(j+.046)/bays,b=(j+.954)/bays,h=Math.min(185,shop-10);
        strip(a,b,h,2,h-23,67,scale(fabric,shade));
        strip(a,b,h-23,67,h-37,67,scale(fabric,.74*shade));
        strip(a,b,h-37,67,h-30,0,scale(fabric,.38*shade));
        for(const u of [a,b])add([at(u,h,2),at(u,h-23,67),at(u,h-37,67),at(u,h-30,0)],scale(fabric,.88*shade));
      }
    }
  }
  if((style==='loft'||style==='warehouse'||style==='brick-fireescape'||
      style==='brick'&&seed%3===1)&&plot.stories>=4&&plot.stories<=8&&width>385&&shop>=140){
    fireEscape(add,at,width,plot.stories,shop/1.3,shop,shade);
  }
  const streetEnd=detailFaces.length;
  // Only put tanks where the entire base fits on the actual polygon.
  if(!glass&&plot.stories>=4&&plot.stories<=14&&width>435&&seed%3===0){
    const r=93+(seed>>>6)%36,center=at(.47,roof,-r-76);
    if(fitsRoof(plot.footprint,center,r+16))tank(add,center,roof,r);
  }
  // Keep the roof silhouette at distance. Slim storefront trims and stair
  // rails need only be projected in the foreground.
  const group=(faces,range)=>({detailFaces:faces,baseHeight:plot.baseHeight,roadRoute:plot.roadRoute,range});
  return {end:Math.max(at(0,0).progress,at(1,0).progress),
    roof:group(detailFaces.slice(0,corniceCount).concat(detailFaces.slice(streetEnd)),30),
    street:group(detailFaces.slice(corniceCount,streetEnd),19)};

}
function fitsRoof(vertices,c,r){
  let inside=false;
  for(let i=0;i<vertices.length;i++){
    const p=vertices[i],q=vertices[(i+1)%vertices.length];
    const dx=q.lateral-p.lateral,dz=q.progress-p.progress,x=c.lateral-p.lateral,z=c.progress-p.progress;
    if((p.progress>c.progress)!==(q.progress>c.progress)&&x<dx*z/dz)inside=!inside;
    const t=Math.max(0,Math.min(1,(x*dx+z*dz)/(dx*dx+dz*dz||1)));
    if(Math.hypot(x-t*dx,z-t*dz)<r)return false;
  }
  return inside;
}
export function nycPlotDetails(plot){
  if(!plot.catalogEligible||plot.detailFaces||plot.geographic||plot.parkBIN||plot.landmarkFacade||plot.rigidBlock||
    plot.baseHeight<0||plot.stories<2||plot.stories>25)return null;
  if(!cache.has(plot))cache.set(plot,build(plot));
  return cache.get(plot);
}
