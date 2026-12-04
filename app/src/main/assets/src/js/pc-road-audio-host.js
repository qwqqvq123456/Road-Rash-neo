// Expanded browser charts are not source object+1c/+28. Preserve each
// object's native scalar, and query 434f40 using each header's OWN chart.
import {sourceDualRoadAudioCorrection} from './pc-dual-audio.js?v=0.64';
const integer=Number.isInteger;
// A police actor born relative to the current player header inherits that
// chart's native origin. Its own subsequent integrations remain independent.
export function inheritRelativeNativeFrame(actor,parent){
 if(!actor||!parent||![actor.progress,parent.progress,parent.lateral,parent.nativeProgress,parent.nativeLateral].every(integer))
  throw new TypeError('Missing native birth frame');
 const dz=(parent.nativeProgress-parent.progress)|0,dx=(parent.nativeLateral-parent.lateral)|0;
 actor.raceProgress=(actor.progress+dz)|0;
 if(actor.detachedRoads){actor.detachedRoads.bikeProgressBias=dz;actor.detachedRoads.bikeLateralBias=dx;}
 else {actor.audioNativeProgressBias=dz;actor.audioNativeLateralBias=dx;}
 return actor;
}
export function sourceAudioRouteMask(route,expandedProgress){
 if(!route||!integer(expandedProgress))return null;
 const mask=route.collisionMasks?.[expandedProgress>>8];
 return integer(mask)?mask&3:null;
}
export function residentNativeAudioPosition(actor){
 return {nativeProgress:(actor.progress+(actor.audioNativeProgressBias??0))|0,
  nativeLateral:(actor.lateral+(actor.audioNativeLateralBias??0))|0};
}
/** Capture immediately after drawing the scene, before any chart can rebase.
 * Later callbacks must use this immutable snapshot, never combine an old scene
 * camera with the new tick's progress/lateral biases.
 */
export function captureRoadAudioListener(scene,{roadRoute,progress,lateral,nativeProgress,nativeLateral,forwardSpeed=0}={}){
 if(!scene||!roadRoute||![progress,lateral,nativeProgress,nativeLateral,scene.cameraProgress,scene.cameraX*256].every(integer))return null;
 return Object.freeze({progress:(scene.cameraProgress+nativeProgress-progress)|0,
  lateral:(scene.cameraX*256+nativeLateral-lateral)|0,forwardSpeed:forwardSpeed|0,
  sourceOwnRoute:roadRoute,expandedP:scene.cameraProgress|0});
}
/** referenceMask belongs to DAT_004642d8's CURRENT motorcycle header. It is
 * deliberately separate from the camera's rider-owned header after a crash.
 */
export function sourceRoadAudioView(actor,listener,dual,referenceMask){
 if(!actor||!integer(actor.nativeProgress)||!integer(actor.nativeLateral))return null;
 const route=actor.roadRoute,expandedP=actor.progress,mask=sourceAudioRouteMask(route,expandedP);
 let hasRoad=Boolean(route)&&mask!==null&&integer(referenceMask),lateralCorrection=0;
 if(hasRoad&&(mask&referenceMask&3)===0){
  const correction=sourceDualRoadAudioCorrection(dual,route,expandedP,listener?.sourceOwnRoute,listener?.expandedP);
  if(correction===null)hasRoad=false;else lateralCorrection=correction;
 }
 return {...actor,progress:actor.nativeProgress|0,lateral:actor.nativeLateral|0,
  sourceOwnRoute:route,expandedP,sourceMask:mask,hasRoad,lateralCorrection};
}
