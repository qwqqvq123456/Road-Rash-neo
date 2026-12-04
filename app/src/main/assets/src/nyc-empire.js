export const empireStateSite=[40.748433,-73.985656];
export const empireStreetDetailRange=440;

// Metres above the pavement. West 34th Street follows the long podium
// dimension, while the shaft pulls back on both its Fifth Avenue and rear faces.
const tiers=[
  [0,20,129,59,0,'esb-podium'],
  [20,79,92,48,4,'esb-limestone'],
  [79,94,76,44,4,'esb-limestone'],
  [94,116,68,42,4,'esb-limestone'],
  [116,274,56,39,3,'esb-limestone'],
  [274,303,51,36,3,'esb-limestone'],
  [303,319,39,31,2,'esb-limestone'],
  [319,325,30,24,1,'esb-deck'],
  [325,334,24,19,1,'esb-crown'],
  [334,348,12,11,1,'esb-crown'],
  [348,369,8.4,8.4,1,'esb-crown',8],
  [369,375,11.1,11.1,1,'esb-deck',12],
  [375,381,8.3,8.3,1,'esb-crown',12],
  [381,398,3.1,3.1,1,'esb-antenna',8],
  [398,419,2.1,2.1,1,'esb-antenna',8],
  [419,433,1.45,1.45,1,'esb-antenna',8],
  [433,443.2,.75,.75,1,'esb-antenna',8],
];

export function empireStateTiers(east,north){
  const angle=-.508,c=Math.cos(angle),s=Math.sin(angle);
  const world=(x,z)=>[east+c*x-s*z,north+s*x+c*z];
  const tier=([bottom,top,width,depth,offset,material,sides],index)=>{
    const plan=sides?Array.from({length:sides},(_,i)=>{
      const t=(i+.5)*2*Math.PI/sides;
      return [Math.cos(t)*width*.5,Math.sin(t)*depth*.5];
    }):[[-width/2,-depth/2],[width/2,-depth/2],[width/2,depth/2],[-width/2,depth/2]];
    return {id:index,bottom,top,material,outline:plan.map(([x,z])=>world(x+offset,z))};
  };
  const result=tiers.map(tier);
  // The eastern shoulders and paired tower fins survive in the silhouette
  // when the camera is too far away to resolve the individual windows.
  for(const [x,z,w,d,lo,hi] of [
    [-30,0,15,33,20,116],[34,0,14,33,20,116],
    [-19,-18,10,6,116,303],[24,-18,10,6,116,303],
    [-19,18,10,6,116,303],[24,18,10,6,116,303],
    [-6.3,0,3.8,10,328,361],[8.3,0,3.8,10,328,361],
    [1,-5.8,8,3.5,328,360],[1,5.8,8,3.5,328,360],
  ]){
    result.push({id:result.length,bottom:lo,top:hi,material:lo>=320?'esb-crown':'esb-limestone',
      outline:[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>world(x+a*w/2,z+b*d/2))});
  }
  return result;
}

export const empireTextureScale={
  'esb-podium':[15,19.2],'esb-limestone':[14,16],
  'esb-deck':[12,12],'esb-crown':[9,21],'esb-antenna':[6,15],
};

export function empireFinishes(renderer){
  const finishes={};
  for(const name of Object.keys(empireTextureScale)){
    const canvas=document.createElement('canvas');
    canvas.width=256;canvas.height=256;
    const ctx=canvas.getContext('2d'),metal=name==='esb-crown'||name==='esb-antenna';
    ctx.fillStyle=metal?'#bfc3c2':'#b7aa91';
    ctx.fillRect(0,0,256,256);
    const bays=name==='esb-crown'?5:4,unit=256/bays,storeys=name==='esb-crown'?7:4,storey=256/storeys;
    for(let bay=0;bay<bays;bay++){
      const x=bay*unit;
      ctx.fillStyle=metal?'#7f8c92':'#847e72';ctx.fillRect(x+unit*.24,0,unit*.57,256);
      for(let floor=0;floor<storeys;floor++){
        const y=floor*storey,light=(floor*11+bay*7)%15;
        ctx.fillStyle=metal?'#283947':light<3?'#656866':'#303b44';
        ctx.fillRect(x+unit*.29,y+storey*.13,unit*.46,storey*.68);
        ctx.fillStyle=metal?'#89979a':'#9d9582';
        ctx.fillRect(x+unit*.49,y+storey*.13,unit*.046,storey*.68);
        ctx.fillRect(x+unit*.25,y+storey*.81,unit*.55,storey*.12);
        ctx.fillStyle=metal?'#cad1cd':'rgba(230,215,183,.54)';
        ctx.fillRect(x+unit*.25,y+storey*.85,unit*.55,1.5);
        ctx.fillStyle='rgba(0,0,0,.22)';
        ctx.fillRect(x+unit*.29,y+storey*.13,unit*.46,storey*.07);
        ctx.fillRect(x+unit*.29,y+storey*.13,unit*.047,storey*.68);
      }
      ctx.fillStyle=metal?'#e2e2d9':'#d6cbb0';ctx.fillRect(x+unit*.08,0,unit*.10,256);
      ctx.fillStyle=metal?'#ece8db':'#c7bda6';ctx.fillRect(x+unit*.81,0,unit*.08,256);
    }
    if(name==='esb-antenna'||name==='esb-deck'){
      ctx.fillStyle=metal?'#a8a9a2':'#ae9f85';ctx.fillRect(0,0,256,256);
      for(let y=0;y<256;y+=32){
        ctx.fillStyle=metal?'#685951':'#ece4cf';ctx.fillRect(0,y,256,5);
      }
    }
    const stoneGrain=ctx.getImageData(0,0,256,256);
    for(let i=0,seed=1950;i<stoneGrain.data.length;i+=4){
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      const shade=((seed>>>24)-128)*.076;
      for(let c=0;c<3;c++)stoneGrain.data[i+c]+=shade;
    }
    ctx.putImageData(stoneGrain,0,0);
    const texture=renderer.texture(canvas);
    renderer.setTextureDetail(texture,0,true);
    const gl=renderer.gl;
    for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.REPEAT);
    finishes[name]={texture,width:256,height:256,indexed:false};
  }
  return finishes;
}
