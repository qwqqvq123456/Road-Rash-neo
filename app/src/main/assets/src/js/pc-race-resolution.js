// Original 4457f0 HiRes/Inset choices, 448870 render/surface dimensions.
export const RACE_RESOLUTIONS=Object.freeze([
  Object.freeze({id:1,label:'320x240 Full screen',hiRes:false,inset:false}),
  Object.freeze({id:2,label:'320x240 Inset',hiRes:false,inset:true}),
  Object.freeze({id:3,label:'640x480 Full screen',hiRes:true,inset:false}),
]);
export function sourceRaceResolution(id=3){
  const choice=RACE_RESOLUTIONS.find(entry=>entry.id===id);
  if(!choice)throw new Error('请选择原版的三种比赛分辨率之一。');
  const shift=1-Number(choice.hiRes);
  return {...choice,width:640>>shift,height:480>>shift,
    surfaceWidth:choice.inset?640:640>>shift,surfaceHeight:choice.inset?480:480>>shift,
    x:choice.inset?160:0,y:choice.inset?120:0};
}
export const DISPLAY_QUALITIES=Object.freeze(['sharp','original']);
// Display adaptation only: source resolution/HiRes and 4:3 camera stay
// independent of the browser backing buffer. Explicit320 modes stay320.
export function browserRaceRaster(mode,quality,cssWidth,cssHeight,pixelRatio=1,renderScale=1){
  const dpr=Math.min(Math.max(Number.isFinite(pixelRatio)?pixelRatio:1,1),2)*renderScale;
  if(mode&&(!mode.hiRes||quality==='original'))return {width:mode.width,height:mode.height};
  const budget=Math.min(dpr,2560/Math.max(1,cssWidth),1920/Math.max(1,cssHeight));
  return {width:Math.max(mode?.width??1,Math.round(cssWidth*budget)),
    height:Math.max(mode?.height??1,Math.round(cssHeight*budget))};
}
export function applyRaceResolution(renderer,viewport,id,quality='sharp'){
  if(!DISPLAY_QUALITIES.includes(quality))throw new Error('请选择高清显示或原版像素。');
  const mode=sourceRaceResolution(id);
  if(renderer){renderer.raceResolution=mode;renderer.displayQuality=quality;}
  if(viewport){
    Object.assign(viewport.style,{left:mode.inset?'25%':'0',top:mode.inset?'25%':'0',
      width:mode.inset?'50%':'100%',height:mode.inset?'50%':'100%'});
    if(viewport.dataset){viewport.dataset.resolution=String(mode.id);viewport.dataset.displayQuality=quality;}
  }
  return mode;
}
