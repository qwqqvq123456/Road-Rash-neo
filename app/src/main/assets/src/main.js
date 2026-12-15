import {CityPolice,policeGuidance} from './city-police.js?v=chase37';
import {districtBuildings,districtImages} from './nyc-districts.js?v=city35';
import {streetLevelActor} from './edo-shuto.js?v=city35';
import {edoRivers} from './edo-rivers.js?v=edo-rivers12b';
import {shibuyaSpectators,shibuyaWalkers} from './edo-shibuya.js?v=patrol36';
import {EDO_ID,createEdoCourse,edoLootSites,edoPracticeStart,edoResidentCast,edoSidewalkWalkers,edoStops,edoStatus,edoWalkOffset} from './edo-course.js?v=city35';
import {citySky} from './city-daylight.js?v=sun32';
import {edoSceneryLandmarks,loadEdoArt} from './edo-scenery.js?v=patrol36';
import {edoFurnitureContacts} from './edo-street-furniture.js?v=city-feedback28';
import {edoPlantContacts} from './edo-planting.js?v=city-feedback28';
import {edoParcels} from './edo-buildings.js?v=city35';
import {edoFrontagePeople} from './edo-shopfronts.js?v=city35';
import {edoTempleVisitors} from './edo-temple-market.js?v=edo-commute9c';
import {edoCommuterCast} from './edo-commuters.js';
import {edoGridOffset,edoTrafficTarget} from './edo-road-profile.js?v=city-feedback28';
/*! 禁止使用ai逆向本软件，涉嫌侵权，立即停止违法行为 */
import {referenceSignals} from './manhattan-streets.js?v=1.44';
import {assembleNYC,cityBuildings,nycGridSlot} from './nyc-course-scene.js?v=city35';
import {returnParkTreeArt} from './nyc-return-streets.js?v=1.54';
import {plazaFurniture} from './nyc-plaza-fixtures.js?v=1.20';
import {returnPlazaStreet} from './nyc-return-plaza.js?v=1.20';
import {neighborhoodPedestrians,neighborhoodPracticeStart,neighborhoodStreet} from './nyc-neighborhoods.js?v=1.17';
import {neighborhoodBuildingImages} from './nyc-neighborhood-buildings.js?v=1.11';
import {originalStartPresentation,separateStreetCrowds,raceStartCrowd,raceFinishCrowd,returnSquareSpectators,timesSquareSpectators} from './nyc-spectators.js?v=1.99';
import {boostReading,updateRaceCockpit} from './tt27-display.js?v=1.64';
import {returnFacadeMaterials} from './times-square-buildings.js?v=1.21';
import {timesNorthAvenue,squareGatherings,plazaShade,theatreRibbon,squareScreen,oneTimesMedia} from './times-square.js?v=1.12';
import {northSquareMedia} from './times-square-north.js?v=1.12';
import {squareReferenceFixtures} from './times-square-furnishing.js?v=1.58';
import {squareReferencePreset} from './times-square-look.js?v=1.46';
import {avenueScenery} from './nyc-avenue-scenery.js?v=1.35';
import {parkLandscapeActors} from './nyc-park-landscape.js?v=city35';
import {createNYCParkedCars,nearbyParkedCars,parkingBayRows} from './nyc-parked-cars.js?v=1.52';
import {createEdoParkedCars} from './edo-parking.js?v=city-feedback28';
import {constrainBridgeBike,constrainBridgeRider,bridgeRoadsideOffset} from './nyc-bridge-road.js?v=1.18';
import {loadNYCFacadeCatalog} from './nyc-building-catalog.js?v=arch33';
import {nycBridgeMaterials} from './nyc-bridge-materials.js?v=1.89';
import {nycRoadMaterials} from './nyc-road-materials.js?v=edo-lake16';
import {bridgeViewName} from './nyc-bridge-look.js?v=sun32';
import {curbsideScenery,installCurbSites} from './nyc-street-assets.js?v=0.99';
import {hotelEntranceTexture,manhattanPlotFacades} from './manhattan-plot-facades.js?v=arch33';
import {nativeBuildingWalls} from './pc-native-building.js?v=1.52';
import {loadManhattanFacadePhotos} from './manhattan-photo.js?v=0.97';
import {MANHATTAN_ID,installCityRaceRules,installManhattanRules,manhattanDisplay,bonusFinish} from './manhattan-course.js?v=1.62';
import {manhattanNativeArtwork,manhattanNativeStatus,manhattanStreetActors} from './manhattan-native.js?v=1.35';
import {sourceRoadsideActors,roadsideSprite,roadsideImageFiles} from './pc-roadside.js?v=city-feedback28';
import {nativeRoadsideGround,roadsideProgressWindow} from './pc-roadside-ground.js?v=0.86';
import {composePlayerInput} from './pc-player-input.js?v=0.64';
import {applyPlayerDismount} from './pc-player-extra-controls.js?v=0.64';
import {sourceKeyboardUiMask} from './pc-gamepad-input.js?v=0.64';
import {pollGamepad} from './pc-gamepad-input.js?v=0.64';
import {Renderer} from './renderer.js?v=anim40';
import {createWantedHud} from './nyc-pursuit-view.js?v=1.99';
import {createStartSignal} from './race-start-signal.js?v=2.01';
import {loadNYCCarArt} from './nyc-car-art.js?v=city-feedback28';
import {assignRivalBikes,loadModernRiders,MODERN_RIDER_STYLES,initialRiderStyles,createModernRiderLibrary} from './modern-riders.js?v=anim40';
import {loadRiderArtwork} from './pc-rider-art.js?v=0.66';
import {PCScene} from './pc-scene.js?v=city-contact25';
import {selectRidingAction,selectRidingCell} from './rider-pose.js?v=1.96';
import {snapshotBikeContact,commitBikeContact,snapshotDetachedRider,commitDetachedRider} from './pc-contact-state.js?v=city-feedback28';
import {createFront} from './front.js?v=2.01';
import {RiderFall} from './rider-fall.js?v=anim40';
import {PCDualRoad} from './pc-dual-road.js?v=0.64';
import {PCResidentRoads,mapResidentRoad} from './pc-resident-roads.js?v=0.64';
import {PCDetachedRoadWindow} from './pc-detached-roads.js?v=0.64';
import {Rivals} from './rivals.js?v=anim40';
import {buildCourseDisplay} from './pc-course.js?v=0.64';
import {PCCombat,combatSpriteSlots,selectCombatTarget} from './pc-combat.js?v=city-feedback28';
import {raceDefinition,raceGridFor,createChampionship,advanceChampionship,PC_COURSE_ORDER} from './pc-race-rules.js?v=0.64';
import {PCFinishSequence} from './pc-finish-shadow.js?v=0.64';
import {PCFinishPose} from './pc-finish-pose.js?v=0.64';
import {PCTraffic,trafficImageFiles,trafficHazardModels,createPoliceSpawn,policeSprite} from './pc-traffic.js?v=anim40';
import {attachStreetActions,streetActionLibrary} from './nyc-cast-actions.js?v=1.80';
import {streetReferenceCast,manhattanPedestrians,manhattanPedestrianFiles} from './manhattan-pedestrians.js?v=edo-scramble3';
import {NYCRoadsideContacts} from './nyc-roadside-contact.js?v=city-feedback28';
import {resolveRaceContacts} from './pc-race-contacts.js?v=city-feedback28';
import {contactRoadView,rebaseContactBody} from './pc-contact-roads.js?v=0.64';
import {parkedPoliceActors,parkedPoliceSprite,parkedPoliceImageFiles} from './pc-static-police.js?v=city-feedback28';
import {PCPoliceArrest,policeArrestCandidate,penaltyControlInput} from './pc-police-state.js?v=0.64';
import {PCWreckSequence,wreckProgressFields} from './pc-wreck-state.js?v=0.64';
import {PCPoliceAudio} from './pc-police-audio.js?v=0.64';
import {PCEffectsAudio,combatHitEffect,combatSwingEffect} from './pc-effects-audio.js?v=city-feedback28';
import {PCJukebox} from './pc-jukebox.js?v=0.64';
import {NYCAuctionMusic,NYCRideMusic} from './nyc-ride-music.js?v=1.90';
import {PCRaceMusicAudio} from './pc-race-music-audio.js?v=0.64';
import {PCVideoPlayer} from './pc-video-player.js?v=0.64';
import {setSourcePaletteDim} from './pc-palette-host.js?v=0.64';
import {sourceMovieRand,sourceMoviePlan,sourceRaceStartMovie,sourceRaceMovieFrontend,sourceShopMoviePlan,sourceJukeboxMoviePlan,resolveMovieAsset} from './pc-videos.js?v=0.64';
import {PCEngineAudio,PCEngineController} from './pc-engine-audio.js?v=0.64';
import {RoadSpeedometer,sourceSpeedMPH,sourceHUDMeterLevel} from './pc-hud-readings.js?v=edo-clock20';
import {hudNativeRiderProgress,sourceRaceHUDReadings} from './pc-hud-host.js?v=0.64';
import {sourceHUDPlayerLabel,sourceHUDOpponentLabel,sourceHUDGenericNames} from './pc-hud-labels.js?v=0.64';
import {sourceAudioRouteMask,residentNativeAudioPosition,captureRoadAudioListener,sourceRoadAudioView,inheritRelativeNativeFrame} from './pc-road-audio-host.js?v=0.64';
import {PCNearbyEngineAudio} from './pc-nearby-engine-audio.js?v=0.64';
import {validateCareerSnapshot,validateBrowserSoundSettings,encodeBrowserSave,parseBrowserSave,BROWSER_SAVE_MAX_BYTES} from './pc-browser-save.js?v=prep-music21';
import {openSaveFile,sealSaveFile,saveFileOverhead} from './save-file.js';
import {NATIVE_RRS_MAGIC,decodeNativeRRS,encodeNativeRRS,parseNativeRRSCareer,encodeNativeRRSCareer,nativeRRSPlayerName} from './pc-native-save.js?v=0.64';
import {PCNativeRelationships} from './pc-native-relationships.js?v=0.64';
import {createCareer,purchaseBike,awardRacePrize,chargeCareerPenalty} from './pc-career.js?v=0.64';
import {configurePlayerRace} from './pc-player-config.js?v=city-feedback28';
import {applyRaceResolution} from './pc-race-resolution.js?v=0.86';
import {createBrowserOptions,validateBrowserOptions} from './pc-browser-options.js?v=0.64';
import {inputHeld,isInputCode} from './pc-input-config.js?v=0.64';
import {sourceSelectThrashLevel,validateSourcePlayerName} from './pc-player-options.js?v=0.64';
import {recoverPlayerRider} from './pc-player-recovery.js?v=city-feedback28';
import {NYCLootRun,lootRules,nycLootSites} from './nyc-loot.js?v=1.92';
import {createLootUI} from './nyc-loot-ui.js?v=1.92';
import {NYCPatrol} from './nyc-patrol.js?v=1.98';
import {createNYCCampaign} from './nyc-campaign.js?v=rewards41';
import {cityServices} from './city-rewards.js?v=rewards41';
import {createRaceStandings} from './nyc-race-standings.js?v=2.02';
const $=id=>document.getElementById(id),canvas=$('game');
const renderWantedHud=createWantedHud($('nyc-wanted'));
const renderStartSignal=createStartSignal($('race-start-signal'));
const renderStandings=createRaceStandings($('nyc-standings'));
const launchParams=new URLSearchParams(location.search);
const platformH5=document.documentElement.hasAttribute('data-4399');
const campaignMode=platformH5||launchParams.get('classic')!=='1'&&!launchParams.has('view');
const controls=new Set(),pointers=new Map();
let gamepadState={held:{},mask:0,throttleRaw:null,steerRaw:null};
let core,pcControls,renderer,track,assets,manifest,frontUi,riderFall,rivals,started=false,paused=false,finished=false,sound=true,highPower=false,audio,policeAudio,audioLoading;
let effectsAudio,effectsVolume=1;
let soundListener=null;
let engineAudio,displayEngineController,nearbyEngineAudio,engineVolume=1,musicVolume=1,musicMuted=false,musicTrack=0,jukebox,jukeboxManifest;
let raceMusicAudio,raceMusicLoading,nycMusicLoading,musicRequest=0;
let auctionMusic,inAuction=false,rewardPlayback=false;
let videoPlayer,videoManifestPromise,movieSeed=Date.now()>>>0,firstMovie=true,raceFlowEpoch=0,movieRequestEpoch=0,pendingRace=false;
let engineReady=false,startupFailure=null;
let accumulator=0,lastTime=0,fpsTime=0,frames=0,fps=0,lastState,lastSteer=0,elapsed=0;
let lowFpsSeconds=0,highFpsSeconds=0;
const raceStep=1/60,displayInterval=1000/60;
const gridSeconds=3,signalEnd=gridSeconds+.8;
let signalElapsed=signalEnd;
let gridNeedsFirstDraw=false;
let nextDrawTime=0,previousManhattanPose=null;
const edoSpeedometer=new RoadSpeedometer();
let raceTick=0,hudNamesData,hudGenericNames,hudPoliceBirths=0;
let raceRules,raceInfo,raceLevel=1,championship=createChampionship(),finishResult=null,playerCombat;
let careerData,careerState=null,championshipMode='thrash',thrashChampionship=createChampionship();
let nativeCareerRecord=null,nativeRelationships=null,nativePlayerName=null,nativeRaceActive=false;
let playerCharacter=0,playerSpecId=1,playerRemap=0;
const careerStorageKey='roadrash.pc.biggame.v1';
const manualSaveKey='roadrash.pc.biggame.manual.v1',soundSettingsKey='roadrash.pc.sound.v1';
try{const settings=validateBrowserSoundSettings(JSON.parse(localStorage.getItem(soundSettingsKey)));
  if(settings){sound=settings.sound;effectsVolume=settings.effectsVolume;
    engineVolume=settings.engineVolume??1;musicVolume=settings.musicVolume??1;musicMuted=settings.musicMuted??false;musicTrack=settings.musicTrack??0;}}catch{}
let finishers=[];
const finishSequence=new PCFinishSequence();
const policeArrest=new PCPoliceArrest();
const wreckSequence=new PCWreckSequence();
let trafficData,traffic;
let parkedPoliceData,parkedPolice=[];
const cachedTrafficImages=new Map();
let manhattanData,manhattanLoad;
let roadsideMotionBytes,roadsideManifestPromise;
const cachedSourceRoadside=new Map();
let selectedCourse='CITY',selectionToken=0,routeSet,activeVariant,dualRoad,playerRoads,detachedRoads;
let riderActionGroups,riderActionData,sceneryManifestData,playerContact,playerBikeHealthInitial,finishPose;
const edoSelected=campaignMode&&(launchParams.get('run')==='edo'||launchParams.get('city')==='edo');
const cityRaceSelected=()=>selectedCourse===MANHATTAN_ID||selectedCourse===EDO_ID;
const policeMode=campaignMode&&launchParams.get('challenge')==='police';
let pursuit=null;
const squareChallenge=!edoSelected&&campaignMode&&launchParams.get('challenge')==='times-square';
const directLoop=campaignMode&&['nyc-loop','edo'].includes(launchParams.get('run'));
const services=campaignMode&&!platformH5&&(location.hostname==='moto.trainword.com'||document.documentElement.hasAttribute('data-moto-ops'))
  ?cityServices(edoSelected?'edo':'nyc',policeMode?'police':squareChallenge?'square':launchParams.has('practice')?'practice':'race'):null;
let challengeStart=0,challengeFinish=0,challengeClockStart=null;
let patrol=null,lootRun=null,campaign=null,campaignLoadout=null,campaignBikeLibrary;
const cachedRoutes=new Map(),cachedHorizons=new Map(),cachedScenery=new Map(),cachedTextures=new Map(),displayRoutes=new Map();
function held(name){return inputHeld(browserOptions.inputConfig,controls,name)||Boolean(gamepadState.held[name])||[...pointers.values()].includes(name);}
function release(){gamepadState={held:{},mask:0,throttleRaw:null,steerRaw:null};controls.clear();pointers.clear();document.querySelectorAll('[data-control]').forEach(b=>b.classList.remove('active'));}
function bigGame(){return frontUi?.selectedMode()==='big';}
const lootAvailable=()=>cityRaceSelected()&&!bigGame()&&!renderer?.squareView;
const lootUI=createLootUI({hangerCost:lootRules.hangerCost,
  onModeChange:()=>lootUI.updateMenu(lootAvailable()),
  openBag:id=>{if(lootRun?.open(id))lootUI.renderResult(lootRun.snapshot());},
  cycleHanger:()=>{if(!paused&&!finished)lootRun?.cycleHanger();canvas.focus({preventScroll:true});},
  discardBag:()=>{if(!paused&&!finished)lootRun?.discard();canvas.focus({preventScroll:true});},
});
$('game-language').addEventListener('click',()=>{
  lootUI.updateMenu(!$('loot-setup').hidden);
  if(finished&&lootRun)lootUI.renderResult(lootRun.snapshot());
});
function applyCargo(controls,motion,kg){
  const wholeKg=Math.round(kg);
  controls.pc_race_set_cargo_mass(wholeKg);motion.pc_motion_set_cargo_mass(wholeKg);
}
function stepLoot(justDismounted){
  const racers=rivals.items.map(rival=>({id:rival.index,roadRoute:rival.roadRoute,
    progress:rival.progress,lateral:rival.lateral,fallen:Boolean(rival.fall.fallState),finished:rival.finished}));
  lootRun.step([{id:'player',roadRoute:activeVariant,progress:core.pc_motion_progress(),lateral:core.pc_motion_lateral(),
    fallen:Boolean(riderFall.fallState),dismounted:justDismounted},...racers],raceTick);
}
function updateCareer(next,{nativeRecord}={}){
  if(careerState?.characterId!==next.characterId){nativeCareerRecord=null;nativeRelationships=null;nativeRaceActive=false;}
  if(nativeRecord!==undefined){
    nativeCareerRecord=nativeRecord;nativeRaceActive=false;
    nativeRelationships=new PCNativeRelationships(riderActionData,next.profileIndex,nativeRecord?.relationships);
    if(nativeRecord)applyNativePlayerName(nativeRecord);else nativePlayerName=null;
    rivals?.setNativeRelationships?.(nativeRelationships);
  }
  careerState=next;frontUi.setCareer(careerState,careerData);
  const saved={...next};
  try{const native=currentNativeCareerRecord();if(native)saved.nativeRRS=Array.from(encodeNativeRRS(native));}catch{}
  // A career confirmed before optional native metadata is ready must still
  //be saved. Native snapshot failure must not discard its money/progress.
  try{localStorage.setItem(careerStorageKey,JSON.stringify(saved));}catch{}
}
function restoreCareer(){
  try{
    const saved=JSON.parse(localStorage.getItem(careerStorageKey)),career=validateCareerSnapshot(careerData,saved);
    if(!career)return null;
    let native=null;
    if(saved.nativeRRS!==undefined){
      if(!Array.isArray(saved.nativeRRS)||saved.nativeRRS.length!==160||saved.nativeRRS.some(x=>!Number.isInteger(x)||x<0||x>255))return null;
      const parsed=parseNativeRRSCareer(careerData,Uint8Array.from(saved.nativeRRS));
      if(parsed.career.characterId!==career.characterId)return null;
      native=parsed.native;applyNativePlayerName(native);
    }
    nativeCareerRecord=native;nativeRaceActive=false;
    nativeRelationships=new PCNativeRelationships(riderActionData,career.profileIndex,native?.relationships);
    return career;
  }catch{}
  return null;
}
function effectivePlayerName(){return nativePlayerName??browserOptions.playerName;}
function campaignRiderName(){return campaign?.riderName()||'玩家';}
function applyNativePlayerName(record){
  const name=nativeRRSPlayerName(record);
  if(validateSourcePlayerName(name)!==null){nativePlayerName=null;setBrowserOptions({...browserOptions,playerName:name});}
  else nativePlayerName=name;
}
function currentNativeCareerRecord(){
  if(!careerState||!riderActionData)return null;
  if(nativeRelationships?.profileIndex!==careerState.profileIndex)
    nativeRelationships=new PCNativeRelationships(riderActionData,careerState.profileIndex);
  const place=nativeRaceActive?finishResult?.finish?.place:null;
  const courseId=nativeRaceActive?(raceRules?.courseOrder?.indexOf(selectedCourse)??-1)+1:undefined;
  const binary=encodeNativeRRSCareer(careerData,riderActionData,careerState,{
    playerName:effectivePlayerName(),native:nativeCareerRecord,relationships:nativeRelationships.snapshot(),
    courseId:courseId||undefined,finishRankIndex:Number.isInteger(place)&&place>=1&&place<=15?place-1:undefined,
  });
  nativeCareerRecord=decodeNativeRRS(binary);return nativeCareerRecord;
}
const browserOptionsKey='roadrash.pc.options.v1';
let browserOptions=createBrowserOptions();
try{browserOptions=validateBrowserOptions(JSON.parse(localStorage.getItem(browserOptionsKey)))??browserOptions;}catch{}
function setBrowserOptions(value){
  const next=validateBrowserOptions(value);if(!next)throw Error('游戏设置无效。');
  browserOptions=next;release();applyRaceResolution(renderer,$('race-viewport'),next.resolution,next.displayQuality);
  try{localStorage.setItem(browserOptionsKey,JSON.stringify(next));}catch{}
}
function readBrowserGamepad(){
  let pads=[];try{pads=typeof navigator.getGamepads==='function'?navigator.getGamepads():[];}catch{}
  return pollGamepad(browserOptions.gamepad,pads);
}
function getRestroomState(){
  const pad=readBrowserGamepad();

  let canLoad=false;try{canLoad=engineReady&&Boolean(localStorage.getItem(manualSaveKey));}catch{}
  return {canSave:engineReady&&Boolean(careerState),canLoad,...getSoundPreferences(),...browserOptions,
    playerName:effectivePlayerName(),nativePlayerName,saveLabel:'Save：浏览器手动存档 · Save Game As：原版 .RRS / 加密备份',
    gamepadStatus:!browserOptions.gamepad.enabled?'手柄未启用。':pad.connected?'已连接 · '+pad.label:'尚未检测到该端口的手柄；按手柄按钮后点 Refresh。',
    gameMode:frontUi?.gameMode()??'thrash',thrashLevel:championshipMode==='thrash'?championship.level:thrashChampionship.level,
    jukeboxTracks:engineReady?(jukeboxManifest?.tracks??[]):[],jukeboxTrack:musicTrack,jukeboxPlaying:jukebox?.playing??false,raceMusic:raceMusicAudio?.state()??{status:'idle'}};
}
function getSoundPreferences(){return {sound,effectsVolume,engineVolume,musicVolume,musicMuted,musicTrack};}
function musicEnabled(){return !musicMuted&&musicVolume>0;}
function toggleBackgroundMusic(){
  const enabled=musicEnabled();
  setSoundPreferences({...getSoundPreferences(),musicMuted:enabled,musicVolume:musicVolume||1});
  return musicEnabled();
}
function setSoundPreferences(value){
  const settings=validateBrowserSoundSettings(value);if(!settings)throw Error('声音设置无效。');
  sound=settings.sound;effectsVolume=settings.effectsVolume;
  engineVolume=settings.engineVolume??1;musicVolume=settings.musicVolume??1;musicTrack=settings.musicTrack??0;
  musicMuted=settings.musicMuted??musicMuted;
  jukebox?.select(musicTrack);jukebox?.setMix(sound&&!rewardPlayback&&musicEnabled(),musicVolume);videoPlayer?.setMuted(!sound||rewardPlayback);
  try{localStorage.setItem(soundSettingsKey,JSON.stringify(getSoundPreferences()));}catch{}
  $('sound').textContent='声音：'+(sound?'开':'关');$('sound').setAttribute('aria-pressed',String(sound));
  updateAudio();return settings;
}
async function onRestroomAction(action,value){
  if(action==='gamepadRefresh')return {ok:true,message:'手柄状态已刷新。',state:getRestroomState()};
  if(['resolution','displayQuality','name','input','gamepad'].includes(action)){
    const field={resolution:'resolution',displayQuality:'displayQuality',name:'playerName',input:'inputConfig',gamepad:'gamepad'}[action];
    setBrowserOptions({...browserOptions,[field]:value});
    if(action==='name'){nativePlayerName=null;if(careerState)updateCareer(careerState);}
    return {ok:true,message:'设置已保存。',state:getRestroomState()};
  }

  if(action==='jukeboxStop'){jukebox?.stop();return {ok:true,message:'已停止试听。',state:getRestroomState()};}
  if(action==='sound'){setSoundPreferences(value);return {ok:true,message:'声音设置已更新。',state:getRestroomState()};}
  if(!engineReady)return {ok:false,message:'游戏资源仍在读取，请稍后重试。'};
  if(action==='level'){
    const mode=frontUi.gameMode();
    sourceSelectThrashLevel({mode,profileIndex:0,level:value});
    highPower=false;$('bike-power').textContent='高性能车：关';$('bike-power').setAttribute('aria-pressed','false');
    thrashChampionship={...createChampionship(),level:value,qualifiedMask:0};
    if(championshipMode==='thrash')championship={...thrashChampionship};
    frontUi.setChampionship(thrashChampionship,raceRules);
    return {ok:true,message:'Thrash 等级已更新；Big Game 生涯保持原进度。',state:getRestroomState()};
  }
  if(action==='jukeboxVideo'){
    jukebox?.stop();const result=await playMovie(sourceJukeboxMoviePlan({index:value,videoMode:1}));
    return {ok:result.reason!=='error',message:result.reason==='error'?'原版音乐视频读取或解码失败。':'原版音乐视频已结束。',state:getRestroomState()};
  }
  if(action==='jukeboxSelect'||action==='jukeboxPlay'){
    const track=jukebox.select(value);setSoundPreferences({...getSoundPreferences(),musicTrack:value});
    const playing=action==='jukeboxPlay'?await jukebox.play():false;
    return {ok:true,message:playing?'Playing · '+track.artist+' — '+track.title:'已选择 · '+track.title,state:getRestroomState()};
  }
  if(action==='load'){
    if(value&&value.size>BROWSER_SAVE_MAX_BYTES+saveFileOverhead)throw Error('存档过大，未读取。');
    let saved,isNative=false;
    if(value){
      const raw=new Uint8Array(await value.arrayBuffer());
      isNative=/\.rrs$/i.test(value.name??'')||raw.length===160&&new DataView(raw.buffer).getUint32(4,true)===NATIVE_RRS_MAGIC;
      if(isNative)saved=parseNativeRRSCareer(careerData,raw);
      else{
        const {text,legacy}=openSaveFile(raw,'classic',BROWSER_SAVE_MAX_BYTES,value.name);
        saved=parseBrowserSave(careerData,text);
        if(legacy&&!window.confirm(document.documentElement.lang==='en'
          ?'This legacy JSON save has no integrity check. Replace your career with this backup?'
          :'旧版 JSON 存档无法校验是否改过。使用此备份替换当前生涯？'))
          return {ok:false,message:'已取消载入。'};
      }
    }else{
      const text=localStorage.getItem(manualSaveKey);
      if(!text)return {ok:false,message:'没有手动存档，请先保存或选择备份文件。'};
      saved=parseBrowserSave(careerData,text);
    }
    if(saved.preferences)setBrowserOptions(saved.preferences);
    updateCareer(saved.career,{nativeRecord:saved.native??null});
    frontUi.setRestroomState(getRestroomState());frontUi.useLoadedCareer(careerState,careerData);
    championshipMode='big';championship={level:careerState.level,qualifiedMask:careerState.qualifiedMask,complete:careerState.completed};
    frontUi.setChampionship(championship,raceRules);if(saved.settings)setSoundPreferences(saved.settings);
    highPower=false;$('bike-power').textContent='高性能车：关';$('bike-power').setAttribute('aria-pressed','false');
    return {ok:true,message:isNative?'已读取原版 RRS 生涯及对手关系。RRS 不含浏览器设置与通关记录；Done 返回街道。':'已读取生涯，Done 返回街道。',state:getRestroomState()};
  }
  if(action==='save'||action==='saveAs'||action==='saveJSON'){
    if(!careerState)return {ok:false,message:'请先在 Big Game 确认角色。'};
    const native=currentNativeCareerRecord();
    const text=action==='saveAs'?null:encodeBrowserSave(careerData,careerState,getSoundPreferences(),browserOptions,native);
    if(action==='save')localStorage.setItem(manualSaveKey,text);
    else{
      const bytes=action==='saveAs'?encodeNativeRRS(native):sealSaveFile(text,'classic',BROWSER_SAVE_MAX_BYTES);
      const url=URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}));
      const anchor=document.createElement('a');anchor.href=url;
      anchor.download='road-rash-'+careerState.characterId+'-level-'+careerState.level+(action==='saveAs'?'.RRS':'.motosave');
      document.body.appendChild(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
    }
    updateCareer(careerState);
    return {ok:true,message:action==='save'?'生涯与对手关系已保存到本浏览器手动存档。':action==='saveAs'?'已导出原版 RRS 存档。':'已导出加密生涯备份。',state:getRestroomState()};
  }
  return {ok:false,message:'该设置尚未接入。'};
}
function selectChampionshipMode(){
  const mode=bigGame()?'big':'thrash';
  if(mode===championshipMode)return;
  if(championshipMode==='thrash')thrashChampionship={...championship};
  championship=mode==='big'&&careerState?{level:careerState.level,qualifiedMask:careerState.qualifiedMask,
    complete:Boolean(careerState.completed)}:{...thrashChampionship};
  championshipMode=mode;
}
function confirmCareerCharacter(id){
  if(!careerData||!core)return false;
  if(!careerState||careerState.characterId!==id)updateCareer(createCareer(careerData,id));
  else frontUi.setCareer(careerState,careerData);
  selectChampionshipMode();
  championship={level:careerState.level,qualifiedMask:careerState.qualifiedMask,complete:Boolean(careerState.completed)};
  highPower=false;$('bike-power').textContent='高性能车：关';$('bike-power').setAttribute('aria-pressed','false');
  frontUi.setChampionship(championship,raceRules);
  return true;
}
function buyCareerBike(specId){
  if(!careerState||!bigGame())return {ok:false,reason:'unavailable'};
  const result=purchaseBike(careerData,careerState,specId);
  if(result.ok)updateCareer(result.state);
  return result;
}
function state(){
  const rawProgress=core.pc_motion_progress(),rawLateral=core.pc_motion_lateral();
  const cameraFocusProgress=riderFall?.fallState?core.pc_rider_progress():rawProgress;
  // Projection consumes the raw PC progress/lateral fields below. The legacy
  // speed/distance conversions remain for audio and diagnostics only.
  const rawSpeed=pcControls.pc_race_raw_speed();
  const ridingAction=finishPose?.descriptor?5:selectRidingAction({rawSpeed,acceleration:pcControls.pc_race_acceleration(),
    physicsFlags:core.pc_motion_slip_flags(),motionF4:core.pc_motion_vertical_speed(),motion100:core.pc_motion_height_feedback()});
  const riderPoseDescriptor=finishPose?.descriptor;
  const ridingCell=selectRidingCell(riderPoseDescriptor?{groups:riderActionData.groups,ridingActions:{5:riderPoseDescriptor}}:riderActionData,
    ridingAction,{viewYaw:0,leanAngle:core.pc_motion_lean()});
  const riderPose=ridingCell?.tag??'Ride';
  return {speed:rawSpeed/64,rawSpeed,rawRPM:displayEngineController?.pitch.rpm??0x2000,nitroActive:Boolean(pcControls.pc_race_nitro_active?.()),nitroUses:pcControls.pc_race_nitro_uses?.()??0,nitroCharge:pcControls.pc_race_nitro_charge(),nitroCapacity:pcControls.pc_race_nitro_capacity(),nitroMinimum:pcControls.pc_race_nitro_minimum(),riderPose,playerRemap,riderPoseDescriptor,
    gear:pcControls.pc_race_gear(),lateral:rawLateral/(256*1100),distance:rawProgress/32,
    heading:core.pc_motion_heading(),leanAngle:core.pc_motion_lean(),
    roadRoute:activeVariant,riderRoadRoute:riderFall?.roadRoute??activeVariant,
    arrestCameraElapsed:policeArrest.cameraElapsed,
    rawProgress,rawLateral,surfaceClass:core.pc_motion_surface_class(),elapsed,
    steer:lastSteer,riderSlot:riderFall?.fallState?riderFall.slot():(ridingCell?.slot??3),
    riderFlags:riderFall?.fallState?(riderFall.flags()??0):(ridingCell?.flags??0),
    fallState:riderFall?.fallState??0,riderAction:riderFall?.fallState?riderFall.action:ridingAction,
    riderFrame:riderFall?.frame??0,
    rawRiderProgress:riderFall?.fallState?core.pc_rider_progress():rawProgress,
    rawRiderLateral:riderFall?.fallState?core.pc_rider_lateral():rawLateral,
    rawRiderSpeed:riderFall?.fallState?core.pc_rider_speed():pcControls.pc_race_raw_speed(),
    rawRiderHeight:riderFall?.fallState?core.pc_rider_height()+core.pc_rider_ground_height()*256:core.pc_motion_height()+core.pc_motion_ground_height()*256,
    riderGroundHeight:riderFall?.fallState?core.pc_rider_ground_height()*256:core.pc_motion_ground_height()*256,
    rawBikeHeight:core.pc_motion_height()+core.pc_motion_ground_height()*256,
    bikeGroundHeight:core.pc_motion_ground_height()*256,
    riderHeading:riderFall?.fallState?core.pc_rider_heading():core.pc_motion_heading(),
    riderGrounded:riderFall?.fallState?Boolean(core.pc_rider_grounded()):true,
    rivals:(rivals?.visible(cameraFocusProgress)??[]).map(rival=>{
      const action=selectRidingAction({rawSpeed:rival.core.pc_race_raw_speed(),acceleration:rival.core.pc_race_acceleration(),
        physicsFlags:rival.motion.pc_motion_slip_flags(),motionF4:rival.motion.pc_motion_vertical_speed(),motion100:rival.motion.pc_motion_height_feedback()});
      const cell=selectRidingCell(riderActionData,action,{viewYaw:0,leanAngle:rival.motion.pc_motion_lean()});
      const detached=Boolean(rival.fall.fallState);
      return {...rival,ridingAction:action,slot:detached?rival.fall.slot():(cell?.slot??3),flags:detached?rival.fall.flags():(cell?.flags??0),
        drawProgress:detached?rival.motion.pc_rider_progress():rival.progress,
        drawLateral:detached?rival.motion.pc_rider_lateral():rival.lateral,
        drawHeight:detached?rival.motion.pc_rider_height()+rival.motion.pc_rider_ground_height()*256:rival.motion.pc_motion_height()+rival.motion.pc_motion_ground_height()*256,
        riderGroundHeight:detached?rival.motion.pc_rider_ground_height()*256:rival.motion.pc_motion_ground_height()*256,
        bikeHeight:rival.motion.pc_motion_height()+rival.motion.pc_motion_ground_height()*256,
        bikeGroundHeight:rival.motion.pc_motion_ground_height()*256,
        drawHeading:detached?rival.motion.pc_rider_heading():rival.motion.pc_motion_heading()};
    }),worldActors:[...(traffic?.renderObjects()??[]),...parkedPolice,
      ...nearbyParkedCars(assets?.parkedCars,cameraFocusProgress)],
    tick:raceTick,rank:finishSequence.place??finishResult?.finish.place??rivals?.rank(rawProgress)??1,raceLevel,
    pursuit:pursuit?.snapshot()??null,wanted:patrol?.snapshot()??null,loot:lootRun?.snapshot()??null,started,paused,finished};
}
function pause(value=true){if(!started||finished||paused===value)return;paused=value;lastTime=0;edoSpeedometer.reset(true);if(value){
    const controls=$('ride-progress-actions');
    controls.hidden=!checkpointMode();
    const saved=saveRide();
    if(!controls.hidden)$('ride-save-status').textContent=saved?'已保存比赛进度':riderFall.fallState?'将从上次骑行存档点继续':'本机暂未保存';
  }accumulator=0;release();updateAudio();setSourcePaletteDim($('race-viewport'),value);$('paused').hidden=!value;$('pause').textContent=value?'继续':'暂停';if(!value)canvas.focus({preventScroll:true});}
function displayRoute(variant){
  if(selectedCourse===EDO_ID){
    if(!displayRoutes.has(EDO_ID)){
      const route=manhattanDisplay(manhattanData,variant);
      route.id=EDO_ID;route.edo=route.custom;delete route.custom;
      displayRoutes.set(EDO_ID,route);
    }
    return displayRoutes.get(EDO_ID);
  }
  if(selectedCourse===MANHATTAN_ID){
    const key='MANHATTAN:'+variant.choices;if(!displayRoutes.has(key))displayRoutes.set(key,manhattanDisplay(manhattanData,variant));return displayRoutes.get(key);
  }
  const key=selectedCourse+':'+variant.choices;
  if(displayRoutes.has(key))return displayRoutes.get(key);
  const route=buildCourseDisplay(selectedCourse,variant,sceneryManifestData);
  displayRoutes.set(key,route);
  return route;
}
async function loadScenery(id,{includeFacades=true}={}){
  const {sceneryMipRGBA,sourceDisplayPalette}=await import('./pc-scenery-mips.js?v=0.64');
  const metadata=await get('/public/assets/pc/scenery/manifest-'+id.toLowerCase()+'.json?v=0.64');
  const facades=new Map(),edgeMaterials=new Map(),shoulders=new Map(),rails=new Map(),bridgeImages=new Map();
  const binary=async file=>{
    const key='pc/scenery/'+file;
    if(!cachedTextures.has(key))cachedTextures.set(key,get('/public/assets/'+key+'?v=0.64','arrayBuffer')
      .then(bytes=>new Uint8Array(bytes)).catch(error=>{cachedTextures.delete(key);throw error;}));
    return cachedTextures.get(key);
  };
  const palette=metadata.palette?sourceDisplayPalette(await binary(metadata.palette.file)):null;
  const image=async source=>{
    if(!source?.file)return null;
    const path='pc/scenery/'+source.file;
    if(!cachedTextures.has(path))cachedTextures.set(path,renderer.load(path).catch(error=>{cachedTextures.delete(path);throw error;}));
    const asset={...source,...await cachedTextures.get(path)};
    renderer.worldTextureFlags.set(asset.texture,source.sourceFlags??0);
    if(source.levels?.length&&source.mipBundle&&palette){
      const chainKey=path+'#original-mips';
      if(!cachedTextures.has(chainKey))cachedTextures.set(chainKey,(async()=>{
        const bundle=await binary(source.mipBundle.file);
        if(bundle.length!==source.mipBundle.byteLength)throw new Error(source.mipBundle.file+' 原Mip长度不符');
        const levels=[asset];
        for(const level of source.levels.slice(1)){
          const pixels=sceneryMipRGBA(level,bundle,palette,{transparentZero:source.transparentZero});
          const texture=renderer.texture(pixels,level.width,level.height);
          renderer.worldTextureFlags.set(texture,source.sourceFlags??0);
          levels.push({texture,width:level.width,height:level.height,indexed:false});
        }
        return {metadata:source,levels};
      })().catch(error=>{cachedTextures.delete(chainKey);throw error;}));
      const chain=await cachedTextures.get(chainKey);
      renderer.worldTextureMips??=new Map();renderer.worldTextureMips.set(asset.texture,chain);
    }
    return asset;
  };
  if(includeFacades)await Promise.all(Object.entries(metadata.facadeSlots).map(async([family,slots])=>{
    const images=new Map();
    await Promise.all(slots.map(async(source,slot)=>{
      if(!source?.file)return;
      images.set(slot,await image(source));
    }));
    facades.set(Number(family),images);
  }));
  await Promise.all([['edgeSlots',edgeMaterials],['shoulderSlots',shoulders]].flatMap(([field,target])=>
    Object.entries(metadata[field]).flatMap(([family,slots])=>slots.flatMap((variants,slot)=>
      (variants??[]).map(async(source,variant)=>{
        const asset=await image(source);
        if(asset)target.set(family+':'+slot+':'+variant,asset);
      })))));
  await Promise.all(Object.entries(metadata.railSlots??{}).flatMap(([family,slots])=>
    slots.map(async(source,slot)=>{const asset=await image(source);if(asset)rails.set(family+':'+slot,asset);} )));
  await Promise.all(Object.values(metadata.bridgeSlots??{}).flatMap(slots=>slots.flatMap(source=>
    [...(source?.rows??[]).flat(),...Object.values(source?.entrance??{})].map(async leaf=>{
      const asset=await image(leaf);if(asset)bridgeImages.set(leaf.file,asset);
    }))));
  return {metadata,facades,edgeMaterials,shoulders,rails,bridgeImages};
}
const spectatorCasts=new Map();
function loadSpectatorCast(id=MANHATTAN_ID){
  const choice=new URLSearchParams(location.search).get('marshal');
  const style=['city','canyon','marshal'].includes(choice)?choice:
    id==='CANYN'?'canyon':(id==='CITY'||id===MANHATTAN_ID)?'city':'marshal';
  if(!spectatorCasts.has(style))spectatorCasts.set(style,Promise.all([
    get('/public/assets/nyc-cast107/manifest.json?v=1.07'),
    get('/public/assets/nyc-starter/'+style+'.json?v=1.79')])
    .then(([cast,marshal])=>({...cast,courseMarshal:cast.marshal,marshal}))
    .catch(error=>{spectatorCasts.delete(style);throw error;}));
  return spectatorCasts.get(style);
}
async function loadTrafficImages(id,pedestrians=[],spectators=null){
  if(cachedTrafficImages.has(id))return cachedTrafficImages.get(id);
  const pending=(async()=>{
    const images=new Map(),cast=spectators??await loadSpectatorCast(id);
    const hdFiles=manhattanPedestrianFiles([...pedestrians,...cast.spectators.map(model=>({model})),{model:cast.marshal}]);
    const peopleFiles=new Set(hdFiles);
    for(const model of trafficHazardModels(trafficData,id))
      for(const frame of model.slots)if(frame.file)hdFiles.add(frame.file);
    const files=[...new Set([...trafficImageFiles(trafficData,id),...hdFiles])];
    for(let i=0;i<files.length;i+=24)await Promise.all(files.slice(i,i+24).map(async file=>{
      const custom=file.startsWith('nyc-')||file.startsWith('edo/');
      const pedestrianCutout=custom&&peopleFiles.has(file);
      const cutout=pedestrianCutout&&id===EDO_ID?'edo':pedestrianCutout;
      const version=file==='edo/residents.webp'?'2':file==='edo/profile-walkers.webp'?'3':pedestrianCutout?'1.99':custom?'0.99':'0.64';
      const image=await renderer.load(custom?file:'pc/traffic/'+file,false,version,!custom&&hdFiles.has(file),cutout);
      if(custom&&!pedestrianCutout)renderer.setTextureDetail(image.texture,0,true);
      images.set(file,image);
    }));
    if(parkedPoliceData.records.some(record=>record.course===id))
      await Promise.all(parkedPoliceImageFiles(parkedPoliceData).map(async file=>{
        images.set('../parked-police/'+file,await renderer.load('pc/parked-police/'+file));
      }));
    return images;
  })();
  cachedTrafficImages.set(id,pending);
  try{return await pending;}catch(error){cachedTrafficImages.delete(id);throw error;}
}
async function loadSourceRoadside(id,routes,scenery){
 return courseResource(cachedSourceRoadside,id,async()=>{
  roadsideManifestPromise??=get('/public/assets/pc/roadside/manifest.json?v=0.86').catch(error=>{roadsideManifestPromise=null;throw error;});
  const metadata=await roadsideManifestPromise,groundCore=(await WebAssembly.instantiate(roadsideMotionBytes,{})).instance.exports;
  const byRoute=new Map(),images=new Map(),files=new Set();
  for(const route of routes.variants){
   const display=buildCourseDisplay(id,route,scenery.metadata);
   const source=sourceRoadsideActors(metadata,id,route,{families:display.families,heightAt:nativeRoadsideGround(groundCore,route,display)});
   const records=source.map(actor=>({...actor,...roadsideSprite(actor),height:actor.height,file:'pc/roadside/'+roadsideSprite(actor).file}));
   byRoute.set(route,records);for(const record of records)files.add(record.file);
  }
  await Promise.all([...files].map(async file=>{
   const key=file+'#roadside';if(!cachedTextures.has(key))cachedTextures.set(key,renderer.load(file,false,'0.86').catch(error=>{cachedTextures.delete(key);throw error;}));
   images.set(file,await cachedTextures.get(key));
  }));
  return {images,actors:(track,state,scene)=>{
   const visible=new Set([track.variant]);for(const row of scene.roadRows??[])for(const node of row)visible.add(node.roadRoute);
   return [...visible].flatMap(route=>{
    const progress=route===track.variant?scene.cameraProgress:mapResidentRoad(track.variant,route,scene.cameraProgress)?.progress;
    return progress==null?[]:roadsideProgressWindow(byRoute.get(route)??[],progress,progress+34*256);
   });
  }};
 });
}
function prepareResidentRoute(variant){
  const display=displayRoute(variant);
  variant.runtimeEdges=display.runtimeEdges;variant.runtimeSectionData=display.runtimeSectionData;
  variant.runtimeGeometry=dualRoad?.runtimeGeometry(variant)??variant;
  return variant;
}
function residentFinish(variant){if(squareChallenge&&challengeFinish)return challengeFinish;return raceDefinition(raceRules,selectedCourse,raceLevel,variant.choices).finishProgress;}
function installVariant(variant,resetMotion=false){
  if(variant.sampleCount>core.pc_motion_route_capacity())throw new Error('赛道采样数超出 PC 运动内核容量');
  if(resetMotion)detachedRoads?.release();
  else detachedRoads?.ensure(activeVariant);
  activeVariant=prepareResidentRoute(variant);track=displayRoute(variant);
  track.variant=variant;track.dualRoad=dualRoad;
  const geometry=variant.runtimeGeometry=dualRoad?.runtimeGeometry(variant)??variant;
  const metrics=core.pc_motion_metric_ptr(Number(Boolean(variant.stationLengths)));
  if(variant.stationLengths)new Uint16Array(core.memory.buffer,metrics,variant.stationLengths.length).set(variant.stationLengths);
  new Int8Array(core.memory.buffer,core.pc_motion_route_ptr(),variant.pairs.length).set(variant.pairs);
  if(!core.pc_motion_set_route_length(variant.sampleCount))throw new Error('PC 赛道采样初始化失败');
  new Int32Array(core.memory.buffer,core.pc_motion_surface_ptr(),variant.surface.length).set(geometry.surface);
  new Int8Array(core.memory.buffer,core.pc_motion_edge_ptr(),variant.edges.length).set(track.runtimeEdges);
  new Uint8Array(core.memory.buffer,core.pc_motion_section_ptr(),variant.sectionKinds.length).set(variant.sectionKinds);
  new Int32Array(core.memory.buffer,core.pc_motion_height_surface_ptr(),variant.sideHeights.length).set(geometry.sideHeights);
  new Int32Array(core.memory.buffer,core.pc_motion_edge_shape_ptr(),variant.edgeShapeBaseline.length).set(variant.edgeShapeBaseline);
  new Int32Array(core.memory.buffer,core.pc_motion_terrain_ptr(),variant.terrainBaseline.length).set(geometry.terrainBaseline);
  new Uint8Array(core.memory.buffer,core.pc_motion_section_data_ptr(),variant.sectionData.length).set(track.runtimeSectionData);
  if(!core.pc_motion_set_surface_prefix_length(variant.sampleCount))throw new Error('PC 路面节点初始化失败');
  if(traffic?.courseId===selectedCourse)traffic.setRoute(variant);
  if(parkedPoliceData)parkedPolice=parkedPoliceActors(parkedPoliceData,trafficData,selectedCourse,variant,{level:raceLevel});
  if(raceRules)raceInfo=raceDefinition(raceRules,selectedCourse,raceLevel,variant.choices);
  if(squareChallenge&&challengeFinish)raceInfo.finishProgress=challengeFinish;
  if(resetMotion)core.pc_motion_reset();
}
function checkpointMode(){
  return campaign&&!policeMode&&!squareChallenge&&!launchParams.has('practice')&&cityRaceSelected();
}
function checkpointFits(c){
  if((c.course??MANHATTAN_ID)!==selectedCourse)return false;
  const places=[c.player,...c.rivals,...(c.officers??(c.police?[c.police]:[])),...c.bags.flatMap(b=>b.ground?[b.ground]:[])];
  return places.every(p=>routeSet?.variants[p.route]&&p.progress<routeSet.variants[p.route].sampleCount*256);
}
function rideCheckpoint(){
  if(!checkpointMode()||!started||finished||!lootRun||!campaignLoadout||riderFall.fallState||
    !playerContact.bikeHealth||finishSequence.crossed)return null;
  const location=(road,progress,lateral)=>({route:routeSet.variants.indexOf(road),progress,lateral});
  const snapshot=(road,motion,c)=>({...location(road,motion.pc_motion_progress(),motion.pc_motion_lateral()),
    riderHealth:c.riderHealth,bikeHealth:c.bikeHealth,ceiling:c.ceiling});
  const officers=rivals.police.filter(cop=>!cop.wantedDown&&!cop.fall.fallState).map(cop=>({
    ...snapshot(cop.roadRoute,cop.motion,cop.contact),speed:Math.max(0,cop.core.pc_race_raw_speed()),
    wantedUnit:!!cop.wantedUnit,slotId:cop.index,weapon:cop.combat.weapon}));
  const {bike,hanger,club}=campaignLoadout;
  return {course:selectedCourse,bike:bike.style,hanger,club,tick:raceTick,weapon:playerCombat.weapon,rivalStyles:campaignLoadout.rivalStyles,
    issuedWeapon:campaignLoadout.issuedWeapon??campaignLoadout.weapon,
    pursuitPending:!!lootRun.pursuit,officers,wanted:patrol.checkpoint(rivals.police),
    player:snapshot(activeVariant,core,playerContact),finishers:[...finishers],
    rivals:rivals.items.map(r=>({...snapshot(r.roadRoute,r.motion,r.contact),finished:!!r.finished,raceProgress:r.raceProgress})),
    protectedId:lootRun.protectedId,bags:lootRun.bags.map(({ground,...bag})=>({...bag,
      ground:ground?location(ground.roadRoute,ground.progress,ground.lateral):null}))};
}
function saveRide(){
  const checkpoint=rideCheckpoint();
  return checkpoint?campaign.saveCheckpoint(checkpoint):false;
}
function restoreRide(c){
  const restoreHealth=(contact,saved)=>{
    contact.ceiling=Math.min(contact.capacity,saved.ceiling);
    contact.riderHealth=Math.min(contact.ceiling,saved.riderHealth);
    contact.bikeHealth=Math.min(contact.bikeHealth,saved.bikeHealth);
  };
  const route=routeSet.variants[c.player.route];
  installVariant(route);
  core.pc_motion_apply_contact(c.player.progress-core.pc_motion_progress(),c.player.lateral,0,0);
  restoreHealth(playerContact,c.player);playerCombat.reset(c.weapon);
  rivals.items.forEach((r,i)=>{
    const saved=c.rivals[i];r.sourceGrid=false;r.progress=r.previousProgress=saved.progress;
    r.lateral=r.previousLateral=r.targetLateral=saved.lateral;r.raceProgress=saved.raceProgress;
    rivals.installActorRoute(r,routeSet.variants[saved.route],true);
    restoreHealth(r.contact,saved);
    r.finished=saved.finished;if(r.finished)r.core.pc_race_set_finished(1);
  });
  patrol=new NYCPatrol(manhattanData,c.player.progress,c.wanted);
  if(c.pursuitPending===false)lootRun.pursuit=null;
  for(const saved of c.officers??(c.police?[c.police]:[])){
    const cop=rivals.spawnPolice({...saved,rawSpeed:saved.speed},{level:Math.min(5,raceLevel+2),
      wanted:!!saved.wantedUnit,slotId:saved.slotId});
    rivals.installActorRoute(cop,routeSet.variants[saved.route],true);
    restoreHealth(cop.contact,saved);
    if(saved.weapon!==undefined)cop.combat.reset(saved.weapon);
    inheritRelativeNativeFrame(cop,playerBikeAudioPosition());cop.hudPoliceOrdinal=hudPoliceBirths++;
  }
  finishers=c.finishers.slice();raceTick=c.tick;elapsed=raceTick*raceStep;
  lootRun.tick=raceTick;lootRun.protectedId=c.protectedId;
  lootRun.bags=c.bags.map(({ground,...bag})=>({...bag,ground:ground?{roadRoute:routeSet.variants[ground.route],
    progress:ground.progress,lateral:ground.lateral}:null}));
  assets.traffic=traffic=new PCTraffic(trafficData,selectedCourse,route,{level:raceLevel,routeSet,startProgress:c.player.progress});
}
function reset(freshStart=true){
  if(!engineReady)return;
  edoSpeedometer.reset();
  cancelMovieFlow();
  soundListener=null;
  selectChampionshipMode();
  const nameRandom=sourceMovieRand(movieSeed);movieSeed=nameRandom.seed;
  hudGenericNames=hudNamesData?sourceHUDGenericNames(hudNamesData,cityRaceSelected()?'CITY':selectedCourse,nameRandom.value%100):null;hudPoliceBirths=0;
  raceLevel=championship.level;finishers=[];finishResult=null;finishSequence.reset();policeArrest.reset();wreckSequence.reset();policeAudio?.reset();effectsAudio?.reset();
  finishPose?.reset();nearbyEngineAudio?.reset();
  if(routeSet){installVariant(routeSet.variants[0],true);}
  else core.pc_motion_reset();
  const setup=configurePlayerRace(core,pcControls,riderActionData,
    {career:bigGame()?careerState:null,level:raceLevel,highPower,loadout:campaignLoadout});
  playerCharacter=setup.character;playerSpecId=setup.specId;playerContact=setup.contact;playerBikeHealthInitial=playerContact.bikeHealth;
  displayEngineController?.configure(playerSpecId);engineAudio?.configure(playerSpecId);
  if(engineAudio&&displayEngineController)engineAudio.controller=displayEngineController;
  effectsAudio?.setCharacter(bigGame()?careerData.characters.find(c=>c.id===careerState.characterId).menuId:1);
  $('bike-power').hidden=bigGame()||campaignMode;
  playerCombat=setup.combat;assets.playerCombat=playerCombat;
  if(bigGame()&&careerState){
    if(nativeRelationships?.profileIndex!==careerState.profileIndex)
      nativeRelationships=new PCNativeRelationships(riderActionData,careerState.profileIndex);
    nativeRelationships.bind(playerCombat);rivals?.setNativeRelationships(nativeRelationships);
    nativeRaceActive=started;
  }else{rivals?.setNativeRelationships(null);nativeRaceActive=false;}
  playerRemap=setup.remap;
  const bike=careerData?.bikes.find(b=>b.specId===playerSpecId);
  assets.dash=assets.dashes?.get(bike?.category??'rat')??assets.dash;
  assets.dashLow=assets.dashesLow?.get(bike?.category??'rat')??assets.dashLow;
  const practiceParams=new URLSearchParams(location.search),practice=practiceParams.get('practice');
  const manhattanPractice=selectedCourse===MANHATTAN_ID&&!bigGame()&&manhattanData;
  const useLoot=started&&!policeMode&&lootAvailable()&&(campaignMode||lootUI.selected());
  const lootPickupPractice=useLoot&&practice==='loot-times-square';
  const neighborhoodPreview=manhattanPractice?
    (manhattanData.loop?.practice[practice]??neighborhoodPracticeStart(manhattanData,practice)):null;
  const practiceBridge=manhattanPractice&&manhattanData.bridges.find(b=>practice===b.id+'-bridge');
  const bridgeStart=practiceBridge&&(practiceParams.get('stage')==='span'
    ?Math.round((practiceBridge.towerSamples[0]+practiceBridge.towerSamples[1])/2)
    :practiceBridge.towerSamples[0]-34);
  const challengeSites=squareChallenge&&useLoot?nycLootSites(manhattanData):null;
  const challengeBag=challengeSites?.[0];
  const edoPreview=selectedCourse===EDO_ID?edoPracticeStart(practice):null;
  const edoShopStreet=selectedCourse===EDO_ID&&practice==='akihabara-east';
  const previewSample=edoPreview!=null?edoPreview:challengeBag?(challengeBag.progress>>8)-5:practiceBridge?bridgeStart:
    lootPickupPractice?manhattanData.landmarks.find(site=>site.id==='times').sample-64:
      manhattanPractice&&practice==='times-square'?manhattanData.timesSquarePaving.first+10:neighborhoodPreview;
  const previewOffset=previewSample==null?0:(previewSample-50)*256;
  const playerStart=raceRules.grids.player[0],startProgress=playerStart.progress+previewOffset,sample=startProgress>>8;
  if(challengeBag){
    challengeStart=startProgress;challengeClockStart=null;
    challengeFinish=startProgress+Math.round(950/manhattanData.metresPerSample)*256;
    raceInfo.finishProgress=challengeFinish;
    const edges=activeVariant.surface,offset=(challengeBag.progress>>8)*6;
    challengeBag.lateral=Math.round((edges[offset]+edges[offset+1])*128)+playerStart.lateralOffset;
  }
  if(policeMode)challengeClockStart=null;
  assets.startProgress=startProgress;
  assets.startCrowd=neighborhoodPreview==null&&!practiceBridge&&edoPreview==null?raceStartCrowd(activeVariant,startProgress,assets.spectatorCast):[];
  const center=Math.trunc((activeVariant.surface[sample*6]+activeVariant.surface[sample*6+1])/2)*256;
  const bridgeLane=practiceBridge?(practiceBridge.id==='manhattan'&&practiceParams.get('deck')!=='upper'?-650:650):null;
  const startLateral=selectedCourse===EDO_ID?(edoShopStreet?300*256:edoTrafficTarget(sample,0)):
    bridgeLane==null?playerStart.lateralOffset:bridgeLane*256;
  core.pc_motion_apply_contact(startProgress,center+startLateral,0,0);
  riderFall.reset();
  playerRoads=new PCResidentRoads(routeSet);
  detachedRoads=new PCDetachedRoadWindow(core,riderFall,playerRoads,{prepareRoute:prepareResidentRoute,
    getBike:()=>({roadRoute:activeVariant,progress:core.pc_motion_progress(),lateral:core.pc_motion_lateral()})});
  const gridOffset=previewOffset-(lootPickupPractice||squareChallenge?24*256:0);
  const cityRace=cityRaceSelected();
  riderFall.recoveryTicks=cityRace?120:0;
  const credits=$('manhattan-credits');
  if(credits)credits.hidden=selectedCourse!==MANHATTAN_ID;
  assets.solidFootprints=selectedCourse===EDO_ID?
    [...edoFurnitureContacts(activeVariant),...edoPlantContacts(activeVariant)].filter(streetLevelActor):[];
  assets.nycImpacts=cityRace?new NYCRoadsideContacts(manhattanData,assets):null;
  pursuit=started&&cityRace&&policeMode?new CityPolice(manhattanData.metresPerSample):null;
  patrol=cityRace&&!policeMode?new NYCPatrol(manhattanData,startProgress):null;
  const grid=raceGridFor(raceRules,raceLevel);
  rivals?.reset({level:cityRace?Math.min(5,raceLevel+2):raceLevel,cityRace,grid:cityRace?grid.map((g,i)=>{
    const slot=nycGridSlot(i);
    // Space the pursuit field out so the initial grid cannot complete the mission.
    const progress=gridOffset+slot.progress+(pursuit?(4+Math.floor(i/3)*12)*256:0);
    return {...g,progress,lateralOffset:selectedCourse===EDO_ID?edoGridOffset(progress/256,i):slot.lateralOffset};
  }):grid,
    excludeCharacter:bigGame()?playerCharacter:-1,characters:careerData?.characters,playerSpecId});
  if(campaignLoadout?.rivalStyles){
    for(const rival of rivals.items)rival.bikeStyle=campaignLoadout.rivalStyles[rival.index];
  }else if(rivals)assignRivalBikes(rivals.items,renderer.riderStyle);
  renderStandings.reset();
  rivals?.setRoads(routeSet,{prepareRoute:prepareResidentRoute,finishForRoute:residentFinish});
  rivals?.installRoute(activeVariant);
  traffic=new PCTraffic(trafficData,selectedCourse,activeVariant,{level:raceLevel,routeSet,startProgress});assets.traffic=traffic;
  assets.parkedCars=selectedCourse===EDO_ID?createEdoParkedCars(activeVariant,trafficData.courses.CITY.models,movieSeed).filter(streetLevelActor):
    selectedCourse===MANHATTAN_ID?createNYCParkedCars(manhattanData,trafficData.courses.CITY.models):[];
  assets.parkingRows=parkingBayRows(assets.parkedCars);
  let bagSeed=21;
  lootRun=useLoot?new NYCLootRun(challengeBag?[challengeBag]:selectedCourse===EDO_ID?edoLootSites(manhattanData):nycLootSites(manhattanData),{
    random:squareChallenge?()=>((bagSeed=(Math.imul(bagSeed,1664525)+1013904223)>>>0)/2**32):Math.random,
    hanger:campaignLoadout?.hanger??lootUI.rack(),carriers:squareChallenge?[]:rivals.items.filter((_,i)=>i%4===0).map(rival=>rival.index),
  }):null;
  lootUI.renderResult(null);$('ride-progress-actions').hidden=true;
  const referenceView=selectedCourse===MANHATTAN_ID&&renderer.squareView;
  signalElapsed=started&&freshStart&&!referenceView?0:signalEnd;
  gridNeedsFirstDraw=signalElapsed===0;
  lastTime=0;
  renderStartSignal(null);
  previousManhattanPose=null;raceTick=0;lastSteer=0;elapsed=0;finished=false;paused=false;accumulator=0;release();setSourcePaletteDim($('race-viewport'),false);$('paused').hidden=true;$('paused').querySelector('strong').textContent='已暂停';$('resume').textContent='继续比赛 →';$('pause').textContent='暂停';if(started){updateAudio();canvas.focus({preventScroll:true});startRaceMusic();}
}
function selectUpcomingFork(speed,acceleration){
  const local=((speed*2-acceleration)>>1)|0;
  const step=(local+(local<0?255:0))>>8;
  return selectForkForProgress(core.pc_motion_progress()+step,core.pc_motion_lateral());
}
function selectForkForProgress(nextProgress,lateral){
  const result=playerRoads?.transition(activeVariant,core.pc_motion_progress(),nextProgress,lateral)
    ??{route:activeVariant,progressDelta:0,lateralDelta:0};
  if(result.route!==activeVariant){
    detachedRoads?.ensure(activeVariant);
    const dz=result.progressDelta,dx=result.lateralDelta;
    if(dz||dx){core.pc_motion_rebase_coordinates(dz,dx);detachedRoads?.bikeRebased(dz,dx);}
    installVariant(result.route);
  }
  return result;
}
function cameraTrack(){
  const route=riderFall.fallState?riderFall.roadRoute:activeVariant;
  if(!route||route===activeVariant)return track;
  const view=displayRoute(route);view.variant=route;view.dualRoad=dualRoad;return view;
}
function fail(error){
  const message='资源启动失败：'+error.message;
  $('boot-status').hidden=false;$('boot-message').textContent=message;$('retry-startup').hidden=false;
  $('course-loading').textContent=message;$('course-loading').hidden=false;
  $('error').hidden=false;$('error').textContent=message;
  $('engine-status').textContent='无法启动';$('launch-race').disabled=true;
  console.error(error);
}
function courseResource(cache,key,load){
  if(!cache.has(key)){
    const pending=load().catch(error=>{if(cache.get(key)===pending)cache.delete(key);throw error;});
    cache.set(key,pending);
  }
  return cache.get(key);
}
async function selectCourse(id,{preserveMovieFlow=false}={}){
  if(!preserveMovieFlow)cancelMovieFlow();
  selectChampionshipMode();
  const token=++selectionToken;
  $('launch-race').disabled=true;
  lootUI.updateMenu(false);
  $('retry-course').hidden=true;
  $('course-loading').hidden=false;
  $('course-loading').textContent='正在读取赛道资源…';
  // The menu is usable while shared images, shadows and rivals load.
  // Its latest selection is replayed after ALL startup resources exist;
  // manifest availability alone does not mean assets can be committed.
  if(!engineReady){
    $('course-loading').textContent=startupFailure?'资源启动失败：'+startupFailure.message:'正在读取游戏资源…';
    return;
  }
  const entry=manifest.courses[id],art=entry.horizon;
  try{
    if(id===EDO_ID){
      const data=createEdoCourse();
      installCityRaceRules(manifest,raceRules,trafficData,data,id,'江户市 · 山麓线');
      const [baseCast,pages,profiles,residents,walkers]=await Promise.all([loadSpectatorCast('CITY'),
        get('/public/assets/nyc-actions146/manifest.json?v=1.80'),get('/public/assets/edo/profile-walkers.json?v=2'),
        get('/public/assets/edo/residents.json?v=2'),get('/public/assets/nyc-walk145/manifest.json')]);
      const actions=streetActionLibrary(pages);
      for(const [id,model] of Object.entries(profiles))model.streetActions=actions.get('nyc-people/'+id);
      const cast={...baseCast,residents:edoResidentCast(residents),commuters:edoCommuterCast(actions,walkers),profiles:Object.values(profiles),
        spectators:baseCast.spectators.map(model=>({...model}))};
      cast.profiles.push(...cast.residents.map(model=>model.profile));
      attachStreetActions(cast.spectators,'nyc-cast107',actions);
      const [edoArt,trafficImages,nycCars,nycPolice,nycHelicopter,tt27TuckRear,daySky]=await Promise.all([
        loadEdoArt(renderer),loadTrafficImages(id,[...cast.profiles,...cast.commuters].map(model=>({model})),cast),loadNYCCarArt(renderer,get,{edo:true}),assets.loadPatrolArt(),
        renderer.load('manhattan/patrol-helicopter-turns.webp',false,'1.99'),renderer.load('custom-bikes/animated/tt27-tuck-rear.webp',false,'1.97'),citySky(renderer,true)]);
      if(token!==selectionToken)return;
      selectedCourse=id;manhattanData=data;routeSet=data.routeSet;raceLevel=championship.level;
      dualRoad=new PCDualRoad(routeSet,variant=>displayRoute(variant));
      installVariant(routeSet.variants[0],true);playerRoads=new PCResidentRoads(routeSet);
      const roadsidePeople=edoStops.flatMap(({sample},i)=>Array.from({length:i===0?0:8},(_,j)=>({
        id:'edo-fan-'+i+'-'+j,model:cast.spectators[(i*7+j)%cast.spectators.length],kind:'person',plaza:true,
        roadRoute:activeVariant,progress:Math.round((sample-6+j*.83)*256),lateral:(j%2?1:-1)*edoWalkOffset(sample-6+j*.83,.55+(j%3)*.09,j%2?1:-1)*256,
        height:16*256,heading:0,action:'Stnd',actionTick:0,contact:{type:32}})));
      roadsidePeople.push(...shibuyaSpectators(cast,activeVariant));
      edoArt.streetLots=edoParcels(activeVariant,edoSceneryLandmarks);
      roadsidePeople.push(...edoFrontagePeople(edoArt.streetLots,cast,activeVariant));
      Object.assign(assets,{daySky,edoArt,trafficImages,nycCars,nycPolice,nycHelicopter,tt27TuckRear,spectatorCast:cast,
        roads:nycRoadMaterials(renderer,assets.classicRoads,{japaneseMarkings:true}),edgeMaterials:new Map(),shoulders:new Map(),rails:new Map(),
        bridgeSlots:{},bridgeImages:new Map(),roadsideActors:[],roadsideImages:new Map(),
        manhattanPedestrians:[...shibuyaWalkers(cast,activeVariant),...edoSidewalkWalkers(cast,activeVariant),...edoTempleVisitors(cast,activeVariant)].filter(streetLevelActor),
        squarePeople:roadsidePeople.filter(streetLevelActor),nativeBuildings:[],nativeBuildingImages:{},facades:new Map()});
      $('race-heading').textContent='江户市 · 山麓线';$('race-course').textContent='EDO / FUJI RUN';
      lootUI.updateMenu(lootAvailable());campaign?.setReady(true);$('course-loading').hidden=true;
      $('launch-race').disabled=false;return;
    }
    if(id===MANHATTAN_ID){
      if(!manhattanLoad)manhattanLoad=(async()=>{
        const [archive,north,survey,skyline,loop,returnSquare,squareLandmarks,returnStreets]=await Promise.all([get('/public/assets/manhattan/course.json?v=0.92'),
          get('/public/assets/manhattan/central-park.json?v=0.98'),get('/public/assets/manhattan/road-survey.json?v=0.99'),
          get('/public/assets/manhattan/central-park-skyline108.json?v=1.08'),get('/public/assets/manhattan/loop117.json?v=1.17'),
          get('/public/assets/manhattan/times-return119.json?v=1.20'),get('/public/assets/manhattan/times-landmarks121.json?v=1.21'),
          get('/public/assets/manhattan/return-streets123.json?v=1.23')]);
        const data=assembleNYC(archive,north,survey,loop,returnSquare,squareLandmarks,returnStreets);
        installManhattanRules(manifest,raceRules,trafficData,data);
        const [hdPeople,streetKit,sites,avenueKit]=await Promise.all([get('/public/assets/nyc-people/manifest-webp.json?v=1.83'),
          get('/public/assets/nyc-street-v099/manifest.json?v=0.99'),get('/public/assets/manhattan/curb-sites.json?v=0.99'),get('/public/assets/nyc-v100/manifest.json?v=1.00')]);
        const [cast,pages]=await Promise.all([get('/public/assets/nyc-cast102/manifest.json?v=1.02'),
          get('/public/assets/nyc-actions146/manifest.json?v=1.80')]);
        const actions=streetActionLibrary(pages);
        for(const [catalog,family] of [[hdPeople,'nyc-people'],[streetKit,'nyc-street-v099'],[avenueKit,'nyc-v100'],[cast,'nyc-cast102']]){
          attachStreetActions(catalog.characters,family,actions);
        }
        Object.assign(hdPeople.characters,streetKit.characters,avenueKit.characters,cast.characters);
        const legacySites=sites.flatMap(([s,...rest])=>{
          const mapped=data.loop.remap(s);
          return mapped===null?[]:[[mapped,...rest]];
        });
        installCurbSites(data,[...legacySites,...data.loop.curbSites]);
        data.timesNorthAvenue=timesNorthAvenue(data); data.plazaShade=plazaShade(data);
        const [squareKit,plazaProps]=await Promise.all([get('/public/assets/nyc-square/manifest.json?v=1.06'),get('/public/assets/nyc-plaza103/manifest.json?v=1.03')]);
        Object.assign(avenueKit.props,plazaProps,{'shrub-planter':plazaProps['potted-yew']});
        // Only one official waves the starting flag. Earlier outfits belong
        // to the event staff walking the sidewalks farther along the course.
        const courseCrew=[hdPeople.characters.marshal];
        delete hdPeople.characters.marshal;
        const [baseSpectators,neighborhoodCast,referenceCast,walkers]=await Promise.all([loadSpectatorCast(),get('/public/assets/nyc-cast111/manifest.json?v=1.11'),get('/public/assets/nyc-street144/manifest.json?v=1.79'),get('/public/assets/nyc-walk145/manifest.json')]);
        const spectatorCast={spectators:baseSpectators.spectators.map(m=>({...m})),marshal:{...baseSpectators.marshal}};
        const previousMarshal={...baseSpectators.courseMarshal,startMarshal:false,standingOnly:true};
        attachStreetActions({marshal:previousMarshal},'nyc-cast107',actions);
        courseCrew.push(previousMarshal);
        attachStreetActions(spectatorCast.spectators,'nyc-cast107',actions);
        for(const group of Object.values(neighborhoodCast))attachStreetActions(group,'nyc-cast111',actions);
        for(const [name,group] of Object.entries(referenceCast)){
          if(Array.isArray(group)&&name!=='mounted')attachStreetActions(group,'nyc-street144',actions);
        }
        const returnPlaza=returnPlazaStreet(data,plazaProps,spectatorCast);
        const squarePeople=[...timesSquareSpectators(data,spectatorCast),...returnPlaza.people,
          ...returnSquareSpectators(data,spectatorCast),...raceFinishCrowd(data,spectatorCast)];
        const pedestrians=[...manhattanPedestrians(data,trafficData,hdPeople),...neighborhoodPedestrians(data,neighborhoodCast)];
        const placed=new Set(pedestrians.map(person=>person.model));
        const extraWalkers=[...courseCrew,...Object.values(hdPeople.characters),...Object.values(neighborhoodCast).flat()].filter(model=>!placed.has(model));
        pedestrians.push(...streetReferenceCast(data,referenceCast,walkers,extraWalkers));
        const [image,trafficImages,city,horizonImage,photoRecords,nycCars,policeArt,tt27TuckRear,helicopter,daySky]=await Promise.all([
          renderer.imageLoader.load('/public/assets/manhattan/facades-v1.webp?v=1.83'),loadTrafficImages(MANHATTAN_ID,pedestrians,spectatorCast),
          courseResource(cachedScenery,MANHATTAN_ID,()=>loadScenery('CITY',{includeFacades:false})),renderer.load('manhattan/horizon-native-v079.webp',false,'1.83'),
          get('/public/assets/manhattan/photos/facades-webp.json?v=1.83'),loadNYCCarArt(renderer,get),assets.loadPatrolArt(),
          renderer.load('custom-bikes/animated/tt27-tuck-rear.webp',false,'1.97').catch(()=>null),
          renderer.load('manhattan/patrol-helicopter-turns.webp',false,'1.99'),citySky(renderer,false)]);
        assets.nycHelicopter=helicopter;
        renderer.setTextureDetail(helicopter.texture,0,true);
        assets.nycPolice=policeArt;
        assets.tt27TuckRear=tt27TuckRear;
        if(tt27TuckRear)renderer.setTextureDetail(tt27TuckRear.texture,.35);
        const horizon={...horizonImage,width:720,height:240};
        const roadsideImages=new Map();
        const newStreet=await get('/public/assets/nyc-curb135/manifest.json');
        const originalStreet=avenueScenery(data,[...manhattanStreetActors(data,newStreet,avenueKit),...curbsideScenery(data,streetKit),
          ...parkLandscapeActors(data,avenueKit)],avenueKit);
        const fixtures=squareReferenceFixtures(data);
        const street=originalStreet.filter(actor=>actor.kind!=='street-lamp'||!fixtures.some(item=>
          item.fixture==='equipment-mast'&&Math.abs(actor.progress-item.progress)<384&&Math.abs(actor.lateral-item.lateral)<220*256));
        const duffy=data.loop?.returnDuffy;
        const blocksSteps=actor=>{
          if(!duffy||!/(tree|locust|zelkova)/.test(actor.file??actor.kind))return false;
          const index=(actor.progress>>8)-duffy.first;
          if(index<8||index>27)return false;
          const span=duffy.edges[index],x=actor.lateral/256;
          return span&&x<0&&x>span[0]+170;
        };
        const squareEntry=data.loop.squareCrossings[0],squareExit=data.loop.squareCrossings.at(-1);
        const sceneryActors=[...referenceSignals(data,referenceCast.signal),...plazaFurniture(data,plazaProps),...squareGatherings(data,squareKit),...fixtures,...returnPlaza.fixtures,
          ...neighborhoodStreet(data,street).filter(actor=>!blocksSteps(actor)&&
            (actor.kind!=='street-lamp'||actor.progress<(squareEntry-7)*256||actor.progress>(squareExit+3)*256))]
          .map(a=>({...a,lateral:bridgeRoadsideOffset(data.routeSet.variants[0],a.progress,a.lateral)}));
        const roadsideActors=separateStreetCrowds(sceneryActors,squarePeople,spectatorCast.spectators,hdPeople.characters['purple-busker'],plazaProps['bistro-open']);
        await Promise.all([...new Set([...roadsideActors,...(squareKit.cabs??[])].map(r=>r.file).filter(Boolean)
          .concat(returnParkTreeArt))].map(async file=>{
          const image=await renderer.load(file,false,file.startsWith('nyc-v100/')?'1.00':'0.86');
          if(file==='nyc-street144/signal.webp')renderer.setCutoutTexture(image.texture);
          else if(file.startsWith('nyc-curb135/')||file.startsWith('nyc-v100/')||file.startsWith('nyc-square/')||file.startsWith('nyc-plaza103/'))renderer.setTextureDetail(image.texture,0,true);
          roadsideImages.set(file,image);
        }));
        const nativeBuildings=cityBuildings(data,skyline).flatMap(districtBuildings).map(building=>{
          const progress=building.footprint.map(p=>p.progress);
          for(const face of building.detailFaces??[])for(const p of face.vertices)progress.push(p.progress);
          return {...building,range:[Math.min(...progress),Math.max(...progress)],walls:nativeBuildingWalls(building)};
        });
        const art=manhattanNativeArtwork(renderer,data,image,city,horizon);
        const northMedia=await northSquareMedia(renderer);
        const retainedPhotos=photoRecords.filter(({id})=>
          !squareKit.shops[id]&&id!=='marriott-lower-screen'&&!squareScreen(id,0,squareKit.displays));
        const [photos,parkGround]=await Promise.all([loadManhattanFacadePhotos(renderer,retainedPhotos,'0.86'),
          renderer.load('nyc-park147/grass.webp',false,'1.47')]);
        renderer.setTextureDetail(parkGround.texture,0,true);
        renderer.gl.texParameteri(renderer.gl.TEXTURE_2D,renderer.gl.TEXTURE_WRAP_S,renderer.gl.REPEAT);
        renderer.gl.texParameteri(renderer.gl.TEXTURE_2D,renderer.gl.TEXTURE_WRAP_T,renderer.gl.REPEAT);
        const nativeBuildingImages={...Object.fromEntries(retainedPhotos.map(({id},i)=>[id,photos[i]])),
          ...neighborhoodBuildingImages(renderer,nativeBuildings),...districtImages(renderer),...northMedia.skin,...returnFacadeMaterials(renderer)};
        await Promise.all([0,1,2,3].map(async i=>{
          const skin=await renderer.load('nyc-v100/tower-'+i+'.webp',false,'1.00');
          renderer.setTextureDetail(skin.texture,0,true);
          renderer.gl.texParameteri(renderer.gl.TEXTURE_2D,renderer.gl.TEXTURE_WRAP_S,renderer.gl.MIRRORED_REPEAT);
          nativeBuildingImages['park-skin-'+i]=skin;
        }));
        const towerSkins={'circle-hotel':'nyc-circle150/hotel-glass.webp','circle-hotel-return':'nyc-circle150/hotel-return.webp',
          'circle-tower-front':'nyc-circle150/center-front.webp','circle-tower-side':'nyc-circle150/center-side.webp',
          'circle-glass':'nyc-circle150/center-glass.webp','circle-monument':'nyc-circle150/monument.webp',
          'mad-front':'nyc-circle150/mad-front.webp','mad-side':'nyc-circle150/mad-side.webp','marquis-room-bays':'nyc-square104/marquis-bays.webp','tsx-hotel-windows':'nyc-v100/silver-glass.webp',
          'bertelsmann-blue':'nyc-v100/blue-glass.webp','bertelsmann-pale':'nyc-v100/silver-glass.webp',
          'majestic-brick':'nyc-square108/majestic-brick.webp'};
        await Promise.all(Object.entries(towerSkins).map(async ([material,file])=>{
          const skin=await renderer.load(file,false,file.startsWith('nyc-square108/')?'1.08':'1.04');
          renderer.setTextureDetail(skin.texture,0,true);
          for(const axis of [renderer.gl.TEXTURE_WRAP_S,renderer.gl.TEXTURE_WRAP_T])
            renderer.gl.texParameteri(renderer.gl.TEXTURE_2D,axis,renderer.gl.MIRRORED_REPEAT);
          nativeBuildingImages[material]=skin;
        }));
        for(const id of ['palace-blade','palace-canopy']){
          const sign=await renderer.load('nyc-square104/'+id+'.webp',false,'1.04');
          renderer.setTextureDetail(sign.texture,0,true);
          nativeBuildingImages[id]=sign;
        }
        await Promise.all(['denim','window','lobby'].map(async skin=>{
          const image=await renderer.load('nyc-square106/'+skin+'.webp',false,'1.06');
          renderer.setTextureDetail(image.texture,0,true);
          nativeBuildingImages['marquis-'+skin]=image;
        }));
        const squareDisplays=await Promise.all(squareKit.displays.map(async file=>{
          const layer=squareKit.motionDisplays?.[file];
          const filePath=layer?.file??file;
          const generation=filePath.match(/^nyc-square(\d)(\d{2})\//);
          const image=await renderer.load(filePath,false,generation?generation[1]+'.'+generation[2]:'1.04');
          renderer.setTextureDetail(image.texture,0,true);
          return {...image,motion:layer?.motion??0};
        }));
        renderer.preparePlazaTextures();
        const axisArtwork=await renderer.imageLoader.load('/public/assets/nyc-square109/axis-ribbon.webp?v=1.09');
        squareDisplays.oneTimes=oneTimesMedia(renderer,axisArtwork,squareDisplays);
        squareDisplays.repertoire=northMedia.artwork;
        await Promise.all(Object.entries(squareKit.shops??{}).map(async ([key,file])=>{
          const image=key==='1567-w-north'
            ?hotelEntranceTexture(renderer,await renderer.imageLoader.load('/public/assets/'+file+'?v=1.01'))
            :await renderer.load(file,false,'1.01');
          renderer.setTextureDetail(image.texture,0,true);
          nativeBuildingImages[key]=image;
        }));
        nativeBuildingImages['marriott-lower-screen']=theatreRibbon(renderer);
        const bridgeMaterials=await nycBridgeMaterials(renderer);
        for(const [name,image] of Object.entries(bridgeMaterials)){
          if(name.startsWith('sky-esb-'))nativeBuildingImages[name.slice(4)]=image;
        }
        for(const panel of ['park-bronze','park-blue','park-ribbon','park-silver']){
          nativeBuildingImages[panel]=bridgeMaterials['sky-'+panel];
        }
        const catalogue=await loadNYCFacadeCatalog(renderer);
        const cladding=Object.fromEntries(await Promise.all(['silver-glass','blue-glass','limestone','bronze-fins'].map(async key=>
          [key,await renderer.imageLoader.load('/public/assets/nyc-v100/'+key+'.webp')])));
        const plotFacades=manhattanPlotFacades(renderer,nativeBuildings,catalogue,cladding,{residentLimit:renderer.mobileArt?40:192});
        const roads=nycRoadMaterials(renderer,assets.classicRoads);
        return {data,daySky,art,roads,squareKit,squareDisplays,trafficImages,nycCars,roadsideImages,roadsideActors,nativeBuildings,nativeBuildingImages,plotFacades,parkGround,pedestrians,bridgeMaterials,squarePeople,spectatorCast};
      })().catch(error=>{manhattanLoad=null;throw error;});
      const result=await manhattanLoad;if(token!==selectionToken)return;
      manhattanData=result.data;selectedCourse=id;routeSet=result.data.routeSet;raceLevel=championship.level;
      dualRoad=new PCDualRoad(routeSet,variant=>displayRoute(variant));
      sceneryManifestData=null;installVariant(routeSet.variants[0],true);playerRoads=new PCResidentRoads(routeSet);
      assets.mountain=result.art.mountain;assets.facades=result.art.facades;assets.edgeMaterials=result.art.edgeMaterials;assets.shoulders=result.art.shoulders;assets.rails=result.art.rails;assets.bridgeSlots=result.art.metadata.bridgeSlots;assets.bridgeImages=result.art.bridgeImages;assets.trafficImages=result.trafficImages;
      assets.roadsideActors=result.roadsideActors;assets.roadsideImages=result.roadsideImages;
      assets.daySky=result.daySky;assets.nycCars=result.nycCars;assets.roads=result.roads;
      assets.manhattanPedestrians=result.pedestrians;assets.nycBridgeMaterials=result.bridgeMaterials;
      assets.squarePeople=result.squarePeople;assets.spectatorCast=result.spectatorCast;
      assets.squareKit=result.squareKit;assets.squareDisplays=result.squareDisplays;assets.nativeBuildings=result.nativeBuildings;assets.nativeBuildingImages=result.nativeBuildingImages;assets.plotFacades=result.plotFacades;assets.manhattanParkGround=result.parkGround;assets.manhattanPlazaPaving=result.art.plazaPaving;
      $('race-heading').textContent='长岛市 · 中央公园双桥环线';$('race-course').textContent='CENTRAL PARK / TWO BRIDGES LOOP';
      if(renderer.squareView)$('launch-race').textContent='打开观察机位';
      lootUI.updateMenu(lootAvailable());
      campaign?.setReady(true);
      $('course-loading').hidden=true;$('launch-race').disabled=bigGame()&&!careerState;frontUi.setChampionship(championship,raceRules);return;
    }
    const [routes,horizon,scenery,trafficImages,spectatorCast]=await Promise.all([
      courseResource(cachedRoutes,id,()=>get('/public/assets/pc/routes-'+id.toLowerCase()+'.json?v=0.64')),
      courseResource(cachedHorizons,art,()=>renderer.load('pc/'+manifest.horizons[art].file)),
      courseResource(cachedScenery,id,()=>loadScenery(id)),loadTrafficImages(id),loadSpectatorCast(id)]);
    const roadside=await loadSourceRoadside(id,routes,scenery);
    if(token!==selectionToken)return;
    selectedCourse=id;routeSet=routes;sceneryManifestData=scenery.metadata;raceLevel=championship.level;
    assets.roads=assets.classicRoads;
    dualRoad=new PCDualRoad(routes,variant=>displayRoute(variant));
    installVariant(routes.variants[0],true);playerRoads=new PCResidentRoads(routes);assets.mountain=horizon;assets.facades=scenery.facades;
    assets.edgeMaterials=scenery.edgeMaterials;assets.shoulders=scenery.shoulders;
    assets.rails=scenery.rails;
    assets.bridgeSlots=scenery.metadata.bridgeSlots;assets.bridgeImages=scenery.bridgeImages;
    assets.trafficImages=trafficImages;
    assets.manhattanPedestrians=[];
    assets.squarePeople=[];
    assets.spectatorCast=spectatorCast;
    assets.roadsideActors=roadside.actors;assets.roadsideImages=roadside.images;
    assets.squareKit=null;assets.squareDisplays=null;assets.nativeBuildings=[];assets.nativeBuildingImages=[];assets.plotFacades=null;assets.manhattanPlazaPaving=null;
    $('race-heading').innerHTML=entry.name+'<span>PC COURSE</span>';
    $('race-course').textContent='◈ '+entry.name.toUpperCase()+' / '+id;
    $('course-loading').textContent='';$('course-loading').hidden=true;
    frontUi.setChampionship(championship,raceRules);
    $('launch-race').disabled=bigGame()&&!careerState;
  }catch(error){
    if(token===selectionToken){$('course-loading').textContent='读取失败：'+error.message;$('course-loading').hidden=false;$('retry-course').hidden=false;campaign?.setReady(false);}
  }
}
function moviePlan(make){
  const next=sourceMovieRand(movieSeed),plan=make(next.value);
  if(plan.randomConsumed)movieSeed=next.seed;return plan;
}
function cancelMovieFlow(){
  raceFlowEpoch++;movieRequestEpoch++;pendingRace=false;videoPlayer?.finish('cancelled');
}
function raceLaunchSignature(){
  return JSON.stringify([selectionToken,selectedCourse,frontUi.gameMode(),frontUi.selectedCharacter(),
    careerState?.characterId,careerState?.specId,championship.level]);
}
async function playMovie(plan){
  if(!plan.file)return {reason:'unavailable'};
  const request=++movieRequestEpoch,flow=raceFlowEpoch;
  videoPlayer?.finish('cancelled');
  let manifestRequest;
  try{
    if(!videoManifestPromise)videoManifestPromise=get('/public/assets/pc/video/manifest.json?v=0.64');
    manifestRequest=videoManifestPromise;
    const manifest=await manifestRequest;
    if(request!==movieRequestEpoch||flow!==raceFlowEpoch)return {reason:'cancelled'};
    videoPlayer??=new PCVideoPlayer();
    return await videoPlayer.play(resolveMovieAsset(manifest,plan,{version:'0.64'}),{muted:!sound,layout:plan.sourceFlags===1?'shop':'full'});
  }catch(error){
    // Clear only the failed shared request we actually awaited. A stale
    // rejection must neither poison the next click nor erase a newer load.
    if(videoManifestPromise===manifestRequest)videoManifestPromise=null;
    if(request!==movieRequestEpoch||flow!==raceFlowEpoch)return {reason:'cancelled'};
    console.warn('Original movie:',error.message);return {reason:'error'};
  }
}
function playIntroMovie(){
  const plan=sourceMoviePlan({frontendState:7,firstStartup:firstMovie});firstMovie=plan.firstStartup;
  return playMovie(plan);
}
function playShopMovie(specId){return playMovie(sourceShopMoviePlan({specId,activated:true}));}
function playRaceResultMovie(outcome,completedMask,levelIndex){
  const mode=bigGame()?1:0,frontendState=sourceRaceMovieFrontend({mode,outcome});
  const courseId=PC_COURSE_ORDER.indexOf(selectedCourse)+1;
  const plan=moviePlan(randomValue=>sourceMoviePlan({mode,frontendState,courseId,levelIndex,
    completedMask,firstStartup:false,randomValue}));
  raceMusicAudio?.stop();updateAudio();return playMovie(plan);
}
function openRace(checkpoint=null){
  $('front').hidden=true;$('ride').hidden=false;document.body.classList.remove('menu-active');
  document.body.classList.add('race-active');canvas.closest('.stage').classList.add('running');
  started=true;reset(!checkpoint?.tick);
  if(checkpoint)restoreRide(checkpoint);
  else if(campaignLoadout&&!campaign.recordRaceStart(campaignLoadout.weapon,rideCheckpoint(),campaignLoadout.wager)){
    closeCampaignRace();campaign.returnToStreet('未能保存本场发车记录，请检查存档后重试。');return false;
  }
  services?.track(checkpoint?'resume':'start');
  lastTime=0;canvas.focus({preventScroll:true});
  return true;
}
function restartRide(){
  if(pursuit){openRace();return;}
  if(campaignLoadout){
    const {weapon,club}=campaign.loadout();
    campaignLoadout={...campaignLoadout,weapon,club,issuedWeapon:weapon,wager:null};
    openRace();
  }else reset();
}
async function startCampaignRace(loadout,checkpoint=null){
  if(checkpoint&&!checkpointFits(checkpoint))throw Error('比赛路线已更改。');
  if(!engineReady||!cityRaceSelected())throw new Error('赛道仍在加载');
  ensureAudio().catch(()=>{});
  await campaignBikeLibrary.select(loadout.bike.style);
  assets.modernRiderPool=campaignBikeLibrary.pool;
  renderer.riderStyle=loadout.bike.style;
  $('rider-style').value=loadout.bike.style;
  campaignLoadout=loadout;campaign.hide();
  if(!openRace(checkpoint))throw Error('无法保存本场发车记录');
}
function beginRace(){
  if(pendingRace||!engineReady||$('launch-race').disabled||(bigGame()&&!careerState))return;
  if(selectedCourse===MANHATTAN_ID&&renderer.squareView){openRace();return;}
  // Unlock audio inside the launch gesture, before the original START movie.
  jukebox?.stop();ensureAudio().catch(()=>{});pendingRace=true;
  const token=++raceFlowEpoch,signature=raceLaunchSignature(),plan=moviePlan(randomValue=>sourceRaceStartMovie({mode:bigGame()?1:0,randomValue}));
  playMovie(plan).then(result=>{
    if(token!==raceFlowEpoch)return;pendingRace=false;
    if(result.reason==='cancelled'||!engineReady||$('launch-race').disabled||signature!==raceLaunchSignature()||(bigGame()&&!careerState))return;
    openRace();
  });
}
function audioContext(){return audio??=new(window.AudioContext||window.webkitAudioContext)();}
async function ensureAudio(){
  audioContext();
  if(!audioLoading)audioLoading=Promise.all([PCPoliceAudio.create(audio),PCEffectsAudio.create(audio),PCEngineAudio.create(audio)])
    .then(async([siren,effects,engine])=>{const nearby=await PCNearbyEngineAudio.create(audio,engine);
      policeAudio=siren;effectsAudio=effects;engineAudio=engine;nearbyEngineAudio=nearby;engine.configure(playerSpecId);
      // Adopt the already-running source object+2dc; asynchronous audio loading must not reset the displayed RPM.
      if(displayEngineController)engine.controller=displayEngineController;
      effects.setCharacter(bigGame()&&careerState?careerData.characters.find(c=>c.id===careerState.characterId).menuId:1);updateAudio();return effects;})
    .catch(error=>{audioLoading=null;throw error;});
  await audio.resume();
  return audioLoading;
}
function startRaceMusic(){
  const token=++musicRequest;raceMusicAudio?.stop();
  if(!audio)return;
  const originalPlayer=()=>raceMusicLoading??=PCRaceMusicAudio.create(audio,{onState:()=>frontUi?.setRestroomState(getRestroomState())})
    .catch(error=>{raceMusicLoading=null;throw error;});
  const city=cityRaceSelected();
  const loading=city?(nycMusicLoading??=NYCRideMusic.create(audio).catch(error=>{
    nycMusicLoading=null;throw error;
  })):originalPlayer();
  loading.then(player=>{
    if(token!==musicRequest||!started||finished)return;
    raceMusicAudio=player;
    player.setVolume(musicVolume);player.setAudible(sound&&musicEnabled()&&!rewardPlayback&&!paused&&!document.hidden);
    return player.start(city?'CITY':selectedCourse,effectivePlayerName());
  }).catch(error=>{console.warn('Race music:',error.message);});
}
function setCampaignMusic(page){
  const next=page==='hall';
  if(next===inAuction)return;
  inAuction=next;
  if(next)syncAuctionMusic();
  else auctionMusic?.stop();
}
function syncAuctionMusic(){
  if(!inAuction)return;
  const audible=sound&&!rewardPlayback&&musicEnabled()&&!document.hidden&&document.hasFocus();
  if(audible&&!auctionMusic&&navigator.userActivation?.hasBeenActive!==false){
    try{auctionMusic=new NYCAuctionMusic(audioContext());}
    catch(error){console.warn('拍卖配乐初始化失败',error);}
  }
  auctionMusic?.update(audible,musicVolume);
}
function setRewardPlayback(active){
  rewardPlayback=active;
  jukebox?.setMix(sound&&!active&&musicEnabled(),musicVolume);
  videoPlayer?.setMuted(!sound||active);
  updateAudio();
}
function updateAudio(){
  const audible=sound&&!rewardPlayback&&started&&!paused&&!finished&&!document.hidden;
  syncAuctionMusic();
  raceMusicAudio?.setVolume(musicVolume);raceMusicAudio?.setAudible(audible&&musicEnabled());
  policeAudio?.setVolume(effectsVolume);policeAudio?.setAudible(audible);
  effectsAudio?.setVolume(effectsVolume);effectsAudio?.setAudible(audible);
  engineAudio?.setVolume(engineVolume);engineAudio?.setAudible(audible);
  nearbyEngineAudio?.setVolume(engineVolume);nearbyEngineAudio?.setAudible(audible);
  if(!audible)effectsAudio?.stopAll();
}
function playerBikeAudioPosition(){
  const progress=core.pc_motion_progress(),lateral=core.pc_motion_lateral(),bike=detachedRoads?.bike();
  return {roadRoute:activeVariant,progress,lateral,
    nativeProgress:bike?.nativeProgress??progress,nativeLateral:bike?.nativeLateral??lateral};
}
function rivalBikeAudioPosition(rival){
  const bike=rival.detachedRoads?.bike();
  return {roadRoute:rival.roadRoute,progress:rival.progress,lateral:rival.lateral,
    nativeProgress:rival.raceProgress,nativeLateral:bike?.nativeLateral??
      rival.lateral+(rival.audioNativeLateralBias??0)};
}
function captureSoundListener(s){
  const detached=Boolean(s.fallState),bike=playerBikeAudioPosition();
  soundListener=captureRoadAudioListener(renderer.lastScene,detached?{
    roadRoute:s.riderRoadRoute,progress:s.rawRiderProgress,lateral:s.rawRiderLateral,
    nativeProgress:detachedRoads?.nativeProgress,nativeLateral:s.rawRiderLateral+(detachedRoads?.lateralBias??0),
    forwardSpeed:core.pc_rider_forward_speed()}:{...bike,forwardSpeed:s.rawSpeed});
}
function tickPoliceAudio(){
  if(!policeAudio||!soundListener)return;
  const bike=playerBikeAudioPosition();
  if(pursuit){
    policeAudio.tick(pursuit.inRange?{...soundListener,isPolice:true}:null,soundListener);
    return;
  }
  const cop=rivals.police.filter(c=>!c.wantedDown&&!c.fall.fallState).reduce((near,c)=>
    !near||Math.abs(c.raceProgress-bike.nativeProgress)<Math.abs(near.raceProgress-bike.nativeProgress)?c:near,null);
  const referenceMask=sourceAudioRouteMask(bike.roadRoute,bike.progress);
  const view=cop?sourceRoadAudioView({...cop,...rivalBikeAudioPosition(cop),fallState:cop.fall.fallState},
    soundListener,dualRoad,referenceMask):null;
  policeAudio.tick(view,soundListener);
}
function tickEngineAudio(){
  if((!engineAudio&&!displayEngineController)||!soundListener)return;
  const bike=playerBikeAudioPosition(),progress=bike.progress,rawSpeed=pcControls.pc_race_raw_speed();
  const referenceMask=sourceAudioRouteMask(bike.roadRoute,progress),listener=soundListener;
  const index=Math.max(0,Math.min(track.sampleCount-1,progress>>8));
  const player=sourceRoadAudioView({...bike,contact:playerContact,owner:playerContact,
    rawSpeed,gear:pcControls.pc_race_gear(),height:core.pc_motion_height(),fallState:riderFall.fallState,
    roadKind:track.samples[index].roadKind,nitro:Boolean(pcControls.pc_race_nitro_active?.()),
    forwardSpeed:rawSpeed,effectsMuted:!sound},listener,dualRoad,referenceMask);
  if(!player)return;
  if(displayEngineController){
    const command=displayEngineController.step(player,listener);engineAudio?.playCommand(command);
  }else engineAudio?.tick(player,listener);
  if(nearbyEngineAudio){
    const actors=[...rivals.actors.map(r=>({...rivalBikeAudioPosition(r),owner:r,contact:r.contact,
      specId:r.core.pc_character_spec(r.character,raceLevel-1),gear:r.core.pc_race_gear(),
      rawSpeed:r.core.pc_race_raw_speed(),forwardSpeed:r.core.pc_race_raw_speed(),
      height:r.motion.pc_motion_height(),fallState:r.fall.fallState})),
      ...(traffic?.renderObjects()??[]).map(actor=>({...actor,...residentNativeAudioPosition(actor),owner:actor}))]
      .map(actor=>sourceRoadAudioView(actor,listener,dualRoad,referenceMask)).filter(Boolean);
    nearbyEngineAudio.tick(player,actors,listener);
  }
}
function applyBikeContacts(previousProgress,previousLateral){
  const progress=core.pc_motion_progress();
  const cityContact=cityRaceSelected();
  const player=snapshotBikeContact(core,pcControls,playerContact,riderFall,activeVariant,
    {previousProgress,previousLateral,combat:playerCombat,character:playerCharacter,isPlayer:true,owner:playerContact});
  if(effectsAudio)player.soundRandom=effectsAudio.random;
  const bodyOrder=body=>contactRoadView(body,activeVariant)?.body.progress??body.rival?.raceProgress??body.progress;
  const bodies=[player,...rivals.actors.map(rival=>snapshotBikeContact(rival.motion,rival.core,
    rival.contact,rival.fall,rival.roadRoute??activeVariant,{previousProgress:rival.previousProgress,
      previousLateral:rival.previousLateral,rival,combat:rival.combat,owner:rival.contact}))]
    .sort((a,b)=>bodyOrder(b)-bodyOrder(a));
  for(const body of bodies){
    body.cityContact=cityContact;
    const road=body.roadRoute,geometry=road.runtimeGeometry??road;
    const index=Math.max(0,Math.min(road.sampleCount-1,body.progress>>8));
    body.onRoad=body.lateral>=geometry.surface[index*6]*256&&body.lateral<=geometry.surface[index*6+1]*256;
    const motion=body.rival?.motion??core;
    body.viewYaw=renderer.lastScene?.viewAngles(body.progress,body.lateral,motion.pc_motion_heading(),body.leanAngle,8,body.roadRoute).viewYaw??0;
  }
  const playerRank=(rivals?.rank(progress)??1)-1;
  for(const body of bodies){
    const attacker=body.combat,views=bodies.filter(other=>other!==body)
      .map(other=>contactRoadView(other,body.roadRoute)).filter(Boolean),targets=views.map(view=>view.body);
    // Ordinary NPC attacks are emitted by408ad0's state3 callback. A
    // second independent combat dice roll here bypasses that state machine.
    const input=body.rival?(body.rival.isPolice?(body.rival.policeAttackInput??{}):(body.rival.npcAttackInput??{})):
      {punch:!finishSequence.crossed&&!policeArrest.triggered&&!wreckSequence.triggered&&(held('punch')||held('backhand')),alternate:held('backhand'),kick:!finishSequence.crossed&&!policeArrest.triggered&&!wreckSequence.triggered&&held('kick')};
    //409510 excludes Hit9 from attack-busy;4095d0 may replace it.
    if(body.rival&&!body.rival.isPolice&&(input.punch||input.kick)&&attacker.active&&attacker.type<0)
      attacker.reset(attacker.weapon);
    if(body.isPlayer&&patrol&&!attacker.active&&(input.punch||input.kick)){
      const type=input.kick?3:attacker.weapon;
      if(!selectCombatTarget(body,targets,type))
        input.aimRight=assets.nycImpacts.pedestrianTarget(body,raceTick,type)?.right;
    }
    // Keep a city NPC's intended opponent throughout the wind-up, even
    // after a duel ends or another rider crosses closer.
    const rival=body.rival;
    const intended=rival?.isPolice?rival.npc.target?.combat:rival?.attackTarget;
    const combatTargets=cityContact&&rival?targets.filter(t=>t.combat===intended&&
      !t.rival?.finished&&!(t.isPlayer&&(finishSequence.crossed||policeArrest.triggered||wreckSequence.triggered))):targets;
    const result=attacker.tick(input,body,combatTargets,raceTick,raceLevel-1);
    if(result.attackSound){
      const a=result.attackSound,eventId=combatSwingEffect(a.type,a.playerInvolved,a.flags,a.frame);
      if(eventId!==null)effectsAudio?.enqueue(eventId);
    }
    for(const affected of result.affected??[])affected.touched=true;
    for(const view of views)view.commit();
    for(const hit of result.hits){
      if(body.isPlayer)pursuit?.playerKnockdown(hit.target);
      if(body.isPlayer&&hit.target.rival?.isPolice&&hit.target.fallEvent)
        patrol?.defeated(hit.target.rival,body.progress);
      const eventId=combatHitEffect(result.attackSound?.type??attacker.type,raceTick,Boolean(body.isPlayer||hit.target.isPlayer));
      if(eventId!==null)effectsAudio?.enqueue(eventId);
      if(hit.target.combatHitAction===9&&!hit.target.fallEvent)
        (hit.target.rival?.combat??playerCombat).react(raceTick);
    }
    if(body.isPlayer&&patrol&&!result.hits.length&&!result.weaponTransfers.length&&
      assets.nycImpacts.strike(body,raceTick,result.attackSound,attacker)){
      patrol.reportAssault(body.progress);
      effectsAudio?.enqueue(combatHitEffect(result.attackSound.type,raceTick,true));
    }
  }
  for(const body of bodies){
    body.contact.combatHitUntil=body.combatHitUntil;body.contact.combatStealUntil=body.combatStealUntil;
  }
  const worldContacts=[...(traffic?.renderObjects().filter(actor=>{
    if(actor.kind!=='person')return true;
    const {model}=originalStartPresentation(actor,assets.startProgress,assets.spectatorCast,raceTick);
    return model.startMarshal||model.nycFrames||traffic.sprite(actor,{tick:raceTick})!==null;
  })??[]),...nearbyParkedCars(assets.parkedCars,progress)];
  const detachedRiders=bodies.map(b=>snapshotDetachedRider(b.rival?.motion??core,
    b.rival?.fall??riderFall,b.roadRoute,b)).filter(Boolean);
  resolveRaceContacts(bodies,detachedRiders,worldContacts,{tick:raceTick,city:cityContact,
    onPlayerKnockdown:pursuit?opponent=>pursuit.playerKnockdown(opponent):patrol?.stars?(opponent)=>{
      if(opponent.rival?.isPolice)patrol.defeated(opponent.rival,progress);
    }:null});
  assets.nycImpacts?.resolve(bodies,raceTick);
  for(const body of bodies)for(const event of body.soundEvents??[])effectsAudio?.enqueue(event.eventId);
  for(const body of detachedRiders)if(body.touched)commitDetachedRider(body);
  for(const body of bodies){
    if(!body.touched)continue;
    if(body.rival){rivals.applyContact(body.rival,body);continue;}
    const roadChange=selectForkForProgress(body.progress,body.lateral);
    if(roadChange.progressDelta||roadChange.lateralDelta){
      rebaseContactBody(body,roadChange.progressDelta,roadChange.lateralDelta);
    }
    body.roadRoute=activeVariant;
    commitBikeContact(body,core,pcControls,riderFall);
  }
}
function endPursuit(result){
  services?.track(result);
  pursuit.result=result;
  finished=true;accumulator=0;release();policeAudio?.reset();updateAudio();
  const title={success:'追缉成功',timeout:'时间到',end:'到达终点',wrecked:'警车受损'}[result];
  const p=pursuit.snapshot();
  $('paused').querySelector('strong').textContent=title+' · 截停 '+p.count+' / '+p.quota+' · '+Math.ceil(elapsed)+' 秒';
  $('resume').textContent='再次出勤 →';$('paused').hidden=false;
  setSourcePaletteDim($('race-viewport'),true);
  return true;
}
function registerRaceFinish(){
  if(pursuit){
    const result=pursuit.step({progress:core.pc_motion_progress(),lateral:core.pc_motion_lateral(),
      speed:pcControls.pc_race_raw_speed(),fallen:riderFall.fallState,route:activeVariant,finish:raceInfo.finishProgress},rivals.items);
    return result?endPursuit(result):false;
  }
  const racers=[{id:'player',progress:core.pc_motion_progress(),finish:raceInfo.finishProgress,order:core.pc_motion_progress()},
    ...rivals.items.map(rival=>({id:rival.index,progress:rival.progress,finish:residentFinish(rival.roadRoute??activeVariant),
      order:rivals.progressInPlayerRoad(rival)}))].sort((a,b)=>b.order-a.order);
  for(const racer of racers)
    if(racer.progress>=racer.finish&&!finishers.includes(racer.id))finishers.push(racer.id);
  const place=finishers.indexOf('player')+1;
  if(!place)return false;
  if(finishSequence.cross(place)){
    effectsAudio?.finish();
    pcControls.pc_race_set_finished(1);pcControls.pc_race_nitro_stop();playerCombat.reset(playerCombat.weapon);release();
  }
  if(!squareChallenge&&!finishSequence.tick(pcControls.pc_race_raw_speed(),1))return false;
  if(lootRun)return finishLoot('extracted',place);
  const movieMask=championship.qualifiedMask,movieLevel=raceLevel-1;
  finishResult=selectedCourse===MANHATTAN_ID?bonusFinish(championship,place):advanceChampionship(championship,selectedCourse,place);
  championship={level:finishResult.level,qualifiedMask:finishResult.qualifiedMask,complete:finishResult.complete};
  let prize=0;
  if(bigGame()&&careerState&&selectedCourse!==MANHATTAN_ID){
    const reward=awardRacePrize(careerData,careerState,place);prize=reward.prize;
    updateCareer({...reward.state,level:championship.level,qualifiedMask:championship.qualifiedMask,
      completed:championship.complete});
  }else thrashChampionship={...championship};
  finished=true;release();
  const progress=finishResult.qualifiedCoursesMask.toString(2).replaceAll('0','').length;
  $('paused').querySelector('strong').textContent=finishResult.complete?'五级赛事全部通过！':
    finishResult.levelComplete?'第 '+raceLevel+' 级通过 · 晋级第 '+championship.level+' 级':
    '第 '+place+' 名 · '+(finishResult.finish.qualified?'赛道通过（'+progress+'/5）':'未通过 · 前三名取得资格');
  if(bigGame())$('paused').querySelector('strong').textContent+=' · 奖金 $'+prize;
  $('resume').textContent=bigGame()?'返回俱乐部 →':finishResult.complete?'返回主菜单 →':finishResult.finish.qualified?'选择下一场 →':'重新比赛 →';
  if(selectedCourse===MANHATTAN_ID){$('paused').querySelector('strong').textContent='曼哈顿特别赛 · 第 '+place+' 名';$('resume').textContent='再跑一次双桥环线 →';}
  $('paused').hidden=false;frontUi.setChampionship(championship,raceRules);setSourcePaletteDim($('race-viewport'),true);
  playRaceResultMovie(place<=3?2:3,movieMask,movieLevel);
  return true;
}
function finishLoot(result,place){
  services?.track(result);
  lootRun.settle(result);
  if(campaign){
    const bags=lootRun.claimSealedBags();
    const assaults=patrol?.wanted?.assaults??0;
    closeCampaignRace();campaign.afterRace(result,bags,place,finishers,assaults);
    return true;
  }
  finished=true;release();
  const english=document.documentElement.lang==='en';
  const heading=result==='extracted'?(english?`Extracted · Place ${place}`:`撤离成功 · 第 ${place} 名`):
    result==='busted'?(english?'Player arrested':'玩家被逮捕'):
      (english?'Bike wrecked · Cargo lost':'摩托报废 · 战利品遗失');
  $('paused').querySelector('strong').textContent=heading;
  $('resume').textContent=english?'Run again →':'再跑一局 →';
  lootUI.renderResult(lootRun.snapshot());
  $('paused').hidden=false;setSourcePaletteDim($('race-viewport'),true);updateAudio();
  return true;
}
function registerPoliceArrest(){
  if(policeArrest.triggered)return policeArrest.step(null,null)?finishPenalty('busted'):false;
  const detached=Boolean(riderFall.fallState),progress=core.pc_motion_progress();
  const expandedRiderProgress=detached?core.pc_rider_progress():progress;
  const riderProgress=hudNativeRiderProgress(core,riderFall,detachedRoads,playerBikeAudioPosition().nativeProgress);
  const riderRoute=detached?(riderFall.roadRoute??activeVariant):activeVariant;
  const sample=Math.max(0,Math.min(riderRoute.sampleCount-1,expandedRiderProgress>>8));
  const player={riderProgress,
    bikeRawSpeed:pcControls.pc_race_raw_speed(),fallState:riderFall.fallState,
    routeMask:riderRoute.collisionMasks[sample],finished:finishSequence.crossed,sourceMode:0};
  //407860/449ce0 compare each header's route bits, then407f30 compares
  //native object+1c. Compatible common/private adjacent headers need not
  //both be present in the player's expanded RNOD chart.
  const police=rivals.police.filter(cop=>cop.roadRoute&&!cop.wantedDown&&(!cop.npc.patrol||cop.npc.target?.isPlayer)).map(cop=>({...cop,progress:cop.raceProgress,
    routeMask:cop.roadRoute.collisionMasks[cop.progress>>8]??0,rawSpeed:cop.core.pc_race_raw_speed()}))
    .find(cop=>policeArrestCandidate(player,cop));
  const ready=policeArrest.step(player,police,{resultPending:finishSequence.crossed||wreckSequence.triggered||finished});
  if(ready||(lootRun&&policeArrest.triggered))return finishPenalty('busted');
  return false;
}
function finishPenalty(kind){
  if(finished)return false;
  if(pursuit)return endPursuit(kind);
  if(lootRun)return finishLoot(kind);
  finished=true;paused=true;accumulator=0;release();$('pause').textContent='继续';
  const title=kind==='busted'?'被警察截停':'摩托报废';
  $('paused').querySelector('strong').textContent=title;
  if(bigGame()&&careerState){
    const penalty=chargeCareerPenalty(careerData,careerState,kind);
    if(penalty.restarted){
      //42156d -> 41f630 -> 4078f0 resets the original relationship tables.
      //Keep the selected alias/nickname and other untouched native save fields.
      nativeRelationships=new PCNativeRelationships(riderActionData,penalty.state.profileIndex);
      rivals?.setNativeRelationships?.(nativeRelationships);
    }
    updateCareer(penalty.state);
    championship={level:careerState.level,qualifiedMask:careerState.qualifiedMask,complete:Boolean(careerState.completed)};
    frontUi.setChampionship(championship,raceRules);
    $('paused').querySelector('strong').textContent+=' · '+(kind==='busted'?'罚款':'修车费')+' $'+penalty.charge+
      (penalty.restarted?' · 资金不足，重置生涯':'');
  }
  $('resume').textContent=bigGame()?'返回俱乐部 →':'重新比赛 →';$('paused').hidden=false;setSourcePaletteDim($('race-viewport'),true);
  playRaceResultMovie(kind==='busted'?4:5,championship.qualifiedMask,raceLevel-1);
  return true;
}
function setFrameText(id,value){
  const element=$(id);
  if(element.textContent!==value)element.textContent=value;
}
function raceOpponentName(rival){
  return rival?sourceHUDOpponentLabel(hudNamesData,{
    relationshipIndex:riderActionData.combatProfiles[rival.character].relationshipIndex,
    courseId:cityRaceSelected()?'CITY':selectedCourse,
    genericNames:hudGenericNames,policeOrdinal:rival.hudPoliceOrdinal??0}):'';
}
function frame(time){
  if(!core)return;
  // A slow NYC street frame still accounts for its elapsed riding time.
  // Keep the fixed 60 Hz contact steps and bound catch-up after a suspension.
  const edo=selectedCourse===EDO_ID;
  const frameLimit=cityRaceSelected() ? 1 : 0.1;
  const frameSeconds=lastTime?Math.max(0,(time-lastTime)/1000):0;lastTime=time;
  const delta=Math.min(frameSeconds,frameLimit);
  if(!started){nextDrawTime=0;fpsTime=0;frames=0;lowFpsSeconds=0;highFpsSeconds=0;requestAnimationFrame(frame);return;}
  const referenceView=selectedCourse===MANHATTAN_ID&&renderer.squareView;
  const running=!paused&&!finished&&!referenceView;
  const onGrid=signalElapsed<gridSeconds;
  if(running&&!gridNeedsFirstDraw&&signalElapsed<signalEnd){
    // Use foreground time. A long stall must not skip a whole countdown number.
    signalElapsed=Math.min(signalEnd,signalElapsed+Math.min(frameSeconds,1));
  }
  renderStartSignal(running&&signalElapsed<signalEnd?Math.max(0,Math.ceil(gridSeconds-signalElapsed)):null);
  // Present GO before the first physics step. Staging time never becomes simulation debt.
  if(running&&!onGrid){
    accumulator+=delta;
    // Account for up to a full foreground second even below four FPS.
    // The same fixed contact steps still run at ordinary frame rates.
    const stepLimit=edo?60:15;
    for(let steps=0;steps<stepLimit&&accumulator+1e-9>=raceStep;steps++){
      recoverPlayerRider(playerContact,riderFall.fallState);
      gamepadState=readBrowserGamepad();
      // Source callback checks Sprk/loop before advancing its descriptor.
      if(wreckSequence.step({...wreckProgressFields(core,riderFall,detachedRoads),
        bikeHealth:playerContact.bikeHealth,fallState:riderFall.fallState,action:riderFall.action,
        loops:riderFall.loops,finished:finishSequence.crossed},
        {resultPending:finishSequence.crossed||policeArrest.triggered})){finishPenalty('wrecked');break;}
      const playerInput=penaltyControlInput(composePlayerInput(browserOptions.inputConfig,controls,pointers.values(),gamepadState),
        policeArrest.triggered||wreckSequence.triggered);
      if((squareChallenge||pursuit)&&challengeClockStart===null){
        if(!playerInput.throttle){accumulator=0;break;}
        challengeClockStart=elapsed;
      }
      let previousProgress=core.pc_motion_progress(),previousLateral=core.pc_motion_lateral();
      previousManhattanPose=cityRaceSelected()&&!riderFall.fallState?
        {progress:previousProgress,lateral:previousLateral,speed:pcControls.pc_race_raw_speed(),route:activeVariant}:null;
      // Arrest exits the source keyboard path and requests ordinary full
      // braking. Its common-NPC steering is still a neutral-input boundary.
      const input=policeArrest.triggered||wreckSequence.triggered?{steer:0,throttle:0,brake:1}:
        finishSequence.controls({steer:playerInput.turn,throttle:Number(playerInput.throttle),brake:Number(playerInput.brake)});
      const manual=input.steer,throttle=input.throttle,brake=input.brake;
      // Source order: steering input (0x40ad30/0x40af50), longitudinal
      // update, then route/lateral update (0x4395e0). All RNOD variants now
      // carry 0x454240 surface bounds and 0x453030 branch-center corrections.
      const sourceClass=core.pc_motion_surface_class();
      pcControls.pc_race_set_surface_load(core.pc_motion_surface_load());
      if(lootRun)applyCargo(pcControls,core,lootRun.weight('player'));
      let rawSpeed,gripFall=0,justDismounted=false;
      if(riderFall.fallState===0){
        core.pc_motion_set_fall_state(0);
        justDismounted=applyPlayerDismount({fall:riderFall,core,rawSpeed:pcControls.pc_race_raw_speed(),requested:playerInput.dismount,
          raceActive:!finishSequence.crossed&&!policeArrest.triggered&&!wreckSequence.triggered});
        pcControls.pc_race_set_throttle_raw(playerInput.analogEnabled?playerInput.throttleRaw:-1);
        core.pc_motion_player_steer(manual,!finishSequence.crossed&&!policeArrest.triggered&&!wreckSequence.triggered?playerInput.lean:0,pcControls.pc_race_raw_speed(),1,Number(playerInput.analogEnabled),playerInput.steerRaw);
        const gripEffect=core.pc_motion_grip(pcControls.pc_race_raw_speed(),1,sourceClass);
        gripFall=core.pc_motion_grip_fall_event();
        pcControls.pc_race_apply_grip_penalty(core.pc_motion_grip_penalty());
        rawSpeed=pcControls.pc_race_tick_player(throttle,brake,1,sourceClass,gripEffect,
          Number(playerInput.nitro&&!finishSequence.crossed&&!policeArrest.triggered&&!wreckSequence.triggered),Number(justDismounted));
      }else{
        pcControls.pc_race_nitro_step(1);
        rawSpeed=pcControls.pc_race_fall_tick(1,sourceClass);
      }
      const roadChange=selectUpcomingFork(rawSpeed,pcControls.pc_race_net_acceleration());
      previousProgress+=roadChange.progressDelta;previousLateral+=roadChange.lateralDelta;
      core.pc_motion_advance(rawSpeed,pcControls.pc_race_net_acceleration(),1);
      core.pc_motion_set_fall_state(riderFall.fallState);
      if(selectedCourse===MANHATTAN_ID)constrainBridgeBike(core,activeVariant,previousLateral,previousProgress);
      const edgeEvent=core.pc_motion_edge_collision();
      const wallFall=edgeEvent===2||edgeEvent===4;
      if(edgeEvent===4){
        pcControls.pc_race_set_contact_speed(0);
        if(!riderFall.fallState)effectsAudio?.enqueue(5);
      }
      if(edgeEvent===3)core.pc_rider_begin_barrier();
      const heightFall=core.pc_motion_height_step(1);
      if((wallFall||edgeEvent===3||gripFall||heightFall) && riderFall.enter(edgeEvent===3?3:6,core.pc_motion_progress(),core.pc_motion_lateral())){
        if(edgeEvent===3){/* Barrier entry already copied the pre-contact rider. */}
        else if(wallFall)core.pc_rider_begin_wall();
        else if(gripFall)core.pc_rider_begin(rawSpeed,1);
        else if(heightFall){
          core.pc_rider_begin_contact(rawSpeed,0,core.pc_motion_vertical_speed()-0x50,core.pc_motion_previous_height());
          core.pc_motion_set_height_contact(core.pc_motion_height(),core.pc_motion_vertical_speed()+0x50);
        }else core.pc_rider_begin_contact(rawSpeed,0,0x50,core.pc_motion_height());
        pcControls.pc_race_fall_begin(edgeEvent===3?0:Number(Boolean(gripFall)&&!wallFall));
        core.pc_motion_clear_fall_steer();
      }
      const priorFallState=riderFall.fallState;
      core.pc_motion_set_fall_state(riderFall.fallState);
      riderFall.tick(++raceTick,core,core.pc_motion_progress(),core.pc_motion_lateral(),pcControls.pc_race_raw_speed(),
        {mask:playerInput.uiMask,deferRunControl:justDismounted,detachedRoads,
         enabled:!policeArrest.triggered&&!wreckSequence.triggered&&!finishSequence.crossed,bikeCondition:playerContact.bikeHealth});
      const trafficBodies=[{progress:core.pc_motion_progress(),lateral:core.pc_motion_lateral(),
        roadRoute:activeVariant,rawSpeed:pcControls.pc_race_raw_speed(),forwardSpeed:pcControls.pc_race_raw_speed(),
        lateralSpeed:core.pc_motion_lateral_speed(),routeMask:activeVariant.collisionMasks[Math.max(0,Math.min(activeVariant.sampleCount-1,core.pc_motion_progress()>>8))],contact:{type:8}},
        ...rivals.actors.map(r=>({progress:r.progress,lateral:r.lateral,roadRoute:r.roadRoute,rawSpeed:r.core.pc_race_raw_speed(),
          forwardSpeed:r.core.pc_race_raw_speed(),lateralSpeed:r.motion.pc_motion_lateral_speed(),routeMask:r.routeMask,contact:{type:8}}))];
      if(riderFall.fallState){
        trafficBodies[0].contact.type=4;
        trafficBodies.push({progress:core.pc_rider_progress(),lateral:core.pc_rider_lateral(),
          roadRoute:riderFall.roadRoute??activeVariant,rawSpeed:core.pc_rider_speed(),forwardSpeed:core.pc_rider_forward_speed(),
          lateralSpeed:core.pc_rider_lateral_speed(),routeMask:(riderFall.roadRoute??activeVariant).collisionMasks[
            Math.max(0,Math.min((riderFall.roadRoute??activeVariant).sampleCount-1,core.pc_rider_progress()>>8))],contact:{type:8}});
      }
      traffic.tick(core.pc_motion_progress(),raceTick,{bodies:trafficBodies});
      const policeEvents=traffic.consumePoliceTriggers();
      const progress=core.pc_motion_progress(),checkpoint=patrol?.crossed(progress);
      const special=lootRun?.takePursuitTrigger(progress,activeVariant);
      if((checkpoint||special)&&patrol&&!patrol.stars&&patrol.dispatch(rivals,progress,activeVariant))
        policeEvents.push({dynamic:true,kind:11});
      patrol?.update(rivals,progress,activeVariant,(at,lateral)=>{
        const cop=rivals.spawnPolice({progress:at,lateral,rawSpeed:Math.max(3600,Math.round(rawSpeed*.9))},
          {level:Math.min(5,raceLevel+2),wanted:true});
        if(cop){inheritRelativeNativeFrame(cop,playerBikeAudioPosition());cop.hudPoliceOrdinal=hudPoliceBirths++;}
        return cop;
      });
      if(!pursuit)for(const event of policeEvents){
        const level=patrol?Math.min(5,raceLevel+2):raceLevel;
        const spawn=createPoliceSpawn(event,progress,activeVariant,{random:traffic.random,level});
        if(patrol){
          const sample=spawn.progress>>8;
          spawn.lateral+=Math.trunc((activeVariant.surface[sample*6+1]*256-spawn.lateral)*.5);
          spawn.rawSpeed=Math.max(3600,Math.min(9000,Math.round(rawSpeed*.75)));
        }
        const cop=rivals.spawnPolice(spawn,{level});
        if(cop){inheritRelativeNativeFrame(cop,playerBikeAudioPosition());cop.hudPoliceOrdinal=hudPoliceBirths++;}
      }
      if(lootRun)for(const rival of rivals.items)applyCargo(rival.core,rival.motion,lootRun.weight(rival.index));
      rivals.tick(core.pc_motion_progress(),core.pc_motion_lateral(),activeVariant,
        {pursuit,playerSpeed:rawSpeed,playerRank:(rivals.rank(core.pc_motion_progress())-1),playerCharacter,
          playerFallState:riderFall.fallState,finishProgress:raceInfo.finishProgress,
          trafficBodies:[...traffic.renderObjects(),...nearbyParkedCars(assets.parkedCars,core.pc_motion_progress())],
          playerRiderProgress:core.pc_rider_progress(),playerRiderLateral:core.pc_rider_lateral(),playerRiderSpeed:core.pc_rider_speed(),
          playerRiderForwardSpeed:core.pc_rider_forward_speed(),playerRiderRoadRoute:riderFall.roadRoute??activeVariant,
          raceOutcome:policeArrest.triggered?4:wreckSequence.triggered?5:cityRaceSelected()&&finishSequence.crossed?2:1,playerCombat,playerContact,sourceTick:raceTick});
      if(priorFallState===3 && riderFall.fallState===0){pcControls.pc_race_fall_end();playerContact.halfHeight=8960;}
      applyBikeContacts(previousProgress,previousLateral);
      if(selectedCourse===MANHATTAN_ID){
        constrainBridgeBike(core,activeVariant,previousLateral);
        constrainBridgeRider(core,riderFall.roadRoute??activeVariant,riderFall);
        for(const r of rivals.actors){
          const route=r.roadRoute??activeVariant;
          constrainBridgeBike(r.motion,route,r.previousLateral);
          r.lateral=r.motion.pc_motion_lateral();
          constrainBridgeRider(r.motion,r.fall?.roadRoute??route,r.fall);
        }
      }
      if(lootRun&&!finishSequence.crossed&&!policeArrest.triggered&&!wreckSequence.triggered)stepLoot(justDismounted);
      effectsAudio?.flush();
      tickPoliceAudio();
      tickEngineAudio();
      lastSteer=Math.max(-1,Math.min(1,core.pc_motion_steer_state()/0x2e00));
      elapsed+=raceStep;
      if(raceTick%600===0)saveRide();
      accumulator=Math.max(0,accumulator-raceStep);
      const raceEnded=!policeArrest.triggered&&!wreckSequence.triggered&&registerRaceFinish();
      finishPose.step({crossed:finishSequence.crossed,place:finishSequence.place,fallState:riderFall.fallState},raceTick);
      if(raceEnded)break;
      if(!pursuit&&registerPoliceArrest())break;
      if(squareChallenge&&challengeClockStart!==null&&elapsed-challengeClockStart>=65){finishLoot('timeout',0);break;}
    }
  }
  // rAF follows the monitor. Keep race simulation independent and schedule
  // at most one render per 60 Hz presentation slot, with room for rAF jitter.
  if(time+1.5<nextDrawTime){requestAnimationFrame(frame);return;}
  nextDrawTime=!nextDrawTime||time-nextDrawTime>=displayInterval?time+displayInterval:nextDrawTime+displayInterval;
  const s=lastState=state();
  lootUI.renderHud(s.loot);
  renderWantedHud(s.wanted);
  $('pursuit-hud').hidden=!s.pursuit;
  if(s.pursuit){
    const p=s.pursuit;
    setFrameText('pursuit-score',p.count+' / '+p.quota);
    setFrameText('pursuit-time',p.seconds+' s');
    setFrameText('pursuit-guide',policeGuidance(p));
    $('pursuit-hud').classList.toggle('danger',p.phase==='warning'||p.phase==='counter');
    $('pursuit-health').value=p.health??0;
    setFrameText('pursuit-hp',p.health==null?'—':Math.ceil(p.health*100)+'%');
    $('nyc-standings').hidden=true;
  }else if(campaignLoadout&&!referenceView){
    renderStandings.update(time,rivals,s.rawProgress,campaignRiderName(),campaignLoadout.wager?.rival,finishers,raceOpponentName);
  }
  const hud=sourceRaceHUDReadings({motion:core,fall:riderFall,window:detachedRoads,
    bikeNativeProgress:playerBikeAudioPosition().nativeProgress,rivals:rivals.actors});
  s.hudMeters={
    player:sourceHUDMeterLevel(playerContact.riderHealth,playerContact.capacity),
    bike:sourceHUDMeterLevel(playerContact.bikeHealth,playerBikeHealthInitial),
    opponent:hud.nearest?sourceHUDMeterLevel(hud.nearest.contact?.riderHealth,hud.nearest.contact?.capacity):null
  };
  $('opponent-health-label').hidden=s.hudMeters.opponent==null;
  setFrameText('cockpit-gear',String(s.gear+1));
  const boost=boostReading(s);
  $('cockpit-boost').hidden=!boost;
  if(boost)setFrameText('cockpit-boost',`N₂O · ${boost.uses} · ${boost.label}`);
  let renderState=s;
  if(!paused&&!finished&&!s.fallState&&previousManhattanPose?.route===s.roadRoute){
    // Show the position between the last two fixed physics ticks. Never
    // blend across a fork, fall, restart or a discontinuous contact reset.
    const pose=previousManhattanPose,t=Math.min(1,accumulator/raceStep);
    if(Math.abs(s.rawProgress-pose.progress)<512&&Math.abs(s.rawLateral-pose.lateral)<120*256){
      const interpolate=(from,to)=>Math.round(from+(to-from)*t);
      const rawProgress=interpolate(pose.progress,s.rawProgress);
      const rawLateral=interpolate(pose.lateral,s.rawLateral);
      renderState={...s,rawProgress,rawLateral,rawRiderProgress:rawProgress,rawRiderLateral:rawLateral};
      const continuous=actor=>Math.abs(actor.progress-actor.previousProgress)<512&&
        Math.abs(actor.lateral-actor.previousLateral)<120*256;
      // The chase camera and traffic must describe the same instant on
      // every Manhattan segment, including the outbound roads.
      renderState.worldActors=s.worldActors.map(actor=>!continuous(actor)?actor:{...actor,
        progress:interpolate(actor.previousProgress,actor.progress),
        lateral:interpolate(actor.previousLateral,actor.lateral),
        height:interpolate(actor.previousHeight??actor.height??0,actor.height??0)});
      if(track.custom||track.edo){
        // Use the camera's render instant for every nearby rider. If one
        // uses the latest physics tick, equal-depth bikes separate on screen.
        renderState.rivals=s.rivals.map(rival=>{
          if(!continuous(rival)||rival.fall.fallState&&!track.edo)return rival;
          const bikeProgress=interpolate(rival.previousProgress,rival.progress);
          const bikeLateral=interpolate(rival.previousLateral,rival.lateral);
          return rival.fall.fallState?{...rival,bikeProgress,bikeLateral}:
            {...rival,drawProgress:bikeProgress,drawLateral:bikeLateral};
        });
      }
      if(track.edo)renderState.rawSpeed=interpolate(pose.speed,s.rawSpeed);
      if(track.edo||rawProgress/256-1>=(track.custom?.returnStreets?.first??Infinity))
        renderState.motionTick=s.tick-1+t;
    }
  }
  if(referenceView){
    renderer.squareReferenceStart??=time;
    renderState={...renderState,tick:Math.floor((time-renderer.squareReferenceStart)/1000*60)};
  }
  let shownSpeed=sourceSpeedMPH(s.rawSpeed);
  if(edo){
    if(running&&!onGrid)edoSpeedometer.update(time,renderState.rawProgress,manhattanData.metresPerSample);
    shownSpeed=edoSpeedometer.mph;
    renderState.roadSpeedMPH=shownSpeed;
  }
  renderer.draw(cameraTrack(),renderState,assets);
  if(running&&gridNeedsFirstDraw){
    // Start the clock on the frame after the grid first appears. Cold WebGL
    // setup can otherwise consume most of the first visible second.
    gridNeedsFirstDraw=false;
    lastTime=0;
  }
  if(selectedCourse===EDO_ID){
    $('manhattan-status').hidden=false;setFrameText('manhattan-status',edoStatus(s.rawProgress));
  }else if(selectedCourse===MANHATTAN_ID){
    const status=$('manhattan-status');
    status.hidden=false;
    if(squareChallenge&&started){
      const remaining=Math.max(0,Math.ceil((challengeFinish-s.rawProgress)/256*manhattanData.metresPerSample));
      const guidance=s.loot?.carried.length?'守住手提包':s.rawProgress<challengeStart+6*256?'沿本车道加速拾包':'抢回手提包';
      const seconds=Math.max(0,Math.ceil(65-(challengeClockStart===null?0:elapsed-challengeClockStart)));
      setFrameText('manhattan-status',`时代广场 · ${guidance}　撤离 ${remaining} m · ${seconds}s`);
    }else status.textContent=renderer.squareView?(bridgeViewName(renderer.squareView)??(renderer.squareView==='42nd-west'?'W 42 ST / 向西':'TIMES SQUARE / 北望')):manhattanNativeStatus(manhattanData,s);
  }
  if(canvas.dataset){canvas.dataset.pcFps=String(fps);canvas.dataset.pcDrawCalls=String(renderer.drawCalls);}
  captureSoundListener(s);
  setFrameText('speed',String(shownSpeed).padStart(3,'0')+' MPH');
  setFrameText('gear',String(s.gear));
  setFrameText('distance',(Math.floor(hud.odometerTenths/10)+'.'+hud.odometerTenths%10).padStart(4,'0'));
  setFrameText('race-rank',String(s.rank));
  const alias=careerData.characters.find(entry=>entry.id===careerState?.characterId);
  setFrameText('rival-left',sourceHUDPlayerLabel(hudNamesData,{mode:bigGame()?'big':'thrash',
    nickname:campaign?campaignRiderName():effectivePlayerName(),aliasMenuId:alias?.menuId??0,playerSlot:0}));
  setFrameText('rival-right',raceOpponentName(hud.nearest));
  setFrameText('race-gap',(hud.gapRaw<=0?'↑':'↓')+(hud.gapThousandths/1000).toFixed(3));
  const modern=renderer.riderStyle&&renderer.riderStyle!=='classic';
  $('race-viewport').classList.toggle('modern-cockpit',!!modern);
  if(modern)updateRaceCockpit(s,shownSpeed,boost,setFrameText);
  const seconds=Math.floor(s.elapsed);
  setFrameText('timer',String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0'));
  if(!fpsTime)fpsTime=time;
  else{
    frames++;
    if(time-fpsTime>=1000){
      fps=Math.round(frames*1000/(time-fpsTime));
      setFrameText('perf',fps+' FPS · WEBGL2');fpsTime=time;frames=0;
      // Ignore short loading stalls, and restore clarity after recovery.
      // The native 640×480 floor and explicit original pixel modes still apply.
      if(!referenceView&&!paused&&!finished&&!renderer.getRaster&&renderer.displayQuality==='sharp'){
        lowFpsSeconds=fps<45?lowFpsSeconds+1:0;
        highFpsSeconds=fps>=58?highFpsSeconds+1:0;
        if(lowFpsSeconds>=2){renderer.renderScale=Math.max(.5,(renderer.renderScale??1)-.15);lowFpsSeconds=0;}
        if(highFpsSeconds>=4){renderer.renderScale=Math.min(1,(renderer.renderScale??1)+.1);highFpsSeconds=0;}
      }else{lowFpsSeconds=0;highFpsSeconds=0;}
    }
  }
  requestAnimationFrame(frame);
}
$('launch-race').disabled=true;
function closeCampaignRace(){
  started=false;paused=false;finished=true;lootRun=null;campaignLoadout=null;lootUI.renderResult(null);
  cancelMovieFlow();musicRequest++;raceMusicAudio?.stop();updateAudio();release();
  canvas.closest('.stage').classList.remove('running');document.body.classList.remove('race-active');
  document.body.classList.add('menu-active');$('ride').hidden=true;
}
$('return-menu').onclick=()=>{
  if(campaign){saveRide();closeCampaignRace();campaign.returnToStreet();return;}
  started=false;paused=false;lootRun=null;lootUI.renderResult(null);cancelMovieFlow();musicRequest++;raceMusicAudio?.stop();updateAudio();release();canvas.closest('.stage').classList.remove('running');document.body.classList.remove('race-active');document.body.classList.add('menu-active');$('ride').hidden=true;$('front').hidden=false;frontUi.show(bigGame()?'club':'menu');
};
$('ride-export')?.addEventListener('click',()=>campaign?.exportFile());
$('return-menu-pause').onclick=()=>$('return-menu').click();
$('pause').onclick=()=>pause(!paused);
$('touch-race-pause').onclick=()=>pause();
$('resume').onclick=()=>{
  if(!finished){pause(false);return;}
  if(pursuit||selectedCourse===MANHATTAN_ID){restartRide();return;}
  if(bigGame()){$('return-menu').click();return;}
  if(!finishResult?.finish.qualified){reset();return;}
  $('return-menu').click();
  if(finishResult.complete){championship=createChampionship();frontUi.setChampionship(championship,raceRules);return;}
  const next=raceRules.courseOrder.find((id,index)=>!(championship.qualifiedMask&(1<<index)))??selectedCourse;
  frontUi.show('course');frontUi.chooseCourse(next);
};
$('reset').onclick=restartRide;
$('bike-power').onclick=()=>{if(bigGame())return;highPower=!highPower;$('bike-power').textContent='高性能车：'+(highPower?'开':'关');$('bike-power').setAttribute('aria-pressed',String(highPower));reset();};
$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(canvas.closest('.stage').requestFullscreen)await canvas.closest('.stage').requestFullscreen();else $('fullscreen').textContent='全屏不可用';}catch{$('fullscreen').textContent='全屏不可用';}};
$('paused').appendChild($('sound'));
$('sound').textContent='声音：'+(sound?'开':'关');$('sound').setAttribute('aria-pressed',String(sound));
$('sound').onclick=async()=>{
  try{
    await ensureAudio();setSoundPreferences({...getSoundPreferences(),sound:!sound});
  }catch{$('sound').textContent='声音不可用';}
};
window.addEventListener('keydown',e=>{
  if(!started||e.target.closest('input,textarea,select'))return;
  if(audio?.state==='suspended'&&(squareChallenge||directLoop))audio.resume().catch(()=>{});
  if(lootRun&&!paused&&!finished&&!e.repeat&&!isInputCode(browserOptions.inputConfig,e.code)){
    if(e.code==='KeyB'){e.preventDefault();lootRun.cycleHanger();}
    if(e.code==='KeyG'){e.preventDefault();lootRun.discard();}
  }
  if(isInputCode(browserOptions.inputConfig,e.code)||sourceKeyboardUiMask([e.code])){e.preventDefault();if(!paused&&!finished)controls.add(e.code);}
  if((e.code==='KeyP'||e.code==='Escape')&&!e.repeat){e.preventDefault();pause(!paused);}
  if(e.code==='KeyR'&&!e.repeat){restartRide();}
});
window.addEventListener('keyup',e=>{controls.delete(e.code);});
window.addEventListener('pagehide',saveRide);
window.addEventListener('blur',()=>{pause();auctionMusic?.update(false,musicVolume);});
window.addEventListener('focus',syncAuctionMusic);
window.addEventListener('pageshow',syncAuctionMusic);
window.addEventListener('pagehide',()=>auctionMusic?.update(false,musicVolume));
// A restored auction can open before the browser has granted audio playback.
document.addEventListener('click',syncAuctionMusic);
document.addEventListener('keydown',syncAuctionMusic);
for(const event of ['gamepadconnected','gamepaddisconnected'])window.addEventListener(event,()=>{
  gamepadState={held:{},mask:0,throttleRaw:null,steerRaw:null};frontUi?.setRestroomState(getRestroomState());
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();syncAuctionMusic();});
for(const button of document.querySelectorAll('[data-control]')){
  button.addEventListener('pointerdown',e=>{e.preventDefault();if(!started||paused||finished)return;if(audio?.state==='suspended'&&(squareChallenge||directLoop))audio.resume().catch(()=>{});button.setPointerCapture(e.pointerId);pointers.set(e.pointerId,button.dataset.control);button.classList.add('active');});
  const up=e=>{pointers.delete(e.pointerId);if(![...pointers.values()].includes(button.dataset.control))button.classList.remove('active');};
  button.addEventListener('pointerup',up);button.addEventListener('pointercancel',up);button.addEventListener('lostpointercapture',up);
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();pause();$('error').hidden=false;$('error').textContent='图形上下文已丢失，请刷新页面重新载入。';});
frontUi=createFront({onCourseSelect:selectCourse,onRace:beginRace,onIntro:playIntroMovie,onBikePreview:playShopMovie,onNavigate:cancelMovieFlow,onCharacterConfirm:confirmCareerCharacter,onPurchase:buyCareerBike,
  onRestroomAction,getRestroomState,getSchmoozeContext:()=>{
    const place=nativeRaceActive?finishResult?.finish?.place:null;
    return {relationships:nativeRelationships?.snapshot(),relationshipColumn:nativeRelationships?.profileIndex,
      finishRankIndex:Number.isInteger(place)&&place>=1&&place<=15?place-1:
        nativeCareerRecord?.courseId?nativeCareerRecord.finishRankIndex:15};
  }});
let activeReads=0;
const waitingReads=[];
async function get(url,type='json'){
  if(activeReads>=4)await new Promise(resolve=>waitingReads.push(resolve));
  else activeReads++;
  try{
    for(let attempt=0;attempt<3;attempt++){
      const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),10000);
      let response;
      try{
        response=await fetch(url,{signal:controller.signal,cache:attempt?'reload':'default'});
        if(!response.ok)throw new Error('HTTP '+response.status);
        return await response[type]();
      }catch(error){
        const status=response?.status;
        const permanent=(status>=400&&status<500&&status!==408&&status!==429)||error.name==='SyntaxError';
        if(permanent||attempt===2)throw new Error(url.split('?')[0]+' · '+(controller.signal.aborted?'读取超时':error.message??error.errMsg??String(error)));
      }finally{clearTimeout(timeout);}
      await new Promise(resolve=>setTimeout(resolve,250*(attempt+1)));
    }
  }finally{
    const next=waitingReads.shift();if(next)next();else activeReads--;
  }
}
try{
  if(campaignMode){
    $('front').hidden=true;document.body.classList.add('nyc-campaign');
    const practiceLabels=new Map([['borough-hall','布鲁克林区政厅'],['shuto-entry','首都高入口'],['shuto','首都高 6号 · 向岛线'],['akiba-central','秋叶原中央通'],['shibuya-skyline','涩谷站前'],['akihabara-east','秋叶原东街'],...(edoSelected?[...edoStops,...edoRivers].map(site=>[site.id,site.name]):[]),['return-sixth-avenue','第六大道进入时代广场前'],['seventh-merge','第七大道合流前'],['steel-exit','曼哈顿大桥出口前'],['loot-times-square','时代广场前的练习起点'],
      ['broadway-hills','百老汇连续坡道'],['brooklyn-approach','市政厅公园前往布鲁克林大桥'],['brooklyn-bridge','布鲁克林大桥练习起点'],['manhattan-bridge','曼哈顿大桥练习起点']]);
    let beginCourse;
    const courseRequested=platformH5?new Promise(resolve=>{beginCourse=resolve;}):null;
    campaign=createNYCCampaign($('nyc-campaign'),{startRace:startCampaignRace,checkCourse:checkpointFits,onPageChange:setCampaignMusic,
      musicEnabled,toggleBackgroundMusic,
      services,ads:platformH5?window.h5miniAds:null,onRewardPlayback:setRewardPlayback,
      edo:edoSelected,prepareOnLoad:launchParams.get('menu')==='prepare',requestCourse:beginCourse,challenge:squareChallenge||policeMode,police:policeMode,directLoop,practice:practiceLabels.get(launchParams.get('practice'))??launchParams.get('practice')});
    if(courseRequested){
      // Let the home screen paint first. The preparation button can start
      // loading immediately, even if the browser has not become idle yet.
      if(!navigator.connection?.saveData){
        requestAnimationFrame(()=>{
          if(window.requestIdleCallback)window.requestIdleCallback(beginCourse,{timeout:1200});
          else setTimeout(beginCourse,0);
        });
      }
      await courseRequested;
    }
  }
  $('boot-message').textContent='正在加载赛制和游戏核心…';
  const mobileArt=campaignMode&&navigator.maxTouchPoints>0&&(matchMedia('(pointer: coarse)').matches||navigator.platform==='MacIntel');
  renderer=new Renderer(canvas,{mobileArt});applyRaceResolution(renderer,$('race-viewport'),browserOptions.resolution,browserOptions.displayQuality);
  const squareView=new URLSearchParams(location.search).get('view');
  if(squareReferencePreset(squareView)||bridgeViewName(squareView))renderer.squareView=squareView;
  const riderStyleSelect=$('rider-style');
  let modernLibrary;
  if(riderStyleSelect){
    let style='kawasaki';
    try{style=localStorage.getItem('roadrash.web.rider-style')??style;}catch{}
    const requested=new URLSearchParams(location.search).get('bike');
    if(campaign)style=campaign.loadout().bike.style;
    else if(requested==='classic'||MODERN_RIDER_STYLES.includes(requested))style=requested;
    renderer.riderStyle=style==='classic'||MODERN_RIDER_STYLES.includes(style)?style:'kawasaki';
    riderStyleSelect.value=renderer.riderStyle;
    riderStyleSelect.onchange=async()=>{
      release();const selected=riderStyleSelect.value,previous=renderer.riderStyle;
      riderStyleSelect.disabled=true;
      const status=$('rider-style-status');if(status)status.textContent='Loading motorcycle…';
      try{
        await modernLibrary.select(selected);
        assets.modernRiderPool=modernLibrary.pool;
        const duplicate=rivals?.items.find(rider=>rider.bikeStyle===selected);
        if(duplicate){
          duplicate.bikeStyle=MODERN_RIDER_STYLES.find(style=>style!==selected&&!rivals.items.some(rider=>rider.bikeStyle===style));
        }
        renderer.riderStyle=selected;
        const textureToggle=$('rider-textures');if(textureToggle)textureToggle.hidden=selected!=='classic';
        try{localStorage.setItem('roadrash.web.rider-style',selected);}catch{}
        if(status)status.textContent='';
      }catch(error){
        riderStyleSelect.value=previous;
        if(status)status.textContent='Motorcycle load failed. Select again to retry.';
        riderStyleSelect.title=String(error.message);
      }finally{riderStyleSelect.disabled=false;}
    };
  }
  const riderTextureButton=$('rider-textures');
  if(riderTextureButton){
    riderTextureButton.hidden=Boolean(renderer.riderStyle&&renderer.riderStyle!=='classic');
    try{renderer.riderTextureMode=localStorage.getItem('roadrash.web.rider-textures')==='native'?'native':'hd';}catch{}
    const showTextureMode=()=>{
      riderTextureButton.textContent=renderer.riderTextureMode==='native'?'Rider textures: Original':'Rider textures: 2×';
      riderTextureButton.setAttribute('aria-pressed',String(renderer.riderTextureMode!=='native'));
    };
    showTextureMode();
    riderTextureButton.onclick=()=>{
      renderer.riderTextureMode=renderer.riderTextureMode==='native'?'hd':'native';
      try{localStorage.setItem('roadrash.web.rider-textures',renderer.riderTextureMode);}catch{}
      showTextureMode();
    };
  }
  const [pcManifest,roadManifest,actionData,wasmBytes,pcControlBytes,projectionBytes,projectionTable,rulesData,shadowManifest,worldData,staticPoliceData,careerSource,jukeboxSource,engineSource,hudNamesSource]=await Promise.all([
    get('/public/assets/pc/manifest.json'),
    get('/public/assets/pc/road/manifest.json?v=0.64'),
    get('/public/assets/pc/rider-actions.json?v=0.64'),
    get('/public/pc_motion.wasm?v=city-steering27','arrayBuffer'),get('/public/pc_controls.wasm?v=edo-clock19','arrayBuffer'),
    get('/public/pc_projection.wasm?v=0.64','arrayBuffer'),get('/public/assets/pc/projection-table.bin?v=0.64','arrayBuffer'),
    get('/public/assets/pc/race-levels.json?v=0.64'),get('/public/assets/pc/shadows/manifest.json?v=0.64'),
    get('/public/assets/pc/traffic/manifest.json?v=0.64'),get('/public/assets/pc/parked-police/manifest.json?v=0.64'),
    get('/public/assets/pc/career.json?v=0.64'),get('/public/assets/pc/audio/music/manifest.json?v=0.64'),
    get('/public/assets/pc/audio/engine-manifest.json?v=0.64'),get('/public/assets/pc/hud-names.json?v=0.64')]);
  hudNamesData=hudNamesSource;
  displayEngineController=new PCEngineController(engineSource,playerSpecId);
  if(engineAudio)engineAudio.controller=displayEngineController;
  jukeboxManifest=jukeboxSource;
  jukebox=new PCJukebox(jukeboxSource,{onEnded:()=>frontUi.setRestroomState(getRestroomState())});
  jukebox.select(musicTrack);jukebox.setMix(sound&&musicEnabled(),musicVolume);
  raceRules=rulesData;
  careerData=careerSource;riderActionData=actionData;careerState=restoreCareer();frontUi.setCareer(careerState,careerData);
  trafficData=worldData;
  parkedPoliceData=staticPoliceData;
  manifest=pcManifest;
  manifest.courses.EDO={name:'江户市 · 山麓线',horizon:'CITY',custom:true};
  manifest.courses.MANHATTAN={name:'Long Island City · Two Bridges Loop',horizon:'CITY',custom:true};
  riderActionGroups=actionData.groups;
  riderActionData=actionData;
  finishPose=new PCFinishPose(actionData);
  core=(await WebAssembly.instantiate(wasmBytes,{})).instance.exports;
  roadsideMotionBytes=wasmBytes;
  pcControls=(await WebAssembly.instantiate(pcControlBytes,{})).instance.exports;
  renderer.scene=new PCScene((await WebAssembly.instantiate(projectionBytes,{})).instance.exports,projectionTable);
  if(!pcControls.pc_configure_character(0,0))throw new Error('PC 控制参数未能初始化');
  if(!core.pc_motion_configure_character(0,0))throw new Error('PC 运动参数未能初始化');
  // Load ordinary riding, source finish arm raises, fall and recovery.
  const actionSlots=Object.values(actionData.fallActions).flatMap(frames=>
    frames.flatMap(frame=>riderActionGroups[frame.group].slots));
  const riderSlots=[...new Set([...riderActionGroups.slice(2,22).flatMap(group=>group.slots),
    ...riderActionGroups[27].slots,...actionSlots,...combatSpriteSlots(actionData),
    ...Object.values(actionData.finishActions).flatMap(rows=>rows.flatMap(row=>
      riderActionGroups.slice(row.group,row.group+row.groupCount).flatMap(group=>group.slots)))])]
    .filter(slot=>pcManifest.riders.high.slots[slot].file);
  // The NYC campaign paints its own lane and junction textures. The sea tile
  // remains shared with the original courses.
  const roadEntries=Object.values(roadManifest.materials).filter(material=>!campaignMode||material.celId===16);
  $('boot-message').textContent='正在加载车辆、道路和贴图…';
  const [palette,riderRemaps,mountain,dash,riderArtwork,modernArtwork,rivalArtwork,...visuals]=await Promise.all([
    renderer.load('pc/'+pcManifest.palette.file),
    renderer.load('pc/'+pcManifest.riderRemaps.file),
    renderer.load('pc/'+pcManifest.horizons.CITY.file),
    renderer.load('pc/city/dash-rat-hi.png'),
    loadRiderArtwork(renderer,pcManifest,riderSlots,get),
    loadModernRiders(renderer,get,riderSlots,campaignMode?[renderer.riderStyle]:initialRiderStyles(renderer.riderStyle)),
    loadModernRiders(renderer,get,riderSlots,MODERN_RIDER_STYLES,true),
    ...roadEntries.map(material=>renderer.load('pc/road/'+material.levels[0].file))]);
  if(Object.keys(rivalArtwork.errors).length)throw new Error(Object.values(rivalArtwork.errors).join(', '));
  const roads=new Map(roadEntries.map((material,index)=>[material.celId,visuals[index]]));
  for(const [index,material]of roadEntries.entries())
    renderer.worldTextureFlags.set(visuals[index].texture,material.sourceFlags??0);
  renderer.worldTextureMips=new Map();
  await Promise.all(roadEntries.map(async(material,index)=>{
    const levels=[visuals[index],...await Promise.all(material.levels.slice(1).map(level=>renderer.load('pc/road/'+level.file)))];
    for(const asset of levels)renderer.worldTextureFlags.set(asset.texture,material.sourceFlags??0);
    renderer.worldTextureMips.set(levels[0].texture,{metadata:material,levels});
  }));
  const riders=riderArtwork.native;
  if(riderStyleSelect){
    if(renderer.riderStyle!=='classic'&&!modernArtwork.styles[renderer.riderStyle]){
      renderer.riderStyle='classic';riderStyleSelect.value='classic';
      if(riderTextureButton)riderTextureButton.hidden=false;
      riderStyleSelect.title='Modern motorcycles could not load. Reload to retry.';
    }
  }
  if(riderTextureButton){
    riderTextureButton.disabled=!riderArtwork.enhanced;
    if(!riderArtwork.enhanced)riderTextureButton.textContent='Rider textures: Original';
  }
  const riderShadows=[];
  await Promise.all(riderSlots.map(async slot=>{
    const source=shadowManifest.sets.rider.slots[slot];
    if(source?.file)riderShadows[slot]=await renderer.load('pc/shadows/'+source.file);
  }));
  const policeShadows=[];
  await Promise.all(shadowManifest.sets.cop.slots.map(async(source,slot)=>{
    if(source.file)policeShadows[slot]=await renderer.load('pc/shadows/'+source.file);
  }));
  playerCombat=new PCCombat(actionData);
  renderer.setPalette(palette);renderer.setRiderRemaps(riderRemaps);assets={mountain,dash,roads,classicRoads:roads,facades:new Map(),riders,riderArtwork,modernRiders:modernArtwork.styles,rivalBikes:rivalArtwork.styles,
    loadPatrolArt:async()=>{
      const art=await loadModernRiders(renderer,get,riderSlots,['patrol135']);
      if(!art.styles.patrol135)throw Error(art.errors.patrol135);
      return art.styles.patrol135;
    },actionData,playerMotion:core,playerCombat,riderAnchors:actionData.spriteAnchors,shadowManifest,riderShadows,policeShadows,
    policeFrame:input=>policeSprite(trafficData,input),parkedPoliceFrame:parkedPoliceSprite};cachedHorizons.set('CITY',Promise.resolve(mountain));
  modernLibrary=createModernRiderLibrary(renderer,get,riderSlots,modernArtwork,renderer.riderStyle);
  campaignBikeLibrary=modernLibrary;
  assets.modernRiderPool=modernLibrary.pool;
  if(riderStyleSelect)riderStyleSelect.disabled=false;
  [assets.meterHigh,assets.meterLow]=await Promise.all([
    renderer.load('pc/bikes/meter-hi.png'),renderer.load('pc/bikes/meter-lo.png')]);
  assets.dashes=new Map(await Promise.all(['rat','sport','super'].map(async category=>
    [category,await renderer.load('pc/bikes/dash-'+category+'-hi.png')])));
  assets.dashesLow=new Map(await Promise.all(['rat','sport','super'].map(async category=>
    [category,await renderer.load('pc/bikes/dash-'+category+'-lo.png')])));
  assets.dashLow=assets.dashesLow.get('rat');
  riderFall=new RiderFall(actionData);
  assets.playerFall=riderFall;
  rivals=await Rivals.create(pcControlBytes,wasmBytes,actionData,trafficData);
  engineReady=true;
  $('engine-status').textContent='READY';
  $('boot-status').hidden=true;
  $('confirm-character').disabled=false;
  // Initial data readiness must not cancel a first-start INTRO already
  // launched from the splash while the shared game resources were loading.
  if(campaign){
    await selectCourse(edoSelected?EDO_ID:MANHATTAN_ID,{preserveMovieFlow:true});
    await campaign.autoLaunch();
  }
  else if(launchParams.get('course')===MANHATTAN_ID&&renderer.squareView==='park-towers'){
    await selectCourse(MANHATTAN_ID,{preserveMovieFlow:true});
    openRace();
  }
  else if(launchParams.get('course')===MANHATTAN_ID){
    if(!bigGame()&&launchParams.get('practice')==='times-square'&&launchParams.get('power')==='nitro'){
      highPower=true;$('bike-power').textContent='高性能车：开';$('bike-power').setAttribute('aria-pressed','true');
    }
    frontUi.show('course');frontUi.chooseCourse(MANHATTAN_ID);
  }
  else await selectCourse(frontUi.selectedCourse(),{preserveMovieFlow:true});
  window.__ROADRASH__={getState:()=>({...state(),course:selectedCourse,branchChoices:activeVariant.choices,nextForkIndex:activeVariant.forks.filter(f=>f.sample*256<=core.pc_motion_progress()).length,fps,drawCalls:renderer.drawCalls,wasm:true,webglVersion:renderer.gl.getParameter(renderer.gl.VERSION),sampleCount:track.sampleCount,pcSample:core.pc_motion_sample(),pcHeading:core.pc_motion_heading(),pcPitch:core.pc_motion_pitch(),pcLateralSpeed:core.pc_motion_lateral_speed(),pcCurveImpulse:core.pc_motion_curve_impulse(),pcSlipFlags:core.pc_motion_slip_flags(),pcSlipAmount:core.pc_motion_slip_amount(),pcGripFallEvent:core.pc_motion_grip_fall_event(),pcEdgeStatus:core.pc_motion_edge_status(),pcDrive:pcControls.pc_field(11),pcDriveTarget:pcControls.pc_field(0),pcSpec:playerSpecId,raceLevel,finishProgress:raceInfo?.finishProgress,championship:{...championship},playerWeapon:playerCombat.weapon,pcHalf:pcControls.pc_character_half(playerCharacter),playerCharacter,mode:frontUi.selectedMode(),career:careerState?{...careerState}:null,highPower}),version:'2.02'};
  requestAnimationFrame(frame);
}catch(error){engineReady=false;startupFailure=error;campaign?.setReady(false);fail(error);}
