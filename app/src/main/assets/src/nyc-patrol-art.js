// Independent cruiser poses share a rear-tyre contact point and keep lettering/lights on their physical sides.
async function loadSheet(renderer,get,name,version){
  const directory='custom-bikes/animated/';
  const manifest=await get('/public/assets/'+directory+name+'.json?v='+version);
  const image=await renderer.load(directory+manifest.file,false,version);
  if(image.width!==manifest.width||image.height!==manifest.height)throw Error('Incorrect police atlas dimensions');
  renderer.setTextureDetail?.(image.texture,.35);
  return Object.fromEntries(Object.entries(manifest.frames).map(([name,frame])=>{
    const {x,y,width,height}=frame;
    return [name,{...frame,texture:image.texture,indexed:false,handledMirror:true,
      uvRect:[x/image.width,y/image.height,(x+width)/image.width,(y+height)/image.height]}];
  }));
}

export async function loadPatrolSprites(renderer,get){
  const [mounted,fall]=await Promise.all([
    loadSheet(renderer,get,'nyc-patrol-hd','1.92'),
    loadSheet(renderer,get,'nyc-patrol-fall-hd','anim40').catch(error=>{
      // Keep the existing HD recovery poses available on an incomplete download.
      console.warn('Patrol fall sheet unavailable',error);return {};
    })
  ]);
  return {...mounted,...fall};
}

// LOCOP has its own CANS frame durations. Never use the ordinary rider's
// slot number to infer which phase of a police fall is on screen.
export function patrolFallFrame(assets,actor,viewYaw){
  const {fall,looseBike}=actor;
  if(!fall||fall.fallState===3||!assets.policeFrame)return null;
  const cell=(action,index=0)=>assets.policeFrame({action,cell:index,viewYaw});
  // 43ae90 publishes the current descriptor before advancing at its
  // deadline. Both Fly and FFl have control 1 on their last descriptor.
  const elapsed=ticks=>Math.max(0,ticks-1);
  function cycle(prefix,count,age){
    const first=cell(prefix+'0');
    if(!first)return null;
    // CANS2 uses one duration within each of these two sequences.
    const index=Math.floor(elapsed(age)/first.groupDuration)%count;
    return index===0?first:cell(prefix+index);
  }
  let frame;
  if(looseBike){
    // 407a90 selects 46 or 47, then queues 44. The cop table resolves
    // both sides to BFaL (three fixed cells), and 44 to BStL (48).
    if(fall.bike.action===48||fall.action===38)frame=cell('BStL');
    else{
      const first=cell('BFaL');
      if(!first)return null;
      const index=Math.floor(elapsed(fall.fallTicks)/first.groupDuration);
      frame=index>=3?cell('BStL'):index===0?first:cell('BFaL',index);
    }
  }else if(fall.action===33||fall.action===35){
    frame=cycle('Fly',5,fall.fallTicks);
  }else if(fall.action===36&&fall.frame===1){
    frame=cell('FFl6');
  }else if(fall.action===38||fall.action===37||fall.action===36&&fall.frame>1){
    // The original cop lacks playable Sta/Run/MntL. Hand back to the
    // city recovery poses only once the rider begins to get up.
    return null;
  }else if(fall.restTicks>=0){
    // 36 falls back to 37. Sprk uses four cells of the same group.
    const first=cell('Sprk');
    if(!first)return null;
    const index=Math.floor(elapsed(fall.restTicks)/first.groupDuration)%4;
    // City officers remount. Once the last rolling cell has brought them
    // upright, don't snap back to a prone sprite before the get-up.
    const lastAge=fall.landingTicks-fall.restTicks-1;
    const last=lastAge>=0?cycle('FFl',7,lastAge):null;
    frame=last?.slot===44?last:index===0?first:cell('Sprk',index);
  }else{
    // Lan, Rol and all three slow rolls resolve to action 28 for LOCOP.
    frame=cycle('FFl',7,fall.landingTicks);
  }
  const image=frame&&assets.nycPolice?.['fall'+frame.slot];
  if(!image)return null;
  return {...image,slot:frame.slot,flags:frame.flags};
}

export function patrolPose(actor){
  const {slot,combat,fall,leanAngle=0}=actor;
  if(actor.looseBike)return slot===281||slot===314?'bike':'bikeDown';
  if(actor.fallState){
    if(actor.fallState===3||slot>=309&&slot<=313)return 'mount';
    if(fall?.action===38||slot>=291&&slot<=308)return fall.frame<3?'runLeft':'runRight';
    if(fall?.action===37||slot===289)return 'stand';
    if(fall?.action===36&&fall.frame>0)return ['fall44','brace','rise','squat'][fall.frame-1];
    if(fall?.action===36||slot>=282&&slot<=286)return slot===282?'down':'kneel';
    if(fall?.action===33||fall?.action===35)return 'flight';
    if(fall?.action===28||fall?.action===29)return 'roll';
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
