// Stations follow the race's 4.8768 m road samples. The lake lies on the
// left when travelling west round the north shore towards Oishi Park.
export const lakeApproach=2480;
export const edoFinish=2930;
const white=[1,1,1,1];
export const lakeBank=s=>880+140*Math.sin(s/12)+80*Math.sin(s/5);
export function lakeMaterials(renderer){
  const result={};
  for(const name of ['crop-beds','flower-beds','lake-ripples']){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
    const g=canvas.getContext('2d');
    let seed=73891;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const water=name==='lake-ripples',flower=name==='flower-beds';
    g.fillStyle=water?'#53869b':flower?'#526044':'#76664c';g.fillRect(0,0,128,128);
    for(let i=0;i<2600;i++){
      const x=random()*128,y=random()*128;
      if(water){
        g.fillStyle=i%3?'#76a6af':'#407486';g.globalAlpha=.15+random()*.4;
        g.fillRect(x,y,2+random()*10,.5+random());
      }else{
        const row=Math.floor(x/16)*16;
        g.fillStyle=flower?['#605278','#897aa5','#737d56','#a293ac'][i%4]:
          ['#425c3c','#789051','#687e43','#889257'][i%4];
        g.fillRect(row+2+random()*8,y,2+random()*3,2+random()*4);
      }
    }
    const texture=renderer.texture(canvas),gl=renderer.gl;
    renderer.setTextureDetail(texture,0,true);
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
    renderer.perspectiveTextures.add(texture);
    result[name]={texture};
  }
  return result;
}
export function drawFoothills(near,limit,project,paint,sprite){
  if(limit<1550)return;
  // Clip vertical planting and shore faces in station space as the camera passes.
  function alongBank(first,last,x,height,base,skin,flip=false){
    const a=Math.max(first,near),b=Math.min(last,limit+132);
    if(a>=b)return;
    const u=s=>flip?1-(s-first)/(last-first):(s-first)/(last-first);
    paint([project(a,x,height+base),project(b,x,height+base),project(b,x,base),project(a,x,base)],
      white,skin,[[u(a),0],[u(b),0],[u(b),1],[u(a),1]]);
  }
  for(let n=Math.max(0,Math.floor((near-lakeApproach)/60));lakeApproach+n*60<limit+132;n++){
    const s=lakeApproach+n*60;
    alongBank(s,s+60,-19700,1540,-55,'lake-shore',n%2===1);
  }
  for(let s=Math.max(1550,Math.floor(near));s<limit;s++){
    const a=Math.max(s,near),b=s+1;
    function strip(left,right,height,tint,skin=null,width=256){
      const ax=left(a),bx=left(b),ay=right(a),by=right(b);
      paint([project(b,bx,height),project(b,by,height),project(a,ay,height),project(a,ax,height)],
        tint,skin,[[bx/width,b/2],[by/width,b/2],[ay/width,a/2],[ax/width,a/2]],-1);
    }
    if(s>=lakeApproach){
      strip(z=>-lakeBank(z),()=>-28000,-42,white,'lake-ripples',1350);
      strip(z=>-lakeBank(z)+34,z=>-lakeBank(z),12,[.60,.61,.52,1]);
      strip(()=>-410,()=>-492,14,[.70,.67,.60,1]);
      // A sloping stone edge joins the raised path to the level lake.
      paint([project(a,-lakeBank(a),12),project(b,-lakeBank(b),12),
        project(b,-lakeBank(b)-90,-42),project(a,-lakeBank(a)-90,-42)],[.52,.53,.47,1]);
      if(s>2750&&s%24<20){
        strip(()=>-515,z=>-lakeBank(z)+46,12,white,'flower-beds',240);
        for(const inset of [535,670]){
          const start=s+(inset===535?0:.3),x=-inset-13*Math.sin(s*.45);
          alongBank(start,start+.91,x,35+(s%3)*3,12,'lavender',s%2===0);
        }
      }
    }
    for(const side of [-1,1]){
      if(side<0&&s>=lakeApproach)continue;
      const n=Math.floor((s+(side>0?14:0))/33);
      if(n%5>1&&s%33<29){
        const inner=2250+(n%3)*130;
        strip(()=>side*inner,()=>side*(inner+2200),12,white,'crop-beds');
      }
    }
  }
  for(const side of [-1,1]){
    for(let n=Math.floor(near/23)-1;n*23<limit;n++){
      const s=n*23+(side>0?8:2);
      if(s<1558||s<near||s>=limit||side<0&&s>=lakeApproach)continue;
      const openPlot=s>=1980&&Math.floor((s+(side>0?14:0))/33)%5>1;
      const x=side*(openPlot?1640+n%3*135:3290+n%4*420);
      if(n%4===0)sprite('funatsu-homes',s,x,370+n%3*29,10);
      else if(n%4!==2){
        sprite('zelkova',s,x,455+n%7*37,10);
        sprite('zelkova',s+1.6,x+side*370,380+n%4*40,10);
      }
    }
  }
}
