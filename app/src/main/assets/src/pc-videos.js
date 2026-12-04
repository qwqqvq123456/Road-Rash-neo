// Original movie dispatch: EXE 0x416120 -> 0x449150 -> 0x4023e0.
// This pure selector does not modify career state or start a browser movie.
export function sourceMovieRand(seed) {
 const next=(Math.imul(seed>>>0,0x343fd)+0x269ec3)>>>0;
 return {seed:next,value:(next>>>16)&32767};
}
function randomIndex(value,count) {
 if(!Number.isInteger(value)||value<0||value>32767)throw RangeError('Source rand() value must be 0..32767');
 return value%count+1;
}
export function sourceRaceMovieFrontend({mode=1,outcome=0}={}) {
 // Mode 0 (Thrash) returns its non-result menu rather than result-video states.
 if(mode===0)return 9;
 return outcome===2?30:outcome===3?31:outcome===4?29:28;
}
/** The source frontend state is 28 wreck / 29 busted / 30 qualified / 31 lose.
 * levelIndex is 0..4, courseId is 1..5 and completedMask is the career byte
 * BEFORE 0x449150 marks this result. LEVEL videos are random 1..6; their suffix
 * is not the target career level. FINALWIN is used after qualifying all five
 * courses on source levelIndex 4. Return updatedMask for source-side bookkeeping.
 */
export function sourceMoviePlan({frontendState=7,mode=1,courseId=1,levelIndex=0,completedMask=0,firstStartup=true,videoEnabled=true,randomValue=0}={}) {
 if(!Number.isInteger(completedMask)||completedMask<0||completedMask>255)throw RangeError('Source completed mask');
 let family=null,count=0,updatedMask=completedMask;
 if(frontendState===28){family='wreck';count=6;}
 else if(frontendState===29){family='busted';count=6;}
 else if(frontendState===31){family='lose';count=10;}
 else if(frontendState===30) {
  if(mode!==3){
   if(!Number.isInteger(courseId)||courseId<1||courseId>5)throw RangeError('Source course ID must be 1..5');
   updatedMask|=1<<(courseId-1);
  }
  if(updatedMask===31){family=levelIndex===4?'finalwin':'level';count=levelIndex===4?0:6;}
  else {family='win';count=6;}
 } else if(firstStartup){family='intro';}
 const numbered=family&&count>0;
 // VideoMode 0 exits before rand(): disabled videos never consume a random word.
 const index=videoEnabled&&numbered?randomIndex(randomValue,count):null;
 return {file:videoEnabled&&family?`${family}${index??''}.mp4`:null,family,
  updatedMask,randomConsumed:!!(videoEnabled&&numbered),sourceFlags:4,
  firstStartup:family==='intro'?false:firstStartup,
  sourceSelection:'0x449150',sourcePlayback:'0x4023e0'};
}
/** Native frontend start handler at 0x4213c0: mode 3 skips START movies. */
export function sourceRaceStartMovie({mode=1,videoEnabled=true,randomValue=0}={}) {
 const file=videoEnabled&&mode!==3?`start${randomIndex(randomValue,6)}.mp4`:null;
 return {file,family:'start',randomConsumed:!!file,sourceFlags:2,sourceSelection:'0x4213c0',sourcePlayback:'0x4023e0'};
}
export function resolveMovieAsset(manifest,plan,{base='/public/assets/pc/video/',version=''}={}) {
 if(!plan?.file)return null;
 const record=manifest.files.find(f=>f.file===plan.file);
 if(!record)throw Error(`Original video not exported: ${plan.file}`);
 return {...record,url:base+record.file+(version?'?v='+encodeURIComponent(version):'')};
}

// Native shop menu IDs 96..110, read from the 0x421ca8 jump table and the
// 0x4216e0 activation callback. specIds follow the original vehicle table,
// rather than the showroom's Rat/Sport/Super presentation order.
export const SOURCE_SHOP_MOVIES=Object.freeze([
 [1,'rat-banzai'],[2,'rat-corsair'],[3,'rat-kamikaze'],[5,'rat-perro'],[4,'rat-killer'],
 [11,'sport-diablo'],[13,'sport-kamikaze'],[15,'sport-stiletto'],[12,'sport-dmg'],[14,'sport-perro'],
 [6,'super-banzai'],[8,'super-diablo'],[10,'super-stiletto'],[7,'super-corsair'],[9,'super-kamikaze']
].map(([specId,name],i)=>Object.freeze({specId,menuId:96+i,menuIndex:i,file:name+'.mp4'})));
/** Play once on bike activation, then show purchase frontend 24. Passive
 * highlighting does not activate this callback and must not start a loop.
 */
export function sourceShopMoviePlan({specId,videoEnabled=true,activated=true}={}) {
 const item=SOURCE_SHOP_MOVIES.find(row=>row.specId===specId);
 if(!item)throw RangeError('Unknown native shop bike');
 return {file:videoEnabled&&activated?item.file:null,family:'shop',specId,menuId:item.menuId,
  loop:false,randomConsumed:false,returnFrontend:24,sourceFlags:1,
  destination:sourceMovieDestination({height:172,sourceFlags:1}),sourceSelection:'0x4216e0',sourcePlayback:'0x4023e0'};
}
/** Manual Jukebox video entries: index 0 Jessie, index 1 Duel. Source 0x4456d0
 * temporarily forces video mode 2 when movies were disabled, then restores the
 * previous setting. A user-invoked music video is not an automatic cutscene.
 */
export function sourceJukeboxMoviePlan({index=0,videoMode=2}={}) {
 if(!Number.isInteger(index)||index<0||index>1)throw RangeError('Jukebox movie index');
 if(!Number.isInteger(videoMode)||videoMode<0||videoMode>2)throw RangeError('Source video mode');
 return {file:index===0?'jessie.mp4':'duel.mp4',family:'jukebox',loop:false,randomConsumed:false,
  sourceFlags:4,returnFrontend:16,effectiveVideoMode:videoMode||2,restoreVideoMode:videoMode,
  destination:sourceMovieDestination({videoMode:videoMode||2}),
  sourceSelection:'0x4456d0',sourcePlayback:'0x4023e0'};
}
/** The separate idle-attract timer alternates postcards and movies. This only
 * selects its movie phase; it does not invent or schedule an idle timer.
 */
export function sourceAttractMoviePlan({moviePhase=false,videoEnabled=true,randomValue=0}={}) {
 if(!Number.isInteger(randomValue)||randomValue<0||randomValue>32767)throw RangeError('Source rand() value');
 return {file:moviePhase&&videoEnabled?(randomValue%2===0?'duel.mp4':'jessie.mp4'):null,
  family:'attract',loop:false,randomConsumed:!!(moviePhase&&videoEnabled),sourceFlags:4,
  returnFrontend:9,sourceSelection:'0x423d4e',sourcePlayback:'0x4023e0'};
}

/** Native MCI destination inside the original 640x480 frontend (0x402820).
 * Mode 1 is a centered unscaled movie, mode 2 is doubled. Shop flag 1 always
 * doubles at y=20, rather than centering its differently sized 320x172 clip.
 */
export function sourceMovieDestination({width=320,height=192,sourceFlags=4,videoMode=2}={}) {
 if(!Number.isInteger(width)||width<=0||!Number.isInteger(height)||height<=0)throw RangeError('Movie dimensions');
 if(sourceFlags&1)return {x:0,y:20,width:width*2,height:height*2};
 if(videoMode===2)return {x:0,y:240-height,width:width*2,height:height*2};
 return {x:160,y:240-height+(height>>1),width,height};
}
