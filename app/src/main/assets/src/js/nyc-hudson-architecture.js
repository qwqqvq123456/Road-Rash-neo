import {addHudsonModel} from './nyc-hudson-models.js?v=1.49';
// Individual Hudson Yards/Manhattan West reconstructions. Sources and visual
// comparisons: analysis/pc/evidence/nyc-v149-reconstruction/reference/.
export function addHudsonBuilding({key,x,z,height,width,depth,id,loft,quad,angle=.506,useModel=true}){
 if(useModel&&addHudsonModel({key,x,z,id,quad,angle}))return true;
 if(!['30-hudson','10-hudson','35-hudson','50-hudson','55-hudson','one-manhattan-west','two-manhattan-west','15-hudson'].includes(key))return false;
 const c=Math.cos(angle),s=Math.sin(angle),p=(u,y,v)=>[x+c*u-s*v,y,z+s*u+c*v];
 const rect=(y,w,d,u=0,v=0)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>p(u+a*w/2,y,v+b*d/2));
 const rounded=(y,w,d,r,u=0,v=0,turn=0)=>{
  const pts=[];
  for(let corner=0;corner<4;corner++)for(let i=0;i<=4;i++){
   const a=corner*Math.PI/2+i*Math.PI/8;
   const xx=Math.cos(corner*Math.PI/2+Math.PI/4)>0?w/2-r:-w/2+r,
    zz=Math.sin(corner*Math.PI/2+Math.PI/4)>0?d/2-r:-d/2+r;
   const a2=a,uu=xx+r*Math.cos(a2),vv=zz+r*Math.sin(a2);
   pts.push(p(u+uu*Math.cos(turn)-vv*Math.sin(turn),y,v+uu*Math.sin(turn)+vv*Math.cos(turn)));
  }
  return pts;
 };
 const volume=(a,b,skin)=>loft(a,b,skin,id);
 const slab=(lo,hi,w=width,d=depth,skin='hy-30',u=0,v=0)=>volume(rect(lo,w,d,u,v),rect(hi,w,d,u,v),skin);
 const roof=(ring,color=[.48,.53,.55,1])=>{
  for(let i=1;i<ring.length-1;i++)quad([ring[0],ring[i],ring[i+1],ring[i+1]],color,null,id);
 };
 const edgeBeam=(a,b,r,color)=>{
  const du=b[0]-a[0],dv=b[2]-a[2],l=Math.hypot(du,dv)||1,off=[-dv/l*r,0,du/l*r];
  quad([a.map((v,i)=>v-off[i]),a.map((v,i)=>v+off[i]),b.map((v,i)=>v+off[i]),b.map((v,i)=>v-off[i])],color,null,id);
 };
 if(key==='30-hudson'||key==='10-hudson'){
  const thirty=key==='30-hudson',skin=thirty?'hy-30':'hy-10';
  const levels=thirty?[[2,68,70,0,0],[65,68,70,0,0],[278,58,60,5,0],[333,49,52,9,3]]:
    [[2,65,65,0,0],[41,65,65,0,0],[122,60,59,-3,0],[218,50,56,-8,0]];
  for(let i=1;i<levels.length;i++){
   const [a,w,d,u,v]=levels[i-1],[b,ww,dd,uu,vv]=levels[i];volume(rect(a,w,d,u,v),rect(b,ww,dd,uu,vv),skin);
  }
  const [lo,w,d,u,v]=levels.at(-1),top=rect(height,thirty?43:47,thirty?46:52,thirty?12:-10,thirty?4:0);
  // Two opposing diagonal roof planes, not a stepped box or a pyramid.
  for(let i=0;i<4;i++)top[i][1]-=(thirty?(i===0||i===3):(i===1||i===2))?(thirty?38:31):0;
  volume(rect(lo,w,d,u,v),top,skin);roof(top);
  for(let i=0;i<4;i++)edgeBeam(top[i],top[(i+1)%4],.45,[.78,.83,.83,1]);
  if(thirty){
   // Edge: triangular, cantilevered on the southeast facade at 100th-floor level.
   const y=345,a=p(-8,y,-26.5),b=p(25,y,-26.5),tip=p(17,y,-51),under=tip.map((v,i)=>i===1?v-3:v);
   quad([a,b,tip,tip],[.64,.70,.71,1],null,id);
   quad([a,tip,under,a.map((v,i)=>i===1?v-3:v)],[.23,.31,.35,1],null,id);
   quad([tip,b,b.map((v,i)=>i===1?v-3:v),under],[.30,.39,.43,1],null,id);
   for(const [q,r] of [[a,tip],[tip,b]]){
    const up=t=>t.map((v,i)=>i===1?v+2.7:v);
    quad([q,r,up(r),up(q)],[.67,.83,.86,.75],null,id);edgeBeam(up(q),up(r),.15,[.84,.86,.85,1]);
   }
  }else{
   // Coach's glazed vertical atrium occupies the southern lower facade.
   const a=p(-24,30,-32.6),b=p(24,30,-32.6),cc=p(22,94,-28.9),d=p(-20,94,-28.9);
   quad([a,b,cc,d],[.21,.35,.40,1],null,id);
   for(let u=-21;u<=22;u+=3)edgeBeam(p(u,30,-32.8),p(u*.9,94,-29.1),.16,[.69,.75,.75,1]);
  }
 }else if(key==='50-hudson'){
  slab(2,24,width*1.01,depth*1.01,'hy-50');slab(24,303,width,depth,'hy-50');slab(303,height,width*.98,depth*.98,'hy-50');
  for(const y of [105,205,297])slab(y,y+2,width+.8,depth+.8,'city-stone');
 }else if(key==='55-hudson'){
  volume(rounded(2,width,depth,4),rounded(27,width,depth,4),'hy-55');
  volume(rounded(27,width-5,depth-5,3),rounded(height,width-5,depth-5,3),'hy-55');
 }else if(key==='35-hudson'){
  const levels=[[2,62,55,0],[40,62,55,0],[105,49,43,.04],[198,44,38,.09],[270,38,34,.15],[height,30,30,.20]];
  for(let i=1;i<levels.length;i++){
   const [a,w,d,t]=levels[i-1],[b,ww,dd,tt]=levels[i];
   volume(rounded(a,w,d,5,0,0,t),rounded(b,ww,dd,5,0,0,tt),'hy-35');
  }
 }else if(key==='15-hudson'){
  // Four rounded lobes develop above a rectangular base (DS+R / Rockwell).
  const ring=(y,lobe)=>Array.from({length:32},(_,i)=>{
   const a=i*Math.PI/16,r=21+lobe*Math.cos(4*a);return p(Math.cos(a)*r,y,Math.sin(a)*r);
  });
  volume(rounded(2,49,47,6),rounded(100,49,47,6),'city-glass');
  volume(ring(100,1),ring(height,5),'city-glass');
 }else{
  const skin=key.startsWith('one-')?'mw-one':'mw-two';
  volume(rounded(2,width,depth,8),rounded(30,width,depth,8),skin);
  volume(rounded(30,width,depth,8),rounded(height,width*.90,depth*.96,8,key.startsWith('one-')?3:-3),skin);
 }
 return true;
}
