// Source ROADRASH.EXE 0x4525c0 / 0x454240 / 0x416010 / 0x449150.
// Externally displayed levels and places are one-based. Native globals are zero-based.
export const PC_COURSE_ORDER=Object.freeze(['CITY','HIWAY','MEDLY','NAPA','CANYN']);
export const PC_RACE_START_PROGRESS=0x3200;
const validLevel=level=>Number.isInteger(level)&&level>=1&&level<=5;

export function raceFinishFor(variant,level=1){
  if(!validLevel(level))throw new RangeError('PC level must be 1 through 5');
  if(variant?.variants)variant=variant.variants[0];
  if(!variant?.sectionData)throw new TypeError('PC route sectionData is required');
  for(let sample=0;sample<variant.sampleCount;sample++){
    if(variant.sectionData[sample*4]===7&&variant.sectionData[sample*4+1]===level)
      return {level,finishSample:sample,finishProgress:sample*256,startProgress:PC_RACE_START_PROGRESS};
  }
  throw new Error('Missing source RSEC finish for PC level '+level);
}

export function raceDefinition(rules,courseId,level=1,choices){
  if(!validLevel(level))throw new RangeError('PC level must be 1 through 5');
  const course=rules?.courses?.[courseId];
  const variant=choices===undefined?course?.variants?.[0]:course?.variants?.find(v=>v.choices===choices);
  if(!variant)throw new Error('Missing PC course route '+courseId+':'+choices);
  return {...variant.levels[level-1],courseId,choices:variant.choices,
    startProgress:rules.startProgress,menuMiles:course.menuMiles[level-1],completionBit:course.completionBit};
}

export function classifyFinish(place,{networkMode=false}={}){
  if(!Number.isInteger(place)||place<1)throw new RangeError('Finish place must be a positive integer');
  const qualified=place<=(networkMode?1:3);
  return {place,qualified,resultState:qualified?2:3,result:qualified?'Win':'Lose'};
}

export function createChampionship(){return {level:1,qualifiedMask:0,complete:false};}

export function advanceChampionship(state,courseId,place,{networkMode=false}={}){
  if(!validLevel(state?.level))throw new RangeError('Invalid PC championship level');
  const index=PC_COURSE_ORDER.indexOf(courseId);
  if(index<0)throw new Error('Unknown PC course '+courseId);
  const finish=classifyFinish(place,{networkMode});
  const qualifiedMask=(state.qualifiedMask??0)|(finish.qualified?1<<index:0);
  const levelComplete=qualifiedMask===31;
  const complete=Boolean(state.complete)||(levelComplete&&state.level===5);
  // Browser transition applies the source Level/FinalWin decision immediately
  // after presenting results; original frontend video/timer sequence is separate.
  const level=levelComplete&&!complete?state.level+1:state.level;
  return {level,qualifiedMask:levelComplete||complete?0:qualifiedMask,complete,
    finish,levelComplete,previousLevel:state.level,qualifiedCoursesMask:qualifiedMask};
}

export function raceGridFor(rules,level=1){
  if(!validLevel(level))throw new RangeError('PC level must be 1 through 5');
  const source=rules?.grids?.[level===5?'finalLevel':'normal'];
  if(!source)throw new Error('PC source spawn grid is unavailable');
  return source.filter(entry=>rules.grids.ordinaryRivalSlots.includes(entry.slot)).map(entry=>({...entry}));
}
