import {loadPatrolSprites,patrolPose} from './nyc-patrol-art.js?v=anim40';

export const MODERN_RIDER_STYLES = ['kawasaki', 'bmw', 'ducati', 'honda', 'yamaha', 'suzuki', 'aurora', 'candy', 'tt21', 'tt27', 'tt1', 'tt5', 'tt32', 'tt10', 'tt57', 'tt35', 'tt23', 'tt12'];
export const MODERN_RIDER_VERSION = '0.91';
const riderManifests=new WeakMap();

function loadRiderManifest(get){
  if(!riderManifests.has(get)){
    const pending=get('/public/assets/custom-bikes/animated/manifest.json?v='+MODERN_RIDER_VERSION)
      .then(data=>{
        if(data.scale!==2||data.indexed!==false)throw new Error('Invalid modern rider artwork');
        return data;
      })
      .catch(error=>{riderManifests.delete(get);throw error;});
    riderManifests.set(get,pending);
  }
  return riderManifests.get(get);
}

// Recovery 286 is a rear-facing half-rise, followed by upright 289.
// Close that visual jump without changing the accepted v090 anatomy or
// the original animation clock. Scale uniformly about the planted foot.
export function modernRecoveryFrame(frame,slot){
  const scale=slot===285?1.04:slot===286?1.08:(slot===289||(slot>=291&&slot<=308))?.97:1;
  if(scale===1||!frame?.anchor)return frame;
  const density=(frame.pixelDensity??4)/scale,ground=(frame.groundY??frame.height)/(frame.pixelDensity??4);
  return {...frame,pixelDensity:density,bodyScale:scale,anchor:{...frame.anchor,
    x:frame.anchor.x*scale,y:frame.anchor.y+ground*(scale-1),
    width:frame.width/density,height:frame.height/density}};
}

export function initialRiderStyles(selected) {
  const start = Math.max(0, MODERN_RIDER_STYLES.indexOf(selected));
  return Array.from({length:3}, (_, offset) => MODERN_RIDER_STYLES[(start+offset)%MODERN_RIDER_STYLES.length]);
}

export function rivalAtlasLayout(set) {
  const pages=[...set.pages,...(set.actionPages??[]),...(set.detailEnabled===false?[]:set.detailPages??[])];
  const tiles=[];
  let top=0;
  for(let start=0;start<pages.length;start+=3){
    let left=0,rowHeight=0;
    for(const page of pages.slice(start,start+3)){
      const width=Math.round(page.width*5/16),height=Math.round(page.height*5/16);
      tiles.push({file:page.file,left,top,width,height});
      left+=width;rowHeight=Math.max(rowHeight,height);
    }
    top+=rowHeight;
  }
  return {width:Math.max(...tiles.map(tile=>tile.left+tile.width)),height:top,tiles};
}

export function drawRivalBikeStyles(count,playerStyle,random=Math.random){
  const choices=MODERN_RIDER_STYLES.filter(style=>style!==playerStyle);
  if(count>choices.length)throw new Error('Not enough distinct rival motorcycles');
  return Array.from({length:count},()=>{
    const index=Math.floor(random()*choices.length);
    return choices.splice(index,1)[0];
  });
}

export function assignRivalBikes(rivals,playerStyle,random=Math.random){
  const styles=drawRivalBikeStyles(rivals.length,playerStyle,random);
  rivals.forEach((rival,i)=>{rival.bikeStyle=styles[i];});
}

// Keep distant opponents cheap. A close opponent uses the very same pose page as the
// player, including mirrored combat and recovery poses. Pages are shared across slots.
function closeRivalPages(renderer){
  const pages=new Map(),pending=new Map(),retryAfter=new Map();
  return file=>{
    const ready=pages.get(file);
    if(ready){pages.delete(file);pages.set(file,ready);return ready;}
    if(pending.size<2&&!pending.has(file)&&Date.now()>=(retryAfter.get(file)??0)){
      const request=renderer.load('custom-bikes/animated/'+file,false,MODERN_RIDER_VERSION)
        .then(image=>{
          renderer.setTextureDetail?.(image.texture,.35);
          pages.set(file,image);
          if(pages.size>10){
            const oldest=pages.keys().next().value,old=pages.get(oldest);
            pages.delete(oldest);renderer.textureDetails?.delete(old.texture);renderer.gl?.deleteTexture(old.texture);
          }
        }).catch(()=>retryAfter.set(file,Date.now()+30000)).finally(()=>pending.delete(file));
      pending.set(file,request);
    }
    return null;
  };
}

// Decode the source sheet once, then send just the visible pose to WebGL.
// Uploading a whole sheet when a rival comes alongside can stall several frames.
function closeRivalPoses(renderer){
  const loadPage=closeRivalPages(renderer);
  function fromPage(file,frame){
    const page=loadPage(file);
    return page&&{texture:page.texture,uvRect:[frame.x/page.width,frame.y/page.height,
      (frame.x+frame.width)/page.width,(frame.y+frame.height)/page.height]};
  }
  if(typeof Worker!=='function'||typeof OffscreenCanvas!=='function'||typeof createImageBitmap!=='function')return fromPage;
  const poses=new Map(),pending=new Set(),retryAfter=new Map();
  let worker;
  try{
    worker=new Worker(new URL('./rival-pose-worker.js?v=1.58',import.meta.url));
  }catch{return fromPage;}
  worker.onmessage=onPose;
  worker.onerror=()=>{worker?.terminate();worker=null;pending.clear();};
  function onPose({data:{key,width,height,pixels}}){
    pending.delete(key);
    if(!pixels){retryAfter.set(key,Date.now()+30000);return;}
    retryAfter.delete(key);
    const texture=renderer.texture(new Uint8Array(pixels),width,height);
    renderer.setTextureDetail(texture,.35);
    poses.set(key,{texture,uvRect:[0,0,1,1]});
    if(poses.size>96){
      const oldest=poses.keys().next().value,old=poses.get(oldest);
      poses.delete(oldest);renderer.textureDetails.delete(old.texture);renderer.gl.deleteTexture(old.texture);
    }
  }
  return (file,frame)=>{
    const key=file+':'+[frame.x,frame.y,frame.width,frame.height].join(',');
    const ready=poses.get(key);
    if(ready){poses.delete(key);poses.set(key,ready);return ready;}
    if(!worker)return fromPage(file,frame);
    if(pending.size<2&&!pending.has(key)&&Date.now()>=(retryAfter.get(key)??0)){
      pending.add(key);
      const {x,y,width,height}=frame;
      worker.postMessage({url:'/public/assets/custom-bikes/animated/'+file+'?v='+MODERN_RIDER_VERSION,key,x,y,width,height});
    }
    return null;
  };
}

export async function loadModernRiders(renderer, get, slots, requested = MODERN_RIDER_STYLES, compact = false) {
  const styles = {}, errors = {};
  const closePose=compact?closeRivalPoses(renderer):null;
  let manifest;
  try {
    manifest = await loadRiderManifest(get);
  } catch (error) {
    for (const style of requested) errors[style] = error.message;
    return {styles, errors};
  }
  await Promise.all(requested.map(async style => {
    const textures = [];
    try {
      if(style==='patrol135'){styles[style]=await loadPatrolSprites(renderer,get);return;}
      const set=manifest.styles[style];
      let tiles,atlas;
      if(compact){
        const layout=rivalAtlasLayout(set);
        atlas=await renderer.load('custom-bikes/animated/rivals/'+style+'.webp',false,style==='kawasaki'?MODERN_RIDER_VERSION:'1.41');
        textures.push(atlas.texture);
        if(atlas.width!==layout.width||atlas.height!==layout.height)throw new Error('Incorrect rival atlas dimensions');
        tiles=new Map(layout.tiles.map(tile=>[tile.file,tile]));
      }
      const loadPage=async page=>{
        if(atlas)return {...atlas,tile:tiles.get(page.file),source:page};
        return renderer.load('custom-bikes/animated/'+page.file,false,MODERN_RIDER_VERSION);
      };
      const results = await Promise.allSettled(set.pages.map(async page => {
        const image = await loadPage(page);
        textures.push(image.texture);renderer.setTextureDetail?.(image.texture,.35);
        return {...image,pageFile:page.file};
      }));
      const failed = results.find(result => result.status === 'rejected');
      if (failed) throw failed.reason;
      const pages = results.map(result => result.value);
      const materialize = (frame,handledMirror=false,sourcePages=pages) => {
        const page=frame&&sourcePages[frame.page];
        if(!page)throw new Error('Missing modern rider texture');
        const sx=page.tile?page.tile.width/page.source.width:1,sy=page.tile?page.tile.height/page.source.height:1;
        const x=(page.tile?.left??0)+frame.x*sx,y=(page.tile?.top??0)+frame.y*sy;
        const close=atlas?()=>closePose(page.source.file,frame):undefined;
        return {style,texture:page.texture,close,indexed:false,width:frame.width,height:frame.height,
          groundY:frame.groundY,pixelDensity:frame.pixelDensity??4,
          anchor:frame.anchor,handledMirror,
          uvRect:[x/page.width,y/page.height,(x+frame.width*sx)/page.width,(y+frame.height*sy)/page.height]};
      };
      const frames = [];
      for (const slot of slots) {
        const frame = set.frames[slot], page = frame && pages[frame.page];
        if (!page) throw new Error('Missing modern rider frame ' + slot);
        frames[slot] = materialize(frame);
        if(set.mirroredFrames?.[slot])frames[slot].opposite=materialize(set.mirroredFrames[slot],true);
        else if(manifest.asymmetricMirrors&&manifest.mirroredSlots.includes(slot))
          throw new Error('Missing opposite-side motorcycle pose '+slot);
      }
      // Optional high-detail poses fail independently: the complete original
      // model remains playable if this small enhancement cannot be fetched.
      if(set.detailEnabled!==false&&set.detailPages?.length){
        const enhanced=await Promise.allSettled(set.detailPages.map(loadPage));
        if(enhanced.every(result=>result.status==='fulfilled')){
          const pages=enhanced.map(result=>result.value);
          for(const page of pages){textures.push(page.texture);renderer.setTextureDetail?.(page.texture,.22);}
          for(const slot of slots){
            const base=frames[slot],frame=set.detailFrames?.[slot],opposite=set.detailMirroredFrames?.[slot];
            if(frame)frames[slot]={...materialize(frame,false,pages),opposite:base.opposite};
            if(opposite)frames[slot].opposite=materialize(opposite,true,pages);
          }
        }else for(const result of enhanced)if(result.status==='fulfilled')renderer.gl?.deleteTexture(result.value.texture);
      }
      // Action repairs override only kick/run slots. Load the whole layer
      // before exposing it, so neither a partial download nor a model switch
      // can mix old and repaired phases in one animation.
      if(set.actionPages?.length){
        const results=await Promise.allSettled(set.actionPages.map(async page=>{
          const image=await loadPage(page);
          textures.push(image.texture);renderer.setTextureDetail?.(image.texture,.35);
          return {...image,pageFile:page.file};
        }));
        const failure=results.find(result=>result.status==='rejected');
        if(failure)throw failure.reason;
        const pages=results.map(result=>result.value);
        for(const slot of slots){
          const frame=set.actionFrames?.[slot],opposite=set.actionMirroredFrames?.[slot];
          if(frame)frames[slot]={...materialize(frame,false,pages),opposite:frames[slot]?.opposite};
          if(opposite)frames[slot].opposite=materialize(opposite,true,pages);
        }
      }
      for(const slot of slots)frames[slot]=modernRecoveryFrame(frames[slot],slot);
      Object.defineProperty(frames,'textures',{value:new Set(textures),enumerable:false});
      styles[style] = frames;
    } catch (error) {
      for (const texture of new Set(textures)) {renderer.textureDetails?.delete(texture);renderer.gl?.deleteTexture(texture);}
      errors[style] = error.message;
    }
  }));
  return {styles, errors};
}

// Three resident models, with at most one extra model during a switch. The old
// artwork stays valid until the complete replacement has loaded successfully.
export function createModernRiderLibrary(renderer, get, slots, initial, preferred) {
  const styles = initial.styles;
  let pool = [...new Set([...initialRiderStyles(preferred),...Object.keys(styles)])].filter(style => styles[style]).slice(0,3);
  let pending = Promise.resolve();
  return {
    styles,
    get pool() { return [...pool]; },
    select(style) {
      const selection = pending.then(async () => {
        if(style==='classic')return;
        if(!MODERN_RIDER_STYLES.includes(style))throw new Error('Unknown motorcycle');
        if(!styles[style]) {
          const loaded = await loadModernRiders(renderer,get,slots,[style]);
          if(!loaded.styles[style])throw new Error(loaded.errors[style]||'Motorcycle load failed');
          styles[style] = loaded.styles[style];
        }
        pool = [style,...pool.filter(item=>item!==style)].slice(0,3);
        for(const [id,frames] of Object.entries(styles))if(!pool.includes(id)) {
          const textures = frames.textures??new Set(frames.flatMap(frame=>frame?[frame.texture,frame.opposite?.texture]:[]).filter(Boolean));
          for(const texture of textures){renderer.textureDetails?.delete(texture);renderer.gl?.deleteTexture(texture);}
          delete styles[id];
        }
      });
      pending = selection.catch(()=>{});
      return selection;
    }
  };
}

// A rider and their detached bike retain the same style throughout recovery.
export function modernRiderFrame(assets, style, actor, close=false) {
  if(actor.patrol){
    const poses=assets.nycPolice;
    return poses?.[patrolPose(actor)]??poses?.kneel;
  }
  if (!MODERN_RIDER_STYLES.includes(style)) return null;
  if(actor.bikeStyle && assets.rivalBikes){
    const frame=(assets.modernRiders?.[actor.bikeStyle]??assets.rivalBikes[actor.bikeStyle])?.[actor.slot];
    const pose=actor.flags&1&&frame?.opposite?frame.opposite:frame;
    const detail=close&&pose?.close?.();
    return detail?{...pose,...detail}:pose;
  }
  const pool = assets.modernRiderPool ?? MODERN_RIDER_STYLES.filter(id=>assets.modernRiders?.[id]);
  const model = actor.isPlayer ? style : pool[Math.abs(actor.scheme | 0) % pool.length];
  const frame=assets.modernRiders?.[model]?.[actor.slot] ?? assets.modernRiders?.[style]?.[actor.slot] ?? null;
  return actor.flags&1&&frame?.opposite?frame.opposite:frame;
}
