// Condensed Route 6 section between the Tobu crossing and the foothills.
// Heights and kerb offsets are in the race's native units, 256 per station.
export const shuto={first:1451,last:1547,edge:486};
export const onShuto=s=>s>=shuto.first&&s<shuto.last;
export function shutoLift(s){
  const t=Math.max(0,Math.min(1,(s-shuto.first)/31,(shuto.last-s)/31));
  return Math.round(565*t*t*(3-2*t));
}
export function streetLevelActor(actor){
  const span=actor.travel??actor.halfLength??actor.contact?.halfLength??0;
  return actor.progress+span<shuto.first*256||actor.progress-span>=shuto.last*256;
}

export function shutoMaterials(renderer){
  const result={};
  function make(id,w,h,paint){
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    paint(canvas.getContext('2d'),w,h);
    const texture=renderer.texture(canvas);
    renderer.setTextureDetail(texture,0,true);
    renderer.perspectiveTextures.add(texture);
    result[id]={texture};
  }
  const text=(g,label,x,y,size,max,ink='white')=>{
    g.fillStyle=ink;g.font='bold '+size+'px "Hiragino Sans","Yu Gothic",sans-serif';
    g.textAlign='center';g.textBaseline='middle';g.fillText(label,x,y,max);
  };
  for(const [id,place,roman,foot] of [
    ['entry','首都高速','SHUTOKO','向島線   Mukojima Line'],
    ['main','堀切 JCT','Horikiri JCT','小菅   Kosuge'],
    ['exit','向 島','Mukojima','出口   EXIT']
  ])make('shuto-'+id,512,284,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,0,h);
    grad.addColorStop(0,'#007755');grad.addColorStop(1,'#004333');
    g.fillStyle=grad;g.fillRect(0,0,w,h);g.strokeStyle='#f2f7e7';g.lineWidth=6;
    g.strokeRect(6,6,w-12,h-12);g.beginPath();g.arc(77,79,46,0,Math.PI*2);g.stroke();
    text(g,'6',77,81,75,75);text(g,place,319,66,72,330);text(g,roman,319,128,37,342);
    g.fillStyle='#eaf3e3';g.fillRect(26,170,460,4);
    g.save();g.translate(75,224);if(id==='exit')g.rotate(-.72);
    g.beginPath();g.moveTo(-26,-6);g.lineTo(0,-32);g.lineTo(26,-6);
    g.moveTo(0,-31);g.lineTo(0,34);g.lineWidth=12;g.stroke();g.restore();
    text(g,foot,305,227,43,357,id==='exit'?'#ffdd69':'white');
  });
  make('shuto-wall',512,128,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,0,h);
    grad.addColorStop(0,'#d1caba');grad.addColorStop(.18,'#9a998e');grad.addColorStop(.8,'#777873');grad.addColorStop(1,'#48484a');
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    for(let i=0;i<1300;i++){g.fillStyle=i%2?'#25252920':'#e2e1dd24';g.fillRect(i*157%512,i*i*17%127,1,i%9+1);}
    g.fillStyle='#565554';g.fillRect(0,0,4,h);
    for(const x of [28,480])for(const y of [30,89]){g.beginPath();g.arc(x,y,4,0,Math.PI*2);g.fill();}
    g.fillStyle='#fff0be';g.fillRect(226,12,60,16);g.fillStyle='#e58a27';g.fillRect(229,14,54,12);
  });
  make('shuto-bend',384,96,(g,w,h)=>{
    g.fillStyle='#efe9cf';g.fillRect(0,0,w,h);g.fillStyle='#da4329';
    for(let x=0;x<w;x+=96){
      g.beginPath();for(const [u,v] of [[0,0],[42,0],[87,48],[42,96],[0,96],[45,48]])g.lineTo(x+u,v);
      g.fill();
    }
  });
  return result;
}
const bright=[1,1,1,1],shade=[.72,.77,.85,1],steel=[.30,.35,.37,1],rim=[.83,.81,.74,1];
const black=[.14,.16,.17,1],asphalt=[.32,.31,.32,1],lamp=[1,.92,.72,1];
const uv=[[0,0],[1,0],[1,1],[0,1]];
export function drawShuto(near,limit,project,paint){
  const {first,last,edge}=shuto;
  if(near>last||limit<first)return;
  const end=Math.min(last,limit);
  const panel=(s,x,r,h,l,c,id)=>paint([project(s,x,h),project(s,r,h),project(s,r,l),project(s,x,l)],c,id,uv);
  for(let i=Math.max(first,Math.floor(near));i<end;i++){
    const a=Math.max(i,near),b=i+1;
    const cross=(x,r,y,c)=>paint([project(a,x,y),project(a,r,y),project(b,r,y),project(b,x,y)],c);
    const side=(x,h,l,c,id,flip=false)=>{
      const u=flip?1-a+i:a-i,v=flip?0:1;
      paint([project(a,x,h),project(b,x,h),project(b,x,l),project(a,x,l)],c,id,[[u,0],[v,0],[v,1],[u,1]]);
    };
    for(const sign of [-1,1]){
      const x=sign*edge;
      cross(sign*418,x,1,asphalt);cross(sign*425,sign*432,2,rim);
      side(x,73,0,sign<0?shade:bright,'shuto-wall');
      cross(x,x+sign*21,73,rim);
      if(i>=1457&&i<1482&&sign<0||i>=1511&&i<1536&&sign>0){
        side(x+sign*10,192,73,[.25,.35,.39,.72]);
        for(const y of [85,144,191])side(x, y,y-5,steel);
        if(a===i)panel(a,x-7,x+7,197,72,rim);
        if(i%3===0)side(x-sign*3,157,93,bright,'shuto-bend',sign>0);
      }else{
        side(x,92,85,steel);
        if(a===i)panel(a,x-5,x+5,93,73,steel);
      }
      if(i%8===0&&a===i){
        const root=sign*(edge+28);
        panel(i,root-6,root+6,462,24,steel);
        panel(i,root-5,root,458,60,rim);
        const arm=root-sign*104;
        paint([project(i,root,461),project(i,arm,505),project(i,arm,496),project(i,root,449)],steel);
        panel(i,arm,arm-sign*54,506,495,steel);panel(i,arm,arm-sign*50,496,490,lamp);
      }
    }
  }
  for(const [s,left,right] of [[1458,'entry','main'],[1490,'exit','main'],[1530,'exit',null]]){
    if(s<near||s>limit)continue;
    for(const x of [-522,522]){
      panel(s,x-13,x+13,586,8,steel);panel(s-.01,x-11,x-2,586,8,rim);
    }
    for(const y of [353,561]){
      panel(s,-539,539,y+21,y,steel);panel(s-.01,-539,539,y+20,y+14,rim);
    }
    for(let i=0;i<10;i++){
      const x=-520+i*104,y=i%2?560:374,z=934-y;
      paint([project(s,x,y),project(s,x+104,z),project(s,x+112,z),project(s,x+8,y)],steel);
    }
    for(const [x,id] of [[-232,left],[232,right]]){
      if(!id)continue;
      panel(s-.04,x-211,x+211,588,346,black);
      panel(s-.06,x-205,x+205,582,352,bright,'shuto-'+id);
      for(const offset of [-124,124])panel(s-.08,x+offset-35,x+offset+35,595,586,lamp);
    }
  }
}
