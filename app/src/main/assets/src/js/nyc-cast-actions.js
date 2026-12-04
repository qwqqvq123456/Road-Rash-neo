// Each entry owns twelve cells: four toward camera, four away and four fall poses.
export function streetActionLibrary(pages){
  const library=new Map();
  for(const {file,width,height,records,standing} of pages){
    for(const [key,cells] of Object.entries(records)){
      const frames=cells.map(([x,y,w,h,canvasWidth,canvasHeight,anchorX])=>({
        file,canvasWidth,canvasHeight,anchorX,anchorY:canvasHeight,flags:0,sourceScale:512,
        uvRect:[x/width,y/height,(x+w)/width,(y+h)/height],
      }));
      if(standing?.[key])frames.standing=standing[key];
      library.set(key,frames);
    }
  }
  return library;
}

export function attachStreetActions(models,family,library){
  for(const [key,model] of Object.entries(models)){
    const identity=Array.isArray(models)?model.id:key;
    const frames=library.get(family+'/'+identity);
    if(!frames||frames.length!==12)throw Error('Missing street actions for '+family+'/'+identity);
    model.streetActions=frames;
    if(frames.standing){
      model.nycFrames=[...model.nycFrames];
      model.nycFrames[0]=frames.standing;
      if(model.longitudinal)model.nycFrames[model.stridesPerView??2]=frames[4];
    }
  }
}
