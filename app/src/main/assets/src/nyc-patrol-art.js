// Independent cruiser poses share a rear-tyre contact point and keep lettering/lights on their physical sides.
export async function loadPatrolSprites(renderer,get){
  const directory='custom-bikes/animated/';
  const manifest=await get('/public/assets/'+directory+'nyc-patrol-hd.json?v=1.92');
  const image=await renderer.load(directory+manifest.file,false,'1.92');
  if(image.width!==manifest.width||image.height!==manifest.height)throw Error('Incorrect police atlas dimensions');
  renderer.setTextureDetail?.(image.texture,.35);
  return Object.fromEntries(Object.entries(manifest.frames).map(([name,frame])=>{
    const {x,y,width,height}=frame;
    return [name,{...frame,texture:image.texture,indexed:false,handledMirror:true,
      uvRect:[x/image.width,y/image.height,(x+width)/image.width,(y+height)/image.height]}];
  }));
}

export function patrolPose(actor){
  const {slot,combat,fall,leanAngle=0}=actor;
  if(actor.looseBike)return slot===281||slot===314?'bike':'bikeDown';
  if(actor.fallState){
    if(actor.fallState===3||slot>=309&&slot<=313)return 'mount';
    if(slot>=291&&slot<=308)return fall.frame%6<3?'runLeft':'runRight';
    if(slot>=282&&slot<=286)return slot===282?'down':'kneel';
    if(slot>=268&&slot<=272)return 'flight';
    if(slot>=241&&slot<=271&&fall.frame%3===1)return 'roll';
    return 'down';
  }
  if(combat?.active&&combat.type!==-1){
    if(combat.frame===0)return combat.right?'ready':'ride';
    return combat.right?'swingRight':'swingLeft';
  }
  if(actor.action===8)return 'stop';
  if(leanAngle < -0x43000)return 'left';
  if(leanAngle > 0x43000)return 'right';
  return actor.action===3?'tuck':'ride';
}
