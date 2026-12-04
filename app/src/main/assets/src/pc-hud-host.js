// Source rider+1c/+1f8 reader. Expanded route indices never serve as distance
// between different private RNODs; no-header graph remaining is not inferred.
import {sourceOdometerTenths,sourceGapThousandths,sourceHUDRiderNeighbors} from './pc-hud-readings.js?v=0.64';
export function hudNativeRiderProgress(motion,fall,window,bikeNativeProgress){
 if(!Number.isInteger(bikeNativeProgress))return null;
 if(!fall?.fallState)return bikeNativeProgress|0;
 const rider=motion.pc_rider_progress();
 if(window?.route&&Number.isInteger(window.nativeProgress)&&Number.isInteger(window.sampleProgress))
  return (window.nativeProgress+rider-window.sampleProgress)|0;
 // Before the first detached callback,403d60 has copied the bike's chart.
 return (bikeNativeProgress+rider-motion.pc_motion_progress())|0;
}
export function sourceRaceHUDReadings({motion,fall,window,bikeNativeProgress,rivals=[]}){
 const riderNativeProgress=hudNativeRiderProgress(motion,fall,window,bikeNativeProgress);
 const candidates=rivals.filter(r=>!r.removed&&r.roadRoute).slice().sort((a,b)=>
  (a.isPolice?15:a.index+1)-(b.isPolice?15:b.index+1)).map(rival=>({rival,
   nativeProgress:hudNativeRiderProgress(rival.motion,rival.fall,rival.detachedRoads,rival.raceProgress)}))
  .filter(row=>Number.isInteger(row.nativeProgress)).map(row=>({...row,remainingDistance:-row.nativeProgress}));
 const nearest=sourceHUDRiderNeighbors(-riderNativeProgress,candidates);
 return {odometerTenths:sourceOdometerTenths(bikeNativeProgress),riderNativeProgress,
  ahead:nearest.ahead?.rival??null,behind:nearest.behind?.rival??null,
  nearest:nearest.candidate?.rival??null,gapRaw:nearest.candidate?nearest.gapRaw:0,
  gapThousandths:nearest.candidate?sourceGapThousandths(nearest.gapRaw):0};
}
