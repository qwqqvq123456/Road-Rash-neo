// The playable web course and the mobile asset compiler share this assembly order.
import {prependParkCourse} from './nyc-park-course.js?v=0.98';
import {squareArchitecture} from './times-square-buildings.js?v=1.21';
import {northSquareArchitecture} from './times-square-north.js?v=1.12';
import {neighborhoodBuildings} from './nyc-neighborhood-buildings.js?v=1.11';
import {installSquareLandmarks} from './times-square-landmarks.js?v=1.21';
import {installRoadSurvey} from './nyc-road-survey.js?v=1.49';
import {installNYCLoop} from './nyc-loop-course.js?v=1.62';
import {installReturnStreets} from './nyc-return-streets.js?v=1.53';
import {nycHighrises} from './nyc-highrises.js?v=1.19';
import {parkBuildings} from './nyc-park-towers.js?v=1.52';
import {clearBridgeApproachBuilding} from './nyc-bridge-road.js?v=1.18';
import {nycBuildingGround} from './nyc-bridges.js?v=1.50';
import {roundNYCCorners} from './nyc-route-transitions.js?v=city35';
import {installLoopElevations} from './nyc-loop-elevations.js?v=1.47';
import {installBrooklynParkBands} from './nyc-park-landscape.js?v=city35';

export function assembleNYC(archive,north,survey,loop,returnSquare,squareLandmarks,returnStreets){
  const data=prependParkCourse(archive,north);
  data.nativeBuildings=neighborhoodBuildings(northSquareArchitecture(squareArchitecture(data.nativeBuildings,data.metresPerSample,data.timesSquarePaving),data));
  installSquareLandmarks(data,squareLandmarks);
  installRoadSurvey(data,survey);
  installNYCLoop(data,loop,returnSquare);
  installLoopElevations(data);
  roundNYCCorners(data);
  installReturnStreets(data,returnStreets);
  installBrooklynParkBands(data);
  return data;
}

export function cityBuildings(data,skyline){
  const route=data.routeSet.variants[0];
  return [...nycHighrises(data).buildings,...parkBuildings(data,skyline.buildings),...data.returnStreets.buildings].map(source=>{
    const b=clearBridgeApproachBuilding(route,source);
    return {...b,baseHeight:b.baseHeight+(b.geographic?0:nycBuildingGround(data,b)),roadRoute:route};
  });
}

export function nycGridSlot(i){
  return {progress:(52+Math.floor(i/4)*3)*256,lateralOffset:[-375,-125,125,375][i%4]*256};
}
