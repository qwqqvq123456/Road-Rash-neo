// The original 1600 × 640 landscape has a baked blue sky. Only project
// the terrain below this ridge, leaving the live Tokyo sky visible above it.
const ridge=[
  [0,352],[49,342],[94,326],[118,322],[159,305],[227,283],[260,268],[320,241],
  [409,199],[486,160],[490,158],[501,162],[523,161],[528,163],[540,158],
  [561,161],[572,156],[585,156],[598,161],[631,178],[745,236],[833,271],
  [868,287],[944,307],[968,310],[1025,327],[1116,346],[1149,346],[1177,354],
  [1241,360],[1280,358],[1337,374],[1394,382],[1402,386],[1434,390],[1463,389],
  [1538,401],[1587,400],[1600,403]
].map(([x,y])=>[x/1600,y/640]);
const panels=ridge.slice(1).map((right,i)=>{
  const left=ridge[i];
  return [left,right,[right[0],1],[left[0],1]];
});
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
export const fujiReveal=station=>smooth((station-1530)/130);

export function drawFuji(station,skyUV,w,h,emit){
  const reveal=fujiReveal(station);
  if(!reveal)return;
  // Follow the same heading as the clouds. Keep the summit above the
  // Lawson frontage and clear of the standings on the north shore.
  const bearing=skyUV?skyUV[0][0]+skyUV[1][0]-1:0;
  const approach=smooth((station-1550)/330);
  const lake=smooth((station-2330)/200);
  const width=w*(1.14+.10*approach-.06*lake),height=width*.4;
  const peakX=w*(.319-.34*bearing-.047*lake);
  const peakY=h*(.17-.055*approach+.03*lake);
  const x=peakX-width*535/1600,y=peakY-height*156/640;
  const tint=[1.03,1,1,reveal];
  for(const uv of panels){
    if(x+width*uv[1][0]<=0||x+width*uv[0][0]>=w)continue;
    emit(uv.map(([u,v])=>[x+width*u,y+height*v]),tint,uv);
  }
  return {x,y,width,height};
}

// Mirror the same crop about the horizon. Disturb shared screen positions
// equally on adjacent water strips so a moving ripple never opens a seam.
export function lakeReflection(frame,points,horizon,tick){
  const {x,y,width,height}=frame;
  return points.map(([px,py])=>{
    const depth=(py-horizon)/height;
    const wave=Math.sin(420*depth+tick*.041)+.55*Math.sin(725*depth-tick*.063);
    return [(px-x)/width,(horizon-y)/height-depth*(1+.07*wave)];
  });
}
